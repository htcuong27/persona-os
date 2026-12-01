import {
  extractVideoThumbnailFile,
  listLocalFolderMedia,
  type LocalMediaFileEntry,
} from '../../db/localFolderService';
import { saveMediaFile } from '../../db/mediaService';
import { getFinalShotTake, resolveEffectiveVaultItems } from '../../store/helpers';
import type { SaveTakeInput } from '../../store/types';
import type { Activity, ActivityShot, Persona, VaultItem } from '../../types/models';
import { compileShotPrompt } from '../compilers';

/** In-memory fingerprint cache keyed by `${userId}:${personaId}` to ingest only new local files */
const seenFileFingerprints = new Map<string, Set<string>>();

export function clearSeenFolderFingerprints(personaId: string): void {
  const suffix = `:${personaId}`;
  for (const key of seenFileFingerprints.keys()) {
    if (key.endsWith(suffix)) {
      seenFileFingerprints.delete(key);
    }
  }
}

export function clearAllSeenFolderFingerprints(): void {
  seenFileFingerprints.clear();
}

function fingerprint(entry: LocalMediaFileEntry): string {
  return `${entry.relativePath}::${entry.sizeBytes}::${entry.lastModified}`;
}

export interface AutoIngestMatch {
  activity: Activity;
  shot: ActivityShot;
  entry: LocalMediaFileEntry;
  takeInput: SaveTakeInput;
}

function matchFileToActivityShot(
  entry: LocalMediaFileEntry,
  activities: Activity[],
): { activity: Activity; shot: ActivityShot } | null {
  const lower = entry.name.toLowerCase();

  // 1. Direct match by date (YYYY-MM-DD) + shot number (shot1 / s1 / s01) or role (hook/body/twist/cta)
  for (const activity of activities) {
    if (activity.shots.length === 0) continue;
    const matchesDate = lower.includes(activity.date);
    const matchesId = lower.includes(activity.id.slice(-6).toLowerCase());
    if (!matchesDate && !matchesId) continue;

    for (const shot of activity.shots) {
      const idx = shot.order + 1;
      if (
        lower.includes(`shot${idx}`) ||
        lower.includes(`shot_${idx}`) ||
        lower.includes(`shot-${idx}`) ||
        lower.includes(`s0${idx}`) ||
        lower.includes(`s${idx}_`) ||
        lower.includes(shot.role)
      ) {
        return { activity, shot };
      }
    }

    const firstPendingShot = activity.shots.find((s) => !getFinalShotTake(s));
    if (firstPendingShot) return { activity, shot: firstPendingShot };
  }

  // 2. Fallback: attach to the earliest shot in a `generating` activity that has no Final Take yet
  for (const activity of activities) {
    if (activity.productionStatus !== 'generating' && activity.productionStatus !== 'storyboarding') {
      continue;
    }
    const pendingShot = activity.shots.find((s) => !getFinalShotTake(s));
    if (pendingShot) {
      return { activity, shot: pendingShot };
    }
  }

  return null;
}

/**
 * Scans the persona's connected local media folder for newly rendered MP4/image files,
 * extracts a compact WebP thumbnail (never storing MP4 blobs in IndexedDB),
 * and returns ready-to-save immutable Take inputs.
 */
export async function pollLocalFolderForNewTakes(params: {
  persona: Persona;
  activities: Activity[];
  vaultItems: VaultItem[];
  markAsFinal: boolean;
  userId?: string;
  interactive?: boolean;
}): Promise<AutoIngestMatch[]> {
  const { persona, activities, vaultItems, markAsFinal, userId = 'local', interactive = false } =
    params;
  const entries = await listLocalFolderMedia(persona.id, { interactive });
  if (entries.length === 0) return [];

  const cacheKey = `${userId}:${persona.id}`;
  let seen = seenFileFingerprints.get(cacheKey);
  if (!seen) {
    // Seed existing files on first poll so we don't retroactively spam old files
    seen = new Set(entries.map(fingerprint));
    seenFileFingerprints.set(cacheKey, seen);
    return [];
  }

  const matches: AutoIngestMatch[] = [];

  for (const entry of entries) {
    const fp = fingerprint(entry);
    if (seen.has(fp)) continue;
    seen.add(fp);

    if (!entry.file) continue;
    const matched = matchFileToActivityShot(entry, activities);
    if (!matched) continue;

    let thumbMediaId: string | undefined;
    if (entry.kind === 'video') {
      const thumbFile = await extractVideoThumbnailFile(entry.file);
      if (thumbFile) {
        const saved = await saveMediaFile(persona.id, thumbFile);
        thumbMediaId = saved.id;
      }
    } else {
      const saved = await saveMediaFile(persona.id, entry.file);
      thumbMediaId = saved.id;
    }

    const mode = entry.kind === 'video' ? 'video' : 'image';
    const target = mode === 'video' ? persona.defaultVideoCompiler : persona.defaultImageCompiler;
    const resolvedVault = resolveEffectiveVaultItems(
      persona,
      matched.activity,
      matched.shot,
      vaultItems,
    );
    const compiled = compileShotPrompt(target, {
      personaName: persona.name,
      identity: persona.identity,
      shot: matched.shot,
      resolvedVaultItems: resolvedVault,
      aspectRatio: matched.activity.aspectRatio,
    });

    matches.push({
      activity: matched.activity,
      shot: matched.shot,
      entry,
      takeInput: {
        label: `Auto-Ingest (${entry.name})`,
        markAsFinal,
        mode,
        target,
        promptText: matched.shot.promptOverrides[target] ?? compiled.prompt,
        negativePrompt: compiled.negativePrompt,
        resultThumbnailMediaId: thumbMediaId,
        localMediaRelativePath: entry.relativePath,
        localMediaFileName: entry.name,
        localMediaMimeType: entry.mimeType,
        notes: 'Automatically ingested by Local Folder Auto-Watcher',
      },
    });
  }

  return matches;
}

/**
 * Exports a batch render-queue-manifest.json for external ComfyUI / local render scripts
 * so generated files use the exact naming convention recognized by the Auto-Watcher.
 */
export function downloadRenderQueueManifest(
  persona: Persona,
  activities: Activity[],
  vaultItems: VaultItem[],
): string {
  const items = activities.flatMap((activity) =>
    activity.shots.map((shot) => {
      const resolved = resolveEffectiveVaultItems(persona, activity, shot, vaultItems);
      const imageCompiled = compileShotPrompt(persona.defaultImageCompiler, {
        personaName: persona.name,
        identity: persona.identity,
        shot,
        resolvedVaultItems: resolved,
        aspectRatio: activity.aspectRatio,
      });
      const videoCompiled = compileShotPrompt(persona.defaultVideoCompiler, {
        personaName: persona.name,
        identity: persona.identity,
        shot,
        resolvedVaultItems: resolved,
        aspectRatio: activity.aspectRatio,
      });

      return {
        activityId: activity.id,
        activityDate: activity.date,
        activityTitle: activity.title,
        shotId: shot.id,
        shotOrder: shot.order + 1,
        role: shot.role,
        expectedImageFileName: `${activity.date}_shot${shot.order + 1}_${shot.role}.png`,
        expectedVideoFileName: `${activity.date}_shot${shot.order + 1}_${shot.role}.mp4`,
        aspectRatio: activity.aspectRatio,
        imageTarget: persona.defaultImageCompiler,
        imagePrompt: shot.promptOverrides[persona.defaultImageCompiler] ?? imageCompiled.prompt,
        videoTarget: persona.defaultVideoCompiler,
        videoPrompt: shot.promptOverrides[persona.defaultVideoCompiler] ?? videoCompiled.prompt,
        negativePrompt: videoCompiled.negativePrompt ?? imageCompiled.negativePrompt ?? '',
      };
    }),
  );

  const payload = {
    schema: 'PersonaOS-RenderManifest-v4',
    generatedAt: new Date().toISOString(),
    personaId: persona.id,
    personaName: persona.name,
    totalShots: items.length,
    items,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const fileName = `persona-os-render-manifest-${persona.id.slice(-6)}.json`;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return fileName;
}
