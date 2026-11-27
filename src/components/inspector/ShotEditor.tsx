import { useCallback, useState } from 'react';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { useShotCraftStore, type ShotPatch } from '../../store/useShotCraftStore';
import type { Asset, Shot } from '../../types/models';
import { ImageUploader } from '../common/ImageUploader';
import { ShotAssetPicker } from './ShotAssetPicker';
import { ShotCinematographyFields } from './ShotCinematographyFields';

interface ShotEditorProps {
  projectId: string;
  shot: Shot;
  shotCode: string;
  assets: Asset[];
}

export function ShotEditor({ projectId, shot, shotCode, assets }: ShotEditorProps) {
  const updateShot = useShotCraftStore((s) => s.updateShot);
  const toggleAssetOnShot = useShotCraftStore((s) => s.toggleAssetOnShot);
  const addToast = useShotCraftStore((s) => s.addToast);
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);

  const handlePatch = useCallback(
    (patch: ShotPatch) => {
      void updateShot(shot.id, patch);
    },
    [shot.id, updateShot],
  );

  const handleToggleAsset = useCallback(
    (assetId: string) => {
      void toggleAssetOnShot(shot.id, assetId);
    },
    [shot.id, toggleAssetOnShot],
  );

  const handleSelectKeyframe = async (file: File) => {
    setIsUploading(true);
    try {
      const saved = await saveMediaFile(projectId, file);
      await updateShot(shot.id, { keyframeImageId: saved.id });
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.inspector.uploadKeyframeFailed, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleClearKeyframe = async () => {
    await updateShot(shot.id, { keyframeImageId: undefined });
  };

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <span className="rounded bg-indigo-500/15 px-2 py-0.5 font-mono-code text-[11px] font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
          {shotCode}
        </span>
        {isUploading && (
          <span className="text-[11px] text-zinc-400">{t.inspector.compressingKeyframe}</span>
        )}
      </div>

      <ImageUploader
        label={t.inspector.keyframeLabel}
        existingMediaId={shot.keyframeImageId}
        pendingFile={null}
        removedExisting={false}
        onSelectFile={(file) => void handleSelectKeyframe(file)}
        onClear={() => void handleClearKeyframe()}
      />

      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <label className="mb-1 block text-[11px] font-medium text-zinc-400">
            {t.inspector.shotTitle}
          </label>
          <input
            type="text"
            value={shot.title}
            onChange={(e) => handlePatch({ title: e.target.value })}
            className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-400">
            {t.inspector.durationSec}
          </label>
          <input
            type="number"
            min={1}
            max={60}
            step={1}
            value={shot.durationSec}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 60) {
                handlePatch({ durationSec: Math.round(parsed) });
              }
            }}
            className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono-code text-xs text-amber-300 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      <ShotAssetPicker
        assets={assets}
        linkedAssetIds={shot.assetIds}
        onToggleAsset={handleToggleAsset}
      />

      <ShotCinematographyFields shot={shot} onPatch={handlePatch} />

      <div>
        <label className="mb-1 block text-[11px] font-medium text-zinc-400">
          {t.inspector.primaryAction}
        </label>
        <textarea
          rows={3}
          value={shot.action}
          onChange={(e) => handlePatch({ action: e.target.value })}
          placeholder={t.inspector.primaryActionPlaceholder}
          className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs leading-relaxed text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-[11px] font-medium text-zinc-400">
          {t.inspector.audioDialogue}
        </label>
        <textarea
          rows={2}
          value={shot.audioDialogue}
          onChange={(e) => handlePatch({ audioDialogue: e.target.value })}
          placeholder={t.inspector.audioDialoguePlaceholder}
          className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs leading-relaxed text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-[11px] font-medium text-zinc-400">
          {t.inspector.negativePrompt}{' '}
          <span className="text-zinc-500">({t.common.optional})</span>
        </label>
        <input
          type="text"
          value={shot.negativePrompt ?? ''}
          onChange={(e) => handlePatch({ negativePrompt: e.target.value })}
          placeholder={t.inspector.negativePromptPlaceholder}
          className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
        />
      </div>
    </div>
  );
}
