import { requireSession } from './auth';
import {
  fetchWith429Retry,
  fetchWithTimeout,
  readBoundedText,
  readUpstreamErrorSnippet,
  validateOutboundUrl,
} from './security';
import { isRecord, jsonResponse, type Env } from './types';

export async function handleCopilot(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }

  const auth = await requireSession(request, env);
  if ('errorResponse' in auth) return auth.errorResponse;

  const rawBody = await readBoundedText(request, 256 * 1024);
  if (!rawBody.ok) return rawBody.response;

  let body: unknown;
  try {
    body = JSON.parse(rawBody.text);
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

    const targetModel =
      !model || model === 'gemini-2.5-flash' ? 'gemini-3.5-flash-lite' : model;
    const upstreamUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`;

    const upstream = await fetchWith429Retry(() =>
      fetchWithTimeout(
        upstreamUrl,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.7,
              responseMimeType: 'application/json',
            },
          }),
        },
        25_000,
      ),
    );

    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return jsonResponse(
        {
          ok: false,
          error: `Gemini API upstream error (${upstream.status})${detail ? `: ${detail}` : ''}`,
        },
        502,
      );
    }

    const data: unknown = await upstream.json().catch(() => null);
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

  if (provider === 'groq' || provider === 'openai-compatible') {
    const isGroq = provider === 'groq';
    let baseUrl = isGroq
      ? 'https://api.groq.com/openai/v1'
      : (env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
    let apiKey: string;

    if (!isGroq && clientBaseUrl) {
      const validUrl = validateOutboundUrl(clientBaseUrl);
      if (!validUrl.ok) {
        return jsonResponse({ ok: false, error: `Invalid baseUrl: ${validUrl.error}` }, 400);
      }
      if (!clientApiKey) {
        return jsonResponse(
          { ok: false, error: 'Custom baseUrl requires a client BYOK API key.' },
          400,
        );
      }
      baseUrl = validUrl.url.toString().replace(/\/+$/, '');
      apiKey = clientApiKey;
    } else {
      apiKey = clientApiKey || (isGroq ? env.GROQ_API_KEY?.trim() : env.OPENAI_API_KEY?.trim()) || '';
    }

    if (!apiKey) {
      return jsonResponse(
        {
          ok: false,
          error: isGroq
            ? 'Missing Groq API key (provide BYOK key or configure GROQ_API_KEY secret).'
            : 'Missing OpenAI-compatible API key (provide BYOK key or configure OPENAI_API_KEY secret).',
        },
        400,
      );
    }

    const targetModel = isGroq
      ? !model || model === 'llama-3.3-70b-versatile'
        ? 'openai/gpt-oss-120b'
        : model
      : model || 'gpt-4o-mini';

    const upstream = await fetchWith429Retry(() =>
      fetchWithTimeout(
        `${baseUrl}/chat/completions`,
        {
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
        },
        25_000,
      ),
    );

    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return jsonResponse(
        {
          ok: false,
          error: `LLM API upstream error (${upstream.status})${detail ? `: ${detail}` : ''}`,
        },
        502,
      );
    }

    const data: unknown = await upstream.json().catch(() => null);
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
