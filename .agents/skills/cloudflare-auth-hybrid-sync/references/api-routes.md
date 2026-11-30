# Cloudflare Backend API Routes & Secrets Reference

## API Endpoints (`worker/router.ts`)

| Method & Path | Handler File | Purpose |
|---|---|---|
| `GET /api/health` | `worker/router.ts` | Check D1 binding, OAuth, Supabase Storage, Copilot secrets |
| `GET /api/auth/me` | `worker/auth.ts` | Current authenticated user / `401 SESSION_REVOKED` |
| `GET /api/auth/google` | `worker/auth.ts` | Start Google OAuth 2.0 redirect |
| `GET /api/auth/google/callback` | `worker/auth.ts` | Exchange code, create single active session cookie |
| `POST /api/auth/logout` | `worker/auth.ts` | Revoke active session and clear cookie |
| `/api/sync/*` | `worker/sync.ts` | Hybrid Sync test, push (`gzip-base64` + `SHA-256`), pull |
| `POST /api/copilot` | `worker/copilot.ts` | Server-side proxy for Gemini / OpenAI-compatible LLMs |
| `GET\|PUT\|DELETE /api/media/:key` | `worker/media.ts` | Optional proxy to Supabase Storage bucket |

## Bindings & Secrets

- **D1 Binding:** `env.DB` (`persona-os-db` in `wrangler.jsonc`)
- **Auth Secrets:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`
- **Copilot Secrets (optional):** `GEMINI_API_KEY`, `OPENAI_API_KEY`
- **Media Proxy Secrets (optional):** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`
