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

const WAN_DEFAULT_NEGATIVES = [
  'blurry',
  'distorted face',
  'extra fingers',
  'static frozen frame',
  'flicker',
  'watermark',
  'low quality',
];

export function compileWanLtxPrompt({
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

  const clauses: string[] = [
    `${aspectRatio} photorealistic video`,
    getCameraAnglePhrase(shot.cameraAngle),
    getCameraMotionPhrase(shot.cameraMotion),
    subject,
  ];

  const actionClean = cleanSentence(shot.action);
  if (actionClean) clauses.push(actionClean);
  if (grouped.locations.length > 0) {
    const locText = grouped.locations
      .map((l) => formatVaultDescriptionWithRef(l, slotMap))
      .filter(Boolean)
      .join(', ');
    if (locText) clauses.push(locText);
  }
  if (grouped.props.length > 0) {
    const propsText = grouped.props
      .map((p) => formatVaultDescriptionWithRef(p, slotMap))
      .filter(Boolean)
      .join(', ');
    if (propsText) clauses.push(propsText);
  }
  clauses.push(getLightingPhrase(shot.lighting));
  if (identity.filmingStyle.trim()) {
    clauses.push(cleanSentence(identity.filmingStyle));
  }

  const hints: string[] = [`Aspect Ratio: ${aspectRatio} · Detailed open-weight positive + negative prompt`];
  const refHint = buildReferenceBoardHint(refSlots);
  if (refHint) {
    hints.push(refHint);
  }

  return {
    mode: 'video',
    target: 'wan-ltx',
    prompt: clauses.join(', '),
    negativePrompt: mergeNegativePrompts(WAN_DEFAULT_NEGATIVES, shot.negativePrompt),
    hints,
  };
}
