import { useLayoutEffect, useRef } from 'react';
import { ArrowRight, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import { IconButton } from '../ui';

interface PopoverElement extends HTMLElement {
  showPopover: () => void;
  hidePopover: () => void;
}

function hasPopoverApi(el: HTMLElement): el is PopoverElement {
  const candidate: { showPopover?: unknown; hidePopover?: unknown } = el;
  return typeof candidate.showPopover === 'function' && typeof candidate.hidePopover === 'function';
}

function isPopoverCurrentlyOpen(el: HTMLElement): boolean {
  try {
    return el.matches(':popover-open');
  } catch {
    return false;
  }
}

export function ToastContainer() {
  const toasts = usePersonaStore((s) => s.toasts);
  const dismissToast = usePersonaStore((s) => s.dismissToast);
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || toasts.length === 0 || !hasPopoverApi(el)) return;

    el.setAttribute('popover', 'manual');
    try {
      if (isPopoverCurrentlyOpen(el)) {
        el.hidePopover();
      }
      el.showPopover();
    } catch {
      // Fallback to standard fixed z-50 positioning if popover promotion fails
    }

    return () => {
      if (isPopoverCurrentlyOpen(el)) {
        try {
          el.hidePopover();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, [toasts]);

  if (toasts.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="ui-popover-reset pointer-events-none fixed right-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] max-w-[calc(100vw-1.5rem)] md:bottom-4 z-50 flex flex-col gap-2 print:hidden"
    >
      {toasts.map((toast) => {
        const icon =
          toast.variant === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : toast.variant === 'error' ? (
            <XCircle className="h-4 w-4 shrink-0 text-red-400" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-cyan-400" />
          );

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-xs text-zinc-200 shadow-lg backdrop-blur ${
              toast.variant === 'error'
                ? 'border-red-500/40 bg-zinc-900/95'
                : 'border-zinc-800 bg-zinc-900/95'
            }`}
          >
            {icon}
            <span className="max-w-sm leading-snug">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick();
                  dismissToast(toast.id);
                }}
                className="ml-1 inline-flex shrink-0 items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-1 text-[11px] font-medium text-cyan-300 transition-colors hover:bg-cyan-500/25"
              >
                <span>{toast.action.label}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
            <IconButton
              aria-label={t.toast.dismissAria}
              variant="ghost"
              size="xs"
              onClick={() => dismissToast(toast.id)}
              icon={<X className="h-3.5 w-3.5" />}
              className="ml-1 h-5 w-5 text-zinc-500"
            />
          </div>
        );
      })}
    </div>
  );
}
