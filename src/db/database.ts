import Dexie, { type EntityTable } from 'dexie';
import type { MediaRecord, Project } from '../types/models';

export interface MetaRecord {
  key: string;
  value: string;
}

class ShotCraftDatabase extends Dexie {
  projects!: EntityTable<Project, 'id'>;
  media!: EntityTable<MediaRecord, 'id'>;
  meta!: EntityTable<MetaRecord, 'key'>;

  constructor() {
    super('ShotCraftDB');
    this.version(1).stores({
      projects: 'id, updatedAt, createdAt',
      media: 'id, projectId, createdAt',
      meta: 'key',
    });
  }
}

export const db = new ShotCraftDatabase();
