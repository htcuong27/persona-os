import type { CompiledPromptOutput } from '../../types/models';
import {
  buildPersonaSubjectPhrase,
  cleanSentence,
  getCameraAnglePhrase,
  getCameraMotionPhrase,
  getLightingPhrase,
  groupVaultItemsByType,
  mergeNegativePrompts,
} from './helpers';
import type { CompilerInput } from './types';

const KLING_DEFAULT_NEGATIVES = [
  'morphing faces',
  'warped anatomy',
  'extra limbs',
  'jittery camera',
  'flickering textures',
  'watermark',
  'low resolution',
];

export function compileKlingPrompt({
  personaName,
  identity,
  shot,
  resolvedVaultItems,
  aspectRatio,
}: CompilerInput): CompiledPromptOutput {
  const grouped = groupVaultItemsByType(resolvedVaultItems);
  const subject = buildPersonaSubjectPhrase(personaName, identity, grouped);

  const lines: string[] = [`[Subject] ${subject}.`];

  if (grouped.supportingCast.length > 0) {
    const cast = grouped.supportingCast
      .map((c) => `${c.name} (${cleanSentence(c.promptDescription)})`)
      .join('; ');
    lines.push(`[Co-Subject] ${cast}.`);
  }

  const actionParts: string[] = [];
  const actionClean = cleanSentence(shot.action);
  if (actionClean) {
    actionParts.push(actionClean);
  }
  if (grouped.props.length > 0) {
    const propsText = grouped.props.map((p) => cleanSentence(p.promptDescription)).join(', ');
    actionParts.push(`interacting with ${propsText}`);
  }
  if (actionParts.length > 0) {
    lines.push(
      `[Action & Motion] ${actionParts.join(', ')}. Smooth, physically grounded motion over ${shot.durationSec} seconds with natural weight and facial consistency.`,
    );
  }

  const envParts: string[] = [];
  if (grouped.locations.length > 0) {
    envParts.push(grouped.locations.map((l) => cleanSentence(l.promptDescription)).join(', '));
  }
  envParts.push(getLightingPhrase(shot.lighting));
  if (shot.lightingNotes && shot.lightingNotes.trim()) {
    envParts.push(cleanSentence(shot.lightingNotes));
  }
  lines.push(`[Environment & Lighting] ${envParts.join('; ')}.`);

  lines.push(
    `[Camera] ${aspectRatio} framing, ${getCameraAnglePhrase(shot.cameraAngle)}, ${getCameraMotionPhrase(shot.cameraMotion)}, stable temporal consistency.`,
  );

  const styleClean = cleanSentence(identity.filmingStyle);
  if (styleClean) {
    lines.push(`[Style] ${styleClean}.`);
  }

  const audioClean = cleanSentence(shot.audioDialogue);
  if (audioClean) {
    const voiceHint = cleanSentence(identity.voiceAndPacing);
    lines.push(
      voiceHint ? `[Sound Cues] ${audioClean} (${voiceHint}).` : `[Sound Cues] ${audioClean}.`,
    );
  }

  const suggestedDuration = shot.durationSec <= 6 ? '5s' : '10s';
  const hints: string[] = [
    `Aspect Ratio: ${aspectRatio} · Shot Role: ${shot.role.toUpperCase()} · Suggested Kling mode: ${suggestedDuration} Pro`,
    `Active References: ${grouped.characterSheets.length} Character Sheet · ${grouped.wardrobes.length} Outfit · ${grouped.locations.length} Location · ${grouped.props.length} Prop`,
  ];
  if (shot.keyframeImageId) {
    hints.push('Keyframe attached — upload as Start Frame in Kling Image-to-Video');
  }

  return {
    mode: 'video',
    target: 'kling-3.0',
    prompt: lines.join('\n'),
    negativePrompt: mergeNegativePrompts(KLING_DEFAULT_NEGATIVES, shot.negativePrompt),
    hints,
  };
}
