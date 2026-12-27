import { fileURLToPath } from 'node:url';
import { createPikoServer } from './app.mjs';

const host = process.env.PIKO_HOST || '127.0.0.1';
const port = Number(process.env.PIKO_PORT || 4100);
const token = process.env.PIKO_ADMIN_TOKEN?.trim() ?? '';
const dbPath = process.env.PIKO_DB || fileURLToPath(new URL('data/piko.sqlite', import.meta.url));
const aiUrl = process.env.PIKO_AI_URL || 'http://127.0.0.1:8100';

if (!['127.0.0.1', '0.0.0.0'].includes(host)) {
  throw new Error('PIKO_HOST 127.0.0.1 veya 0.0.0.0 olmalı.');
}
if (host === '0.0.0.0' && !token) {
  throw new Error('Yerel ağ testi için PIKO_ADMIN_TOKEN ayarlayın.');
}
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PIKO_PORT için geçerli bir port numarası girin.');
}

const server = createPikoServer({ token, dbPath, aiUrl });
server.listen(port, host, () => {
  console.log(`Piko · http://127.0.0.1:${port}/ · Berlin Mitte · Sentetik fiyatlar`);
  if (host === '0.0.0.0') console.warn('LAN testi açık. Katalog ve örnek alarmlar ağdaki cihazlarla paylaşılıyor.');
});
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close());
