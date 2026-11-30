---
name: verify-and-invariants
description: >-
  Run mandatory Persona OS verification gates (TypeScript frontend, worker,
  architectural invariant checks, and production Vite build) after any code
  change. Use on every prompt that modifies TypeScript, React, Zustand, Dexie,
  i18n, or Cloudflare Worker files before finishing a task.
---

# Verify and Architectural Invariants

Use this skill after making code edits in **Persona OS** to ensure zero type
errors, zero invariant violations, and a clean production build.

## Mandatory Commands

1. **Fast loop (during edits):**
   - Frontend only: `npm run typecheck`
   - Worker / Pages Functions (`worker/` or `functions/`): `npm run typecheck:worker`
   - Invariants only: `npm run check`
2. **Final gate (required before completing any task):**
   ```bash
   npm run verify
   ```
   Or execute the helper wrapper: [verify-all.sh](./scripts/verify-all.sh).

`npm run verify` runs in order:
1. `tsc --noEmit` (`tsconfig.json`)
2. `tsc -p tsconfig.worker.json --noEmit` (`tsconfig.worker.json`)
3. `node scripts/check-invariants.mjs`
4. `vite build --logLevel warn`

## The 7 Enforced Invariants (`scripts/check-invariants.mjs`)

| Rule ID | Requirement | Remediation |
|---|---|---|
| `no-ts-suppress` | No `@ts-ignore` or `@ts-expect-error` anywhere | Fix the underlying type or narrow `unknown` with a type guard |
| `no-any` | No explicit `: any`, `as any`, `<any>`, `any[]` | Use `unknown` + `isRecord()` / proper domain types + `import type` |
| `no-dexie-in-ui` | No `dexie` or `db/database` imports in `src/components/` | Route data access through `usePersonaStore` slices or `src/db/*` services |
| `safe-media-gc` | No `db.media.delete()` / `bulkDelete()` outside `src/db/mediaService.ts` | Always call `deleteMediaIfUnreferenced()` |
| `no-secret-export` | No `db.meta`, `apiKey`, or `ApiKey` references in `src/utils/exportImport/` | Keep secrets strictly inside `db.meta` (local) or Cloudflare secrets |
| `revoke-object-url` | Every file calling `URL.createObjectURL` must call `URL.revokeObjectURL` | Add cleanup in `useEffect` return or `finally` block |
| `i18n-parity` | `src/i18n/vi/` and `src/i18n/en/` must have identical `.ts` domain files | Mirror every domain file across `types/`, `vi/`, and `en/` |

## Validation Checklist

- `npm run verify` exits with code `0`.
- `scripts/check-invariants.mjs` prints `PASS: 7 invariants checked`.
- No untracked/unapproved packages were added to `package.json`.
