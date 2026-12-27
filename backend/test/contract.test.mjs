import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPikoServer } from '../app.mjs';

const spec = JSON.parse(readFileSync(new URL('../openapi.json', import.meta.url)));
const lookup = ref => ref.slice(2).split('/').reduce((doc, key) => doc[key], spec);
const example = path => spec.paths[path].post.requestBody.content['application/json'].example;

test('OpenAPI 3.1 başvuruları, işlemler, yol parametreleri ve yetkilendirme tutarlı', () => {
  assert.equal(spec.openapi, '3.1.0');
  const ids = new Set();
  function visit(value) {
    if (!value || typeof value !== 'object') return;
    if (value.$ref) {
      assert.match(value.$ref, /^#\/components\//);
      assert.ok(lookup(value.$ref), value.$ref);
    }
    for (const child of Object.values(value)) visit(child);
  }
  visit(spec);
  for (const [path, actions] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(actions)) {
      assert.ok(op.operationId && !ids.has(op.operationId));
      ids.add(op.operationId);
      assert.ok(Object.keys(op.responses).some(code => /^2\d\d$/.test(code)));
      if (method === 'post') assert.ok(example(path), path);
      if (path.includes('{id}')) assert.ok(op.parameters.some(p => p.in === 'path' && p.required && p.name === 'id'));
      if (path.startsWith('/api/admin/')) {
        assert.ok(op.security.some(s => s.adminToken));
        assert.ok(op.responses['401']);
      }
    }
  }
  assert.equal(ids.size, 11);
});

// Bu test yalnızca örnek istekleri ve yanıtlardaki zorunlu alanları denetler.
function verifyFields(value, schema, path = '$') {
  if (schema.$ref) return verifyFields(value, lookup(schema.$ref), path);
  if (schema.allOf) return schema.allOf.forEach(s => verifyFields(value, s, path));
  if (schema.type === 'array') {
    assert.ok(Array.isArray(value), path);
    return value.forEach((item, index) => verifyFields(item, schema.items, path + '[' + index + ']'));
  }
  if (schema.type === 'object') {
    for (const key of schema.required) {
      assert.ok(Object.hasOwn(value, key), path + '.' + key);
      verifyFields(value[key], schema.properties[key], path + '.' + key);
    }
  } else if (schema.type === 'integer') {
    assert.ok(Number.isSafeInteger(value), path);
  } else {
    assert.equal(typeof value, schema.type, path);
  }
  if (schema.enum) assert.ok(schema.enum.includes(value), path);
  if (schema.pattern) assert.match(value, new RegExp(schema.pattern), path);
}

test('OpenAPI örnekleri gerçek katalog, alarm ve inceleme uçlarıyla çalışır', async t => {
  const server = createPikoServer({ clock: () => Date.parse('2030-01-01T00:00:00Z') });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(done => server.close(done)));

  async function run(path, method = 'get', id = '') {
    const op = spec.paths[path][method];
    const result = await fetch('http://127.0.0.1:' + server.address().port + path.replace('{id}', id), {
      method: method.toUpperCase(), headers: { 'Content-Type': 'application/json' },
      body: method === 'post' ? JSON.stringify(example(path)) : undefined
    });
    assert.ok(result.ok && op.responses[result.status], path + ' ' + result.status);
    if (result.status === 204) return;
    const data = await result.json();
    verifyFields(data, op.responses[result.status].content['application/json'].schema);
    return data;
  }

  await run('/health');
  await run('/api/catalog');
  await run('/api/alerts');
  const alert = await run('/api/alerts', 'post');
  await run('/api/alerts/{id}', 'delete', alert.id);
  const offer = await run('/api/admin/offers', 'post');
  await run('/api/admin/offers/{id}/review', 'post', offer.id);
  await run('/api/admin/state');
});
