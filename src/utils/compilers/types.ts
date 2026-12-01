import type {
  ActivityShot,
  AspectRatio,
  CompiledPromptOutput,
  CompilerMode,
  CompilerTarget,
  IdentityDNA,
  VaultItem,
} from '../../types/models';

export interface CompilerInput {
  personaName: string;
  identity: IdentityDNA;
  shot: ActivityShot;
  resolvedVaultItems: VaultItem[];
  aspectRatio: AspectRatio;
  includeRefTags?: boolean;
}

export type PromptCompilerFn = (input: CompilerInput) => CompiledPromptOutput;

export interface CompilerMeta {
  mode: CompilerMode;
  target: CompilerTarget;
  label: string;
  shortLabel: string;
  supportsNativeAudio: boolean;
  supportsNegativePrompt: boolean;
}
