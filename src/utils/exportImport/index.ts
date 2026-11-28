import {
  blobToDataUrl,
  collectPersonaReferencedMediaIds,
  dataUrlToBlob,
  getMediaRecord,
} from '../../db/mediaService';
import type {
  Activity,
  MediaRecord,
  Persona,
  PersonaOSExportPayload,
  SerializedMedia,
  VaultItem,
} from '../../types/models';
import { createId } from '../id';
import { isPersonaOSExportPayload } from './validators';

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'persona'
  );
}

export async function exportPersonaToJson(
  persona: Persona,
  vaultItems: VaultItem[],
  activities: Activity[],
): Promise<string> {
  const referencedIds = collectPersonaReferencedMediaIds(persona, vaultItems, activities);
  const serializedMedia: SerializedMedia[] = [];

  for (const mediaId of referencedIds) {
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

  const payload: PersonaOSExportPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    app: 'PersonaOS',
    persona,
    vaultItems,
    activities,
    media: serializedMedia,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const fileName = `persona-os-${slugifyName(persona.name)}.json`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);

  return fileName;
}

export interface ImportedPersonaBundle {
  persona: Persona;
  vaultItems: VaultItem[];
  activities: Activity[];
  mediaRecords: MediaRecord[];
}

export async function parseAndPreparePersonaImport(file: File): Promise<ImportedPersonaBundle> {
  const rawText = await file.text();
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Invalid JSON file.');
  }

  if (!isPersonaOSExportPayload(parsed)) {
    throw new Error('Unsupported or corrupted Persona OS backup schema.');
  }

  const now = Date.now();
  const newPersonaId = createId('persona');

  const mediaIdMap = new Map<string, string>();
  const mediaRecords: MediaRecord[] = [];
  for (const item of parsed.media) {
    const newMediaId = createId('media');
    mediaIdMap.set(item.id, newMediaId);
    const blob = await dataUrlToBlob(item.dataUrl);
    mediaRecords.push({
      id: newMediaId,
      personaId: newPersonaId,
      blob,
      mimeType: item.mimeType || blob.type || 'image/webp',
      fileName: item.fileName,
      width: item.width,
      height: item.height,
      sizeBytes: blob.size,
      createdAt: now,
    });
  }

  const remapMedia = (id?: string): string | undefined => (id ? mediaIdMap.get(id) : undefined);

  const vaultIdMap = new Map<string, string>();
  const vaultItems: VaultItem[] = parsed.vaultItems.map((item) => {
    const newId = createId('vault');
    vaultIdMap.set(item.id, newId);
    return {
      ...item,
      id: newId,
      personaId: newPersonaId,
      referenceImageId: remapMedia(item.referenceImageId),
    };
  });

  const remapVaultIds = (ids: string[]): string[] =>
    ids.map((id) => vaultIdMap.get(id)).filter((id): id is string => Boolean(id));

  const persona: Persona = {
    ...parsed.persona,
    id: newPersonaId,
    avatarMediaId: remapMedia(parsed.persona.avatarMediaId),
    defaultCharacterSheetIds: remapVaultIds(parsed.persona.defaultCharacterSheetIds),
    identity: { ...parsed.persona.identity },
    createdAt: now,
    updatedAt: now,
  };

  const activities: Activity[] = parsed.activities.map((activity) => ({
    ...activity,
    id: createId('act'),
    personaId: newPersonaId,
    attachedVaultItemIds: remapVaultIds(activity.attachedVaultItemIds),
    shots: activity.shots.map((shot) => ({
      ...shot,
      id: createId('shot'),
      keyframeImageId: remapMedia(shot.keyframeImageId),
      characterSheetIds: remapVaultIds(shot.characterSheetIds),
      vaultItemIds: remapVaultIds(shot.vaultItemIds),
      promptOverrides: { ...shot.promptOverrides },
      selectedTake: shot.selectedTake
        ? {
            ...shot.selectedTake,
            id: createId('take'),
            resultThumbnailMediaId: remapMedia(shot.selectedTake.resultThumbnailMediaId),
            snapshot: {
              ...shot.selectedTake.snapshot,
              identity: { ...shot.selectedTake.snapshot.identity },
              keyframeImageId: remapMedia(shot.selectedTake.snapshot.keyframeImageId),
              usedVaultItems: shot.selectedTake.snapshot.usedVaultItems.map((snap) => ({
                ...snap,
                itemId: vaultIdMap.get(snap.itemId) ?? snap.itemId,
                referenceImageId: remapMedia(snap.referenceImageId),
              })),
            },
          }
        : undefined,
    })),
    publishing: {
      tiktok: { ...activity.publishing.tiktok },
      instagram: { ...activity.publishing.instagram },
      youtube: { ...activity.publishing.youtube },
      facebook: { ...activity.publishing.facebook },
    },
  }));

  return { persona, vaultItems, activities, mediaRecords };
}
