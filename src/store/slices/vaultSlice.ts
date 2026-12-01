import { db } from '../../db/database';
import { deleteMediaIfUnreferenced } from '../../db/mediaService';
import { getTranslations } from '../../i18n/translations';
import type { VaultItem } from '../../types/models';
import { createId } from '../../utils/id';
import type { SliceCreator, VaultSlice } from '../types';

export const createVaultSlice: SliceCreator<VaultSlice> = (set, get) => ({
  addVaultItem: async (input) => {
    const personaId = get().activePersonaId;
    if (!personaId) return;

    const now = Date.now();
    const newItem: VaultItem = {
      id: createId('vault'),
      personaId,
      type: input.type,
      name: input.name.trim(),
      promptDescription: input.promptDescription.trim(),
      notes: input.notes?.trim() || undefined,
      sheetTag: input.type === 'character-sheet' ? input.sheetTag ?? 'front' : undefined,
      referenceImageId: input.referenceImageId,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    await db.vaultItems.put(newItem);

    // Nếu là Character Sheet đầu tiên và Persona chưa có bộ mặc định -> tự chọn làm mặc định
    const persona = get().personas.find((p) => p.id === personaId);
    if (
      persona &&
      newItem.type === 'character-sheet' &&
      persona.defaultCharacterSheetIds.length === 0
    ) {
      const updatedPersona = {
        ...persona,
        defaultCharacterSheetIds: [newItem.id],
        updatedAt: now,
      };
      await db.personas.put(updatedPersona);
      set((state) => ({
        personas: state.personas.map((p) => (p.id === personaId ? updatedPersona : p)),
        vaultItems: [newItem, ...state.vaultItems],
      }));
    } else {
      set((state) => ({
        vaultItems: [newItem, ...state.vaultItems],
      }));
    }

    get().addToast(getTranslations(get().language).toast.addedVaultItem(newItem.name), 'success');
  },

  updateVaultItem: async (itemId, input) => {
    const personaId = get().activePersonaId;
    const existing = get().vaultItems.find((item) => item.id === itemId);
    if (!personaId || !existing) return;

    const nextPrompt = input.promptDescription.trim();
    const imageChanged = existing.referenceImageId !== input.referenceImageId;
    const promptChanged = existing.promptDescription !== nextPrompt;
    const nextVersion = imageChanged || promptChanged ? existing.version + 1 : existing.version;

    const updated: VaultItem = {
      ...existing,
      type: input.type,
      name: input.name.trim(),
      promptDescription: nextPrompt,
      notes: input.notes?.trim() || undefined,
      sheetTag: input.type === 'character-sheet' ? input.sheetTag ?? existing.sheetTag ?? 'front' : undefined,
      referenceImageId: input.referenceImageId,
      version: nextVersion,
      updatedAt: Date.now(),
    };

    await db.vaultItems.put(updated);
    set((state) => ({
      vaultItems: state.vaultItems.map((item) => (item.id === itemId ? updated : item)),
    }));

    // Reference-Safe GC: chỉ xóa ảnh cũ nếu KHÔNG nằm trong bất kỳ SavedTake.snapshot nào
    if (imageChanged && existing.referenceImageId) {
      await deleteMediaIfUnreferenced(personaId, existing.referenceImageId);
    }

    get().addToast(
      getTranslations(get().language).toast.updatedVaultItem(updated.name, updated.version),
      'success',
    );
  },

  deleteVaultItem: async (itemId) => {
    const personaId = get().activePersonaId;
    const existing = get().vaultItems.find((item) => item.id === itemId);
    if (!personaId || !existing) return;

    await db.vaultItems.delete(itemId);

    const persona = get().personas.find((p) => p.id === personaId);
    const updatedPersona = persona
      ? {
          ...persona,
          defaultCharacterSheetIds: persona.defaultCharacterSheetIds.filter((id) => id !== itemId),
          updatedAt: Date.now(),
        }
      : undefined;

    if (updatedPersona) {
      await db.personas.put(updatedPersona);
    }

    const updatedActivities = get().activities.map((activity) => {
      const hasOnActivity = activity.attachedVaultItemIds.includes(itemId);
      const hasOnShots = activity.shots.some(
        (s) => s.characterSheetIds.includes(itemId) || s.vaultItemIds.includes(itemId),
      );
      if (!hasOnActivity && !hasOnShots) return activity;
      return {
        ...activity,
        attachedVaultItemIds: activity.attachedVaultItemIds.filter((id) => id !== itemId),
        shots: activity.shots.map((s) => ({
          ...s,
          characterSheetIds: s.characterSheetIds.filter((id) => id !== itemId),
          vaultItemIds: s.vaultItemIds.filter((id) => id !== itemId),
        })),
        updatedAt: Date.now(),
      };
    });

    await db.activities.bulkPut(updatedActivities);

    const updatedStoryArcs = get().storyArcs.map((arc) => {
      if (!arc.graphNodes?.some((node) => node.vaultItemIds.includes(itemId))) return arc;
      return {
        ...arc,
        graphNodes: arc.graphNodes.map((node) => ({
          ...node,
          vaultItemIds: node.vaultItemIds.filter((id) => id !== itemId),
        })),
        updatedAt: Date.now(),
      };
    });
    const changedArcs = updatedStoryArcs.filter((arc, idx) => arc !== get().storyArcs[idx]);
    if (changedArcs.length > 0) {
      await db.storyArcs.bulkPut(changedArcs);
    }

    set((state) => ({
      personas: updatedPersona
        ? state.personas.map((p) => (p.id === personaId ? updatedPersona : p))
        : state.personas,
      vaultItems: state.vaultItems.filter((item) => item.id !== itemId),
      activities: updatedActivities,
      storyArcs: updatedStoryArcs,
    }));

    // Reference-Safe GC: ảnh của VaultItem vẫn được giữ nếu có SavedTake.snapshot trỏ tới nó
    if (existing.referenceImageId) {
      await deleteMediaIfUnreferenced(personaId, existing.referenceImageId);
    }

    get().addToast(getTranslations(get().language).toast.deletedVaultItem(existing.name), 'info');
  },

  toggleDefaultCharacterSheet: async (itemId) => {
    const personaId = get().activePersonaId;
    const persona = get().personas.find((p) => p.id === personaId);
    if (!persona) return;

    const exists = persona.defaultCharacterSheetIds.includes(itemId);
    const nextIds = exists
      ? persona.defaultCharacterSheetIds.filter((id) => id !== itemId)
      : [...persona.defaultCharacterSheetIds, itemId];

    const updatedPersona = {
      ...persona,
      defaultCharacterSheetIds: nextIds,
      updatedAt: Date.now(),
    };

    await db.personas.put(updatedPersona);
    set((state) => ({
      personas: state.personas.map((p) => (p.id === personaId ? updatedPersona : p)),
    }));
  },
});
