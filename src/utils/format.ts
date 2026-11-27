import type { Project } from '../types/models';

export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShotCode(sceneIndex: number, shotIndex: number): string {
  const s = String(sceneIndex + 1).padStart(2, '0');
  const sh = String(shotIndex + 1).padStart(2, '0');
  return `S${s}-SH${sh}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getProjectStats(project: Project): {
  sceneCount: number;
  shotCount: number;
  assetCount: number;
  totalDurationSec: number;
} {
  let shotCount = 0;
  let totalDurationSec = 0;

  for (const scene of project.scenes) {
    shotCount += scene.shots.length;
    for (const shot of scene.shots) {
      totalDurationSec += Number.isFinite(shot.durationSec) ? shot.durationSec : 0;
    }
  }

  return {
    sceneCount: project.scenes.length,
    shotCount,
    assetCount: project.assets.length,
    totalDurationSec,
  };
}
