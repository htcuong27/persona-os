import Dexie, { type EntityTable } from 'dexie';
import type { Activity, MediaRecord, Persona, VaultItem } from '../types/models';

export interface MetaRecord {
  key: string;
  value: string;
}

class PersonaOSDatabase extends Dexie {
  personas!: EntityTable<Persona, 'id'>;
  vaultItems!: EntityTable<VaultItem, 'id'>;
  activities!: EntityTable<Activity, 'id'>;
  media!: EntityTable<MediaRecord, 'id'>;
  meta!: EntityTable<MetaRecord, 'key'>;

  constructor() {
    super('PersonaOSDB');
    this.version(1).stores({
      personas: 'id, updatedAt, createdAt',
      vaultItems: 'id, personaId, type, [personaId+type], updatedAt',
      activities: 'id, personaId, date, [personaId+date], updatedAt',
      media: 'id, personaId, createdAt',
      meta: 'key',
    });
  }
}

export const db = new PersonaOSDatabase();
