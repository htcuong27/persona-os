import { getTranslations } from '../../i18n/translations';
import type { CompilerTarget, Project } from '../../types/models';
import { getActiveProject, persistProjectUpdate } from '../helpers';
import type { CompilerSlice, SliceCreator } from '../types';

export const createCompilerSlice: SliceCreator<CompilerSlice> = (set, get) => ({
  activeCompiler: 'veo-3.1',

  setActiveCompiler: async (target: CompilerTarget) => {
    set({ activeCompiler: target });
    const activeProject = getActiveProject(get());
    if (!activeProject || activeProject.defaultCompiler === target) return;

    const updatedProject: Project = {
      ...activeProject,
      defaultCompiler: target,
      updatedAt: Date.now(),
    };
    await persistProjectUpdate(updatedProject, set);
  },

  setShotPromptOverride: async (shotId: string, target: CompilerTarget, value: string) => {
    const activeProject = getActiveProject(get());
    if (!activeProject) return;

    const now = Date.now();
    const updatedProject: Project = {
      ...activeProject,
      scenes: activeProject.scenes.map((scene) => {
        if (!scene.shots.some((sh) => sh.id === shotId)) return scene;
        return {
          ...scene,
          shots: scene.shots.map((shot) =>
            shot.id === shotId
              ? {
                  ...shot,
                  promptOverrides: { ...shot.promptOverrides, [target]: value },
                  updatedAt: now,
                }
              : shot,
          ),
        };
      }),
      updatedAt: now,
    };

    await persistProjectUpdate(updatedProject, set, { debounce: true });
  },

  clearShotPromptOverride: async (shotId: string, target: CompilerTarget) => {
    const activeProject = getActiveProject(get());
    if (!activeProject) return;

    const now = Date.now();
    const updatedProject: Project = {
      ...activeProject,
      scenes: activeProject.scenes.map((scene) => {
        if (!scene.shots.some((sh) => sh.id === shotId)) return scene;
        return {
          ...scene,
          shots: scene.shots.map((shot) => {
            if (shot.id !== shotId) return shot;
            const nextOverrides = { ...shot.promptOverrides };
            delete nextOverrides[target];
            return { ...shot, promptOverrides: nextOverrides, updatedAt: now };
          }),
        };
      }),
      updatedAt: now,
    };

    await persistProjectUpdate(updatedProject, set);
    get().addToast(getTranslations(get().language).toast.resetPrompt, 'info');
  },
});
