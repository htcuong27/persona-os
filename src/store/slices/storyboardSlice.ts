import { deleteMediaRecord } from '../../db/mediaService';
import { getTranslations } from '../../i18n/translations';
import type { Project, Scene, Shot } from '../../types/models';
import { createId } from '../../utils/id';
import {
  getActiveProject,
  getFirstShotId,
  isMediaUsedInProject,
  normalizeSceneOrder,
  normalizeShotOrder,
  persistProjectUpdate,
} from '../helpers';
import type { ShotPatch, SliceCreator, StoryboardSlice } from '../types';

export const createStoryboardSlice: SliceCreator<StoryboardSlice> = (set, get) => ({
  selectedShotId: null,

  addScene: async (title?: string) => {
    const state = get();
    const t = getTranslations(state.language);
    const activeProject = getActiveProject(state);
    if (!activeProject) return;

    const nextIndex = activeProject.scenes.length + 1;
    const newScene: Scene = {
      id: createId('scene'),
      order: activeProject.scenes.length,
      title: title?.trim() || t.storyboard.sceneDefaultTitle(nextIndex),
      collapsed: false,
      shots: [],
    };

    const updatedProject: Project = {
      ...activeProject,
      scenes: [...activeProject.scenes, newScene],
      updatedAt: Date.now(),
    };

    await persistProjectUpdate(updatedProject, set);
    get().addToast(t.toast.addedScene(newScene.title), 'success');
  },

  renameScene: async (sceneId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;

    const activeProject = getActiveProject(get());
    if (!activeProject) return;

    const updatedProject: Project = {
      ...activeProject,
      scenes: activeProject.scenes.map((s) => (s.id === sceneId ? { ...s, title: trimmed } : s)),
      updatedAt: Date.now(),
    };

    await persistProjectUpdate(updatedProject, set);
  },

  toggleSceneCollapsed: async (sceneId: string) => {
    const activeProject = getActiveProject(get());
    if (!activeProject) return;

    const updatedProject: Project = {
      ...activeProject,
      scenes: activeProject.scenes.map((s) =>
        s.id === sceneId ? { ...s, collapsed: !s.collapsed } : s,
      ),
    };

    await persistProjectUpdate(updatedProject, set);
  },

  deleteScene: async (sceneId: string) => {
    const state = get();
    const activeProject = getActiveProject(state);
    if (!activeProject) return;

    const targetScene = activeProject.scenes.find((s) => s.id === sceneId);
    if (!targetScene) return;

    const removedShotIds = new Set(targetScene.shots.map((sh) => sh.id));
    const candidateMediaIds = targetScene.shots
      .map((sh) => sh.keyframeImageId)
      .filter((id): id is string => Boolean(id));

    const updatedProject: Project = {
      ...activeProject,
      scenes: normalizeSceneOrder(activeProject.scenes.filter((s) => s.id !== sceneId)),
      updatedAt: Date.now(),
    };

    const nextSelectedShotId =
      state.selectedShotId && removedShotIds.has(state.selectedShotId)
        ? getFirstShotId(updatedProject)
        : state.selectedShotId;

    await persistProjectUpdate(updatedProject, set, {
      extraState: { selectedShotId: nextSelectedShotId },
    });

    for (const mediaId of candidateMediaIds) {
      if (!isMediaUsedInProject(updatedProject, mediaId)) {
        await deleteMediaRecord(mediaId);
      }
    }

    get().addToast(getTranslations(get().language).toast.deletedScene(targetScene.title), 'info');
  },

  addShot: async (sceneId: string) => {
    const state = get();
    const t = getTranslations(state.language);
    const activeProject = getActiveProject(state);
    if (!activeProject) return;

    const scene = activeProject.scenes.find((s) => s.id === sceneId);
    if (!scene) return;

    const now = Date.now();
    const newShot: Shot = {
      id: createId('shot'),
      sceneId,
      order: scene.shots.length,
      title: t.storyboard.shotDefaultTitle(scene.shots.length + 1),
      durationSec: 5,
      assetIds: [],
      cameraAngle: 'medium-shot',
      cameraMotion: 'static',
      lighting: 'natural-daylight',
      action: '',
      audioDialogue: '',
      promptOverrides: {},
      createdAt: now,
      updatedAt: now,
    };

    const updatedProject: Project = {
      ...activeProject,
      scenes: activeProject.scenes.map((s) =>
        s.id === sceneId ? { ...s, collapsed: false, shots: [...s.shots, newShot] } : s,
      ),
      updatedAt: now,
    };

    await persistProjectUpdate(updatedProject, set, {
      extraState: { selectedShotId: newShot.id },
    });
  },

  updateShot: async (shotId: string, patch: ShotPatch) => {
    const activeProject = getActiveProject(get());
    if (!activeProject) return;

    let oldKeyframeId: string | undefined;
    const now = Date.now();

    const updatedProject: Project = {
      ...activeProject,
      scenes: activeProject.scenes.map((scene) => {
        if (!scene.shots.some((sh) => sh.id === shotId)) return scene;
        return {
          ...scene,
          shots: scene.shots.map((shot) => {
            if (shot.id !== shotId) return shot;
            oldKeyframeId = shot.keyframeImageId;
            return { ...shot, ...patch, updatedAt: now };
          }),
        };
      }),
      updatedAt: now,
    };

    const hasMediaChange = 'keyframeImageId' in patch;
    await persistProjectUpdate(updatedProject, set, { debounce: !hasMediaChange });

    if (
      hasMediaChange &&
      oldKeyframeId &&
      oldKeyframeId !== patch.keyframeImageId &&
      !isMediaUsedInProject(updatedProject, oldKeyframeId)
    ) {
      await deleteMediaRecord(oldKeyframeId);
    }
  },

  duplicateShot: async (sceneId: string, shotId: string) => {
    const state = get();
    const activeProject = getActiveProject(state);
    if (!activeProject) return;

    const scene = activeProject.scenes.find((s) => s.id === sceneId);
    if (!scene) return;

    const index = scene.shots.findIndex((sh) => sh.id === shotId);
    if (index === -1) return;

    const source = scene.shots[index];
    const t = getTranslations(state.language);
    const now = Date.now();
    const copy: Shot = {
      ...source,
      id: createId('shot'),
      title: `${source.title} ${t.storyboard.copySuffix}`,
      assetIds: [...source.assetIds],
      promptOverrides: { ...source.promptOverrides },
      createdAt: now,
      updatedAt: now,
    };

    const nextShots = [...scene.shots];
    nextShots.splice(index + 1, 0, copy);

    const updatedProject: Project = {
      ...activeProject,
      scenes: activeProject.scenes.map((s) =>
        s.id === sceneId ? { ...s, shots: normalizeShotOrder(nextShots) } : s,
      ),
      updatedAt: now,
    };

    await persistProjectUpdate(updatedProject, set, {
      extraState: { selectedShotId: copy.id },
    });
    get().addToast(t.toast.duplicatedShot(source.title), 'success');
  },

  deleteShot: async (sceneId: string, shotId: string) => {
    const state = get();
    const activeProject = getActiveProject(state);
    if (!activeProject) return;

    const scene = activeProject.scenes.find((s) => s.id === sceneId);
    const target = scene?.shots.find((sh) => sh.id === shotId);
    if (!scene || !target) return;

    const updatedProject: Project = {
      ...activeProject,
      scenes: activeProject.scenes.map((s) =>
        s.id === sceneId
          ? { ...s, shots: normalizeShotOrder(s.shots.filter((sh) => sh.id !== shotId)) }
          : s,
      ),
      updatedAt: Date.now(),
    };

    const nextSelectedShotId =
      state.selectedShotId === shotId ? getFirstShotId(updatedProject) : state.selectedShotId;

    await persistProjectUpdate(updatedProject, set, {
      extraState: { selectedShotId: nextSelectedShotId },
    });

    if (target.keyframeImageId && !isMediaUsedInProject(updatedProject, target.keyframeImageId)) {
      await deleteMediaRecord(target.keyframeImageId);
    }

    get().addToast(getTranslations(get().language).toast.deletedShot(target.title), 'info');
  },

  reorderShot: async (sceneId: string, fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;

    const activeProject = getActiveProject(get());
    if (!activeProject) return;

    const scene = activeProject.scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= scene.shots.length ||
      toIndex >= scene.shots.length
    ) {
      return;
    }

    const nextShots = [...scene.shots];
    const [moved] = nextShots.splice(fromIndex, 1);
    nextShots.splice(toIndex, 0, moved);

    const updatedProject: Project = {
      ...activeProject,
      scenes: activeProject.scenes.map((s) =>
        s.id === sceneId ? { ...s, shots: normalizeShotOrder(nextShots) } : s,
      ),
      updatedAt: Date.now(),
    };

    await persistProjectUpdate(updatedProject, set);
  },

  toggleAssetOnShot: async (shotId: string, assetId: string) => {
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
            const has = shot.assetIds.includes(assetId);
            return {
              ...shot,
              assetIds: has
                ? shot.assetIds.filter((id) => id !== assetId)
                : [...shot.assetIds, assetId],
              updatedAt: now,
            };
          }),
        };
      }),
      updatedAt: now,
    };

    await persistProjectUpdate(updatedProject, set);
  },
});
