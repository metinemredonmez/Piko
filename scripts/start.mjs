import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
const cwd = fileURLToPath(new URL('..', import.meta.url));
const env = { ...process.env };
const port = Number(env.PIKO_PORT || 4100),
  aiPort = Number(env.PIKO_AI_PORT || 8100);
env.PIKO_AI_URL = 'http://127.0.0.1:' + aiPort;
const children = [];
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const p of children) if (p.exitCode === null) p.kill('SIGTERM');
  process.exitCode = code;
}
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => stop(0));
function launch(cmd, args) {
  const child = spawn(cmd, args, { cwd, env, stdio: 'inherit' });
  children.push(child);
  child.on('error', (e) => {
    console.error(cmd + ' başlatılamadı. ' + e.message);
    stop(1);
  });
  child.on('exit', () => {
    if (!stopping) stop(1);
  });
}
async function ready(url) {
  for (let i = 0; i < 60 && !stopping; i++) {
    try {
      const r = await fetch(url + '/health', { signal: AbortSignal.timeout(400) });
      if (r.ok && (await r.json()).ok) return true;
    } catch {}
    await delay(180);
  }
  if (!stopping) console.error('Başlatılamadı. Portları veya çalışma ortamını denetle.');
  stop(1);
  return false;
}
launch(env.PIKO_PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), [
  '-B',
  'ai-service/server.py',
]);
if (await ready(env.PIKO_AI_URL)) {
  launch(process.execPath, ['backend/server.mjs']);
  if (await ready('http://127.0.0.1:' + port))
    console.log('Piko hazır. http://127.0.0.1:' + port + '/ açın. Durdurmak için Ctrl+C.');
}
