import {
  handleAuthMe,
  handleGoogleCallback,
  handleGoogleLogin,
  handleLogout,
  isOAuthConfigured,
} from './auth';
import { handleCopilot } from './copilot';
import { handleMediaStorage } from './media';
import { handleRender } from './render';
import { safeDecodeURIComponent } from './security';
import { handleSyncRoute } from './sync';
import { jsonResponse, type Env, type WorkerExecutionContext } from './types';
import { handleVision } from './vision';
import { handleWebhooksRoute } from './webhooks';

export async function handleApiRequest(
  request: Request,
  env: Env,
  ctx?: WorkerExecutionContext,
): Promise<Response> {
  try {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return jsonResponse({
        ok: true,
        service: 'persona-os',
        version: 'v4-autonomous',
        runtime: 'cloudflare-pages',
        d1Bound: Boolean(env.DB),
        r2StorageBound: Boolean(env.MEDIA_BUCKET),
        googleOAuthConfigured: isOAuthConfigured(env),
        supabaseStorageConfigured: Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY),
        supabaseStorageBucket: env.SUPABASE_STORAGE_BUCKET?.trim() || 'persona-os-media',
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

    if (url.pathname === '/api/vision') {
      return handleVision(request, env);
    }

    if (url.pathname === '/api/render') {
      return handleRender(request, env);
    }

    if (url.pathname.startsWith('/api/webhooks/') || url.pathname === '/api/automation/tick') {
      return handleWebhooksRoute(request, env, url, ctx);
    }

    if (url.pathname.startsWith('/api/media/')) {
      const rawKey = safeDecodeURIComponent(url.pathname.slice('/api/media/'.length));
      if (rawKey === null) {
        return jsonResponse({ ok: false, error: 'Malformed media key encoding.' }, 400);
      }
      return handleMediaStorage(request, env, rawKey);
    }

    return jsonResponse({ ok: false, error: 'API route not found.' }, 404);
  } catch (err) {
    console.error('[PersonaOS Worker] Unhandled API error:', err);
    return jsonResponse({ ok: false, error: 'Internal server error.' }, 500);
  }
}
