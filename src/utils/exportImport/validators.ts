import type {
  Activity,
  ActivityShot,
  AspectRatio,
  CameraAngle,
  CameraMotion,
  ChannelPublishEntry,
  ChannelPublishStatus,
  CharacterSheetTag,
  CompilerMode,
  CompilerTarget,
  IdentityDNA,
  ImageCompilerTarget,
  LightingStyle,
  Persona,
  PersonaOSExportPayload,
  ProductionStatus,
  ReferenceSnapshot,
  SavedTake,
  SerializedMedia,
  ShotRole,
  SocialPlatform,
  VaultItem,
  VaultItemSnapshot,
  VaultItemType,
  VideoCompilerTarget,
} from '../../types/models';

const VAULT_TYPES: readonly VaultItemType[] = [
  'character-sheet',
  'wardrobe',
  'location',
  'prop',
  'supporting-cast',
];
const SHEET_TAGS: readonly CharacterSheetTag[] = [
  'front',
  'three-quarter',
  'profile',
  'full-body',
  'happy',
  'surprised',
  'focused',
  'other',
];
const PROD_STATUSES: readonly ProductionStatus[] = [
  'idea',
  'storyboarding',
  'generating',
  'post-production',
  'ready',
];
const SHOT_ROLES: readonly ShotRole[] = ['hook', 'body', 'twist', 'cta'];
const PLATFORMS: readonly SocialPlatform[] = ['tiktok', 'instagram', 'youtube', 'facebook'];
const PUBLISH_STATUSES: readonly ChannelPublishStatus[] = [
  'pending',
  'scheduled',
  'published',
  'skipped',
];
const IMAGE_TARGETS: readonly ImageCompilerTarget[] = ['flux', 'midjourney', 'nano-banana'];
const VIDEO_TARGETS: readonly VideoCompilerTarget[] = [
  'veo-3.1',
  'kling-3.0',
  'runway-gen-4.5',
  'wan-ltx',
];
const ASPECT_RATIOS: readonly AspectRatio[] = ['9:16', '16:9', '1:1', '2.39:1'];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string';
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isOneOf<T extends string>(value: unknown, list: readonly T[]): value is T {
  return typeof value === 'string' && list.includes(value as T);
}

function isCompilerMode(value: unknown): value is CompilerMode {
  return value === 'image' || value === 'video';
}

function isCompilerTarget(value: unknown): value is CompilerTarget {
  return isOneOf(value, IMAGE_TARGETS) || isOneOf(value, VIDEO_TARGETS);
}

function isIdentityDNA(value: unknown): value is IdentityDNA {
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

function isPersona(value: unknown): value is Persona {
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

function isVaultItem(value: unknown): value is VaultItem {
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

function isVaultItemSnapshot(value: unknown): value is VaultItemSnapshot {
  if (!isRecord(value)) return false;
  return (
    isString(value.itemId) &&
    isNumber(value.version) &&
    isOneOf(value.type, VAULT_TYPES) &&
    isString(value.name) &&
    isString(value.promptDescription) &&
    isOptionalString(value.referenceImageId) &&
    (value.sheetTag === undefined || isOneOf(value.sheetTag, SHEET_TAGS))
  );
}

function isReferenceSnapshot(value: unknown): value is ReferenceSnapshot {
  if (!isRecord(value)) return false;
  return (
    isNumber(value.capturedAt) &&
    isString(value.personaName) &&
    isIdentityDNA(value.identity) &&
    Array.isArray(value.usedVaultItems) &&
    value.usedVaultItems.every(isVaultItemSnapshot) &&
    isOptionalString(value.keyframeImageId)
  );
}

function isSavedTake(value: unknown): value is SavedTake {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isNumber(value.savedAt) &&
    isCompilerMode(value.mode) &&
    isCompilerTarget(value.target) &&
    isString(value.promptText) &&
    isOptionalString(value.negativePrompt) &&
    isOptionalString(value.resultThumbnailMediaId) &&
    isOptionalString(value.notes) &&
    isReferenceSnapshot(value.snapshot)
  );
}

function isActivityShot(value: unknown): value is ActivityShot {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isNumber(value.order) &&
    isOneOf(value.role, SHOT_ROLES) &&
    isString(value.title) &&
    isNumber(value.durationSec) &&
    isOptionalString(value.keyframeImageId) &&
    isStringArray(value.characterSheetIds) &&
    isStringArray(value.vaultItemIds) &&
    isString(value.cameraAngle as CameraAngle) &&
    isString(value.cameraMotion as CameraMotion) &&
    isString(value.lighting as LightingStyle) &&
    isOptionalString(value.lightingNotes) &&
    isString(value.action) &&
    isString(value.audioDialogue) &&
    isOptionalString(value.negativePrompt) &&
    isRecord(value.promptOverrides) &&
    (value.selectedTake === undefined || isSavedTake(value.selectedTake)) &&
    isNumber(value.createdAt) &&
    isNumber(value.updatedAt)
  );
}

function isChannelPublishEntry(value: unknown): value is ChannelPublishEntry {
  if (!isRecord(value)) return false;
  return (
    isOneOf(value.status, PUBLISH_STATUSES) &&
    isString(value.hook) &&
    isString(value.caption) &&
    isString(value.hashtags) &&
    isOptionalString(value.scheduledAt) &&
    isOptionalString(value.postUrl)
  );
}

function isPublishingMap(value: unknown): value is Record<SocialPlatform, ChannelPublishEntry> {
  if (!isRecord(value)) return false;
  return PLATFORMS.every((platform) => isChannelPublishEntry(value[platform]));
}

function isActivity(value: unknown): value is Activity {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.personaId) &&
    isString(value.date) &&
    isString(value.timeSlot) &&
    isString(value.title) &&
    isOptionalString(value.summary) &&
    isOneOf(value.productionStatus, PROD_STATUSES) &&
    isOneOf(value.aspectRatio, ASPECT_RATIOS) &&
    isStringArray(value.attachedVaultItemIds) &&
    isString(value.continuityNote) &&
    Array.isArray(value.shots) &&
    value.shots.every(isActivityShot) &&
    isPublishingMap(value.publishing) &&
    isNumber(value.createdAt) &&
    isNumber(value.updatedAt)
  );
}

function isSerializedMedia(value: unknown): value is SerializedMedia {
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

export function isPersonaOSExportPayload(value: unknown): value is PersonaOSExportPayload {
  if (!isRecord(value)) return false;
  return (
    value.schemaVersion === 1 &&
    value.app === 'PersonaOS' &&
    isString(value.exportedAt) &&
    isPersona(value.persona) &&
    Array.isArray(value.vaultItems) &&
    value.vaultItems.every(isVaultItem) &&
    Array.isArray(value.activities) &&
    value.activities.every(isActivity) &&
    Array.isArray(value.media) &&
    value.media.every(isSerializedMedia)
  );
}
