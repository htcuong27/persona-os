import type { CopilotRemoteProvider, CopilotSettings } from '../../types/models';
import { fetchWith429Retry } from './retry';
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GROQ_BASE_URL,
  DEFAULT_GROQ_MODEL,
  DEFAULT_OPENAI_MODEL,
  migrateLegacyCopilotModel,
} from './settings';
import { isRecord } from './types';

interface ProxyResult {
  handled: boolean;
  text?: string;
}

async function tryWorkerCopilotProxy(
  provider: CopilotRemoteProvider,
  settings: CopilotSettings,
  prompt: string,
): Promise<ProxyResult> {
  if (typeof window === 'undefined' || !window.location.origin.startsWith('http')) {
    return { handled: false };
  }

  let response: Response;
  try {
    response = await fetch('/api/copilot', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider,
        prompt,
        model: migrateLegacyCopilotModel(provider, settings.model.trim()),
        apiKey: settings.apiKey.trim(),
        baseUrl: settings.baseUrl?.trim() ?? '',
      }),
    });
  } catch {
    return { handled: false };
  }

  const contentType = response.headers.get('Content-Type') ?? '';
  // Under local `vite dev` without Wrangler, `/api/copilot` returns 404 or index.html.
  // If unauthenticated (401) but user provided a client BYOK key, fall back to direct browser call.
  if (
    response.status === 404 ||
    (response.status === 401 && Boolean(settings.apiKey.trim())) ||
    !contentType.includes('application/json')
  ) {
    return { handled: false };
  }

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const errMsg =
      isRecord(data) && typeof data.error === 'string'
        ? data.error
        : `Copilot proxy error (${response.status})`;
    throw new Error(errMsg);
  }

  if (isRecord(data) && typeof data.text === 'string') {
    return { handled: true, text: data.text };
  }

  throw new Error('Unexpected Copilot proxy response shape.');
}

export async function callGeminiApi(
  settings: CopilotSettings,
  prompt: string,
): Promise<string> {
  const proxyResult = await tryWorkerCopilotProxy('gemini', settings, prompt);
  if (proxyResult.handled && typeof proxyResult.text === 'string') {
    return proxyResult.text;
  }

  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Missing Gemini API key.');
  }
  const model = migrateLegacyCopilotModel('gemini', settings.model.trim()) || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetchWith429Retry(() =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
        },
      }),
    }),
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data: unknown = await response.json();
  if (!isRecord(data) || !Array.isArray(data.candidates) || data.candidates.length === 0) {
    throw new Error('Gemini API returned empty candidates.');
  }
  const first = data.candidates[0];
  if (!isRecord(first) || !isRecord(first.content) || !Array.isArray(first.content.parts)) {
    throw new Error('Unexpected Gemini API response shape.');
  }
  const firstPart = first.content.parts[0];
  if (!isRecord(firstPart) || typeof firstPart.text !== 'string') {
    throw new Error('Gemini API response missing text part.');
  }
  return firstPart.text;
}

export async function callGroqApi(
  settings: CopilotSettings,
  prompt: string,
): Promise<string> {
  const proxyResult = await tryWorkerCopilotProxy('groq', settings, prompt);
  if (proxyResult.handled && typeof proxyResult.text === 'string') {
    return proxyResult.text;
  }

  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Missing Groq API key.');
  }
  const model = migrateLegacyCopilotModel('groq', settings.model.trim()) || DEFAULT_GROQ_MODEL;

  const response = await fetchWith429Retry(() =>
    fetch(`${DEFAULT_GROQ_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: 'You are Persona OS AI Copilot. Always reply with strictly valid JSON.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    }),
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Groq API error (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data: unknown = await response.json();
  if (!isRecord(data) || !Array.isArray(data.choices) || data.choices.length === 0) {
    throw new Error('Groq API returned empty choices.');
  }
  const first = data.choices[0];
  if (!isRecord(first) || !isRecord(first.message) || typeof first.message.content !== 'string') {
    throw new Error('Unexpected Groq API response shape.');
  }
  return first.message.content;
}

export async function callLocalQwen(settings: CopilotSettings, prompt: string, image?: string): Promise<string> {
  if (!settings.provider.endsWith('-local')) throw new Error('Expected local model');
  for (let attempt = 0; ; attempt++) {
    if (typeof window === 'undefined' || !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) {
      throw new Error('Qwen local: localhost');
    }
    const response = await fetch(settings.provider === 'qwen35-local' ? '/api/local-qwen35' : '/api/local-qwen4', {
      method: 'POST', redirect: 'error', credentials: 'omit',
      headers: { 'Content-Type': 'application/json', 'X-Shot-Craft': 'local' },
      body: JSON.stringify({ prompt, image }),
    });
    const data: unknown = await response.json().catch(() => null);
    if (response.ok && isRecord(data) && typeof data.text === 'string') return data.text;
    const code = isRecord(data) && typeof data.error === 'string' ? data.error : 'offline';
    if (attempt === 0 && ['invalid', 'length', 'busy'].includes(code)) {
      if (code === 'busy') await new Promise((resolve) => setTimeout(resolve, 1500));
      else prompt += '\nUse concise values. Return one complete JSON object only.';
      continue;
    }
    throw new Error('Qwen local: ' + code);
  }
}

export async function callOpenAICompatibleApi(
  settings: CopilotSettings,
  prompt: string,
): Promise<string> {
  if (settings.provider === 'qwen4-local' || settings.provider === 'qwen35-local') {
    return callLocalQwen(settings, prompt);
  }
  const proxyResult = await tryWorkerCopilotProxy('openai-compatible', settings, prompt);
  if (proxyResult.handled && typeof proxyResult.text === 'string') {
    return proxyResult.text;
  }

  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Missing OpenAI-compatible API key.');
  }
  const baseUrl = (settings.baseUrl?.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = settings.model.trim() || DEFAULT_OPENAI_MODEL;

  const response = await fetchWith429Retry(() =>
    fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: 'You are Persona OS AI Copilot. Always reply with strictly valid JSON.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    }),
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`LLM API error (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data: unknown = await response.json();
  if (!isRecord(data) || !Array.isArray(data.choices) || data.choices.length === 0) {
    throw new Error('LLM API returned empty choices.');
  }
  const first = data.choices[0];
  if (!isRecord(first) || !isRecord(first.message) || typeof first.message.content !== 'string') {
    throw new Error('Unexpected OpenAI-compatible response shape.');
  }
  return first.message.content;
}

export async function testCopilotModel(settings: CopilotSettings): Promise<boolean> {
  if (settings.provider === 'offline-heuristic') return false;
  const call = settings.provider === 'gemini' ? callGeminiApi
    : settings.provider === 'groq' ? callGroqApi : callOpenAICompatibleApi;
  const raw = await call(settings, 'Return only JSON with key "sum" equal to 17 + 25 as a number.');
  const data: unknown = JSON.parse(raw);
  return isRecord(data) && data.sum === 42;
}
