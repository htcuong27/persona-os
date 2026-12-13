import {
  DEFAULT_CLOUD_SYNC_CONFIG,
  DEFAULT_COPILOT_SETTINGS,
} from '../../../constants/persona';
import { db } from '../../../db/database';
import type {
  Activity,
  ApprovalGateItem,
  AutomationJob,
  AutomationRule,
  AutomationRunLog,
  AutomationSecretStore,
  CloudSyncConfig,
  ContinuityEntry,
  CopilotRunRecord,
  CopilotSettings,
  PersonaAutomationConfig,
  RoutineTemplate,
  StoryArc,
  TeamMember,
  VaultItem,
  WebhookBridgeConfig,
} from '../../../types/models';
import {
  createDefaultAutomationConfig,
  createDefaultAutomationRules,
  createDefaultAutomationSecrets,
  createDefaultWebhookBridge,
} from '../../../utils/automation/defaults';
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GROQ_MODEL,
  DEFAULT_OPENAI_BASE_URL,
  DEFAULT_OPENAI_MODEL,
  normalizeCopilotSettings,
} from '../../../utils/copilot/settings';
import { isRecord } from '../../../utils/exportImport/validators';
import { createId } from '../../../utils/id';
import { sortActivitiesChronologically } from '../../helpers';

export function parseCopilotSettings(raw?: string): CopilotSettings {
  if (!raw) return normalizeCopilotSettings(DEFAULT_COPILOT_SETTINGS);
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return normalizeCopilotSettings(DEFAULT_COPILOT_SETTINGS);
    const provider =
      parsed.provider === 'gemini' ||
      parsed.provider === 'groq' ||
      parsed.provider === 'openai-compatible' ||
      parsed.provider === 'qwen35-local' ||
      parsed.provider === 'qwen4-local' ||
      parsed.provider === 'offline-heuristic'
        ? parsed.provider
        : DEFAULT_COPILOT_SETTINGS.provider;

    const rawConfigs = isRecord(parsed.providerConfigs) ? parsed.providerConfigs : undefined;
    const rawGemini = rawConfigs && isRecord(rawConfigs.gemini) ? rawConfigs.gemini : undefined;
    const rawGroq = rawConfigs && isRecord(rawConfigs.groq) ? rawConfigs.groq : undefined;
    const rawOpenai =
      rawConfigs && isRecord(rawConfigs['openai-compatible'])
        ? rawConfigs['openai-compatible']
        : undefined;

    const legacyApiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey : '';
    const legacyModel = typeof parsed.model === 'string' ? parsed.model : '';
    const legacyBaseUrl = typeof parsed.baseUrl === 'string' ? parsed.baseUrl : '';

    return normalizeCopilotSettings(
      {
        provider,
        apiKey: legacyApiKey,
        model: legacyModel || DEFAULT_GEMINI_MODEL,
        baseUrl: legacyBaseUrl || DEFAULT_OPENAI_BASE_URL,
        providerConfigs: {
          gemini: rawGemini
            ? {
                apiKey: typeof rawGemini.apiKey === 'string' ? rawGemini.apiKey : '',
                model:
                  typeof rawGemini.model === 'string' && rawGemini.model.trim()
                    ? rawGemini.model
                    : DEFAULT_GEMINI_MODEL,
              }
            : provider === 'gemini'
              ? {
                  apiKey: legacyApiKey,
                  model: legacyModel || DEFAULT_GEMINI_MODEL,
                }
              : {
                  apiKey: '',
                  model: DEFAULT_GEMINI_MODEL,
                },
          groq: rawGroq
            ? {
                apiKey: typeof rawGroq.apiKey === 'string' ? rawGroq.apiKey : '',
                model:
                  typeof rawGroq.model === 'string' && rawGroq.model.trim()
                    ? rawGroq.model
                    : DEFAULT_GROQ_MODEL,
              }
            : provider === 'groq'
              ? {
                  apiKey: legacyApiKey,
                  model: legacyModel || DEFAULT_GROQ_MODEL,
                }
              : {
                  apiKey: '',
                  model: DEFAULT_GROQ_MODEL,
                },
          'openai-compatible': rawOpenai
            ? {
                apiKey: typeof rawOpenai.apiKey === 'string' ? rawOpenai.apiKey : '',
                model:
                  typeof rawOpenai.model === 'string' && rawOpenai.model.trim()
                    ? rawOpenai.model
                    : DEFAULT_OPENAI_MODEL,
                baseUrl:
                  typeof rawOpenai.baseUrl === 'string' && rawOpenai.baseUrl.trim()
                    ? rawOpenai.baseUrl
                    : DEFAULT_OPENAI_BASE_URL,
              }
            : provider === 'openai-compatible'
              ? {
                  apiKey: legacyApiKey,
                  model: legacyModel || DEFAULT_OPENAI_MODEL,
                  baseUrl: legacyBaseUrl || DEFAULT_OPENAI_BASE_URL,
                }
              : {
                  apiKey: '',
                  model: DEFAULT_OPENAI_MODEL,
                  baseUrl: DEFAULT_OPENAI_BASE_URL,
                },
        },
      },
      { trim: true },
    );
  } catch {
    return normalizeCopilotSettings(DEFAULT_COPILOT_SETTINGS);
  }
}

export function parseCloudSyncConfig(raw?: string): CloudSyncConfig {
  if (!raw) return { ...DEFAULT_CLOUD_SYNC_CONFIG };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return { ...DEFAULT_CLOUD_SYNC_CONFIG };
    const mode = parsed.mode === 'remote' || parsed.mode === 'local' ? parsed.mode : 'local';
    const rawInterval = Number(parsed.pushIntervalMinutes);
    const pushIntervalMinutes =
      rawInterval === 0 ||
      rawInterval === 5 ||
      rawInterval === 15 ||
      rawInterval === 30 ||
      rawInterval === 60
        ? rawInterval
        : DEFAULT_CLOUD_SYNC_CONFIG.pushIntervalMinutes;
    return {
      mode,
      autoPushEnabled: Boolean(parsed.autoPushEnabled),
      pushIntervalMinutes,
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

export function parseAutomationSecrets(raw?: string): AutomationSecretStore {
  const defaults = createDefaultAutomationSecrets();
  if (!raw) return defaults;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return defaults;
    return {
      falKey: typeof parsed.falKey === 'string' ? parsed.falKey : '',
      replicateToken: typeof parsed.replicateToken === 'string' ? parsed.replicateToken : '',
      customWebhookToken:
        typeof parsed.customWebhookToken === 'string' ? parsed.customWebhookToken : '',
      webhookSigningSecret:
        typeof parsed.webhookSigningSecret === 'string' ? parsed.webhookSigningSecret : '',
      inboundCallbackToken:
        typeof parsed.inboundCallbackToken === 'string' && parsed.inboundCallbackToken.trim()
          ? parsed.inboundCallbackToken
          : defaults.inboundCallbackToken,
    };
  } catch {
    return defaults;
  }
}

export async function loadPersonaWorkspaceData(personaId: string): Promise<{
  vaultItems: VaultItem[];
  activities: Activity[];
  storyArcs: StoryArc[];
  continuityEntries: ContinuityEntry[];
  routineTemplates: RoutineTemplate[];
  copilotRuns: CopilotRunRecord[];
  automationConfig: PersonaAutomationConfig;
  automationJobs: AutomationJob[];
  approvalGates: ApprovalGateItem[];
  automationRules: AutomationRule[];
  webhookBridge: WebhookBridgeConfig;
  automationLogs: AutomationRunLog[];
}> {
  const [
    vaultItems,
    activities,
    storyArcs,
    continuityEntries,
    routineTemplates,
    copilotRuns,
    existingConfig,
    automationJobs,
    approvalGates,
    existingRules,
    existingWebhook,
    automationLogs,
  ] = await Promise.all([
    db.vaultItems.where('personaId').equals(personaId).toArray(),
    db.activities.where('personaId').equals(personaId).toArray(),
    db.storyArcs.where('personaId').equals(personaId).toArray(),
    db.continuityEntries.where('personaId').equals(personaId).toArray(),
    db.routineTemplates.where('personaId').equals(personaId).toArray(),
    db.copilotRuns.where('personaId').equals(personaId).toArray(),
    db.automationConfigs.get(personaId),
    db.automationJobs.where('personaId').equals(personaId).toArray(),
    db.approvalGates.where('personaId').equals(personaId).toArray(),
    db.automationRules.where('personaId').equals(personaId).toArray(),
    db.webhookBridges.get(personaId),
    db.automationLogs.where('personaId').equals(personaId).toArray(),
  ]);

  let automationConfig = existingConfig;
  if (!automationConfig) {
    automationConfig = createDefaultAutomationConfig(personaId);
    await db.automationConfigs.put(automationConfig);
  }

  let automationRules = existingRules;
  if (automationRules.length === 0) {
    automationRules = createDefaultAutomationRules(personaId);
    await db.automationRules.bulkPut(automationRules);
  }

  let webhookBridge = existingWebhook;
  if (!webhookBridge) {
    webhookBridge = createDefaultWebhookBridge(personaId);
    await db.webhookBridges.put(webhookBridge);
  }

  // Recover any automation jobs left stuck in 'running' state after a reload/crash
  const now = Date.now();
  const stuckRunning = automationJobs.filter((j) => j.status === 'running');
  let normalizedJobs = automationJobs;
  if (stuckRunning.length > 0) {
    const recovered: AutomationJob[] = stuckRunning.map((j) => ({
      ...j,
      status: 'failed',
      errorMessage: 'Interrupted by page reload',
      completedAt: now,
      updatedAt: now,
    }));
    await db.automationJobs.bulkPut(recovered);
    const recoveredMap = new Map(recovered.map((j) => [j.id, j]));
    normalizedJobs = automationJobs.map((j) => recoveredMap.get(j.id) ?? j);
  }

  vaultItems.sort((a, b) => b.createdAt - a.createdAt);
  storyArcs.sort((a, b) => b.updatedAt - a.updatedAt);
  continuityEntries.sort((a, b) =>
    b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt - a.createdAt,
  );
  routineTemplates.sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));
  copilotRuns.sort((a, b) => b.createdAt - a.createdAt);
  normalizedJobs.sort((a, b) => b.createdAt - a.createdAt);
  approvalGates.sort((a, b) => b.createdAt - a.createdAt);
  automationLogs.sort((a, b) => b.createdAt - a.createdAt);

  return {
    vaultItems,
    activities: sortActivitiesChronologically(activities),
    storyArcs,
    continuityEntries,
    routineTemplates,
    copilotRuns,
    automationConfig,
    automationJobs: normalizedJobs,
    approvalGates,
    automationRules,
    webhookBridge,
    automationLogs: automationLogs.slice(0, 120),
  };
}
