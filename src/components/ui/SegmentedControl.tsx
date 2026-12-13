import type { ReactNode } from 'react';
import { cn } from './cn';

export interface SegmentedOption<T extends string = string> {
  value: T;
  label?: ReactNode;
  icon?: ReactNode;
  title?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<SegmentedOption<T>>;
  size?: 'xs' | 'sm';
  variant?: 'solid' | 'subtle';
  fullWidth?: boolean;
  ariaLabel?: string;
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm', string> = {
  xs: 'px-2 py-1 text-[11px]',
  sm: 'px-2.5 py-1.5 text-xs',
};

export function SegmentedControl<T extends string = string>({
  value,
  onChange,
  options,
  size = 'xs',
  variant = 'solid',
  fullWidth = false,
  ariaLabel,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-md border border-zinc-800 bg-zinc-950 p-0.5',
        fullWidth && 'w-full',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const activeClasses =
          variant === 'solid'
            ? 'bg-cyan-500 font-semibold text-zinc-950 shadow-xs'
            : 'bg-cyan-500/20 font-semibold text-cyan-200 ring-1 ring-cyan-500/40 shadow-xs';

        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={opt.ariaLabel ?? (typeof opt.label === 'string' ? undefined : opt.title)}
            title={opt.title}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex cursor-pointer select-none items-center justify-center gap-1.5 rounded transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/70 disabled:pointer-events-none disabled:opacity-45',
              SIZE_CLASSES[size],
              fullWidth && 'flex-1',
              active ? activeClasses : 'font-medium text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200',
            )}
          >
            {opt.icon}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
