# Persona OS

**Persona OS** is a local-first workspace for creating videos with consistent AI characters. Build a profile, plan activities, write shot prompts, save takes and track publishing across four channels. Cloudflare Pages adds optional authentication, sync and scheduling.

## Core Capabilities

- **Identity DNA & Media Vault:** Locked character traits, 5 vault categories (`character-sheet`, `wardrobe`, `location`, `prop`, `supporting-cast`), auto-versioning (`v+1`), AI Vision auto-tagging (`/api/vision`), and Reference-Safe Media GC.
- **Story Arcs & Continuity Memory:** Long-running story arcs, chronological memory timeline, Continuity Memory Distiller, and Planner continuity recall.
- **Life Planner (5 Views):** Daily Timeline, drag-and-drop Week & Month Calendars, 5-column Production Kanban, weekly Routine Templates, and Rolling Horizon Auto-Planner.
- **Studio (9:16, 16:9, 1:1, 2.39:1):** Dual Prompt Compiler (Image: `Flux`, `Midjourney`, `Nano Banana`; Video: `Kling 3.0`, `Veo 3.1`, `Runway Gen-4.5`, `Wan/LTX`) with Override/Reset, immutable Multi-Take Snapshots, Local MP4 Folder preview & Auto-Watcher, and Multi-Mode Render Queue (`/api/render` for Gemini, fal.ai, Replicate, OpenAI, Custom Webhook, plus 0-key Sandbox Renderer).
- **Publishing Matrix & Insights:** 4-channel tracking (`TikTok`, `Instagram`, `YouTube Shorts`, `Facebook`), 4-Channel AI Content Adapter, Content Packs, performance correlation by Story Arc & Vault Item, and Closed-Loop Performance Feedback.
- **Team Workflow & AI Copilot:** 3-stage handoff board (`Script → Gen AI → Publishing`) with role permissions; memory-aware AI Copilot supporting Offline Heuristic, BYOK, or Cloudflare server-side proxy (`/api/copilot`).
- **Autonomous Persona Engine:** 1-Prompt Persona Genesis, Declarative Pipeline Rule Engine with 3 modes (`Assist`, `Semi-Auto` Approval Gates, `Full Autopilot`) & Kill Switch, Outbound/Inbound Webhook Bridge (`/api/webhooks/*`, `/api/automation/tick`), and 1-click n8n Workflow JSON export.
- **Auth, Hybrid Sync & Local-First Storage:** Google OAuth 2.0 (single active session), per-user IndexedDB (`PersonaOSDB` via Dexie), compressed D1 Hybrid Sync (`/api/sync/*`) with scheduled auto-push, Cloudflare R2 media with optional Supabase Storage fallback (`/api/media/:key`), backward-compatible JSON Backup (`schemaVersion: 4`), PWA support, and bilingual VI/EN UI.

## Tech Stack

- **Frontend:** React 19, TypeScript 5.7 (`strict`), Vite 6, Tailwind CSS 4, Zustand 5 (8 slices), Dexie 4 (`PersonaOSDB`), Lucide Icons.
- **Backend (Optional):** Cloudflare Pages Functions, Cloudflare D1 (`migrations/`), Cloudflare R2 (`MEDIA_BUCKET`), and an optional Supabase Storage fallback.

## Project Structure

| Path | Purpose |
|---|---|
| `src/components/` | UI views and feature modules (`landing/`, `onboarding/`, `layout/`, `persona/`, `vault/`, `memory/`, `planner/`, `studio/`, `storyboard/`, `inspector/`, `publishing/`, `copilot/`, `team/`, `sync/`, `automation/`, `common/`) |
| `src/store/` | Zustand store (`usePersonaStore.ts`) with 8 slices (`persona`, `vault`, `memory`, `planner`, `studio`, `ui`, `v3`, `automation`) |
| `src/db/` | Dexie database (`PersonaOSDB`), per-user DB isolation, reference-safe Media GC, Local MP4 folder service |
| `src/utils/` | Dual Prompt Compilers, Copilot engine, Autonomous Engine services, JSON backup export/import, auth, cloud sync, permissions |
| `src/i18n/` | Bilingual Vietnamese (`vi`) and English (`en`) translation domains with matching files under `types/`, `vi/`, and `en/` |
| `src/types/models/` | Strict TypeScript models and enums grouped by feature |
| `functions/` | Cloudflare Pages Functions catch-all (`api/[[path]].ts`) delegating to `worker/router.ts` |
| `worker/` | Backend API handlers (`router.ts`, `auth.ts`, `sync.ts`, `copilot.ts`, `vision.ts`, `render.ts`, `webhooks.ts`, `media.ts`, `security.ts`) |
| `migrations/` | Cloudflare D1 SQL migrations |
| `tests/` & `scripts/` | System tests grouped by feature (`tests/*.test.ts`), test runner, and architectural invariant checks (`scripts/check-invariants.mjs`) |

For authentication and landing copy, Cloud Sync, Copilot, or team workflow, open
`auth.ts`, `cloudSync.ts`, `copilot.ts`, or `teamWorkflow.ts` in
[models](src/types/models/) or the matching [i18n](src/i18n/) directory.
The translation indexes combine these files under the existing `t.v3` key.
JSON backup types live in [backup.ts](src/types/models/backup.ts), with supported
schema versions 1–4.

When editing a feature, read the corresponding `tests/*.test.ts` file and any
suite that covers behavior affected by the change. `npm test` discovers and runs
all suites.

## Getting Started

### Local-Only Mode (IndexedDB / PWA)

```bash
npm install
npm run dev
```

Choose **Continue locally** for a dedicated IndexedDB workspace. With Ollama installed, `npm run dev` reuses an existing server at `127.0.0.1:11434` or starts one there. Install the model once in another terminal with `ollama pull qwen3.5:4b`. Qwen loads on demand and unloads after five idle minutes. Ctrl+C stops Vite and only the Ollama process started by this command. Closing the browser tab leaves the dev server running. New local workspaces select Qwen3.5 4B if available. In existing workspaces, select it under **Settings → AI & API keys**. In Planner, use **Qwen · Draft 4 shots** to turn one idea into a draft storyboard. Review it before using the prompts. Manual media creation and local MP4 preview work without a model. The Vite middleware also serves local AI and webhook routes. Cloudflare Pages is required for OAuth, D1 sync, and cloud scheduling.

### First shot

1. Create a persona, add an activity in the Planner and open it in Studio.
2. Add a shot, describe it in one sentence and preview the prompt. Adjust camera settings or pin reference images as needed.
3. Save individual shots as takes. To schedule a post, attach the finished episode MP4 on the Reference Board and set a valid date and time in Publish. A saved take or sandbox preview alone leaves the episode video unset.

### Full-Stack Cloudflare Pages Mode (Local)

```bash
npm install
cp .dev.vars.example .dev.vars
# Fill in the optional secrets you need in .dev.vars
npm run cf:dev
```

Builds the frontend into `dist/` and starts `wrangler pages dev dist` with local D1 and R2 bindings and `.dev.vars` secrets.

## Environment Variables & Secrets

Configure local secrets in `.dev.vars` (from `.dev.vars.example`) or set production secrets via:

```bash
npx wrangler pages secret put <KEY> --project-name persona-os-studio
```

| Variable | Category | Description |
|---|---|---|
| `GOOGLE_CLIENT_ID` | Auth (Optional) | Google OAuth 2.0 client ID (redirect URI: `https://<your-pages-domain>/api/auth/google/callback`) |
| `GOOGLE_CLIENT_SECRET` | Auth (Optional) | Google OAuth 2.0 client secret |
| `SESSION_SECRET` | Auth (Optional) | Signing secret for single-session auth cookies |
| `GEMINI_API_KEY` | AI Copilot / Vision / Render | Server-side Gemini API key (clients do not need BYOK keys when set) |
| `GROQ_API_KEY` | AI Copilot / Vision | Server-side Groq API key |
| `OPENAI_API_KEY` | AI Copilot / Vision / Render | Server-side OpenAI-compatible API key |
| `OPENAI_BASE_URL` | AI Copilot / Vision / Render | Base URL for OpenAI-compatible endpoints (default: `https://api.openai.com/v1`) |
| `SUPABASE_URL` | Media Storage Proxy | Supabase project URL for `/api/media/:key` |
| `SUPABASE_SERVICE_ROLE_KEY` | Media Storage Proxy | Supabase service role key for object storage proxy |
| `SUPABASE_STORAGE_BUCKET` | Media Storage Proxy | Storage bucket name configured in `wrangler.jsonc` (default: `persona-os-media`) |
| `FAL_API_KEY` | Render Queue | Server-side fal.ai API key for `/api/render` |
| `REPLICATE_API_TOKEN` | Render Queue | Server-side Replicate API token for `/api/render` |
| `WEBHOOK_SIGNING_SECRET` | Webhook Bridge | HMAC signing secret for outbound/inbound webhook verification |
| `AUTOMATION_CRON_SECRET` | Automation | Bearer/header secret protecting `/api/automation/tick` |

## API Endpoints (Cloudflare Pages Functions)

| Route | Purpose |
|---|---|
| `GET /api/health` | Service health check, D1 binding status, and configured provider flags |
| `GET /api/auth/me` | Current authenticated user session info |
| `GET /api/auth/google` | Initiate Google OAuth 2.0 login flow |
| `GET /api/auth/google/callback` | Google OAuth 2.0 callback handler |
| `POST /api/auth/logout` | Invalidate active session |
| `GET/PUT/DELETE /api/sync/*` | Compressed D1 Hybrid Cloud Sync (`manifest`, `pull`, `persona/:id`) |
| `POST /api/copilot` | Server-side AI Copilot proxy |
| `POST /api/vision` | AI Vision Vault auto-tagging |
| `POST /api/render` | Multi-provider studio render proxy |
| `GET/POST /api/webhooks/*`, `POST /api/automation/tick` | Outbound/inbound automation webhook bridge & scheduled tick |
| `GET/PUT/DELETE /api/media/:key` | R2 media with an optional Supabase Storage fallback |

## Development, Testing & Deployment

```bash
npm run dev               # Vite frontend dev server
npm run preview           # Preview production build locally
npm run cf:dev            # Build + Cloudflare Pages Functions local dev (.dev.vars)

npm test                  # Run all feature test suites in tests/
npm run typecheck         # Frontend TypeScript check
npm run typecheck:worker  # Worker/Functions TypeScript check
npm run check             # Codebase invariant checks (scripts/check-invariants.mjs)
npm run verify            # Full check (typecheck + typecheck:worker + check + build)

npm run cf:migrate        # Apply Cloudflare D1 migrations (--remote)
npm run cf:deploy         # Verify and deploy to Cloudflare Pages
```
