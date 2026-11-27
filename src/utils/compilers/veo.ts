import type { CompiledPromptOutput } from '../../types/models';
import {
  capitalizeFirst,
  cleanSentence,
  getCameraAnglePhrase,
  getCameraMotionPhrase,
  getLightingPhrase,
  groupAssetsByType,
} from './helpers';
import type { CompilerInput } from './types';

/**
 * Veo 3.1 Compiler:
 * Prefers natural, flowing cinematic prose with explicit subject-action-camera progression
 * and native integrated Audio / Dialogue direction.
 */
export function compileVeoPrompt({
  shot,
  linkedAssets,
  aspectRatio,
}: CompilerInput): CompiledPromptOutput {
  const { characters, environments, styles } = groupAssetsByType(linkedAssets);

  const anglePhrase = getCameraAnglePhrase(shot.cameraAngle);
  const motionPhrase = getCameraMotionPhrase(shot.cameraMotion);
  const lightingPhrase = getLightingPhrase(shot.lighting);

  const paragraphs: string[] = [];

  // Opening framing & camera progression
  const openingParts: string[] = [
    `A ${anglePhrase} captured with a ${motionPhrase}.`,
  ];

  if (characters.length > 0) {
    const charDescriptions = characters
      .map((c) => `${c.name}: ${cleanSentence(c.promptDescription)}`)
      .join('; ');
    openingParts.push(`Featuring ${charDescriptions}.`);
  }

  if (environments.length > 0) {
    const envDescriptions = environments
      .map((e) => cleanSentence(e.promptDescription))
      .join(', ');
    openingParts.push(`Set in ${envDescriptions}.`);
  }

  paragraphs.push(openingParts.join(' '));

  // Core physical action
  const actionClean = cleanSentence(shot.action);
  if (actionClean) {
    paragraphs.push(`${capitalizeFirst(actionClean)}.`);
  }

  // Lighting, mood & visual style
  const visualParts: string[] = [`Lit by ${lightingPhrase}`];
  if (shot.lightingNotes && shot.lightingNotes.trim()) {
    visualParts.push(cleanSentence(shot.lightingNotes));
  }
  const lightingSentence = `${visualParts.join(', ')}.`;

  const styleDescriptions = styles.map((s) => cleanSentence(s.promptDescription)).join(', ');
  if (styleDescriptions) {
    paragraphs.push(`${lightingSentence} ${capitalizeFirst(styleDescriptions)}.`);
  } else {
    paragraphs.push(lightingSentence);
  }

  // Native audio & dialogue (Veo 3.1 strength)
  const audioClean = cleanSentence(shot.audioDialogue);
  if (audioClean) {
    paragraphs.push(`Audio: ${audioClean}.`);
  }

  const hints: string[] = [
    `Aspect Ratio: ${aspectRatio}`,
    `Target Duration: ${shot.durationSec}s (Veo 3.1 native clips work best at 4–8s)`,
  ];
  if (shot.keyframeImageId) {
    hints.push('Keyframe attached — use Ingredients / First-Frame mode in Veo 3.1');
  }
  if (audioClean) {
    hints.push('Native audio & dialogue cues embedded directly in prompt');
  }

  return {
    target: 'veo-3.1',
    prompt: paragraphs.join('\n\n'),
    hints,
  };
}
