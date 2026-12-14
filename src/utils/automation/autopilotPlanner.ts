import { episodeContext, includesNames } from '../copilot/episodeContext';
import type {
  Activity,
  ActivityShot,
  ContinuityEntry,
  CopilotGeneratedShot,
  CopilotSettings,
  Language,
  PerformanceFeedbackSummary,
  Persona,
  RoutineTemplate,
  StoryArc,
  VaultItem,
} from '../../types/models';
import { createId } from '../id';
import { addDaysToDateKey, getTodayDateKey, getWeekdayFromDateKey } from './defaults';

export interface RollingHorizonPlanResult {
  routineActivitiesToCreate: Array<{
    date: string;
    timeSlot: string;
    title: string;
    summary?: string;
    storyArcId?: string;
    routineTemplateId: string;
    aspectRatio: RoutineTemplate['aspectRatio'];
    attachedVaultItemIds: string[];
  }>;
  aiActivitiesToCreate: Array<{
    date: string;
    timeSlot: string;
    title: string;
    summary: string;
    storyArcId?: string;
    attachedVaultItemIds: string[];
    continuityNote: string;
    shots: ActivityShot[];
    hook: string;
    caption: string;
    hashtags: string;
  }>;
}

export function convertCopilotShotsToActivityShots(
  generated: CopilotGeneratedShot[],
): ActivityShot[] {
  const now = Date.now();
  return generated.map((shot, idx) => ({
    id: createId('shot'),
    order: idx,
    role: shot.role,
    title: shot.title,
    durationSec: shot.durationSec,
    characterSheetIds: [],
    vaultItemIds: [],
    cameraAngle: shot.cameraAngle,
    cameraMotion: shot.cameraMotion,
    lighting: shot.lighting,
    action: shot.action,
    audioDialogue: shot.audioDialogue,
    promptOverrides: {},
    takes: [],
    createdAt: now + idx,
    updatedAt: now + idx,
  }));
}

function completeStoryboard(shots: CopilotGeneratedShot[]) {
  return shots.length === 4 && ['hook', 'body', 'twist', 'cta'].every(
    (role, index) => shots[index].role === role && shots[index].action.trim(),
  );
}

export async function planRollingHorizon(params: {
  persona: Persona;
  lookaheadDays: number;
  autoApplyRoutines: boolean;
  existingActivities: Activity[];
  routineTemplates: RoutineTemplate[];
  storyArcs: StoryArc[];
  continuityEntries: ContinuityEntry[];
  vaultItems: VaultItem[];
  feedback: PerformanceFeedbackSummary;
  copilotSettings: CopilotSettings;
  language?: Language;
}): Promise<RollingHorizonPlanResult> {
  const {
    persona,
    lookaheadDays,
    autoApplyRoutines,
    existingActivities,
    routineTemplates,
    storyArcs,
    continuityEntries,
    vaultItems,
    feedback,
    copilotSettings,
    language = 'vi',
  } = params;

  const today = getTodayDateKey();
  const horizonDates: string[] = [];
  for (let i = 0; i < Math.max(1, Math.min(14, lookaheadDays)); i += 1) {
    horizonDates.push(addDaysToDateKey(today, i));
  }

  const routineActivitiesToCreate: RollingHorizonPlanResult['routineActivitiesToCreate'] = [];
  const occupiedDates = new Set<string>(existingActivities.map((a) => a.date));

  if (autoApplyRoutines) {
    const activeRoutines = routineTemplates.filter((r) => r.isActive);
    for (const dateKey of horizonDates) {
      const weekday = getWeekdayFromDateKey(dateKey);
      for (const tpl of activeRoutines) {
        if (!tpl.weekdays.includes(weekday)) continue;
        const alreadyExists = existingActivities.some(
          (a) => a.date === dateKey && a.routineTemplateId === tpl.id,
        );
        if (alreadyExists) continue;

        const mergedVault =
          tpl.attachedVaultItemIds.length > 0
            ? [...tpl.attachedVaultItemIds]
            : feedback.topVaultItemIds.slice(0, 2);

        routineActivitiesToCreate.push({
          date: dateKey,
          timeSlot: tpl.timeSlot,
          title: tpl.title,
          summary: tpl.summary,
          storyArcId: tpl.storyArcId ?? feedback.topArcIds[0],
          routineTemplateId: tpl.id,
          aspectRatio: tpl.aspectRatio,
          attachedVaultItemIds: mergedVault,
        });
        occupiedDates.add(dateKey);
      }
    }
  }

  // Fill up to 2 completely empty upcoming dates with AI-planned episodes
  const emptyDates = horizonDates.filter((d) => !occupiedDates.has(d)).slice(0, 2);
  const aiActivitiesToCreate: RollingHorizonPlanResult['aiActivitiesToCreate'] = [];

  if (emptyDates.length > 0) {
    const promptInput = [
      `Auto-plan engaging 9:16 episodes for dates: ${emptyDates.join(', ')}.`,
      feedback.promptDirective,
    ].join(' ');

    const { generateCopilotSuggestions } = await import('../copilotService');
    const run = await generateCopilotSuggestions(copilotSettings, 'daily-plan', promptInput, {
      persona,
      vaultItems,
      storyArcs,
      continuityEntries,
      activities: existingActivities,
      selectedDate: emptyDates[0] ?? today,
      ideasOnly: copilotSettings.provider.endsWith('-local'),
      language,
    });

    run.suggestions.slice(0, emptyDates.length).forEach((s, idx) => {
      const targetDate = emptyDates[idx] ?? s.date;
      const attachedVault =
        s.attachedVaultItemIds.length > 0
          ? s.attachedVaultItemIds
          : feedback.topVaultItemIds.slice(0, 2);
      aiActivitiesToCreate.push({
        date: targetDate,
        timeSlot: s.timeSlot || '19:00',
        title: s.title,
        summary: s.summary,
        storyArcId: s.storyArcId ?? feedback.topArcIds[0],
        attachedVaultItemIds: attachedVault,
        continuityNote: s.continuityNote,
        // Incomplete drafts must enter the normal auto-script queue before rendering.
        shots: completeStoryboard(s.shots) ? convertCopilotShotsToActivityShots(s.shots) : [],
        hook: s.hook,
        caption: s.caption,
        hashtags: s.hashtags,
      });
    });
  }

  return { routineActivitiesToCreate, aiActivitiesToCreate };
}

export async function autoScriptActivityShots(params: {
  activity: Activity;
  persona: Persona;
  vaultItems: VaultItem[];
  storyArcs: StoryArc[];
  continuityEntries: ContinuityEntry[];
  activities: Activity[];
  feedback: PerformanceFeedbackSummary;
  copilotSettings: CopilotSettings;
  language?: Language;
}): Promise<{
  shots: ActivityShot[];
  suggestedVaultIds: string[];
  continuityNote: string;
}> {
  const {
    activity,
    persona,
    vaultItems,
    storyArcs,
    continuityEntries,
    activities,
    feedback,
    copilotSettings,
    language = 'vi',
  } = params;

  const local = copilotSettings.provider.endsWith('-local');
  const context = episodeContext(persona, params, activity);
  const promptInput = [
    `Write a 4-shot 9:16 storyboard (hook, body, twist, cta) for episode: "${activity.title}".`,
    activity.summary ? `Context: ${activity.summary}` : '',
    local ? context.prompt : feedback.promptDirective,
  ]
    .filter(Boolean)
    .join(' ');

  const { generateCopilotSuggestions } = await import('../copilotService');
  const generate = (input: string) => generateCopilotSuggestions(copilotSettings, 'episode-script', input, {
    persona, vaultItems, storyArcs, continuityEntries, activities, selectedDate: activity.date, language,
  });
  const valid = (shots: CopilotGeneratedShot[]) => completeStoryboard(shots) && (!local ||
    includesNames(shots.map(s => s.action).join(' '), context.names));
  let first = (await generate(promptInput)).suggestions[0];
  if (copilotSettings.provider !== 'offline-heuristic' && (!first || !valid(first.shots))) {
    first = (await generate(promptInput + ' Exactly four actions in order: hook, body, twist, cta. Copy each reference name literally in action.')).suggestions[0];
    if (!first || !valid(first.shots)) throw new Error(local ? 'Qwen local: inconsistent' : 'Incomplete storyboard: hook, body, twist, cta');
  }
  if (!first || first.shots.length === 0) {
    const fallbackShots: CopilotGeneratedShot[] = [
      {
        role: 'hook',
        title: '3s Visual Hook',
        durationSec: 3,
        cameraAngle: 'close-up',
        cameraMotion: 'handheld',
        lighting: 'natural-daylight',
        action: `${persona.name} starts "${activity.title}" with an immediate relatable visual moment.`,
        audioDialogue: `POV: ${activity.title} — wait for the small detail at the end.`,
      },
      {
        role: 'body',
        title: 'Main Story Beat',
        durationSec: 6,
        cameraAngle: 'medium-shot',
        cameraMotion: 'tracking',
        lighting: 'golden-hour',
        action: `${persona.name} walks through the core routine naturally in 9:16 vertical framing.`,
        audioDialogue: 'Here is how I actually keep this habit effortless every day.',
      },
      {
        role: 'twist',
        title: 'Unexpected Detail',
        durationSec: 4,
        cameraAngle: 'over-the-shoulder',
        cameraMotion: 'dolly-in',
        lighting: 'natural-daylight',
        action: 'Close reveal of the key prop or humorous behind-the-scenes moment.',
        audioDialogue: 'Honestly this one tiny switch changed the whole vibe.',
      },
      {
        role: 'cta',
        title: 'Warm Sign-Off & CTA',
        durationSec: 3,
        cameraAngle: 'eye-level',
        cameraMotion: 'static',
        lighting: 'golden-hour',
        action: `${persona.name} smiles warmly to camera and gestures toward the comment section.`,
        audioDialogue: 'Save this for tomorrow and tell me if you want part 2!',
      },
    ];
    return {
      shots: convertCopilotShotsToActivityShots(fallbackShots),
      suggestedVaultIds:
        activity.attachedVaultItemIds.length > 0
          ? activity.attachedVaultItemIds
          : feedback.topVaultItemIds.slice(0, 2),
      continuityNote:
        activity.continuityNote || `Completed episode "${activity.title}" on ${activity.date}.`,
    };
  }

  return {
    shots: convertCopilotShotsToActivityShots(first.shots),
    suggestedVaultIds:
      activity.attachedVaultItemIds.length > 0
        ? activity.attachedVaultItemIds
        : first.attachedVaultItemIds,
    continuityNote: activity.continuityNote || first.continuityNote,
  };
}
