import { isRecord, jsonResponse, type Env } from './types';

export async function handleCopilot(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
  }

  if (!isRecord(body)) {
    return jsonResponse({ ok: false, error: 'Expected JSON object.' }, 400);
  }

  const provider = typeof body.provider === 'string' ? body.provider : '';
  const prompt = typeof body.prompt === 'string' ? body.prompt : '';
  const model = typeof body.model === 'string' ? body.model.trim() : '';
  const clientApiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
  const clientBaseUrl = typeof body.baseUrl === 'string' ? body.baseUrl.trim() : '';

  if (!prompt.trim()) {
    return jsonResponse({ ok: false, error: 'Prompt is required.' }, 400);
  }

  if (provider === 'gemini') {
    const apiKey = clientApiKey || env.GEMINI_API_KEY?.trim() || '';
    if (!apiKey) {
      return jsonResponse(
        {
          ok: false,
          error: 'Missing Gemini API key (provide BYOK key or configure GEMINI_API_KEY secret).',
        },
        400,
      );
    }

    const targetModel = model || 'gemini-2.5-flash';
    const upstreamUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const upstream = await fetch(upstreamUrl, {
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

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      return jsonResponse(
        { ok: false, error: `Gemini API error (${upstream.status}): ${errText.slice(0, 200)}` },
        upstream.status,
      );
    }

    const data: unknown = await upstream.json();
    if (!isRecord(data) || !Array.isArray(data.candidates) || data.candidates.length === 0) {
      return jsonResponse({ ok: false, error: 'Gemini API returned empty candidates.' }, 502);
    }
    const first = data.candidates[0];
    if (!isRecord(first) || !isRecord(first.content) || !Array.isArray(first.content.parts)) {
      return jsonResponse({ ok: false, error: 'Unexpected Gemini API response shape.' }, 502);
    }
    const firstPart = first.content.parts[0];
    if (!isRecord(firstPart) || typeof firstPart.text !== 'string') {
      return jsonResponse({ ok: false, error: 'Gemini API response missing text part.' }, 502);
    }

    return jsonResponse({ ok: true, text: firstPart.text });
  }

  if (provider === 'openai-compatible') {
    const apiKey = clientApiKey || env.OPENAI_API_KEY?.trim() || '';
    if (!apiKey) {
      return jsonResponse(
        {
          ok: false,
          error:
            'Missing OpenAI-compatible API key (provide BYOK key or configure OPENAI_API_KEY secret).',
        },
        400,
      );
    }

    const baseUrl = (
      clientBaseUrl ||
      env.OPENAI_BASE_URL?.trim() ||
      'https://api.openai.com/v1'
    ).replace(/\/+$/, '');
    const targetModel = model || 'gpt-4o-mini';

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: targetModel,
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

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      return jsonResponse(
        { ok: false, error: `LLM API error (${upstream.status}): ${errText.slice(0, 200)}` },
        upstream.status,
      );
    }

    const data: unknown = await upstream.json();
    if (!isRecord(data) || !Array.isArray(data.choices) || data.choices.length === 0) {
      return jsonResponse({ ok: false, error: 'LLM API returned empty choices.' }, 502);
    }
    const first = data.choices[0];
    if (!isRecord(first) || !isRecord(first.message) || typeof first.message.content !== 'string') {
      return jsonResponse({ ok: false, error: 'Unexpected OpenAI-compatible response shape.' }, 502);
    }

    return jsonResponse({ ok: true, text: first.message.content });
  }

  return jsonResponse({ ok: false, error: `Unsupported provider "${provider}".` }, 400);
}
