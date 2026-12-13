import { generateLocalQwen, localQwenStatus, smallQwen } from './localQwen';
import crypto from 'node:crypto';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';

interface LocalEnv {
  GEMINI_API_KEY?: string;
  GROQ_API_KEY?: string;
  OPENAI_API_KEY?: string;
  OPENAI_BASE_URL?: string;
  FAL_API_KEY?: string;
  REPLICATE_API_TOKEN?: string;
  WEBHOOK_SIGNING_SECRET?: string;
  AUTOMATION_CRON_SECRET?: string;
}

interface LocalInboundEvent {
  id: string;
  personaId: string;
  activityId: string;
  shotId?: string;
  eventType: string;
  platform?: string;
  payloadJson: string;
  createdAt: string;
  acknowledged: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function loadLocalEnv(): LocalEnv {
  const vars: Record<string, string> = {};
  const devVarsPath = path.join(process.cwd(), '.dev.vars');
  if (fs.existsSync(devVarsPath)) {
    const raw = fs.readFileSync(devVarsPath, 'utf8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (val) vars[key] = val;
    }
  }
  const pick = (k: keyof LocalEnv): string | undefined => {
    const v = vars[k] ?? process.env[k];
    return typeof v === 'string' && v.trim() ? v.trim() : undefined;
  };
  return {
    GEMINI_API_KEY: pick('GEMINI_API_KEY'),
    GROQ_API_KEY: pick('GROQ_API_KEY'),
    OPENAI_API_KEY: pick('OPENAI_API_KEY'),
    OPENAI_BASE_URL: pick('OPENAI_BASE_URL'),
    FAL_API_KEY: pick('FAL_API_KEY'),
    REPLICATE_API_TOKEN: pick('REPLICATE_API_TOKEN'),
    WEBHOOK_SIGNING_SECRET: pick('WEBHOOK_SIGNING_SECRET'),
    AUTOMATION_CRON_SECRET: pick('AUTOMATION_CRON_SECRET'),
  };
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readBodyText(req: IncomingMessage, maxBytes: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error(`Payload too large (limit ${Math.round(maxBytes / 1024)} KB).`));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function readUpstreamErrorSnippet(res: Response): Promise<string> {
  const raw = await res.text().catch(() => '');
  if (!raw) return '';
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isRecord(parsed)) {
      if (isRecord(parsed.error) && typeof parsed.error.message === 'string') {
        return parsed.error.message.replace(/\s+/g, ' ').trim().slice(0, 220);
      }
      if (typeof parsed.detail === 'string') {
        return parsed.detail.replace(/\s+/g, ' ').trim().slice(0, 220);
      }
      if (typeof parsed.message === 'string') {
        return parsed.message.replace(/\s+/g, ' ').trim().slice(0, 220);
      }
    }
  } catch {
    // Non-JSON upstream error
  }
  return raw.replace(/\s+/g, ' ').trim().slice(0, 220);
}

function hmacSha256Hex(secret: string, message: string): string {
  return crypto.createHmac('sha256', secret).update(message).digest('hex');
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function validateLocalDevUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, error: 'URL is malformed.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Only http:// or https:// URLs are allowed.' };
  }
  return { ok: true, url: parsed };
}

function mapOpenAiSize(aspectRatio: string): string {
  if (aspectRatio === '16:9' || aspectRatio === '2.39:1') return '1536x1024';
  if (aspectRatio === '1:1') return '1024x1024';
  return '1024x1536';
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function parseRetryAfterMs(retryAfterHeader: string | null, errorBody: string): number | null {
  if (retryAfterHeader) {
    const trimmed = retryAfterHeader.trim();
    const numericSeconds = Number(trimmed);
    if (Number.isFinite(numericSeconds) && numericSeconds >= 0) {
      return Math.ceil(numericSeconds * 1_000);
    }
    const dateMs = Date.parse(trimmed);
    if (Number.isFinite(dateMs)) {
      return Math.max(0, dateMs - Date.now());
    }
  }
  if (errorBody) {
    const minSecMatch = errorBody.match(/try again in\s+(\d+)\s*m\s*(\d+(?:\.\d+)?)\s*s/i);
    if (minSecMatch) {
      const minutes = Number(minSecMatch[1]);
      const seconds = Number(minSecMatch[2]);
      if (Number.isFinite(minutes) && Number.isFinite(seconds)) {
        return Math.ceil((minutes * 60 + seconds) * 1_000);
      }
    }
    const durationMatch = errorBody.match(
      /(?:try again in|retry after)\s+(\d+(?:\.\d+)?)\s*(ms|s|m)\b/i,
    );
    if (durationMatch) {
      const value = Number(durationMatch[1]);
      const unit = durationMatch[2].toLowerCase();
      if (Number.isFinite(value) && value >= 0) {
        if (unit === 'ms') return Math.ceil(value);
        if (unit === 's') return Math.ceil(value * 1_000);
        if (unit === 'm') return Math.ceil(value * 60_000);
      }
    }
  }
  return null;
}

async function fetchWith429Retry(
  doFetch: () => Promise<Response>,
  maxRetries = 2,
  maxDelayMs = 5_000,
): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const response = await doFetch();
    if (response.status !== 429 || attempt >= maxRetries) {
      return response;
    }
    const retryAfterHeader = response.headers.get('retry-after');
    const bodyText = await response.text().catch(() => '');
    const parsedMs = parseRetryAfterMs(retryAfterHeader, bodyText);
    if (parsedMs !== null && parsedMs > maxDelayMs) {
      return new Response(bodyText, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    }
    const delayMs =
      parsedMs !== null
        ? Math.min(parsedMs + 100, maxDelayMs)
        : Math.min(1_000 * (attempt + 1), maxDelayMs);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  return doFetch();
}

async function handleLocalCopilot(body: Record<string, unknown>, env: LocalEnv, res: ServerResponse) {
  const provider = typeof body.provider === 'string' ? body.provider : '';
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  const model = typeof body.model === 'string' ? body.model.trim() : '';
  const clientApiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
  const clientBaseUrl = typeof body.baseUrl === 'string' ? body.baseUrl.trim() : '';

  if (!prompt) return sendJson(res, 400, { ok: false, error: 'Prompt is required.' });

  if (provider === 'gemini') {
    const apiKey = clientApiKey || env.GEMINI_API_KEY || '';
    if (!apiKey) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Missing Gemini API key. Enter your key in Settings -> AI & Keys or .dev.vars.',
      });
    }
    const targetModel =
      !model || model === 'gemini-2.5-flash' ? 'gemini-3.5-flash-lite' : model;
    const upstreamUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`;
    const upstream = await fetchWith429Retry(() =>
      fetchWithTimeout(
        upstreamUrl,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, responseMimeType: 'application/json' },
          }),
        },
        30_000,
      ),
    );
    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return sendJson(res, 502, {
        ok: false,
        error: `Gemini API error (${upstream.status})${detail ? `: ${detail}` : ''}`,
      });
    }
    const data: unknown = await upstream.json().catch(() => null);
    const first =
      isRecord(data) && Array.isArray(data.candidates) && isRecord(data.candidates[0])
        ? data.candidates[0]
        : null;
    const part =
      first && isRecord(first.content) && Array.isArray(first.content.parts) && isRecord(first.content.parts[0])
        ? first.content.parts[0]
        : null;
    if (!part || typeof part.text !== 'string') {
      return sendJson(res, 502, { ok: false, error: 'Gemini API returned empty text response.' });
    }
    return sendJson(res, 200, { ok: true, text: part.text });
  }

  if (provider === 'groq' || provider === 'openai-compatible') {
    const isGroq = provider === 'groq';
    let baseUrl = isGroq
      ? 'https://api.groq.com/openai/v1'
      : (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
    let apiKey = clientApiKey || (isGroq ? env.GROQ_API_KEY : env.OPENAI_API_KEY) || '';
    if (!isGroq && clientBaseUrl) {
      const valid = validateLocalDevUrl(clientBaseUrl);
      if (!valid.ok) return sendJson(res, 400, { ok: false, error: `Invalid baseUrl: ${valid.error}` });
      baseUrl = valid.url.toString().replace(/\/+$/, '');
      if (clientApiKey) apiKey = clientApiKey;
    }
    if (!apiKey) {
      return sendJson(res, 400, {
        ok: false,
        error: isGroq
          ? 'Missing Groq API key. Enter your key in Settings -> AI & Keys or .dev.vars.'
          : 'Missing OpenAI-compatible API key. Enter your key in Settings -> AI & Keys or .dev.vars.',
      });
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
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: targetModel,
            temperature: 0.7,
            messages: [
              { role: 'system', content: 'You are Persona OS AI Copilot. Always reply with strictly valid JSON.' },
              { role: 'user', content: prompt },
            ],
          }),
        },
        30_000,
      ),
    );
    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return sendJson(res, 502, {
        ok: false,
        error: `LLM API error (${upstream.status})${detail ? `: ${detail}` : ''}`,
      });
    }
    const data: unknown = await upstream.json().catch(() => null);
    const first =
      isRecord(data) && Array.isArray(data.choices) && isRecord(data.choices[0]) ? data.choices[0] : null;
    const msg = first && isRecord(first.message) ? first.message : null;
    if (!msg || typeof msg.content !== 'string') {
      return sendJson(res, 502, { ok: false, error: 'LLM API returned empty message content.' });
    }
    return sendJson(res, 200, { ok: true, text: msg.content });
  }

  return sendJson(res, 400, { ok: false, error: `Unsupported provider "${provider}".` });
}

async function handleLocalVision(body: Record<string, unknown>, env: LocalEnv, res: ServerResponse) {
  const provider = typeof body.provider === 'string' ? body.provider : 'gemini';
  const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl.trim() : '';
  const personaContext = typeof body.personaContext === 'string' ? body.personaContext.trim() : '';
  const clientApiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
  const clientModel = typeof body.model === 'string' ? body.model.trim() : '';
  const clientBaseUrl = typeof body.baseUrl === 'string' ? body.baseUrl.trim() : '';

  if (!imageDataUrl.startsWith('data:image/') || !imageDataUrl.includes(',')) {
    return sendJson(res, 400, { ok: false, error: 'imageDataUrl must be a valid base64 data URL.' });
  }
  const commaIdx = imageDataUrl.indexOf(',');
  const mimeType = imageDataUrl.slice(5, commaIdx).split(';')[0] || 'image/webp';
  const base64Data = imageDataUrl.slice(commaIdx + 1);
  const instruction = [
    'You are Persona OS AI Vision Tagger.',
    'Analyze this reference image for a consistent AI Persona production vault.',
    personaContext ? `Persona context: ${personaContext}` : '',
    'Reply with STRICTLY valid JSON (no markdown) matching:',
    '{"name":"Short descriptive title","suggestedType":"character-sheet|wardrobe|location|prop|supporting-cast","suggestedSheetTag":"front|three-quarter|profile|full-body|happy|surprised|focused|other","promptDescription":"Concise, rich English visual prompt description","notes":"Optional production continuity tip"}',
  ]
    .filter(Boolean)
    .join('\n');

  if (provider === 'groq' || provider === 'openai-compatible') {
    const isGroq = provider === 'groq';
    let baseUrl = isGroq
      ? 'https://api.groq.com/openai/v1'
      : (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const apiKey = clientApiKey || (isGroq ? env.GROQ_API_KEY : env.OPENAI_API_KEY) || '';
    if (!isGroq && clientBaseUrl) {
      const valid = validateLocalDevUrl(clientBaseUrl);
      if (!valid.ok) return sendJson(res, 400, { ok: false, error: `Invalid baseUrl: ${valid.error}` });
      baseUrl = valid.url.toString().replace(/\/+$/, '');
    }
    if (!apiKey) {
      return sendJson(res, 400, {
        ok: false,
        error: isGroq
          ? 'Missing Groq API key for Vision.'
          : 'Missing OpenAI-compatible API key for Vision.',
      });
    }
    const targetModel = isGroq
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
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: targetModel,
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
      30_000,
    );
    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return sendJson(res, 502, {
        ok: false,
        error: `OpenAI Vision error (${upstream.status})${detail ? `: ${detail}` : ''}`,
      });
    }
    const data: unknown = await upstream.json().catch(() => null);
    const content =
      isRecord(data) &&
      Array.isArray(data.choices) &&
      isRecord(data.choices[0]) &&
      isRecord(data.choices[0].message) &&
      typeof data.choices[0].message.content === 'string'
        ? data.choices[0].message.content
        : null;
    if (!content) return sendJson(res, 502, { ok: false, error: 'Vision API returned empty text.' });
    return sendJson(res, 200, { ok: true, text: extractJsonText(content) });
  }

  const apiKey = clientApiKey || env.GEMINI_API_KEY || '';
  if (!apiKey) return sendJson(res, 400, { ok: false, error: 'Missing Gemini API key for Vision.' });
  const targetModel =
    !clientModel || clientModel === 'gemini-2.5-flash' ? 'gemini-3.5-flash-lite' : clientModel;
  const upstream = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: instruction }, { inlineData: { mimeType, data: base64Data } }],
          },
        ],
        generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
      }),
    },
    30_000,
  );
  if (!upstream.ok) {
    const detail = await readUpstreamErrorSnippet(upstream);
    return sendJson(res, 502, {
      ok: false,
      error: `Gemini Vision error (${upstream.status})${detail ? `: ${detail}` : ''}`,
    });
  }
  const data: unknown = await upstream.json().catch(() => null);
  const text =
    isRecord(data) &&
    Array.isArray(data.candidates) &&
    isRecord(data.candidates[0]) &&
    isRecord(data.candidates[0].content) &&
    Array.isArray(data.candidates[0].content.parts) &&
    isRecord(data.candidates[0].content.parts[0]) &&
    typeof data.candidates[0].content.parts[0].text === 'string'
      ? data.candidates[0].content.parts[0].text
      : null;
  if (!text) return sendJson(res, 502, { ok: false, error: 'Gemini Vision returned empty response.' });
  return sendJson(res, 200, { ok: true, text: extractJsonText(text) });
}

async function handleLocalRender(body: Record<string, unknown>, env: LocalEnv, res: ServerResponse) {
  const provider = typeof body.provider === 'string' ? body.provider : '';
  const mode = body.mode === 'video' ? 'video' : 'image';
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  const negativePrompt = typeof body.negativePrompt === 'string' ? body.negativePrompt.trim() : '';
  const aspectRatio = typeof body.aspectRatio === 'string' ? body.aspectRatio : '9:16';
  const clientApiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
  const webhookUrl = typeof body.webhookUrl === 'string' ? body.webhookUrl.trim() : '';

  if (!prompt) return sendJson(res, 400, { ok: false, error: 'Prompt is required.' });

  if (provider === 'gemini-media') {
    const apiKey = clientApiKey || env.GEMINI_API_KEY || '';
    if (!apiKey) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Missing GEMINI_API_KEY. Set your Gemini key in Settings -> AI & Keys or .dev.vars.',
      });
    }
    if (mode !== 'image') {
      return sendJson(res, 400, {
        ok: false,
        error: 'Gemini video (Veo) requires async webhook; switch Video Provider to fal-ai, replicate, or custom-webhook.',
      });
    }
    const upstream = await fetchWithTimeout(
      'https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio: aspectRatio === '2.39:1' ? '16:9' : aspectRatio },
        }),
      },
      45_000,
    );
    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return sendJson(res, 502, {
        ok: false,
        error: `Gemini Imagen error (${upstream.status})${detail ? `: ${detail}` : ''}`,
      });
    }
    const data: unknown = await upstream.json().catch(() => null);
    const first =
      isRecord(data) && Array.isArray(data.predictions) && isRecord(data.predictions[0])
        ? data.predictions[0]
        : null;
    if (!first || typeof first.bytesBase64Encoded !== 'string') {
      return sendJson(res, 502, { ok: false, error: 'Gemini Imagen returned no image bytes.' });
    }
    const mimeType = typeof first.mimeType === 'string' ? first.mimeType : 'image/png';
    return sendJson(res, 200, {
      ok: true,
      mode: 'image',
      imageDataUrl: `data:${mimeType};base64,${first.bytesBase64Encoded}`,
    });
  }

  if (provider === 'openai-media') {
    const apiKey = clientApiKey || env.OPENAI_API_KEY || '';
    if (!apiKey) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Missing OPENAI_API_KEY. Set your OpenAI key in Settings -> AI & Keys or .dev.vars.',
      });
    }
    if (mode !== 'image') {
      return sendJson(res, 400, {
        ok: false,
        error: 'OpenAI provider currently supports image generation only. Use fal-ai, replicate, or custom-webhook for video.',
      });
    }
    const baseUrl = (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const upstream = await fetchWithTimeout(
      `${baseUrl}/images/generations`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'gpt-image-1',
          prompt,
          size: mapOpenAiSize(aspectRatio),
          response_format: 'b64_json',
        }),
      },
      60_000,
    );
    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return sendJson(res, 502, {
        ok: false,
        error: `OpenAI Image error (${upstream.status})${detail ? `: ${detail}` : ''}`,
      });
    }
    const data: unknown = await upstream.json().catch(() => null);
    const first =
      isRecord(data) && Array.isArray(data.data) && isRecord(data.data[0]) ? data.data[0] : null;
    if (!first) return sendJson(res, 502, { ok: false, error: 'OpenAI Image returned empty data.' });
    if (typeof first.b64_json === 'string') {
      return sendJson(res, 200, { ok: true, mode: 'image', imageDataUrl: `data:image/png;base64,${first.b64_json}` });
    }
    if (typeof first.url === 'string') {
      return sendJson(res, 200, { ok: true, mode: 'image', mediaUrl: first.url });
    }
    return sendJson(res, 502, { ok: false, error: 'OpenAI Image response missing image output.' });
  }

  if (provider === 'fal-ai') {
    const apiKey = clientApiKey || env.FAL_API_KEY || '';
    if (!apiKey) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Missing FAL_API_KEY. Set it in Automation -> Webhooks -> Provider Keys or .dev.vars.',
      });
    }
    const endpoint =
      mode === 'video'
        ? 'https://fal.run/fal-ai/kling-video/v1.6/standard/text-to-video'
        : 'https://fal.run/fal-ai/flux/schnell';
    const upstream = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Key ${apiKey}` },
        body: JSON.stringify({
          prompt,
          aspect_ratio: aspectRatio === '2.39:1' ? '16:9' : aspectRatio,
          ...(negativePrompt ? { negative_prompt: negativePrompt } : {}),
        }),
      },
      120_000,
    );
    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return sendJson(res, 502, {
        ok: false,
        error: `fal.ai error (${upstream.status})${detail ? `: ${detail}` : ''}`,
      });
    }
    const data: unknown = await upstream.json().catch(() => null);
    if (isRecord(data) && mode === 'video' && isRecord(data.video) && typeof data.video.url === 'string') {
      return sendJson(res, 200, { ok: true, mode: 'video', mediaUrl: data.video.url });
    }
    if (
      isRecord(data) &&
      Array.isArray(data.images) &&
      isRecord(data.images[0]) &&
      typeof data.images[0].url === 'string'
    ) {
      return sendJson(res, 200, { ok: true, mode: 'image', mediaUrl: data.images[0].url });
    }
    return sendJson(res, 502, { ok: false, error: 'fal.ai response did not include media URL.' });
  }

  if (provider === 'replicate') {
    const token = clientApiKey || env.REPLICATE_API_TOKEN || '';
    if (!token) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Missing REPLICATE_API_TOKEN. Set it in Automation -> Webhooks -> Provider Keys or .dev.vars.',
      });
    }
    const modelPath =
      mode === 'video'
        ? 'https://api.replicate.com/v1/models/wavespeedai/wan-2.1-t2v-480p/predictions'
        : 'https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions';
    const upstream = await fetchWithTimeout(
      modelPath,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, Prefer: 'wait' },
        body: JSON.stringify({
          input: { prompt, aspect_ratio: aspectRatio === '2.39:1' ? '16:9' : aspectRatio },
        }),
      },
      120_000,
    );
    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return sendJson(res, 502, {
        ok: false,
        error: `Replicate error (${upstream.status})${detail ? `: ${detail}` : ''}`,
      });
    }
    const data: unknown = await upstream.json().catch(() => null);
    if (!isRecord(data)) return sendJson(res, 502, { ok: false, error: 'Unexpected Replicate payload.' });
    if (typeof data.output === 'string') return sendJson(res, 200, { ok: true, mode, mediaUrl: data.output });
    if (Array.isArray(data.output) && typeof data.output[0] === 'string') {
      return sendJson(res, 200, { ok: true, mode, mediaUrl: data.output[0] });
    }
    return sendJson(res, 200, {
      ok: true,
      mode,
      queuedRemoteId: typeof data.id === 'string' ? data.id : undefined,
    });
  }

  if (provider === 'custom-webhook') {
    const valid = validateLocalDevUrl(webhookUrl);
    if (!valid.ok) return sendJson(res, 400, { ok: false, error: `Invalid webhookUrl: ${valid.error}` });
    const contractPayload = isRecord(body.contractPayload)
      ? body.contractPayload
      : {
          contractVersion: '1.0',
          jobId: typeof body.jobId === 'string' && body.jobId ? body.jobId : `job_${crypto.randomUUID()}`,
          mode,
          script: { compiledPrompt: prompt, negativePrompt, aspectRatio },
        };
    const jobId =
      typeof contractPayload.jobId === 'string' && contractPayload.jobId
        ? contractPayload.jobId
        : `job_${crypto.randomUUID()}`;
    const payloadString = JSON.stringify(contractPayload);
    const timestamp = new Date().toISOString();
    const signingSecret =
      (typeof body.signingSecret === 'string' ? body.signingSecret.trim() : '') ||
      env.WEBHOOK_SIGNING_SECRET ||
      '';
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-PersonaOS-Contract': 'v1',
      'X-PersonaOS-Event': mode === 'video' ? 'render.video.requested' : 'render.image.requested',
      'X-PersonaOS-Job-Id': jobId,
      'X-PersonaOS-Timestamp': timestamp,
    };
    if (clientApiKey) headers.Authorization = `Bearer ${clientApiKey}`;
    if (signingSecret) {
      headers['X-PersonaOS-Signature'] = `sha256=${hmacSha256Hex(signingSecret, `${timestamp}.${payloadString}`)}`;
    }
    const upstream = await fetchWithTimeout(
      valid.url.toString(),
      { method: 'POST', headers, body: payloadString },
      60_000,
    );
    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return sendJson(res, 502, {
        ok: false,
        error: `Custom render webhook failed (${upstream.status})${detail ? `: ${detail}` : ''}`,
      });
    }
    const rawText = await upstream.text().catch(() => '');
    let parsed: unknown = null;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch {
      parsed = null;
    }
    if (isRecord(parsed)) {
      const mediaObj = isRecord(parsed.media) ? parsed.media : null;
      const mediaUrl =
        typeof parsed.mediaUrl === 'string'
          ? parsed.mediaUrl
          : mediaObj && typeof mediaObj.url === 'string'
            ? mediaObj.url
            : undefined;
      const thumbnailUrl =
        mediaObj && typeof mediaObj.thumbnailUrl === 'string'
          ? mediaObj.thumbnailUrl
          : typeof parsed.thumbnailUrl === 'string'
            ? parsed.thumbnailUrl
            : undefined;
      const mimeType =
        mediaObj && typeof mediaObj.mimeType === 'string'
          ? mediaObj.mimeType
          : typeof parsed.mimeType === 'string'
            ? parsed.mimeType
            : undefined;
      const imageDataUrl = typeof parsed.imageDataUrl === 'string' ? parsed.imageDataUrl : undefined;
      return sendJson(res, 200, {
        ok: true,
        mode,
        jobId,
        remoteJobId: typeof parsed.remoteJobId === 'string' ? parsed.remoteJobId : undefined,
        status: typeof parsed.status === 'string' ? parsed.status : undefined,
        mediaUrl,
        thumbnailUrl,
        mimeType,
        imageDataUrl,
        accepted: !mediaUrl && !imageDataUrl,
      });
    }
    return sendJson(res, 200, { ok: true, mode, jobId, accepted: true });
  }

  return sendJson(res, 400, { ok: false, error: `Unsupported render provider "${provider}".` });
}

export function personaLocalApiPlugin(): Plugin {
  const inboundEvents: LocalInboundEvent[] = [];

  return {
    name: 'persona-os-local-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url ?? '';
        if (!rawUrl.startsWith('/api/') || rawUrl.startsWith('/api/auth/')) {
          return next();
        }

        const url = new URL(rawUrl, 'http://localhost');
        const method = (req.method ?? 'GET').toUpperCase();
        const env = loadLocalEnv();

        try {
          if (url.pathname === '/api/health' && method === 'GET') {
            return sendJson(res, 200, {
              ok: true,
              service: 'persona-os',
              version: 'v4-autonomous',
              runtime: 'vite-local-dev',
              localDevApi: true,
              qwen4: await localQwenStatus(),
              qwen35: await localQwenStatus(undefined, smallQwen),
              d1Bound: false,
              r2StorageBound: false,
              googleOAuthConfigured: false,
              supabaseStorageConfigured: false,
              copilotSecrets: {
                gemini: Boolean(env.GEMINI_API_KEY),
                groq: Boolean(env.GROQ_API_KEY),
                openai: Boolean(env.OPENAI_API_KEY),
              },
              automationSecrets: {
                fal: Boolean(env.FAL_API_KEY),
                replicate: Boolean(env.REPLICATE_API_TOKEN),
                webhookSigning: Boolean(env.WEBHOOK_SIGNING_SECRET),
                cronTick: Boolean(env.AUTOMATION_CRON_SECRET),
              },
            });
          }

          if (url.pathname.startsWith('/api/sync/')) {
            return sendJson(res, 501, {
              ok: false,
              error:
                'Cloud Sync requires Cloudflare D1 (run `npm run cf:dev` or deploy to Cloudflare Pages). In Local Dev mode, data is saved directly in browser IndexedDB.',
            });
          }

          if (url.pathname === '/api/webhooks/events' && method === 'GET') {
            const personaId = url.searchParams.get('personaId')?.trim() || '';
            const matching = inboundEvents.filter(
              (e) => !e.acknowledged && (!personaId || e.personaId === personaId),
            );
            return sendJson(res, 200, { ok: true, events: matching });
          }

          if (method !== 'POST') {
            return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
          }

          const maxBytes = url.pathname === '/api/vision' ? 6 * 1024 * 1024 : 2 * 1024 * 1024;
          const rawBody = await readBodyText(req, maxBytes);
          let parsed: unknown;
          try {
            parsed = rawBody ? JSON.parse(rawBody) : {};
          } catch {
            return sendJson(res, 400, { ok: false, error: 'Invalid JSON body.' });
          }
          if (!isRecord(parsed)) {
            return sendJson(res, 400, { ok: false, error: 'Expected JSON object.' });
          }

          if (url.pathname === '/api/local-qwen4' || url.pathname === '/api/local-qwen35') {
            if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '') ||
                req.headers['x-shot-craft'] !== 'local' ||
                (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host)) {
              return sendJson(res, 403, { error: 'offline' });
            }
            if (typeof parsed.prompt !== 'string' || !parsed.prompt.trim()) {
              return sendJson(res, 400, { error: 'invalid' });
            }
            const result = await generateLocalQwen(parsed.prompt, undefined, url.pathname === '/api/local-qwen35' ? smallQwen : undefined);
            return sendJson(res, result.text ? 200 : 503, result);
          }
          if (url.pathname === '/api/copilot') return await handleLocalCopilot(parsed, env, res);
          if (url.pathname === '/api/vision') return await handleLocalVision(parsed, env, res);
          if (url.pathname === '/api/render') return await handleLocalRender(parsed, env, res);

          if (url.pathname === '/api/webhooks/dispatch') {
            const targetUrl = typeof parsed.targetUrl === 'string' ? parsed.targetUrl.trim() : '';
            const valid = validateLocalDevUrl(targetUrl);
            if (!valid.ok) return sendJson(res, 400, { ok: false, error: valid.error });
            const payloadString = JSON.stringify(parsed.payload ?? {});
            const signingSecret =
              (typeof parsed.signingSecret === 'string' ? parsed.signingSecret.trim() : '') ||
              env.WEBHOOK_SIGNING_SECRET ||
              '';
            const timestamp = new Date().toISOString();
            const headers: Record<string, string> = {
              'Content-Type': 'application/json',
              'X-PersonaOS-Event': 'publish.dispatch',
              'X-PersonaOS-Timestamp': timestamp,
            };
            if (signingSecret) {
              headers['X-PersonaOS-Signature'] =
                `sha256=${hmacSha256Hex(signingSecret, `${timestamp}.${payloadString}`)}`;
            }
            const upstream = await fetchWithTimeout(
              valid.url.toString(),
              { method: 'POST', headers, body: payloadString },
              15_000,
            );
            return sendJson(res, upstream.ok ? 200 : 502, {
              ok: upstream.ok,
              status: upstream.status,
              message: upstream.ok
                ? `Delivered via Local API (${upstream.status})`
                : `Webhook upstream HTTP ${upstream.status}`,
            });
          }

          if (url.pathname === '/api/webhooks/callback') {
            const personaId = typeof parsed.personaId === 'string' ? parsed.personaId.trim() : '';
            const activityId = typeof parsed.activityId === 'string' ? parsed.activityId.trim() : '';
            if (!personaId || !activityId) {
              return sendJson(res, 400, { ok: false, error: 'personaId and activityId are required.' });
            }
            const evt: LocalInboundEvent = {
              id: `evt_${crypto.randomUUID()}`,
              personaId,
              activityId,
              shotId: typeof parsed.shotId === 'string' ? parsed.shotId.trim() : undefined,
              eventType: typeof parsed.eventType === 'string' ? parsed.eventType.trim() : 'metrics_update',
              platform: typeof parsed.platform === 'string' ? parsed.platform.trim() : undefined,
              payloadJson: rawBody,
              createdAt: new Date().toISOString(),
              acknowledged: false,
            };
            inboundEvents.push(evt);
            return sendJson(res, 200, { ok: true, id: evt.id, storedIn: 'local-dev-memory' });
          }

          if (url.pathname === '/api/webhooks/events/ack') {
            const ids = Array.isArray(parsed.eventIds)
              ? new Set(parsed.eventIds.filter((x): x is string => typeof x === 'string'))
              : new Set<string>();
            for (const evt of inboundEvents) {
              if (ids.has(evt.id)) evt.acknowledged = true;
            }
            return sendJson(res, 200, { ok: true, acknowledged: ids.size });
          }

          if (url.pathname === '/api/webhooks/schedule') {
            return sendJson(res, 501, {
              ok: false,
              error: 'Cloud scheduled dispatch queue requires Cloudflare D1.',
            });
          }

          return sendJson(res, 404, { ok: false, error: `Unknown local API route: ${url.pathname}` });
        } catch (err) {
          return sendJson(res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : 'Local API proxy error.',
          });
        }
      });
    },
  };
}
