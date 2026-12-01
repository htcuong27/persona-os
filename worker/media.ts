import { requireSession } from './auth';
import { fetchWithTimeout } from './security';
import { jsonResponse, type Env } from './types';

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

function sanitizeMediaKey(raw: string): string | null {
  const trimmed = raw.trim().replace(/^\/+/, '');
  if (!trimmed || trimmed.includes('..') || trimmed.length > 240) {
    return null;
  }
  return trimmed;
}

function encodeStoragePath(key: string): string {
  return key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function buildSafeMediaHeaders(contentType: string, etag?: string): Headers {
  const normalizedType = contentType.split(';')[0].trim().toLowerCase();
  const isSafeInlineMedia =
    (normalizedType.startsWith('image/') && normalizedType !== 'image/svg+xml') ||
    normalizedType.startsWith('video/') ||
    normalizedType.startsWith('audio/');
  const headers = new Headers();
  headers.set('Content-Type', contentType);
  headers.set('X-Content-Type-Options', 'nosniff');
  if (etag) {
    headers.set('ETag', etag);
  }
  if (!isSafeInlineMedia) {
    headers.set('Content-Disposition', 'attachment');
  }
  headers.set('Cache-Control', 'private, max-age=31536000, immutable');
  return headers;
}

async function handleR2Media(
  request: Request,
  bucket: R2Bucket,
  userId: string,
  scopedKey: string,
): Promise<Response> {
  if (request.method === 'GET') {
    const object = await bucket.get(scopedKey);
    if (!object) {
      return jsonResponse({ ok: false, error: 'Media object not found.' }, 404);
    }
    const contentType = object.httpMetadata?.contentType || 'application/octet-stream';
    const headers = buildSafeMediaHeaders(contentType, object.httpEtag);
    return new Response(object.body, { status: 200, headers });
  }

  if (request.method === 'PUT') {
    const contentLengthHeader = request.headers.get('Content-Length');
    if (contentLengthHeader) {
      const parsedLength = Number(contentLengthHeader);
      if (Number.isFinite(parsedLength) && parsedLength > MAX_UPLOAD_BYTES) {
        return jsonResponse({ ok: false, error: 'Media payload exceeds 15 MB limit.' }, 413);
      }
    }

    const body = await request.arrayBuffer();
    if (body.byteLength === 0) {
      return jsonResponse({ ok: false, error: 'Empty media body.' }, 400);
    }
    if (body.byteLength > MAX_UPLOAD_BYTES) {
      return jsonResponse({ ok: false, error: 'Media payload exceeds 15 MB limit.' }, 413);
    }

    const contentType = request.headers.get('Content-Type') || 'image/webp';
    await bucket.put(scopedKey, body, {
      httpMetadata: {
        contentType,
        cacheControl: 'private, max-age=31536000, immutable',
      },
      customMetadata: {
        userId,
      },
    });

    return jsonResponse({
      ok: true,
      provider: 'r2',
      key: scopedKey,
      contentType,
      sizeBytes: body.byteLength,
    });
  }

  if (request.method === 'DELETE') {
    await bucket.delete(scopedKey);
    return jsonResponse({ ok: true, provider: 'r2', key: scopedKey, deleted: true });
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}

export async function handleMediaStorage(
  request: Request,
  env: Env,
  rawKey: string,
): Promise<Response> {
  const auth = await requireSession(request, env);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { user } = auth;

  const key = sanitizeMediaKey(rawKey);
  if (!key) {
    return jsonResponse({ ok: false, error: 'Invalid media key.' }, 400);
  }

  const scopedKey = `users/${user.id}/${key}`;

  // Ưu tiên Cloudflare R2 (0đ egress, native binding trong Cloudflare Pages Functions)
  if (env.MEDIA_BUCKET) {
    return handleR2Media(request, env.MEDIA_BUCKET, user.id, scopedKey);
  }

  // Fallback tùy chọn sang Supabase Storage nếu chưa gắn R2 bucket
  const supabaseUrl = env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = env.SUPABASE_STORAGE_BUCKET?.trim() || 'persona-os-media';

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      {
        ok: false,
        error:
          'Cloud media storage is not configured yet. Bind MEDIA_BUCKET (Cloudflare R2) in wrangler.jsonc.',
      },
      501,
    );
  }

  const objectUrl = `${supabaseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeStoragePath(scopedKey)}`;
  const authHeaders: Record<string, string> = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
  };

  if (request.method === 'GET') {
    const upstream = await fetchWithTimeout(objectUrl, { method: 'GET', headers: authHeaders }, 15_000);
    if (!upstream.ok) {
      const status = upstream.status === 404 ? 404 : 502;
      return jsonResponse({ ok: false, error: `Media fetch failed (${upstream.status}).` }, status);
    }
    const contentType = upstream.headers.get('Content-Type') || 'application/octet-stream';
    const headers = buildSafeMediaHeaders(contentType);
    return new Response(upstream.body, { status: 200, headers });
  }

  if (request.method === 'PUT') {
    const contentType = request.headers.get('Content-Type') || 'application/octet-stream';
    const upstream = await fetchWithTimeout(
      objectUrl,
      {
        method: 'POST',
        headers: {
          ...authHeaders,
          'Content-Type': contentType,
          'x-upsert': 'true',
        },
        body: request.body,
      },
      25_000,
    );
    if (!upstream.ok) {
      return jsonResponse(
        { ok: false, error: `Supabase Storage upload failed (${upstream.status}).` },
        502,
      );
    }
    return jsonResponse({ ok: true, provider: 'supabase', bucket, key: scopedKey, contentType });
  }

  if (request.method === 'DELETE') {
    const upstream = await fetchWithTimeout(
      objectUrl,
      { method: 'DELETE', headers: authHeaders },
      15_000,
    );
    if (!upstream.ok && upstream.status !== 404) {
      return jsonResponse(
        { ok: false, error: `Supabase Storage delete failed (${upstream.status}).` },
        502,
      );
    }
    return jsonResponse({ ok: true, provider: 'supabase', bucket, key: scopedKey, deleted: true });
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}
