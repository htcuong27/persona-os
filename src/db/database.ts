import Dexie, { type EntityTable } from 'dexie';
import type {
  Activity,
  ApprovalGateItem,
  AutomationJob,
  AutomationRule,
  AutomationRunLog,
  ContinuityEntry,
  CopilotRunRecord,
  MediaRecord,
  Persona,
  PersonaAutomationConfig,
  RoutineTemplate,
  StoryArc,
  TeamMember,
  VaultItem,
  WebhookBridgeConfig,
} from '../types/models';

export interface MetaRecord {
  key: string;
  value: string;
}

export interface LocalFolderRecord {
  personaId: string;
  folderName: string;
  handle: unknown;
  connectedAt: number;
}

class PersonaOSDatabase extends Dexie {
  personas!: EntityTable<Persona, 'id'>;
  vaultItems!: EntityTable<VaultItem, 'id'>;
  activities!: EntityTable<Activity, 'id'>;
  media!: EntityTable<MediaRecord, 'id'>;
  meta!: EntityTable<MetaRecord, 'key'>;
  storyArcs!: EntityTable<StoryArc, 'id'>;
  continuityEntries!: EntityTable<ContinuityEntry, 'id'>;
  routineTemplates!: EntityTable<RoutineTemplate, 'id'>;
  localFolders!: EntityTable<LocalFolderRecord, 'personaId'>;
  teamMembers!: EntityTable<TeamMember, 'id'>;
  copilotRuns!: EntityTable<CopilotRunRecord, 'id'>;
  automationConfigs!: EntityTable<PersonaAutomationConfig, 'personaId'>;
  automationJobs!: EntityTable<AutomationJob, 'id'>;
  approvalGates!: EntityTable<ApprovalGateItem, 'id'>;
  automationRules!: EntityTable<AutomationRule, 'id'>;
  webhookBridges!: EntityTable<WebhookBridgeConfig, 'personaId'>;
  automationLogs!: EntityTable<AutomationRunLog, 'id'>;

  constructor(name = 'PersonaOSDB') {
    super(name);
    this.version(1).stores({
      personas: 'id, updatedAt, createdAt',
      vaultItems: 'id, personaId, type, [personaId+type], updatedAt',
      activities: 'id, personaId, date, [personaId+date], updatedAt',
      media: 'id, personaId, createdAt',
      meta: 'key',
    });

    this.version(2).stores({
      personas: 'id, updatedAt, createdAt',
      vaultItems: 'id, personaId, type, [personaId+type], updatedAt',
      activities: 'id, personaId, date, storyArcId, [personaId+date], updatedAt',
      media: 'id, personaId, createdAt',
      meta: 'key',
      storyArcs: 'id, personaId, status, updatedAt',
      continuityEntries: 'id, personaId, date, storyArcId, createdAt',
      routineTemplates: 'id, personaId, isActive, updatedAt',
      localFolders: 'personaId',
    });

    this.version(3).stores({
      personas: 'id, updatedAt, createdAt',
      vaultItems: 'id, personaId, type, [personaId+type], updatedAt',
      activities: 'id, personaId, date, storyArcId, [personaId+date], updatedAt',
      media: 'id, personaId, createdAt',
      meta: 'key',
      storyArcs: 'id, personaId, status, updatedAt',
      continuityEntries: 'id, personaId, date, storyArcId, createdAt',
      routineTemplates: 'id, personaId, isActive, updatedAt',
      localFolders: 'personaId',
      teamMembers: 'id, role, isActive, updatedAt',
      copilotRuns: 'id, personaId, createdAt',
    });

    this.version(4).stores({
      personas: 'id, updatedAt, createdAt',
      vaultItems: 'id, personaId, type, [personaId+type], updatedAt',
      activities: 'id, personaId, date, storyArcId, [personaId+date], updatedAt',
      media: 'id, personaId, createdAt',
      meta: 'key',
      storyArcs: 'id, personaId, status, updatedAt',
      continuityEntries: 'id, personaId, date, storyArcId, createdAt',
      routineTemplates: 'id, personaId, isActive, updatedAt',
      localFolders: 'personaId',
      teamMembers: 'id, role, isActive, updatedAt',
      copilotRuns: 'id, personaId, createdAt',
      automationConfigs: 'personaId, updatedAt',
      automationJobs: 'id, personaId, status, [personaId+status], scheduledFor, updatedAt',
      approvalGates: 'id, personaId, status, [personaId+status], activityId, createdAt',
      automationRules: 'id, personaId, trigger, enabled',
      webhookBridges: 'personaId, updatedAt',
      automationLogs: 'id, personaId, createdAt',
    });
  }
}

let activeDbName = 'PersonaOSDB';
export let db = new PersonaOSDatabase(activeDbName);

/**
 * Switch the active IndexedDB instance to isolate each Google account's Studio.
 */
export function switchUserDatabase(userId: string | null): void {
  const safeId = userId ? userId.replace(/[^a-zA-Z0-9_-]/g, '_') : '';
  const nextName = safeId ? `PersonaOSDB_${safeId}` : 'PersonaOSDB';
  if (nextName === activeDbName) return;
  db.close();
  activeDbName = nextName;
  db = new PersonaOSDatabase(nextName);
}
