---
name: backup-export-import-v3
description: >-
  Maintain JSON backup export, backward-compatible import (schemaVersion 1, 2,
  3), ID remapping, and type-guard validators in src/utils/exportImport/. Use
  whenever adding new persisted entities or fields that must survive JSON
  backup/restore or Cloud Sync.
---

# Backup JSON Export & Import (`schemaVersion: 3`)

`src/utils/exportImport/` powers both local `.json` backup/restore and Hybrid
Cloud Sync. Every persisted schema addition must stay backward-compatible and
secret-free.

## Hard Invariants

1. **Zero Secret Leakage (`no-secret-export`):**
   - **Never** read `db.meta`, `apiKey`, or `ApiKey` anywhere inside `src/utils/exportImport/`.
2. **Backward Compatibility (`schemaVersion: 1 | 2 | 3`):**
   - Imports must continue accepting `schemaVersion: 1`, `2`, and `3` payloads.
   - Validate all parsed JSON from `unknown` using type guards in `src/utils/exportImport/validators/` — no `any` casts.
3. **Full ID Remapping on Import:**
   - Always generate fresh IDs for imported `Persona`, `VaultItem`, `StoryArc`, `ContinuityEntry`, `RoutineTemplate`, `Activity`, `MediaRecord`, and nested references (`avatarMediaId`, `defaultCharacterSheetIds`, `attachedVaultItemIds`, `storyArcId`, `keyframeImageId`, `takes[].snapshot`, etc.) so imports never collide with existing personas.
4. **Shared Payload Builder:**
   - Keep `buildPersonaExportPayload` / `exportPersonaToJson` aligned with `cloudSyncService.ts` (including the `includeMedia` option).

## Procedure When Adding a New Persisted Field or Entity

1. Add the field/entity to `src/types/models/` and `src/db/database.ts`.
2. Include it in `buildPersonaExportPayload`.
3. Add validation with sensible defaults for older schema versions (`v1`/`v2`) in `src/utils/exportImport/validators/`.
4. Remap any foreign-key IDs during import so links remain intact.

## Validation

Run `npm run verify` and confirm `no-secret-export` and `no-any` pass.
