---
name: media-vault-snapshot-gc
description: >-
  Work with Media Vault versioning, Multi-Take immutable ReferenceSnapshot,
  reference-safe media garbage collection, and Local MP4 folder integration.
  Use when modifying VaultItem updates, SavedTake flows, mediaService.ts,
  localFolderService.ts, or take inspection modals.
---

# Media Vault, Immutable Snapshots & Reference-Safe GC

Preserve strict media immutability and reference counting across **Persona OS**.
Reference: [02-state-storage-and-media.md](../../../docs/guides/02-state-storage-and-media.md) and [03-studio-and-compilers.md](../../../docs/guides/03-studio-and-compilers.md).

## Vault Versioning Rules

1. Every `VaultItem` is scoped by `personaId` and starts at `version = 1`.
2. Five categories: `character-sheet` (`sheetTag`), `wardrobe`, `location`, `prop`, `supporting-cast`.
3. **On `updateVaultItem`:**
   - If the reference image changes, **always** create a new `MediaRecord` (WebP <= 1280px, quality 0.82) — **never** overwrite the existing `Blob` in place.
   - If either the image or `promptDescription` changes, increment `version += 1`.
   - Pass the old `mediaId` to `deleteMediaIfUnreferenced()` — never call `db.media.delete()` directly.

## Multi-Take & Immutable Snapshot Contract

1. Each `ActivityShot` maintains `takes?: SavedTake[]` and keeps `selectedTake` synchronized with the take marked `isFinal: true` via `getShotTakes()` / `getFinalShotTake()` (`src/store/helpers.ts`).
2. **On `saveTake`:** Freeze a deep snapshot of `IdentityDNA`, `usedVaultItems[]`, and `keyframeImageId` into `ReferenceSnapshot` using `createReferenceSnapshot()`.
3. **On review (`SavedTakeCard`, `TakeSnapshotModal`):** Read **100% from `take.snapshot`**. Never query live `VaultItem` records when displaying a saved take.

## Local MP4 & Reference-Safe GC

- **Never** store raw MP4 files in `db.media` (IndexedDB).
- Store `localMediaRelativePath` via `src/db/localFolderService.ts` (`FileSystemDirectoryHandle`) plus a lightweight WebP thumbnail from `extractVideoThumbnailFile()`.
- When playing back a take with `localMediaRelativePath` and an attached local folder, stream directly into `<video controls>` and revoke the object URL on cleanup.
- **Garbage Collection:** All deletions must go through `deleteMediaIfUnreferenced()` in `src/db/mediaService.ts`, which checks references across `persona.avatarMediaId`, `vaultItems[].referenceImageId`, `shots[].keyframeImageId`, `shots[].selectedTake`, and every entry in `shots[].takes[]` (including nested `snapshot` items).

## Validation

Run `npm run verify` and confirm `safe-media-gc` and `revoke-object-url` pass with zero violations.
