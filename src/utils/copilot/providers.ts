import type { CopilotSettings } from '../../types/models';
import { isRecord } from './types';

export async function callGeminiApi(
  settings: CopilotSettings,
  prompt: string,
): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Missing Gemini API key.');
  }
  const model = settings.model.trim() || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    }),
  });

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

export async function callOpenAICompatibleApi(
  settings: CopilotSettings,
  prompt: string,
): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Missing OpenAI-compatible API key.');
  }
  const baseUrl = (settings.baseUrl?.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = settings.model.trim() || 'gpt-4o-mini';

  const response = await fetch(`${baseUrl}/chat/completions`, {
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
  });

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
