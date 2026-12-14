import { requireSession } from './auth';
import {
  fetchWith429Retry,
  fetchWithTimeout,
  readBoundedText,
  readUpstreamErrorSnippet,
  validateOutboundUrl,
} from './security';
import { isRecord, jsonResponse, type Env } from './types';

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

export async function handleVision(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }

  const auth = await requireSession(request, env);
  if ('errorResponse' in auth) return auth.errorResponse;

  const rawBody = await readBoundedText(request, 6 * 1024 * 1024);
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

  const provider = typeof body.provider === 'string' ? body.provider : 'gemini';
  const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl.trim() : '';
  const personaContext = typeof body.personaContext === 'string' ? body.personaContext.trim() : '';
  const clientApiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
  const clientModel = typeof body.model === 'string' ? body.model.trim() : '';
  const clientBaseUrl = typeof body.baseUrl === 'string' ? body.baseUrl.trim() : '';

  if (!imageDataUrl.startsWith('data:image/')) {
    return jsonResponse({ ok: false, error: 'imageDataUrl must be a valid base64 data URL.' }, 400);
  }

  const commaIdx = imageDataUrl.indexOf(',');
  if (commaIdx === -1) {
    return jsonResponse({ ok: false, error: 'Malformed imageDataUrl.' }, 400);
  }

  const headerPart = imageDataUrl.slice(5, commaIdx);
  const mimeType = headerPart.split(';')[0] || 'image/webp';
  const base64Data = imageDataUrl.slice(commaIdx + 1);

  const instruction = [
    'You are Persona OS AI Vision Tagger.',
    'Analyze this reference image for a consistent AI Persona production vault.',
    personaContext ? `Persona context: ${personaContext}` : '',
    'Reply with STRICTLY valid JSON (no markdown) matching:',
    '{"name":"Short descriptive title","suggestedType":"character-sheet|wardrobe|location|prop|supporting-cast","suggestedSheetTag":"front|three-quarter|profile|full-body|happy|surprised|focused|other","promptDescription":"Concise, rich English visual prompt description (colors, textures, silhouette, lighting, key details) ready for Flux/Kling/Veo consistency","notes":"Optional production continuity tip"}',
  ]
    .filter(Boolean)
    .join('\n');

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
            ? 'Missing Groq API key for Vision.'
            : 'Missing OpenAI-compatible API key for Vision.',
        },
        400,
      );
    }

    const model = isGroq
      ? clientModel &&
        clientModel !== 'openai/gpt-oss-120b' &&
        clientModel !== 'llama-3.3-70b-versatile'
        ? clientModel
        : 'meta-llama/llama-4-scout-17b-16e-instruct'
      : clientModel || 'gpt-4o-mini';

    const upstream = await fetchWithTimeout(
      `${baseUrl}/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: instruction },
                { type: 'image_url', image_url: { url: imageDataUrl } },
              ],
            },
          ],
        }),
      },
      25_000,
    );

    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return jsonResponse(
        {
          ok: false,
          error: `OpenAI Vision upstream error (${upstream.status})${detail ? `: ${detail}` : ''}`,
        },
        502,
      );
    }

    const data: unknown = await upstream.json().catch(() => null);
    if (!isRecord(data) || !Array.isArray(data.choices) || data.choices.length === 0) {
      return jsonResponse({ ok: false, error: 'Vision API returned empty choices.' }, 502);
    }
    const first = data.choices[0];
    if (!isRecord(first) || !isRecord(first.message) || typeof first.message.content !== 'string') {
      return jsonResponse({ ok: false, error: 'Unexpected Vision response shape.' }, 502);
    }

    return jsonResponse({ ok: true, text: extractJsonText(first.message.content) });
  }

  // Default: Gemini Multimodal Vision
  const apiKey = clientApiKey || env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey) {
    return jsonResponse({ ok: false, error: 'Missing Gemini API key for Vision.' }, 400);
  }

  const targetModel =
    !clientModel || clientModel === 'gemini-2.5-flash' ? 'gemini-3.5-flash-lite' : clientModel;
  const upstreamUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`;

  const upstream = await fetchWith429Retry(() => fetchWithTimeout(
    upstreamUrl,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: instruction },
              { inlineData: { mimeType, data: base64Data } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
        },
      }),
    },
    25_000,
  ));

  if (!upstream.ok) {
    const detail = await readUpstreamErrorSnippet(upstream);
    return jsonResponse(
      {
        ok: false,
        error: `Gemini Vision upstream error (${upstream.status})${detail ? `: ${detail}` : ''}`,
      },
      502,
    );
  }

  const data: unknown = await upstream.json().catch(() => null);
  if (!isRecord(data) || !Array.isArray(data.candidates) || data.candidates.length === 0) {
    return jsonResponse({ ok: false, error: 'Gemini Vision returned empty candidates.' }, 502);
  }
  const first = data.candidates[0];
  if (!isRecord(first) || !isRecord(first.content) || !Array.isArray(first.content.parts)) {
    return jsonResponse({ ok: false, error: 'Unexpected Gemini Vision response shape.' }, 502);
  }
  const firstPart = first.content.parts[0];
  if (!isRecord(firstPart) || typeof firstPart.text !== 'string') {
    return jsonResponse({ ok: false, error: 'Gemini Vision missing text output.' }, 502);
  }

  return jsonResponse({ ok: true, text: extractJsonText(firstPart.text) });
}
