import type { AutomationRule, PersonaAutomationConfig, WebhookBridgeConfig } from './automation';
import type { ContinuityEntry, Persona, RoutineTemplate, StoryArc, VaultItem } from './persona';
import type { Activity } from './studio';
import type { TeamMember } from './teamWorkflow';

/** Schema JSON backup tương thích với phiên bản 1–4. */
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
