import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const host = '127.0.0.1:11434';
let ollama;
let vite;
let stopping = false;

async function available() {
  try {
    const response = await fetch('http://' + host + '/api/version', {
      signal: AbortSignal.timeout(800), redirect: 'error',
    });
    return response.ok && typeof (await response.json()).version === 'string';
  } catch {
    return false;
  }
}

function stop() {
  stopping = true;
  vite?.kill('SIGTERM');
  ollama?.kill('SIGTERM');
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, stop);
process.once('exit', stop);

async function startOllama() {
  if (await available()) {
    console.log('[Shot Craft] Dùng Ollama đang chạy trên ' + host);
    return;
  }
  if (stopping) return;
  // Keep the child handle as proof of ownership. Never stop a server by port or name.
  ollama = spawn('ollama', ['serve'], {
    env: {
      ...process.env, OLLAMA_HOST: host, OLLAMA_NO_CLOUD: '1',
      OLLAMA_NUM_PARALLEL: '1', OLLAMA_MAX_LOADED_MODELS: '1',
    },
    stdio: 'ignore',
  });
  ollama.once('error', () => { ollama = undefined; });
  ollama.once('exit', () => { ollama = undefined; });
  for (let i = 0; i < 40 && ollama && !stopping; i++) {
    await delay(200);
    if (await available()) {
      console.log('[Shot Craft] Ollama sẵn sàng trên ' + host);
      return;
    }
  }
  if (!stopping) console.warn('[Shot Craft] Ollama chưa sẵn sàng. Vẫn có thể dùng Studio thủ công.');
}

await startOllama();
if (!stopping) {
  const cli = fileURLToPath(new URL('./bin/vite.js', import.meta.resolve('vite/package.json')));
  vite = spawn(process.execPath, [cli, ...process.argv.slice(2)], { stdio: 'inherit' });
  vite.once('exit', (code) => {
    process.exitCode = code ?? (stopping ? 0 : 1);
    vite = undefined;
    stop();
  });
}
