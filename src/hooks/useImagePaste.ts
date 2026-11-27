import { useEffect, useRef, type RefObject } from 'react';

interface PasteRegistryEntry {
  id: number;
  containerRef: RefObject<HTMLElement | null>;
  onPaste: (file: File) => void;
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

function extractImageFromClipboardData(data: DataTransfer | null): File | null {
  if (!data) return null;

  for (let i = 0; i < data.items.length; i += 1) {
    const item = data.items[i];
    if (item && item.kind === 'file' && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        return createNamedImageFile(file, item.type);
      }
    }
  }

  for (let i = 0; i < data.files.length; i += 1) {
    const file = data.files[i];
    if (file && file.type.startsWith('image/')) {
      return createNamedImageFile(file, file.type);
    }
  }

  return null;
}

function resolveActiveEntry(): PasteRegistryEntry | null {
  if (pasteRegistry.length === 0) return null;

  const openModal = document.querySelector('[role="dialog"][aria-modal="true"]');
  if (openModal) {
    for (let i = pasteRegistry.length - 1; i >= 0; i -= 1) {
      const entry = pasteRegistry[i];
      if (entry?.containerRef.current && openModal.contains(entry.containerRef.current)) {
        return entry;
      }
    }
    return null;
  }

  return pasteRegistry[pasteRegistry.length - 1] ?? null;
}

function handleGlobalPaste(event: ClipboardEvent): void {
  const activeEntry = resolveActiveEntry();
  if (!activeEntry) return;

  const imageFile = extractImageFromClipboardData(event.clipboardData);
  if (!imageFile) return;

  const plainText = event.clipboardData?.getData('text/plain') ?? '';
  if (isEditableElement(document.activeElement) && plainText.length > 0) {
    return;
  }

  event.preventDefault();
  activeEntry.onPaste(imageFile);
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
  enabled?: boolean;
  onPasteFile: (file: File) => void;
}

export function useImagePaste({
  containerRef,
  enabled = true,
  onPasteFile,
}: UseImagePasteOptions): void {
  const onPasteRef = useRef(onPasteFile);
  onPasteRef.current = onPasteFile;

  useEffect(() => {
    if (!enabled) return;

    const entry: PasteRegistryEntry = {
      id: nextEntryId++,
      containerRef,
      onPaste: (file) => onPasteRef.current(file),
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
  }, [containerRef, enabled]);
}
