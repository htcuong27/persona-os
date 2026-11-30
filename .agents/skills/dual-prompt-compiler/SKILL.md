---
name: dual-prompt-compiler
description: >-
  Add, modify, or debug pure prompt compiler targets in Persona OS Dual Prompt
  Compiler (Flux, Midjourney, Nano Banana, Kling 3.0, Veo 3.1, Runway Gen 4.5,
  Wan/LTX) and per-shot prompt overrides. Use when editing src/utils/compilers/
  or prompt target unions.
---

# Dual Prompt Compiler (Pure Functions)

Compilers in `src/utils/compilers/` translate `CompilerInput` into model-specific
image or video prompts. See [compiler-checklist.md](./references/compiler-checklist.md)
for the target registry and contract details.

## Core Design Constraints

1. **Strict Purity:** Every compiler function must be a pure function taking `CompilerInput` (`personaName`, `identity`, `shot`, `resolvedVaultItems`, `aspectRatio`) and returning `CompiledPromptOutput` (`mode`, `target`, `prompt`, `negativePrompt?`, `hints`).
   - Do **not** read Zustand store, IndexedDB, `Date.now()`, or DOM APIs inside compilers.
2. **Asset Resolution (`src/utils/compilers/helpers.ts`):**
   - Merge `activity.attachedVaultItemIds` + `shot.vaultItemIds` (deduplicated).
   - Resolve `character-sheet` items prioritizing `shot.characterSheetIds` and falling back to `persona.defaultCharacterSheetIds`.
3. **Prompt Overrides:**
   - Respect `shot.promptOverrides[target]`; saving a take freezes whichever prompt is currently active (override if enabled, otherwise compiled output).

## Procedure: Adding a New Compiler Target

1. Add the new target literal to the union in `src/types/models/enums.ts` (`ImagePromptTarget` or `VideoPromptTarget`).
2. Create a pure compiler module under `src/utils/compilers/<target>.ts` (or extend `imagePrompt.ts` for image targets).
3. Register the target in `src/utils/compilers/index.ts`.
4. Add bilingual labels/hints in `src/i18n/{types,vi,en}/studio.ts`.
5. Update any target selector UI in `src/components/studio/` or `src/components/inspector/`.

## Validation

Run `npm run verify` to check exhaustive switch handling (`noFallthroughCasesInSwitch`), strict types, and i18n parity.
