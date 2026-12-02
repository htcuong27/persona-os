import {
  useId,
  useLayoutEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { IconButton } from './Button';
import { cn } from './cn';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  size?: ModalSize;
  closeOnBackdrop?: boolean;
  closeOnEsc?: boolean;
  showCloseButton?: boolean;
  ariaLabel?: string;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
  '2xl': 'max-w-4xl',
};

function isOutsideDialogBounds(
  event: ReactPointerEvent<HTMLDialogElement>,
  dialog: HTMLDialogElement,
): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  size = 'md',
  closeOnBackdrop = true,
  closeOnEsc = true,
  showCloseButton = true,
  ariaLabel,
  footer,
  className,
  bodyClassName,
  children,
}: ModalProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  useLayoutEffect(() => {
    if (!open) return;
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
  }, [open]);

  if (!open) return null;

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    const dialogEl = dialogRef.current;
    if (dialogEl?.querySelector('[data-ui-popover-open="true"]')) {
      return;
    }
    if (closeOnEsc) {
      onClose();
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDialogElement>) => {
    if (!closeOnBackdrop) {
      pressedOutsideRef.current = false;
      return;
    }
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;
    if (dialogEl.querySelector('[data-ui-popover-open="true"]')) {
      pressedOutsideRef.current = false;
      return;
    }
    pressedOutsideRef.current = isOutsideDialogBounds(event, dialogEl);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDialogElement>) => {
    if (!closeOnBackdrop || !pressedOutsideRef.current) {
      pressedOutsideRef.current = false;
      return;
    }
    pressedOutsideRef.current = false;
    const dialogEl = dialogRef.current;
    if (dialogEl && isOutsideDialogBounds(event, dialogEl)) {
      onClose();
    }
  };

  const hasHeader = Boolean(title) || showCloseButton;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? ariaLabel : undefined}
      onCancel={handleCancel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={cn(
        'ui-dialog m-auto max-h-[90vh] w-[calc(100%-2rem)] flex-col rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-100 shadow-2xl',
        SIZE_CLASSES[size],
        className,
      )}
    >
      {hasHeader && (
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-zinc-800 px-5 py-3.5">
          <div className="flex min-w-0 items-start gap-2.5">
            {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
            <div className="min-w-0">
              {title && (
                <h2 id={titleId} className="text-sm font-semibold text-zinc-100">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-0.5 truncate text-[11px] text-zinc-400">{subtitle}</p>
              )}
            </div>
          </div>
          {showCloseButton && (
            <IconButton
              aria-label={t.common.close}
              variant="ghost"
              size="xs"
              icon={<X className="h-4 w-4" />}
              onClick={onClose}
            />
          )}
        </div>
      )}

      <div className={cn('min-h-0 flex-1 overflow-y-auto p-5', bodyClassName)}>{children}</div>

      {footer && (
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-zinc-800 px-5 py-3">
          {footer}
        </div>
      )}
    </dialog>
  );
}
