import { db } from '../../db/database';
import { createId } from '../../utils/id';
import {
  LANGUAGE_STORAGE_KEY,
  META_ACTIVE_TAB,
  META_LANGUAGE,
  readInitialLanguage,
} from '../helpers';
import type { SliceCreator, UiSlice } from '../types';

export const createUiSlice: SliceCreator<UiSlice> = (set) => ({
  activeTab: 'planner',
  viewMode: 'grid',
  language: readInitialLanguage(),
  toasts: [],

  setActiveTab: async (tab) => {
    set({ activeTab: tab });
    await db.meta.put({ key: META_ACTIVE_TAB, value: tab });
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

  addToast: (message, variant = 'info') => {
    const id = createId('toast');
    set((state) => ({
      toasts: [...state.toasts, { id, message, variant }],
    }));
    window.setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 3200);
  },

  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
});
