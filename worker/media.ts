import { requireSession } from './auth';
import { fetchWithTimeout } from './security';
import { jsonResponse, type Env } from './types';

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

export async function handleSupabaseMedia(
  request: Request,
  env: Env,
  rawKey: string,
): Promise<Response> {
  const auth = await requireSession(request, env);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { user } = auth;

  const supabaseUrl = env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = env.SUPABASE_STORAGE_BUCKET?.trim() || 'persona-os-media';

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      {
        ok: false,
        error:
          'Supabase Storage is not configured yet. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY secrets.',
      },
      501,
    );
  }

  const key = sanitizeMediaKey(rawKey);
  if (!key) {
    return jsonResponse({ ok: false, error: 'Invalid media key.' }, 400);
  }

  const scopedKey = `users/${user.id}/${key}`;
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
    const normalizedType = contentType.split(';')[0].trim().toLowerCase();
    const isSafeInlineMedia =
      (normalizedType.startsWith('image/') && normalizedType !== 'image/svg+xml') ||
      normalizedType.startsWith('video/') ||
      normalizedType.startsWith('audio/');
    const headers = new Headers();
    headers.set('Content-Type', contentType);
    headers.set('X-Content-Type-Options', 'nosniff');
    if (!isSafeInlineMedia) {
      headers.set('Content-Disposition', 'attachment');
    }
    headers.set('Cache-Control', 'private, max-age=31536000, immutable');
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
    return jsonResponse({ ok: true, bucket, key: scopedKey, contentType });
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
    return jsonResponse({ ok: true, bucket, key: scopedKey, deleted: true });
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}
