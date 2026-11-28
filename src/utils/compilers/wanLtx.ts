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
}: CompilerInput): CompiledPromptOutput {
  const grouped = groupVaultItemsByType(resolvedVaultItems);
  const subject = buildPersonaSubjectPhrase(personaName, identity, grouped);

  const clauses: string[] = [
    `${aspectRatio} photorealistic video`,
    getCameraAnglePhrase(shot.cameraAngle),
    getCameraMotionPhrase(shot.cameraMotion),
    subject,
  ];

  const actionClean = cleanSentence(shot.action);
  if (actionClean) clauses.push(actionClean);
  if (grouped.locations.length > 0) {
    clauses.push(grouped.locations.map((l) => cleanSentence(l.promptDescription)).join(', '));
  }
  if (grouped.props.length > 0) {
    clauses.push(grouped.props.map((p) => cleanSentence(p.promptDescription)).join(', '));
  }
  clauses.push(getLightingPhrase(shot.lighting));
  if (identity.filmingStyle.trim()) {
    clauses.push(cleanSentence(identity.filmingStyle));
  }

  return {
    mode: 'video',
    target: 'wan-ltx',
    prompt: clauses.join(', '),
    negativePrompt: mergeNegativePrompts(WAN_DEFAULT_NEGATIVES, shot.negativePrompt),
    hints: [`Aspect Ratio: ${aspectRatio} · Detailed open-weight positive + negative prompt`],
  };
}
