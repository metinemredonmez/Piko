import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPikoServer } from '../app.mjs';

const seed = JSON.parse(readFileSync(new URL('../../fixtures/seed.json', import.meta.url)));
const now = Date.parse('2030-04-11T08:00:00Z');
const sample = {
  storeId: 's1', productId: 'p1', priceCents: 425, regularCents: 640,
  membership: true, stock: 'yes', source: 'Yerel kontrol',
  endsAt: new Date(now + 3_600_000).toISOString()
};

async function listen(t, server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    if (!server.listening) return;
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  });
  return 'http://127.0.0.1:' + server.address().port;
}

async function start(t, options = {}) {
  const server = createPikoServer({ clock: () => now, ...options });
  const base = await listen(t, server);
  async function request(path, payload, status = 200, headers = {}) {
    const result = await fetch(base + '/api/' + path, {
      method: payload === undefined ? 'GET' : payload === null ? 'DELETE' : 'POST', headers: {
        'Content-Type': 'application/json', ...headers
      }, body: payload ? JSON.stringify(payload) : undefined
    });
    const data = result.status === 204 ? null : await result.json();
    assert.equal(result.status, status, path + ': ' + (data?.error || result.status));
    if (status >= 400) assert.equal(typeof data.error, 'string');
    return data;
  }
  return { server, base, request };
}

test('Veri tarihlerini bir kez kaydırır, yönetim ve katalog görünümlerini ayırır', async t => {
  let clock = now;
  const { request } = await start(t, { clock: () => clock });
  const state = await request('admin/state');
  const publicView = await request('catalog');
  assert.deepEqual(publicView.products, seed.products);
  assert.deepEqual(publicView.stores, seed.stores);
  assert.deepEqual(state.alerts, seed.alerts);
  assert.equal(state.offers.length, seed.offers.length);
  assert.equal(publicView.offers.length, seed.offers.filter(o => o.status === 'published').length);
  assert.ok(publicView.offers.every(o => o.status === 'published' && typeof o.membership === 'boolean'));
  assert.equal('audit' in publicView || 'alerts' in publicView, false);
  const o = publicView.offers.find(o => o.id === seed.offers[0].id);
  assert.equal(Date.parse(o.endsAt) - now, Date.parse(seed.offers[0].endsAt) - Date.parse(seed.asOf));
  clock = Date.parse(o.endsAt);
  assert.ok(!(await request('catalog')).offers.some(el => el.id === o.id));
  clock = now + 86_400_000;
  assert.equal((await request('catalog')).offers.length, 0);
  assert.equal((await request('admin/state')).offers.length, state.offers.length);
});

test('Ürün başına tek alarm tutar, güncelleme kimliği korur ve silme kalıcıdır', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'piko-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const dbPath = join(dir, 'test.sqlite');
  const { request, server } = await start(t, { dbPath });
  const original = await request('alerts');
  const body = { productId: 'p5', targetCents: 175, radiusM: 2500 };
  const created = await request('alerts', body);
  assert.equal(created.enabled, true);
  const saved = await request('alerts', { ...body, targetCents: 159, enabled: false });
  assert.deepEqual(saved, { ...body, id: created.id, targetCents: 159, enabled: false });
  assert.equal((await request('alerts')).length, original.length + 1);
  await request('alerts/' + original[0].id, null, 204);
  await request('alerts/' + original[0].id, null, 404);
  await new Promise(resolve => server.close(resolve));
  const second = await start(t, { dbPath, clock: () => now + 1000 });
  assert.deepEqual(await second.request('alerts'), [...original.slice(1), saved]);
  const view = await second.request('catalog');
  const expected = now + Date.parse(seed.offers[0].endsAt) - Date.parse(seed.asOf);
  assert.equal(Date.parse(view.offers[0].endsAt), expected);
});

test('Yeni fiyat önce bekler, onay önceki yayını tek işlemde kapatır, ret yayından kaldırır', async t => {
  let clock = now;
  const { request } = await start(t, { clock: () => clock });
  const o = await request('admin/offers', { ...sample, status: 'published' }, 201);
  assert.equal(o.status, 'pending');
  const pair = async () => (await request('catalog')).offers.filter(
    el => el.productId === sample.productId && el.storeId === sample.storeId);
  const old = (await pair())[0];
  assert.notEqual(old.id, o.id);
  const review = 'admin/offers/' + o.id + '/review';
  const publish = { status: 'published', reason: 'Fiyat ve kart koşulu teyit edildi.' };
  clock += 5000;
  const published = await request(review, publish);
  assert.equal(published.updatedAt, o.updatedAt);
  assert.deepEqual(await pair(), [published]);
  await request(review, publish, 409);
  const state = await request('admin/state');
  assert.equal(state.offers.find(q => q.id === old.id).status, 'rejected');
  assert.deepEqual(state.audit.slice(0, 3).map(q => q.action), ['published', 'superseded', 'created']);
  assert.equal(state.audit[0].reason, publish.reason);
  assert.equal(state.audit[1].offerId, old.id);
  await request(review, { status: 'rejected', reason: 'Kampanya iptal edildi.' });
  assert.deepEqual(await pair(), []);
  await request(review, publish, 409);
  assert.equal((await request('admin/state')).audit[0].action, 'rejected');
});

test('Hatalı teklifler, alarmlar ve süresi dolan ilanlar reddedilir', async t => {
  let clock = now;
  const { request } = await start(t, { clock: () => clock });
  for (const patch of [{ priceCents: 1.5 }, { priceCents: 0 }, { regularCents: 1 },
    { membership: 'no' }, { stock: 'available' }, { source: '  ' }, { endsAt: '2051-02-31T09:00:00Z' },
    { endsAt: '2030-04-11T09:00:00' }, { endsAt: new Date(now).toISOString() }]) {
    await request('admin/offers', { ...sample, ...patch }, 400);
  }
  await request('admin/offers', { ...sample, storeId: 'missing' }, 404);
  for (const patch of [{ targetCents: -1 }, { radiusM: 0 }, { radiusM: 1.1 }, { enabled: 1 }]) {
    await request('alerts', { ...seed.alerts[0], ...patch }, 400);
  }
  await request('alerts', { ...seed.alerts[0], productId: 'missing' }, 404);
  const created = await request('admin/offers', sample, 201);
  const path = 'admin/offers/' + created.id + '/review';
  await request(path, { status: 'published', reason: ' ' }, 400);
  await request(path, { status: 'pending', reason: '?' }, 400);
  clock = Date.parse(created.endsAt);
  await request(path, { status: 'published', reason: 'Geç kaldı.' }, 409);
  const state = await request('admin/state');
  assert.equal(state.audit.length, seed.audit.length + 1);
  assert.equal(state.offers.find(o => o.id === created.id).status, 'pending');
});

test('Yönetim anahtarını tüm özel uçlarda kontrol eder, kaynak dosyaları yayımlamaz', async t => {
  const { base, request } = await start(t, { token: 'yerel-demo' });
  await request('admin/state', undefined, 401);
  await request('admin/offers', sample, 401);
  await request('admin/offers/o1/review', {}, 401);
  await request('admin/draft', {}, 401);
  await request('admin/state', undefined, 401, { Authorization: 'Bearer hatali' });
  await request('admin/state', undefined, 200, { Authorization: 'Bearer yerel-demo' });
  await request('alerts', seed.alerts[0], 403, { Origin: 'https://example.org' });
  assert.equal((await (await fetch(base + '/health')).json()).ok, true);
  const html = await fetch(base + '/');
  assert.match(html.headers.get('content-type'), /^text\/html/);
  assert.match(await html.text(), /Piko/);
  for (const path of ['/package.json', '/assets/../server.mjs', '/fixtures/seed.json', '/backend/data/piko.sqlite']) {
    assert.equal((await fetch(base + path)).status, 404);
  }
});

test('JSON dışı, bozuk ve aşırı büyük gövdeler için açıklayıcı yanıt verir', async t => {
  const { base } = await start(t);
  for (const [type, body, code] of [
    ['text/plain', '{}', 415], ['application/json', '[', 400], ['application/json', 'null', 400],
    ['application/json', '[]', 400], ['application/json', 'x'.repeat(1_048_577), 413]
  ]) {
    const res = await fetch(base + '/api/alerts', { method: 'POST', headers: { 'Content-Type': type }, body });
    assert.equal(res.status, code);
    assert.ok((await res.json()).error);
  }
});

test('AI aracısı üç yolu da iletir, yetki anahtarını iletmez, AI girdi hatasını korur', async t => {
  const ai = createServer(async (req, res) => {
    let text = '';
    for await (const chunk of req) text += chunk;
    const body = JSON.parse(text);
    res.writeHead(body.invalid ? 400 : 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body.invalid ? { error: 'Geçersiz girdi' } :
      { path: req.url, method: req.method, token: req.headers.authorization, body }));
  });
  const aiUrl = await listen(t, ai);
  const { request } = await start(t, { aiUrl, token: 'ornek' });
  const headers = { Authorization: 'Bearer ornek' };
  for (const task of ['match', 'rank', 'draft']) {
    const body = { text: 'Kora filtre kahve 250 g', task };
    const result = await request('admin/' + task, body, 200, headers);
    assert.deepEqual(result, { path: '/' + task, method: 'POST', body });
  }
  const error = await request('admin/match', { invalid: true }, 400, headers);
  assert.equal(error.error, 'Geçersiz girdi');
});

test('AI zaman aşımı veya kesintisi 503 döndürür, katalog çalışmaya devam eder', async t => {
  const ai = createServer(() => {});
  const aiUrl = await listen(t, ai);
  const { request } = await start(t, { aiUrl, aiTimeoutMs: 50 });
  await request('admin/rank', {}, 503);
  ai.closeAllConnections();
  await new Promise(resolve => ai.close(resolve));
  await request('admin/match', {}, 503);
  assert.ok((await request('catalog')).offers.length);
});

test('Tam 24 saatlik veya gelecekteki gözlem yayındaki yeni fiyatı değiştiremez', async t => {
  let clock = now;
  const { request } = await start(t, { clock: () => clock });
  const endsAt = new Date(now + 48 * 3_600_000).toISOString();
  const publish = { status: 'published', reason: 'Fiyat doğrulandı.' };
  const pending = await request('admin/offers', { ...sample, endsAt }, 201);
  const path = 'admin/offers/' + pending.id + '/review';
  clock = now - 1;
  await request(path, publish, 409);
  clock = now + 23 * 3_600_000;
  const fresh = await request('admin/offers', { ...sample, priceCents: 439, endsAt }, 201);
  await request('admin/offers/' + fresh.id + '/review', publish);
  const before = await request('admin/state');
  clock = now + 24 * 3_600_000;
  const conflict = await request(path, publish, 409);
  assert.match(conflict.error, /24 saat/);
  const after = await request('admin/state');
  assert.deepEqual(after.audit, before.audit);
  assert.deepEqual(after.offers, before.offers);
  assert.ok((await request('catalog')).offers.some(o => o.id === fresh.id));
  await request(path, { status: 'rejected', reason: 'Gözlem eskidi.' });
  assert.ok((await request('catalog')).offers.some(o => o.id === fresh.id));
});

test('Ters sırayla incelenen kayıtlar daha yeni yayını ezmez, aynı milisaniyede eklenmiş olsalar da', async t => {
  let clock = now;
  const { request } = await start(t, { clock: () => clock });
  const publish = { status: 'published', reason: 'Şubeden teyit edildi.' };
  const first = await request('admin/offers', sample, 201);
  clock += 60_000;
  const second = await request('admin/offers', sample, 201);
  const last = await request('admin/offers', { ...sample, priceCents: 411 }, 201);
  await request('admin/offers/' + last.id + '/review', publish);
  for (const o of [first, second]) {
    const response = await request('admin/offers/' + o.id + '/review', publish, 409);
    assert.match(response.error, /daha yeni/);
  }
  const matches = (await request('catalog')).offers.filter(
    o => o.storeId === sample.storeId && o.productId === sample.productId);
  assert.deepEqual(matches.map(o => o.id), [last.id]);
});

test('Normal fiyattaki kayıt, belirsiz stok ve tükenme bilgisi şubeye ait son durumu korur', async t => {
  const { request } = await start(t);
  for (const stock of ['yes', 'unknown', 'no']) {
    const form = { ...sample, stock, priceCents: sample.regularCents, membership: false };
    const created = await request('admin/offers', form, 201);
    await request('admin/offers/' + created.id + '/review', { status: 'published', reason: 'Raf kontrolü.' });
    const matches = (await request('catalog')).offers.filter(
      o => o.storeId === form.storeId && o.productId === form.productId);
    assert.equal(matches.length, 1);
    assert.equal(matches[0].id, created.id);
    assert.equal(matches[0].stock, stock);
    assert.equal(matches[0].priceCents, matches[0].regularCents);
  }
});
