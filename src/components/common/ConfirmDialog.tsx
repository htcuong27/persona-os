import { AlertTriangle } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { Button, Modal } from '../ui';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  danger = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();

  const resolvedConfirm = confirmLabel ?? t.common.confirm;
  const resolvedCancel = cancelLabel ?? t.common.cancel;

  return (
    <Modal
      open={open}
      onClose={onCancel}
      size="sm"
      title={title}
      icon={
        danger ? (
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-red-500/15 text-red-400">
            <AlertTriangle className="h-4 w-4" />
          </span>
        ) : undefined
      }
      bodyClassName="py-4 text-sm leading-relaxed text-zinc-400"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} autoFocus={danger}>
            {resolvedCancel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {resolvedConfirm}
          </Button>
        </>
      }
    >
      {description}
    </Modal>
  );
}
