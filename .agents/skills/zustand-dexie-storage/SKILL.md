---
name: zustand-dexie-storage
description: >-
  Modify Zustand 7-slice state, IndexedDB PersonaOSDB v3 schema, per-user DB
  isolation, or meta settings. Use when adding store actions, selectors,
  persisted entities, or Dexie migrations in src/store/ or src/db/.
---

# Zustand Store & IndexedDB (`PersonaOSDB` v3)

Use this skill when adding or modifying persisted state, store slices, or Dexie tables.
For deeper context, see [02-state-storage-and-media.md](../../../docs/guides/02-state-storage-and-media.md).

## Zustand Architecture (`src/store/usePersonaStore.ts`)

Place new state and actions in the owning slice under `src/store/slices/`:

- `personaSlice.ts` (`slices/persona/`): Hydration, Multi-Persona switching, Persona CRUD, sample loader, import.
- `vaultSlice.ts`: `VaultItem` CRUD (`version += 1` on image/description change), default Character Sheets.
- `memorySlice.ts`: `StoryArc`, `ContinuityEntry`, `RoutineTemplate`, applying routines.
- `plannerSlice.ts`: `selectedDate`, `plannerViewMode`, `Activity` CRUD, `productionStatus`, `publishing`, `performance`.
- `studioSlice.ts`: `ActivityShot` CRUD/reorder, per-shot Character Sheets, `promptOverrides`, Multi-Take operations.
- `uiSlice.ts`: `activeTab`, `language`, `viewMode`, `toasts`.
- `v3Slice.ts` (`slices/v3/`): Auth session, Team roster/handoff, AI Copilot, Hybrid Cloud Sync.

## Hard Storage Rules

1. **Multi-Persona Isolation:** Every persona-scoped entity (`VaultItem`, `StoryArc`, `ContinuityEntry`, `RoutineTemplate`, `Activity`, `MediaRecord`, `LocalFolderRecord`, `CopilotRunRecord`) **must** include `personaId`.
2. **Per-User DB Isolation:** `switchUserDatabase(userId)` switches the active Dexie instance to `PersonaOSDB_<userId>` (or `PersonaOSDB` when signed out). Never cache a stale `db` reference across user switches.
3. **Migration Chain:** Preserve `version(1)` -> `version(2)` -> `version(3)` in `src/db/database.ts`. If adding a schema change, append `version(4)` with an upgrade path rather than mutating historical versions.
4. **No Heavy Blobs in Zustand:** Never store Base64 images or MP4 files in Zustand state. Store only `mediaId` or `localMediaRelativePath`.
5. **Secrets & Preferences (`db.meta`):** Store local settings and BYOK keys exclusively in `db.meta`. Never expose `db.meta` to `src/utils/exportImport/`.

## Validation

1. Update domain types in `src/types/models/` first (no `any`).
2. Verify selectors and store types with `npm run typecheck`.
3. Run `npm run verify` to confirm invariants (`no-dexie-in-ui`, `safe-media-gc`, `no-secret-export`).
