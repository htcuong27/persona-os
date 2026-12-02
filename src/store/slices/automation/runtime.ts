import { db } from '../../../db/database';
import type {
  Activity,
  AutomationJob,
  AutomationJobKind,
  AutomationLogLevel,
  AutomationRunLog,
  PerformanceFeedbackSummary,
  PersonaAutomationConfig,
  SocialPlatform,
} from '../../../types/models';
import { getTodayDateKey } from '../../../utils/automation/defaults';
import { computePerformanceFeedback } from '../../../utils/automation/feedbackAnalyzer';
import { createId } from '../../../utils/id';
import type { PersonaStoreState } from '../../types';

export type StoreSet = (
  partial:
    | PersonaStoreState
    | Partial<PersonaStoreState>
    | ((state: PersonaStoreState) => PersonaStoreState | Partial<PersonaStoreState>),
) => void;
export type StoreGet = () => PersonaStoreState;

export const activeControllers = new Set<AbortController>();
export const jobControllers = new Map<string, AbortController>();

export function abortActiveAutomation(): void {
  for (const controller of activeControllers) {
    controller.abort();
  }
  activeControllers.clear();
  for (const controller of jobControllers.values()) {
    controller.abort();
  }
  jobControllers.clear();
}

export function createTrackedController(jobId?: string): AbortController {
  const controller = new AbortController();
  activeControllers.add(controller);
  if (jobId) {
    jobControllers.set(jobId, controller);
  }
  return controller;
}

export function releaseTrackedController(controller: AbortController, jobId?: string): void {
  activeControllers.delete(controller);
  if (jobId && jobControllers.get(jobId) === controller) {
    jobControllers.delete(jobId);
  }
}

export function createEmptyPublishingMap(): Activity['publishing'] {
  const empty = () => ({ status: 'pending' as const, hook: '', caption: '', hashtags: '' });
  return {
    tiktok: empty(),
    instagram: empty(),
    youtube: empty(),
    facebook: empty(),
  };
}

export function resolvePerformanceFeedback(
  state: PersonaStoreState,
  usePerformanceFeedback: boolean,
): PerformanceFeedbackSummary {
  if (usePerformanceFeedback) {
    return computePerformanceFeedback(state.activities, state.storyArcs, state.vaultItems);
  }
  return {
    totalTrackedPosts: 0,
    topArcIds: [],
    topArcTitles: [],
    topVaultItemIds: [],
    topVaultItemNames: [],
    bestPlatform: null,
    bestTimeSlots: {},
    winningHooks: [],
    promptDirective: '',
  };
}

export interface AutomationHelpers {
  set: StoreSet;
  get: StoreGet;
  appendLog: (
    personaId: string,
    kind: AutomationRunLog['kind'],
    level: AutomationLogLevel,
    title: string,
    detail: string,
    jobId?: string,
  ) => Promise<void>;
  ensureQuotaReset: (config: PersonaAutomationConfig) => Promise<PersonaAutomationConfig>;
  enqueueJobRecord: (params: {
    personaId: string;
    kind: AutomationJobKind;
    title: string;
    priority: number;
    activityId?: string;
    shotId?: string;
    platform?: SocialPlatform;
    payload?: Record<string, unknown>;
  }) => Promise<AutomationJob>;
  updateJobRecord: (jobId: string, patch: Partial<AutomationJob>) => Promise<void>;
}

export function createAutomationHelpers(set: StoreSet, get: StoreGet): AutomationHelpers {
  const appendLog: AutomationHelpers['appendLog'] = async (
    personaId,
    kind,
    level,
    title,
    detail,
    jobId,
  ) => {
    const entry: AutomationRunLog = {
      id: createId('alog'),
      personaId,
      jobId,
      kind,
      level,
      title,
      detail,
      createdAt: Date.now(),
    };
    await db.automationLogs.put(entry);

    const allForPersona = await db.automationLogs
      .where('personaId')
      .equals(personaId)
      .toArray();
    if (allForPersona.length > 120) {
      allForPersona.sort((a, b) => b.createdAt - a.createdAt);
      const excessIds = allForPersona.slice(120).map((item) => item.id);
      await db.automationLogs.bulkDelete(excessIds);
    }

    if (get().activePersonaId === personaId) {
      set((state) => ({
        automationLogs: [entry, ...state.automationLogs].slice(0, 120),
      }));
    }
  };

  const ensureQuotaReset: AutomationHelpers['ensureQuotaReset'] = async (config) => {
    const today = getTodayDateKey();
    if (config.quotaDate === today) return config;
    const resetConfig: PersonaAutomationConfig = {
      ...config,
      quotaDate: today,
      generationsToday: 0,
      updatedAt: Date.now(),
    };
    await db.automationConfigs.put(resetConfig);
    if (get().activePersonaId === config.personaId) {
      set({ automationConfig: resetConfig });
    }
    return resetConfig;
  };

  const enqueueJobRecord: AutomationHelpers['enqueueJobRecord'] = async (params) => {
    const now = Date.now();
    const job: AutomationJob = {
      id: createId('ajob'),
      personaId: params.personaId,
      kind: params.kind,
      status: 'queued',
      priority: params.priority,
      activityId: params.activityId,
      shotId: params.shotId,
      platform: params.platform,
      title: params.title,
      payloadJson: JSON.stringify(params.payload ?? {}),
      attempts: 0,
      maxAttempts: 3,
      scheduledFor: now,
      createdAt: now,
      updatedAt: now,
    };
    await db.automationJobs.put(job);
    if (get().activePersonaId === params.personaId) {
      set((state) => ({
        automationJobs: [job, ...state.automationJobs],
      }));
    }
    return job;
  };

  const updateJobRecord: AutomationHelpers['updateJobRecord'] = async (jobId, patch) => {
    const existing =
      get().automationJobs.find((j) => j.id === jobId) ?? (await db.automationJobs.get(jobId));
    if (!existing) return;
    if (existing.status === 'cancelled' && patch.status && patch.status !== 'cancelled') {
      return;
    }
    const updated: AutomationJob = {
      ...existing,
      ...patch,
      updatedAt: Date.now(),
    };
    await db.automationJobs.put(updated);
    if (get().activePersonaId === updated.personaId) {
      set((state) => ({
        automationJobs: state.automationJobs.map((j) => (j.id === jobId ? updated : j)),
      }));
    }
  };

  return { set, get, appendLog, ensureQuotaReset, enqueueJobRecord, updateJobRecord };
}
