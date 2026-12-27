import React, { useState, useEffect, useContext, createContext } from 'react';
import { createRoot } from 'react-dom/client';
import {
  LayoutGrid,
  Tag,
  MapPin,
  Store,
  Bell,
  History,
  Smartphone,
  PanelsTopLeft,
  ArrowUpRight,
  ChevronRight,
  Check,
  Plus,
  Search,
  X,
  SlidersHorizontal,
  Menu,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  Clock3,
  ScanLine,
  Sparkles,
  Leaf,
  CircleHelp,
  Package,
  ShoppingBag,
} from 'lucide-react';
import seed from '../../fixtures/seed.json';
import {
  amount,
  price,
  fold,
  stockName,
  statusName,
  getStatus,
  compare,
  check,
  time,
  distance,
  transitions,
  localAI,
} from './domain.mjs';
import { Pack, Logo, MapSketch } from './visuals.jsx';
const C = createContext(null),
  usePiko = () => useContext(C);
const offline = window.PIKO_OFFLINE || location.protocol === 'file:';
const nav = [
  ['home', 'Genel bakış', LayoutGrid],
  ['offers', 'Teklifler', Tag],
  ['stores', 'Şubeler', Store],
  ['alerts', 'Alarmlar', Bell],
  ['ai', 'AI stüdyosu', Sparkles],
  ['preview', 'Mobil ve saat', Smartphone],
  ['audit', 'İşlem geçmişi', History],
];
const act = {
  created: 'Oluşturuldu',
  published: 'Yayımlandı',
  rejected: 'Kapatıldı',
  superseded: 'Yenilendi',
};
const getStore = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
const remember = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};
const val = (e) => Object.fromEntries(new FormData(e.currentTarget));
const euros = (t) => Math.round(Number(String(t).replace(',', '.')) * 100);
function App() {
  const [s, set] = useState(() => (offline ? getStore('piko-v1', seed) : null)),
    [page, P] = useState('home'),
    [modal, M] = useState(null),
    [toast, T] = useState(''),
    [filters, F] = useState({}),
    [menu, open] = useState(false),
    [busy, B] = useState(false),
    [error, E] = useState(''),
    [token, K] = useState(''),
    [prefs, pref] = useState(() =>
      getStore('piko-pref', { list: ['p1', 'p2', 'p5'], members: [], radius: 1500 }),
    ),
    [dialogErr, DE] = useState('');
  const go = (to, params = {}) => {
    P(to);
    F(params);
    open(false);
    M(null);
    window.scrollTo(0, 0);
  };
  const show = (arg) => {
    DE('');
    M(arg);
  };
  const tip = (t) => {
    T(t);
    clearTimeout(window._tip);
    window._tip = setTimeout(() => T(''), 3400);
  };
  const call = async (path, body, key = token) => {
    const res = await fetch(path, {
      cache: 'no-store',
      headers: {
        ...(key ? { Authorization: 'Bearer ' + key } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw Error(data?.error || 'Sunucuya erişilemedi.');
    return data;
  };
  async function refresh(key = token) {
    try {
      if (!offline) set(await call('/api/admin/state', null, key));
      E('');
    } catch (e) {
      E(e.message);
      throw e;
    }
  }
  useEffect(() => {
    if (!offline) refresh().catch(() => {});
    const keydown = (e) => {
      if (e.key === 'Escape') {
        M(null);
        open(false);
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, []);
  useEffect(() => {
    remember('piko-pref', prefs);
  }, [prefs]);
  const save = async (path, body, message) => {
    if (busy) return;
    B(true);
    try {
      if (offline) {
        const next = transitions(s, path, body);
        set(next);
        remember('piko-v1', next);
      } else {
        await call(path, body);
        await refresh();
      }
      show(null);
      tip(message);
    } catch (e) {
      DE(e.message);
      tip(e.message);
    } finally {
      B(false);
    }
  };
  const ai = (task, data) =>
    offline ? Promise.resolve(localAI(task, data, s)) : call('/api/admin/' + task, data);
  if (!s || error)
    return (
      <div className="login">
        <div className="panel block">
          <Logo />
          {error ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const key = val(e).key;
                K(key);
                refresh(key).catch(() => {});
              }}
            >
              <h2>Yönetim oturumu</h2>
              <p>{error}</p>
              <Field title="Yönetim anahtarı">
                <input type="password" name="key" autoComplete="off" />
              </Field>
              <button className="primary">Bağlan</button>
            </form>
          ) : (
            <p>Veriler alınıyor…</p>
          )}
        </div>
      </div>
    );
  const product = (id) => s.products.find((p) => p.id === id),
    store = (id) => s.stores.find((p) => p.id === id),
    status = (o) => getStatus(o, s.asOf),
    pending = s.offers.filter((o) => status(o) === 'pending'),
    published = s.offers.filter((o) => status(o) === 'published');
  const Page = {
    home: Home,
    offers: Offers,
    stores: Stores,
    alerts: Alerts,
    ai: Studio,
    preview: Preview,
    audit: Audit,
  }[page];
  return (
    <C.Provider
      value={{
        s,
        product,
        store,
        pending,
        published,
        status,
        page,
        go,
        show,
        tip,
        filters,
        F,
        prefs,
        pref,
        save,
        busy,
        dialogErr,
        ai,
      }}
    >
      <div className={'shell ' + (menu ? 'showMenu' : '')}>
        {menu && <div className="veil" onClick={() => open(false)} />}
        <aside>
          <Logo />
          <div className="workspace">
            <div className="storeIcon">
              <Store size={18} />
            </div>
            <div>
              <b>Berlin</b>
              <small>Pilot bölge · EUR</small>
            </div>
          </div>
          {nav.map(([k, name, I], i) => (
            <React.Fragment key={k}>
              {[0, 4].includes(i) && (
                <label className="label">{i === 0 ? 'OPERASYON' : 'ARAÇLAR'}</label>
              )}
              <button className={'nav ' + (k === page ? 'on' : '')} onClick={() => go(k)}>
                <I />
                {name}
                {k === 'offers' && pending.length > 0 && <em>{pending.length}</em>}
              </button>
            </React.Fragment>
          ))}
          <div className="asideFoot">
            <button className="nav" onClick={() => show({ type: 'help' })}>
              <CircleHelp />
              Kullanım rehberi
            </button>
            <div className="profile">
              <b className="avatar">PO</b>
              <div>
                <b>Piko Operasyon</b>
                <small>Yönetici · Demo</small>
              </div>
            </div>
          </div>
        </aside>
        <main>
          <header>
            <button className="bare menu" aria-label="Menü" onClick={() => open(true)}>
              <Menu />
            </button>
            <span className="crumb">
              Çalışma alanı <ChevronRight size={14} />
            </span>
            <b>{nav.find((x) => x[0] === page)[1]}</b>
            <div className="push" />
            <div className="mode">
              <i />
              {offline ? 'Çevrimdışı demo' : 'Yerel API'}
            </div>
            <button
              className="icon"
              title={offline ? 'Demoyu sıfırla' : 'Yenile'}
              aria-label={offline ? 'Demoyu sıfırla' : 'Yenile'}
              onClick={() =>
                offline
                  ? show({ type: 'reset' })
                  : refresh()
                      .then(() => tip('Veriler yenilendi'))
                      .catch(() => {})
              }
            >
              <RefreshCw />
            </button>
            <button className="outline" onClick={() => go(page === 'preview' ? 'home' : 'preview')}>
              {page === 'preview' ? <PanelsTopLeft /> : <Smartphone />}
              <span>{page === 'preview' ? 'Yönetim' : 'Mobil önizleme'}</span>
            </button>
          </header>
          <section className="content">
            <Page />
          </section>
        </main>
        {modal && (
          <Modal
            key={modal.type}
            spec={modal}
            reset={() => {
              set(seed);
              remember('piko-v1', seed);
              pref({ list: ['p1', 'p2', 'p5'], members: [], radius: 1500 });
              go('home');
              tip('Örnek veriler geri yüklendi');
            }}
          />
        )}
        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </div>
    </C.Provider>
  );
}
function Title({ title, sub, button }) {
  return (
    <div className="title">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {button}
    </div>
  );
}
function New() {
  const { show } = usePiko();
  return (
    <button className="primary" onClick={() => show({ type: 'new' })}>
      <Plus />
      Yeni teklif
    </button>
  );
}
function Home() {
  const { pending, published, go, s, show } = usePiko();
  const stats = [
    ['Yayındaki teklif', published.length, Tag, 'offers', { tab: 'published' }],
    ['Onay bekleyen', pending.length, Clock3, 'offers', { tab: 'pending' }],
    ['Aktif alarm', s.alerts.filter((a) => a.enabled).length, Bell, 'alerts'],
    ['Market şubesi', s.stores.length, Store, 'stores'],
  ];
  return (
    <>
      <Title
        title="Genel bakış"
        sub={'Berlin · ' + time(s.asOf) + ' itibarıyla örnek veriler'}
        button={<New />}
      />
      <div className="stats">
        {stats.map(([k, n, I, p, o], i) => (
          <button key={k} className="panel stat" onClick={() => go(p, o)}>
            <span className={'statIcon c' + i}>
              <I />
            </span>
            <div>
              <small>{k}</small>
              <strong>{n}</strong>
            </div>
            <ArrowUpRight className="faint" />
          </button>
        ))}
      </div>
      <div className="dashboard">
        <article className="panel">
          <div className="row block">
            <div>
              <h2>Onay kuyruğu</h2>
              <p>Yayından önce kontrol edilecek fiyatlar</p>
            </div>
            <button className="link" onClick={() => go('offers', { tab: 'pending' })}>
              Tümü <ArrowRight />
            </button>
          </div>
          <OfferTable compact rows={pending.slice(0, 6)} />
        </article>
        <article className="panel">
          <div className="row block">
            <h2>Şube kapsamı</h2>
            <button className="link" onClick={() => go('stores')}>
              Detay <ArrowRight />
            </button>
          </div>
          <div className="map">
            <MapSketch />
          </div>
          <div className="padded">
            <div className="row mist">
              <span>Şube</span>
              <span>Yayında</span>
            </div>
            {s.stores.map((m, i) => (
              <button
                key={m.id}
                className="row branch"
                onClick={() => go('offers', { store: m.id, tab: 'published' })}
              >
                <span className={'num c' + i}>{i + 1}</span>
                <div>
                  <b>{m.name}</b>
                  <small>
                    {m.area} · {distance(m.distanceM)}
                  </small>
                </div>
                <strong>{published.filter((o) => o.storeId === m.id).length}</strong>
                <ChevronRight />
              </button>
            ))}
          </div>
        </article>
      </div>
      <button className="explain row" onClick={() => go('ai')}>
        <ScanLine />
        <div>
          <h3>Ürün eşleştirmeyi dene</h3>
          <p>Ambalaj ölçüsünü ve ürün adını katalogla karşılaştır.</p>
        </div>
        <ArrowRight />
      </button>
    </>
  );
}
function Empty({ text }) {
  return (
    <div className="empty">
      <Package />
      <p>{text}</p>
    </div>
  );
}
function Product({ p }) {
  return (
    <div className="prod">
      <Pack p={p} />
      <div>
        <b>{p.name}</b>
        <small>
          {p.brand} · {amount(p)}
        </small>
      </div>
    </div>
  );
}
function OfferTable({ rows, compact = false }) {
  const { show, status, store, product } = usePiko();
  return rows.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>Ürün</th>
            <th>Şube</th>
            <th>Fiyat</th>
            {!compact && (
              <>
                <th>Kaynak</th>
                <th>Durum</th>
              </>
            )}
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id} onClick={() => show({ type: 'review', id: o.id })}>
              <td>
                <Product p={product(o.productId)} />
              </td>
              <td>
                {store(o.storeId).name}
                <small>{compact ? o.source : stockName[o.stock]}</small>
              </td>
              <td>
                <b>{price(o.priceCents)}</b>
                {o.membership ? (
                  <small>Kartla</small>
                ) : (
                  <small>
                    {o.priceCents < o.regularCents ? (
                      <del>{price(o.regularCents)}</del>
                    ) : (
                      'Normal fiyat'
                    )}
                  </small>
                )}
              </td>
              {!compact && (
                <>
                  <td>{o.source}</td>
                  <td>
                    <span className={'badge ' + status(o)}>{statusName[status(o)]}</span>
                  </td>
                </>
              )}
              <td>
                <button
                  className={compact ? 'inspect' : 'bare'}
                  aria-label={product(o.productId).name + ' incele'}
                >
                  {compact ? 'İncele' : <ChevronRight />}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty text="Bu görünümde gösterilecek teklif yok." />
  );
}
function Offers() {
  const { s, status, product, store, filters, F } = usePiko(),
    { tab = 'all', query = '', store: m = '' } = filters;
  const rows = s.offers.filter((o) => {
    const p = product(o.productId);
    return (
      (tab === 'all' || status(o) === tab) &&
      (!m || o.storeId === m) &&
      fold([p.name, p.brand, p.barcode, store(o.storeId).name].join(' ')).includes(fold(query))
    );
  });
  return (
    <>
      <Title
        title="Teklifler"
        sub="Fiyatları incele, onayla veya yayından kaldır."
        button={<New />}
      />
      <div className="panel">
        <div className="tools">
          <div className="search">
            <Search />
            <input
              value={query}
              onChange={(e) => F({ ...filters, query: e.target.value })}
              placeholder="Ürün, marka, barkod…"
            />
          </div>
          <select
            aria-label="Şube"
            value={m}
            onChange={(e) => F({ ...filters, store: e.target.value })}
          >
            <option value="">Tüm şubeler</option>
            {s.stores.map((q) => (
              <option value={q.id} key={q.id}>
                {q.name}
              </option>
            ))}
          </select>
        </div>
        <div className="tabs">
          {Object.entries({ all: 'Tümü', ...statusName }).map(([k, n]) => (
            <button
              key={k}
              onClick={() => F({ ...filters, tab: k })}
              className={tab === k ? 'active' : ''}
            >
              {n}
            </button>
          ))}
          <small>{rows.length} kayıt</small>
        </div>
        <OfferTable rows={rows} />
      </div>
    </>
  );
}
function Stores() {
  const { s, go, published, pending } = usePiko();
  return (
    <>
      <Title
        title="Market şubeleri"
        sub="Kurgusal şubeler · Uzaklık ve yürüyüş süresi örnek değerler."
      />
      <div className="cards">
        {s.stores.map((m, i) => (
          <article key={m.id} className="panel block">
            <div className="row">
              <div className={'statIcon c' + i}>
                <Store />
              </div>
              <h2>{m.name}</h2>
              <span className="push" />
              <b>{distance(m.distanceM)}</b>
            </div>
            <p>
              {m.area} · Yürüyerek {m.walkMin} dk.
            </p>
            <hr />
            <div className="row">
              <b>
                {published.filter((o) => o.storeId === m.id).length} yayında ·{' '}
                {pending.filter((o) => o.storeId === m.id).length} bekliyor
              </b>
              <button className="link" onClick={() => go('offers', { store: m.id })}>
                Teklifler <ArrowRight />
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
function Audit() {
  const { s, product, store } = usePiko();
  return (
    <>
      <Title title="İşlem geçmişi" sub="Yeni kayıt, onay ve geri çekme kararları." />
      <div className="panel">
        {!s.audit.length ? (
          <Empty text="Henüz işlem yok. Teklif onayladığında burada görünecek." />
        ) : (
          s.audit.map((a, i) => {
            const o = s.offers.find((o) => o.id === a.offerId);
            return (
              <div key={i} className="row block record">
                <History />
                <div>
                  <b>
                    {act[a.action] || a.action} ·{' '}
                    {o ? product(o.productId).name + ' / ' + store(o.storeId).name : a.offerId}
                  </b>
                  <p>{a.reason}</p>
                </div>
                <span className="push" />
                <small>{time(a.at)}</small>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
function Field({ title, children }) {
  return (
    <label className="field">
      <span>{title}</span>
      {children}
    </label>
  );
}
function best(s, prefs, a) {
  return s.offers
    .filter(
      (o) =>
        o.productId === a.productId &&
        !check(
          o,
          s.stores.find((st) => st.id === o.storeId),
          s.asOf,
          a.radiusM,
          prefs.members,
          a,
        ),
    )
    .sort((a, b) => a.priceCents - b.priceCents)[0];
}
function Alerts() {
  const { s, prefs, show, product, store, save } = usePiko();
  return (
    <>
      <Title
        title="Fiyat alarmları"
        sub="Tek örnek kullanıcı · Şartları sağlayan en düşük fiyat gösterilir. Bildirim gönderilmez."
        button={
          <button className="primary" onClick={() => show({ type: 'alarm' })}>
            <Plus />
            Alarm kur
          </button>
        }
      />
      <div className="cards">
        {s.alerts.map((a) => {
          const hit = best(s, prefs, a);
          return (
            <article className="panel block" key={a.id}>
              <div className="row">
                <Product p={product(a.productId)} />
                <span className="push" />
                <button
                  className={'switch ' + (a.enabled ? 'yes' : '')}
                  aria-label="Alarm durumunu değiştir"
                  role="switch"
                  aria-checked={a.enabled}
                  onClick={() =>
                    save('/api/alerts', { ...a, enabled: !a.enabled }, 'Alarm güncellendi')
                  }
                >
                  <i />
                </button>
              </div>
              <hr />
              <div className="row">
                <strong>Hedef {price(a.targetCents)}</strong>
                <span> · {distance(a.radiusM)}</span>
                <button className="link" onClick={() => show({ type: 'alarm', id: a.productId })}>
                  Düzenle
                </button>
              </div>
              <p>
                {!a.enabled
                  ? 'Duraklatıldı'
                  : hit
                    ? store(hit.storeId).name +
                      ' · ' +
                      price(hit.priceCents) +
                      ' · Hedef karşılandı'
                    : 'Uygun fiyat bekleniyor'}
              </p>
            </article>
          );
        })}
      </div>
    </>
  );
}
function Modal({ spec: { type, id }, reset }) {
  const { s, save, busy, product, store, status, dialogErr, go, show, tip } = usePiko(),
    [err, setErr] = useState('');
  const o = s.offers.find((o) => o.id === id),
    a = s.alerts.find((a) => a.productId === id);
  const [pid, setP] = useState(type === 'alarm' && id ? id : 'p1');
  const existing = s.alerts.find((a) => a.productId === pid);
  const submit = (e) => {
    e.preventDefault();
    const f = val(e);
    setErr('');
    if (type === 'review') {
      if (!f.reason.trim()) return setErr('Karar için kısa bir gerekçe yaz.');
      const choice = e.nativeEvent.submitter?.value;
      if (!['published', 'rejected'].includes(choice)) return;
      return save(
        '/api/admin/offers/' + id + '/review',
        { status: choice, reason: f.reason },
        choice === 'published' ? 'Teklif yayımlandı' : 'Teklif kapatıldı',
      );
    }
    if (type === 'alarm')
      return save(
        '/api/alerts',
        {
          productId: f.productId,
          targetCents: euros(f.price),
          radiusM: +f.radius,
          enabled: f.enabled === 'on',
        },
        'Alarm kaydedildi',
      );
    if (!f.source.trim()) return setErr('Fiyat kaynağını belirt.');
    if (euros(f.price) > euros(f.regular)) return setErr('Teklif fiyatı normal fiyatı aşamaz.');
    save(
      '/api/admin/offers',
      {
        productId: f.productId,
        storeId: f.storeId,
        stock: f.stock,
        priceCents: euros(f.price),
        regularCents: euros(f.regular),
        source: f.source,
        membership: f.member === 'on',
        endsAt: new Date(Date.parse(s.asOf) + 3600000 * Number(f.hours)).toISOString(),
      },
      'Teklif onay kuyruğuna eklendi',
    );
  };
  const close = () => show(null);
  return (
    <div
      className="overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="panel modal" role="dialog" aria-modal="true" aria-label="İşlem">
        <div className="row">
          <h2>
            {
              {
                review: 'Teklifi incele',
                alarm: 'Fiyat alarmı',
                new: 'Yeni teklif',
                help: 'Kullanım rehberi',
                reset: 'Demoyu sıfırla',
              }[type]
            }
          </h2>
          <button className="bare" autoFocus aria-label="Kapat" onClick={close}>
            <X />
          </button>
        </div>
        <hr />
        {type === 'help' ? (
          <>
            <p>
              Berlin’deki dört örnek şubeyi yönetiyorsun. Veriler kurgusal, bildirimler önizlemedir.
            </p>
            <ol>
              <li>Bekleyen teklifi incele. Bir gerekçe girip yayımla.</li>
              <li>“Mobil ve saat” bölümünde ürünü bulup listeye ekle.</li>
              <li>Fiyat alarmını ayarla. Eşleşmeyi saat görünümünde incele.</li>
              <li>AI stüdyosunda farklı dillerde ürün adı ve paket dene.</li>
            </ol>
            <p>
              {offline
                ? 'Bu dosyada saat sabittir ve veriler tarayıcıda tutulur. Python servisi için ZIP içindeki başlatıcıyı çalıştır.'
                : 'API modunda veri yerel SQLite dosyasına yazılır. Yenile simgesiyle son durumu al.'}
            </p>
          </>
        ) : type === 'reset' ? (
          <>
            <p>Bu tarayıcıdaki örnek değişiklikler silinecek. Başlangıç verilerine dönülsün mü?</p>
            <div className="actions">
              <button className="outline" onClick={close}>
                Vazgeç
              </button>
              <button className="primary" onClick={reset}>
                Sıfırla
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={submit}>
            {o && type === 'review' ? (
              <>
                <div className="row">
                  <Product p={product(o.productId)} />
                  <span className={'badge ' + status(o)}>{statusName[status(o)]}</span>
                </div>
                <div className="detail">
                  {[
                    ['Market', store(o.storeId).name],
                    ['Barkod', product(o.productId).barcode],
                    ['Normal / teklif', price(o.regularCents) + ' / ' + price(o.priceCents)],
                    ['Stok', stockName[o.stock]],
                    ['Üyelik', o.membership ? 'Gerekli' : 'Gerekmiyor'],
                    ['Kaynak', o.source],
                    ['Güncellendi', time(o.updatedAt)],
                    ['Geçerlilik sonu', time(o.endsAt)],
                  ].map(([k, v]) => (
                    <div className="row" key={k}>
                      <span>{k}</span>
                      <b>{v}</b>
                    </div>
                  ))}
                </div>
                {['pending', 'published'].includes(status(o)) && (
                  <>
                    <Field title="İşlem gerekçesi">
                      <input
                        name="reason"
                        required
                        maxLength="500"
                        placeholder="Örn. Şube fiyatı doğrulandı"
                      />
                    </Field>
                    <div className="actions">
                      <button
                        type="submit"
                        disabled={busy}
                        value="rejected"
                        className="outline danger"
                      >
                        {o.status === 'published' ? 'Yayından kaldır' : 'Reddet'}
                      </button>
                      {o.status === 'pending' && (
                        <button disabled={busy} type="submit" value="published" className="primary">
                          <Check />
                          Yayımla
                        </button>
                      )}
                    </div>
                  </>
                )}
              </>
            ) : (
              <>
                <Field title="Ürün">
                  <select name="productId" value={pid} onChange={(e) => setP(e.target.value)}>
                    {s.products.map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.brand} · {p.name} · {amount(p)}
                      </option>
                    ))}
                  </select>
                </Field>
                {type === 'new' ? (
                  <>
                    <Field title="Şube">
                      <select name="storeId">
                        {s.stores.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <div key={pid} className="pair">
                      <Field title="Normal fiyat (€)">
                        <input
                          required
                          name="regular"
                          type="number"
                          min=".01"
                          max="1000000"
                          step=".01"
                          defaultValue={pid === 'p1' ? '6.40' : ''}
                        />
                      </Field>
                      <Field title="Teklif fiyatı (€)">
                        <input
                          required
                          name="price"
                          type="number"
                          min=".01"
                          max="1000000"
                          step=".01"
                          defaultValue={pid === 'p1' ? '4.50' : ''}
                        />
                      </Field>
                    </div>
                    <div className="pair">
                      <Field title="Stok">
                        <select name="stock">
                          {Object.entries(stockName).map(([v, k]) => (
                            <option key={v} value={v}>
                              {k}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field title="Süre (saat)">
                        <input
                          name="hours"
                          defaultValue="12"
                          type="number"
                          required
                          min="1"
                          max="24"
                        />
                      </Field>
                    </div>
                    <Field title="Fiyat kaynağı">
                      <input required name="source" maxLength={160} defaultValue="Mağaza" />
                    </Field>
                    <label className="check">
                      <input name="member" type="checkbox" /> Üyelik gerekiyor
                    </label>
                  </>
                ) : (
                  <div key={pid}>
                    <div className="pair">
                      <Field title="Hedef fiyat (€)">
                        <input
                          required
                          name="price"
                          type="number"
                          min=".01"
                          max="1000000"
                          step=".01"
                          defaultValue={
                            (existing?.targetCents ||
                              s.offers.find((o) => o.productId === pid)?.priceCents ||
                              500) / 100
                          }
                        />
                      </Field>
                      <Field title="Mesafe (m)">
                        <input
                          name="radius"
                          type="number"
                          min="1"
                          max="100000"
                          required
                          defaultValue={existing?.radiusM || 1500}
                        />
                      </Field>
                    </div>
                    <label className="check">
                      <input
                        type="checkbox"
                        name="enabled"
                        defaultChecked={existing?.enabled ?? true}
                      />{' '}
                      Aktif
                    </label>
                    <p>
                      {existing
                        ? 'Bu ürünün mevcut alarmı güncellenir.'
                        : 'Yalnız stokta olan ve koşullarını karşılayan teklifler değerlendirilir.'}
                    </p>
                  </div>
                )}
                <div className="actions">
                  <button className="outline" type="button" onClick={close}>
                    Vazgeç
                  </button>
                  <button className="primary" disabled={busy}>
                    {type === 'new' ? 'İncelemeye ekle' : 'Kaydet'}
                  </button>
                </div>
              </>
            )}
            {(err || dialogErr) && (
              <p className="danger" role="alert">
                {err || dialogErr}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
function Studio() {
  const { s, ai, prefs, product, store } = usePiko();
  const [task, t] = useState('match'),
    [q, Q] = useState('Kora Filterkaffee 250 g'),
    [barcode, code] = useState(''),
    [r, R] = useState(null),
    [err, E] = useState(''),
    [loading, run] = useState(false);
  const [aid, A] = useState(s.alerts[0]?.id),
    a = s.alerts.find((a) => a.id === aid),
    [oid, O] = useState('');
  const opts = s.offers.filter((o) => o.productId === a?.productId),
    o = opts.find((x) => x.id === oid) || opts[0];
  const clear = () => {
    E('');
    R(null);
  };
  const execute = async () => {
    clear();
    run(true);
    try {
      let input = { asOf: s.asOf, memberStoreIds: prefs.members };
      R(
        await ai(
          task,
          task === 'match'
            ? { text: q.trim(), ...(barcode.trim() ? { barcode: barcode.trim() } : {}) }
            : task === 'rank'
              ? { ...input, radiusM: prefs.radius, productIds: prefs.list, offers: s.offers }
              : { ...input, offer: o, alert: a },
        ),
      );
    } catch (e) {
      E(e.message);
    } finally {
      run(false);
    }
  };
  return (
    <>
      <Title
        title="AI stüdyosu"
        sub={
          offline
            ? 'Çevrimdışı kural örneği · Gerçek Python eşleştiricisi yerel API modunda çalışır.'
            : 'Yerel Python servisi · Metin benzerliği, birim kontrolü ve açıklanabilir sıralama.'
        }
      />
      <div className="tabs">
        {['match', 'rank', 'draft'].map((k, i) => (
          <button
            key={k}
            disabled={loading}
            className={task === k ? 'active' : ''}
            onClick={() => {
              t(k);
              clear();
            }}
          >
            {['Ürün eşleştir', 'Fırsatları sırala', 'Alarmı dene'][i]}
          </button>
        ))}
      </div>
      <div className="cards">
        <div className="panel block">
          <h2>Girdi</h2>
          {task === 'match' ? (
            <>
              <Field title="Ürün adı ve paket">
                <input
                  value={q}
                  onChange={(e) => {
                    Q(e.target.value);
                    clear();
                  }}
                />
              </Field>
              <Field title="Barkod (isteğe bağlı)">
                <input
                  placeholder="2090000100013"
                  value={barcode}
                  onChange={(e) => {
                    code(e.target.value);
                    clear();
                  }}
                />
              </Field>
              <div className="chips">
                {['Kora Filterkaffee 250 g', 'Kora Filtre kahve', 'Vela Hafermilch 1000 ml'].map(
                  (x) => (
                    <button
                      key={x}
                      onClick={() => {
                        Q(x);
                        code('');
                        clear();
                      }}
                    >
                      {x}
                    </button>
                  ),
                )}
              </div>
            </>
          ) : task === 'rank' ? (
            <>
              <p>
                Mobil önizlemedeki liste, kartlar ve mesafe kullanılır. {prefs.list.length} ürün ·{' '}
                {distance(prefs.radius)}
              </p>
              {prefs.list.map((x) => (
                <Product key={x} p={product(x)} />
              ))}
            </>
          ) : a ? (
            <>
              <Field title="Kullanıcı alarmı">
                <select
                  value={aid}
                  onChange={(e) => {
                    A(e.target.value);
                    O('');
                    clear();
                  }}
                >
                  {s.alerts.map((x) => (
                    <option key={x.id} value={x.id}>
                      {product(x.productId).name} · {amount(product(x.productId))} ·{' '}
                      {price(x.targetCents)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field title="Teklif">
                <select
                  value={o?.id}
                  onChange={(e) => {
                    O(e.target.value);
                    clear();
                  }}
                >
                  {opts.map((f) => (
                    <option key={f.id} value={f.id}>
                      {store(f.storeId).name} · {price(f.priceCents)} · {statusName[f.status]}
                    </option>
                  ))}
                </select>
              </Field>
              <p>
                {distance(a.radiusM)} · {a.enabled ? 'Alarm açık' : 'Alarm kapalı'} · Gönderim
                yapılmaz.
              </p>
            </>
          ) : (
            <p>Önce bir alarm kur.</p>
          )}
          <div className="actions">
            <button
              className="primary"
              disabled={loading || (task === 'draft' && !a)}
              onClick={execute}
            >
              <Sparkles />
              {loading ? 'İşleniyor…' : 'Çalıştır'}
            </button>
          </div>
        </div>
        <div className="panel block">
          <h2>Sonuç</h2>
          {err ? (
            <p className="danger">{err}</p>
          ) : !r ? (
            <Empty text="Girdiyi seçip çalıştır. Karar ve gerekçeler burada görünür." />
          ) : task === 'rank' ? (
            <>
              <p>
                {r.results.length} uygun · {r.excluded.length} elendi
              </p>
              {r.results.map((x) => {
                const f = s.offers.find((o) => o.id === x.offerId);
                return (
                  <div className="result" key={x.offerId}>
                    <b>
                      {product(f.productId).name} · {store(f.storeId).name} · {price(f.priceCents)}
                    </b>
                    <p>{x.reasons.join(' · ')}</p>
                    <small>Sıralama puanı {x.score.toFixed(3)}</small>
                  </div>
                );
              })}
              <details>
                <summary>Elenen teklifler</summary>
                {r.excluded.map((x) => (
                  <p key={x.offerId}>
                    {x.offerId} · {x.reason}
                  </p>
                ))}
              </details>
            </>
          ) : (
            <>
              <h3 className="result">
                {task === 'match'
                  ? { match: 'Eşleşti', review: 'İnsan kontrolü', reject: 'Eşleşmedi' }[r.decision]
                  : r.eligible
                    ? 'Taslak hazır'
                    : 'Gönderim engellendi'}
              </h3>
              {r.title && (
                <div className="demoNotice">
                  <b>{r.title}</b>
                  <p>{r.body}</p>
                </div>
              )}
              {r.reasons.map((x) => (
                <p key={x}>{x}</p>
              ))}
              {r.candidates?.map((x) => (
                <Product key={x.productId} p={product(x.productId)} />
              ))}
            </>
          )}
        </div>
      </div>
    </>
  );
}
function Preview() {
  const { s, product, show, prefs, pref, store, published } = usePiko();
  const [tab, T] = useState(0),
    [q, Q] = useState(''),
    [detail, D] = useState(''),
    [watch, W] = useState(''),
    [filters, F] = useState(false);
  const { list, members, radius } = prefs;
  const hits = s.alerts.map((a) => best(s, prefs, a)).filter(Boolean),
    hit = hits.find((x) => x.id === watch) || hits[0];
  const change = (k, key) =>
    pref({
      ...prefs,
      [k]: prefs[k].includes(key) ? prefs[k].filter((x) => x !== key) : [...prefs[k], key],
    });
  const visible = published
    .filter((o) => !check(o, store(o.storeId), s.asOf, radius, members))
    .sort((a, b) => a.priceCents - b.priceCents);
  const products = s.products.filter(
    (p) =>
      fold([p.name, p.brand, amount(p), p.barcode, ...p.aliases].join(' ')).includes(fold(q)) &&
      visible.some((o) => o.productId === p.id),
  );
  const plans = compare(s, list, radius, members),
    complete = plans.filter((x) => x.complete);
  const choose = (n) => {
    D('');
    F(false);
    T(n);
  };
  const add = (p) => (
    <button
      className={'add ' + (list.includes(p.id) ? 'in' : '')}
      aria-label={list.includes(p.id) ? 'Listeden çıkar' : 'Listeye ekle'}
      onClick={() => change('list', p.id)}
    >
      {list.includes(p.id) ? <Check /> : <Plus />}
    </button>
  );
  return (
    <>
      <Title
        title="Mobil ve saat"
        sub="Aynı örnek katalogla çalışan etkileşimli taslak · Konum ve bildirim simülasyonu"
      />
      <div className="preview">
        <div className="phone">
          <div className="phoneHead row">
            <Logo />
            <span className="push" />
            <MapPin />
            <b>Mitte</b>
            <button className="bare" aria-label="Filtreler" onClick={() => F(!filters)}>
              <SlidersHorizontal />
            </button>
          </div>
          <div className="phoneBody" key={detail + tab + filters}>
            {filters ? (
              <>
                <h2>Tercihler</h2>
                <Field title="Yakınımdaki şubeler">
                  <select
                    value={radius}
                    onChange={(e) => pref({ ...prefs, radius: +e.target.value })}
                  >
                    {[500, 1000, 1500, 3000].map((r) => (
                      <option key={r} value={r}>
                        {distance(r)}
                      </option>
                    ))}
                  </select>
                </Field>
                <h3>Üyelik kartlarım</h3>
                {s.stores.map((m) => (
                  <label className="check" key={m.id}>
                    <input
                      type="checkbox"
                      checked={members.includes(m.id)}
                      onChange={() => change('members', m.id)}
                    />
                    {m.name}
                  </label>
                ))}
                <button className="primary" onClick={() => F(false)}>
                  Uygula
                </button>
              </>
            ) : detail ? (
              <>
                <button className="link" onClick={() => D('')}>
                  <ArrowLeft />
                  Geri
                </button>
                <div className="minirow">
                  <Product p={product(detail)} />
                  {add(product(detail))}
                </div>
                <h3>Şube fiyatları</h3>
                {visible
                  .filter((o) => o.productId === detail)
                  .map((o) => (
                    <div className="minirow" key={o.id}>
                      <div>
                        <b>{store(o.storeId).name}</b>
                        <small>
                          {distance(store(o.storeId).distanceM)} ·{' '}
                          {o.membership ? 'Kartla' : 'Stokta'}
                        </small>
                        <small>Son {time(o.endsAt)}</small>
                      </div>
                      <strong>{price(o.priceCents)}</strong>
                    </div>
                  ))}
                <p>Onaylı, güncel ve stokta olan seçenekler gösteriliyor.</p>
                <button className="primary" onClick={() => show({ type: 'alarm', id: detail })}>
                  <Bell />
                  Alarmı ayarla
                </button>
              </>
            ) : tab === 0 ? (
              <>
                <h2>Yakınımda</h2>
                <div className="search">
                  <Search />
                  <input
                    aria-label="Mobilde ara"
                    value={q}
                    placeholder="Ürün veya marka ara"
                    onChange={(e) => Q(e.target.value)}
                  />
                </div>
                <div className="row">
                  <small>
                    {products.length} ürün · {distance(radius)}
                  </small>
                  <button className="link" onClick={() => F(true)}>
                    Filtrele
                  </button>
                </div>
                {products.map((p) => {
                  const o = visible.find((o) => o.productId === p.id);
                  return (
                    <div key={p.id} className="minirow">
                      <button className="miniProduct" onClick={() => D(p.id)}>
                        <Product p={p} />
                        <div className="miniSub">
                          {store(o.storeId).name} · {price(o.priceCents)}
                          {o.membership ? ' · Kartla' : ''}
                        </div>
                      </button>
                      {add(p)}
                    </div>
                  );
                })}
                {products.length === 0 && <Empty text="Filtrelere uyan ürün yok." />}
              </>
            ) : tab === 1 ? (
              <>
                <h2>Listem · {list.length}</h2>
                {complete[0] ? (
                  <div className="demoNotice">
                    <small>En uygun tam sepet</small>
                    <h2>{price(complete[0].sum)}</h2>
                    <b>
                      {complete[0].name} · {complete[0].walkMin} dk.
                    </b>
                  </div>
                ) : (
                  <p>
                    {list.length ? 'Tüm ürünler tek şubede bulunmuyor.' : 'Ürün ekleyerek başla.'}
                  </p>
                )}
                {list.map((id) => (
                  <div className="minirow" key={id}>
                    <button onClick={() => D(id)} className="miniProduct">
                      <Product p={product(id)} />
                    </button>
                    {add(product(id))}
                  </div>
                ))}
                {list.length > 0 && (
                  <>
                    <h3>Şube karşılaştırması</h3>
                    {plans.map((m) => (
                      <div className="minirow" key={m.id}>
                        <span>{m.name}</span>
                        <b>{m.complete ? price(m.sum) : m.matched + '/' + list.length + ' ürün'}</b>
                      </div>
                    ))}
                  </>
                )}
              </>
            ) : (
              <>
                <h2>Alarmlar</h2>
                <p>Her alarm kendi mesafesine göre çalışır.</p>
                {s.alerts.map((a) => (
                  <button
                    key={a.id}
                    className="minirow"
                    onClick={() => show({ type: 'alarm', id: a.productId })}
                  >
                    <div>
                      <Product p={product(a.productId)} />
                      <div className="miniSub">
                        {a.enabled ? distance(a.radiusM) : 'Kapalı'} · {price(a.targetCents)}
                      </div>
                    </div>
                    <ChevronRight />
                  </button>
                ))}
                <button className="primary" onClick={() => show({ type: 'alarm' })}>
                  <Plus />
                  Alarm kur
                </button>
              </>
            )}
          </div>
          <div className="phoneNav">
            {[MapPin, ShoppingBag, Bell].map((I, i) => (
              <button key={i} className={i === tab ? 'chosen' : ''} onClick={() => choose(i)}>
                <I />
                {['Yakınımda', 'Listem', 'Alarmlar'][i]}
              </button>
            ))}
          </div>
        </div>
        <div className="watchBox">
          <small>SAAT ÖNİZLEMESİ</small>
          <div className="watch">
            <div>
              <Leaf size={18} /> Piko
            </div>
            {hit ? (
              <>
                <b>{product(hit.productId).name}</b>
                <small>
                  {amount(product(hit.productId))}
                  {hit.membership ? ' · Kartla' : ''}
                </small>
                <strong>{price(hit.priceCents)}</strong>
                <small>
                  {store(hit.storeId).name} · {distance(store(hit.storeId).distanceM)}
                </small>
                <button
                  onClick={() => {
                    if (!list.includes(hit.productId)) change('list', hit.productId);
                    choose(1);
                  }}
                >
                  {list.includes(hit.productId) ? 'Listemi aç' : 'Listeye ekle'}
                </button>
              </>
            ) : (
              <b>Uygun alarm yok</b>
            )}
          </div>
          {hits.length > 0 && (
            <select aria-label="Saat alarmı" value={hit.id} onChange={(e) => W(e.target.value)}>
              {hits.map((o) => (
                <option key={o.id} value={o.id}>
                  {product(o.productId).name} · {price(o.priceCents)}
                </option>
              ))}
            </select>
          )}
          <p>
            Alarm hedefi, stok, kart ve mesafe koşulları denetlenir. Gerçek cihaza gönderim
            yapılmaz.
          </p>
        </div>
      </div>
    </>
  );
}
createRoot(document.getElementById('root')).render(<App />);
