export const price = (value) =>
  new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    value / 100,
  ) + ' €';
export const amount = (p) => p.size + ' ' + p.unit;
export const stockName = { yes: 'Stokta', no: 'Tükendi', unknown: 'Teyitsiz' };
export const statusName = {
  pending: 'Bekliyor',
  published: 'Yayında',
  rejected: 'Kapalı',
  expired: 'Süresi doldu',
};
export const getStatus = (offer, now) =>
  (Date.parse(offer.endsAt) <= Date.parse(now) || !fresh(offer, now)) && offer.status !== 'rejected'
    ? 'expired'
    : offer.status;
export const fresh = (o, asOf) =>
  Date.parse(o.updatedAt) <= Date.parse(asOf) &&
  Date.parse(asOf) - Date.parse(o.updatedAt) < 86400000;
export const distance = (m) => (m < 1000 ? m + ' m' : String(m / 1000).replace('.', ',') + ' km');
export const time = (iso) =>
  new Date(iso).toLocaleString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    day: 'numeric',
    month: 'short',
    timeZone: 'Europe/Berlin',
  });
export const fold = (t) =>
  t
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('ı', 'i')
    .replace(/[^a-z0-9]/g, '');
export function check(o, store, asOf, km, members, alert) {
  if (getStatus(o, asOf) !== 'published') return 'Aktif teklif yok';
  if (!fresh(o, asOf)) return 'Güncel fiyat yok';
  if (o.stock !== 'yes') return stockName[o.stock];
  if (o.membership && !members.includes(o.storeId)) return 'Kart gerekli';
  if (store.distanceM > km) return 'Kapsam dışında';
  if (alert && o.priceCents >= o.regularCents) return 'Fiyat avantajı yok';
  if (
    alert &&
    (!alert.enabled || alert.productId !== o.productId || o.priceCents > alert.targetCents)
  )
    return 'Alarm koşulu sağlanmadı';
  return '';
}
export function compare(state, ids, radius, memberStoreIds) {
  return state.stores
    .filter((s) => s.distanceM <= radius)
    .map((s) => {
      const matches = ids
        .map((id) =>
          state.offers.find(
            (o) =>
              o.productId === id &&
              o.storeId === s.id &&
              !check(o, s, state.asOf, radius, memberStoreIds),
          ),
        )
        .filter(Boolean);
      return {
        ...s,
        matched: matches.length,
        complete: !!ids.length && matches.length === ids.length,
        sum: matches.reduce((a, b) => a + b.priceCents, 0),
      };
    })
    .sort(
      (a, b) => Number(b.complete) - Number(a.complete) || b.matched - a.matched || a.sum - b.sum,
    );
}
export function transitions(old, path, body) {
  const s = structuredClone(old),
    id = path.split('/')[4],
    now = s.asOf;
  const log = (o, action, reason) =>
    s.audit.unshift({ at: now, action, reason, offerId: o.id, id: 'l' + (s.audit.length + 1) });
  if (path.endsWith('review')) {
    const o = s.offers.find((q) => q.id === id);
    if (!o || !body.reason.trim() || !['pending', 'published'].includes(o.status))
      throw Error('Geçerli bir kayıt ve gerekçe seç.');
    if (body.status === 'published') {
      if (
        o.status !== 'pending' ||
        !fresh(o, now) ||
        Date.parse(o.endsAt) <= Date.parse(now) ||
        s.offers.some(
          (x) =>
            x.status === 'published' &&
            x.productId === o.productId &&
            x.storeId === o.storeId &&
            Date.parse(x.updatedAt) > Date.parse(o.updatedAt),
        )
      )
        throw Error('Teklif yayımlanamıyor.');
      s.offers
        .filter(
          (x) => x.status === 'published' && x.productId === o.productId && x.storeId === o.storeId,
        )
        .forEach((x) => {
          x.status = 'rejected';
          log(x, 'superseded', 'Yeni teklif yayımlandı.');
        });
    }
    o.status = body.status;
    log(o, body.status, body.reason);
  } else if (path.endsWith('offers')) {
    const o = { ...body, status: 'pending', updatedAt: now, id: 'local' + (s.offers.length + 1) };
    s.offers.unshift(o);
    log(o, 'created', 'Elle eklendi');
  } else if (path === '/api/alerts') {
    const a = s.alerts.find((q) => q.productId === body.productId);
    if (a) Object.assign(a, body);
    else s.alerts.push({ ...body, id: 'local' + (s.alerts.length + 1) });
  }
  return s;
}
export function localAI(task, input, s) {
  const store = (id) => s.stores.find((x) => x.id === id),
    product = (id) => s.products.find((x) => x.id === id);
  if (task === 'match') {
    const { text, barcode } = input;
    const m = s.products.filter((p) =>
      [p.name, ...p.aliases].some((w) => fold(text).includes(fold(w))),
    );
    const parsed = [...text.toLowerCase().matchAll(/(\d+(?:[,.]\d+)?)\s*(kg|ml|g|l|adet)\b/g)];
    const qty = parsed.length === 1 && !/\d+\s*[×x*]\s*\d/i.test(text) ? parsed[0] : null;
    const candidates = m.filter(
      (p) =>
        !qty ||
        (Number(qty[1].replace(',', '.')) * (['l', 'kg'].includes(qty[2]) ? 1000 : 1) === p.size &&
          ({ l: 'ml', kg: 'g' }[qty[2]] || qty[2]) === p.unit),
    );
    const byCode = s.products.find((p) => p.barcode === barcode);
    const exact = candidates.find((p) =>
      [p.name, ...p.aliases].some((name) => fold(text) === fold(p.brand + name + (qty?.[0] || ''))),
    );
    const hit = barcode ? byCode && (!text || exact === byCode) && byCode : qty && exact;
    const suggested = hit ? [hit] : candidates;
    return {
      productId: hit ? hit.id : null,
      decision: hit ? 'match' : suggested.length ? 'review' : 'reject',
      confidence: hit ? 1 : 0,
      candidates: suggested.map((p) => ({ productId: p.id })),
      reasons: [
        hit ? 'Barkod veya ad ve paket örneği eşleşti.' : 'Barkodu ve paket ölçüsünü kontrol edin.',
      ],
    };
  }
  if (task === 'rank') {
    let results = [],
      excluded = [];
    input.offers.forEach((o) => {
      const reason = !input.productIds.includes(o.productId)
        ? 'Takip listesinde değil'
        : check(o, store(o.storeId), s.asOf, input.radiusM, input.memberStoreIds) ||
          (o.priceCents >= o.regularCents ? 'Fiyat avantajı yok' : '');
      if (reason) excluded.push({ offerId: o.id, reason });
      else
        results.push({
          offerId: o.id,
          score:
            0.4 * (1 - o.priceCents / o.regularCents) +
            0.25 * Math.min(1, (o.regularCents - o.priceCents) / 300) +
            0.25 * (1 - store(o.storeId).distanceM / input.radiusM) +
            0.1 * (1 - (Date.parse(s.asOf) - Date.parse(o.updatedAt)) / 86400000),
          reasons: [
            input.productIds.includes(o.productId) ? 'Listede' : 'Diğer ürün',
            distance(store(o.storeId).distanceM),
          ],
        });
    });
    return { results: results.sort((a, b) => b.score - a.score), excluded };
  }
  const { offer: o, alert: a, memberStoreIds: ids } = input,
    st = store(o.storeId);
  const problem =
    check(o, st, s.asOf, a.radiusM, ids, a) ||
    (o.priceCents >= o.regularCents ? 'Avantaj yok' : '');
  if (problem) return { eligible: false, title: '', body: '', reasons: [problem] };
  return {
    eligible: !problem,
    reasons: problem ? [problem] : [],
    title: product(o.productId).name + ' · ' + price(o.priceCents),
    body: st.name + ' · ' + distance(st.distanceM) + (o.membership ? ' · Kartla' : ''),
  };
}
