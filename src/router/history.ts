import { useSyncExternalStore } from 'react';

export interface RouterLocation {
  pathname: string;
  search: string;
  fullPath: string;
}

const listeners = new Set<() => void>();
let cachedSnapshot: RouterLocation = readBrowserLocation();

function readBrowserLocation(): RouterLocation {
  if (typeof window === 'undefined') {
    return { pathname: '/', search: '', fullPath: '/' };
  }
  const pathname = window.location.pathname || '/';
  const search = window.location.search || '';
  return {
    pathname,
    search,
    fullPath: `${pathname}${search}`,
  };
}

function refreshSnapshot(): void {
  const next = readBrowserLocation();
  if (
    next.pathname !== cachedSnapshot.pathname ||
    next.search !== cachedSnapshot.search
  ) {
    cachedSnapshot = next;
    for (const listener of listeners) {
      listener();
    }
  }
}

let popstateBound = false;

function ensurePopstateListener(): void {
  if (popstateBound || typeof window === 'undefined') return;
  window.addEventListener('popstate', refreshSnapshot);
  popstateBound = true;
}

export function getRouterSnapshot(): RouterLocation {
  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname || '/';
    const search = window.location.search || '';
    if (
      pathname !== cachedSnapshot.pathname ||
      search !== cachedSnapshot.search
    ) {
      cachedSnapshot = { pathname, search, fullPath: `${pathname}${search}` };
    }
  }
  return cachedSnapshot;
}

export function subscribeRouter(listener: () => void): () => void {
  ensurePopstateListener();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function navigateTo(to: string, options: { replace?: boolean } = {}): void {
  if (typeof window === 'undefined') return;
  const current = `${window.location.pathname || '/'}${window.location.search || ''}`;
  if (to === current) return;

  if (options.replace) {
    window.history.replaceState(null, '', to);
  } else {
    window.history.pushState(null, '', to);
  }
  refreshSnapshot();
}

export function useRouterLocation(): RouterLocation {
  return useSyncExternalStore(subscribeRouter, getRouterSnapshot, getRouterSnapshot);
}
