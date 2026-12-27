import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ApiError, validateAlert, validateOffer, validateReview } from './validation.mjs';

const schema = readFileSync(new URL('schema.sql', import.meta.url), 'utf8');
const demo = new URL('../fixtures/seed.json', import.meta.url);
const iso = time => new Date(time).toISOString();
const maxAgeMs = 24 * 60 * 60 * 1000;
const offerRow = row => ({ ...row, membership: Boolean(row.membership) });
const alertRow = row => ({ ...row, enabled: Boolean(row.enabled) });

function atomic(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function insertOffer(db, o) {
  db.prepare(`INSERT INTO offers
    (id,storeId,productId,priceCents,regularCents,membership,stock,status,source,updatedAt,endsAt)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(o.id, o.storeId, o.productId, o.priceCents,
      o.regularCents, Number(o.membership), o.stock, o.status, o.source, o.updatedAt, o.endsAt);
}

function logChange(db, at, action, offerId, reason, id = randomUUID()) {
  db.prepare('INSERT INTO audit (id,at,action,offerId,reason) VALUES (?,?,?,?,?)')
    .run(id, at, action, offerId, reason);
}

function initialize(db, now) {
  db.exec(schema);
  atomic(db, () => {
    // Tek seferlik yükleme. Son alarm silinse de sunucuyu açınca geri gelmez.
    const { user_version: version } = db.prepare('PRAGMA user_version').get();
    if (version === 1) return;
    if (version !== 0) throw new Error('Desteklenmeyen Piko veritabanı sürümü.');
    const seed = JSON.parse(readFileSync(demo, 'utf8'));
    const offset = now - Date.parse(seed.asOf);
    const shift = value => iso(Date.parse(value) + offset);
    for (const s of seed.stores) {
      db.prepare('INSERT INTO stores VALUES (?,?,?,?,?,?,?)')
        .run(s.id, s.name, s.area, s.distanceM, s.walkMin, s.lat, s.lng);
    }
    for (const p of seed.products) {
      db.prepare('INSERT INTO products VALUES (?,?,?,?,?,?,?,?,?)')
        .run(p.id, p.name, p.brand, p.size, p.unit, p.category, p.barcode, p.icon, JSON.stringify(p.aliases));
    }
    for (const o of seed.offers) {
      insertOffer(db, { ...o, updatedAt: shift(o.updatedAt), endsAt: shift(o.endsAt) });
    }
    for (const a of seed.alerts) {
      db.prepare('INSERT INTO alerts VALUES (?,?,?,?,?)')
        .run(a.id, a.productId, a.targetCents, a.radiusM, Number(a.enabled));
    }
    for (const a of seed.audit ?? []) logChange(db, shift(a.at), a.action, a.offerId, a.reason, a.id);
    db.exec('PRAGMA user_version = 1');
  });
}

export function openRepository(filename, clock = Date.now) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  try {
    initialize(db, clock());
  } catch (error) {
    db.close();
    throw error;
  }

  function requireProduct(id) {
    if (!db.prepare('SELECT 1 FROM products WHERE id=?').get(id)) {
      throw new ApiError(404, 'Ürün bulunamadı.');
    }
  }

  function alerts() {
    return db.prepare('SELECT * FROM alerts ORDER BY rowid').all().map(alertRow);
  }

  function catalog(admin = false) {
    const now = clock();
    const asOf = iso(now);
    const stores = db.prepare('SELECT * FROM stores ORDER BY distanceM, id').all();
    const products = db.prepare('SELECT * FROM products ORDER BY rowid').all()
      .map(p => ({ ...p, aliases: JSON.parse(p.aliases) }));
    const rows = admin
      ? db.prepare('SELECT * FROM offers ORDER BY updatedAt DESC, rowid DESC').all()
      : db.prepare(`SELECT * FROM offers WHERE status='published' AND endsAt > ?
          AND updatedAt <= ? AND updatedAt > ? ORDER BY rowid`).all(asOf, asOf, iso(now - maxAgeMs));
    const view = { asOf, stores, products, offers: rows.map(offerRow) };
    if (admin) {
      view.alerts = alerts();
      view.audit = db.prepare('SELECT * FROM audit ORDER BY at DESC, rowid DESC').all();
    }
    return view;
  }

  function upsertAlert(body) {
    const a = validateAlert(body);
    requireProduct(a.productId);
    const row = db.prepare(`INSERT INTO alerts (id,productId,targetCents,radiusM,enabled) VALUES (?,?,?,?,?)
      ON CONFLICT(productId) DO UPDATE SET targetCents=excluded.targetCents,
      radiusM=excluded.radiusM, enabled=excluded.enabled RETURNING *`)
      .get(randomUUID(), a.productId, a.targetCents, a.radiusM, Number(a.enabled));
    return alertRow(row);
  }

  function deleteAlert(id) {
    const { changes } = db.prepare('DELETE FROM alerts WHERE id=?').run(id);
    if (!changes) throw new ApiError(404, 'Alarm bulunamadı.');
  }

  function createOffer(body) {
    return atomic(db, () => {
      const now = clock();
      const o = validateOffer(body, now);
      requireProduct(o.productId);
      if (!db.prepare('SELECT 1 FROM stores WHERE id=?').get(o.storeId)) {
        throw new ApiError(404, 'Mağaza bulunamadı.');
      }
      const offer = { id: randomUUID(), ...o, status: 'pending', updatedAt: iso(now) };
      insertOffer(db, offer);
      logChange(db, offer.updatedAt, 'created', offer.id, 'Teklif incelemeye alındı.');
      return offer;
    });
  }

  function reviewOffer(id, body) {
    const { status, reason } = validateReview(body);
    return atomic(db, () => {
      const now = clock();
      const at = iso(now);
      const o = db.prepare('SELECT * FROM offers WHERE id=?').get(id);
      if (!o) throw new ApiError(404, 'Teklif bulunamadı.');
      if (o.status === 'rejected' || o.status === status) {
        throw new ApiError(409, 'Teklif bu işlem için uygun durumda değil.');
      }
      if (status === 'published') {
        if (o.endsAt <= at) throw new ApiError(409, 'Süresi dolan teklif yayımlanamaz.');
        if (o.updatedAt > at || o.updatedAt <= iso(now - maxAgeMs)) {
          throw new ApiError(409, 'Fiyat güncel değil. Son 24 saat içinde doğrulanmış yeni bir teklif girin.');
        }
        // Bekleyen iki gözlem ters sırada onaylanabilir. Eşit zamanda son eklenen önceliklidir.
        const latest = db.prepare(`SELECT id FROM offers WHERE storeId=? AND productId=?
          AND (id=? OR (status='published' AND endsAt > ?))
          ORDER BY updatedAt DESC, rowid DESC LIMIT 1`).get(o.storeId, o.productId, id, at);
        if (latest.id !== id) {
          throw new ApiError(409, 'Bu ürün ve şube için daha yeni bir fiyat yayında.');
        }
        const old = db.prepare(`UPDATE offers SET status='rejected'
          WHERE storeId=? AND productId=? AND status='published' RETURNING id`)
          .get(o.storeId, o.productId);
        if (old) logChange(db, at, 'superseded', old.id, 'Yerine yeni bir teklif yayımlandı: ' + id);
      }
      // Onay saatini fiyat gözlem saati yerine koymak eski veriyi yeni gösterir.
      db.prepare('UPDATE offers SET status=? WHERE id=?').run(status, id);
      logChange(db, at, status, id, reason);
      return offerRow({ ...o, status });
    });
  }

  return { catalog, alerts, upsertAlert, deleteAlert, createOffer, reviewOffer, close: () => db.close() };
}
