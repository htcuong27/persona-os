import type { DragEvent } from 'react';
import {
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_VIDEO_TYPES,
  DND_LOCAL_FILE_PATH,
  DND_SHOT_INDEX,
  DND_VAULT_ITEM,
} from '../constants/dnd';
import type { VaultItemType } from '../types/models';

export interface ShotDropHandlers {
  targetIndex: number;
  onReorderDrop?: (fromIndex: number, toIndex: number) => void;
  onDropImageFile?: (file: File) => void;
  onDropVideoFile?: (file: File) => void;
  onDropVaultItem?: (itemId: string, itemType: VaultItemType) => void;
  onDropLocalFilePath?: (relativePath: string) => void;
}

const VALID_VAULT_TYPES = new Set<VaultItemType>([
  'character-sheet',
  'wardrobe',
  'location',
  'prop',
  'supporting-cast',
]);

export function parseVaultItemPayload(
  raw: string,
): { id: string; type: VaultItemType } | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    if (
      typeof record.id === 'string' &&
      typeof record.type === 'string' &&
      VALID_VAULT_TYPES.has(record.type as VaultItemType)
    ) {
      return { id: record.id, type: record.type as VaultItemType };
    }
    return null;
  } catch {
    return null;
  }
}

export function handleShotCardDrop(
  e: DragEvent<HTMLElement>,
  handlers: ShotDropHandlers,
): void {
  e.preventDefault();
  const dt = e.dataTransfer;

  const rawShotIndex = dt.getData(DND_SHOT_INDEX);
  if (rawShotIndex !== '') {
    const fromIndex = Number(rawShotIndex);
    if (Number.isInteger(fromIndex) && fromIndex !== handlers.targetIndex) {
      handlers.onReorderDrop?.(fromIndex, handlers.targetIndex);
    }
    return;
  }

  const vaultPayload = parseVaultItemPayload(dt.getData(DND_VAULT_ITEM));
  if (vaultPayload) {
    handlers.onDropVaultItem?.(vaultPayload.id, vaultPayload.type);
    return;
  }

  const localPath = dt.getData(DND_LOCAL_FILE_PATH);
  if (localPath) {
    handlers.onDropLocalFilePath?.(localPath);
    return;
  }

  const file = dt.files?.[0];
  if (!file) return;
  if (ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    handlers.onDropImageFile?.(file);
  } else if (ACCEPTED_VIDEO_TYPES.includes(file.type)) {
    handlers.onDropVideoFile?.(file);
  }
}
