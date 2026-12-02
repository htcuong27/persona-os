import type {
  CameraAngle,
  CameraMotion,
  LightingStyle,
  ShotRole,
  StoryArcColor,
} from './enums';
import type {
  ContinuityEntry,
  Persona,
  RoutineTemplate,
  StoryArc,
  VaultItem,
} from './persona';
import type {
  AutomationRule,
  PersonaAutomationConfig,
  WebhookBridgeConfig,
} from './automation';
import type { Activity } from './studio';

/** Schema cho file Export / Import Backup JSON (hỗ trợ cả V1, V2 và V3) */
export interface SerializedMedia {
  id: string;
  mimeType: string;
  fileName: string;
  width: number;
  height: number;
  dataUrl: string;
}

export interface PersonaOSExportPayload {
  schemaVersion: 1 | 2 | 3 | 4;
  exportedAt: string;
  app: 'PersonaOS';
  persona: Persona;
  vaultItems: VaultItem[];
  activities: Activity[];
  storyArcs?: StoryArc[];
  continuityEntries?: ContinuityEntry[];
  routineTemplates?: RoutineTemplate[];
  teamMembers?: TeamMember[];
  automationConfig?: PersonaAutomationConfig;
  automationRules?: AutomationRule[];
  webhookBridge?: WebhookBridgeConfig;
  media: SerializedMedia[];
}

/** V3: Phân quyền công đoạn nhóm (Script → Gen AI → Đăng kênh) */
export type TeamRole = 'admin' | 'script' | 'gen-ai' | 'publisher';

export type WorkflowStage = 'script' | 'gen-ai' | 'publishing';

export interface TeamMember {
  id: string;
  name: string;
  email?: string;
  role: TeamRole;
  avatarColor: StoryArcColor;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface StageHandoffLog {
  id: string;
  fromStage: WorkflowStage;
  toStage: WorkflowStage;
  actorName: string;
  actorRole: TeamRole;
  note?: string;
  createdAt: number;
}

/** V3: AI Copilot (BYOK Gemini / OpenAI-compatible + Offline Heuristic) */
export type CopilotProvider = 'offline-heuristic' | 'gemini' | 'openai-compatible';
export type CopilotRemoteProvider = Exclude<CopilotProvider, 'offline-heuristic'>;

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

/** Auth: Google Sign-In + Single Active Session */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  plan: 'free' | 'pro';
}

/** V3: Cloud Sync (Local-first + Remote Hybrid Sync with Scheduled Push) */
export type CloudSyncMode = 'local' | 'remote';

export type PushScheduleIntervalMinutes = 0 | 5 | 15 | 30 | 60;

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface CloudSyncConfig {
  mode: CloudSyncMode;
  autoPushEnabled: boolean;
  pushIntervalMinutes: PushScheduleIntervalMinutes;
  includeMedia: boolean;
}

export interface CloudSyncLog {
  id: string;
  action: 'push' | 'pull' | 'test';
  status: 'success' | 'error';
  message: string;
  timestamp: number;
}
