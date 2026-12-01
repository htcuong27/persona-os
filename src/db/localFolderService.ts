import { db } from './database';

export type LocalMediaKind = 'image' | 'video';

export interface LocalMediaFileEntry {
  relativePath: string;
  name: string;
  kind: LocalMediaKind;
  mimeType: string;
  sizeBytes: number;
  lastModified: number;
  file?: File;
}

interface FsPermissionDescriptor {
  mode?: 'read' | 'readwrite';
}

interface FsFileHandleLike {
  readonly kind: 'file';
  readonly name: string;
  getFile: () => Promise<File>;
}

interface FsDirectoryHandleLike {
  readonly kind: 'directory';
  readonly name: string;
  entries: () => AsyncIterableIterator<[string, FsFileHandleLike | FsDirectoryHandleLike]>;
  queryPermission?: (desc?: FsPermissionDescriptor) => Promise<PermissionState>;
  requestPermission?: (desc?: FsPermissionDescriptor) => Promise<PermissionState>;
}

interface WindowWithDirectoryPicker extends Window {
  showDirectoryPicker?: (options?: {
    id?: string;
    mode?: 'read' | 'readwrite';
  }) => Promise<FsDirectoryHandleLike>;
}

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif']);
const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.webm', '.m4v']);
const MAX_SCAN_DEPTH = 3;
const MAX_SCANNED_FILES = 300;

/** Bộ nhớ tạm fallback khi trình duyệt không hỗ trợ showDirectoryPicker (như Safari/Firefox) */
const fallbackFileStore = new Map<string, { folderName: string; files: Map<string, File> }>();

function isDirectoryHandle(value: unknown): value is FsDirectoryHandleLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    (value as { kind?: unknown }).kind === 'directory' &&
    'entries' in value &&
    typeof (value as { entries?: unknown }).entries === 'function'
  );
}

export function isDirectoryPickerSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return typeof (window as WindowWithDirectoryPicker).showDirectoryPicker === 'function';
}

function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot >= 0 ? fileName.slice(dot).toLowerCase() : '';
}

function classifyMediaKind(fileName: string, mimeType: string): LocalMediaKind | null {
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('image/')) return 'image';
  const ext = getFileExtension(fileName);
  if (VIDEO_EXTENSIONS.has(ext)) return 'video';
  if (IMAGE_EXTENSIONS.has(ext)) return 'image';
  return null;
}

function inferMimeType(fileName: string, fallbackType: string, kind: LocalMediaKind): string {
  if (fallbackType) return fallbackType;
  const ext = getFileExtension(fileName);
  if (ext === '.mp4' || ext === '.m4v') return 'video/mp4';
  if (ext === '.webm') return 'video/webm';
  if (ext === '.mov') return 'video/quicktime';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return kind === 'video' ? 'video/mp4' : 'image/jpeg';
}

export async function connectLocalMediaFolder(
  personaId: string,
): Promise<{ folderName: string } | null> {
  const picker = (window as WindowWithDirectoryPicker).showDirectoryPicker;
  if (!picker) return null;

  const handle = await picker({ id: `persona-os-${personaId.slice(0, 12)}`, mode: 'read' });
  await db.localFolders.put({
    personaId,
    folderName: handle.name,
    handle,
    connectedAt: Date.now(),
  });
  fallbackFileStore.delete(personaId);
  return { folderName: handle.name };
}

export function connectFallbackFiles(personaId: string, fileList: FileList): string {
  const files = new Map<string, File>();
  let folderName = 'Local Folder';

  for (let i = 0; i < fileList.length; i += 1) {
    const file = fileList.item(i);
    if (!file) continue;
    const kind = classifyMediaKind(file.name, file.type);
    if (!kind) continue;

    const webkitPath =
      'webkitRelativePath' in file && typeof file.webkitRelativePath === 'string'
        ? file.webkitRelativePath
        : '';
    if (webkitPath && folderName === 'Local Folder') {
      const firstSlash = webkitPath.indexOf('/');
      if (firstSlash > 0) {
        folderName = webkitPath.slice(0, firstSlash);
      }
    }
    const relPath = webkitPath || file.name;
    files.set(relPath, file);
  }

  fallbackFileStore.set(personaId, { folderName, files });
  return folderName;
}

export async function disconnectLocalMediaFolder(personaId: string): Promise<void> {
  fallbackFileStore.delete(personaId);
  await db.localFolders.delete(personaId);
}

export async function getConnectedFolderInfo(personaId: string): Promise<{
  folderName: string;
  needsPermission: boolean;
  isFallback: boolean;
} | null> {
  const fallback = fallbackFileStore.get(personaId);
  if (fallback) {
    return {
      folderName: fallback.folderName,
      needsPermission: false,
      isFallback: true,
    };
  }

  const record = await db.localFolders.get(personaId);
  if (!record || !isDirectoryHandle(record.handle)) return null;

  let needsPermission = false;
  if (record.handle.queryPermission) {
    const state = await record.handle.queryPermission({ mode: 'read' });
    needsPermission = state !== 'granted';
  }

  return {
    folderName: record.folderName,
    needsPermission,
    isFallback: false,
  };
}

export async function ensureFolderPermission(
  personaId: string,
  options?: { interactive?: boolean },
): Promise<boolean> {
  if (fallbackFileStore.has(personaId)) return true;

  const record = await db.localFolders.get(personaId);
  if (!record || !isDirectoryHandle(record.handle)) return false;

  if (record.handle.queryPermission) {
    const current = await record.handle.queryPermission({ mode: 'read' });
    if (current === 'granted') return true;
    if (options?.interactive === false) return false;
  }

  if (options?.interactive === false) {
    return false;
  }

  if (record.handle.requestPermission) {
    const next = await record.handle.requestPermission({ mode: 'read' });
    return next === 'granted';
  }

  return true;
}

async function scanDirectoryRecursive(
  dirHandle: FsDirectoryHandleLike,
  prefix: string,
  depth: number,
  results: LocalMediaFileEntry[],
): Promise<void> {
  if (depth > MAX_SCAN_DEPTH || results.length >= MAX_SCANNED_FILES) return;

  for await (const [name, entry] of dirHandle.entries()) {
    if (results.length >= MAX_SCANNED_FILES) break;
    if (name.startsWith('.')) continue;

    const relativePath = prefix ? `${prefix}/${name}` : name;
    if (entry.kind === 'directory') {
      await scanDirectoryRecursive(entry, relativePath, depth + 1, results);
    } else if (entry.kind === 'file') {
      const kind = classifyMediaKind(name, '');
      if (!kind) continue;
      try {
        const file = await entry.getFile();
        results.push({
          relativePath,
          name,
          kind,
          mimeType: inferMimeType(name, file.type, kind),
          sizeBytes: file.size,
          lastModified: file.lastModified,
          file,
        });
      } catch {
        // Bỏ qua file không đọc được
      }
    }
  }
}

export async function listLocalFolderMedia(
  personaId: string,
  options?: { interactive?: boolean },
): Promise<LocalMediaFileEntry[]> {
  const fallback = fallbackFileStore.get(personaId);
  if (fallback) {
    const entries: LocalMediaFileEntry[] = [];
    for (const [relativePath, file] of fallback.files.entries()) {
      const kind = classifyMediaKind(file.name, file.type);
      if (!kind) continue;
      entries.push({
        relativePath,
        name: file.name,
        kind,
        mimeType: inferMimeType(file.name, file.type, kind),
        sizeBytes: file.size,
        lastModified: file.lastModified,
        file,
      });
    }
    entries.sort((a, b) => b.lastModified - a.lastModified);
    return entries;
  }

  const record = await db.localFolders.get(personaId);
  if (!record || !isDirectoryHandle(record.handle)) return [];

  const granted = await ensureFolderPermission(personaId, options);
  if (!granted) return [];

  const results: LocalMediaFileEntry[] = [];
  await scanDirectoryRecursive(record.handle, '', 0, results);
  results.sort((a, b) => b.lastModified - a.lastModified);
  return results;
}

export async function resolveLocalMediaFile(
  personaId: string,
  relativePath: string,
): Promise<File | null> {
  const fallback = fallbackFileStore.get(personaId);
  if (fallback) {
    return fallback.files.get(relativePath) ?? null;
  }

  const entries = await listLocalFolderMedia(personaId);
  const found = entries.find((item) => item.relativePath === relativePath);
  return found?.file ?? null;
}

/**
 * Trích 1 frame đại diện từ file video MP4/WebM để lưu làm thumbnail nhỏ gọn trong IndexedDB.
 */
export function extractVideoThumbnailFile(videoFile: File): Promise<File | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(videoFile);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
    };

    const fail = () => {
      cleanup();
      resolve(null);
    };

    video.onerror = fail;
    video.onloadeddata = () => {
      const seekTarget = Number.isFinite(video.duration) && video.duration > 0.3 ? 0.25 : 0;
      video.currentTime = seekTarget;
    };

    video.onseeked = () => {
      try {
        const width = video.videoWidth || 540;
        const height = video.videoHeight || 960;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          fail();
          return;
        }
        ctx.drawImage(video, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            cleanup();
            if (!blob) {
              resolve(null);
              return;
            }
            const thumbName = `${videoFile.name.replace(/\.[^.]+$/, '')}-thumb.webp`;
            resolve(new File([blob], thumbName, { type: blob.type || 'image/webp' }));
          },
          'image/webp',
          0.82,
        );
      } catch {
        fail();
      }
    };

    video.src = objectUrl;
  });
}
