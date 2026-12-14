import { emptyStoryboard, episodeContext, matchesReferenceNumbers } from '../../utils/copilot/episodeContext';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { Activity, ActivityShot } from '../../types/models';
import { autoScriptActivityShots } from '../../utils/automation/autopilotPlanner';
import { computePerformanceFeedback } from '../../utils/automation/feedbackAnalyzer';
import { draftFields, localDraftSettings } from '../../utils/copilot/localDraft';
import { QwenDraft } from '../copilot/QwenDraft';

export function StudioQwenDraft({ activity, shot }: { activity: Activity; shot?: ActivityShot }) {
  const { t, language } = useTranslation();
  const writeShot = shot && !emptyStoryboard(activity);
  const label = writeShot ? t.v3.copilot.shot : t.v3.copilot.script;
  return <QwenDraft key={activity.id + shot?.id} label={label} generate={async (persona) => {
    const state = usePersonaStore.getState();
    if (writeShot) {
      const context = episodeContext(persona, state, activity, shot);
      const fields = await draftFields([
        'Write only the selected shot. Visual action in English and one spoken line in ' + language,
        'Rewrite the SELECTED beat with a fresh camera angle and different wording. Keep the same event and props.',
        context.prompt, activity.title, activity.summary,
        ...activity.shots.map(s => [s.id === shot.id ? 'SELECTED' : 'Context', s.role, s.title, s.action, s.audioDialogue].join(' ')),
      ].join('\n'), ['action', 'audioDialogue'], fields =>
        fields.action !== shot.action.trim() && matchesReferenceNumbers(fields.action + ' ' + fields.audioDialogue, context.names));
      return {
        text: [shot.title, context.names.join(' · '), fields.action, fields.audioDialogue].filter(Boolean).join('\n\n'),
        apply: async () => {
          const current = usePersonaStore.getState().activities.find(a => a.id === activity.id);
          if (current !== activity) throw new Error(t.automation.activityChanged);
          await state.updateShot(activity.id, shot.id, fields);
          state.setStudioSurface('storyboard');
        },
      };
    }
    const { vaultItems, storyArcs, continuityEntries, activities } = state;
    const { shots } = await autoScriptActivityShots({
      activity, persona, vaultItems, storyArcs, continuityEntries, activities, language,
      feedback: computePerformanceFeedback(activities, storyArcs, vaultItems),
      copilotSettings: localDraftSettings,
    });
    return {
      text: shots.map(s => [s.title, s.action, s.audioDialogue].join('\n')).join('\n\n'),
      apply: async () => {
        await state.applyEmptyStoryboard(activity, shots);
        state.setStudioSurface('storyboard');
      },
    };
  }} />;
}
