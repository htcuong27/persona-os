import type { CompiledPromptOutput, ImageCompilerTarget } from '../../types/models';
import {
  buildCompilerReferenceSlots,
  buildPersonaSubjectPhrase,
  capitalizeFirst,
  cleanSentence,
  getCameraAnglePhrase,
  getLightingPhrase,
  groupVaultItemsByType,
  mergeNegativePrompts,
} from './helpers';
import type { CompilerInput } from './types';

const IMAGE_DEFAULT_NEGATIVES = [
  'deformed hands',
  'extra fingers',
  'plastic skin',
  'airbrushed artificial look',
  'blurry face',
  'watermark',
  'text overlay',
];

function buildBaseImagePrompt(
  target: ImageCompilerTarget,
  { personaName, identity, shot, resolvedVaultItems, aspectRatio }: CompilerInput,
): CompiledPromptOutput {
  const grouped = groupVaultItemsByType(resolvedVaultItems);
  const subject = buildPersonaSubjectPhrase(personaName, identity, grouped);
  const anglePhrase = getCameraAnglePhrase(shot.cameraAngle);
  const lightingPhrase = getLightingPhrase(shot.lighting);

  const clauses: string[] = [];

  const framingPrefix =
    aspectRatio === '9:16'
      ? `Vertical 9:16 candid photograph, ${anglePhrase}`
      : `${aspectRatio} photograph, ${anglePhrase}`;
  clauses.push(`${framingPrefix} of ${subject}`);

  const actionClean = cleanSentence(shot.action);
  if (actionClean) {
    clauses.push(capitalizeFirst(actionClean));
  }

  if (grouped.props.length > 0) {
    const propsText = grouped.props.map((p) => cleanSentence(p.promptDescription)).join(', ');
    clauses.push(`Featuring ${propsText}`);
  }

  if (grouped.supportingCast.length > 0) {
    const castText = grouped.supportingCast
      .map((c) => `${c.name} (${cleanSentence(c.promptDescription)})`)
      .join(', ');
    clauses.push(`Together with ${castText}`);
  }

  if (grouped.locations.length > 0) {
    const locText = grouped.locations.map((l) => cleanSentence(l.promptDescription)).join(', ');
    clauses.push(`Setting: ${locText}`);
  }

  const lightingParts = [lightingPhrase];
  if (shot.lightingNotes && shot.lightingNotes.trim()) {
    lightingParts.push(cleanSentence(shot.lightingNotes));
  }
  clauses.push(`Lighting: ${lightingParts.join(', ')}`);

  const styleClean = cleanSentence(identity.filmingStyle);
  if (styleClean) {
    clauses.push(
      `Style: ${styleClean}, authentic natural skin texture, crisp focus, lifelike smartphone/editorial realism`,
    );
  } else {
    clauses.push('Style: authentic natural skin texture, shallow depth of field, lifelike realism');
  }

  const prompt =
    target === 'midjourney'
      ? `${clauses.join('. ')}. --ar ${aspectRatio} --style raw`
      : `${clauses.join('. ')}.`;

  const refSlots = buildCompilerReferenceSlots(resolvedVaultItems);
  const hints: string[] = [
    `Aspect Ratio: ${aspectRatio} · Shot Role: ${shot.role.toUpperCase()}`,
    `Active References: ${grouped.characterSheets.length} Character Sheet · ${grouped.wardrobes.length} Outfit · ${grouped.locations.length} Location · ${grouped.props.length} Prop`,
  ];
  if (refSlots.length > 0) {
    hints.push(
      `Reference Board Slots: ${refSlots.map((r) => `${r.slot} ${r.item.name}`).join(' · ')}`,
    );
  }
  hints.push('Use generated image as Shot Keyframe or standalone IG/FB post');

  return {
    mode: 'image',
    target,
    prompt,
    negativePrompt:
      target === 'midjourney'
        ? undefined
        : mergeNegativePrompts(IMAGE_DEFAULT_NEGATIVES, shot.negativePrompt),
    hints,
  };
}

export function compileFluxImagePrompt(input: CompilerInput): CompiledPromptOutput {
  return buildBaseImagePrompt('flux', input);
}

export function compileMidjourneyImagePrompt(input: CompilerInput): CompiledPromptOutput {
  return buildBaseImagePrompt('midjourney', input);
}

export function compileNanoBananaImagePrompt(input: CompilerInput): CompiledPromptOutput {
  return buildBaseImagePrompt('nano-banana', input);
}
