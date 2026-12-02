import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'danger-outline'
  | 'accent-subtle';

export type ButtonSize = 'xs' | 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-cyan-500 text-zinc-950 font-semibold hover:bg-cyan-400 active:bg-cyan-300',
  secondary:
    'border border-zinc-700 bg-zinc-800/70 text-zinc-200 font-medium hover:bg-zinc-800 hover:text-zinc-100',
  outline:
    'border border-zinc-800 bg-zinc-950 text-zinc-300 font-medium hover:border-zinc-700 hover:text-zinc-100',
  ghost:
    'text-zinc-400 font-medium hover:bg-zinc-800 hover:text-zinc-200',
  danger:
    'bg-red-600 text-white font-medium hover:bg-red-500 active:bg-red-700',
  'danger-outline':
    'border border-red-500/40 bg-red-500/10 text-red-300 font-medium hover:bg-red-500/20',
  'accent-subtle':
    'border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 font-medium hover:bg-cyan-400/25',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-7 gap-1 rounded-md px-2 text-[11px]',
  sm: 'h-8 gap-1.5 rounded-md px-3 text-xs',
  md: 'h-9 gap-2 rounded-md px-4 text-xs',
};

export function Button({
  variant = 'secondary',
  size = 'sm',
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  type = 'button',
  className,
  children,
  ref,
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/70 disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
}

export type IconButtonVariant = 'ghost' | 'outline' | 'secondary' | 'danger' | 'accent-subtle';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  'aria-label': string;
  variant?: IconButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-6 w-6 rounded',
  sm: 'h-7 w-7 rounded-md',
  md: 'h-8 w-8 rounded-md',
};

export function IconButton({
  variant = 'ghost',
  size = 'sm',
  loading = false,
  icon,
  disabled,
  type = 'button',
  className,
  ref,
  ...props
}: IconButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/70 disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASSES[variant],
        ICON_SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : icon}
    </button>
  );
}
