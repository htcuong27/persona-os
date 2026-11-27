import { db } from '../../db/database';
import { deleteProjectMedia } from '../../db/mediaService';
import { createEmptyProject, createSeedProject } from '../../db/seedData';
import { getTranslations } from '../../i18n/translations';
import type { Language, MediaRecord, Project } from '../../types/models';
import {
  cancelPendingProjectWrite,
  flushPendingProjectWrites,
  getFirstShotId,
  META_ACTIVE_PROJECT,
  META_LANGUAGE,
  META_SEEDED,
  persistProjectUpdate,
  syncDocumentLanguage,
} from '../helpers';
import type { ProjectSlice, SliceCreator } from '../types';

export const createProjectSlice: SliceCreator<ProjectSlice> = (set, get) => ({
  projects: [],
  activeProjectId: null,
  isHydrated: false,
  isLoading: true,

  hydrate: async () => {
    set({ isLoading: true });
    try {
      const savedLangMeta = await db.meta.get(META_LANGUAGE);
      const resolvedLanguage: Language =
        savedLangMeta?.value === 'en' || savedLangMeta?.value === 'vi'
          ? savedLangMeta.value
          : get().language;
      syncDocumentLanguage(resolvedLanguage);
      const t = getTranslations(resolvedLanguage);

      let projects = await db.projects.orderBy('createdAt').toArray();
      const seededMeta = await db.meta.get(META_SEEDED);

      if (projects.length === 0 && !seededMeta) {
        const seedProject = createSeedProject();
        await db.projects.put(seedProject);
        await db.meta.put({ key: META_SEEDED, value: 'true' });
        await db.meta.put({ key: META_ACTIVE_PROJECT, value: seedProject.id });
        projects = [seedProject];
      } else if (projects.length === 0) {
        const fallback = createEmptyProject(t.projects.untitledProject);
        await db.projects.put(fallback);
        await db.meta.put({ key: META_ACTIVE_PROJECT, value: fallback.id });
        projects = [fallback];
      }

      const savedActiveMeta = await db.meta.get(META_ACTIVE_PROJECT);
      const validActive =
        projects.find((p) => p.id === savedActiveMeta?.value) ?? projects[0];

      set({
        projects,
        activeProjectId: validActive.id,
        selectedShotId: getFirstShotId(validActive),
        activeCompiler: validActive.defaultCompiler ?? 'veo-3.1',
        language: resolvedLanguage,
        isHydrated: true,
        isLoading: false,
      });
    } catch (error) {
      const t = getTranslations(get().language);
      const msg = error instanceof Error ? error.message : t.toast.loadFailed;
      set({ isHydrated: true, isLoading: false });
      get().addToast(msg, 'error');
    }
  },

  setActiveProject: async (projectId: string) => {
    flushPendingProjectWrites();
    const target = get().projects.find((p) => p.id === projectId);
    if (!target) return;

    set({
      activeProjectId: projectId,
      selectedShotId: getFirstShotId(target),
      activeCompiler: target.defaultCompiler ?? 'veo-3.1',
    });
    await db.meta.put({ key: META_ACTIVE_PROJECT, value: projectId });
  },

  createProject: async (name: string, description?: string) => {
    const t = getTranslations(get().language);
    const newProject = createEmptyProject(name, description);
    await db.projects.put(newProject);
    await db.meta.put({ key: META_ACTIVE_PROJECT, value: newProject.id });

    set((state) => ({
      projects: [...state.projects, newProject],
      activeProjectId: newProject.id,
      selectedShotId: null,
    }));
    get().addToast(t.toast.createdProject(newProject.name), 'success');
  },

  renameProject: async (projectId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;

    const existing = get().projects.find((p) => p.id === projectId);
    if (!existing) return;

    const t = getTranslations(get().language);
    const updated: Project = {
      ...existing,
      name: trimmed,
      updatedAt: Date.now(),
    };
    await persistProjectUpdate(updated, set);
    get().addToast(t.toast.renamedProject(trimmed), 'success');
  },

  deleteProject: async (projectId: string) => {
    const state = get();
    const t = getTranslations(state.language);
    const target = state.projects.find((p) => p.id === projectId);
    if (!target) return;

    cancelPendingProjectWrite(projectId);
    await db.projects.delete(projectId);
    await deleteProjectMedia(projectId);

    let remaining = state.projects.filter((p) => p.id !== projectId);
    if (remaining.length === 0) {
      const fallback = createEmptyProject(t.projects.untitledProject);
      await db.projects.put(fallback);
      remaining = [fallback];
    }

    const nextActive =
      state.activeProjectId === projectId
        ? remaining[0]
        : (remaining.find((p) => p.id === state.activeProjectId) ?? remaining[0]);

    await db.meta.put({ key: META_ACTIVE_PROJECT, value: nextActive.id });

    set({
      projects: remaining,
      activeProjectId: nextActive.id,
      selectedShotId:
        state.activeProjectId === projectId
          ? getFirstShotId(nextActive)
          : state.selectedShotId,
    });
    get().addToast(t.toast.deletedProject(target.name), 'info');
  },

  importProjectPayload: async (project: Project, mediaRecords: MediaRecord[]) => {
    if (mediaRecords.length > 0) {
      await db.media.bulkPut(mediaRecords);
    }
    await db.projects.put(project);
    await db.meta.put({ key: META_ACTIVE_PROJECT, value: project.id });

    set((state) => ({
      projects: [...state.projects, project],
      activeProjectId: project.id,
      selectedShotId: getFirstShotId(project),
      activeCompiler: project.defaultCompiler ?? 'veo-3.1',
    }));
    get().addToast(getTranslations(get().language).toast.importedProject(project.name), 'success');
  },
});
