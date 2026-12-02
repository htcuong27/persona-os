import type { ReactNode } from 'react';
import { cn } from './cn';

export interface EmptyStateProps {
  icon?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-950/60 text-center',
        compact ? 'px-3 py-4' : 'px-6 py-10',
        className,
      )}
    >
      {icon && <div className="mb-2 text-zinc-600">{icon}</div>}
      {title && <p className="text-xs font-medium text-zinc-300">{title}</p>}
      {description && (
        <p className={cn('text-xs text-zinc-500', Boolean(title) && 'mt-1')}>{description}</p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
