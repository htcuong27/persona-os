import Dexie, { type EntityTable } from 'dexie';
import type {
  Activity,
  ContinuityEntry,
  CopilotRunRecord,
  MediaRecord,
  Persona,
  RoutineTemplate,
  StoryArc,
  TeamMember,
  VaultItem,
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

  constructor() {
    super('PersonaOSDB');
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
  }
}

export const db = new PersonaOSDatabase();
