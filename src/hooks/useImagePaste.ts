import { useEffect, useRef, type RefObject } from 'react';

interface PasteRegistryEntry {
  id: number;
  containerRef: RefObject<HTMLElement | null>;
  focusScopeRef?: RefObject<HTMLElement | null>;
  priority: number;
  onPasteFiles: (files: File[]) => void;
}

let nextEntryId = 1;
const pasteRegistry: PasteRegistryEntry[] = [];
let isWindowListenerAttached = false;

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
};

function createNamedImageFile(blob: Blob, fallbackMime: string): File {
  const mimeType = blob.type || fallbackMime;
  const ext = MIME_TO_EXT[mimeType] ?? 'png';
  const existingName = blob instanceof File ? blob.name.trim() : '';
  const fileName = existingName || `pasted-image-${Date.now()}.${ext}`;
  return new File([blob], fileName, { type: mimeType });
}

function isEditableElement(element: Element | null): boolean {
  if (!element) return false;
  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement
  ) {
    return true;
  }
  return element instanceof HTMLElement && element.isContentEditable;
}

function extractImagesFromClipboardData(data: DataTransfer | null): File[] {
  if (!data) return [];

  const files: File[] = [];
  for (let i = 0; i < data.items.length; i += 1) {
    const item = data.items[i];
    if (item && item.kind === 'file' && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        files.push(createNamedImageFile(file, item.type));
      }
    }
  }

  if (files.length > 0) {
    return files;
  }

  for (let i = 0; i < data.files.length; i += 1) {
    const file = data.files[i];
    if (file && file.type.startsWith('image/')) {
      files.push(createNamedImageFile(file, file.type));
    }
  }

  return files;
}

function getFocusTarget(eventTarget: EventTarget | null): Node | null {
  const active = document.activeElement;
  if (active && active !== document.body && active !== document.documentElement) {
    return active;
  }
  if (
    eventTarget instanceof Node &&
    eventTarget !== document &&
    eventTarget !== document.body &&
    eventTarget !== document.documentElement
  ) {
    return eventTarget;
  }
  return null;
}

function pickBestEntry(
  candidates: PasteRegistryEntry[],
  focusTarget: Node | null,
): PasteRegistryEntry | null {
  if (candidates.length === 0) return null;

  if (focusTarget) {
    const focusedMatches = candidates.filter((entry) => {
      const scope = entry.focusScopeRef?.current ?? entry.containerRef.current;
      return Boolean(scope && scope.contains(focusTarget));
    });

    if (focusedMatches.length > 0) {
      return focusedMatches.reduce((best, current) => {
        const bestScope = best.focusScopeRef?.current ?? best.containerRef.current;
        const currentScope = current.focusScopeRef?.current ?? current.containerRef.current;
        if (bestScope && currentScope && bestScope !== currentScope) {
          if (bestScope.contains(currentScope)) return current;
          if (currentScope.contains(bestScope)) return best;
        }
        if (current.priority !== best.priority) {
          return current.priority > best.priority ? current : best;
        }
        return current;
      });
    }
  }

  return candidates.reduce((best, current) =>
    current.priority >= best.priority ? current : best,
  );
}

function resolveActiveEntry(eventTarget: EventTarget | null): PasteRegistryEntry | null {
  if (pasteRegistry.length === 0) return null;
  const focusTarget = getFocusTarget(eventTarget);

  const openModals = document.querySelectorAll('dialog:modal, [role="dialog"][aria-modal="true"]');
  const topModal = openModals.length > 0 ? openModals[openModals.length - 1] : null;
  if (topModal) {
    const modalEntries = pasteRegistry.filter(
      (entry) => entry.containerRef.current && topModal.contains(entry.containerRef.current),
    );
    return pickBestEntry(modalEntries, focusTarget);
  }

  return pickBestEntry(pasteRegistry, focusTarget);
}

function handleGlobalPaste(event: ClipboardEvent): void {
  const activeEntry = resolveActiveEntry(event.target);
  if (!activeEntry) return;

  const imageFiles = extractImagesFromClipboardData(event.clipboardData);
  if (imageFiles.length === 0) return;

  const plainText = event.clipboardData?.getData('text/plain') ?? '';
  if (isEditableElement(document.activeElement) && plainText.length > 0) {
    return;
  }

  event.preventDefault();
  activeEntry.onPasteFiles(imageFiles);
}

function syncWindowListener(): void {
  if (pasteRegistry.length > 0 && !isWindowListenerAttached) {
    window.addEventListener('paste', handleGlobalPaste);
    isWindowListenerAttached = true;
  } else if (pasteRegistry.length === 0 && isWindowListenerAttached) {
    window.removeEventListener('paste', handleGlobalPaste);
    isWindowListenerAttached = false;
  }
}

export type ClipboardReadResult =
  | { status: 'ok'; file: File }
  | { status: 'no-image' }
  | { status: 'unsupported' }
  | { status: 'denied' };

export async function readImageFromClipboard(
  preferredTypes: readonly string[],
): Promise<ClipboardReadResult> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.read) {
    return { status: 'unsupported' };
  }

  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const preferredMatch = preferredTypes.find((type) => item.types.includes(type));
      const anyImageMatch =
        preferredMatch ?? item.types.find((type) => type.startsWith('image/'));
      if (anyImageMatch) {
        const blob = await item.getType(anyImageMatch);
        return { status: 'ok', file: createNamedImageFile(blob, anyImageMatch) };
      }
    }
    return { status: 'no-image' };
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
      return { status: 'denied' };
    }
    return { status: 'unsupported' };
  }
}

interface UseImagePasteOptions {
  containerRef: RefObject<HTMLElement | null>;
  focusScopeRef?: RefObject<HTMLElement | null>;
  enabled?: boolean;
  priority?: number;
  onPasteFile?: (file: File) => void;
  onPasteFiles?: (files: File[]) => void;
}

export function useImagePaste({
  containerRef,
  focusScopeRef,
  enabled = true,
  priority = 0,
  onPasteFile,
  onPasteFiles,
}: UseImagePasteOptions): void {
  const onPasteFileRef = useRef(onPasteFile);
  onPasteFileRef.current = onPasteFile;
  const onPasteFilesRef = useRef(onPasteFiles);
  onPasteFilesRef.current = onPasteFiles;

  useEffect(() => {
    if (!enabled) return;

    const entry: PasteRegistryEntry = {
      id: nextEntryId++,
      containerRef,
      focusScopeRef,
      priority,
      onPasteFiles: (files) => {
        if (onPasteFilesRef.current) {
          onPasteFilesRef.current(files);
          return;
        }
        const firstFile = files[0];
        if (firstFile && onPasteFileRef.current) {
          onPasteFileRef.current(firstFile);
        }
      },
    };

    pasteRegistry.push(entry);
    syncWindowListener();

    return () => {
      const idx = pasteRegistry.findIndex((item) => item.id === entry.id);
      if (idx !== -1) {
        pasteRegistry.splice(idx, 1);
      }
      syncWindowListener();
    };
  }, [containerRef, focusScopeRef, enabled, priority]);
}
