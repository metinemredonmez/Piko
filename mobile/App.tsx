import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { client, host } from './src/api';
import {
  compare,
  distance,
  distances,
  euros,
  findProducts,
  hit,
  initial,
  label,
  options,
  parseCents,
  unitPrice,
  upsert,
  type Prefs,
  type Product,
  type Rule,
  type State,
} from './src/domain';
import demo from './src/demo.json';
import { c, s, Button, Chip, Icon, Rings, Tile, Toggle } from './src/Visuals';

const tabs = [
  ['near', 'Yakınımda'],
  ['list', 'Listem'],
  ['bell', 'Alarmlar'],
] as const;
const api = client(host);
const key = 'piko-v1/' + (host || 'demo');
const seed = demo as State;
const berlin = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Berlin',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
const message = (e: unknown) => (e instanceof Error ? e.message : 'İşlem tamamlanamadı.');
function Range({ value, change }: { value: number; change: (v: number) => void }) {
  return (
    <View style={s.wrap}>
      {distances.map((r) => (
        <Chip key={r} label={distance(r)} onPress={() => change(r)} active={value === r} />
      ))}
    </View>
  );
}
function Screen() {
  const [prefs, setPrefs] = useState<Prefs>(initial);
  const [state, setState] = useState<State | null>(host ? null : seed);
  const [loadedAt, setLoadedAt] = useState(Date.now);
  const [clock, setClock] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState(false);
  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState('');
  const [pick, setPick] = useState<Product>();
  const [settings, setSettings] = useState(false);
  const [target, setTarget] = useState('');
  const [range, setRange] = useState(initial.radius);
  const [enabled, setEnabled] = useState(true);

  function patch(changes: Partial<Prefs>) {
    setPrefs((prev) => ({ ...prev, ...changes }));
  }
  async function reload() {
    if (!host || busy) return;
    setBusy(true);
    try {
      const result = await api.load();
      const now = Date.now();
      setLoadedAt(now);
      setClock(now);
      setState(result);
      setError('');
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!alive || !raw) return;
        const saved = JSON.parse(raw);
        if (saved.prefs) setPrefs({ ...initial, ...saved.prefs });
        if (!host && Array.isArray(saved.alerts)) setState({ ...seed, alerts: saved.alerts });
      })
      .catch(() => setSaveError(true))
      .finally(() => {
        if (alive) setReady(true);
      });
    void reload();
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const data = { prefs, alerts: host ? undefined : state?.alerts };
    void AsyncStorage.setItem(key, JSON.stringify(data))
      .then(() => setSaveError(false))
      .catch(() => setSaveError(true));
  }, [prefs, ready, state?.alerts]);

  useEffect(() => {
    if (!host) return;
    const timer = setInterval(() => setClock(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  if (!ready || !state)
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, { marginTop: 70 }]}>
          <Text style={s.head}>piko</Text>
          {error ? (
            <>
              <Text style={s.hint}>{error}</Text>
              <Button title="Yeniden dene" disabled={busy} onPress={reload} />
            </>
          ) : (
            <ActivityIndicator color={c.ink} />
          )}
        </View>
      </SafeAreaView>
    );

  // API anındaki sunucu saatini baz al. Ağ olmasa bile eski teklifler zamanla elenir.
  const catalog = host
    ? { ...state, asOf: new Date(Date.parse(state.asOf) + Math.max(0, clock - loadedAt)).toISOString() }
    : state;
  const { products, stores, alerts } = catalog;
  const product = (id: string) => products.find((p) => p.id === id);
  const count = (id: string) => prefs.list[id] || 0;
  const list = products.filter((p) => count(p.id));
  const results = compare(catalog, prefs);
  const winning = results[0]?.total != null ? results[0] : undefined;
  const next = results[1]?.total;
  const hits = alerts
    .flatMap((rule) => {
      const found = hit(catalog, prefs, rule);
      return found ? [{ ...found, rule }] : [];
    })
    .sort((a, b) => a.store.distanceM - b.store.distanceM);
  const first = hits[0];
  const matches = findProducts(products, query);
  const current = alerts.find((a) => a.productId === pick?.id);
  const shownRadius = Math.max(range, prefs.radius);
  const offers = pick ? options(catalog, prefs, pick.id, shownRadius) : [];
  function quantity(id: string, change: number) {
    const updated = { ...prefs.list };
    updated[id] = Math.min(99, count(id) + change);
    if (updated[id] < 1) delete updated[id];
    patch({ list: updated });
  }
  function open(p: Product) {
    const alarm = alerts.find((a) => a.productId === p.id);
    const best = options(catalog, prefs, p.id).find((x) => !x.unavailable);
    const cents = alarm?.targetCents ?? best?.offer.priceCents;
    setRange(alarm?.radiusM ?? prefs.radius);
    setEnabled(alarm?.enabled ?? true);
    setTarget(cents ? euros(cents).split(' ')[0] : '');
    setPick(p);
  }
  function close() {
    setPick(undefined);
    setSettings(false);
  }
  async function edit(rule: Rule, remove = false, dismiss = false) {
    if (busy) return;
    setBusy(true);
    try {
      let updated: Rule[];
      if (remove) {
        if (host) await api.remove(rule.id);
        updated = alerts.filter((a) => a.id !== rule.id);
      } else {
        updated = upsert(alerts, host ? await api.save(rule) : rule);
      }
      setState((previous) => (previous ? { ...previous, alerts: updated } : previous));
      if (dismiss) {
        close();
        setTab(2);
      }
    } catch (e) {
      Alert.alert('Alarm kaydedilemedi', message(e));
    } finally {
      setBusy(false);
    }
  }
  function membership(id: string, on: boolean) {
    patch({ members: on ? [...prefs.members, id] : prefs.members.filter((x) => x !== id) });
  }
  function goHome() {
    setTab(0);
    setQuery('');
  }
  const preview = first ? product(first.offer.productId) : undefined;

  return (
    <SafeAreaView style={s.page}>
      <StatusBar style="dark" />
      <ScrollView
        key={tab}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          host ? (
            <RefreshControl refreshing={busy && !pick} onRefresh={reload} tintColor={c.ink} />
          ) : undefined
        }
      >
        <View style={s.row}>
          <View style={[s.row, { gap: 5 }]}>
            <Icon name="leaf" size={23} />
            <Text style={[s.head, { letterSpacing: -1.6 }]}>piko</Text>
          </View>
          <View style={[s.flex, { alignItems: 'flex-end' }]}>
            <Text style={s.title}>Berlin · Mitte</Text>
            <Text style={s.sub}>
              {host ? 'Yerel API' : 'Çevrimdışı demo'} · {distance(prefs.radius)}
            </Text>
          </View>
          <Pressable
            style={s.iconButton}
            accessibilityLabel="Mesafe ve üyelikler"
            accessibilityRole="button"
            onPress={() => setSettings(true)}
          >
            <Icon name="filter" />
          </Pressable>
        </View>
        {!!error && (
          <Pressable onPress={reload}>
            <Text style={s.hint}>Son görüntü gösteriliyor. {error} Tekrar dene.</Text>
          </Pressable>
        )}
        {saveError && <Text style={s.hint}>Cihazdaki tercihler kaydedilemedi.</Text>}
        {tab === 0 && (
          <>
            <Text style={s.head}>Yakınımda</Text>
            <View style={[s.row, { backgroundColor: c.white, paddingHorizontal: 16, borderRadius: 16 }]}>
              <Icon name="search" color={c.muted} size={19} />
              <TextInput
                accessibilityLabel="Ürün ara"
                style={s.input}
                value={query}
                onChangeText={setQuery}
                placeholder="Ürün, marka veya barkod ara"
                placeholderTextColor={c.muted}
                autoCorrect={false}
                returnKeyType="search"
              />
              {!!query && (
                <Pressable
                  accessibilityLabel="Aramayı temizle"
                  hitSlop={12}
                  onPress={() => setQuery('')}
                >
                  <Icon name="close" size={18} />
                </Pressable>
              )}
            </View>
            {!query && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setTab(2)}
                style={[
                  s.card,
                  { backgroundColor: c.ink, overflow: 'hidden', padding: 21, gap: 8, borderWidth: 0 },
                ]}
              >
                <Rings />
                <Text style={[s.sub, { color: c.lime, fontWeight: '700' }]}>
                  {hits.length ? hits.length + ' ürün hedef fiyatında' : 'Fiyat takibi'}
                </Text>
                <Text style={[s.head, { color: c.white, maxWidth: '76%' }]}>
                  {preview ? preview.name + '\n' + euros(first.offer.priceCents) : 'Hedefini belirle'}
                </Text>
                <View style={s.row}>
                  <Text style={[s.sub, { flex: 1, color: c.white }]}>
                    {preview
                      ? first.store.name +
                        ' · ' +
                        distance(first.store.distanceM) +
                        ' · ' +
                        preview.size +
                        ' ' +
                        preview.unit +
                        (first.offer.membership ? ' · Üye' : '')
                      : 'Ürünü seç, beklediğin fiyatı yaz.'}
                  </Text>
                  <Icon name="arrow" color={c.lime} />
                </View>
              </Pressable>
            )}
            <Range value={prefs.radius} change={(radius) => patch({ radius })} />
            <Text style={s.section}>{query ? 'Sonuçlar' : 'Yakındaki fiyatlar'}</Text>
            {!matches.length ? (
              <Text style={s.sub}>Sonuç yok. Ürün adını veya barkodu kontrol et.</Text>
            ) : (
              <View style={s.card}>
                {matches.map((p, i) => {
                  const best = options(catalog, prefs, p.id).find((x) => !x.unavailable);
                  const selected = count(p.id) > 0;
                  return (
                    <View key={p.id} style={[s.row, i > 0 && s.thin, { gap: 6 }]}>
                      <Pressable
                        style={[s.row, { flex: 1 }]}
                        accessibilityRole="button"
                        onPress={() => open(p)}
                      >
                        <Tile icon={p.icon} />
                        <View style={s.flex}>
                          <Text style={s.title}>{p.name}</Text>
                          <Text style={s.sub}>{label(p)}</Text>
                          <Text style={s.sub}>
                            {best
                              ? best.store.name + ' · ' + distance(best.store.distanceM)
                              : 'Uygun teklif yok'}
                          </Text>
                        </View>
                        {best && (
                          <View style={{ alignItems: 'flex-end', gap: 3 }}>
                            <Text style={s.title}>{euros(best.offer.priceCents)}</Text>
                            {best.offer.priceCents < best.offer.regularCents ? (
                              <Text style={s.sub}>−{euros(best.offer.regularCents - best.offer.priceCents)}</Text>
                            ) : (
                              <Text style={s.sub}>Normal</Text>
                            )}
                            {best.offer.membership && (
                              <Text style={[s.sub, { color: c.orange }]}>Üye</Text>
                            )}
                          </View>
                        )}
                      </Pressable>
                      <Pressable
                        onPress={() => (selected ? setTab(1) : quantity(p.id, 1))}
                        accessibilityRole="button"
                        accessibilityLabel={p.name + (selected ? ' listemde' : ' listeme ekle')}
                        style={[
                          s.iconButton,
                          { backgroundColor: selected ? c.tint : c.lime, width: 39, height: 39 },
                        ]}
                        hitSlop={3}
                      >
                        <Icon name={selected ? 'check' : 'plus'} size={19} />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
            <Text style={s.sub}>
              Alarm mesafesi her ürüne özeldir. Yukarıdaki mesafe yalnızca arama ve sepeti etkiler.
            </Text>
          </>
        )}
        {tab === 1 && (
          <>
            <Text style={s.head}>Listem</Text>
            {list.length > 0 && (
              <>
                <View style={[s.card, { backgroundColor: c.ink, borderWidth: 0, padding: 20 }]}>
                  <Text style={[s.sub, { color: c.lime, fontWeight: '700' }]}>
                    {winning ? 'En uygun tam sepet' : 'Tek şubede tamamlanamadı'}
                  </Text>
                  {winning && (
                    <View style={s.row}>
                      <Text style={[s.head, { color: c.white, flex: 1 }]}>{winning.store.name}</Text>
                      <Text style={[s.head, { color: c.white }]}>{euros(winning.total!)}</Text>
                    </View>
                  )}
                  <Text style={[s.sub, { color: c.white }]}>
                    {winning
                      ? (next != null
                          ? 'İkinci tam sepete göre fark ' + euros(next - winning.total!)
                          : 'Bu mesafede tek tam sepet') +
                        ' · ' +
                        winning.store.walkMin +
                        ' dk yürüyüş'
                      : 'Mesafeyi artır veya eksik ürünlere bak.'}
                  </Text>
                </View>
                <Range value={prefs.radius} change={(radius) => patch({ radius })} />
                <View style={s.card}>
                  {results.map(({ store, total, missing }, i) => (
                    <View style={[s.row, i > 0 && s.thin]} key={store.id}>
                      <View style={s.flex}>
                        <Text style={s.title}>{store.name}</Text>
                        <Text style={s.sub}>
                          {distance(store.distanceM)} · {store.walkMin} dk
                        </Text>
                        {missing.length > 0 && (
                          <Text style={[s.sub, { color: c.orange }]}>
                            Eksik · {missing.map((id) => product(id)?.name || id).join(', ')}
                          </Text>
                        )}
                      </View>
                      <Text style={s.title}>{total === null ? '—' : euros(total)}</Text>
                    </View>
                  ))}
                  {!results.length && <Text style={s.sub}>Bu mesafede şube yok.</Text>}
                </View>
                <Text style={s.section}>Ürünlerim · {list.length}</Text>
                <View style={s.card}>
                  {list.map((p, i) => (
                    <View style={[s.row, i > 0 && s.thin]} key={p.id}>
                      <Pressable style={s.flex} onPress={() => open(p)}>
                        <Text style={s.title}>{p.name}</Text>
                        <Text style={s.sub}>{label(p)}</Text>
                      </Pressable>
                      <Pressable
                        style={[s.iconButton, { backgroundColor: c.bg }]}
                        accessibilityLabel={p.name + ' azalt'}
                        onPress={() => quantity(p.id, -1)}
                      >
                        <Icon name="minus" size={18} />
                      </Pressable>
                      <Text style={s.title}>{count(p.id)}</Text>
                      <Pressable
                        style={[s.iconButton, { backgroundColor: c.lime }]}
                        accessibilityLabel={p.name + ' artır'}
                        disabled={count(p.id) === 99}
                        onPress={() => quantity(p.id, 1)}
                      >
                        <Icon name="plus" size={18} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </>
            )}
            {!list.length && (
              <Text style={s.sub}>İlk ürününü eklediğinde şube toplamlarını burada göreceksin.</Text>
            )}
            <Button title="Ürün ekle" onPress={goHome} />
            <Text style={s.sub}>
              Yalnızca tüm ürünleri uygun fiyat ve stok bilgisiyle bulunan şubeler kıyaslanır. Yol
              maliyeti hariçtir.
            </Text>
          </>
        )}
        {tab === 2 && (
          <>
            <Text style={s.head}>Alarmlar</Text>
            <View style={s.card}>
              <View style={s.row}>
                <View style={s.flex}>
                  <Text style={s.title}>Saat önizlemesi</Text>
                  <Text style={s.sub}>Yalnızca bu ekranda gösterilir.</Text>
                </View>
                <Toggle
                  label="Saat önizlemesi"
                  value={prefs.watch}
                  change={(watch) => patch({ watch })}
                />
              </View>
              {prefs.watch && (
                <>
                  <View
                    style={{
                      alignSelf: 'center',
                      width: 226,
                      maxWidth: '98%',
                      borderWidth: 6,
                      borderColor: '#34413A',
                      backgroundColor: '#11231E',
                      borderRadius: 49,
                      padding: 22,
                      gap: 7,
                    }}
                  >
                    <View style={s.row}>
                      <Icon name="leaf" color={c.lime} size={18} />
                      <Text style={[s.title, { flex: 1, color: c.lime }]}>piko</Text>
                      <Text style={[s.sub, { color: c.white }]}>{prefs.at}</Text>
                    </View>
                    <Text style={[s.title, { color: c.white }]}>
                      {preview
                        ? preview.name + ' · ' + preview.size + ' ' + preview.unit
                        : 'Hedef bekleniyor'}
                    </Text>
                    {preview && (
                      <>
                        <Text style={[s.head, { color: c.white }]}>{euros(first.offer.priceCents)}</Text>
                        <Text style={[s.sub, { color: c.white }]}>
                          {first.store.name} · {distance(first.store.distanceM)}
                          {first.offer.membership ? ' · Üye' : ''}
                        </Text>
                        <Pressable
                          onPress={() => open(preview)}
                          style={[s.button, { padding: 10, backgroundColor: c.lime }]}
                        >
                          <Text style={s.title}>İncele</Text>
                        </Pressable>
                      </>
                    )}
                  </View>
                  <Text style={s.sub}>Örnek özet saati · Berlin</Text>
                  <View style={s.wrap}>
                    {['08:30', '12:30', '18:00'].map((at) => (
                      <Chip key={at} active={prefs.at === at} label={at} onPress={() => patch({ at })} />
                    ))}
                  </View>
                </>
              )}
              <Text style={s.sub}>
                Şu anki eşleşmelerden en yakını gösterilir. Gerçek bildirim gönderilmez.
              </Text>
            </View>
            <Text style={s.section}>Fiyat takibi · {alerts.filter((a) => a.enabled).length} açık</Text>
            {alerts.length ? (
              <View style={s.card}>
                {alerts.map((a, i) => {
                  const p = product(a.productId);
                  const match = hit(catalog, prefs, a);
                  return p ? (
                    <View key={a.id} style={[s.row, i > 0 && s.thin]}>
                      <Pressable style={s.flex} onPress={() => open(p)}>
                        <Text style={s.title}>
                          {p.name} · {p.size} {p.unit}
                        </Text>
                        <Text style={s.sub}>
                          Hedef {euros(a.targetCents)} · {distance(a.radiusM)}
                        </Text>
                        <Text style={[s.sub, { color: match ? c.ink : c.muted, fontWeight: '600' }]}>
                          {!a.enabled
                            ? 'Duraklatıldı'
                            : match
                              ? match.store.name + ' · ' + euros(match.offer.priceCents)
                              : 'Uygun fiyat bekleniyor'}
                        </Text>
                      </Pressable>
                      <Toggle
                        label={p.name + ' alarmı'}
                        value={a.enabled}
                        disabled={busy}
                        change={(enabled) => edit({ ...a, enabled })}
                      />
                    </View>
                  ) : null;
                })}
              </View>
            ) : (
              <Text style={s.sub}>Henüz bir alarm yok.</Text>
            )}
            <Button title="Alarm için ürün seç" onPress={goHome} />
          </>
        )}
        <Text style={[s.sub, { textAlign: 'center' }]}>
          Örnek şubeler · {berlin.format(new Date(state.asOf))} · Berlin
        </Text>
      </ScrollView>
      <View style={s.nav}>
        {tabs.map(([icon, title], i) => (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === i }}
            style={s.tab}
            key={icon}
            onPress={() => setTab(i)}
          >
            <View
              style={{
                paddingHorizontal: 20,
                paddingVertical: 5,
                borderRadius: 18,
                backgroundColor: tab === i ? c.lime : c.white,
              }}
            >
              <Icon name={icon} size={21} />
            </View>
            <Text
              style={[
                s.sub,
                { fontWeight: tab === i ? '700' : '500', color: tab === i ? c.ink : c.muted },
              ]}
            >
              {title}
            </Text>
          </Pressable>
        ))}
      </View>
      <Modal
        visible={settings || !!pick}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={close}
      >
        <SafeAreaView style={s.page} edges={Platform.OS === 'ios' ? ['bottom'] : ['top', 'bottom']}>
          <KeyboardAvoidingView style={s.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
              <View style={s.row}>
                {pick && <Tile icon={pick.icon} />}
                <View style={s.flex}>
                  <Text style={[s.head, { fontSize: 25 }]}>{pick ? pick.name : 'Tercihlerim'}</Text>
                  <Text style={s.sub}>{pick ? label(pick) : 'Berlin · Mitte'}</Text>
                </View>
                <Pressable
                  accessibilityLabel="Kapat"
                  accessibilityRole="button"
                  onPress={close}
                  style={s.iconButton}
                >
                  <Icon name="close" />
                </Pressable>
              </View>
              {settings && (
                <>
                  <Text style={s.section}>Arama ve sepet mesafesi</Text>
                  <Range value={prefs.radius} change={(radius) => patch({ radius })} />
                  <Text style={s.sub}>
                    Mesafeler örnek bir başlangıç noktasına göredir. Konumuna erişilmez.
                  </Text>
                  <Text style={s.section}>Mağaza üyeliklerim</Text>
                  <Text style={s.sub}>Üye fiyatını kıyaslamaya katmak için şubeyi seç.</Text>
                  <View style={s.card}>
                    {stores.map((store, i) => (
                      <View key={store.id} style={[s.row, i > 0 && s.thin]}>
                        <View style={s.flex}>
                          <Text style={s.title}>{store.name}</Text>
                          <Text style={s.sub}>
                            {store.area} · {distance(store.distanceM)}
                          </Text>
                        </View>
                        <Toggle
                          label={store.name + ' üyeliği'}
                          value={prefs.members.includes(store.id)}
                          change={(v) => membership(store.id, v)}
                        />
                      </View>
                    ))}
                  </View>
                  <Button title="Tamam" onPress={close} />
                </>
              )}
              {pick && (
                <>
                  <Button
                    quiet={!!count(pick.id)}
                    title={count(pick.id) ? 'Listemde · ' + count(pick.id) + ' adet' : 'Listeme ekle'}
                    onPress={() => {
                      if (!count(pick.id)) quantity(pick.id, 1);
                      close();
                      setTab(1);
                    }}
                  />
                  <Text style={s.section}>Fiyat alarmı</Text>
                  <Text style={s.sub}>Yalnızca hedef fiyatına inen veya altına düşen indirimli ürünler eşleşir.</Text>
                  <View style={s.card}>
                    <View style={s.row}>
                      <Text style={s.title}>Hedef fiyat</Text>
                      <TextInput
                        accessibilityLabel="Hedef fiyat"
                        keyboardType="decimal-pad"
                        value={target}
                        onChangeText={setTarget}
                        maxLength={8}
                        placeholder="0,00"
                        placeholderTextColor={c.muted}
                        style={[
                          s.input,
                          { textAlign: 'right', borderBottomWidth: 1, borderColor: c.line },
                        ]}
                      />
                      <Text style={s.title}>€</Text>
                      <Toggle label="Alarm açık" value={enabled} change={setEnabled} />
                    </View>
                    <Text style={s.sub}>Alarm mesafesi · {distance(range)}</Text>
                    <Range value={range} change={setRange} />
                    {!parseCents(target) && (
                      <Text style={s.hint}>Pozitif bir fiyat gir. Örneğin 4,50.</Text>
                    )}
                    <Button
                      title={current ? 'Alarmı güncelle' : 'Alarmı kaydet'}
                      disabled={!parseCents(target) || busy}
                      onPress={() =>
                        edit(
                          {
                            id: current?.id || 'local-' + pick.id,
                            productId: pick.id,
                            targetCents: parseCents(target),
                            radiusM: range,
                            enabled,
                          },
                          false,
                          true,
                        )
                      }
                    />
                    {current && (
                      <Button
                        disabled={busy}
                        title="Alarmı sil"
                        quiet
                        onPress={() => edit(current, true, true)}
                      />
                    )}
                  </View>
                  <Text style={s.section}>Şube fiyatları · {distance(shownRadius)}</Text>
                  <View style={s.card}>
                    {!offers.length && <Text style={s.sub}>Bu mesafede güncel teklif yok.</Text>}
                    {offers.map(({ store, offer, unavailable }, i) => (
                      <View style={[{ gap: 4 }, i > 0 && s.thin]} key={offer.id}>
                        <View style={s.row}>
                          <Text style={[s.title, { flex: 1 }]}>{store.name}</Text>
                          <Text style={s.title}>{euros(offer.priceCents)}</Text>
                        </View>
                        <Text style={s.sub}>
                          {distance(store.distanceM)} · {store.walkMin} dk ·{' '}
                          {unitPrice(pick, offer.priceCents)}
                        </Text>
                        <Text style={[s.sub, { color: unavailable ? c.orange : c.ink }]}>
                          {unavailable || (offer.membership ? 'Üye fiyatı · Stokta' : 'Stokta')}
                          {offer.priceCents < offer.regularCents
                            ? ' · Normal ' + euros(offer.regularCents)
                            : ' · Normal fiyat'}
                        </Text>
                        <Text style={s.sub}>
                          {offer.source} · {berlin.format(new Date(offer.updatedAt))}
                        </Text>
                        <Text style={s.sub}>Bitiş · {berlin.format(new Date(offer.endsAt))}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={s.sub}>
                    Berlin saati. Arama ve alarm mesafelerinden geniş olanındaki şubeler gösterilir.
                    Stok, üyelik veya güncellik koşulunu sağlamayan fiyatlar sepete ve alarmlara
                    katılmaz.
                  </Text>
                </>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <Screen />
    </SafeAreaProvider>
  );
}
