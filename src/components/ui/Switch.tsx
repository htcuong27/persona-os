import { cn } from './cn';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function Switch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  size = 'md',
  className,
}: SwitchProps) {
  const isSmall = size === 'sm';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/70 disabled:cursor-not-allowed disabled:opacity-50',
        isSmall ? 'h-4 w-7' : 'h-5 w-9',
        checked ? 'border-cyan-400 bg-cyan-500' : 'border-zinc-700 bg-zinc-800',
        className,
      )}
    >
      <span
        className={cn(
          'inline-block transform rounded-full bg-white transition-transform',
          isSmall ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5',
          checked
            ? isSmall
              ? 'translate-x-3.5'
              : 'translate-x-4'
            : 'translate-x-0.5',
        )}
      />
    </button>
  );
}
