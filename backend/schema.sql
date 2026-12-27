PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 3000;
PRAGMA journal_mode = WAL;

-- Bu örnekte mağaza ve ürün kimlikleri sabittir. Değişken alanlar ayrı tablolardadır.
CREATE TABLE IF NOT EXISTS stores (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  area TEXT NOT NULL,
  distanceM INTEGER NOT NULL CHECK (distanceM >= 0),
  walkMin INTEGER NOT NULL CHECK (walkMin >= 0),
  lat REAL NOT NULL,
  lng REAL NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  size INTEGER NOT NULL CHECK (size > 0),
  unit TEXT NOT NULL CHECK (unit IN ('g', 'ml', 'adet')),
  category TEXT NOT NULL,
  barcode TEXT NOT NULL,
  icon TEXT NOT NULL,
  aliases TEXT NOT NULL CHECK (json_valid(aliases))
) STRICT;

CREATE TABLE IF NOT EXISTS offers (
  id TEXT PRIMARY KEY,
  storeId TEXT NOT NULL REFERENCES stores(id),
  productId TEXT NOT NULL REFERENCES products(id),
  priceCents INTEGER NOT NULL CHECK (priceCents > 0),
  regularCents INTEGER NOT NULL CHECK (regularCents >= priceCents),
  membership INTEGER NOT NULL CHECK (membership IN (0, 1)),
  stock TEXT NOT NULL CHECK (stock IN ('yes', 'no', 'unknown')),
  status TEXT NOT NULL CHECK (status IN ('pending', 'published', 'rejected')),
  source TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  endsAt TEXT NOT NULL
) STRICT;

CREATE UNIQUE INDEX IF NOT EXISTS published_per_pair ON offers(storeId, productId)
  WHERE status = 'published';
CREATE INDEX IF NOT EXISTS live_catalog ON offers(status, endsAt);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  productId TEXT NOT NULL UNIQUE REFERENCES products(id),
  targetCents INTEGER NOT NULL CHECK (targetCents > 0),
  radiusM INTEGER NOT NULL CHECK (radiusM > 0),
  enabled INTEGER NOT NULL CHECK (enabled IN (0, 1))
) STRICT;

CREATE TABLE IF NOT EXISTS audit (
  id TEXT PRIMARY KEY,
  at TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('created', 'published', 'rejected', 'superseded')),
  offerId TEXT NOT NULL REFERENCES offers(id),
  reason TEXT NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS audit_latest ON audit(at DESC);
