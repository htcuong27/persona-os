---
name: verify-and-invariants
description: >-
  Run mandatory Persona OS verification gates (frontend & worker TypeScript,
  system tests, architectural invariant checks, and production Vite build)
  before finishing any code change.
---

# Verify & Architectural Invariants

Run after modifying TypeScript, React, Zustand, Dexie, i18n, or Cloudflare Worker code.

## Commands

- Fast loop: `npm run typecheck`, `npm run typecheck:worker`, `npm run check`, `npm test`
- Final gate (required): `npm test && npm run verify` (or [verify-all.sh](./scripts/verify-all.sh))

`npm run verify` runs `tsc --noEmit` -> `tsc -p tsconfig.worker.json --noEmit` -> `node scripts/check-invariants.mjs` -> `vite build --logLevel warn`.

## 7 Enforced Invariants (`scripts/check-invariants.mjs`)

| Rule ID | Requirement |
|---|---|
| `no-ts-suppress` | No `@ts-ignore` or `@ts-expect-error` anywhere |
| `no-any` | No explicit `: any`, `as any`, `<any>`, `any[]` — use `unknown` + type guards |
| `no-dexie-in-ui` | No `dexie` or `db/database` imports inside `src/components/` |
| `safe-media-gc` | No `db.media.delete()` / `bulkDelete()` outside `src/db/mediaService.ts` — use `deleteMediaIfUnreferenced()` |
| `no-secret-export` | No `db.meta`, `apiKey`, `ApiKey`, `automationSecrets`, `falKey`, `replicateToken`, `webhookSigningSecret`, `inboundCallbackToken`, or `customWebhookToken` in `src/utils/exportImport/` |
| `revoke-object-url` | Every file calling `URL.createObjectURL` must call `URL.revokeObjectURL` |
| `i18n-parity` | `src/i18n/vi/` and `src/i18n/en/` must have identical `.ts` domain files |
