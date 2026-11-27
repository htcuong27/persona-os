import { blobToDataUrl, dataUrlToBlob, getMediaRecord } from '../../db/mediaService';
import type {
  Asset,
  MediaRecord,
  Project,
  Scene,
  SerializedMedia,
  ShotCraftExportPayload,
} from '../../types/models';
import { createId } from '../id';
import { validateExportPayload } from './validators';

function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'project';
}

function collectReferencedMediaIds(project: Project): string[] {
  const ids = new Set<string>();
  for (const asset of project.assets) {
    if (asset.referenceImageId) ids.add(asset.referenceImageId);
  }
  for (const scene of project.scenes) {
    for (const shot of scene.shots) {
      if (shot.keyframeImageId) ids.add(shot.keyframeImageId);
    }
  }
  return Array.from(ids);
}

export async function exportProjectToJson(project: Project): Promise<string> {
  const mediaIds = collectReferencedMediaIds(project);
  const serializedMedia: SerializedMedia[] = [];

  for (const mediaId of mediaIds) {
    const record = await getMediaRecord(mediaId);
    if (!record) continue;
    const dataUrl = await blobToDataUrl(record.blob);
    serializedMedia.push({
      id: record.id,
      mimeType: record.mimeType,
      fileName: record.fileName,
      width: record.width,
      height: record.height,
      dataUrl,
    });
  }

  const payload: ShotCraftExportPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    app: 'ShotCraft',
    project,
    media: serializedMedia,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const fileName = `shotcraft-${slugify(project.name)}.json`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return fileName;
}

export async function parseAndValidateImportFile(file: File): Promise<ShotCraftExportPayload> {
  const rawText = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File is not valid JSON.');
  }

  return validateExportPayload(parsed);
}

/**
 * Re-assigns fresh IDs to the imported project and all nested entities/media
 * so importing never overwrites or collides with existing projects.
 */
export async function materializeImportedProject(
  payload: ShotCraftExportPayload,
): Promise<{ project: Project; mediaRecords: MediaRecord[] }> {
  const now = Date.now();
  const newProjectId = createId('proj');

  const mediaIdMap = new Map<string, string>();
  const mediaRecords: MediaRecord[] = [];

  for (const item of payload.media) {
    const newMediaId = createId('media');
    mediaIdMap.set(item.id, newMediaId);
    const blob = await dataUrlToBlob(item.dataUrl);
    mediaRecords.push({
      id: newMediaId,
      projectId: newProjectId,
      blob,
      mimeType: item.mimeType || blob.type || 'image/webp',
      fileName: item.fileName,
      width: item.width,
      height: item.height,
      sizeBytes: blob.size,
      createdAt: now,
    });
  }

  const assetIdMap = new Map<string, string>();
  const newAssets: Asset[] = payload.project.assets.map((asset) => {
    const newAssetId = createId('asset');
    assetIdMap.set(asset.id, newAssetId);
    return {
      ...asset,
      id: newAssetId,
      referenceImageId: asset.referenceImageId
        ? mediaIdMap.get(asset.referenceImageId)
        : undefined,
      createdAt: now,
      updatedAt: now,
    };
  });

  const newScenes: Scene[] = payload.project.scenes.map((scene, sIdx) => {
    const newSceneId = createId('scene');
    return {
      ...scene,
      id: newSceneId,
      order: sIdx,
      shots: scene.shots.map((shot, shIdx) => ({
        ...shot,
        id: createId('shot'),
        sceneId: newSceneId,
        order: shIdx,
        keyframeImageId: shot.keyframeImageId
          ? mediaIdMap.get(shot.keyframeImageId)
          : undefined,
        assetIds: shot.assetIds
          .map((oldId) => assetIdMap.get(oldId))
          .filter((id): id is string => Boolean(id)),
        createdAt: now,
        updatedAt: now,
      })),
    };
  });

  const project: Project = {
    ...payload.project,
    id: newProjectId,
    assets: newAssets,
    scenes: newScenes,
    createdAt: now,
    updatedAt: now,
  };

  return { project, mediaRecords };
}
