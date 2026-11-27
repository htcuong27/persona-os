import type { CompiledPromptOutput } from '../../types/models';
import {
  capitalizeFirst,
  cleanSentence,
  getCameraAnglePhrase,
  getCameraMotionPhrase,
  getLightingPhrase,
  groupAssetsByType,
  mergeNegativePrompts,
} from './helpers';
import type { CompilerInput } from './types';

const WAN_LTX_DEFAULT_NEGATIVES = [
  'blurry',
  'out of focus',
  'low quality',
  'jpeg artifacts',
  'overexposed',
  'deformed hands',
  'extra fingers',
  'mutated face',
  'static frozen frame',
  'temporal flicker',
  'text overlay',
  'watermark',
  'cgi plastic skin',
];

/**
 * Wan 2.2 / LTX-2.5 Compiler:
 * High-detail descriptive prompt tailored for open-weight diffusion video models.
 * Emphasizes concrete visual textures, lens & lighting keywords, explicit motion flow,
 * and a comprehensive negative prompt.
 */
export function compileWanLtxPrompt({
  shot,
  linkedAssets,
  aspectRatio,
}: CompilerInput): CompiledPromptOutput {
  const { characters, environments, styles } = groupAssetsByType(linkedAssets);

  const clauses: string[] = [];

  clauses.push(
    `Cinematic ${aspectRatio} live-action footage, ${getCameraAnglePhrase(shot.cameraAngle)}, ${getCameraMotionPhrase(shot.cameraMotion)}`,
  );

  if (characters.length > 0) {
    clauses.push(
      characters.map((c) => cleanSentence(c.promptDescription)).join('; '),
    );
  }

  if (environments.length > 0) {
    clauses.push(
      `environment: ${environments.map((e) => cleanSentence(e.promptDescription)).join(', ')}`,
    );
  }

  const actionClean = cleanSentence(shot.action);
  if (actionClean) {
    clauses.push(`continuous fluid motion: ${actionClean}`);
  }

  const lightingParts: string[] = [getLightingPhrase(shot.lighting)];
  if (shot.lightingNotes && shot.lightingNotes.trim()) {
    lightingParts.push(cleanSentence(shot.lightingNotes));
  }
  clauses.push(`lighting: ${lightingParts.join(', ')}`);

  if (styles.length > 0) {
    clauses.push(styles.map((s) => cleanSentence(s.promptDescription)).join(', '));
  } else {
    clauses.push(
      'naturalistic film texture, crisp micro-details, realistic cloth and atmospheric physics, 24fps cinema motion blur',
    );
  }

  const positivePrompt = `${capitalizeFirst(clauses.join('. '))}.`;

  const hints: string[] = [
    `Aspect Ratio: ${aspectRatio} · Duration: ${shot.durationSec}s (approx. ${Math.round(shot.durationSec * 24)} frames @ 24fps)`,
    'Paste both Positive and Negative prompts into ComfyUI / Wan 2.2 / LTX-2.5 workflow',
  ];
  if (shot.keyframeImageId) {
    hints.push('Keyframe attached — route into I2V conditioning node');
  }

  return {
    target: 'wan-ltx',
    prompt: positivePrompt,
    negativePrompt: mergeNegativePrompts(WAN_LTX_DEFAULT_NEGATIVES, shot.negativePrompt),
    hints,
  };
}
