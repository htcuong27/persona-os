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
 * Runway Gen-4.5 Compiler:
 * Concise, motion-first, verb-driven prompt optimized for Image-to-Video continuity.
 * Avoids verbose boilerplate and puts camera trajectory + core movement upfront.
 */
export function compileRunwayPrompt({
  shot,
  linkedAssets,
  aspectRatio,
}: CompilerInput): CompiledPromptOutput {
  const { characters, environments, styles } = groupAssetsByType(linkedAssets);

  const segments: string[] = [];

  // Camera movement & framing first
  segments.push(
    `${capitalizeFirst(getCameraMotionPhrase(shot.cameraMotion))}, ${getCameraAnglePhrase(shot.cameraAngle)}.`,
  );

  // Core motion / action
  const actionClean = cleanSentence(shot.action);
  if (actionClean) {
    segments.push(`${capitalizeFirst(actionClean)}.`);
  }

  // Concise subject & setting anchors
  const anchorParts: string[] = [];
  if (characters.length > 0) {
    anchorParts.push(
      characters.map((c) => cleanSentence(c.promptDescription)).join('; '),
    );
  }
  if (environments.length > 0) {
    anchorParts.push(
      environments.map((e) => cleanSentence(e.promptDescription)).join(', '),
    );
  }
  if (anchorParts.length > 0) {
    segments.push(`${capitalizeFirst(anchorParts.join('. '))}.`);
  }

  // Compact lighting + style tail
  const lookParts: string[] = [getLightingPhrase(shot.lighting)];
  if (shot.lightingNotes && shot.lightingNotes.trim()) {
    lookParts.push(cleanSentence(shot.lightingNotes));
  }
  if (styles.length > 0) {
    lookParts.push(styles.map((s) => cleanSentence(s.promptDescription)).join(', '));
  }
  segments.push(`${capitalizeFirst(lookParts.join(', '))}.`);

  const hints: string[] = [
    `Aspect Ratio: ${aspectRatio} · Duration: ${shot.durationSec}s`,
    'Runway Gen-4.5 performs best with concise, motion-first phrasing (avoid negative phrasing inside main prompt)',
  ];
  if (shot.keyframeImageId) {
    hints.push('Keyframe attached — use as Reference / First Frame for maximum visual continuity');
  }

  return {
    target: 'runway-gen-4.5',
    prompt: segments.join(' '),
    hints,
  };
}
