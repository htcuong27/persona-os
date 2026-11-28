import { useCallback, useMemo, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { SHOT_ROLES } from '../../constants/persona';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore, type ShotPatch } from '../../store/usePersonaStore';
import type { Activity, ActivityShot, Persona, ShotRole, VaultItem } from '../../types/models';
import { ImageUploader } from '../common/ImageUploader';
import { ShotCinematographyFields } from './ShotCinematographyFields';

interface ShotEditorProps {
  persona: Persona;
  activity: Activity;
  shot: ActivityShot;
  shotCode: string;
  vaultItems: VaultItem[];
}

export function ShotEditor({ persona, activity, shot, shotCode, vaultItems }: ShotEditorProps) {
  const updateShot = usePersonaStore((s) => s.updateShot);
  const toggleShotCharacterSheet = usePersonaStore((s) => s.toggleShotCharacterSheet);
  const toggleShotVaultItem = usePersonaStore((s) => s.toggleShotVaultItem);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);

  const characterSheets = useMemo(
    () => vaultItems.filter((item) => item.type === 'character-sheet'),
    [vaultItems],
  );
  const otherVaultItems = useMemo(
    () => vaultItems.filter((item) => item.type !== 'character-sheet'),
    [vaultItems],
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

  const hasCustomSheets = shot.characterSheetIds.length > 0;
  const activityVaultSet = new Set(activity.attachedVaultItemIds);

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded bg-indigo-500/15 px-2 py-0.5 font-mono-code text-[11px] font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
          {shotCode}
        </span>
        {isUploading && (
          <span className="text-[11px] text-zinc-400">{t.inspector.compressingImage}</span>
        )}
      </div>

      <ImageUploader
        label={t.inspector.keyframeLabel}
        existingMediaId={shot.keyframeImageId}
        pendingFile={null}
        removedExisting={false}
        onSelectFile={(file) => void handleSelectKeyframe(file)}
        onClear={() => void updateShot(activity.id, shot.id, { keyframeImageId: undefined })}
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

      {characterSheets.length > 0 && (
        <div className="rounded-md border border-zinc-800/80 bg-zinc-950/60 p-2.5">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-zinc-300">
              {t.inspector.characterSheetOverride}
            </span>
            {hasCustomSheets && (
              <button
                type="button"
                onClick={() => handlePatch({ characterSheetIds: [] })}
                className="inline-flex items-center gap-1 text-[10px] text-indigo-400 hover:text-indigo-300"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                {t.inspector.resetToDefaultSheets}
              </button>
            )}
          </div>
          {!hasCustomSheets && (
            <p className="mb-1.5 text-[10px] text-zinc-500">
              {t.inspector.usingDefaultSheets(persona.defaultCharacterSheetIds.length)}
            </p>
          )}
          <div className="flex flex-wrap gap-1">
            {characterSheets.map((sheet) => {
              const isSelected = hasCustomSheets
                ? shot.characterSheetIds.includes(sheet.id)
                : persona.defaultCharacterSheetIds.includes(sheet.id);
              return (
                <button
                  key={sheet.id}
                  type="button"
                  onClick={() => void toggleShotCharacterSheet(activity.id, shot.id, sheet.id)}
                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                    isSelected
                      ? hasCustomSheets
                        ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                        : 'border-zinc-700 bg-zinc-800 text-zinc-200'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
                  }`}
                >
                  {isSelected && <Check className="h-2.5 w-2.5" />}
                  {sheet.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {otherVaultItems.length > 0 && (
        <div>
          <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
            {t.inspector.extraVaultItems}
          </label>
          <div className="flex flex-wrap gap-1">
            {otherVaultItems.map((item) => {
              const inherited = activityVaultSet.has(item.id);
              const attached = shot.vaultItemIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={inherited}
                  onClick={() => void toggleShotVaultItem(activity.id, shot.id, item.id)}
                  title={inherited ? t.inspector.inheritedFromActivity : item.name}
                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                    inherited
                      ? 'cursor-default border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : attached
                        ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
                  }`}
                >
                  {(inherited || attached) && <Check className="h-2.5 w-2.5" />}
                  <span>{item.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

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
