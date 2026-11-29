import { DEFAULT_CLOUD_SYNC_CONFIG } from '../../../constants/persona';
import { db } from '../../../db/database';
import { getTranslations } from '../../../i18n/translations';
import type { CloudSyncLog } from '../../../types/models';
import { createId } from '../../../utils/id';
import { META_CLOUD_SYNC_CONFIG, META_LAST_SYNCED_AT } from '../../helpers';
import type { SliceCreator, V3Slice } from '../../types';

type SyncSlicePart = Pick<
  V3Slice,
  | 'cloudSyncConfig'
  | 'cloudSyncStatus'
  | 'lastSyncedAt'
  | 'cloudSyncLogs'
  | 'cloudSyncModalOpen'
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

  setCloudSyncModalOpen: (open) => {
    set({ cloudSyncModalOpen: open });
  },

  updateCloudSyncConfig: async (patch) => {
    const next = { ...get().cloudSyncConfig, ...patch };
    set({ cloudSyncConfig: next });
    await db.meta.put({
      key: META_CLOUD_SYNC_CONFIG,
      value: JSON.stringify(next),
    });
  },

  testCloudSyncConnection: async () => {
    const { cloudSyncConfig, language } = get();
    set({ cloudSyncStatus: 'syncing' });
    const { testCloudSyncEndpoint } = await import('../../../utils/cloudSyncService');
    const result = await testCloudSyncEndpoint(cloudSyncConfig);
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
      result.ok
        ? getTranslations(language).v3.toastSyncTestSuccess
        : result.message,
      result.ok ? 'success' : 'error',
    );
    return result.ok;
  },

  pushPersonaToCloud: async () => {
    const {
      personas,
      activePersonaId,
      vaultItems,
      activities,
      storyArcs,
      continuityEntries,
      routineTemplates,
      teamMembers,
      cloudSyncConfig,
      language,
    } = get();
    const persona = personas.find((p) => p.id === activePersonaId);
    if (!persona) return false;

    set({ cloudSyncStatus: 'syncing' });
    try {
      const [{ buildPersonaExportPayload }, { pushSnapshotToCloud }] = await Promise.all([
        import('../../../utils/exportImport'),
        import('../../../utils/cloudSyncService'),
      ]);
      const payload = await buildPersonaExportPayload(persona, vaultItems, activities, {
        storyArcs,
        continuityEntries,
        routineTemplates,
        teamMembers,
        includeMedia: cloudSyncConfig.includeMedia,
      });

      const result = await pushSnapshotToCloud(cloudSyncConfig, payload);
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

      get().addToast(
        result.ok ? getTranslations(language).v3.toastSyncPushSuccess : result.message,
        result.ok ? 'success' : 'error',
      );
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
    set({ cloudSyncStatus: 'syncing' });
    const { pullSnapshotFromCloud } = await import('../../../utils/cloudSyncService');
    const result = await pullSnapshotFromCloud(cloudSyncConfig);
    const now = Date.now();

    if (!result.ok || !result.payload) {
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
      const bundle = await preparePersonaImportFromPayload(result.payload);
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
        },
      );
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
