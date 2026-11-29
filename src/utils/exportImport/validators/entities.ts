import type {
  ContinuityEntry,
  IdentityDNA,
  Persona,
  RoutineTemplate,
  SerializedMedia,
  StageHandoffLog,
  StoryArc,
  TeamMember,
  VaultItem,
  WorkflowStage,
} from '../../../types/models';
import {
  ARC_COLORS,
  ARC_STATUSES,
  ASPECT_RATIOS,
  IMAGE_TARGETS,
  SHEET_TAGS,
  TEAM_ROLES_LIST,
  VAULT_TYPES,
  VIDEO_TARGETS,
  WORKFLOW_STAGES_LIST,
  isNumber,
  isOneOf,
  isOptionalString,
  isRecord,
  isString,
  isStringArray,
  isWeekday,
} from './primitives';

export function isIdentityDNA(value: unknown): value is IdentityDNA {
  if (!isRecord(value)) return false;
  return (
    isString(value.ageRange) &&
    isString(value.faceAndHair) &&
    isString(value.bodyAndBuild) &&
    isString(value.voiceAndPacing) &&
    isString(value.personality) &&
    isString(value.catchphrases) &&
    isString(value.filmingStyle)
  );
}

export function isPersona(value: unknown): value is Persona {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.name) &&
    isString(value.niche) &&
    isString(value.bio) &&
    isOptionalString(value.avatarMediaId) &&
    isIdentityDNA(value.identity) &&
    isStringArray(value.defaultCharacterSheetIds) &&
    isOneOf(value.defaultImageCompiler, IMAGE_TARGETS) &&
    isOneOf(value.defaultVideoCompiler, VIDEO_TARGETS) &&
    isNumber(value.createdAt) &&
    isNumber(value.updatedAt)
  );
}

export function isVaultItem(value: unknown): value is VaultItem {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.personaId) &&
    isOneOf(value.type, VAULT_TYPES) &&
    isString(value.name) &&
    isString(value.promptDescription) &&
    isOptionalString(value.notes) &&
    (value.sheetTag === undefined || isOneOf(value.sheetTag, SHEET_TAGS)) &&
    isOptionalString(value.referenceImageId) &&
    isNumber(value.version) &&
    isNumber(value.createdAt) &&
    isNumber(value.updatedAt)
  );
}

export function isStoryArc(value: unknown): value is StoryArc {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.personaId) &&
    isString(value.title) &&
    isString(value.description) &&
    isOneOf(value.status, ARC_STATUSES) &&
    isOneOf(value.color, ARC_COLORS) &&
    isOptionalString(value.startDate) &&
    isOptionalString(value.endDate) &&
    isNumber(value.createdAt) &&
    isNumber(value.updatedAt)
  );
}

export function isContinuityEntry(value: unknown): value is ContinuityEntry {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.personaId) &&
    isString(value.date) &&
    isOptionalString(value.storyArcId) &&
    isString(value.title) &&
    isString(value.content) &&
    isNumber(value.createdAt) &&
    isNumber(value.updatedAt)
  );
}

export function isRoutineTemplate(value: unknown): value is RoutineTemplate {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.personaId) &&
    isString(value.title) &&
    isOptionalString(value.summary) &&
    isString(value.timeSlot) &&
    Array.isArray(value.weekdays) &&
    value.weekdays.every(isWeekday) &&
    isOneOf(value.aspectRatio, ASPECT_RATIOS) &&
    isOptionalString(value.storyArcId) &&
    isStringArray(value.attachedVaultItemIds) &&
    typeof value.isActive === 'boolean' &&
    isNumber(value.createdAt) &&
    isNumber(value.updatedAt)
  );
}

export function isTeamMember(value: unknown): value is TeamMember {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.name) &&
    isOptionalString(value.email) &&
    isOneOf(value.role, TEAM_ROLES_LIST) &&
    isOneOf(value.avatarColor, ARC_COLORS) &&
    typeof value.isActive === 'boolean' &&
    isNumber(value.createdAt) &&
    isNumber(value.updatedAt)
  );
}

export function isStageHandoffLog(value: unknown): value is StageHandoffLog {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isOneOf(value.fromStage, WORKFLOW_STAGES_LIST) &&
    isOneOf(value.toStage, WORKFLOW_STAGES_LIST) &&
    isString(value.actorName) &&
    isOneOf(value.actorRole, TEAM_ROLES_LIST) &&
    isOptionalString(value.note) &&
    isNumber(value.createdAt)
  );
}

export function isStageAssignees(value: unknown): value is Partial<Record<WorkflowStage, string>> {
  if (!isRecord(value)) return false;
  return Object.entries(value).every(
    ([k, v]) => isOneOf(k, WORKFLOW_STAGES_LIST) && (v === undefined || isString(v)),
  );
}

export function isSerializedMedia(value: unknown): value is SerializedMedia {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.mimeType) &&
    isString(value.fileName) &&
    isNumber(value.width) &&
    isNumber(value.height) &&
    isString(value.dataUrl) &&
    value.dataUrl.startsWith('data:')
  );
}
