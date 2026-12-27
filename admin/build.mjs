import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['src/index.jsx'],
  bundle: true,
  minify: true,
  outfile: 'app.js',
  target: 'es2020',
  legalComments: 'inline',
  define: { 'process.env.NODE_ENV': '"production"' },
});
const css = read('style.css', 'utf8').replace(
  /url\((assets\/\d+.woff2)\)/g,
  (_, s) => 'url(data:font/woff2;base64,' + read(s).toString('base64') + ')',
);
const js = read('app.js', 'utf8').replace(/<\/script/gi, '<\\/script');
const page = read('index.html', 'utf8')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replace(
    '<script src="app.js"></script>',
    () => '<script>window.PIKO_OFFLINE=true;' + js + '</script>',
  );

const legal = ['react', 'react-dom', 'scheduler', 'lucide-react']
  .map((pkg) => pkg + '\n' + read('node_modules/' + pkg + '/' + 'LICENSE', 'utf8'))
  .join('\n\n');
write('THIRD-PARTY.txt', legal);

const notices = legal + '\n\n' + read('assets/Inter-OFL.txt', 'utf8');
write(
  '../Piko-Onizleme.html',
  page.replace(
    '</body>',
    () =>
      '<script type="text/plain" id="licenses">' +
      notices.replace(/<\/script/gi, '<\\/script') +
      '</script></body>',
  ),
);
