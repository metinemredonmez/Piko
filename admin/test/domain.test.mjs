import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { localAI, check, compare, transitions, getStatus } from '../src/domain.mjs';
const s = JSON.parse(readFileSync(new URL('../../fixtures/seed.json', import.meta.url)));
const list = ['p1', 'p2', 'p5'];
test('Eksik fiyat tam sepetin önüne geçemez', () => {
  const [first, second, last] = compare(s, list, 1500, []);
  assert.equal(first.sum, 894);
  assert.equal(second.sum, 907);
  assert.equal(last.complete, false);
  assert.equal(first.id, 's1');
});
test('Onay önceki yayını kapatıp yeni fiyatı sepete taşır', () => {
  const t = transitions(s, '/api/admin/offers', { ...s.offers[0], priceCents: 450 });
  assert.equal(compare(t, list, 1500, [])[0].sum, 894);
  const next = transitions(t, '/api/admin/offers/' + t.offers[0].id + '/review', {
    reason: 'Doğrulandı',
    status: 'published',
  });
  assert.equal(compare(next, list, 1500, [])[0].sum, 864);
  assert.equal(next.offers.find((o) => o.id === 'o1').status, 'rejected');
  assert.equal(next.audit.length, 3);
});
test('24 saat veya süresi dolmuş teklif pasiftir', () => {
  const o = s.offers[0];
  assert.equal(getStatus({ ...o, endsAt: s.asOf }, s.asOf), 'expired');
  assert.equal(
    getStatus({ ...o, updatedAt: new Date(Date.parse(s.asOf) - 86400000).toISOString() }, s.asOf),
    'expired',
  );
});
test('Üyelik, stok ve uzaklık ayrı engellerdir', () => {
  const o = s.offers[0],
    st = s.stores[0];
  for (const [change, r] of [
    [{ stock: 'unknown' }, 500],
    [{ membership: true }, 500],
    [{}, 200],
  ])
    assert.ok(check({ ...o, ...change }, st, s.asOf, r, []));
  assert.equal(check(o, st, s.asOf, 350, []), '');
});
test('İki boyutlu ürün belirsiz kalır, filtre kahve 250 g doğru bulunur', () => {
  assert.equal(localAI('match', { text: 'Kora Filterkaffee 250 g' }, s).productId, 'p1');
  assert.equal(localAI('match', { text: 'Kora Filtre kahve' }, s).decision, 'review');
  assert.equal(localAI('match', { text: 'Kora filtre kahve 2 x 250 g' }, s).productId, null);
});
test('Liste dışı öneri ve devre dışı alarm taslağı gösterilmez', () => {
  const r = localAI(
    'rank',
    { productIds: ['p1'], offers: s.offers, memberStoreIds: [], radiusM: 1500 },
    s,
  );
  assert.deepEqual(
    r.results.map((x) => x.offerId),
    ['o1', 'o2'],
  );
  const d = localAI(
    'draft',
    { offer: s.offers[0], alert: { ...s.alerts[0], enabled: false }, memberStoreIds: [] },
    s,
  );
  assert.equal(d.eligible, false);
  assert.equal(d.title, '');
});

test('Normal fiyat sepeti tamamlar ancak indirim alarmı oluşturmaz', () => {
  const first = s.offers[0],
    o = { ...first, regularCents: first.priceCents };
  assert.equal(check(o, s.stores[0], s.asOf, 1500, []), '');
  assert.equal(check(o, s.stores[0], s.asOf, 1500, [], s.alerts[0]), 'Fiyat avantajı yok');
});
test('Eski fiyat yeni yayın üzerine yazılamaz', () => {
  const o = {
    ...s.offers[0],
    status: 'pending',
    id: 'test-stale',
    updatedAt: new Date(Date.parse(s.asOf) - 86400000).toISOString(),
  };
  assert.throws(() =>
    transitions({ ...s, offers: [o, ...s.offers] }, '/api/admin/offers/test-stale/review', {
      status: 'published',
      reason: 'Deneme',
    }),
  );
});
