export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function required(valid, message) {
  if (!valid) throw new ApiError(400, message);
}

function string(value, field, limit) {
  required(typeof value === 'string' && value.trim().length > 0
    && value.trim().length <= limit && !/[\u0000-\u001F\u007F]/u.test(value),
    `${field} alanı 1–${limit} karakterlik bir metin olmalı.`);
  return value.trim();
}

function positive(value, field, max = 100_000_000) {
  required(Number.isSafeInteger(value) && value > 0 && value <= max,
    `${field} alanı 1 ile ${max} arasında bir tam sayı olmalı.`);
  return value;
}

function flag(value, field) {
  required(typeof value === 'boolean', `${field} alanı true veya false olmalı.`);
  return value;
}

function futureUtc(value, now) {
  // Tarih taşmalarını (örneğin 31 Şubat) ve yerel saat belirsizliğini reddet.
  const valid = typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value);
  const instant = valid ? Date.parse(value) : NaN;
  required(Number.isFinite(instant) && new Date(instant).toISOString().slice(0, 19) === value.slice(0, 19),
    'endsAt UTC saat içermeli. Örnek 2030-01-15T18:00:00Z.');
  required(instant > now, 'Bitiş zamanı gelecekte olmalı.');
  return new Date(instant).toISOString();
}

export function validateAlert(body) {
  return {
    productId: string(body.productId, 'productId', 100),
    targetCents: positive(body.targetCents, 'targetCents'),
    radiusM: positive(body.radiusM, 'radiusM', 100_000),
    enabled: flag(body.enabled === undefined ? true : body.enabled, 'enabled')
  };
}

export function validateOffer(body, now) {
  const priceCents = positive(body.priceCents, 'priceCents');
  const regularCents = positive(body.regularCents, 'regularCents');
  required(priceCents <= regularCents, 'Teklif fiyatı normal fiyattan yüksek olamaz.');
  required(['yes', 'no', 'unknown'].includes(body.stock), 'Stok değeri yes, no veya unknown olmalı.');
  return {
    storeId: string(body.storeId, 'storeId', 100),
    productId: string(body.productId, 'productId', 100),
    priceCents, regularCents,
    membership: flag(body.membership, 'membership'),
    stock: body.stock,
    source: string(body.source, 'source', 160),
    endsAt: futureUtc(body.endsAt, now)
  };
}

export function validateReview(body) {
  required(['published', 'rejected'].includes(body.status), 'Karar published veya rejected olmalı.');
  return { status: body.status, reason: string(body.reason, 'reason', 500) };
}
