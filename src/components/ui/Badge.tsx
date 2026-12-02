import type { ReactNode } from 'react';
import { cn } from './cn';

export type BadgeVariant =
  | 'neutral'
  | 'cyan'
  | 'emerald'
  | 'amber'
  | 'red'
  | 'violet'
  | 'sky';

export type BadgeSize = 'xs' | 'sm';

export interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  mono?: boolean;
  pill?: boolean;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-zinc-800/90 text-zinc-300 ring-1 ring-zinc-700/60',
  cyan: 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30',
  emerald: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35',
  amber: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30',
  red: 'bg-red-500/15 text-red-300 ring-1 ring-red-500/35',
  violet: 'bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/40',
  sky: 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/35',
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  xs: 'gap-1 px-1.5 py-0.5 text-[10px]',
  sm: 'gap-1.5 px-2 py-0.5 text-[11px]',
};

export function Badge({
  variant = 'neutral',
  size = 'xs',
  mono = false,
  pill = false,
  icon,
  className,
  children,
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center font-medium leading-tight',
        pill ? 'rounded-full' : 'rounded',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        mono && 'font-mono-code',
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
