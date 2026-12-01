import {
  CAMERA_ANGLE_OPTIONS,
  CAMERA_MOTION_OPTIONS,
  LIGHTING_STYLE_OPTIONS,
} from '../../constants/cinematography';
import type {
  CameraAngle,
  CameraMotion,
  IdentityDNA,
  LightingStyle,
  VaultItem,
} from '../../types/models';

export interface GroupedVaultItems {
  characterSheets: VaultItem[];
  wardrobes: VaultItem[];
  locations: VaultItem[];
  props: VaultItem[];
  supportingCast: VaultItem[];
}

export function groupVaultItemsByType(items: VaultItem[]): GroupedVaultItems {
  const characterSheets: VaultItem[] = [];
  const wardrobes: VaultItem[] = [];
  const locations: VaultItem[] = [];
  const props: VaultItem[] = [];
  const supportingCast: VaultItem[] = [];

  for (const item of items) {
    switch (item.type) {
      case 'character-sheet':
        characterSheets.push(item);
        break;
      case 'wardrobe':
        wardrobes.push(item);
        break;
      case 'location':
        locations.push(item);
        break;
      case 'prop':
        props.push(item);
        break;
      case 'supporting-cast':
        supportingCast.push(item);
        break;
    }
  }

  return { characterSheets, wardrobes, locations, props, supportingCast };
}

export interface CompilerReferenceSlot {
  slot: string;
  item: VaultItem;
}

/** Gán nhãn @Ref1..@RefN cố định theo thứ tự ưu tiên loại tài nguyên */
export function buildCompilerReferenceSlots(items: VaultItem[]): CompilerReferenceSlot[] {
  const grouped = groupVaultItemsByType(items);
  const ordered = [
    ...grouped.characterSheets,
    ...grouped.wardrobes,
    ...grouped.locations,
    ...grouped.props,
    ...grouped.supportingCast,
  ];
  return ordered.map((item, idx) => ({
    slot: `@Ref${idx + 1}`,
    item,
  }));
}

export function buildRefSlotMap(
  slots: CompilerReferenceSlot[],
  includeRefTags = true,
): Map<string, string> | undefined {
  if (!includeRefTags || slots.length === 0) return undefined;
  return new Map(slots.map((entry) => [entry.item.id, entry.slot]));
}

export function formatVaultDescriptionWithRef(
  item: VaultItem,
  slotMap?: Map<string, string>,
): string {
  const cleaned = cleanSentence(item.promptDescription);
  const slot = slotMap?.get(item.id);
  if (slot && cleaned) return `${slot} ${cleaned}`;
  if (slot) return `${slot} ${item.name}`;
  return cleaned;
}

export function buildReferenceBoardHint(slots: CompilerReferenceSlot[]): string | null {
  if (slots.length === 0) return null;
  return `Reference Board Slots: ${slots.map((r) => `${r.slot} ${r.item.name}`).join(' · ')}`;
}

export function buildPersonaSubjectPhrase(
  personaName: string,
  identity: IdentityDNA,
  grouped: GroupedVaultItems,
  slotMap?: Map<string, string>,
): string {
  const traits = [identity.ageRange, identity.faceAndHair, identity.bodyAndBuild]
    .map(cleanSentence)
    .filter(Boolean);

  const sheetTags = grouped.characterSheets
    .map((s) => slotMap?.get(s.id))
    .filter((tag): tag is string => Boolean(tag));

  const sheetTraits = grouped.characterSheets
    .map((s) => cleanSentence(s.promptDescription))
    .filter(Boolean);

  const wardrobeTraits = grouped.wardrobes
    .map((w) => formatVaultDescriptionWithRef(w, slotMap))
    .filter(Boolean);

  const segments: string[] = [];
  const subjectPrefix =
    sheetTags.length > 0 ? `${sheetTags.join('/')} ${personaName}` : personaName;
  if (traits.length > 0) {
    segments.push(`${subjectPrefix} (${traits.join(', ')})`);
  } else {
    segments.push(subjectPrefix);
  }

  if (sheetTraits.length > 0) {
    segments.push(sheetTraits.join(', '));
  }
  if (wardrobeTraits.length > 0) {
    segments.push(`wearing ${wardrobeTraits.join('; ')}`);
  }

  return segments.join(', ');
}

export function getCameraAnglePhrase(angle: CameraAngle): string {
  return CAMERA_ANGLE_OPTIONS.find((opt) => opt.value === angle)?.promptPhrase ?? angle;
}

export function getCameraMotionPhrase(motion: CameraMotion): string {
  return CAMERA_MOTION_OPTIONS.find((opt) => opt.value === motion)?.promptPhrase ?? motion;
}

export function getLightingPhrase(lighting: LightingStyle): string {
  return LIGHTING_STYLE_OPTIONS.find((opt) => opt.value === lighting)?.promptPhrase ?? lighting;
}

export function cleanSentence(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  return trimmed.replace(/[.]+$/, '');
}

export function capitalizeFirst(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function mergeNegativePrompts(defaults: string[], custom?: string): string {
  const parts = [...defaults];
  if (custom && custom.trim()) {
    parts.push(custom.trim());
  }
  return parts.join(', ');
}
