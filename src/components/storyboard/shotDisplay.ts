import { getFinalShotTake, getShotTakes } from '../../store/helpers';
import type { ActivityShot, AspectRatio, ShotRole } from '../../types/models';

export const SHOT_ROLE_STYLES: Record<ShotRole, string> = {
  hook: 'bg-rose-500/20 text-rose-300 ring-rose-500/35',
  body: 'bg-zinc-800/90 text-zinc-200 ring-zinc-700',
  twist: 'bg-violet-500/20 text-violet-300 ring-violet-500/35',
  cta: 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/35',
};

export const SHOT_ASPECT_CLASSES: Record<AspectRatio, string> = {
  '9:16': 'aspect-[9/16]',
  '16:9': 'aspect-video',
  '1:1': 'aspect-square',
  '2.39:1': 'aspect-[21/9]',
};

export interface ShotPreviewSummary {
  takesCount: number;
  previewMediaId?: string;
  remotePreviewUrl?: string;
}

export function resolveShotPreview(shot: ActivityShot): ShotPreviewSummary {
  const takes = getShotTakes(shot);
  const finalTake = getFinalShotTake(shot);
  const previewMediaId = shot.keyframeImageId ?? finalTake?.resultThumbnailMediaId;
  const remotePreviewUrl =
    shot.remoteKeyframeUrl ??
    (finalTake?.mode === 'image' ? finalTake.remoteMediaUrl : undefined);

  return {
    takesCount: takes.length,
    previewMediaId,
    remotePreviewUrl,
  };
}
