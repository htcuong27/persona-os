import { DEFAULT_CLOUD_SYNC_CONFIG } from '../../../constants/persona';
import { db, switchUserDatabase } from '../../../db/database';
import { getTranslations } from '../../../i18n/translations';
import type { CloudSyncLog } from '../../../types/models';
import { fetchAuthSession, logoutAuthSession } from '../../../utils/authService';
import { createDefaultAutomationSecrets } from '../../../utils/automation/defaults';
import { clearAllSeenFolderFingerprints } from '../../../utils/automation/folderWatcherService';
import { createId } from '../../../utils/id';
import { META_CLOUD_SYNC_CONFIG, META_LAST_SYNCED_AT } from '../../helpers';
import type { SliceCreator, V3Slice } from '../../types';
import { abortActiveAutomation } from '../automationSlice';

type SyncSlicePart = Pick<
  V3Slice,
  | 'cloudSyncConfig'
  | 'cloudSyncStatus'
  | 'lastSyncedAt'
  | 'cloudSyncLogs'
  | 'cloudSyncModalOpen'
  | 'authUser'
  | 'authChecked'
  | 'authOAuthConfigured'
  | 'authWorkerAvailable'
  | 'sessionRevoked'
  | 'checkAuthSession'
  | 'logout'
  | 'handleSessionRevoked'
  | 'enterLocalDevMode'
  | 'setCloudSyncModalOpen'
  | 'updateCloudSyncConfig'
  | 'testCloudSyncConnection'
  | 'pushPersonaToCloud'
  | 'pullPersonaFromCloud'
>;

function appendSyncLog(logs: CloudSyncLog[], next: CloudSyncLog): CloudSyncLog[] {
  return [next, ...logs].slice(0, 15);
}

export const createSyncSlicePart: SliceCreator<SyncSlicePart> = (set, get) => ({
  cloudSyncConfig: { ...DEFAULT_CLOUD_SYNC_CONFIG },
  cloudSyncStatus: 'idle',
  lastSyncedAt: null,
  cloudSyncLogs: [],
  cloudSyncModalOpen: false,

  authUser: null,
  authChecked: false,
  authOAuthConfigured: false,
  authWorkerAvailable: true,
  sessionRevoked: false,

  checkAuthSession: async () => {
    const state = await fetchAuthSession();
    if (state.authenticated && state.user) {
      switchUserDatabase(state.user.id);
      set({
        authUser: state.user,
        authChecked: true,
        authOAuthConfigured: state.oauthConfigured,
        authWorkerAvailable: state.workerAvailable,
        sessionRevoked: false,
      });
      await get().hydrate();
      return;
    }

    set({
      authUser: null,
      authChecked: true,
      authOAuthConfigured: state.oauthConfigured,
      authWorkerAvailable: state.workerAvailable,
      sessionRevoked: state.sessionRevoked,
      isHydrated: true,
    });
  },

  enterLocalDevMode: async () => {
    switchUserDatabase('local-dev');
    set({
      authUser: {
        id: 'local-dev',
        email: 'dev@localhost',
        name: 'Local Developer',
        avatarUrl: null,
        plan: 'free',
      },
      authChecked: true,
      sessionRevoked: false,
      isHydrated: false,
    });
    await get().hydrate();
  },

  logout: async () => {
    abortActiveAutomation();
    clearAllSeenFolderFingerprints();
    await logoutAuthSession();
    switchUserDatabase(null);
    set({
      authUser: null,
      sessionRevoked: false,
      cloudSyncModalOpen: false,
      personas: [],
      activePersonaId: null,
      vaultItems: [],
      activities: [],
      storyArcs: [],
      continuityEntries: [],
      routineTemplates: [],
      copilotRuns: [],
      automationConfig: null,
      automationJobs: [],
      approvalGates: [],
      automationRules: [],
      webhookBridge: null,
      automationSecrets: createDefaultAutomationSecrets(),
      automationLogs: [],
      isAutomationRunning: false,
      isGenesisGenerating: false,
      lastAutopilotCycleAt: null,
      lastAutopilotSummary: null,
      cloudSyncLogs: [],
      cloudSyncStatus: 'idle',
      isHydrated: true,
    });
  },

  handleSessionRevoked: () => {
    const { language } = get();
    set({
      authUser: null,
      sessionRevoked: true,
      cloudSyncModalOpen: false,
      cloudSyncStatus: 'idle',
    });
    get().addToast(getTranslations(language).v3.auth.sessionRevokedToast, 'error');
  },

  setCloudSyncModalOpen: (open) => {
    set({ cloudSyncModalOpen: open });
  },

  updateCloudSyncConfig: async (patch) => {
    const prev = get().cloudSyncConfig;
    const next = { ...prev, ...patch };
    // Switching back to local automatically pauses auto-push
    if (next.mode === 'local') {
      next.autoPushEnabled = false;
    }
    set({ cloudSyncConfig: next });
    await db.meta.put({
      key: META_CLOUD_SYNC_CONFIG,
      value: JSON.stringify(next),
    });
  },

  testCloudSyncConnection: async () => {
    const { language } = get();
    set({ cloudSyncStatus: 'syncing' });
    const { testCloudSyncConnectionApi } = await import('../../../utils/cloudSyncService');
    const result = await testCloudSyncConnectionApi();
    if (result.sessionRevoked) {
      get().handleSessionRevoked();
      return false;
    }
    const log: CloudSyncLog = {
      id: createId('sync'),
      action: 'test',
      status: result.ok ? 'success' : 'error',
      message: result.message,
      timestamp: Date.now(),
    };
    set((state) => ({
      cloudSyncStatus: result.ok ? 'synced' : 'error',
      cloudSyncLogs: appendSyncLog(state.cloudSyncLogs, log),
    }));
    get().addToast(
      result.ok ? getTranslations(language).v3.toastSyncTestSuccess : result.message,
      result.ok ? 'success' : 'error',
    );
    return result.ok;
  },

  pushPersonaToCloud: async (options) => {
    const silent = Boolean(options?.silent);
    const {
      personas,
      activePersonaId,
      vaultItems,
      activities,
      storyArcs,
      continuityEntries,
      routineTemplates,
      teamMembers,
      automationConfig,
      automationRules,
      webhookBridge,
      cloudSyncConfig,
      language,
    } = get();
    if (cloudSyncConfig.mode !== 'remote') return false;
    const persona = personas.find((p) => p.id === activePersonaId);
    if (!persona) return false;

    set({ cloudSyncStatus: 'syncing' });
    try {
      const [{ buildPersonaExportPayload }, { pushPersonaSnapshotApi }] = await Promise.all([
        import('../../../utils/exportImport'),
        import('../../../utils/cloudSyncService'),
      ]);
      const payload = await buildPersonaExportPayload(persona, vaultItems, activities, {
        storyArcs,
        continuityEntries,
        routineTemplates,
        teamMembers,
        automationConfig: automationConfig ?? undefined,
        automationRules,
        webhookBridge: webhookBridge ?? undefined,
        includeMedia: cloudSyncConfig.includeMedia,
      });

      const result = await pushPersonaSnapshotApi(payload);
      if (result.sessionRevoked) {
        get().handleSessionRevoked();
        return false;
      }

      const now = Date.now();
      const log: CloudSyncLog = {
        id: createId('sync'),
        action: 'push',
        status: result.ok ? 'success' : 'error',
        message: result.message,
        timestamp: now,
      };

      if (result.ok) {
        await db.meta.put({ key: META_LAST_SYNCED_AT, value: String(now) });
      }

      set((state) => ({
        cloudSyncStatus: result.ok ? 'synced' : 'error',
        lastSyncedAt: result.ok ? now : state.lastSyncedAt,
        cloudSyncLogs: appendSyncLog(state.cloudSyncLogs, log),
      }));

      if (!silent || !result.ok) {
        get().addToast(
          result.ok ? getTranslations(language).v3.toastSyncPushSuccess : result.message,
          result.ok ? 'success' : 'error',
        );
      }
      return result.ok;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Push failed.';
      set((state) => ({
        cloudSyncStatus: 'error',
        cloudSyncLogs: appendSyncLog(state.cloudSyncLogs, {
          id: createId('sync'),
          action: 'push',
          status: 'error',
          message: msg,
          timestamp: Date.now(),
        }),
      }));
      get().addToast(msg, 'error');
      return false;
    }
  },

  pullPersonaFromCloud: async () => {
    const { cloudSyncConfig, language } = get();
    if (cloudSyncConfig.mode !== 'remote' || cloudSyncConfig.autoPushEnabled) {
      return false;
    }

    set({ cloudSyncStatus: 'syncing' });
    const { pullAllPersonaSnapshotsApi } = await import('../../../utils/cloudSyncService');
    const result = await pullAllPersonaSnapshotsApi();
    const now = Date.now();

    if (result.sessionRevoked) {
      get().handleSessionRevoked();
      return false;
    }

    if (!result.ok || result.payloads.length === 0) {
      set((state) => ({
        cloudSyncStatus: 'error',
        cloudSyncLogs: appendSyncLog(state.cloudSyncLogs, {
          id: createId('sync'),
          action: 'pull',
          status: 'error',
          message: result.message,
          timestamp: now,
        }),
      }));
      get().addToast(result.message, 'error');
      return false;
    }

    try {
      const { preparePersonaImportFromPayload } = await import('../../../utils/exportImport');
      for (const payload of result.payloads) {
        const bundle = await preparePersonaImportFromPayload(payload);
        await get().importPersonaPayload(
          bundle.persona,
          bundle.vaultItems,
          bundle.activities,
          bundle.mediaRecords,
          {
            storyArcs: bundle.storyArcs,
            continuityEntries: bundle.continuityEntries,
            routineTemplates: bundle.routineTemplates,
            teamMembers: bundle.teamMembers,
            automationConfig: bundle.automationConfig,
            automationRules: bundle.automationRules,
            webhookBridge: bundle.webhookBridge,
          },
        );
      }
      await db.meta.put({ key: META_LAST_SYNCED_AT, value: String(now) });
      set((state) => ({
        cloudSyncStatus: 'synced',
        lastSyncedAt: now,
        cloudSyncLogs: appendSyncLog(state.cloudSyncLogs, {
          id: createId('sync'),
          action: 'pull',
          status: 'success',
          message: result.message,
          timestamp: now,
        }),
      }));
      get().addToast(getTranslations(language).v3.toastSyncPullSuccess, 'success');
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pull import failed.';
      set((state) => ({
        cloudSyncStatus: 'error',
        cloudSyncLogs: appendSyncLog(state.cloudSyncLogs, {
          id: createId('sync'),
          action: 'pull',
          status: 'error',
          message: msg,
          timestamp: now,
        }),
      }));
      get().addToast(msg, 'error');
      return false;
    }
  },
});
