import { create } from 'zustand';
import type { Activity, Persona, TeamMember } from '../types/models';
import { createAutomationSlice } from './slices/automationSlice';
import { createMemorySlice } from './slices/memorySlice';
import { createPersonaSlice } from './slices/personaSlice';
import { createPlannerSlice } from './slices/plannerSlice';
import { createStudioSlice } from './slices/studioSlice';
import { createUiSlice } from './slices/uiSlice';
import { createV3Slice } from './slices/v3Slice';
import { createVaultSlice } from './slices/vaultSlice';
import type { PersonaStoreState } from './types';

export const usePersonaStore = create<PersonaStoreState>()((...a) => ({
  ...createPersonaSlice(...a),
  ...createVaultSlice(...a),
  ...createMemorySlice(...a),
  ...createPlannerSlice(...a),
  ...createStudioSlice(...a),
  ...createUiSlice(...a),
  ...createV3Slice(...a),
  ...createAutomationSlice(...a),
}));

export function selectActivePersona(state: PersonaStoreState): Persona | undefined {
  return state.personas.find((p) => p.id === state.activePersonaId);
}

export function selectActiveActivity(state: PersonaStoreState): Activity | undefined {
  return state.activities.find((a) => a.id === state.activeActivityId);
}

export function selectActiveMember(state: PersonaStoreState): TeamMember | undefined {
  return state.teamMembers.find((m) => m.id === state.activeMemberId);
}

export type {
  ActivityInput,
  ActivityPatch,
  ContinuityEntryInput,
  ContinuityEntryPatch,
  CreatePersonaInput,
  PersonaPatch,
  PersonaStoreState,
  RoutineTemplateInput,
  RoutineTemplatePatch,
  SaveTakeInput,
  ShotPatch,
  StoryArcInput,
  StoryArcPatch,
  VaultItemInput,
} from './types';
