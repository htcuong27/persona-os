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
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800/90 bg-zinc-900/35 text-center',
        compact ? 'px-4 py-5' : 'px-6 py-12',
        className,
      )}
    >
      {icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 text-zinc-500">
          {icon}
        </div>
      )}
      {title && <p className="text-sm font-medium text-zinc-200">{title}</p>}
      {description && (
        <p className={cn('max-w-sm text-xs leading-relaxed text-zinc-400', Boolean(title) && 'mt-1.5')}>
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
