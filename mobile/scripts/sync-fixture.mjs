import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const source = new URL('../../fixtures/seed.json', import.meta.url);
const destination = new URL('../src/demo.json', import.meta.url);
if (existsSync(source)) {
  const { stores, products, alerts, asOf, offers } = JSON.parse(readFileSync(source, 'utf8'));
  const visible = offers.filter(
    (o) => o.status === 'published' && Date.parse(o.endsAt) > Date.parse(asOf),
  );
  writeFileSync(
    destination,
    JSON.stringify({ asOf, stores, products, alerts, offers: visible }, null, 2) + '\n',
  );
} else if (!existsSync(destination)) {
  throw new Error('fixtures/seed.json veya mobile/src/demo.json bulunamadı.');
}
