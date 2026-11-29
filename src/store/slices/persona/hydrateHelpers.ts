import {
  DEFAULT_CLOUD_SYNC_CONFIG,
  DEFAULT_COPILOT_SETTINGS,
} from '../../../constants/persona';
import { db } from '../../../db/database';
import type {
  Activity,
  CloudSyncConfig,
  ContinuityEntry,
  CopilotRunRecord,
  CopilotSettings,
  RoutineTemplate,
  StoryArc,
  TeamMember,
  VaultItem,
} from '../../../types/models';
import { isRecord } from '../../../utils/exportImport/validators';
import { createId } from '../../../utils/id';
import { sortActivitiesChronologically } from '../../helpers';

export function parseCopilotSettings(raw?: string): CopilotSettings {
  if (!raw) return { ...DEFAULT_COPILOT_SETTINGS };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return { ...DEFAULT_COPILOT_SETTINGS };
    const provider =
      parsed.provider === 'gemini' ||
      parsed.provider === 'openai-compatible' ||
      parsed.provider === 'offline-heuristic'
        ? parsed.provider
        : DEFAULT_COPILOT_SETTINGS.provider;
    return {
      provider,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: typeof parsed.model === 'string' ? parsed.model : DEFAULT_COPILOT_SETTINGS.model,
      baseUrl:
        typeof parsed.baseUrl === 'string' ? parsed.baseUrl : DEFAULT_COPILOT_SETTINGS.baseUrl,
    };
  } catch {
    return { ...DEFAULT_COPILOT_SETTINGS };
  }
}

export function parseCloudSyncConfig(raw?: string): CloudSyncConfig {
  if (!raw) return { ...DEFAULT_CLOUD_SYNC_CONFIG };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return { ...DEFAULT_CLOUD_SYNC_CONFIG };
    const provider =
      parsed.provider === 'supabase-rest' ||
      parsed.provider === 'custom-rest' ||
      parsed.provider === 'none'
        ? parsed.provider
        : DEFAULT_CLOUD_SYNC_CONFIG.provider;
    return {
      provider,
      endpointUrl: typeof parsed.endpointUrl === 'string' ? parsed.endpointUrl : '',
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      tableName:
        typeof parsed.tableName === 'string' && parsed.tableName.trim()
          ? parsed.tableName
          : DEFAULT_CLOUD_SYNC_CONFIG.tableName,
      workspaceKey:
        typeof parsed.workspaceKey === 'string' && parsed.workspaceKey.trim()
          ? parsed.workspaceKey
          : DEFAULT_CLOUD_SYNC_CONFIG.workspaceKey,
      includeMedia: Boolean(parsed.includeMedia),
    };
  } catch {
    return { ...DEFAULT_CLOUD_SYNC_CONFIG };
  }
}

export function createDefaultTeamRoster(): TeamMember[] {
  const now = Date.now();
  return [
    {
      id: createId('member'),
      name: 'Founder (Admin)',
      role: 'admin',
      avatarColor: 'indigo',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId('member'),
      name: 'Script Lead',
      role: 'script',
      avatarColor: 'amber',
      isActive: true,
      createdAt: now + 1,
      updatedAt: now + 1,
    },
    {
      id: createId('member'),
      name: 'Gen AI Artist',
      role: 'gen-ai',
      avatarColor: 'sky',
      isActive: true,
      createdAt: now + 2,
      updatedAt: now + 2,
    },
    {
      id: createId('member'),
      name: 'Channel Ops',
      role: 'publisher',
      avatarColor: 'emerald',
      isActive: true,
      createdAt: now + 3,
      updatedAt: now + 3,
    },
  ];
}

export async function loadPersonaWorkspaceData(personaId: string): Promise<{
  vaultItems: VaultItem[];
  activities: Activity[];
  storyArcs: StoryArc[];
  continuityEntries: ContinuityEntry[];
  routineTemplates: RoutineTemplate[];
  copilotRuns: CopilotRunRecord[];
}> {
  const [vaultItems, activities, storyArcs, continuityEntries, routineTemplates, copilotRuns] =
    await Promise.all([
      db.vaultItems.where('personaId').equals(personaId).toArray(),
      db.activities.where('personaId').equals(personaId).toArray(),
      db.storyArcs.where('personaId').equals(personaId).toArray(),
      db.continuityEntries.where('personaId').equals(personaId).toArray(),
      db.routineTemplates.where('personaId').equals(personaId).toArray(),
      db.copilotRuns.where('personaId').equals(personaId).toArray(),
    ]);

  vaultItems.sort((a, b) => b.createdAt - a.createdAt);
  storyArcs.sort((a, b) => b.updatedAt - a.updatedAt);
  continuityEntries.sort((a, b) =>
    b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt - a.createdAt,
  );
  routineTemplates.sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));
  copilotRuns.sort((a, b) => b.createdAt - a.createdAt);

  return {
    vaultItems,
    activities: sortActivitiesChronologically(activities),
    storyArcs,
    continuityEntries,
    routineTemplates,
    copilotRuns,
  };
}
