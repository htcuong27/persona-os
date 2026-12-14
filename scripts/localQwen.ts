import { totalmem } from 'node:os';

const ollama = 'http://127.0.0.1:11434/api';
const GiB = 1024 ** 3;
const reserve = 6 * GiB;
export const smallQwen = 'qwen3.5:4b';
const largeQwen = 'qwen4:35b-a3b';

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function localQwenStatus(memory = totalmem(), model = largeQwen) {
  // Conservative budget for macOS, browser, and a short context on unified memory.
  if (model !== smallQwen && model !== largeQwen) return 'missing';
  if (memory < (model === smallQwen ? 4e9 : 36e9) + reserve) return 'memory';
  try {
    const res = await fetch(ollama + '/tags', { redirect: 'error', signal: AbortSignal.timeout(1800) });
    if (!res.ok) return 'offline';
    const data: unknown = await res.json();
    if (!record(data) || !Array.isArray(data.models)) return 'offline';
    const installed: unknown = data.models.find((m: unknown) => record(m) && m.name === model);
    if (!record(installed) || typeof installed.size !== 'number' || installed.size <= 0) return 'missing';
    return installed.size + reserve <= memory ? 'available' : 'memory';
  } catch {
    return 'offline';
  }
}

let busy = false;

export async function generateLocalQwen(prompt: string, memory = totalmem(), model = largeQwen, image?: string) {
  if (busy) return { error: 'busy' };
  busy = true;
  try {
    const status = await localQwenStatus(memory, model);
    if (status !== 'available') return { error: status };
    const res = await fetch(ollama + '/chat', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(120000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model, stream: false, format: 'json', think: false, keep_alive: '5m',
        options: { num_ctx: 8192, num_predict: 2048, temperature: 0.2 },
        messages: [{ role: 'user', content: prompt, images: image ? [image] : undefined }],
      }),
    });
    if (!res.ok) return { error: 'HTTP ' + res.status };
    const data: unknown = await res.json();
    if (record(data) && data.done_reason === 'length') return { error: 'length' };
    if (!record(data) || data.done !== true ||
        !record(data.message) || typeof data.message.content !== 'string' ||
        !record(JSON.parse(data.message.content))) return { error: 'invalid' };
    return { text: data.message.content };
  } catch (err) {
    if (err instanceof SyntaxError) return { error: 'invalid' };
    return { error: err instanceof Error && err.name === 'TimeoutError' ? 'timeout' : 'offline' };
  } finally {
    busy = false;
  }
}
