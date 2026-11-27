import type { CompiledPromptOutput } from '../../types/models';
import {
  cleanSentence,
  getCameraAnglePhrase,
  getCameraMotionPhrase,
  getLightingPhrase,
  groupAssetsByType,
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

/**
 * Kling 3.0 Compiler:
 * Structured layered blocks emphasizing physical motion coherence,
 * explicit camera trajectory, and clean negative constraints.
 */
export function compileKlingPrompt({
  shot,
  linkedAssets,
  aspectRatio,
}: CompilerInput): CompiledPromptOutput {
  const { characters, environments, styles } = groupAssetsByType(linkedAssets);

  const lines: string[] = [];

  if (characters.length > 0) {
    const subjects = characters
      .map((c) => `${c.name} (${cleanSentence(c.promptDescription)})`)
      .join('; ');
    lines.push(`[Subject] ${subjects}.`);
  }

  const actionClean = cleanSentence(shot.action);
  if (actionClean) {
    lines.push(
      `[Action & Motion] ${actionClean}. Smooth, physically grounded motion over ${shot.durationSec} seconds with natural weight and momentum.`,
    );
  }

  const envParts: string[] = [];
  if (environments.length > 0) {
    envParts.push(environments.map((e) => cleanSentence(e.promptDescription)).join(', '));
  }
  envParts.push(getLightingPhrase(shot.lighting));
  if (shot.lightingNotes && shot.lightingNotes.trim()) {
    envParts.push(cleanSentence(shot.lightingNotes));
  }
  lines.push(`[Environment & Lighting] ${envParts.join('; ')}.`);

  lines.push(
    `[Camera] ${getCameraAnglePhrase(shot.cameraAngle)}, ${getCameraMotionPhrase(shot.cameraMotion)}, stable temporal consistency.`,
  );

  if (styles.length > 0) {
    const styleText = styles.map((s) => cleanSentence(s.promptDescription)).join(', ');
    lines.push(`[Style] ${styleText}.`);
  }

  const audioClean = cleanSentence(shot.audioDialogue);
  if (audioClean) {
    lines.push(`[Sound Cues] ${audioClean}.`);
  }

  const suggestedDuration = shot.durationSec <= 6 ? '5s' : '10s';
  const hints: string[] = [
    `Aspect Ratio: ${aspectRatio} · Suggested Kling mode: ${suggestedDuration} Pro`,
    'Layered tags improve subject & physics adherence in Kling 3.0',
  ];
  if (shot.keyframeImageId) {
    hints.push('Keyframe attached — upload as Start Frame in Kling Image-to-Video');
  }

  return {
    target: 'kling-3.0',
    prompt: lines.join('\n'),
    negativePrompt: mergeNegativePrompts(KLING_DEFAULT_NEGATIVES, shot.negativePrompt),
    hints,
  };
}
