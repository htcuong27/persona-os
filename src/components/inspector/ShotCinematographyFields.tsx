import {
  CAMERA_ANGLE_OPTIONS,
  CAMERA_MOTION_OPTIONS,
  LIGHTING_STYLE_OPTIONS,
} from '../../constants/cinematography';
import { useTranslation } from '../../hooks/useTranslation';
import type { ShotPatch } from '../../store/usePersonaStore';
import type { ActivityShot, CameraAngle, CameraMotion, LightingStyle } from '../../types/models';

interface ShotCinematographyFieldsProps {
  shot: ActivityShot;
  onPatch: (patch: ShotPatch) => void;
  showLightingNotes?: boolean;
}

export function ShotCinematographyFields({
  shot,
  onPatch,
  showLightingNotes = true,
}: ShotCinematographyFieldsProps) {
  const { t } = useTranslation();

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-400">
            {t.inspector.cameraAngle}
          </label>
          <select
            value={shot.cameraAngle}
            onChange={(e) => onPatch({ cameraAngle: e.target.value as CameraAngle })}
            className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
          >
            {CAMERA_ANGLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t.cinematography.cameraAngles[opt.value]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-400">
            {t.inspector.cameraMotion}
          </label>
          <select
            value={shot.cameraMotion}
            onChange={(e) => onPatch({ cameraMotion: e.target.value as CameraMotion })}
            className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
          >
            {CAMERA_MOTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t.cinematography.cameraMotions[opt.value]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={showLightingNotes ? 'grid grid-cols-2 gap-2' : ''}>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-400">
            {t.inspector.lighting}
          </label>
          <select
            value={shot.lighting}
            onChange={(e) => onPatch({ lighting: e.target.value as LightingStyle })}
            className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
          >
            {LIGHTING_STYLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t.cinematography.lightingStyles[opt.value]}
              </option>
            ))}
          </select>
        </div>

        {showLightingNotes && (
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-400">
              {t.inspector.lightingNotes}
            </label>
            <input
              type="text"
              value={shot.lightingNotes ?? ''}
              onChange={(e) => onPatch({ lightingNotes: e.target.value })}
              placeholder={t.inspector.lightingNotesPlaceholder}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        )}
      </div>
    </>
  );
}
