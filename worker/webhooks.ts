import { requireSession } from './auth';
import {
  fetchWithTimeout,
  readBoundedText,
  timingSafeEqual,
  validateOutboundUrl,
} from './security';
import { isRecord, jsonResponse, type Env, type WorkerExecutionContext } from './types';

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

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function deliverWebhook(
  targetUrl: string,
  payloadString: string,
  signingSecret: string,
): Promise<{ ok: boolean; status: number; message: string }> {
  const valid = validateOutboundUrl(targetUrl);
  if (!valid.ok) {
    return { ok: false, status: 400, message: valid.error };
  }

  const timestamp = new Date().toISOString();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-PersonaOS-Event': 'publish.dispatch',
    'X-PersonaOS-Timestamp': timestamp,
  };

  if (signingSecret) {
    headers['X-PersonaOS-Signature'] =
      `sha256=${await hmacSha256Hex(signingSecret, `${timestamp}.${payloadString}`)}`;
  }

  try {
    const res = await fetchWithTimeout(
      valid.url.toString(),
      {
        method: 'POST',
        headers,
        body: payloadString,
      },
      10_000,
    );
    return {
      ok: res.ok,
      status: res.status,
      message: res.ok ? `Delivered (${res.status})` : `Upstream HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      message: err instanceof Error ? err.message : 'Network delivery failed',
    };
  }
}

export async function handleWebhooksRoute(
  request: Request,
  env: Env,
  url: URL,
  ctx?: WorkerExecutionContext,
): Promise<Response> {
  // 1. Public Inbound Callback from n8n / Make / Social Automation (fail-closed auth)
  if (url.pathname === '/api/webhooks/callback' && request.method === 'POST') {
    const bounded = await readBoundedText(request, 256 * 1024);
    if (!bounded.ok) return bounded.response;
    const rawBody = bounded.text;

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);
    }

    if (!isRecord(parsed)) {
      return jsonResponse({ ok: false, error: 'Expected JSON object.' }, 400);
    }

    const personaId = typeof parsed.personaId === 'string' ? parsed.personaId.trim() : '';
    const activityId = typeof parsed.activityId === 'string' ? parsed.activityId.trim() : '';
    const eventType = typeof parsed.eventType === 'string' ? parsed.eventType.trim() : 'metrics_update';
    const platform = typeof parsed.platform === 'string' ? parsed.platform.trim() : null;
    const shotId = typeof parsed.shotId === 'string' ? parsed.shotId.trim() : null;
    const userIdParam = typeof parsed.userId === 'string' ? parsed.userId.trim() : '';

    if (!personaId || !activityId) {
      return jsonResponse({ ok: false, error: 'personaId and activityId are required.' }, 400);
    }

    if (!env.DB) {
      return jsonResponse({ ok: false, error: 'D1 database binding unavailable.' }, 503);
    }

    const secret = env.WEBHOOK_SIGNING_SECRET?.trim() || '';
    const sigHeader = request.headers.get('X-PersonaOS-Signature') || '';
    const tsHeader = request.headers.get('X-PersonaOS-Timestamp') || '';
    const bearerHeader = request.headers.get('Authorization') || '';
    const bearerToken = bearerHeader.startsWith('Bearer ') ? bearerHeader.slice(7).trim() : '';

    let resolvedUserId = '';

    if (bearerToken) {
      const tokenHash = await sha256Hex(bearerToken);
      const endpoint = await env.DB.prepare(
        'SELECT user_id FROM webhook_endpoints WHERE persona_id = ?1 AND inbound_token_hash = ?2 LIMIT 1',
      )
        .bind(personaId, tokenHash)
        .first<{ user_id: string }>();
      if (!endpoint) {
        return jsonResponse({ ok: false, error: 'Unauthorized callback token.' }, 401);
      }
      resolvedUserId = endpoint.user_id;
    } else if (secret && sigHeader) {
      const tsMs = Date.parse(tsHeader);
      if (!tsHeader || Number.isNaN(tsMs) || Math.abs(Date.now() - tsMs) > 300_000) {
        return jsonResponse({ ok: false, error: 'Expired or missing webhook timestamp.' }, 401);
      }
      const expected = `sha256=${await hmacSha256Hex(secret, `${tsHeader}.${rawBody}`)}`;
      if (!timingSafeEqual(sigHeader, expected)) {
        return jsonResponse({ ok: false, error: 'Invalid webhook signature.' }, 401);
      }
      if (!userIdParam) {
        return jsonResponse({ ok: false, error: 'userId is required for signed callbacks.' }, 401);
      }
      const userRow = await env.DB.prepare('SELECT id FROM users WHERE id = ?1 LIMIT 1')
        .bind(userIdParam)
        .first<{ id: string }>();
      if (!userRow) {
        return jsonResponse({ ok: false, error: 'Unknown callback userId.' }, 401);
      }
      resolvedUserId = userRow.id;
    } else {
      return jsonResponse(
        { ok: false, error: 'Unauthorized: valid Bearer token or signed webhook headers required.' },
        401,
      );
    }

    const eventId = `whevt_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO webhook_events (id, user_id, persona_id, event_type, activity_id, shot_id, platform, payload_json, consumed, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 0, ?9)`,
    )
      .bind(
        eventId,
        resolvedUserId,
        personaId,
        eventType,
        activityId,
        shotId,
        platform,
        rawBody,
        now,
      )
      .run();

    return jsonResponse({ ok: true, eventId, receivedAt: now });
  }

  // 2. Server-side Scheduled Tick (Cron Worker / n8n / Authenticated User scoped to own dispatches)
  if (url.pathname === '/api/automation/tick' && request.method === 'POST') {
    const cronSecret = env.AUTOMATION_CRON_SECRET?.trim() || '';
    const authHeader = request.headers.get('Authorization') || '';
    const providedCronToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const isCronAuthorized = Boolean(
      cronSecret && providedCronToken && timingSafeEqual(providedCronToken, cronSecret),
    );

    let scopedUserId: string | null = null;
    if (!isCronAuthorized) {
      const auth = await requireSession(request, env);
      if ('errorResponse' in auth) return auth.errorResponse;
      scopedUserId = auth.user.id;
    }

    if (!env.DB) {
      return jsonResponse({ ok: false, error: 'D1 database binding unavailable.' }, 503);
    }

    const nowIso = new Date().toISOString();
    const dueRows = scopedUserId
      ? await env.DB.prepare(
          `SELECT id, target_url, payload_json, attempts
           FROM cloud_scheduled_dispatches
           WHERE status = 'queued' AND scheduled_at <= ?1 AND user_id = ?2
           ORDER BY scheduled_at ASC
           LIMIT 20`,
        )
          .bind(nowIso, scopedUserId)
          .all<{ id: string; target_url: string; payload_json: string; attempts: number }>()
      : await env.DB.prepare(
          `SELECT id, target_url, payload_json, attempts
           FROM cloud_scheduled_dispatches
           WHERE status = 'queued' AND scheduled_at <= ?1
           ORDER BY scheduled_at ASC
           LIMIT 20`,
        )
          .bind(nowIso)
          .all<{ id: string; target_url: string; payload_json: string; attempts: number }>();

    const items = dueRows.results ?? [];
    let dispatched = 0;
    let failed = 0;

    const processDue = async () => {
      for (const item of items) {
        const claim = await env.DB.prepare(
          `UPDATE cloud_scheduled_dispatches
           SET status = 'sending', updated_at = ?1
           WHERE id = ?2 AND status = 'queued'`,
        )
          .bind(new Date().toISOString(), item.id)
          .run();
        if ((claim.meta?.changes ?? 0) !== 1) {
          continue;
        }

        const result = await deliverWebhook(item.target_url, item.payload_json, '');
        const nextAttempts = item.attempts + 1;
        const nextStatus = result.ok ? 'dispatched' : result.status === 0 || result.status >= 500 || nextAttempts >= 3 ? 'failed' : 'queued';
        if (result.ok) dispatched += 1;
        else failed += 1;

        await env.DB.prepare(
          `UPDATE cloud_scheduled_dispatches
           SET status = ?1, attempts = ?2, last_error = ?3, updated_at = ?4
           WHERE id = ?5`,
        )
          .bind(
            nextStatus,
            nextAttempts,
            result.ok ? null : result.message,
            new Date().toISOString(),
            item.id,
          )
          .run();
      }
    };

    if (items.length > 5 && ctx?.waitUntil) {
      ctx.waitUntil(processDue());
      return jsonResponse({ ok: true, queuedForBackground: items.length });
    }

    await processDue();
    return jsonResponse({ ok: true, processed: items.length, dispatched, failed });
  }

  // Remaining webhook routes require an active user session
  const auth = await requireSession(request, env);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { user } = auth;

  // 3. Immediate Outbound Dispatch (or Ping Test) — client secret only (no server signing oracle)
  if (url.pathname === '/api/webhooks/dispatch' && request.method === 'POST') {
    const bounded = await readBoundedText(request, 256 * 1024);
    if (!bounded.ok) return bounded.response;

    let body: unknown;
    try {
      body = JSON.parse(bounded.text);
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
    }

    if (!isRecord(body)) {
      return jsonResponse({ ok: false, error: 'Expected JSON object.' }, 400);
    }

    const targetUrl = typeof body.targetUrl === 'string' ? body.targetUrl.trim() : '';
    const clientSecret = typeof body.signingSecret === 'string' ? body.signingSecret.trim() : '';
    const valid = validateOutboundUrl(targetUrl);
    if (!valid.ok) {
      return jsonResponse({ ok: false, error: `Invalid targetUrl: ${valid.error}` }, 400);
    }

    const payloadString = JSON.stringify({
      ...(isRecord(body.payload) ? body.payload : {}),
      userId: user.id,
      dispatchedAt: new Date().toISOString(),
    });
    const delivery = await deliverWebhook(valid.url.toString(), payloadString, clientSecret);

    return jsonResponse(
      { ok: delivery.ok, status: delivery.status, message: delivery.message },
      delivery.ok ? 200 : 502,
    );
  }

  // 4. Register Inbound Token & Schedule Cloud Dispatch in D1
  if (url.pathname === '/api/webhooks/schedule' && request.method === 'POST') {
    const bounded = await readBoundedText(request, 256 * 1024);
    if (!bounded.ok) return bounded.response;

    let body: unknown;
    try {
      body = JSON.parse(bounded.text);
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
    }

    if (!isRecord(body)) {
      return jsonResponse({ ok: false, error: 'Expected JSON object.' }, 400);
    }

    const personaId = typeof body.personaId === 'string' ? body.personaId.trim() : '';
    const activityId = typeof body.activityId === 'string' ? body.activityId.trim() : '';
    const platform = typeof body.platform === 'string' ? body.platform.trim() : '';
    const scheduledAtRaw = typeof body.scheduledAt === 'string' ? body.scheduledAt.trim() : '';
    const targetUrl = typeof body.targetUrl === 'string' ? body.targetUrl.trim() : '';
    const inboundToken = typeof body.inboundToken === 'string' ? body.inboundToken.trim() : '';

    if (!personaId || !activityId || !platform || !scheduledAtRaw || !targetUrl) {
      return jsonResponse(
        { ok: false, error: 'personaId, activityId, platform, scheduledAt, targetUrl are required.' },
        400,
      );
    }

    const valid = validateOutboundUrl(targetUrl);
    if (!valid.ok) {
      return jsonResponse({ ok: false, error: `Invalid targetUrl: ${valid.error}` }, 400);
    }

    const parsedTs = Date.parse(scheduledAtRaw);
    if (Number.isNaN(parsedTs)) {
      return jsonResponse({ ok: false, error: 'Invalid scheduledAt timestamp.' }, 400);
    }
    const normalizedScheduledAt = new Date(parsedTs).toISOString();

    const now = new Date().toISOString();
    if (inboundToken) {
      const tokenHash = await sha256Hex(inboundToken);
      await env.DB.prepare(
        `INSERT INTO webhook_endpoints (user_id, persona_id, inbound_token_hash, outbound_publish_url, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT(user_id, persona_id) DO UPDATE SET
           inbound_token_hash = excluded.inbound_token_hash,
           outbound_publish_url = excluded.outbound_publish_url,
           updated_at = excluded.updated_at`,
      )
        .bind(user.id, personaId, tokenHash, valid.url.toString(), now)
        .run();
    }

    const dispatchId = `disp_${user.id}_${activityId}_${platform}`;
    const payloadJson = JSON.stringify({
      ...(isRecord(body.payload) ? body.payload : {}),
      userId: user.id,
      personaId,
      activityId,
      platform,
    });

    await env.DB.prepare(
      `INSERT INTO cloud_scheduled_dispatches (id, user_id, persona_id, activity_id, platform, scheduled_at, target_url, payload_json, status, attempts, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'queued', 0, ?9)
       ON CONFLICT(id) DO UPDATE SET
         scheduled_at = excluded.scheduled_at,
         target_url = excluded.target_url,
         payload_json = excluded.payload_json,
         status = 'queued',
         attempts = 0,
         last_error = NULL,
         updated_at = excluded.updated_at
       WHERE cloud_scheduled_dispatches.user_id = excluded.user_id`,
    )
      .bind(
        dispatchId,
        user.id,
        personaId,
        activityId,
        platform,
        normalizedScheduledAt,
        valid.url.toString(),
        payloadJson,
        now,
      )
      .run();

    return jsonResponse({ ok: true, dispatchId, scheduledAt: normalizedScheduledAt });
  }

  // 5. Pull Unconsumed Inbound Webhook Events for Active Persona (client ACKs after applying)
  if (url.pathname === '/api/webhooks/events' && request.method === 'GET') {
    const personaId = url.searchParams.get('personaId')?.trim() || '';
    if (!personaId) {
      return jsonResponse({ ok: false, error: 'personaId query param is required.' }, 400);
    }

    const rows = await env.DB.prepare(
      `SELECT id, event_type, activity_id, shot_id, platform, payload_json, created_at
       FROM webhook_events
       WHERE user_id = ?1 AND persona_id = ?2 AND consumed = 0
       ORDER BY created_at ASC
       LIMIT 50`,
    )
      .bind(user.id, personaId)
      .all<{
        id: string;
        event_type: string;
        activity_id: string;
        shot_id: string | null;
        platform: string | null;
        payload_json: string;
        created_at: string;
      }>();

    const events = rows.results ?? [];

    return jsonResponse({
      ok: true,
      events: events.map((e) => ({
        id: e.id,
        eventType: e.event_type,
        activityId: e.activity_id,
        shotId: e.shot_id ?? undefined,
        platform: e.platform ?? undefined,
        payloadJson: e.payload_json,
        createdAt: e.created_at,
      })),
    });
  }

  // 6. Explicit ACK for consumed inbound webhook events
  if (url.pathname === '/api/webhooks/events/ack' && request.method === 'POST') {
    const bounded = await readBoundedText(request, 64 * 1024);
    if (!bounded.ok) return bounded.response;

    let body: unknown;
    try {
      body = JSON.parse(bounded.text);
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
    }

    if (!isRecord(body) || !Array.isArray(body.eventIds)) {
      return jsonResponse({ ok: false, error: 'eventIds array is required.' }, 400);
    }

    const ids = body.eventIds
      .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      .slice(0, 100);

    if (ids.length > 0) {
      const stmt = env.DB.prepare(
        'UPDATE webhook_events SET consumed = 1 WHERE id = ?1 AND user_id = ?2',
      );
      await env.DB.batch(ids.map((id) => stmt.bind(id, user.id)));
    }

    return jsonResponse({ ok: true, acked: ids.length });
  }

  return jsonResponse({ ok: false, error: 'Webhook route not found.' }, 404);
}
