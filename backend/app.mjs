import { timingSafeEqual } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openRepository } from './repository.mjs';
import { ApiError } from './validation.mjs';

const adminDir = fileURLToPath(new URL('../admin', import.meta.url));
const publicFiles = new Set(['/index.html', '/style.css', '/icons.js', '/app.js', '/seed.js', '/favicon.ico']);
const mediaTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon'
};
const maxBytes = 1024 * 1024;

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ApiError(415, 'İçerik türü application/json olmalı.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw new ApiError(413, 'İstek 1 MiB sınırını aşıyor.');
    chunks.push(chunk);
  }
  let value;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ApiError(400, 'Geçerli bir JSON gövdesi gönderin.');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'JSON nesnesi gönderin.');
  }
  return value;
}

function localOnly(req) {
  const ip = req.socket.remoteAddress;
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip)
      || !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(req.headers.host ?? '')) {
    throw new ApiError(403, 'Yönetim yalnızca bu bilgisayardan kullanılabilir.');
  }
}

function authenticate(req, token) {
  localOnly(req);
  if (!token) return;
  const given = Buffer.from(req.headers.authorization ?? '');
  const expected = Buffer.from('Bearer ' + token);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    throw new ApiError(401, 'Yönetim anahtarı eksik veya hatalı.');
  }
}

async function serveAdmin(req, res, path) {
  localOnly(req);
  const file = path === '/' ? '/index.html' : path;
  const mime = mediaTypes[extname(file)];
  if (!mime || !(publicFiles.has(file) ||
      /^\/assets\/(?:[\w-]+\/)*[\w.-]+\.(?:svg|woff2|png|webp|ico)$/.test(file))) {
    throw new ApiError(404, 'Dosya bulunamadı.');
  }
  try {
    const root = await realpath(adminDir);
    const target = await realpath(resolve(root, file.slice(1)));
    if (!target.startsWith(root + sep)) throw new ApiError(403, 'Erişim engellendi.');
    const bytes = await readFile(target);
    res.writeHead(200, { 'Content-Type': mime, 'Content-Length': bytes.length });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    if (error.code === 'ENOENT') throw new ApiError(404, 'Yönetim dosyası bulunamadı.');
    throw error;
  }
}

async function forwardAi(res, baseUrl, endpoint, body, timeoutMs) {
  // Sabit yolları ve yalnızca JSON içeriğini aktar. Yönetim anahtarı yerelde kalır.
  try {
    const result = await fetch(new URL('/' + endpoint, baseUrl), {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(timeoutMs),
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    if (result.status >= 500) throw new Error('AI');
    const data = await result.json();
    return json(res, result.status, data);
  } catch {
    throw new ApiError(503, 'AI servisi yanıt vermedi. Yerel AI servisini kontrol edin.');
  }
}

export function createPikoServer({
  dbPath = ':memory:', token = '', aiUrl = 'http://127.0.0.1:8100',
  aiTimeoutMs = 3500, clock = Date.now
} = {}) {
  const repo = openRepository(dbPath, clock);

  async function route(req, res) {
    const { method } = req;
    const path = req.url.split('?')[0];
    if (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host) {
      throw new ApiError(403, 'Farklı bir web kaynağından erişim engellendi.');
    }
    if (method === 'GET' && path === '/health') return json(res, 200, { ok: true, service: 'piko' });
    if (method === 'GET' && path === '/api/catalog') return json(res, 200, repo.catalog());
    if (path === '/api/alerts') {
      if (method === 'GET') return json(res, 200, repo.alerts());
      if (method === 'POST') return json(res, 200, repo.upsertAlert(await readBody(req)));
    }
    const remove = path.match(/^\/api\/alerts\/([\w-]+)$/);
    if (method === 'DELETE' && remove) {
      repo.deleteAlert(remove[1]);
      return res.writeHead(204).end();
    }
    if (path.startsWith('/api/admin/')) {
      authenticate(req, token);
      if (method === 'GET' && path === '/api/admin/state') return json(res, 200, repo.catalog(true));
      if (method === 'POST') {
        if (path === '/api/admin/offers') return json(res, 201, repo.createOffer(await readBody(req)));
        const review = path.match(/^\/api\/admin\/offers\/([\w-]+)\/review$/);
        if (review) return json(res, 200, repo.reviewOffer(review[1], await readBody(req)));
        const ai = path.match(/^\/api\/admin\/(match|rank|draft)$/);
        if (ai) return forwardAi(res, aiUrl, ai[1], await readBody(req), aiTimeoutMs);
      }
    }
    if (!path.startsWith('/api/') && (method === 'GET' || method === 'HEAD')) {
      return serveAdmin(req, res, path);
    }
    throw new ApiError(404, 'Bu yol ve yöntem için işlem bulunamadı.');
  }

  const server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    try {
      await route(req, res);
    } catch (error) {
      if (res.destroyed || res.writableEnded) return;
      if (error instanceof ApiError) {
        if (error.status === 401) res.setHeader('WWW-Authenticate', 'Bearer');
        json(res, error.status, { error: error.message });
      } else {
        console.error('Piko:', error.message);
        json(res, 500, { error: 'İşlem tamamlanamadı.' });
      }
    }
  });
  server.once('close', repo.close);
  return server;
}
