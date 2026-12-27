import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  initial,
  hit,
  options,
  compare,
  reason,
  findProducts,
  unitPrice,
  parseCents,
  upsert,
} from '../src/domain.ts';

const state = JSON.parse(readFileSync(new URL('../src/demo.json', import.meta.url)));
const p = state.products[0],
  o = state.offers[0],
  a = state.alerts[0];

test('Katalog yalnız yayımlanan kayıtları içeriyor', () => {
  assert.ok(state.offers.length > 0);
  assert.ok(state.offers.every((x) => x.status === 'published'));
});
test('Türkçe karakter, Almanca ad, boyut ve barkod araması', () => {
  const search = (text) => findProducts(state.products, text).map((p) => p.id);
  assert.ok(search('yogurt').includes('p5'));
  assert.ok(search('Hafermilch').includes('p2'));
  assert.deepEqual(search(p.barcode), ['p1']);
  assert.deepEqual(search('FİLTRE 250'), ['p1']);
});
test('Fiyat girişi ve birim maliyet tam cent üzerinden işleniyor', () => {
  assert.equal(parseCents('4,8'), 480);
  assert.equal(parseCents('4.80'), 480);
  assert.equal(parseCents('12'), 1200);
  assert.equal(parseCents('1,001'), 0);
  assert.equal(parseCents('-1'), 0);
  assert.equal(unitPrice(p, 480), '19,20 € / kg');
});
test('Varsayılan sepetin tam toplamı 8,94 € ve 9,07 €', () => {
  const sums = compare(state, initial);
  assert.deepEqual(
    sums.map((x) => x.total),
    [894, 907, null],
  );
  assert.equal(sums[0].store.id, 's1');
  assert.deepEqual(sums[2].missing, ['p1', 'p2', 'p5']);
  assert.equal(compare(state, { ...initial, list: { p1: 2 } })[0].total, 960);
  assert.deepEqual(compare(state, { ...initial, list: {} }), []);
  assert.ok(compare(state, { ...initial, list: { p7: 1 } }).every((x) => x.total === null));
});
test('Üye fiyatı etkinleşmeden seçilemez, stok belirsizse dışarıda kalır', () => {
  const rule = state.alerts.find((a) => a.productId === 'p3');
  assert.equal(hit(state, initial, rule), undefined);
  assert.equal(hit(state, { ...initial, members: ['s3'] }, rule).offer.priceCents, 895);
  assert.equal(hit(state, initial, { ...rule, radiusM: 3000 }), undefined);
});
test('Hedefe eşit fiyat geçer, kapalı veya mesafe dışı alarm elenir', () => {
  assert.equal(hit(state, initial, { ...a, targetCents: 480, radiusM: 350 }).offer.id, 'o1');
  assert.equal(hit(state, initial, { ...a, enabled: false }), undefined);
  assert.equal(hit(state, initial, { ...a, radiusM: 349 }), undefined);
  assert.equal(hit(state, initial, { ...a, targetCents: 479 }), undefined);
  assert.equal(options(state, initial, 'p1', 3000)[0].offer.priceCents, 415);
});
test('Gelecek, 24 saatlik, bitmiş ve onaysız teklif alarm oluşturmaz', () => {
  const now = Date.parse(state.asOf);
  assert.equal(reason(o, initial, now), '');
  for (const changes of [
    { updatedAt: new Date(now - 86400000).toISOString() },
    { updatedAt: new Date(now + 1).toISOString() },
    { endsAt: state.asOf },
    { stock: 'unknown' },
    { stock: 'no' },
    { status: 'pending' },
    { status: 'rejected' },
  ])
    assert.ok(reason({ ...o, ...changes }, initial, now));
});
test('Aynı ürüne ikinci kayıt yerine düzenlenen hedef yazılır', () => {
  const revised = upsert(state.alerts, { ...a, targetCents: 250 });
  assert.equal(revised.length, state.alerts.length);
  assert.equal(revised[0].targetCents, 250);
});
test('Hedefin altındaki normal fiyat sepete girer, indirim alarmı vermez', () => {
  const regular = { ...o, regularCents: o.priceCents };
  const catalog = { ...state, offers: [regular] };
  const prefs = { ...initial, list: { [o.productId]: 1 } };
  const rule = { ...a, productId: o.productId, targetCents: o.priceCents + 1 };
  assert.equal(compare(catalog, prefs)[0].total, o.priceCents);
  assert.equal(hit(catalog, prefs, rule), undefined);
  const discount = { ...o, priceCents: o.priceCents + 1, regularCents: o.priceCents + 2, storeId: 's2', id: 'promo' };
  assert.equal(hit({ ...catalog, offers: [regular, discount] }, prefs, rule).offer.id, 'promo');
});
