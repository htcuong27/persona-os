import type { CameraAngle, CameraMotion, LightingStyle, ShotRole } from './enums';

export type CopilotProvider = 'offline-heuristic' | 'qwen35-local' | 'qwen4-local' | 'gemini' | 'groq' | 'openai-compatible';
export type CopilotRemoteProvider = Exclude<CopilotProvider, 'offline-heuristic' | 'qwen35-local' | 'qwen4-local'>;

export interface CopilotProviderCredentials {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export type CopilotSuggestionKind = 'daily-plan' | 'episode-script' | 'content-pack';

export interface CopilotSettings {
  provider: CopilotProvider;
  apiKey: string;
  model: string;
  baseUrl?: string;
  providerConfigs?: Partial<Record<CopilotRemoteProvider, CopilotProviderCredentials>>;
}

export interface CopilotGeneratedShot {
  role: ShotRole;
  title: string;
  durationSec: number;
  cameraAngle: CameraAngle;
  cameraMotion: CameraMotion;
  lighting: LightingStyle;
  action: string;
  audioDialogue: string;
}

export interface CopilotActivitySuggestion {
  id: string;
  date: string;
  timeSlot: string;
  title: string;
  summary: string;
  storyArcId?: string;
  attachedVaultItemIds: string[];
  continuityNote: string;
  shots: CopilotGeneratedShot[];
  hook: string;
  caption: string;
  hashtags: string;
}

export interface CopilotRunRecord {
  id: string;
  personaId: string;
  kind: CopilotSuggestionKind;
  promptInput: string;
  provider: CopilotProvider;
  summary: string;
  suggestions: CopilotActivitySuggestion[];
  createdAt: number;
}
