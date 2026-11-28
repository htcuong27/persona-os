import { db } from './database';
import type { Activity, MediaRecord, Persona, VaultItem } from '../types/models';
import { createId } from '../utils/id';

const MAX_DIMENSION = 1280;
const JPEG_QUALITY = 0.82;

interface CompressedImageResult {
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
}

function loadImageFromFile(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode image file.'));
    };
    img.src = objectUrl;
  });
}

export async function compressImageFile(file: File): Promise<CompressedImageResult> {
  const img = await loadImageFromFile(file);
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  const scale = Math.min(1, MAX_DIMENSION / Math.max(naturalWidth, naturalHeight));
  const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      blob: file,
      mimeType: file.type || 'image/jpeg',
      width: naturalWidth,
      height: naturalHeight,
    };
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const outputMime = 'image/webp';
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error('Failed to compress image.'));
        }
      },
      outputMime,
      JPEG_QUALITY,
    );
  });

  return {
    blob,
    mimeType: blob.type || outputMime,
    width: targetWidth,
    height: targetHeight,
  };
}

export async function saveMediaFile(personaId: string, file: File): Promise<MediaRecord> {
  const compressed = await compressImageFile(file);
  const record: MediaRecord = {
    id: createId('media'),
    personaId,
    blob: compressed.blob,
    mimeType: compressed.mimeType,
    fileName: file.name,
    width: compressed.width,
    height: compressed.height,
    sizeBytes: compressed.blob.size,
    createdAt: Date.now(),
  };

  await db.media.put(record);
  return record;
}

export async function saveMediaBlob(
  personaId: string,
  blob: Blob,
  fileName: string,
  width: number,
  height: number,
): Promise<MediaRecord> {
  const record: MediaRecord = {
    id: createId('media'),
    personaId,
    blob,
    mimeType: blob.type || 'image/webp',
    fileName,
    width,
    height,
    sizeBytes: blob.size,
    createdAt: Date.now(),
  };

  await db.media.put(record);
  return record;
}

export async function getMediaRecord(mediaId: string): Promise<MediaRecord | undefined> {
  return db.media.get(mediaId);
}

export async function deletePersonaMedia(personaId: string): Promise<void> {
  await db.media.where('personaId').equals(personaId).delete();
}

/**
 * Thu thập toàn bộ mediaId đang được tham chiếu bởi một Persona,
 * BAO GỒM cả các mediaId lịch sử nằm trong SavedTake.snapshot.
 */
export function collectPersonaReferencedMediaIds(
  persona: Persona | undefined,
  vaultItems: VaultItem[],
  activities: Activity[],
): Set<string> {
  const ids = new Set<string>();

  if (persona?.avatarMediaId) {
    ids.add(persona.avatarMediaId);
  }

  for (const item of vaultItems) {
    if (item.referenceImageId) {
      ids.add(item.referenceImageId);
    }
  }

  const collectTakeMedia = (take: Activity['shots'][number]['selectedTake']) => {
    if (!take) return;
    if (take.resultThumbnailMediaId) {
      ids.add(take.resultThumbnailMediaId);
    }
    if (take.snapshot.keyframeImageId) {
      ids.add(take.snapshot.keyframeImageId);
    }
    for (const snapItem of take.snapshot.usedVaultItems) {
      if (snapItem.referenceImageId) {
        ids.add(snapItem.referenceImageId);
      }
    }
  };

  for (const activity of activities) {
    for (const shot of activity.shots) {
      if (shot.keyframeImageId) {
        ids.add(shot.keyframeImageId);
      }
      collectTakeMedia(shot.selectedTake);
      for (const take of shot.takes ?? []) {
        collectTakeMedia(take);
      }
    }
  }

  return ids;
}

/**
 * Reference-Safe Media GC:
 * Chỉ xóa MediaRecord khỏi IndexedDB nếu KHÔNG còn bất kỳ tham chiếu nào
 * trong Persona, Media Vault, ActivityShot hay SavedTake.snapshot.
 */
export async function deleteMediaIfUnreferenced(
  personaId: string,
  mediaId: string | undefined,
): Promise<boolean> {
  if (!mediaId) return false;

  const [persona, vaultItems, activities] = await Promise.all([
    db.personas.get(personaId),
    db.vaultItems.where('personaId').equals(personaId).toArray(),
    db.activities.where('personaId').equals(personaId).toArray(),
  ]);

  const referencedIds = collectPersonaReferencedMediaIds(persona, vaultItems, activities);
  if (referencedIds.has(mediaId)) {
    return false;
  }

  await db.media.delete(mediaId);
  return true;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read blob as Data URL.'));
      }
    };
    reader.onerror = () => reject(new Error('FileReader error.'));
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
}
