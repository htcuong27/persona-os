import { deleteMediaRecord } from '../../db/mediaService';
import { getTranslations } from '../../i18n/translations';
import type { Asset, Project } from '../../types/models';
import { createId } from '../../utils/id';
import { getActiveProject, isMediaUsedInProject, persistProjectUpdate } from '../helpers';
import type { AssetInput, AssetSlice, SliceCreator } from '../types';

export const createAssetSlice: SliceCreator<AssetSlice> = (set, get) => ({
  addAsset: async (input: AssetInput) => {
    const activeProject = getActiveProject(get());
    if (!activeProject) return;

    const now = Date.now();
    const newAsset: Asset = {
      id: createId('asset'),
      type: input.type,
      name: input.name.trim(),
      promptDescription: input.promptDescription.trim(),
      notes: input.notes?.trim() || undefined,
      referenceImageId: input.referenceImageId,
      createdAt: now,
      updatedAt: now,
    };

    const updatedProject: Project = {
      ...activeProject,
      assets: [...activeProject.assets, newAsset],
      updatedAt: now,
    };

    await persistProjectUpdate(updatedProject, set);
    get().addToast(getTranslations(get().language).toast.addedAsset(newAsset.name), 'success');
  },

  updateAsset: async (assetId: string, input: AssetInput) => {
    const activeProject = getActiveProject(get());
    if (!activeProject) return;

    const existing = activeProject.assets.find((a) => a.id === assetId);
    if (!existing) return;

    const now = Date.now();
    const updatedAsset: Asset = {
      ...existing,
      type: input.type,
      name: input.name.trim(),
      promptDescription: input.promptDescription.trim(),
      notes: input.notes?.trim() || undefined,
      referenceImageId: input.referenceImageId,
      updatedAt: now,
    };

    const updatedProject: Project = {
      ...activeProject,
      assets: activeProject.assets.map((a) => (a.id === assetId ? updatedAsset : a)),
      updatedAt: now,
    };

    await persistProjectUpdate(updatedProject, set);

    if (
      existing.referenceImageId &&
      existing.referenceImageId !== input.referenceImageId &&
      !isMediaUsedInProject(updatedProject, existing.referenceImageId)
    ) {
      await deleteMediaRecord(existing.referenceImageId);
    }

    get().addToast(getTranslations(get().language).toast.updatedAsset(updatedAsset.name), 'success');
  },

  deleteAsset: async (assetId: string) => {
    const activeProject = getActiveProject(get());
    if (!activeProject) return;

    const target = activeProject.assets.find((a) => a.id === assetId);
    if (!target) return;

    const now = Date.now();
    const updatedProject: Project = {
      ...activeProject,
      assets: activeProject.assets.filter((a) => a.id !== assetId),
      scenes: activeProject.scenes.map((scene) => ({
        ...scene,
        shots: scene.shots.map((shot) =>
          shot.assetIds.includes(assetId)
            ? {
                ...shot,
                assetIds: shot.assetIds.filter((id) => id !== assetId),
                updatedAt: now,
              }
            : shot,
        ),
      })),
      updatedAt: now,
    };

    await persistProjectUpdate(updatedProject, set);

    if (
      target.referenceImageId &&
      !isMediaUsedInProject(updatedProject, target.referenceImageId)
    ) {
      await deleteMediaRecord(target.referenceImageId);
    }

    get().addToast(getTranslations(get().language).toast.deletedAsset(target.name), 'info');
  },
});
