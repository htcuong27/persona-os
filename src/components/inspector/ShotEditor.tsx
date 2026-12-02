import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Image as ImageIcon, Layers, Plus, Sparkles } from 'lucide-react';
import { SHOT_ROLES } from '../../constants/persona';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore, type ShotPatch } from '../../store/usePersonaStore';
import type { Activity, ActivityShot, Persona, ShotRole, VaultItem } from '../../types/models';
import { buildReferenceBoardSlots } from '../../utils/referenceBoard';
import { ImageUploader } from '../common/ImageUploader';
import { MediaImage } from '../common/MediaImage';
import { Button, FormField, Input, Textarea } from '../ui';
import { ShotCinematographyFields } from './ShotCinematographyFields';

const SHOT_QUICK_PRESETS: Array<{
  key: 'hook' | 'broll' | 'pov' | 'cta';
  patch: ShotPatch;
}> = [
  {
    key: 'hook',
    patch: {
      role: 'hook',
      durationSec: 3,
      cameraAngle: 'close-up',
      cameraMotion: 'handheld',
      lighting: 'natural-daylight',
    },
  },
  {
    key: 'broll',
    patch: {
      role: 'body',
      durationSec: 4,
      cameraAngle: 'medium-shot',
      cameraMotion: 'dolly-in',
      lighting: 'golden-hour',
    },
  },
  {
    key: 'pov',
    patch: {
      role: 'body',
      durationSec: 5,
      cameraAngle: 'pov',
      cameraMotion: 'tracking',
      lighting: 'natural-daylight',
    },
  },
  {
    key: 'cta',
    patch: {
      role: 'cta',
      durationSec: 3,
      cameraAngle: 'eye-level',
      cameraMotion: 'static',
      lighting: 'studio-three-point',
    },
  },
];

interface ShotEditorProps {
  persona: Persona;
  activity: Activity;
  shot: ActivityShot;
  vaultItems: VaultItem[];
  onOpenPinPicker: () => void;
}

export const ShotEditor = memo(function ShotEditor({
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
  const hasAdvancedValues = Boolean(
    shot.lightingNotes?.trim() || shot.audioDialogue.trim() || shot.negativePrompt?.trim(),
  );
  const [advancedOpen, setAdvancedOpen] = useState(hasAdvancedValues);

  useEffect(() => {
    setAdvancedOpen(
      Boolean(
        shot.lightingNotes?.trim() || shot.audioDialogue.trim() || shot.negativePrompt?.trim(),
      ),
    );
  }, [shot.id]);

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

  const handleSelectKeyframe = useCallback(
    async (file: File) => {
      setIsUploading(true);
      try {
        const saved = await saveMediaFile(persona.id, file);
        await updateShot(activity.id, shot.id, { keyframeImageId: saved.id });
      } catch (err) {
        addToast(err instanceof Error ? err.message : t.inspector.uploadFailed, 'error');
      } finally {
        setIsUploading(false);
      }
    },
    [persona.id, activity.id, shot.id, updateShot, addToast, t.inspector.uploadFailed],
  );

  return (
    <div className="space-y-4 p-4">
      <div>
        <span className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
          <Sparkles className="h-3 w-3 text-cyan-400" />
          {t.inspector.presetsLabel}
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {SHOT_QUICK_PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => handlePatch(preset.patch)}
              className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-left text-[11px] font-medium text-zinc-300 transition-colors hover:border-cyan-500/50 hover:bg-cyan-500/10 hover:text-cyan-200"
            >
              {t.inspector.presets[preset.key]}
            </button>
          ))}
        </div>
      </div>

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
        <FormField label={t.inspector.shotTitle} compact className="col-span-2">
          <Input
            type="text"
            size="sm"
            value={shot.title}
            onChange={(e) => handlePatch({ title: e.target.value })}
          />
        </FormField>
        <FormField label={t.inspector.durationSec} compact>
          <Input
            type="number"
            size="sm"
            mono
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
            className="text-amber-300"
          />
        </FormField>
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
                    ? 'border-cyan-500 bg-cyan-500/20 text-cyan-200'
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
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            {t.inspector.activeRefsSummary(activeSlots.length)}
          </span>
          <Button
            variant="accent-subtle"
            size="xs"
            onClick={onOpenPinPicker}
            leftIcon={<Plus className="h-2.5 w-2.5" />}
            className="h-6 px-2 text-[10px]"
          >
            {t.inspector.manageRefsButton}
          </Button>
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
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/90 py-0.5 pr-2 pl-0.5 text-[10px] text-zinc-200 transition-colors hover:border-cyan-500/60"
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
                <span className="font-mono-code text-[9px] font-bold text-cyan-300">{slot}</span>
                <span className="max-w-[96px] truncate">{item.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <ShotCinematographyFields shot={shot} onPatch={handlePatch} showLightingNotes={false} />

      <FormField label={t.inspector.primaryAction} compact>
        <Textarea
          rows={3}
          size="sm"
          value={shot.action}
          onChange={(e) => handlePatch({ action: e.target.value })}
          placeholder={t.inspector.primaryActionPlaceholder}
          className="leading-relaxed"
        />
      </FormField>

      <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/50">
        <button
          type="button"
          onClick={() => setAdvancedOpen((prev) => !prev)}
          className="flex w-full items-center justify-between px-3 py-2 text-left text-[11px] font-medium text-zinc-300 hover:text-cyan-200"
        >
          <span>{t.inspector.advancedSectionToggle}</span>
          {advancedOpen ? (
            <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
          )}
        </button>

        {advancedOpen && (
          <div className="space-y-3 border-t border-zinc-800/80 p-3">
            <FormField label={t.inspector.lightingNotes} compact>
              <Input
                type="text"
                size="sm"
                value={shot.lightingNotes ?? ''}
                onChange={(e) => handlePatch({ lightingNotes: e.target.value })}
                placeholder={t.inspector.lightingNotesPlaceholder}
              />
            </FormField>

            <FormField label={t.inspector.audioDialogue} compact>
              <Textarea
                rows={2}
                size="sm"
                value={shot.audioDialogue}
                onChange={(e) => handlePatch({ audioDialogue: e.target.value })}
                placeholder={t.inspector.audioDialoguePlaceholder}
                className="leading-relaxed"
              />
            </FormField>

            <FormField label={`${t.inspector.negativePrompt} (${t.common.optional})`} compact>
              <Input
                type="text"
                size="sm"
                value={shot.negativePrompt ?? ''}
                onChange={(e) => handlePatch({ negativePrompt: e.target.value })}
                placeholder={t.inspector.negativePromptPlaceholder}
              />
            </FormField>
          </div>
        )}
      </div>
    </div>
  );
});
