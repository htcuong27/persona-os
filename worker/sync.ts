import { requireSession } from './auth';
import { safeDecodeURIComponent } from './security';
import { isRecord, jsonResponse, type Env } from './types';

interface ManifestRow {
  persona_id: string;
  persona_name: string;
  content_hash: string;
  byte_size: number;
  updated_at: string;
}

interface SnapshotFullRow extends ManifestRow {
  encoding: string;
  payload_data: string;
}

function sanitizePersonaId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 120 || !/^[a-zA-Z0-9._:-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export async function handleSyncRoute(
  request: Request,
  env: Env,
  url: URL,
): Promise<Response> {
  const auth = await requireSession(request, env);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { user } = auth;

  // GET /api/sync/manifest — lightweight list of remote personas + hashes
  if (url.pathname === '/api/sync/manifest' && request.method === 'GET') {
    const rows = await env.DB.prepare(
      `SELECT persona_id, persona_name, content_hash, byte_size, updated_at
       FROM persona_snapshots
       WHERE user_id = ?1
       ORDER BY updated_at DESC`,
    )
      .bind(user.id)
      .all<ManifestRow>();

    return jsonResponse({
      ok: true,
      userId: user.id,
      personas: (rows.results ?? []).map((row) => ({
        personaId: row.persona_id,
        personaName: row.persona_name,
        contentHash: row.content_hash,
        byteSize: row.byte_size,
        updatedAt: row.updated_at,
      })),
    });
  }

  // GET /api/sync/pull — fetch all persona snapshots for this user
  if (url.pathname === '/api/sync/pull' && request.method === 'GET') {
    const rows = await env.DB.prepare(
      `SELECT persona_id, persona_name, content_hash, encoding, payload_data, byte_size, updated_at
       FROM persona_snapshots
       WHERE user_id = ?1
       ORDER BY updated_at DESC`,
    )
      .bind(user.id)
      .all<SnapshotFullRow>();

    return jsonResponse({
      ok: true,
      userId: user.id,
      snapshots: (rows.results ?? []).map((row) => ({
        personaId: row.persona_id,
        personaName: row.persona_name,
        contentHash: row.content_hash,
        encoding: row.encoding === 'gzip-base64' ? 'gzip-base64' : 'json',
        payloadData: row.payload_data,
        byteSize: row.byte_size,
        updatedAt: row.updated_at,
      })),
    });
  }

  // /api/sync/persona/:personaId
  if (url.pathname.startsWith('/api/sync/persona/')) {
    const rawId = safeDecodeURIComponent(url.pathname.slice('/api/sync/persona/'.length));
    if (rawId === null) {
      return jsonResponse({ ok: false, error: 'Malformed personaId encoding.' }, 400);
    }
    const personaId = sanitizePersonaId(rawId);
    if (!personaId) {
      return jsonResponse({ ok: false, error: 'Invalid personaId.' }, 400);
    }

    if (request.method === 'PUT') {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
      }

      if (!isRecord(body)) {
        return jsonResponse({ ok: false, error: 'Expected JSON object.' }, 400);
      }

      const personaName =
        typeof body.personaName === 'string' && body.personaName.trim()
          ? body.personaName.trim().slice(0, 120)
          : 'Untitled Persona';
      const contentHash =
        typeof body.contentHash === 'string' ? body.contentHash.trim() : '';
      const encoding = body.encoding === 'gzip-base64' ? 'gzip-base64' : 'json';
      const payloadData =
        typeof body.payloadData === 'string' ? body.payloadData : '';

      if (!contentHash || !payloadData) {
        return jsonResponse(
          { ok: false, error: 'contentHash and payloadData are required.' },
          400,
        );
      }
      if (payloadData.length > 1_800_000) {
        return jsonResponse(
          { ok: false, error: 'Snapshot payload exceeds D1 size limit (1.8 MB).' },
          413,
        );
      }

      // Skip write if contentHash is identical to stored snapshot
      const existing = await env.DB.prepare(
        'SELECT content_hash, updated_at FROM persona_snapshots WHERE user_id = ?1 AND persona_id = ?2 LIMIT 1',
      )
        .bind(user.id, personaId)
        .first<{ content_hash: string; updated_at: string }>();

      if (existing && existing.content_hash === contentHash) {
        return jsonResponse({
          ok: true,
          skipped: true,
          personaId,
          contentHash,
          updatedAt: existing.updated_at,
        });
      }

      const now = new Date().toISOString();
      const byteSize = payloadData.length;

      await env.DB.prepare(
        `INSERT INTO persona_snapshots (user_id, persona_id, persona_name, content_hash, encoding, payload_data, byte_size, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
         ON CONFLICT(user_id, persona_id) DO UPDATE SET
           persona_name = excluded.persona_name,
           content_hash = excluded.content_hash,
           encoding = excluded.encoding,
           payload_data = excluded.payload_data,
           byte_size = excluded.byte_size,
           updated_at = excluded.updated_at`,
      )
        .bind(user.id, personaId, personaName, contentHash, encoding, payloadData, byteSize, now)
        .run();

      return jsonResponse({
        ok: true,
        skipped: false,
        personaId,
        contentHash,
        byteSize,
        updatedAt: now,
      });
    }

    if (request.method === 'DELETE') {
      await env.DB.prepare(
        'DELETE FROM persona_snapshots WHERE user_id = ?1 AND persona_id = ?2',
      )
        .bind(user.id, personaId)
        .run();
      return jsonResponse({ ok: true, personaId, deleted: true });
    }
  }

  return jsonResponse({ ok: false, error: 'Not found.' }, 404);
}
