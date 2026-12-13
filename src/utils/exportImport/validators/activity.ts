import type {
  Activity,
  ActivityShot,
  CameraAngle,
  CameraMotion,
  ChannelPerformance,
  ChannelPublishEntry,
  LightingStyle,
  ReferenceSnapshot,
  SavedTake,
  SocialPlatform,
  VaultItemSnapshot,
} from '../../../types/models';
import { isIdentityDNA, isStageAssignees, isStageHandoffLog } from './entities';
import {
  ASPECT_RATIOS,
  PLATFORMS,
  PROD_STATUSES,
  PUBLISH_STATUSES,
  SHEET_TAGS,
  SHOT_ROLES,
  VAULT_TYPES,
  WORKFLOW_STAGES_LIST,
  isCompilerMode,
  isCompilerTarget,
  isNumber,
  isOneOf,
  isOptionalBoolean,
  isOptionalNumber,
  isOptionalString,
  isRecord,
  isString,
  isStringArray,
} from './primitives';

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
    isOptionalString(value.label) &&
    isOptionalBoolean(value.isFinal) &&
    isNumber(value.savedAt) &&
    isCompilerMode(value.mode) &&
    isCompilerTarget(value.target) &&
    isString(value.promptText) &&
    isOptionalString(value.negativePrompt) &&
    isOptionalString(value.resultThumbnailMediaId) &&
    isOptionalString(value.localMediaRelativePath) &&
    isOptionalString(value.localMediaFileName) &&
    isOptionalString(value.localMediaMimeType) &&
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
    (value.takes === undefined ||
      (Array.isArray(value.takes) && value.takes.every(isSavedTake))) &&
    isNumber(value.createdAt) &&
    isNumber(value.updatedAt)
  );
}

function isChannelPerformance(value: unknown): value is ChannelPerformance {
  if (!isRecord(value)) return false;
  return (
    isOptionalNumber(value.views) &&
    isOptionalNumber(value.likes) &&
    isOptionalNumber(value.comments) &&
    isOptionalNumber(value.shares) &&
    isOptionalNumber(value.saves) &&
    isOptionalNumber(value.affiliateOrders) &&
    isOptionalString(value.revenueNote) &&
    isOptionalString(value.notes) &&
    isOptionalNumber(value.updatedAt)
  );
}

function isChannelPublishEntry(value: unknown): value is ChannelPublishEntry {
  if (!isRecord(value)) return false;
  return (
    isOneOf(value.status, PUBLISH_STATUSES) &&
    (value.delivery === undefined || isOneOf(value.delivery, ['cloud', 'accepted', 'failed', 'unknown'])) &&
    isString(value.hook) &&
    isString(value.caption) &&
    isString(value.hashtags) &&
    isOptionalString(value.scheduledAt) &&
    isOptionalString(value.postUrl) &&
    (value.performance === undefined || isChannelPerformance(value.performance))
  );
}

function isPublishingMap(value: unknown): value is Record<SocialPlatform, ChannelPublishEntry> {
  if (!isRecord(value)) return false;
  return PLATFORMS.every((platform) => isChannelPublishEntry(value[platform]));
}

export function isActivity(value: unknown): value is Activity {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.personaId) &&
    isString(value.date) &&
    isString(value.timeSlot) &&
    isString(value.title) &&
    isOptionalString(value.summary) &&
    isOptionalString(value.storyArcId) &&
    isOptionalString(value.routineTemplateId) &&
    (value.workflowStage === undefined || isOneOf(value.workflowStage, WORKFLOW_STAGES_LIST)) &&
    (value.stageAssignees === undefined || isStageAssignees(value.stageAssignees)) &&
    (value.handoffLogs === undefined ||
      (Array.isArray(value.handoffLogs) && value.handoffLogs.every(isStageHandoffLog))) &&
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
