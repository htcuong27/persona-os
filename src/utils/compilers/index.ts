import type { CompiledPromptOutput, CompilerTarget } from '../../types/models';
import {
  compileFluxImagePrompt,
  compileMidjourneyImagePrompt,
  compileNanoBananaImagePrompt,
} from './imagePrompt';
import { compileKlingPrompt } from './kling';
import { compileRunwayPrompt } from './runway';
import type { CompilerInput, CompilerMeta, PromptCompilerFn } from './types';
import { compileVeoPrompt } from './veo';
import { compileWanLtxPrompt } from './wanLtx';

export const COMPILER_METADATA: Record<CompilerTarget, CompilerMeta> = {
  flux: {
    mode: 'image',
    target: 'flux',
    label: 'Flux (Image)',
    shortLabel: 'Flux',
    supportsNativeAudio: false,
    supportsNegativePrompt: true,
  },
  midjourney: {
    mode: 'image',
    target: 'midjourney',
    label: 'Midjourney',
    shortLabel: 'Midjourney',
    supportsNativeAudio: false,
    supportsNegativePrompt: false,
  },
  'nano-banana': {
    mode: 'image',
    target: 'nano-banana',
    label: 'Nano Banana',
    shortLabel: 'Nano Banana',
    supportsNativeAudio: false,
    supportsNegativePrompt: true,
  },
  'kling-3.0': {
    mode: 'video',
    target: 'kling-3.0',
    label: 'Kling 3.0 (Video)',
    shortLabel: 'Kling 3.0',
    supportsNativeAudio: false,
    supportsNegativePrompt: true,
  },
  'veo-3.1': {
    mode: 'video',
    target: 'veo-3.1',
    label: 'Veo 3.1',
    shortLabel: 'Veo 3.1',
    supportsNativeAudio: true,
    supportsNegativePrompt: false,
  },
  'runway-gen-4.5': {
    mode: 'video',
    target: 'runway-gen-4.5',
    label: 'Runway Gen-4.5',
    shortLabel: 'Runway 4.5',
    supportsNativeAudio: false,
    supportsNegativePrompt: false,
  },
  'wan-ltx': {
    mode: 'video',
    target: 'wan-ltx',
    label: 'Wan 2.2 / LTX-2.5',
    shortLabel: 'Wan / LTX',
    supportsNativeAudio: false,
    supportsNegativePrompt: true,
  },
};

const COMPILER_REGISTRY: Record<CompilerTarget, PromptCompilerFn> = {
  flux: compileFluxImagePrompt,
  midjourney: compileMidjourneyImagePrompt,
  'nano-banana': compileNanoBananaImagePrompt,
  'kling-3.0': compileKlingPrompt,
  'veo-3.1': compileVeoPrompt,
  'runway-gen-4.5': compileRunwayPrompt,
  'wan-ltx': compileWanLtxPrompt,
};

export function compileShotPrompt(
  target: CompilerTarget,
  input: CompilerInput,
): CompiledPromptOutput {
  return COMPILER_REGISTRY[target](input);
}

export type { CompilerInput, CompilerMeta, PromptCompilerFn } from './types';
