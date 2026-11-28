import {
  DEFAULT_CLOUD_SYNC_CONFIG,
  DEFAULT_COPILOT_SETTINGS,
  SOCIAL_PLATFORMS,
  createEmptyPublishingMap,
} from '../../constants/persona';
import { db } from '../../db/database';
import { getTranslations } from '../../i18n/translations';
import type {
  Activity,
  ActivityShot,
  CloudSyncLog,
  CopilotRunRecord,
  StageHandoffLog,
  TeamMember,
} from '../../types/models';
import { createId } from '../../utils/id';
import {
  canRoleOperateStage,
  getActivityWorkflowStage,
  getDefaultStatusForStage,
} from '../../utils/permissions';
import {
  META_ACTIVE_MEMBER,
  META_CLOUD_SYNC_CONFIG,
  META_COPILOT_SETTINGS,
  META_LAST_SYNCED_AT,
  sortActivitiesChronologically,
} from '../helpers';
import type { SliceCreator, V3Slice } from '../types';

function appendSyncLog(logs: CloudSyncLog[], next: CloudSyncLog): CloudSyncLog[] {
  return [next, ...logs].slice(0, 15);
}

export const createV3Slice: SliceCreator<V3Slice> = (set, get) => ({
  teamMembers: [],
  activeMemberId: null,
  copilotSettings: { ...DEFAULT_COPILOT_SETTINGS },
  copilotRuns: [],
  isCopilotGenerating: false,
  cloudSyncConfig: { ...DEFAULT_CLOUD_SYNC_CONFIG },
  cloudSyncStatus: 'idle',
  lastSyncedAt: null,
  cloudSyncLogs: [],
  cloudSyncModalOpen: false,

  setCloudSyncModalOpen: (open) => {
    set({ cloudSyncModalOpen: open });
  },

  setActiveMember: async (memberId) => {
    const member = get().teamMembers.find((m) => m.id === memberId);
    if (!member) return;
    set({ activeMemberId: memberId });
    await db.meta.put({ key: META_ACTIVE_MEMBER, value: memberId });
    get().addToast(getTranslations(get().language).v3.toastSwitchedRole(member.name), 'info');
  },

  addTeamMember: async (input) => {
    const trimmedName = input.name.trim();
    if (!trimmedName) return;
    const now = Date.now();
    const member: TeamMember = {
      id: createId('member'),
      name: trimmedName,
      email: input.email?.trim() || undefined,
      role: input.role,
      avatarColor: input.avatarColor,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    await db.teamMembers.put(member);
    const shouldSetActive = !get().activeMemberId;
    if (shouldSetActive) {
      await db.meta.put({ key: META_ACTIVE_MEMBER, value: member.id });
    }

    set((state) => ({
      teamMembers: [...state.teamMembers, member],
      activeMemberId: shouldSetActive ? member.id : state.activeMemberId,
    }));

    get().addToast(getTranslations(get().language).v3.toastAddedMember(member.name), 'success');
  },

  updateTeamMember: async (memberId, patch) => {
    const existing = get().teamMembers.find((m) => m.id === memberId);
    if (!existing) return;

    const updated: TeamMember = {
      ...existing,
      ...patch,
      name: patch.name !== undefined ? patch.name.trim() || existing.name : existing.name,
      email: patch.email !== undefined ? patch.email.trim() || undefined : existing.email,
      updatedAt: Date.now(),
    };

    await db.teamMembers.put(updated);
    set((state) => ({
      teamMembers: state.teamMembers.map((m) => (m.id === memberId ? updated : m)),
    }));
  },

  deleteTeamMember: async (memberId) => {
    const target = get().teamMembers.find((m) => m.id === memberId);
    if (!target) return;

    await db.teamMembers.delete(memberId);
    const remaining = get().teamMembers.filter((m) => m.id !== memberId);
    const nextActiveId =
      get().activeMemberId === memberId ? (remaining[0]?.id ?? null) : get().activeMemberId;

    if (nextActiveId) {
      await db.meta.put({ key: META_ACTIVE_MEMBER, value: nextActiveId });
    } else {
      await db.meta.delete(META_ACTIVE_MEMBER);
    }

    set({
      teamMembers: remaining,
      activeMemberId: nextActiveId,
    });

    get().addToast(getTranslations(get().language).v3.toastDeletedMember(target.name), 'info');
  },

  assignActivityStageOwner: async (activityId, stage, memberId) => {
    const existing = get().activities.find((a) => a.id === activityId);
    if (!existing) return;

    const nextAssignees = { ...(existing.stageAssignees ?? {}) };
    if (memberId) {
      nextAssignees[stage] = memberId;
    } else {
      delete nextAssignees[stage];
    }

    await get().updateActivity(activityId, { stageAssignees: nextAssignees });
  },

  handoffActivityStage: async (activityId, toStage, note) => {
    const { activities, teamMembers, activeMemberId, language } = get();
    const existing = activities.find((a) => a.id === activityId);
    if (!existing) return false;

    const fromStage = getActivityWorkflowStage(existing);
    if (fromStage === toStage) return false;

    const activeMember = teamMembers.find((m) => m.id === activeMemberId);
    const activeRole = activeMember?.role ?? 'admin';
    const t = getTranslations(language);

    if (!canRoleOperateStage(activeRole, fromStage)) {
      get().addToast(t.v3.toastPermissionDenied, 'error');
      return false;
    }

    const logEntry: StageHandoffLog = {
      id: createId('handoff'),
      fromStage,
      toStage,
      actorName: activeMember?.name ?? 'Admin',
      actorRole: activeRole,
      note: note?.trim() || undefined,
      createdAt: Date.now(),
    };

    const nextStatus = getDefaultStatusForStage(toStage);
    await get().updateActivity(activityId, {
      workflowStage: toStage,
      productionStatus: nextStatus,
      handoffLogs: [logEntry, ...(existing.handoffLogs ?? [])],
    });

    get().addToast(
      t.v3.toastHandoffSuccess(existing.title, t.v3.stages[toStage]),
      'success',
    );
    return true;
  },

  updateCopilotSettings: async (patch) => {
    const next = { ...get().copilotSettings, ...patch };
    set({ copilotSettings: next });
    await db.meta.put({
      key: META_COPILOT_SETTINGS,
      value: JSON.stringify(next),
    });
  },

  runCopilot: async (kind, promptInput) => {
    const {
      personas,
      activePersonaId,
      vaultItems,
      storyArcs,
      continuityEntries,
      activities,
      selectedDate,
      language,
      copilotSettings,
    } = get();
    const persona = personas.find((p) => p.id === activePersonaId);
    if (!persona) return null;

    set({ isCopilotGenerating: true });
    try {
      const { generateCopilotSuggestions } = await import('../../utils/copilotService');
      const result = await generateCopilotSuggestions(copilotSettings, kind, promptInput, {
        persona,
        vaultItems,
        storyArcs,
        continuityEntries,
        activities,
        selectedDate,
        language,
      });

      const record: CopilotRunRecord = {
        id: createId('copilot'),
        personaId: persona.id,
        kind,
        promptInput: promptInput.trim(),
        provider: copilotSettings.provider,
        summary: result.summary,
        suggestions: result.suggestions,
        createdAt: Date.now(),
      };

      await db.copilotRuns.put(record);
      set((state) => ({
        copilotRuns: [record, ...state.copilotRuns],
        isCopilotGenerating: false,
      }));

      get().addToast(
        getTranslations(language).v3.toastCopilotSuccess(result.suggestions.length),
        'success',
      );
      return record;
    } catch (err) {
      set({ isCopilotGenerating: false });
      get().addToast(
        err instanceof Error ? err.message : getTranslations(language).v3.toastCopilotFailed,
        'error',
      );
      return null;
    }
  },

  applyCopilotSuggestion: async (suggestion) => {
    const personaId = get().activePersonaId;
    if (!personaId) return null;

    const now = Date.now();
    const shots: ActivityShot[] =
      suggestion.shots.length > 0
        ? suggestion.shots.map((s, index) => ({
            id: createId('shot'),
            order: index,
            role: s.role,
            title: s.title,
            durationSec: s.durationSec,
            characterSheetIds: [],
            vaultItemIds: [],
            cameraAngle: s.cameraAngle,
            cameraMotion: s.cameraMotion,
            lighting: s.lighting,
            action: s.action,
            audioDialogue: s.audioDialogue,
            promptOverrides: {},
            takes: [],
            createdAt: now,
            updatedAt: now,
          }))
        : [
            {
              id: createId('shot'),
              order: 0,
              role: 'hook',
              title: getTranslations(get().language).studio.defaultHookShotTitle,
              durationSec: 4,
              characterSheetIds: [],
              vaultItemIds: [],
              cameraAngle: 'eye-level',
              cameraMotion: 'handheld',
              lighting: 'natural-daylight',
              action: '',
              audioDialogue: '',
              promptOverrides: {},
              takes: [],
              createdAt: now,
              updatedAt: now,
            },
          ];

    const publishing = createEmptyPublishingMap();
    for (const platform of SOCIAL_PLATFORMS) {
      publishing[platform] = {
        ...publishing[platform],
        hook: suggestion.hook,
        caption: suggestion.caption,
        hashtags: suggestion.hashtags,
      };
    }

    const activity: Activity = {
      id: createId('act'),
      personaId,
      date: suggestion.date,
      timeSlot: suggestion.timeSlot || '09:00',
      title: suggestion.title,
      summary: suggestion.summary || undefined,
      storyArcId: suggestion.storyArcId || undefined,
      workflowStage: 'script',
      productionStatus: 'storyboarding',
      aspectRatio: '9:16',
      attachedVaultItemIds: suggestion.attachedVaultItemIds,
      continuityNote: suggestion.continuityNote,
      shots,
      publishing,
      createdAt: now,
      updatedAt: now,
    };

    await db.activities.put(activity);
    set((state) => ({
      activities: sortActivitiesChronologically([...state.activities, activity]),
      activeActivityId: activity.id,
      selectedShotId: shots[0]?.id ?? null,
    }));

    get().addToast(
      getTranslations(get().language).v3.toastAppliedSuggestion(activity.title),
      'success',
    );
    return activity;
  },

  deleteCopilotRun: async (runId) => {
    await db.copilotRuns.delete(runId);
    set((state) => ({
      copilotRuns: state.copilotRuns.filter((r) => r.id !== runId),
    }));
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
    const { testCloudSyncEndpoint } = await import('../../utils/cloudSyncService');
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
        import('../../utils/exportImport'),
        import('../../utils/cloudSyncService'),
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
    const { pullSnapshotFromCloud } = await import('../../utils/cloudSyncService');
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
      const { preparePersonaImportFromPayload } = await import('../../utils/exportImport');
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
