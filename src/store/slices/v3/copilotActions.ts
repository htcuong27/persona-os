import {
  DEFAULT_COPILOT_SETTINGS,
  SOCIAL_PLATFORMS,
  createEmptyPublishingMap,
} from '../../../constants/persona';
import { db } from '../../../db/database';
import { getTranslations } from '../../../i18n/translations';
import type { Activity, ActivityShot, CopilotRunRecord } from '../../../types/models';
import { mergeCopilotSettingsPatch } from '../../../utils/copilot/settings';
import { createId } from '../../../utils/id';
import { META_COPILOT_SETTINGS, sortActivitiesChronologically } from '../../helpers';
import type { SliceCreator, V3Slice } from '../../types';

type CopilotSlicePart = Pick<
  V3Slice,
  | 'copilotSettings'
  | 'copilotRuns'
  | 'isCopilotGenerating'
  | 'updateCopilotSettings'
  | 'runCopilot'
  | 'applyCopilotSuggestion'
  | 'deleteCopilotRun'
>;

export const createCopilotSlicePart: SliceCreator<CopilotSlicePart> = (set, get) => ({
  copilotSettings: { ...DEFAULT_COPILOT_SETTINGS },
  copilotRuns: [],
  isCopilotGenerating: false,

  updateCopilotSettings: async (patch) => {
    const next = mergeCopilotSettingsPatch(get().copilotSettings, patch, { trim: true });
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
      const { generateCopilotSuggestions } = await import('../../../utils/copilotService');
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

    const tr = getTranslations(get().language);
    get().addToast(tr.v3.toastAppliedSuggestion(activity.title), 'success', {
      label: tr.automation.actions.openStudio,
      onClick: () => {
        get().setCopilotDrawerOpen(false);
        get().openActivityInStudio(activity.id);
      },
    });
    return activity;
  },

  deleteCopilotRun: async (runId) => {
    await db.copilotRuns.delete(runId);
    set((state) => ({
      copilotRuns: state.copilotRuns.filter((r) => r.id !== runId),
    }));
  },
});
