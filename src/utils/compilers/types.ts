import type {
  AspectRatio,
  Asset,
  CompiledPromptOutput,
  CompilerTarget,
  Shot,
} from '../../types/models';

export interface CompilerInput {
  shot: Shot;
  linkedAssets: Asset[];
  aspectRatio: AspectRatio;
}

export type PromptCompilerFn = (input: CompilerInput) => CompiledPromptOutput;

export interface CompilerMeta {
  target: CompilerTarget;
  label: string;
  shortLabel: string;
  tagline: string;
  supportsNativeAudio: boolean;
  supportsNegativePrompt: boolean;
}
