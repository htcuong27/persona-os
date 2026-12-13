import { db } from '../../db/database';
import { createId } from '../../utils/id';
import {
  LANGUAGE_STORAGE_KEY,
  META_ACTIVE_TAB,
  META_LANGUAGE,
  META_TEAM_MODE,
  readInitialLanguage,
} from '../helpers';
import type { SliceCreator, UiSlice } from '../types';

export const createUiSlice: SliceCreator<UiSlice> = (set, get) => ({
  activeTab: 'planner',
  vaultSubTab: 'assets',
  studioSurface: 'storyboard',
  automationSubTab: 'control',
  viewMode: 'list',
  language: readInitialLanguage(),
  toasts: [],
  settingsModalOpen: false,
  settingsModalSection: 'general',
  copilotDrawerOpen: false,
  teamModeEnabled: false,

  setActiveTab: async (tab) => {
    if (tab === 'copilot') {
      set({ copilotDrawerOpen: true });
      return;
    }
    if (tab === 'memory') {
      set({ activeTab: 'vault', vaultSubTab: 'memory' });
      await db.meta.put({ key: META_ACTIVE_TAB, value: 'vault' });
      return;
    }
    set({ activeTab: tab, focusActivityId: null });
    await db.meta.put({ key: META_ACTIVE_TAB, value: tab });
  },

  setVaultSubTab: (subTab) => {
    set({ vaultSubTab: subTab });
  },

  setStudioSurface: (studioSurface) => {
    set({ studioSurface, focusOutput: false });
  },

  setAutomationSubTab: (automationSubTab) => {
    set({ automationSubTab });
  },

  setViewMode: (mode) => {
    set({ viewMode: mode });
  },

  setLanguage: async (language) => {
    set({ language });
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    }
    await db.meta.put({ key: META_LANGUAGE, value: language });
  },

  openSettingsModal: (section = 'general') => {
    set({ settingsModalOpen: true, settingsModalSection: section });
  },

  closeSettingsModal: () => {
    set({ settingsModalOpen: false });
  },

  setCopilotDrawerOpen: (open) => {
    set({ copilotDrawerOpen: open });
  },

  setTeamModeEnabled: async (enabled) => {
    const resetTab = !enabled && get().activeTab === 'team';
    set({
      teamModeEnabled: enabled,
      ...(resetTab ? { activeTab: 'planner' } : {}),
    });
    await db.meta.put({ key: META_TEAM_MODE, value: String(enabled) });
    if (resetTab) {
      await db.meta.put({ key: META_ACTIVE_TAB, value: 'planner' });
    }
  },

  addToast: (message, variant = 'info', action) => {
    const id = createId('toast');
    set((state) => ({
      toasts: [...state.toasts, { id, message, variant, action }],
    }));
    const durationMs = variant === 'error' || action ? 6500 : 3400;
    window.setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, durationMs);
  },

  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
});
