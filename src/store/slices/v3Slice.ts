import type { SliceCreator, V3Slice } from '../types';
import { createCopilotSlicePart } from './v3/copilotActions';
import { createSyncSlicePart } from './v3/syncActions';
import { createTeamSlicePart } from './v3/teamActions';

export const createV3Slice: SliceCreator<V3Slice> = (set, get, store) => ({
  ...createTeamSlicePart(set, get, store),
  ...createCopilotSlicePart(set, get, store),
  ...createSyncSlicePart(set, get, store),
});
