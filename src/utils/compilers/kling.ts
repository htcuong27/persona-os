import type { CompiledPromptOutput } from '../../types/models';
import {
  buildCompilerReferenceSlots,
  buildPersonaSubjectPhrase,
  buildReferenceBoardHint,
  buildRefSlotMap,
  cleanSentence,
  formatVaultDescriptionWithRef,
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
  includeRefTags = true,
}: CompilerInput): CompiledPromptOutput {
  const grouped = groupVaultItemsByType(resolvedVaultItems);
  const refSlots = buildCompilerReferenceSlots(resolvedVaultItems);
  const slotMap = buildRefSlotMap(refSlots, includeRefTags);
  const subject = buildPersonaSubjectPhrase(personaName, identity, grouped, slotMap);

  const lines: string[] = [`[Subject] ${subject}.`];

  if (grouped.supportingCast.length > 0) {
    const cast = grouped.supportingCast
      .map((c) => {
        const tag = slotMap?.get(c.id);
        const prefix = tag ? `${tag} ` : '';
        return `${prefix}${c.name} (${cleanSentence(c.promptDescription)})`;
      })
      .join('; ');
    lines.push(`[Co-Subject] ${cast}.`);
  }

  const actionParts: string[] = [];
  const actionClean = cleanSentence(shot.action);
  if (actionClean) {
    actionParts.push(actionClean);
  }
  if (grouped.props.length > 0) {
    const propsText = grouped.props
      .map((p) => formatVaultDescriptionWithRef(p, slotMap))
      .filter(Boolean)
      .join(', ');
    if (propsText) actionParts.push(`interacting with ${propsText}`);
  }
  if (actionParts.length > 0) {
    lines.push(
      `[Action & Motion] ${actionParts.join(', ')}. Smooth, physically grounded motion over ${shot.durationSec} seconds with natural weight and facial consistency.`,
    );
  }

  const envParts: string[] = [];
  if (grouped.locations.length > 0) {
    const locText = grouped.locations
      .map((l) => formatVaultDescriptionWithRef(l, slotMap))
      .filter(Boolean)
      .join(', ');
    if (locText) envParts.push(locText);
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
  const refHint = buildReferenceBoardHint(refSlots);
  if (refHint) {
    hints.push(refHint);
  }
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
