import { testCopilotModel } from '../src/utils/copilot/providers';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchWith429Retry, parseRetryAfterMs } from '../src/utils/copilot/retry';
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GROQ_MODEL,
  areCopilotSettingsEqual,
  getProviderCredentials,
  mergeCopilotSettingsPatch,
  migrateLegacyCopilotModel,
  normalizeCopilotSettings,
  switchCopilotProvider,
} from '../src/utils/copilot/settings';

test('CopilotSettings: switching providers isolates API keys & models without leaking old keys', () => {
  const initial = normalizeCopilotSettings({
    provider: 'gemini',
    apiKey: 'AIza-gemini-key',
    model: DEFAULT_GEMINI_MODEL,
  });

  // Switch from Gemini to OpenAI-compatible: must NOT keep Gemini key
  const switchedToOpenAI = switchCopilotProvider(initial, 'openai-compatible');
  assert.equal(switchedToOpenAI.provider, 'openai-compatible');
  assert.equal(switchedToOpenAI.apiKey, '');
  assert.equal(switchedToOpenAI.model, 'gpt-4o-mini');
  assert.equal(switchedToOpenAI.baseUrl, 'https://api.openai.com/v1');

  // Enter OpenAI key & confirm save (trim)
  const savedOpenAI = mergeCopilotSettingsPatch(
    switchedToOpenAI,
    { apiKey: '  sk-openai-key  ', model: 'gpt-4.1-mini' },
    { trim: true },
  );
  assert.equal(savedOpenAI.apiKey, 'sk-openai-key');
  assert.equal(savedOpenAI.model, 'gpt-4.1-mini');

  // Switch back to Gemini: restores Gemini key, does NOT leak OpenAI key
  const backToGemini = switchCopilotProvider(savedOpenAI, 'gemini');
  assert.equal(backToGemini.provider, 'gemini');
  assert.equal(backToGemini.apiKey, 'AIza-gemini-key');
  assert.equal(backToGemini.model, 'gemini-3.5-flash-lite');
  assert.equal(getProviderCredentials(backToGemini, 'openai-compatible').apiKey, 'sk-openai-key');

  // Switch to Groq: starts clean with default Groq model, isolates key independently
  const switchedToGroq = switchCopilotProvider(backToGemini, 'groq');
  assert.equal(switchedToGroq.provider, 'groq');
  assert.equal(switchedToGroq.apiKey, '');
  assert.equal(switchedToGroq.model, 'openai/gpt-oss-120b');

  const savedGroq = mergeCopilotSettingsPatch(
    switchedToGroq,
    { apiKey: '  gsk_groq_secret_key  ', model: DEFAULT_GROQ_MODEL },
    { trim: true },
  );
  assert.equal(savedGroq.apiKey, 'gsk_groq_secret_key');
  assert.equal(getProviderCredentials(savedGroq, 'groq').apiKey, 'gsk_groq_secret_key');
  assert.equal(getProviderCredentials(savedGroq, 'gemini').apiKey, 'AIza-gemini-key');
  assert.equal(getProviderCredentials(savedGroq, 'openai-compatible').apiKey, 'sk-openai-key');

  // Switch to offline-heuristic: active apiKey is cleared, Groq key preserved
  const offline = switchCopilotProvider(savedGroq, 'offline-heuristic');
  assert.equal(offline.provider, 'offline-heuristic');
  assert.equal(offline.apiKey, '');
  assert.equal(getProviderCredentials(offline, 'groq').apiKey, 'gsk_groq_secret_key');

  // Equality check detects unsaved changes & ignores whitespace differences
  assert.equal(
    areCopilotSettingsEqual(
      savedOpenAI,
      mergeCopilotSettingsPatch(savedOpenAI, { apiKey: ' sk-openai-key ' }),
    ),
    true,
  );
  assert.equal(areCopilotSettingsEqual(savedOpenAI, backToGemini), false);
});

test('CopilotSettings: automatically migrates deprecated legacy model IDs while preserving custom models', () => {
  assert.equal(migrateLegacyCopilotModel('gemini', 'gemini-2.5-flash'), 'gemini-3.5-flash-lite');
  assert.equal(migrateLegacyCopilotModel('gemini', 'gemini-3.8-flash'), 'gemini-3.8-flash');
  assert.equal(migrateLegacyCopilotModel('groq', 'llama-3.3-70b-versatile'), 'openai/gpt-oss-120b');

  // Legacy Groq settings loaded from IndexedDB
  const migratedGroq = normalizeCopilotSettings(
    {
      provider: 'groq',
      apiKey: 'gsk_existing',
      model: 'llama-3.3-70b-versatile',
      providerConfigs: {
        gemini: { apiKey: 'AIza-existing', model: 'gemini-2.5-flash' },
        groq: { apiKey: 'gsk_existing', model: 'llama-3.3-70b-versatile' },
        'openai-compatible': { apiKey: 'sk-existing', model: 'gpt-4o-mini', baseUrl: 'https://api.openai.com/v1' },
      },
    },
    { trim: true },
  );

  assert.equal(migratedGroq.model, 'openai/gpt-oss-120b');
  assert.equal(getProviderCredentials(migratedGroq, 'groq').model, 'openai/gpt-oss-120b');
  assert.equal(getProviderCredentials(migratedGroq, 'gemini').model, 'gemini-3.5-flash-lite');
  assert.equal(getProviderCredentials(migratedGroq, 'openai-compatible').model, 'gpt-4o-mini');

  // Custom newer Gemini model is preserved untouched
  const customGemini = normalizeCopilotSettings(
    {
      provider: 'gemini',
      apiKey: 'AIza-custom',
      model: 'gemini-3.8-flash',
    },
    { trim: true },
  );
  assert.equal(customGemini.model, 'gemini-3.8-flash');
});

test('fetchWith429Retry: parses Groq retry hints, retries transient 429s, and fails fast on long waits', async () => {
  assert.equal(
    parseRetryAfterMs(
      null,
      'Rate limit reached for model openai/gpt-oss-120b. Please try again in 825ms.',
    ),
    825,
  );
  assert.equal(parseRetryAfterMs('1.5', ''), 1_500);
  assert.equal(parseRetryAfterMs(null, 'Please try again in 2m3.5s.'), 123_500);

  // Transient 429 with 825ms hint retries once and succeeds
  const slept: number[] = [];
  let calls = 0;
  const okRes = await fetchWith429Retry(
    async () => {
      calls += 1;
      if (calls === 1) {
        return new Response('Rate limit reached. Please try again in 825ms.', { status: 429 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    },
    {
      maxRetries: 2,
      maxDelayMs: 5_000,
      sleep: async (ms) => {
        slept.push(ms);
      },
    },
  );
  assert.equal(okRes.status, 200);
  assert.equal(calls, 2);
  assert.deepEqual(slept, [925]);

  // Long daily-limit wait (> maxDelayMs) fails fast without sleeping and preserves body
  const fastFailSlept: number[] = [];
  let fastFailCalls = 0;
  const longWaitRes = await fetchWith429Retry(
    async () => {
      fastFailCalls += 1;
      return new Response('Daily limit reached. Please try again in 10m.', { status: 429 });
    },
    {
      maxRetries: 2,
      maxDelayMs: 5_000,
      sleep: async (ms) => {
        fastFailSlept.push(ms);
      },
    },
  );
  assert.equal(longWaitRes.status, 429);
  assert.equal(fastFailCalls, 1);
  assert.deepEqual(fastFailSlept, []);
  assert.match(await longWaitRes.text(), /10m/);

  // Persistent 429 without hint caps at maxRetries with exponential backoff
  const cappedSlept: number[] = [];
  let cappedCalls = 0;
  const cappedRes = await fetchWith429Retry(
    async () => {
      cappedCalls += 1;
      return new Response('Too many requests', { status: 429 });
    },
    {
      maxRetries: 2,
      maxDelayMs: 5_000,
      baseDelayMs: 1_000,
      sleep: async (ms) => {
        cappedSlept.push(ms);
      },
    },
  );
  assert.equal(cappedRes.status, 429);
  assert.equal(cappedCalls, 3);
  assert.deepEqual(cappedSlept, [1_000, 2_000]);
});

test('503 retries use bounded exponential delays and stop on success', async () => {
  let calls = 0;
  const delays: number[] = [];
  const res = await fetchWith429Retry(async () => new Response('', { status: ++calls === 4 ? 200 : 503 }), {
    maxRetries: 3, sleep: async (ms) => { delays.push(ms); },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(delays, [1000, 2000, 4000]);
});

test('model probe validates the actual answer and skips offline templates', async () => {
  const original = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async () => {
      const text = JSON.stringify({ sum: ++calls === 1 ? 41 : 42 });
      return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
    };
    const settings = normalizeCopilotSettings({ provider: 'gemini', model: 'test', apiKey: 'fake' });
    assert.equal(await testCopilotModel(settings), false);
    assert.equal(await testCopilotModel(settings), true);
    assert.equal(await testCopilotModel(switchCopilotProvider(settings, 'offline-heuristic')), false);
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = original;
  }
});
