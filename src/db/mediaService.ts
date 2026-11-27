import { db } from './database';
import type { MediaRecord } from '../types/models';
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

export async function saveMediaFile(projectId: string, file: File): Promise<MediaRecord> {
  const compressed = await compressImageFile(file);
  const record: MediaRecord = {
    id: createId('media'),
    projectId,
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

export async function getMediaRecord(mediaId: string): Promise<MediaRecord | undefined> {
  return db.media.get(mediaId);
}

export async function deleteMediaRecord(mediaId: string): Promise<void> {
  await db.media.delete(mediaId);
}

export async function deleteProjectMedia(projectId: string): Promise<void> {
  await db.media.where('projectId').equals(projectId).delete();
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
