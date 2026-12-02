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

export type DrawerSize = 'sm' | 'md' | 'lg' | 'xl';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  side?: 'right' | 'left';
  size?: DrawerSize;
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  showCloseButton?: boolean;
  ariaLabel?: string;
  footer?: ReactNode;
  closeOnBackdrop?: boolean;
  closeOnEsc?: boolean;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

const SIZE_CLASSES: Record<DrawerSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
  xl: 'max-w-2xl',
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

export function Drawer({
  open,
  onClose,
  side = 'right',
  size = 'md',
  title,
  subtitle,
  icon,
  showCloseButton = true,
  ariaLabel,
  footer,
  closeOnBackdrop = true,
  closeOnEsc = true,
  className,
  bodyClassName,
  children,
}: DrawerProps) {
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

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? ariaLabel : undefined}
      onCancel={handleCancel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={cn(
        'ui-drawer my-0 h-dvh w-full flex-col border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl',
        side === 'right' ? 'mr-0 ml-auto border-l' : 'mr-auto ml-0 border-r',
        SIZE_CLASSES[size],
        className,
      )}
    >
      {title ? (
        <>
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
            <div className="flex min-w-0 items-start gap-2.5">
              {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
              <div className="min-w-0">
                <h2 id={titleId} className="text-sm font-semibold text-zinc-100">
                  {title}
                </h2>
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
          <div className={cn('min-h-0 flex-1 overflow-y-auto p-5', bodyClassName)}>
            {children}
          </div>
          {footer && (
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-zinc-800 px-5 py-3">
              {footer}
            </div>
          )}
        </>
      ) : (
        <div className={cn('flex min-h-0 flex-1 flex-col', bodyClassName)}>{children}</div>
      )}
    </dialog>
  );
}
