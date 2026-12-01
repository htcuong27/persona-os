import { fetchWithTimeout, timingSafeEqual } from './security';
import { isRecord, jsonResponse, type AuthUserRow, type Env, type SessionUser } from './types';

const SESSION_COOKIE = 'persona_session';
const STATE_COOKIE = 'persona_oauth_state';
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomToken(byteLength = 24): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

function getSigningSecret(env: Env): string {
  return env.SESSION_SECRET?.trim() || '';
}

async function signValue(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return toBase64Url(new Uint8Array(sig));
}

function parseCookies(request: Request): Record<string, string> {
  const header = request.headers.get('Cookie');
  if (!header) return {};
  const map: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        map[key] = decodeURIComponent(val);
      } catch {
        // Ignore malformed cookie values
      }
    }
  }
  return map;
}

function buildCookieHeader(
  name: string,
  value: string,
  maxAgeSec: number,
  isSecure: boolean,
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isSecure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function isOAuthConfigured(env: Env): boolean {
  return Boolean(
    env.GOOGLE_CLIENT_ID?.trim() &&
      env.GOOGLE_CLIENT_SECRET?.trim() &&
      env.SESSION_SECRET?.trim(),
  );
}

export interface SessionCheckResult {
  user: SessionUser | null;
  sessionRevoked: boolean;
}

export async function getSessionFromRequest(
  request: Request,
  env: Env,
): Promise<SessionCheckResult> {
  const secret = getSigningSecret(env);
  if (!secret) {
    return { user: null, sessionRevoked: false };
  }

  const cookies = parseCookies(request);
  const rawCookie = cookies[SESSION_COOKIE];
  if (!rawCookie) {
    return { user: null, sessionRevoked: false };
  }

  const dotIdx = rawCookie.lastIndexOf('.');
  if (dotIdx <= 0) {
    return { user: null, sessionRevoked: false };
  }

  const payload = rawCookie.slice(0, dotIdx);
  const providedSig = rawCookie.slice(dotIdx + 1);
  const expectedSig = await signValue(secret, payload);
  if (!timingSafeEqual(providedSig, expectedSig)) {
    return { user: null, sessionRevoked: false };
  }

  const sepIdx = payload.indexOf(':');
  if (sepIdx <= 0) {
    return { user: null, sessionRevoked: false };
  }

  const userId = payload.slice(0, sepIdx);
  const sessionId = payload.slice(sepIdx + 1);
  if (!userId || !sessionId) {
    return { user: null, sessionRevoked: false };
  }

  const row = await env.DB.prepare(
    'SELECT id, google_sub, email, name, avatar_url, plan, active_session_id FROM users WHERE id = ?1 LIMIT 1',
  )
    .bind(userId)
    .first<AuthUserRow>();

  if (!row) {
    return { user: null, sessionRevoked: false };
  }

  if (!row.active_session_id || row.active_session_id !== sessionId) {
    return { user: null, sessionRevoked: true };
  }

  return {
    user: {
      id: row.id,
      email: row.email,
      name: row.name,
      avatarUrl: row.avatar_url,
      plan: row.plan === 'pro' ? 'pro' : 'free',
    },
    sessionRevoked: false,
  };
}

export async function requireSession(
  request: Request,
  env: Env,
): Promise<{ user: SessionUser } | { errorResponse: Response }> {
  const url = new URL(request.url);
  const isSecure = url.protocol === 'https:';
  const result = await getSessionFromRequest(request, env);

  if (result.user) {
    return { user: result.user };
  }

  if (result.sessionRevoked) {
    return {
      errorResponse: jsonResponse(
        {
          ok: false,
          code: 'SESSION_REVOKED',
          error: 'Your account was signed in on another device. Only 1 active session is allowed.',
        },
        401,
        { 'Set-Cookie': buildCookieHeader(SESSION_COOKIE, '', 0, isSecure) },
      ),
    };
  }

  return {
    errorResponse: jsonResponse(
      { ok: false, code: 'UNAUTHORIZED', error: 'Sign in with Google to continue.' },
      401,
    ),
  };
}

export async function handleAuthMe(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const isSecure = url.protocol === 'https:';
  const result = await getSessionFromRequest(request, env);

  if (result.sessionRevoked) {
    return jsonResponse(
      {
        authenticated: false,
        user: null,
        sessionRevoked: true,
        oauthConfigured: isOAuthConfigured(env),
      },
      401,
      { 'Set-Cookie': buildCookieHeader(SESSION_COOKIE, '', 0, isSecure) },
    );
  }

  return jsonResponse({
    authenticated: Boolean(result.user),
    user: result.user,
    sessionRevoked: false,
    oauthConfigured: isOAuthConfigured(env),
  });
}

export function handleGoogleLogin(request: Request, env: Env): Response {
  const url = new URL(request.url);
  const isSecure = url.protocol === 'https:';
  const clientId = env.GOOGLE_CLIENT_ID?.trim();

  if (!clientId || !env.GOOGLE_CLIENT_SECRET?.trim()) {
    return Response.redirect(`${url.origin}/?auth_error=oauth_not_configured`, 302);
  }

  const state = randomToken(18);
  const redirectUri = `${url.origin}/api/auth/google/callback`;
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('prompt', 'select_account');
  authUrl.searchParams.set('state', state);

  return new Response(null, {
    status: 302,
    headers: {
      Location: authUrl.toString(),
      'Set-Cookie': buildCookieHeader(STATE_COOKIE, state, 600, isSecure),
      'Cache-Control': 'no-store',
    },
  });
}

export async function handleGoogleCallback(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const isSecure = url.protocol === 'https:';
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  const signingSecret = getSigningSecret(env);

  if (!clientId || !clientSecret || !signingSecret) {
    return Response.redirect(`${url.origin}/?auth_error=oauth_not_configured`, 302);
  }

  const errorParam = url.searchParams.get('error');
  if (errorParam) {
    return Response.redirect(`${url.origin}/?auth_error=${encodeURIComponent(errorParam)}`, 302);
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookies = parseCookies(request);
  const expectedState = cookies[STATE_COOKIE];

  if (!code || !state || !expectedState || !timingSafeEqual(state, expectedState)) {
    return Response.redirect(`${url.origin}/?auth_error=invalid_state`, 302);
  }

  const redirectUri = `${url.origin}/api/auth/google/callback`;
  const tokenRes = await fetchWithTimeout(
    'https://oauth2.googleapis.com/token',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    },
    10_000,
  );

  if (!tokenRes.ok) {
    return Response.redirect(`${url.origin}/?auth_error=token_exchange_failed`, 302);
  }

  const tokenData: unknown = await tokenRes.json().catch(() => null);
  if (!isRecord(tokenData) || typeof tokenData.access_token !== 'string') {
    return Response.redirect(`${url.origin}/?auth_error=missing_access_token`, 302);
  }

  const userInfoRes = await fetchWithTimeout(
    'https://openidconnect.googleapis.com/v1/userinfo',
    {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    },
    10_000,
  );
  if (!userInfoRes.ok) {
    return Response.redirect(`${url.origin}/?auth_error=userinfo_failed`, 302);
  }

  const profile: unknown = await userInfoRes.json().catch(() => null);
  if (
    !isRecord(profile) ||
    typeof profile.sub !== 'string' ||
    typeof profile.email !== 'string'
  ) {
    return Response.redirect(`${url.origin}/?auth_error=invalid_profile`, 302);
  }
  if (profile.email_verified !== true) {
    return Response.redirect(`${url.origin}/?auth_error=unverified_email`, 302);
  }

  const googleSub = profile.sub;
  const email = profile.email;
  const name =
    typeof profile.name === 'string' && profile.name.trim()
      ? profile.name.trim()
      : email.split('@')[0] || 'Creator';
  const avatarUrl = typeof profile.picture === 'string' ? profile.picture : null;

  const now = new Date().toISOString();
  const newSessionId = randomToken(24);

  const existing = await env.DB.prepare('SELECT id FROM users WHERE google_sub = ?1 LIMIT 1')
    .bind(googleSub)
    .first<{ id: string }>();

  let userId: string;
  if (existing) {
    userId = existing.id;
    await env.DB.prepare(
      `UPDATE users
       SET email = ?1, name = ?2, avatar_url = ?3, active_session_id = ?4, session_updated_at = ?5, updated_at = ?5
       WHERE id = ?6`,
    )
      .bind(email, name, avatarUrl, newSessionId, now, userId)
      .run();
  } else {
    userId = `usr_${crypto.randomUUID()}`;
    await env.DB.prepare(
      `INSERT INTO users (id, google_sub, email, name, avatar_url, plan, active_session_id, session_updated_at, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, 'free', ?6, ?7, ?7, ?7)`,
    )
      .bind(userId, googleSub, email, name, avatarUrl, newSessionId, now)
      .run();
  }

  const rawPayload = `${userId}:${newSessionId}`;
  const sig = await signValue(signingSecret, rawPayload);
  const signedCookie = `${rawPayload}.${sig}`;

  const headers = new Headers({
    Location: `${url.origin}/`,
    'Cache-Control': 'no-store',
  });
  headers.append('Set-Cookie', buildCookieHeader(SESSION_COOKIE, signedCookie, SESSION_MAX_AGE_SEC, isSecure));
  headers.append('Set-Cookie', buildCookieHeader(STATE_COOKIE, '', 0, isSecure));

  return new Response(null, { status: 302, headers });
}

export async function handleLogout(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const isSecure = url.protocol === 'https:';
  const session = await getSessionFromRequest(request, env);

  if (session.user) {
    await env.DB.prepare(
      'UPDATE users SET active_session_id = NULL, updated_at = ?1 WHERE id = ?2',
    )
      .bind(new Date().toISOString(), session.user.id)
      .run();
  }

  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': buildCookieHeader(SESSION_COOKIE, '', 0, isSecure) },
  );
}
