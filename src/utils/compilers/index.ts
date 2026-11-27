import type { CompiledPromptOutput, CompilerTarget } from '../../types/models';
import { compileKlingPrompt } from './kling';
import { compileRunwayPrompt } from './runway';
import type { CompilerInput, CompilerMeta, PromptCompilerFn } from './types';
import { compileVeoPrompt } from './veo';
import { compileWanLtxPrompt } from './wanLtx';

export const COMPILER_METADATA: Record<CompilerTarget, CompilerMeta> = {
  'veo-3.1': {
    target: 'veo-3.1',
    label: 'Veo 3.1',
    shortLabel: 'Veo 3.1',
    tagline: 'Cinematic prose + native audio & dialogue',
    supportsNativeAudio: true,
    supportsNegativePrompt: false,
  },
  'kling-3.0': {
    target: 'kling-3.0',
    label: 'Kling 3.0',
    shortLabel: 'Kling 3.0',
    tagline: 'Structured physics, camera control & negative prompt',
    supportsNativeAudio: false,
    supportsNegativePrompt: true,
  },
  'runway-gen-4.5': {
    target: 'runway-gen-4.5',
    label: 'Runway Gen-4.5',
    shortLabel: 'Runway 4.5',
    tagline: 'Concise motion-first prompt for I2V continuity',
    supportsNativeAudio: false,
    supportsNegativePrompt: false,
  },
  'wan-ltx': {
    target: 'wan-ltx',
    label: 'Wan 2.2 / LTX-2.5',
    shortLabel: 'Wan / LTX',
    tagline: 'Detailed open-weight positive + negative prompts',
    supportsNativeAudio: false,
    supportsNegativePrompt: true,
  },
};

const COMPILER_REGISTRY: Record<CompilerTarget, PromptCompilerFn> = {
  'veo-3.1': compileVeoPrompt,
  'kling-3.0': compileKlingPrompt,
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
