import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateLocalQwen, localQwenStatus } from '../scripts/localQwen';
import { normalizeCopilotSettings, switchCopilotProvider } from '../src/utils/copilot/settings';

test('Local Qwen isolates remote credentials and survives normalization', () => {
  const local = switchCopilotProvider({ provider: 'groq', model: 'example', apiKey: 'private' }, 'qwen4-local');
  assert.equal(local.apiKey, '');
  assert.equal(local.model, 'qwen4:35b-a3b');
  assert.deepEqual(normalizeCopilotSettings(local), local);
  assert.equal(switchCopilotProvider(local, 'groq').apiKey, 'private');
});

test('16 GiB blocks before I/O. Larger hosts use only installed Qwen4 on loopback', async () => {
  const original = globalThis.fetch;
  const urls: string[] = [];
  const memory = 64 * 1024 ** 3;
  let installed = false;
  try {
    globalThis.fetch = async (url, init) => {
      urls.push(String(url));
      if (String(url).endsWith('/tags')) {
        return Response.json({ models: installed ? [{ name: 'qwen4:35b-a3b', size: 37e9 }] : [] });
      }
      assert.equal(new Headers(init?.headers).has('authorization'), false);
      assert.equal(JSON.parse(String(init?.body)).model, 'qwen4:35b-a3b');
      return Response.json({ done: true, message: { content: '{"ok":true}' } });
    };
    assert.deepEqual(await generateLocalQwen('test', 16 * 1024 ** 3), { error: 'memory' });
    assert.equal(urls.length, 0);
    assert.equal(await localQwenStatus(memory), 'missing');
    installed = true;
    assert.deepEqual(await generateLocalQwen('test', memory), { text: '{"ok":true}' });
    assert.deepEqual(urls, ['tags','tags','chat'].map((path) => 'http://127.0.0.1:11434/api/' + path));
  } finally {
    globalThis.fetch = original;
  }
});

test('Qwen3.5 4B uses a 16 GiB machine without sending cloud credentials', async () => {
  const original = globalThis.fetch;
  const local = switchCopilotProvider({ provider: 'gemini', apiKey: 'secret', model: 'old' }, 'qwen35-local');
  assert.equal(local.model, 'qwen3.5:4b');
  assert.equal(local.apiKey, '');
  assert.deepEqual(normalizeCopilotSettings(local), local);
  try {
    globalThis.fetch = async (url, init) => {
      if (String(url).endsWith('/tags')) return Response.json({ models: [{ name: local.model, size: 4e9 }] });
      assert.equal(String(url), 'http://127.0.0.1:11434/api/chat');
      assert.equal(JSON.parse(String(init?.body)).model, local.model);
      assert.ok(!String(init?.body).includes('secret'));
      return Response.json({ done: true, message: { content: '{"shots":[]}' } });
    };
    assert.deepEqual(await generateLocalQwen('demo', 16 * 1024 ** 3, local.model), { text: '{"shots":[]}' });
    assert.equal(await localQwenStatus(16 * 1024 ** 3, 'other'), 'missing');
  } finally {
    globalThis.fetch = original;
  }
});
