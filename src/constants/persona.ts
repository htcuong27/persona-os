import type {
  ChannelPublishEntry,
  ChannelPublishStatus,
  CharacterSheetTag,
  IdentityDNA,
  ImageCompilerTarget,
  ProductionStatus,
  ShotRole,
  SocialPlatform,
  VaultItemType,
  VideoCompilerTarget,
} from '../types/models';

export const VAULT_ITEM_TYPES: readonly VaultItemType[] = [
  'character-sheet',
  'wardrobe',
  'location',
  'prop',
  'supporting-cast',
];

export const CHARACTER_SHEET_TAGS: readonly CharacterSheetTag[] = [
  'front',
  'three-quarter',
  'profile',
  'full-body',
  'happy',
  'surprised',
  'focused',
  'other',
];

export const PRODUCTION_STATUSES: readonly ProductionStatus[] = [
  'idea',
  'storyboarding',
  'generating',
  'post-production',
  'ready',
];

export const SHOT_ROLES: readonly ShotRole[] = ['hook', 'body', 'twist', 'cta'];

export const SOCIAL_PLATFORMS: readonly SocialPlatform[] = [
  'tiktok',
  'instagram',
  'youtube',
  'facebook',
];

export const CHANNEL_PUBLISH_STATUSES: readonly ChannelPublishStatus[] = [
  'pending',
  'scheduled',
  'published',
  'skipped',
];

/** V1 mặc định ưu tiên 1 đích Ảnh + 1 đích Video */
export const DEFAULT_IMAGE_COMPILER: ImageCompilerTarget = 'flux';
export const DEFAULT_VIDEO_COMPILER: VideoCompilerTarget = 'kling-3.0';

export const EMPTY_IDENTITY_DNA: IdentityDNA = {
  ageRange: '',
  faceAndHair: '',
  bodyAndBuild: '',
  voiceAndPacing: '',
  personality: '',
  catchphrases: '',
  filmingStyle: '',
};

export function createEmptyPublishingMap(): Record<SocialPlatform, ChannelPublishEntry> {
  return {
    tiktok: { status: 'pending', hook: '', caption: '', hashtags: '' },
    instagram: { status: 'pending', hook: '', caption: '', hashtags: '' },
    youtube: { status: 'pending', hook: '', caption: '', hashtags: '' },
    facebook: { status: 'pending', hook: '', caption: '', hashtags: '' },
  };
}
