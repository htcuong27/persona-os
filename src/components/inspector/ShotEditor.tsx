import { useCallback, useMemo, useState } from 'react';
import { Image as ImageIcon, Layers, Plus } from 'lucide-react';
import { SHOT_ROLES } from '../../constants/persona';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore, type ShotPatch } from '../../store/usePersonaStore';
import type { Activity, ActivityShot, Persona, ShotRole, VaultItem } from '../../types/models';
import { buildReferenceBoardSlots } from '../../utils/referenceBoard';
import { ImageUploader } from '../common/ImageUploader';
import { MediaImage } from '../common/MediaImage';
import { ShotCinematographyFields } from './ShotCinematographyFields';

interface ShotEditorProps {
  persona: Persona;
  activity: Activity;
  shot: ActivityShot;
  vaultItems: VaultItem[];
  onOpenPinPicker: () => void;
}

export function ShotEditor({
  persona,
  activity,
  shot,
  vaultItems,
  onOpenPinPicker,
}: ShotEditorProps) {
  const updateShot = usePersonaStore((s) => s.updateShot);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);

  const activeSlots = useMemo(
    () => buildReferenceBoardSlots(persona, activity, shot, vaultItems),
    [persona, activity, shot, vaultItems],
  );

  const handlePatch = useCallback(
    (patch: ShotPatch) => {
      void updateShot(activity.id, shot.id, patch);
    },
    [activity.id, shot.id, updateShot],
  );

  const handleSelectKeyframe = async (file: File) => {
    setIsUploading(true);
    try {
      const saved = await saveMediaFile(persona.id, file);
      await updateShot(activity.id, shot.id, { keyframeImageId: saved.id });
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.inspector.uploadFailed, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-4 p-4">
      <div className="space-y-1.5">
        {isUploading && (
          <div className="flex justify-end">
            <span className="text-[11px] text-zinc-400">{t.inspector.compressingImage}</span>
          </div>
        )}
        <ImageUploader
          label={t.inspector.keyframeLabel}
          existingMediaId={shot.keyframeImageId}
          pendingFile={null}
          removedExisting={false}
          onSelectFile={(file) => void handleSelectKeyframe(file)}
          onClear={() => void updateShot(activity.id, shot.id, { keyframeImageId: undefined })}
        />
      </div>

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

      <div>
        <label className="mb-1 block text-[11px] font-medium text-zinc-400">
          {t.inspector.shotRole}
        </label>
        <div className="grid grid-cols-4 gap-1">
          {SHOT_ROLES.map((role: ShotRole) => {
            const active = shot.role === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => handlePatch({ role })}
                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {t.studio.shotRoles[role]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-2.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
            <Layers className="h-3.5 w-3.5 text-indigo-400" />
            {t.inspector.activeRefsSummary(activeSlots.length)}
          </span>
          <button
            type="button"
            onClick={onOpenPinPicker}
            className="inline-flex items-center gap-1 rounded border border-indigo-500/40 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25"
          >
            <Plus className="h-2.5 w-2.5" />
            {t.inspector.manageRefsButton}
          </button>
        </div>

        {activeSlots.length === 0 ? (
          <p className="text-[10px] text-zinc-500">{t.referenceBoard.emptyHint}</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {activeSlots.map(({ slot, item }) => (
              <button
                key={item.id}
                type="button"
                onClick={onOpenPinPicker}
                title={`${slot} · ${item.name}`}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/90 py-0.5 pr-2 pl-0.5 text-[10px] text-zinc-200 transition-colors hover:border-indigo-500/60"
              >
                <span className="h-5 w-5 shrink-0 overflow-hidden rounded bg-zinc-950">
                  {item.referenceImageId ? (
                    <MediaImage
                      mediaId={item.referenceImageId}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-zinc-600">
                      <ImageIcon className="h-3 w-3" />
                    </span>
                  )}
                </span>
                <span className="font-mono-code text-[9px] font-bold text-indigo-300">{slot}</span>
                <span className="max-w-[96px] truncate">{item.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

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
