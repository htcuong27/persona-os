import { useCallback } from 'react';
import {
  extractVideoThumbnailFile,
  type LocalMediaFileEntry,
} from '../../db/localFolderService';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { getShotTakes, resolveEffectiveVaultItems } from '../../store/helpers';
import { usePersonaStore } from '../../store/usePersonaStore';
import type {
  Activity,
  ActivityShot,
  CompilerMode,
  Persona,
  VaultItem,
  VaultItemType,
} from '../../types/models';
import { compileShotPrompt } from '../../utils/compilers';
import type { ActiveCompiledPrompt } from '../inspector/DualPromptCompilerPanel';

interface UseStudioActionsParams {
  persona: Persona | undefined;
  activity: Activity | undefined;
  selectedShot: ActivityShot | undefined;
  vaultItems: VaultItem[];
  localFiles: LocalMediaFileEntry[];
}

export function useStudioActions({
  persona,
  activity,
  selectedShot,
  vaultItems,
  localFiles,
}: UseStudioActionsParams) {
  const selectShot = usePersonaStore((s) => s.selectShot);
  const saveTake = usePersonaStore((s) => s.saveTake);
  const toggleShotCharacterSheet = usePersonaStore((s) => s.toggleShotCharacterSheet);
  const toggleShotVaultItem = usePersonaStore((s) => s.toggleShotVaultItem);
  const updateShot = usePersonaStore((s) => s.updateShot);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const compilePromptForShot = useCallback(
    (shot: ActivityShot, mode: CompilerMode): ActiveCompiledPrompt | null => {
      if (!persona || !activity) return null;
      const target =
        mode === 'image' ? persona.defaultImageCompiler : persona.defaultVideoCompiler;
      const resolvedVaultItems = resolveEffectiveVaultItems(
        persona,
        activity,
        shot,
        vaultItems,
      );
      const compiled = compileShotPrompt(target, {
        personaName: persona.name,
        identity: persona.identity,
        shot,
        resolvedVaultItems,
        aspectRatio: activity.aspectRatio,
      });
      return {
        mode,
        target,
        promptText: shot.promptOverrides[target] ?? compiled.prompt,
        negativePrompt: compiled.negativePrompt,
      };
    },
    [persona, activity, vaultItems],
  );

  const compileCurrentPromptDraft = useCallback((): ActiveCompiledPrompt | null => {
    if (!selectedShot) return null;
    const mode = usePersonaStore.getState().activeCompilerMode;
    return compilePromptForShot(selectedShot, mode);
  }, [selectedShot, compilePromptForShot]);

  const handleQuickSaveTake = useCallback(
    async (draftOverride?: ActiveCompiledPrompt) => {
      if (!activity || !selectedShot) return;
      const draft = draftOverride ?? compileCurrentPromptDraft();
      if (!draft) return;
      const takes = getShotTakes(selectedShot);
      await saveTake(activity.id, selectedShot.id, {
        label: `Take ${takes.length + 1}`,
        markAsFinal: true,
        mode: draft.mode,
        target: draft.target,
        promptText: draft.promptText,
        negativePrompt: draft.negativePrompt,
      });
    },
    [activity, selectedShot, compileCurrentPromptDraft, saveTake],
  );

  const handleDropImageOnShot = useCallback(
    async (targetShot: ActivityShot, file: File) => {
      if (!persona || !activity) return;
      try {
        const saved = await saveMediaFile(persona.id, file);
        await updateShot(activity.id, targetShot.id, { keyframeImageId: saved.id });
        selectShot(targetShot.id);
        addToast(t.studio.droppedKeyframeToast(targetShot.title), 'success');
      } catch (err) {
        addToast(err instanceof Error ? err.message : t.inspector.uploadFailed, 'error');
      }
    },
    [persona, activity, updateShot, selectShot, addToast, t],
  );

  const handleDropVideoOnShot = useCallback(
    async (
      targetShot: ActivityShot,
      file: File,
      localEntry?: LocalMediaFileEntry,
    ) => {
      if (!persona || !activity) return;
      try {
        const draft = compilePromptForShot(targetShot, 'video');
        if (!draft) return;
        const thumb = await extractVideoThumbnailFile(file);
        const savedThumb = thumb ? await saveMediaFile(persona.id, thumb) : undefined;
        const takes = getShotTakes(targetShot);
        await saveTake(activity.id, targetShot.id, {
          label: `Take ${takes.length + 1}`,
          markAsFinal: true,
          mode: 'video',
          target: draft.target,
          promptText: draft.promptText,
          negativePrompt: draft.negativePrompt,
          resultThumbnailMediaId: savedThumb?.id,
          localMediaRelativePath: localEntry?.relativePath,
          localMediaFileName: localEntry?.name ?? file.name,
          localMediaMimeType: localEntry?.mimeType ?? file.type,
        });
        selectShot(targetShot.id);
        addToast(t.studio.droppedTakeToast(targetShot.title), 'success');
      } catch (err) {
        addToast(err instanceof Error ? err.message : t.inspector.uploadFailed, 'error');
      }
    },
    [persona, activity, compilePromptForShot, saveTake, selectShot, addToast, t],
  );

  const handleDropVaultItemOnShot = useCallback(
    async (
      targetShot: ActivityShot,
      itemId: string,
      itemType: VaultItemType,
    ) => {
      if (!activity) return;
      const item = vaultItems.find((v) => v.id === itemId);
      if (!item) return;
      if (itemType === 'character-sheet') {
        if (!targetShot.characterSheetIds.includes(itemId)) {
          await toggleShotCharacterSheet(activity.id, targetShot.id, itemId);
        }
      } else if (!targetShot.vaultItemIds.includes(itemId)) {
        await toggleShotVaultItem(activity.id, targetShot.id, itemId);
      }
      selectShot(targetShot.id);
      addToast(t.studio.droppedRefPinnedToast(item.name, targetShot.title), 'success');
    },
    [activity, vaultItems, toggleShotCharacterSheet, toggleShotVaultItem, selectShot, addToast, t],
  );

  const handleDropLocalPathOnShot = useCallback(
    async (targetShot: ActivityShot, relativePath: string) => {
      if (!persona || !activity) return;
      const entry = localFiles.find((f) => f.relativePath === relativePath);
      if (!entry?.file) return;
      if (entry.kind === 'video') {
        await handleDropVideoOnShot(targetShot, entry.file, entry);
        return;
      }
      try {
        const saved = await saveMediaFile(persona.id, entry.file);
        const draft = compilePromptForShot(targetShot, 'image');
        if (!draft) return;
        const takes = getShotTakes(targetShot);
        await saveTake(activity.id, targetShot.id, {
          label: `Take ${takes.length + 1}`,
          markAsFinal: true,
          mode: 'image',
          target: draft.target,
          promptText: draft.promptText,
          negativePrompt: draft.negativePrompt,
          resultThumbnailMediaId: saved.id,
          localMediaRelativePath: entry.relativePath,
          localMediaFileName: entry.name,
          localMediaMimeType: entry.mimeType,
        });
        selectShot(targetShot.id);
        addToast(t.studio.droppedTakeToast(targetShot.title), 'success');
      } catch (err) {
        addToast(err instanceof Error ? err.message : t.inspector.uploadFailed, 'error');
      }
    },
    [persona, activity, localFiles, handleDropVideoOnShot, compilePromptForShot, saveTake, selectShot, addToast, t],
  );

  return {
    compileCurrentPromptDraft,
    handleQuickSaveTake,
    handleDropImageOnShot,
    handleDropVideoOnShot,
    handleDropVaultItemOnShot,
    handleDropLocalPathOnShot,
  };
}
