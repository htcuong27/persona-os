import { requireSession } from './auth';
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
    const upstream = await fetch(objectUrl, { method: 'GET', headers: authHeaders });
    if (!upstream.ok) {
      return jsonResponse({ ok: false, error: `Media fetch failed (${upstream.status}).` }, upstream.status);
    }
    const headers = new Headers();
    headers.set('Content-Type', upstream.headers.get('Content-Type') || 'application/octet-stream');
    headers.set('Cache-Control', 'private, max-age=31536000, immutable');
    return new Response(upstream.body, { status: 200, headers });
  }

  if (request.method === 'PUT') {
    const contentType = request.headers.get('Content-Type') || 'application/octet-stream';
    const upstream = await fetch(objectUrl, {
      method: 'POST',
      headers: {
        ...authHeaders,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: request.body,
    });
    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      return jsonResponse(
        { ok: false, error: `Supabase Storage upload failed (${upstream.status}): ${errText.slice(0, 160)}` },
        upstream.status,
      );
    }
    return jsonResponse({ ok: true, bucket, key: scopedKey, contentType });
  }

  if (request.method === 'DELETE') {
    const upstream = await fetch(objectUrl, { method: 'DELETE', headers: authHeaders });
    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      return jsonResponse(
        { ok: false, error: `Supabase Storage delete failed (${upstream.status}): ${errText.slice(0, 160)}` },
        upstream.status,
      );
    }
    return jsonResponse({ ok: true, bucket, key: scopedKey, deleted: true });
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}
