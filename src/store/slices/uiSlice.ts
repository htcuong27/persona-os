import { db } from '../../db/database';
import type { Language, StoryboardViewMode, ToastVariant } from '../../types/models';
import { createId } from '../../utils/id';
import { META_LANGUAGE, readInitialLanguage, syncDocumentLanguage } from '../helpers';
import type { SliceCreator, UiSlice } from '../types';

export const createUiSlice: SliceCreator<UiSlice> = (set, get) => ({
  viewMode: 'grid',
  language: readInitialLanguage(),
  toasts: [],

  setLanguage: async (language: Language) => {
    syncDocumentLanguage(language);
    set({ language });
    await db.meta.put({ key: META_LANGUAGE, value: language });
  },

  setViewMode: (mode: StoryboardViewMode) => set({ viewMode: mode }),

  selectShot: (shotId: string | null) => set({ selectedShotId: shotId }),

  addToast: (message: string, variant: ToastVariant = 'info') => {
    const id = createId('toast');
    set((state) => ({
      toasts: [...state.toasts, { id, message, variant }],
    }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, 3200);
  },

  dismissToast: (id: string) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
});
