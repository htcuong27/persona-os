import type { AutomationHelpers } from './runtime';
import { deleteMediaIfUnreferenced } from '../../../db/mediaService';
import { getTranslations } from '../../../i18n/translations';
import { pollLocalFolderForNewTakes } from '../../../utils/automation/folderWatcherService';
let isPollingFolder = false;

export async function pollLocalFolderWatcher(
  ctx: AutomationHelpers,
  options?: { interactive?: boolean },
): Promise<number> {
  const { get, appendLog } = ctx;
  if (isPollingFolder) return 0;
  const state = get();
  const persona = state.personas.find((p) => p.id === state.activePersonaId);
  const config = state.automationConfig;
  if (!persona || !config || !config.autoWatchLocalFolder) return 0;

  isPollingFolder = true;
  try {
    const matches = await pollLocalFolderForNewTakes({
      persona,
      activities: state.activities,
      vaultItems: state.vaultItems,
      markAsFinal: config.autoMarkFirstTakeFinal,
      userId: state.authUser?.id ?? 'local',
      interactive: options?.interactive ?? false,
    });

    let appliedCount = 0;
    for (const m of matches) {
      if (get().activePersonaId !== persona.id) {
        if (m.takeInput.resultThumbnailMediaId) {
          await deleteMediaIfUnreferenced(persona.id, m.takeInput.resultThumbnailMediaId);
        }
        continue;
      }
      await get().saveTake(m.activity.id, m.shot.id, m.takeInput);
      const kind = m.entry.kind === 'video' ? 'render-shot-video' : 'render-shot-image';
      const waiting = get().automationJobs.filter((j) => j.status === 'waiting-file' && j.kind === kind &&
        j.personaId === persona.id && j.activityId === m.activity.id && j.shotId === m.shot.id);
      for (const job of waiting) await ctx.updateJobRecord(job.id, { status: 'succeeded', completedAt: Date.now() });
      await appendLog(
        persona.id,
        m.entry.kind === 'video' ? 'render-shot-video' : 'render-shot-image',
        'success',
        `Auto-Ingested ${m.entry.name}`,
        `Matched to "${m.activity.title}" · Shot ${m.shot.order + 1} with immutable Snapshot.`,
      );
      appliedCount += 1;
    }

    if (appliedCount > 0) {
      get().addToast(
        getTranslations(get().language).automation.toasts.autoWatcherIngested(appliedCount),
        'success',
      );
    }

    return appliedCount;
  } catch (err) {
    if (options?.interactive && err instanceof Error) get().addToast(err.message, 'error');
    return 0;
  } finally {
    isPollingFolder = false;
  }
}
