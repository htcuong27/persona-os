import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { cn } from './cn';
import { usePopoverPosition } from './usePopoverPosition';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export type SelectSize = 'xs' | 'sm' | 'md';

export interface SelectProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<SelectOption<T>>;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  size?: SelectSize;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  id?: string;
  name?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  align?: 'start' | 'end';
  menuMinWidth?: number;
  fullWidth?: boolean;
}

const TRIGGER_SIZE_CLASSES: Record<SelectSize, string> = {
  xs: 'h-7 px-2 text-[11px]',
  sm: 'h-8 px-2.5 text-xs',
  md: 'h-9 px-3 text-xs',
};

const CUSTOM_BG_RE = /(?:^|\s)bg-/;
const CUSTOM_TEXT_COLOR_RE =
  /(?:^|\s)text-(?!(?:left|right|center|justify|start|end|xs|sm|base|lg|xl|\dxl|\[[0-9])(?:\s|$))/;

function filterSelectOptions<T extends string>(
  options: ReadonlyArray<SelectOption<T>>,
  searchable: boolean,
  query: string,
): ReadonlyArray<SelectOption<T>> {
  const q = query.trim().toLowerCase();
  if (!searchable || !q) return options;
  return options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(q) ||
      (opt.description ? opt.description.toLowerCase().includes(q) : false),
  );
}

export function Select<T extends string = string>({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  invalid = false,
  size = 'sm',
  searchable = false,
  searchPlaceholder,
  emptyMessage,
  id,
  name,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  className,
  triggerClassName,
  menuClassName,
  align = 'start',
  menuMinWidth,
  fullWidth = true,
}: SelectProps<T>) {
  const { t } = useTranslation();
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);

  const coords = usePopoverPosition({
    open,
    triggerRef,
    menuRef,
    align,
    menuMinWidth,
    chromeHeight: searchable ? 48 : 8,
  });

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filteredOptions = useMemo(
    () => filterSelectOptions(options, searchable, searchQuery),
    [options, searchable, searchQuery],
  );

  const hasCustomBg = Boolean(triggerClassName && CUSTOM_BG_RE.test(triggerClassName));
  const hasCustomTextColor = Boolean(
    triggerClassName && CUSTOM_TEXT_COLOR_RE.test(triggerClassName),
  );

  const findNextEnabledIndex = useCallback(
    (start: number, delta: 1 | -1, list: ReadonlyArray<SelectOption<T>>): number => {
      if (list.length === 0) return -1;
      for (let step = 0; step < list.length; step += 1) {
        const idx = (start + delta * step + list.length) % list.length;
        if (!list[idx]?.disabled) return idx;
      }
      return -1;
    },
    [],
  );

  const closeMenu = useCallback((returnFocus: boolean) => {
    setOpen(false);
    setSearchQuery('');
    setActiveIndex(-1);
    if (returnFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    const selectedIdx = options.findIndex((opt) => opt.value === value && !opt.disabled);
    const initialIdx =
      selectedIdx >= 0 ? selectedIdx : findNextEnabledIndex(0, 1, options);
    setActiveIndex(initialIdx);
    setOpen(true);
    if (!searchable) {
      triggerRef.current?.focus();
    }
  }, [disabled, findNextEnabledIndex, options, searchable, value]);

  const commitOption = useCallback(
    (opt: SelectOption<T>) => {
      if (opt.disabled) return;
      onChange(opt.value);
      closeMenu(true);
    },
    [closeMenu, onChange],
  );

  useEffect(() => {
    if (disabled && open) {
      setOpen(false);
      setSearchQuery('');
      setActiveIndex(-1);
    }
  }, [disabled, open]);

  useEffect(() => {
    optionRefs.current.length = filteredOptions.length;
  }, [filteredOptions.length]);

  useEffect(() => {
    if (!open || !searchable) return;
    requestAnimationFrame(() => searchInputRef.current?.focus());
  }, [open, searchable]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    optionRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      closeMenu(false);
    };
    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleDocumentKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleDocumentKeyDown, true);
    };
  }, [closeMenu, open]);

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
      return;
    }
    if (event.key === 'Tab') {
      closeMenu(false);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const start = activeIndex < 0 ? 0 : activeIndex + 1;
      setActiveIndex(findNextEnabledIndex(start, 1, filteredOptions));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const start = activeIndex < 0 ? filteredOptions.length - 1 : activeIndex - 1;
      setActiveIndex(findNextEnabledIndex(start, -1, filteredOptions));
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(findNextEnabledIndex(0, 1, filteredOptions));
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(findNextEnabledIndex(filteredOptions.length - 1, -1, filteredOptions));
      return;
    }
    if (event.key === 'Enter' || (event.key === ' ' && event.target !== searchInputRef.current)) {
      if (activeIndex >= 0 && filteredOptions[activeIndex]) {
        event.preventDefault();
        commitOption(filteredOptions[activeIndex]);
      }
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    handleMenuKeyDown(event);
  };

  const activeDescendantId =
    open && activeIndex >= 0 && filteredOptions[activeIndex]
      ? `${baseId}-option-${activeIndex}`
      : undefined;

  return (
    <div className={cn('relative', fullWidth ? 'block w-full' : 'inline-block', className)}>
      {name && <input type="hidden" name={name} value={value} />}

      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-activedescendant={activeDescendantId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-invalid={invalid || undefined}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border text-left transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
          !hasCustomBg && 'bg-zinc-950',
          !hasCustomTextColor && 'text-zinc-100',
          TRIGGER_SIZE_CLASSES[size],
          invalid
            ? 'border-red-500/70 focus:border-red-400'
            : open
              ? 'border-cyan-500'
              : 'border-zinc-800 hover:border-zinc-700 focus:border-cyan-500',
          triggerClassName,
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          {selectedOption?.icon && (
            <span className="shrink-0 text-zinc-400">{selectedOption.icon}</span>
          )}
          <span className={cn('truncate', !selectedOption && 'text-zinc-500')}>
            {selectedOption ? selectedOption.label : (placeholder ?? t.common.selectPlaceholder)}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform duration-150',
            open && 'rotate-180 text-cyan-400',
          )}
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          popover="manual"
          data-ui-popover-open="true"
          onKeyDown={handleMenuKeyDown}
          style={{
            position: 'fixed',
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            minWidth: `${coords.minWidth}px`,
            maxWidth: `${coords.maxWidth}px`,
            visibility: coords.ready ? 'visible' : 'hidden',
          }}
          className={cn(
            'ui-popover-reset z-[70] rounded-lg border border-zinc-700/80 bg-zinc-900 text-zinc-100 shadow-2xl shadow-black/60',
            menuClassName,
          )}
        >
          {searchable && (
            <div className="border-b border-zinc-800 p-1.5">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-zinc-500" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    const nextQuery = e.target.value;
                    setSearchQuery(nextQuery);
                    const nextFiltered = filterSelectOptions(options, true, nextQuery);
                    setActiveIndex(findNextEnabledIndex(0, 1, nextFiltered));
                  }}
                  placeholder={searchPlaceholder ?? t.common.searchPlaceholder}
                  className="h-7 w-full rounded border border-zinc-800 bg-zinc-950 pr-2 pl-7 text-xs text-zinc-100 placeholder-zinc-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div
            id={listboxId}
            role="listbox"
            style={{ maxHeight: `${coords.listMaxHeight}px` }}
            className="overflow-y-auto p-1"
          >
            {filteredOptions.length === 0 ? (
              <div className="px-2.5 py-2 text-center text-xs text-zinc-500">
                {emptyMessage ?? t.common.noOptions}
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={opt.value}
                    ref={(el) => {
                      optionRefs.current[idx] = el;
                    }}
                    id={`${baseId}-option-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onMouseEnter={() => {
                      if (!opt.disabled) setActiveIndex(idx);
                    }}
                    onClick={() => commitOption(opt)}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                      isSelected
                        ? 'bg-cyan-500/12 text-cyan-300'
                        : isActive
                          ? 'bg-zinc-800 text-zinc-50'
                          : 'text-zinc-200 hover:bg-zinc-800/80',
                    )}
                  >
                    <span className="flex min-w-0 flex-1 items-start gap-2">
                      {opt.icon && (
                        <span className="mt-0.5 shrink-0 text-zinc-400">{opt.icon}</span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{opt.label}</span>
                        {opt.description && (
                          <span className="block truncate text-[11px] text-zinc-400">
                            {opt.description}
                          </span>
                        )}
                      </span>
                    </span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-cyan-400" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
