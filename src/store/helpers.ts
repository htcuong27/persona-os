import { db } from '../db/database';
import type { Language, Project, Scene, Shot } from '../types/models';
import type { ShotCraftState } from './types';

export const META_ACTIVE_PROJECT = 'activeProjectId';
export const META_SEEDED = 'seeded';
export const META_LANGUAGE = 'language';
const STORAGE_LANGUAGE_KEY = 'shotcraft-language';

const PERSIST_DEBOUNCE_MS = 180;
const pendingWrites = new Map<string, { project: Project; timerId: number }>();

export function flushPendingProjectWrites(): void {
  for (const [projectId, entry] of pendingWrites.entries()) {
    window.clearTimeout(entry.timerId);
    pendingWrites.delete(projectId);
    void db.projects.put(entry.project);
  }
}

export function cancelPendingProjectWrite(projectId: string): void {
  const entry = pendingWrites.get(projectId);
  if (entry) {
    window.clearTimeout(entry.timerId);
    pendingWrites.delete(projectId);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', flushPendingProjectWrites);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushPendingProjectWrites();
    }
  });
}

export function readInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_LANGUAGE_KEY);
    if (saved === 'en' || saved === 'vi') {
      return saved;
    }
  } catch {
    // Ignore storage errors (e.g. private browsing)
  }
  return 'vi';
}

export function syncDocumentLanguage(language: Language): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language;
  }
  try {
    window.localStorage.setItem(STORAGE_LANGUAGE_KEY, language);
  } catch {
    // Ignore storage errors
  }
}

export function getActiveProject(state: ShotCraftState): Project | undefined {
  return state.projects.find((p) => p.id === state.activeProjectId);
}

export function getFirstShotId(project: Project | undefined): string | null {
  if (!project) return null;
  for (const scene of project.scenes) {
    if (scene.shots.length > 0) {
      return scene.shots[0].id;
    }
  }
  return null;
}

export function isMediaUsedInProject(project: Project, mediaId: string): boolean {
  if (project.assets.some((a) => a.referenceImageId === mediaId)) return true;
  for (const scene of project.scenes) {
    if (scene.shots.some((s) => s.keyframeImageId === mediaId)) return true;
  }
  return false;
}

export function normalizeShotOrder(shots: Shot[]): Shot[] {
  return shots.map((shot, idx) => ({ ...shot, order: idx }));
}

export function normalizeSceneOrder(scenes: Scene[]): Scene[] {
  return scenes.map((scene, idx) => ({ ...scene, order: idx }));
}

interface PersistOptions {
  extraState?: Partial<ShotCraftState>;
  debounce?: boolean;
}

export async function persistProjectUpdate(
  updatedProject: Project,
  set: (fn: (s: ShotCraftState) => Partial<ShotCraftState>) => void,
  options?: PersistOptions,
): Promise<void> {
  set((s) => ({
    projects: s.projects.map((p) => (p.id === updatedProject.id ? updatedProject : p)),
    ...options?.extraState,
  }));

  if (options?.debounce) {
    cancelPendingProjectWrite(updatedProject.id);
    const timerId = window.setTimeout(() => {
      pendingWrites.delete(updatedProject.id);
      void db.projects.put(updatedProject);
    }, PERSIST_DEBOUNCE_MS);
    pendingWrites.set(updatedProject.id, { project: updatedProject, timerId });
    return;
  }

  cancelPendingProjectWrite(updatedProject.id);
  await db.projects.put(updatedProject);
}
