import { memo, type ReactNode, useCallback, useId, useRef, useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import { SHOT_ROLES } from '../../constants/persona';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore, type ShotPatch } from '../../store/usePersonaStore';
import type { Activity, ActivityShot, Persona, ShotRole } from '../../types/models';
import { ImageUploader } from '../common/ImageUploader';
import { formatDuration } from '../../utils/format';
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
  children?: ReactNode;
  persona: Persona;
  activity: Activity;
  shot: ActivityShot;
  onViewPrompt: () => void;
}

export const ShotEditor = memo(function ShotEditor({
  children,
  persona,
  activity,
  shot,
  onViewPrompt,
}: ShotEditorProps) {
  const updateShot = usePersonaStore((s) => s.updateShot);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const actionId = useId();
  const [action, setAction] = useState(shot.action);
  const [savingAction, setSavingAction] = useState(false);
  const lastSave = useRef({ action: shot.action, pending: Promise.resolve(true) });

  const saveAction = (nextAction: string) => {
    if (lastSave.current.action !== nextAction) {
      lastSave.current = {
        action: nextAction,
        pending: updateShot(activity.id, shot.id, { action: nextAction }).then(
          () => true,
          (error: unknown) => {
            if (lastSave.current.action === nextAction) lastSave.current.action = shot.action;
            addToast(error instanceof Error ? error.message : t.inspector.saveActionFailed, 'error');
            return false;
          },
        ),
      };
    }
    return lastSave.current.pending;
  };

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
      <FormField label={t.inspector.primaryAction} htmlFor={actionId}>
        <Textarea
          className="min-h-28 text-sm! leading-relaxed"
          id={actionId}
          rows={4}
          value={action}
          onChange={(e) => {
            const nextAction = e.target.value;
            setAction(nextAction);
            void saveAction(nextAction);
          }}
          placeholder={t.inspector.primaryActionPlaceholder}
        />
      </FormField>
      {children}
      <details className="group rounded-lg border border-zinc-800 bg-zinc-900/60">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 p-3 text-xs">
          <span>{t.studio.shotRoles[shot.role]} · {formatDuration(shot.durationSec)}</span>
          <span className="inline-flex items-center gap-1 text-cyan-300">
            <Sparkles className="h-3 w-3" /> {t.inspector.changePreset}
          </span>
        </summary>
        <div className="grid grid-cols-2 gap-1.5 px-3 pb-3">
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
      </details>

      <details className="group rounded-lg border border-zinc-800 bg-zinc-900/60">
        <summary className="flex cursor-pointer list-none items-center justify-between p-3 text-xs text-zinc-200">
          {t.inspector.advancedSectionToggle}
          <ChevronDown className="h-4 w-4 group-open:rotate-180" />
        </summary>
        <div className="space-y-4 border-t border-zinc-800 p-3">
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

          <ShotCinematographyFields shot={shot} onPatch={handlePatch} showLightingNotes={false} />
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
      </details>
      <Button
        variant="primary"
        fullWidth
        size="md"
        leftIcon={<Sparkles className="size-4" />}
        className="lg:sticky lg:bottom-0 lg:z-10 lg:shadow-[0_10px_0_12px_var(--color-zinc-900)]"
        loading={savingAction}
        disabled={!action.trim()}
        onClick={async () => {
          setSavingAction(true);
          if (await saveAction(action)) onViewPrompt();
          setSavingAction(false);
        }}
      >
        {t.inspector.viewPrompt}
      </Button>
    </div>
  );
});
