import {
  handleAuthMe,
  handleGoogleCallback,
  handleGoogleLogin,
  handleLogout,
  isOAuthConfigured,
} from './auth';
import { handleCopilot } from './copilot';
import { handleSupabaseMedia } from './media';
import { handleSyncRoute } from './sync';
import { jsonResponse, type Env } from './types';

export async function handleApiRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === '/api/health') {
    return jsonResponse({
      ok: true,
      service: 'persona-os',
      runtime: 'cloudflare-pages',
      d1Bound: Boolean(env.DB),
      googleOAuthConfigured: isOAuthConfigured(env),
      supabaseStorageConfigured: Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY),
      supabaseStorageBucket: env.SUPABASE_STORAGE_BUCKET?.trim() || 'persona-os-media',
      copilotSecrets: {
        gemini: Boolean(env.GEMINI_API_KEY),
        openai: Boolean(env.OPENAI_API_KEY),
      },
    });
  }

  if (url.pathname === '/api/auth/me' && request.method === 'GET') {
    return handleAuthMe(request, env);
  }

  if (url.pathname === '/api/auth/google' && request.method === 'GET') {
    return handleGoogleLogin(request, env);
  }

  if (url.pathname === '/api/auth/google/callback' && request.method === 'GET') {
    return handleGoogleCallback(request, env);
  }

  if (url.pathname === '/api/auth/logout' && request.method === 'POST') {
    return handleLogout(request, env);
  }

  if (url.pathname.startsWith('/api/sync/')) {
    return handleSyncRoute(request, env, url);
  }

  if (url.pathname === '/api/copilot') {
    return handleCopilot(request, env);
  }

  if (url.pathname.startsWith('/api/media/')) {
    const rawKey = decodeURIComponent(url.pathname.slice('/api/media/'.length));
    return handleSupabaseMedia(request, env, rawKey);
  }

  return jsonResponse({ ok: false, error: 'API route not found.' }, 404);
}
