export type Product = {
  id: string;
  name: string;
  brand: string;
  icon: string;
  category: string;
  size: number;
  unit: 'g' | 'ml' | 'adet';
  barcode: string;
  aliases: string[];
};
export type Store = {
  id: string;
  name: string;
  area: string;
  distanceM: number;
  walkMin: number;
  lat: number;
  lng: number;
};
export type Offer = {
  id: string;
  storeId: string;
  productId: string;
  priceCents: number;
  regularCents: number;
  membership: boolean;
  stock: 'yes' | 'no' | 'unknown';
  status: 'pending' | 'published' | 'rejected';
  source: string;
  updatedAt: string;
  endsAt: string;
};
export type Rule = {
  id: string;
  productId: string;
  targetCents: number;
  radiusM: number;
  enabled: boolean;
};
export type Catalog = { asOf: string; stores: Store[]; products: Product[]; offers: Offer[] };
export type State = Catalog & { alerts: Rule[] };
export type Prefs = {
  radius: number;
  members: string[];
  list: Record<string, number>;
  watch: boolean;
  at: string;
};
export const initial: Prefs = {
  radius: 1500,
  members: [],
  list: { p1: 1, p2: 1, p5: 1 },
  watch: true,
  at: '18:00',
};
export const distances = [500, 1000, 1500, 3000];
export const euros = (n: number) => (n / 100).toFixed(2).replace('.', ',') + ' €';
export const distance = (m: number) =>
  m < 1000 ? m + ' m' : String(m / 1000).replace('.', ',') + ' km';
export const label = (p: Product) => p.brand + ' · ' + p.size + ' ' + p.unit;
export const unitPrice = (p: Product, cents: number) =>
  euros(Math.round((cents * (p.unit === 'adet' ? 1 : 1000)) / p.size)) +
  ' / ' +
  ({ g: 'kg', ml: 'l', adet: 'adet' } as const)[p.unit];
export function parseCents(text: string) {
  const m = /^(\d{1,5})(?:[,.](\d{1,2}))?$/.exec(text.trim());
  return m ? Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0')) : 0;
}
export function findProducts(products: Product[], query: string) {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/ı/g, 'i')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  const words = norm(query).trim().split(/\s+/);
  return products.filter((p) => {
    const value = norm([p.name, p.brand, p.category, p.barcode, p.size, p.unit, ...p.aliases].join(' '));
    return words.every((w) => value.includes(w));
  });
}
export function reason(o: Offer, prefs: Prefs, now: number) {
  const age = now - Date.parse(o.updatedAt);
  if (o.status !== 'published' || !(Date.parse(o.endsAt) > now)) return 'Süresi doldu';
  if (!(age >= 0 && age < 86_400_000)) return 'Güncel değil';
  if (o.stock !== 'yes') return o.stock === 'no' ? 'Tükendi' : 'Stok belirsiz';
  if (o.membership && !prefs.members.includes(o.storeId)) return 'Üyelik gerekli';
  return '';
}
export function options(c: Catalog, prefs: Prefs, productId: string, radius = prefs.radius) {
  const now = Date.parse(c.asOf);
  return c.offers
    .filter((o) => o.productId === productId && o.status === 'published' && Date.parse(o.endsAt) > now)
    .flatMap((offer) => {
      const store = c.stores.find((s) => s.id === offer.storeId);
      return store && store.distanceM <= radius
        ? [{ store, offer, unavailable: reason(offer, prefs, now) }]
        : [];
    })
    .sort(
      (a, b) =>
        Number(!!a.unavailable) - Number(!!b.unavailable) ||
        a.offer.priceCents - b.offer.priceCents ||
        a.store.distanceM - b.store.distanceM,
    );
}
export function compare(c: Catalog, prefs: Prefs) {
  const entries = Object.entries(prefs.list).filter(([, q]) => q > 0);
  if (!entries.length) return [];
  const now = Date.parse(c.asOf);
  return c.stores
    .filter((s) => s.distanceM <= prefs.radius)
    .map((store) => {
      let sum = 0;
      const missing: string[] = [];
      for (const [id, qty] of entries) {
        const o = c.offers.find(
          (x) => x.productId === id && x.storeId === store.id && !reason(x, prefs, now),
        );
        if (o) sum += o.priceCents * qty;
        else missing.push(id);
      }
      return { store, missing, total: missing.length ? null : sum };
    })
    .sort(
      (a, b) =>
        a.missing.length - b.missing.length ||
        (a.total ?? 0) - (b.total ?? 0) ||
        a.store.distanceM - b.store.distanceM,
    );
}
export function hit(c: Catalog, prefs: Prefs, rule: Rule) {
  if (!rule.enabled) return;
  return options(c, prefs, rule.productId, rule.radiusM).find(
    ({ unavailable, offer }) =>
      !unavailable && offer.priceCents < offer.regularCents && offer.priceCents <= rule.targetCents,
  );
}
export function upsert(rules: Rule[], next: Rule) {
  return [next, ...rules.filter((a) => a.productId !== next.productId)];
}
