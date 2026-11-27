import { create } from 'zustand';
import type { Project } from '../types/models';
import { createAssetSlice } from './slices/assetSlice';
import { createCompilerSlice } from './slices/compilerSlice';
import { createProjectSlice } from './slices/projectSlice';
import { createStoryboardSlice } from './slices/storyboardSlice';
import { createUiSlice } from './slices/uiSlice';
import type { ShotCraftState } from './types';

export const useShotCraftStore = create<ShotCraftState>()((...a) => ({
  ...createProjectSlice(...a),
  ...createAssetSlice(...a),
  ...createStoryboardSlice(...a),
  ...createCompilerSlice(...a),
  ...createUiSlice(...a),
}));

export function selectActiveProject(state: ShotCraftState): Project | undefined {
  return state.projects.find((p) => p.id === state.activeProjectId);
}

export type { AssetInput, ShotCraftState, ShotPatch } from './types';
