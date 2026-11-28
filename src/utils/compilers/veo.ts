import type { CompiledPromptOutput } from '../../types/models';
import {
  buildPersonaSubjectPhrase,
  capitalizeFirst,
  cleanSentence,
  getCameraAnglePhrase,
  getCameraMotionPhrase,
  getLightingPhrase,
  groupVaultItemsByType,
} from './helpers';
import type { CompilerInput } from './types';

export function compileVeoPrompt({
  personaName,
  identity,
  shot,
  resolvedVaultItems,
  aspectRatio,
}: CompilerInput): CompiledPromptOutput {
  const grouped = groupVaultItemsByType(resolvedVaultItems);
  const subject = buildPersonaSubjectPhrase(personaName, identity, grouped);
  const anglePhrase = getCameraAnglePhrase(shot.cameraAngle);
  const motionPhrase = getCameraMotionPhrase(shot.cameraMotion);
  const lightingPhrase = getLightingPhrase(shot.lighting);

  const paragraphs: string[] = [];
  const openingParts: string[] = [
    `A ${aspectRatio} ${anglePhrase} captured with a ${motionPhrase}.`,
    `Featuring ${subject}.`,
  ];

  if (grouped.locations.length > 0) {
    openingParts.push(
      `Set in ${grouped.locations.map((l) => cleanSentence(l.promptDescription)).join(', ')}.`,
    );
  }

  if (grouped.props.length > 0) {
    openingParts.push(
      `Key props: ${grouped.props.map((p) => cleanSentence(p.promptDescription)).join(', ')}.`,
    );
  }

  paragraphs.push(openingParts.join(' '));

  const actionClean = cleanSentence(shot.action);
  if (actionClean) {
    paragraphs.push(`${capitalizeFirst(actionClean)}.`);
  }

  const visualParts: string[] = [`Lit by ${lightingPhrase}`];
  if (shot.lightingNotes && shot.lightingNotes.trim()) {
    visualParts.push(cleanSentence(shot.lightingNotes));
  }
  const styleClean = cleanSentence(identity.filmingStyle);
  paragraphs.push(
    styleClean
      ? `${visualParts.join(', ')}. ${capitalizeFirst(styleClean)}.`
      : `${visualParts.join(', ')}.`,
  );

  const audioClean = cleanSentence(shot.audioDialogue);
  if (audioClean) {
    const voiceClean = cleanSentence(identity.voiceAndPacing);
    paragraphs.push(voiceClean ? `Audio (${voiceClean}): ${audioClean}.` : `Audio: ${audioClean}.`);
  }

  const hints: string[] = [
    `Aspect Ratio: ${aspectRatio} · Target Duration: ${shot.durationSec}s`,
    'Natural cinematic prose with native audio direction for Veo 3.1',
  ];

  return {
    mode: 'video',
    target: 'veo-3.1',
    prompt: paragraphs.join('\n\n'),
    hints,
  };
}
