import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  areCopilotSettingsEqual,
  getProviderCredentials,
  mergeCopilotSettingsPatch,
  normalizeCopilotSettings,
  switchCopilotProvider,
} from '../src/utils/copilot/settings';

test('CopilotSettings: switching providers isolates API keys & models without leaking old keys', () => {
  const initial = normalizeCopilotSettings({
    provider: 'gemini',
    apiKey: 'AIza-gemini-key',
    model: 'gemini-2.5-flash',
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
  assert.equal(backToGemini.model, 'gemini-2.5-flash');
  assert.equal(getProviderCredentials(backToGemini, 'openai-compatible').apiKey, 'sk-openai-key');

  // Switch to Groq: starts clean with default Groq model, isolates key independently
  const switchedToGroq = switchCopilotProvider(backToGemini, 'groq');
  assert.equal(switchedToGroq.provider, 'groq');
  assert.equal(switchedToGroq.apiKey, '');
  assert.equal(switchedToGroq.model, 'llama-3.3-70b-versatile');

  const savedGroq = mergeCopilotSettingsPatch(
    switchedToGroq,
    { apiKey: '  gsk_groq_secret_key  ', model: 'llama-3.3-70b-versatile' },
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
