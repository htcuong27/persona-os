# Dual Prompt Compiler Reference

## Existing Targets

| Mode | Target ID | Source File | Default |
|---|---|---|---|
| `image` | `flux` | `src/utils/compilers/imagePrompt.ts` | Yes |
| `image` | `midjourney` | `src/utils/compilers/imagePrompt.ts` | No |
| `image` | `nano-banana` | `src/utils/compilers/imagePrompt.ts` | No |
| `video` | `kling-3.0` | `src/utils/compilers/kling.ts` | Yes |
| `video` | `veo-3.1` | `src/utils/compilers/veo.ts` | No |
| `video` | `runway-gen-4.5` | `src/utils/compilers/runway.ts` | No |
| `video` | `wan-ltx` | `src/utils/compilers/wanLtx.ts` | No |

## Contract Files

- Types: `src/utils/compilers/types.ts` (`CompilerInput`, `CompiledPromptOutput`)
- Registry: `src/utils/compilers/index.ts`
- Asset merging: `src/utils/compilers/helpers.ts`
- Target unions: `src/types/models/enums.ts`
- UI translations: `src/i18n/{types,vi,en}/studio.ts`
