import { requireSession } from './auth';
import {
  fetchWithTimeout,
  readBoundedText,
  readUpstreamErrorSnippet,
  validateOutboundUrl,
} from './security';
import { isRecord, jsonResponse, type Env } from './types';

function mapOpenAiSize(aspectRatio: string): string {
  if (aspectRatio === '16:9' || aspectRatio === '2.39:1') return '1536x1024';
  if (aspectRatio === '1:1') return '1024x1024';
  return '1024x1536';
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function handleRender(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }

  const auth = await requireSession(request, env);
  if ('errorResponse' in auth) return auth.errorResponse;

  // Allow up to 2 MB so a single compressed Composite Reference Board JPEG can be forwarded
  const rawBody = await readBoundedText(request, 2 * 1024 * 1024);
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
  const mode = body.mode === 'video' ? 'video' : 'image';
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  const negativePrompt = typeof body.negativePrompt === 'string' ? body.negativePrompt.trim() : '';
  const aspectRatio = typeof body.aspectRatio === 'string' ? body.aspectRatio : '9:16';
  const clientApiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
  const webhookUrl = typeof body.webhookUrl === 'string' ? body.webhookUrl.trim() : '';

  if (!prompt) {
    return jsonResponse({ ok: false, error: 'Prompt is required.' }, 400);
  }

  // 1. Gemini Imagen 3 (image)
  if (provider === 'gemini-media') {
    const apiKey = clientApiKey || env.GEMINI_API_KEY?.trim() || '';
    if (!apiKey) {
      return jsonResponse(
        { ok: false, error: 'Missing GEMINI_API_KEY for Gemini Media rendering.' },
        400,
      );
    }

    if (mode === 'image') {
      const upstreamUrl =
        'https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict';
      const upstream = await fetchWithTimeout(
        upstreamUrl,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            instances: [{ prompt }],
            parameters: {
              sampleCount: 1,
              aspectRatio: aspectRatio === '2.39:1' ? '16:9' : aspectRatio,
            },
          }),
        },
        25_000,
      );

      if (!upstream.ok) {
        const detail = await readUpstreamErrorSnippet(upstream);
        return jsonResponse(
          {
            ok: false,
            error: `Gemini Imagen upstream error (${upstream.status})${detail ? `: ${detail}` : ''}`,
          },
          502,
        );
      }

      const data: unknown = await upstream.json().catch(() => null);
      if (!isRecord(data) || !Array.isArray(data.predictions) || data.predictions.length === 0) {
        return jsonResponse({ ok: false, error: 'Gemini Imagen returned no predictions.' }, 502);
      }
      const first = data.predictions[0];
      if (!isRecord(first) || typeof first.bytesBase64Encoded !== 'string') {
        return jsonResponse({ ok: false, error: 'Unexpected Gemini Imagen payload.' }, 502);
      }
      const mimeType = typeof first.mimeType === 'string' ? first.mimeType : 'image/png';
      return jsonResponse({
        ok: true,
        mode: 'image',
        imageDataUrl: `data:${mimeType};base64,${first.bytesBase64Encoded}`,
      });
    }

    return jsonResponse(
      {
        ok: false,
        error:
          'Gemini Veo async video requires long-running operation webhook or fal.ai / custom-webhook provider.',
      },
      400,
    );
  }

  // 2. OpenAI Image (`gpt-image-1`)
  if (provider === 'openai-media') {
    const apiKey = clientApiKey || env.OPENAI_API_KEY?.trim() || '';
    if (!apiKey) {
      return jsonResponse({ ok: false, error: 'Missing OPENAI_API_KEY for image render.' }, 400);
    }
    const baseUrl = (env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const upstream = await fetchWithTimeout(
      `${baseUrl}/images/generations`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-image-1',
          prompt,
          size: mapOpenAiSize(aspectRatio),
          response_format: 'b64_json',
        }),
      },
      25_000,
    );

    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return jsonResponse(
        {
          ok: false,
          error: `OpenAI Image upstream error (${upstream.status})${detail ? `: ${detail}` : ''}`,
        },
        502,
      );
    }

    const data: unknown = await upstream.json().catch(() => null);
    if (!isRecord(data) || !Array.isArray(data.data) || data.data.length === 0) {
      return jsonResponse({ ok: false, error: 'OpenAI Image returned empty data.' }, 502);
    }
    const first = data.data[0];
    if (!isRecord(first)) {
      return jsonResponse({ ok: false, error: 'Unexpected OpenAI Image response.' }, 502);
    }
    if (typeof first.b64_json === 'string') {
      return jsonResponse({
        ok: true,
        mode: 'image',
        imageDataUrl: `data:image/png;base64,${first.b64_json}`,
      });
    }
    if (typeof first.url === 'string') {
      return jsonResponse({ ok: true, mode: 'image', mediaUrl: first.url });
    }
    return jsonResponse({ ok: false, error: 'OpenAI Image missing image output.' }, 502);
  }

  // 3. fal.ai (Flux for image, Kling/Wan for video)
  if (provider === 'fal-ai') {
    const apiKey = clientApiKey || env.FAL_API_KEY?.trim() || '';
    if (!apiKey) {
      return jsonResponse({ ok: false, error: 'Missing FAL_API_KEY.' }, 400);
    }
    const endpoint =
      mode === 'video'
        ? 'https://fal.run/fal-ai/kling-video/v1.6/standard/text-to-video'
        : 'https://fal.run/fal-ai/flux/schnell';

    const upstream = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Key ${apiKey}`,
        },
        body: JSON.stringify({
          prompt,
          aspect_ratio: aspectRatio === '2.39:1' ? '16:9' : aspectRatio,
          ...(negativePrompt ? { negative_prompt: negativePrompt } : {}),
        }),
      },
      25_000,
    );

    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return jsonResponse(
        {
          ok: false,
          error: `fal.ai upstream error (${upstream.status})${detail ? `: ${detail}` : ''}`,
        },
        502,
      );
    }

    const data: unknown = await upstream.json().catch(() => null);
    if (!isRecord(data)) {
      return jsonResponse({ ok: false, error: 'Unexpected fal.ai payload.' }, 502);
    }
    if (mode === 'video' && isRecord(data.video) && typeof data.video.url === 'string') {
      return jsonResponse({ ok: true, mode: 'video', mediaUrl: data.video.url });
    }
    if (Array.isArray(data.images) && data.images.length > 0) {
      const firstImg = data.images[0];
      if (isRecord(firstImg) && typeof firstImg.url === 'string') {
        return jsonResponse({ ok: true, mode: 'image', mediaUrl: firstImg.url });
      }
    }
    return jsonResponse({ ok: false, error: 'fal.ai response did not include media URL.' }, 502);
  }

  // 4. Replicate (Flux / Video)
  if (provider === 'replicate') {
    const token = clientApiKey || env.REPLICATE_API_TOKEN?.trim() || '';
    if (!token) {
      return jsonResponse({ ok: false, error: 'Missing REPLICATE_API_TOKEN.' }, 400);
    }
    const modelPath =
      mode === 'video'
        ? 'https://api.replicate.com/v1/models/wavespeedai/wan-2.1-t2v-480p/predictions'
        : 'https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions';

    const upstream = await fetchWithTimeout(
      modelPath,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          Prefer: 'wait',
        },
        body: JSON.stringify({
          input: {
            prompt,
            aspect_ratio: aspectRatio === '2.39:1' ? '16:9' : aspectRatio,
          },
        }),
      },
      25_000,
    );

    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return jsonResponse(
        {
          ok: false,
          error: `Replicate upstream error (${upstream.status})${detail ? `: ${detail}` : ''}`,
        },
        502,
      );
    }

    const data: unknown = await upstream.json().catch(() => null);
    if (!isRecord(data)) {
      return jsonResponse({ ok: false, error: 'Unexpected Replicate payload.' }, 502);
    }
    const output = data.output;
    if (typeof output === 'string') {
      return jsonResponse({ ok: true, mode, mediaUrl: output });
    }
    if (Array.isArray(output) && typeof output[0] === 'string') {
      return jsonResponse({ ok: true, mode, mediaUrl: output[0] });
    }
    return jsonResponse({
      ok: true,
      mode,
      queuedRemoteId: typeof data.id === 'string' ? data.id : undefined,
    });
  }

  // 5. Custom Render Webhook (GPT Image / Meta AI Video + R2 / ComfyUI / n8n — JSON Contract v1.0)
  if (provider === 'custom-webhook') {
    const validUrl = validateOutboundUrl(webhookUrl);
    if (!validUrl.ok) {
      return jsonResponse({ ok: false, error: `Invalid webhookUrl: ${validUrl.error}` }, 400);
    }

    const contractPayload = isRecord(body.contractPayload)
      ? body.contractPayload
      : {
          contractVersion: '1.0',
          jobId: typeof body.jobId === 'string' && body.jobId ? body.jobId : `job_${crypto.randomUUID()}`,
          mode,
          provider: mode === 'video' ? 'meta-ai-video-webhook' : 'gpt-image-webhook',
          context: isRecord(body.meta) ? body.meta : undefined,
          script: {
            compiledPrompt: prompt,
            negativePrompt,
            aspectRatio,
          },
        };

    const jobId =
      typeof contractPayload.jobId === 'string' && contractPayload.jobId
        ? contractPayload.jobId
        : `job_${crypto.randomUUID()}`;
    const payloadString = JSON.stringify(contractPayload);
    const timestamp = new Date().toISOString();
    const signingSecret =
      (typeof body.signingSecret === 'string' ? body.signingSecret.trim() : '') ||
      env.WEBHOOK_SIGNING_SECRET?.trim() ||
      '';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-PersonaOS-Contract': 'v1',
      'X-PersonaOS-Event': mode === 'video' ? 'render.video.requested' : 'render.image.requested',
      'X-PersonaOS-Job-Id': jobId,
      'X-PersonaOS-Timestamp': timestamp,
    };
    if (clientApiKey) {
      headers.Authorization = `Bearer ${clientApiKey}`;
    }
    if (signingSecret) {
      headers['X-PersonaOS-Signature'] =
        `sha256=${await hmacSha256Hex(signingSecret, `${timestamp}.${payloadString}`)}`;
    }

    const upstream = await fetchWithTimeout(
      validUrl.url.toString(),
      {
        method: 'POST',
        headers,
        body: payloadString,
      },
      25_000,
    );

    if (!upstream.ok) {
      const detail = await readUpstreamErrorSnippet(upstream);
      return jsonResponse(
        {
          ok: false,
          error: `Custom render webhook failed (${upstream.status})${detail ? `: ${detail}` : ''}`,
        },
        502,
      );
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
      const imageDataUrl =
        typeof parsed.imageDataUrl === 'string' ? parsed.imageDataUrl : undefined;
      const remoteJobId = typeof parsed.remoteJobId === 'string' ? parsed.remoteJobId : undefined;
      const status = typeof parsed.status === 'string' ? parsed.status : undefined;
      return jsonResponse({
        ok: true,
        mode,
        jobId,
        remoteJobId,
        status,
        mediaUrl,
        thumbnailUrl,
        mimeType,
        imageDataUrl,
        accepted: !mediaUrl && !imageDataUrl,
      });
    }

    return jsonResponse({ ok: true, mode, jobId, accepted: true });
  }

  return jsonResponse({ ok: false, error: `Unsupported render provider "${provider}".` }, 400);
}
