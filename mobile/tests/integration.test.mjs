import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { once } from 'node:events';
import { client } from '../src/api.ts';
import { initial, compare } from '../src/domain.ts';

const backend = new URL('../../backend/app.mjs', import.meta.url);
test(
  'Mobil istemci ve bellekteki gerçek SQLite servisi ile alarm yaşam döngüsü',
  {
    skip: !existsSync(backend) && 'Bu test için kardeş backend klasörü gerekli.',
  },
  async (t) => {
    const { createPikoServer } = await import(backend);
    const server = createPikoServer({ dbPath: ':memory:' });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise((resolve) => server.close(resolve)));
    const api = client('http://127.0.0.1:' + server.address().port);
    const catalog = await api.load();
    assert.equal(compare(catalog, initial)[0].total, 894);
    const created = await api.save({ productId: 'p6', targetCents: 300, radiusM: 1500, enabled: true });
    assert.ok(created.id);
    const paused = await api.save({ ...created, enabled: false });
    assert.equal(paused.id, created.id);
    assert.equal(paused.enabled, false);
    await api.remove(created.id);
    assert.equal((await api.load()).alerts.length, catalog.alerts.length);
    await assert.rejects(api.save({ ...created, targetCents: 0 }), /targetCents/);
  },
);
