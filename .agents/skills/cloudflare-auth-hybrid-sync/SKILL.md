---
name: cloudflare-auth-hybrid-sync
description: >-
  Develop, debug, migrate, or deploy Cloudflare Pages Functions, D1 SQL
  migrations, Google OAuth 2.0 single-session auth, Hybrid Cloud Sync
  (gzip-base64 + SHA-256), and Supabase Storage media proxy. Use when editing
  worker/, functions/, migrations/, wrangler.jsonc, authService.ts, or
  cloudSyncService.ts.
---

# Cloudflare Pages Functions, Auth & Hybrid Sync

Backend APIs run on Cloudflare Pages Functions (`functions/api/[[path]].ts` ->
`worker/router.ts`) with D1 (`env.DB`). See [api-routes.md](./references/api-routes.md)
for the complete endpoint and secret inventory.

## Core Architecture Rules

1. **Routing & Types:**
   - All API endpoints are routed in `worker/router.ts` and typed against `worker/types.ts` (`tsconfig.worker.json`).
   - Keep `functions/api/[[path]].ts` as a thin catch-all delegating to `worker/router.ts`.
2. **D1 Migrations (`migrations/`):**
   - Never modify already-applied migration files (`0001_init.sql`, `0002_auth_and_hybrid_sync.sql`).
   - Add a new sequentially numbered SQL file (e.g., `0003_*.sql`) and apply remotely with `npm run cf:migrate`.
3. **Google OAuth 2.0 & Single Active Session (`worker/auth.ts`):**
   - Sessions use signed cookies (`SESSION_SECRET`) and enforce **1 active session per user**.
   - Logging in elsewhere revokes prior sessions and returns HTTP `401` with `code: 'SESSION_REVOKED'`; client `authService.ts` must handle this cleanly and isolate local DB via `switchUserDatabase(userId)`.
4. **Hybrid Sync (`worker/sync.ts`, `src/utils/cloudSyncService.ts`):**
   - Reuse the `schemaVersion: 3` export payload (`buildPersonaExportPayload`).
   - Compress via `gzip-base64` (with `json` fallback) and compute `SHA-256` hash to skip redundant pushes.
   - Never push `db.meta` or BYOK API keys to D1.
5. **Secrets Hygiene:**
   - Local development: `.dev.vars` (mirroring `.dev.vars.example`, never committed).
   - Production: `wrangler pages secret put <KEY> --project-name persona-os-studio`.

## Local Dev & Deployment Commands

- Typecheck worker: `npm run typecheck:worker`
- Local full-stack dev: `npm run cf:dev`
- Apply remote D1 migrations: `npm run cf:migrate`
- Deploy production: `npm run cf:deploy` (runs `npm run verify` first)

## Validation

Always run `npm run verify` before deploying or finishing backend changes.
