import type { CompiledPromptOutput } from '../../types/models';
import {
  buildCompilerReferenceSlots,
  buildPersonaSubjectPhrase,
  buildReferenceBoardHint,
  buildRefSlotMap,
  capitalizeFirst,
  cleanSentence,
  formatVaultDescriptionWithRef,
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
  includeRefTags = true,
}: CompilerInput): CompiledPromptOutput {
  const grouped = groupVaultItemsByType(resolvedVaultItems);
  const refSlots = buildCompilerReferenceSlots(resolvedVaultItems);
  const slotMap = buildRefSlotMap(refSlots, includeRefTags);
  const subject = buildPersonaSubjectPhrase(personaName, identity, grouped, slotMap);

  const parts: string[] = [
    `${capitalizeFirst(getCameraMotionPhrase(shot.cameraMotion))}, ${getCameraAnglePhrase(shot.cameraAngle)}`,
  ];

  const actionClean = cleanSentence(shot.action);
  parts.push(actionClean ? `${subject}: ${actionClean}` : subject);

  if (grouped.locations.length > 0) {
    const locText = grouped.locations
      .map((l) => formatVaultDescriptionWithRef(l, slotMap))
      .filter(Boolean)
      .join(', ');
    if (locText) parts.push(locText);
  }

  parts.push(getLightingPhrase(shot.lighting));
  if (identity.filmingStyle.trim()) {
    parts.push(cleanSentence(identity.filmingStyle));
  }

  const hints: string[] = [`Aspect Ratio: ${aspectRatio} · Concise motion-first I2V prompt`];
  const refHint = buildReferenceBoardHint(refSlots);
  if (refHint) {
    hints.push(refHint);
  }

  return {
    mode: 'video',
    target: 'runway-gen-4.5',
    prompt: `${parts.join('. ')}.`,
    hints,
  };
}
