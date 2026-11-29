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
  schemaVersion: 1 | 2 | 3;
  exportedAt: string;
  app: 'PersonaOS';
  persona: Persona;
  vaultItems: VaultItem[];
  activities: Activity[];
  storyArcs?: StoryArc[];
  continuityEntries?: ContinuityEntry[];
  routineTemplates?: RoutineTemplate[];
  teamMembers?: TeamMember[];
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

export type CopilotSuggestionKind = 'daily-plan' | 'episode-script' | 'content-pack';

export interface CopilotSettings {
  provider: CopilotProvider;
  apiKey: string;
  model: string;
  baseUrl?: string;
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

/** V3: Cloud Sync (Local-first + Optional REST/Supabase Adapter) */
export type CloudSyncProvider = 'none' | 'supabase-rest' | 'custom-rest';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface CloudSyncConfig {
  provider: CloudSyncProvider;
  endpointUrl: string;
  apiKey: string;
  tableName: string;
  workspaceKey: string;
  includeMedia: boolean;
}

export interface CloudSyncLog {
  id: string;
  action: 'push' | 'pull' | 'test';
  status: 'success' | 'error';
  message: string;
  timestamp: number;
}
