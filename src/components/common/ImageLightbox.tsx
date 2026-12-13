import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type WheelEvent,
} from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useMediaUrl } from '../../hooks/useMediaUrl';
import { useTranslation } from '../../hooks/useTranslation';
import { Badge, IconButton } from '../ui';

interface ImageLightboxProps {
  open: boolean;
  src?: string;
  mediaId?: string;
  alt: string;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  counterLabel?: string;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
}

export function ImageLightbox({
  open,
  src,
  mediaId,
  alt,
  onClose,
  onPrev,
  onNext,
  counterLabel,
}: ImageLightboxProps) {
  const { t } = useTranslation();
  const { url: mediaUrl } = useMediaUrl(open && !src ? mediaId : undefined);
  const resolvedSrc = src ?? mediaUrl;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    originX: number;
    originY: number;
  } | null>(null);
  const didDragRef = useRef(false);

  const clearDrag = useCallback(() => {
    dragStartRef.current = null;
    setIsDragging(false);
  }, []);

  const resetView = useCallback(() => {
    clearDrag();
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, [clearDrag]);

  const adjustZoom = useCallback((delta: number) => {
    setZoom((prev) => {
      const next = clampZoom(prev + delta);
      if (next <= 1) {
        setOffset({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (open) {
      resetView();
    }
  }, [open, resolvedSrc, resetView]);

  const isVisible = open && Boolean(resolvedSrc);

  useLayoutEffect(() => {
    if (!isVisible) return;
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (!dialogEl.open) {
      dialogEl.showModal();
    }

    return () => {
      if (dialogEl.open) {
        dialogEl.close();
      }
    };
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        adjustZoom(ZOOM_STEP);
      } else if (e.key === '-') {
        e.preventDefault();
        adjustZoom(-ZOOM_STEP);
      } else if (e.key === '0') {
        e.preventDefault();
        resetView();
      } else if (e.key === 'ArrowLeft' && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'ArrowRight' && onNext) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', clearDrag);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('blur', clearDrag);
    };
  }, [isVisible, adjustZoom, resetView, clearDrag, onPrev, onNext]);

  if (!isVisible || !resolvedSrc) return null;

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    adjustZoom(e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP);
  };

  const handlePointerDown = (e: PointerEvent<HTMLImageElement>) => {
    if (zoom <= 1 || dragStartRef.current !== null) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic or unsupported pointer events.
    }
    setIsDragging(true);
    didDragRef.current = false;
    dragStartRef.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLImageElement>) => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      didDragRef.current = true;
    }
    setOffset({ x: start.originX + dx, y: start.originY + dy });
  };

  const handlePointerEnd = (e: PointerEvent<HTMLImageElement>) => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors when capture is already lost.
      }
    }
    clearDrag();
  };

  const handleImageClick = () => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    if (zoom > 1) {
      resetView();
    } else {
      setZoom(2);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={alt}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={onClose}
      className="ui-lightbox flex-col print:hidden"
    >
      <div
        className="flex items-center justify-between gap-4 border-b border-zinc-800/80 bg-zinc-950/85 px-4 py-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-xs font-medium text-zinc-200">{alt}</p>
          {counterLabel && <Badge mono>{counterLabel}</Badge>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <IconButton
            aria-label={t.imageUploader.zoomOut}
            title={t.imageUploader.zoomOut}
            variant="ghost"
            size="sm"
            onClick={() => adjustZoom(-ZOOM_STEP)}
            disabled={zoom <= MIN_ZOOM}
            className="text-zinc-300"
            icon={<ZoomOut className="h-4 w-4" />}
          />
          <button
            type="button"
            onClick={resetView}
            className="min-w-[3.25rem] cursor-pointer rounded px-2 py-1 font-mono-code text-xs text-zinc-200 transition-colors hover:bg-zinc-800"
            title={t.imageUploader.resetZoom}
          >
            {Math.round(zoom * 100)}%
          </button>
          <IconButton
            aria-label={t.imageUploader.zoomIn}
            title={t.imageUploader.zoomIn}
            variant="ghost"
            size="sm"
            onClick={() => adjustZoom(ZOOM_STEP)}
            disabled={zoom >= MAX_ZOOM}
            className="text-zinc-300"
            icon={<ZoomIn className="h-4 w-4" />}
          />
          <IconButton
            aria-label={t.imageUploader.resetZoom}
            title={t.imageUploader.resetZoom}
            variant="ghost"
            size="sm"
            onClick={resetView}
            className="text-zinc-300"
            icon={<RotateCcw className="h-3.5 w-3.5" />}
          />
          <div className="mx-1 h-4 w-px bg-zinc-800" />
          <IconButton
            aria-label={t.imageUploader.closeLightbox}
            title={t.imageUploader.closeLightbox}
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-zinc-300 hover:text-zinc-100"
            icon={<X className="h-4 w-4" />}
          />
        </div>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4"
        onWheel={handleWheel}
      >
        {onPrev && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPrev();
            }}
            className="absolute left-4 z-10 cursor-pointer rounded-full border border-zinc-700/80 bg-zinc-950/80 p-2.5 text-zinc-200 shadow-lg transition-colors hover:border-cyan-500/60 hover:bg-zinc-900 hover:text-zinc-100"
            aria-label="Previous"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        <img
          src={resolvedSrc}
          alt={alt}
          draggable={false}
          onClick={(e) => {
            e.stopPropagation();
            handleImageClick();
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onLostPointerCapture={clearDrag}
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
          }}
          className={`max-h-full max-w-full select-none object-contain ${
            isDragging
              ? 'cursor-grabbing touch-none'
              : zoom > 1
                ? 'cursor-grab touch-none transition-transform duration-100'
                : 'cursor-zoom-in transition-transform duration-150'
          }`}
        />
        {onNext && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNext();
            }}
            className="absolute right-4 z-10 cursor-pointer rounded-full border border-zinc-700/80 bg-zinc-950/80 p-2.5 text-zinc-200 shadow-lg transition-colors hover:border-cyan-500/60 hover:bg-zinc-900 hover:text-zinc-100"
            aria-label="Next"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      <div
        className="border-t border-zinc-800/80 bg-zinc-950/85 px-4 py-1.5 text-center text-[11px] text-zinc-400"
        onClick={(e) => e.stopPropagation()}
      >
        {t.imageUploader.lightboxHint}
      </div>
    </dialog>
  );
}
