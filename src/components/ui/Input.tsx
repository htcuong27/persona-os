import type { InputHTMLAttributes, ReactNode, Ref, TextareaHTMLAttributes } from 'react';
import { cn } from './cn';

export type InputSize = 'xs' | 'sm' | 'md';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: InputSize;
  invalid?: boolean;
  mono?: boolean;
  ref?: Ref<HTMLInputElement>;
}

const INPUT_SIZE_CLASSES: Record<InputSize, string> = {
  xs: 'h-7 px-2 text-[11px]',
  sm: 'h-8 px-2.5 text-xs',
  md: 'h-9 px-3 text-xs',
};

const BASE_FIELD_CLASSES =
  'w-full rounded-md border bg-zinc-950 text-zinc-100 placeholder-zinc-600 transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-50';

export function Input({
  size = 'sm',
  invalid = false,
  mono = false,
  className,
  ref,
  ...props
}: InputProps) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        BASE_FIELD_CLASSES,
        INPUT_SIZE_CLASSES[size],
        invalid
          ? 'border-red-500/70 focus:border-red-400'
          : 'border-zinc-800 focus:border-cyan-500',
        mono && 'font-mono-code',
        className,
      )}
      {...props}
    />
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  size?: 'sm' | 'md';
  invalid?: boolean;
  mono?: boolean;
  resize?: 'none' | 'y';
  ref?: Ref<HTMLTextAreaElement>;
}

const TEXTAREA_SIZE_CLASSES: Record<'sm' | 'md', string> = {
  sm: 'px-2.5 py-1.5 text-xs',
  md: 'px-3 py-2 text-xs leading-relaxed',
};

export function Textarea({
  size = 'md',
  invalid = false,
  mono = false,
  resize = 'none',
  className,
  ref,
  ...props
}: TextareaProps) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        BASE_FIELD_CLASSES,
        TEXTAREA_SIZE_CLASSES[size],
        resize === 'none' ? 'resize-none' : 'resize-y',
        invalid
          ? 'border-red-500/70 focus:border-red-400'
          : 'border-zinc-800 focus:border-cyan-500',
        mono && 'font-mono-code',
        className,
      )}
      {...props}
    />
  );
}

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  compact?: boolean;
  className?: string;
  children: ReactNode;
}

export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  compact = false,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className={cn(
          'mb-1 block font-medium',
          compact ? 'text-[11px] text-zinc-400' : 'text-xs text-zinc-300',
        )}
      >
        {label}
        {required && <span className="ml-0.5 text-red-400">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-[11px] text-red-400">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[11px] text-zinc-500">{hint}</p>
      ) : null}
    </div>
  );
}
