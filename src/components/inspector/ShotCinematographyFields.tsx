import { useMemo } from 'react';
import {
  CAMERA_ANGLE_OPTIONS,
  CAMERA_MOTION_OPTIONS,
  LIGHTING_STYLE_OPTIONS,
} from '../../constants/cinematography';
import { useTranslation } from '../../hooks/useTranslation';
import type { ShotPatch } from '../../store/usePersonaStore';
import type { ActivityShot, CameraAngle, CameraMotion, LightingStyle } from '../../types/models';
import { FormField, Input, Select, type SelectOption } from '../ui';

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

  const cameraAngleOptions = useMemo<SelectOption<CameraAngle>[]>(
    () =>
      CAMERA_ANGLE_OPTIONS.map((opt) => ({
        value: opt.value,
        label: t.cinematography.cameraAngles[opt.value],
      })),
    [t.cinematography.cameraAngles],
  );

  const cameraMotionOptions = useMemo<SelectOption<CameraMotion>[]>(
    () =>
      CAMERA_MOTION_OPTIONS.map((opt) => ({
        value: opt.value,
        label: t.cinematography.cameraMotions[opt.value],
      })),
    [t.cinematography.cameraMotions],
  );

  const lightingOptions = useMemo<SelectOption<LightingStyle>[]>(
    () =>
      LIGHTING_STYLE_OPTIONS.map((opt) => ({
        value: opt.value,
        label: t.cinematography.lightingStyles[opt.value],
      })),
    [t.cinematography.lightingStyles],
  );

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <FormField label={t.inspector.cameraAngle} compact>
          <Select
            size="sm"
            value={shot.cameraAngle}
            onChange={(cameraAngle) => onPatch({ cameraAngle })}
            options={cameraAngleOptions}
            aria-label={t.inspector.cameraAngle}
          />
        </FormField>

        <FormField label={t.inspector.cameraMotion} compact>
          <Select
            size="sm"
            value={shot.cameraMotion}
            onChange={(cameraMotion) => onPatch({ cameraMotion })}
            options={cameraMotionOptions}
            aria-label={t.inspector.cameraMotion}
          />
        </FormField>
      </div>

      <div className={showLightingNotes ? 'grid grid-cols-2 gap-2' : ''}>
        <FormField label={t.inspector.lighting} compact>
          <Select
            size="sm"
            value={shot.lighting}
            onChange={(lighting) => onPatch({ lighting })}
            options={lightingOptions}
            aria-label={t.inspector.lighting}
          />
        </FormField>

        {showLightingNotes && (
          <FormField label={t.inspector.lightingNotes} compact>
            <Input
              type="text"
              size="sm"
              value={shot.lightingNotes ?? ''}
              onChange={(e) => onPatch({ lightingNotes: e.target.value })}
              placeholder={t.inspector.lightingNotesPlaceholder}
            />
          </FormField>
        )}
      </div>
    </>
  );
}
