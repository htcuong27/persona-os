import type { CopilotProvider, CopilotSuggestionKind } from '../../types/models';

export interface CopilotTranslations {
  toastCopilotSuccess: (count: number) => string;
  toastCopilotFailed: string;
  toastAppliedSuggestion: (title: string) => string;
  copilot: {
    heading: string;
    subtitle: string;
    contextLoaded: string;
    contextArcs: (count: number) => string;
    contextMemories: (count: number) => string;
    contextVault: (count: number) => string;
    settingsTitle: string;
    localKeyHint: string;
    qwen35: Record<'available' | 'memory' | 'offline' | 'missing' | 'checking', string>;
    qwen4: Record<'available' | 'memory' | 'offline' | 'missing' | 'checking', string>;
    providers: Record<CopilotProvider, string>;
    providerDescs: Record<CopilotProvider, string>;
    apiKeyLabel: string;
    modelLabel: string;
    baseUrlLabel: string;
    kinds: Record<CopilotSuggestionKind, string>;
    kindDescs: Record<CopilotSuggestionKind, string>;
    promptPlaceholder: string;
    memoryAutoInjectHint: string;
    generateButton: string;
    generating: string;
    emptyTitle: string;
    emptyDesc: string;
    applyButton: string;
    deleteRunTitle: string;
    deleteRunDesc: string;
  };
}
