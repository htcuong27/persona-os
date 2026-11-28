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

export function compileRunwayPrompt({
  personaName,
  identity,
  shot,
  resolvedVaultItems,
  aspectRatio,
}: CompilerInput): CompiledPromptOutput {
  const grouped = groupVaultItemsByType(resolvedVaultItems);
  const subject = buildPersonaSubjectPhrase(personaName, identity, grouped);

  const parts: string[] = [
    `${capitalizeFirst(getCameraMotionPhrase(shot.cameraMotion))}, ${getCameraAnglePhrase(shot.cameraAngle)}`,
  ];

  const actionClean = cleanSentence(shot.action);
  parts.push(actionClean ? `${subject}: ${actionClean}` : subject);

  if (grouped.locations.length > 0) {
    parts.push(grouped.locations.map((l) => cleanSentence(l.promptDescription)).join(', '));
  }

  parts.push(getLightingPhrase(shot.lighting));
  if (identity.filmingStyle.trim()) {
    parts.push(cleanSentence(identity.filmingStyle));
  }

  return {
    mode: 'video',
    target: 'runway-gen-4.5',
    prompt: `${parts.join('. ')}.`,
    hints: [`Aspect Ratio: ${aspectRatio} · Concise motion-first I2V prompt`],
  };
}
