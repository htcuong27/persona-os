import { useCallback, useLayoutEffect, useState, type RefObject } from 'react';

interface PopoverElement extends HTMLElement {
  showPopover: () => void;
  hidePopover: () => void;
}

export interface PopoverCoords {
  ready: boolean;
  top: number;
  left: number;
  minWidth: number;
  maxWidth: number;
  listMaxHeight: number;
}

interface UsePopoverPositionOptions {
  open: boolean;
  triggerRef: RefObject<HTMLElement | null>;
  menuRef: RefObject<HTMLElement | null>;
  align: 'start' | 'end';
  menuMinWidth?: number;
  chromeHeight: number;
}

function hasPopoverApi(el: HTMLElement): el is PopoverElement {
  const candidate: { showPopover?: unknown; hidePopover?: unknown } = el;
  return typeof candidate.showPopover === 'function' && typeof candidate.hidePopover === 'function';
}

function isPopoverCurrentlyOpen(el: HTMLElement): boolean {
  try {
    return el.matches(':popover-open');
  } catch {
    return false;
  }
}

export function usePopoverPosition({
  open,
  triggerRef,
  menuRef,
  align,
  menuMinWidth,
  chromeHeight,
}: UsePopoverPositionOptions): PopoverCoords {
  const [coords, setCoords] = useState<PopoverCoords>({
    ready: false,
    top: 0,
    left: 0,
    minWidth: 160,
    maxWidth: 420,
    listMaxHeight: 260,
  });

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    const menuEl = menuRef.current;
    if (!triggerEl || !menuEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const gap = 4;
    const margin = 8;
    const maxWidth = Math.min(window.innerWidth - margin * 2, 420);
    const minWidth = Math.min(Math.max(rect.width, menuMinWidth ?? 0), maxWidth);

    // Apply width constraints before measuring so scrollHeight/offsetWidth reflect real wrapping.
    menuEl.style.minWidth = `${minWidth}px`;
    menuEl.style.maxWidth = `${maxWidth}px`;

    const listEl = menuEl.querySelector<HTMLElement>('[role="listbox"]');
    const naturalListHeight = listEl ? listEl.scrollHeight : 240;
    const naturalMenuHeight = naturalListHeight + chromeHeight;

    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const neededBelow = Math.min(naturalMenuHeight, 280 + chromeHeight);
    const openUpward = spaceBelow < neededBelow && spaceAbove > spaceBelow;

    const availableSpace = Math.max(0, (openUpward ? spaceAbove : spaceBelow) - gap);
    const listMaxHeight = Math.max(80, Math.min(280, availableSpace - chromeHeight));
    const effectiveMenuHeight = Math.min(naturalMenuHeight, listMaxHeight + chromeHeight);
    const measuredWidth = Math.max(menuEl.offsetWidth, minWidth);

    const top = openUpward
      ? Math.max(margin, rect.top - gap - effectiveMenuHeight)
      : Math.min(
        Math.max(margin, window.innerHeight - margin - effectiveMenuHeight),
        rect.bottom + gap,
      );

    const rawLeft = align === 'end' ? rect.right - measuredWidth : rect.left;
    const left = Math.max(
      margin,
      Math.min(rawLeft, Math.max(margin, window.innerWidth - margin - measuredWidth)),
    );

    setCoords((prev) => {
      if (
        prev.ready &&
        prev.top === top &&
        prev.left === left &&
        prev.minWidth === minWidth &&
        prev.maxWidth === maxWidth &&
        prev.listMaxHeight === listMaxHeight
      ) {
        return prev;
      }
      return { ready: true, top, left, minWidth, maxWidth, listMaxHeight };
    });
  }, [align, chromeHeight, menuMinWidth, menuRef, triggerRef]);

  useLayoutEffect(() => {
    if (!open) {
      setCoords((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const triggerEl = triggerRef.current;
    const menuEl = menuRef.current;
    if (!menuEl) return;

    if (hasPopoverApi(menuEl)) {
      if (!menuEl.getAttribute('popover')) {
        menuEl.setAttribute('popover', 'manual');
      }
      try {
        if (!isPopoverCurrentlyOpen(menuEl)) {
          menuEl.showPopover();
        }
      } catch {
        // Ignore if popover API is blocked in an unusual environment
      }
    }

    updatePosition();

    const handleResize = () => updatePosition();
    const handleScroll = (event: Event) => {
      if (event.target instanceof Node && menuEl.contains(event.target)) {
        return;
      }
      updatePosition();
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updatePosition());
      observer.observe(menuEl);
      if (triggerEl) {
        observer.observe(triggerEl);
      }
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
      observer?.disconnect();
      if (hasPopoverApi(menuEl) && isPopoverCurrentlyOpen(menuEl)) {
        try {
          menuEl.hidePopover();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, [menuRef, open, triggerRef, updatePosition]);

  return coords;
}
