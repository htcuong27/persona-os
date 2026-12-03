import type {
  Activity,
  ActivityShot,
  ChannelPublishEntry,
  IdentityDNA,
  Persona,
  PersonaAutomationConfig,
  SavedTake,
  SocialPlatform,
  VaultItem,
} from '../src/types/models';
import { createDefaultAutomationConfig } from '../src/utils/automation/defaults';

export const identity: IdentityDNA = {
  ageRange: '24',
  faceAndHair: 'oval face, long wavy black hair',
  bodyAndBuild: 'slim athletic build',
  voiceAndPacing: 'warm, upbeat cadence',
  personality: 'warm & witty',
  catchphrases: 'Chill thoi!',
  filmingStyle: 'handheld 9:16 lifestyle vlog',
};

export const persona: Persona = {
  id: 'p1',
  name: 'Linh AI',
  niche: 'Lifestyle',
  bio: 'Coffee lover',
  identity,
  defaultCharacterSheetIds: ['v_char'],
  defaultImageCompiler: 'flux',
  defaultVideoCompiler: 'kling-3.0',
  createdAt: 1,
  updatedAt: 1,
};

export const vaultItems: VaultItem[] = [
  {
    id: 'v_char',
    personaId: 'p1',
    type: 'character-sheet',
    name: 'Linh Front',
    promptDescription: 'young Vietnamese woman portrait',
    version: 1,
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: 'v_out',
    personaId: 'p1',
    type: 'wardrobe',
    name: 'Cream Trench',
    promptDescription: 'tailored cream trench coat',
    version: 1,
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: 'v_loc',
    personaId: 'p1',
    type: 'location',
    name: 'Saigon Cafe',
    promptDescription: 'sunlit minimalist cafe',
    version: 1,
    createdAt: 1,
    updatedAt: 1,
  },
];

export function makeShot(id: string, overrides: Partial<ActivityShot> = {}): ActivityShot {
  return {
    id,
    order: 0,
    role: 'hook',
    title: 'Shot 1',
    durationSec: 5,
    keyframeImageId: undefined,
    characterSheetIds: ['v_char'],
    vaultItemIds: ['v_out', 'v_loc'],
    cameraAngle: 'close-up',
    cameraMotion: 'dolly-in',
    lighting: 'natural-daylight',
    action: 'sips iced latte and smiles at camera',
    audioDialogue: 'Morning Saigon!',
    promptOverrides: {},
    takes: [],
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

function makePubEntry(overrides: Partial<ChannelPublishEntry> = {}): ChannelPublishEntry {
  return {
    status: 'pending',
    hook: '',
    caption: '',
    hashtags: '',
    ...overrides,
  };
}

export function makePublishingMap(
  overrides: Partial<ChannelPublishEntry> = {},
): Record<SocialPlatform, ChannelPublishEntry> {
  return {
    tiktok: makePubEntry(overrides),
    instagram: makePubEntry(overrides),
    youtube: makePubEntry(overrides),
    facebook: makePubEntry(overrides),
  };
}

export function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: 'act1',
    personaId: 'p1',
    date: '2026-12-01',
    timeSlot: '08:00',
    title: 'Morning Coffee',
    summary: 'Starts the day',
    workflowStage: 'script',
    productionStatus: 'idea',
    aspectRatio: '9:16',
    attachedVaultItemIds: ['v_out', 'v_loc'],
    continuityNote: '',
    shots: [],
    publishing: makePublishingMap(),
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

export function makeFinalTake(): SavedTake {
  return {
    id: 'take_1',
    isFinal: true,
    savedAt: 1,
    mode: 'image',
    target: 'flux',
    promptText: 'prompt text',
    snapshot: {
      capturedAt: 1,
      personaName: persona.name,
      identity,
      usedVaultItems: [],
    },
  };
}

export function makeConfig(overrides: Partial<PersonaAutomationConfig> = {}): PersonaAutomationConfig {
  return {
    ...createDefaultAutomationConfig('p1'),
    enabled: true,
    ...overrides,
  };
}
