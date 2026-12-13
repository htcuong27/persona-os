import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from '../../hooks/useTranslation';

const key = 'persona-os-theme';

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark);
  const surface = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-zinc-950')
    .trim();
  if (surface) {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', surface);
  }
}

function getInitialDark(): boolean {
  try {
    const stored = localStorage.getItem(key);
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

export function initializeTheme() {
  applyTheme(getInitialDark());
}

export function ThemeToggle() {
  const { t } = useTranslation();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const label = dark ? t.topBar.useLight : t.topBar.useDark;
  const Icon = dark ? Sun : Moon;

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={dark}
      title={label}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-950/70 text-cyan-400 transition-all duration-150 hover:border-zinc-700 hover:bg-zinc-800/80 hover:text-cyan-300 active:scale-[0.96]"
      onClick={() => {
        const next = !dark;
        applyTheme(next);
        setDark(next);
        try {
          localStorage.setItem(key, next ? 'dark' : 'light');
        } catch {
          // The theme still works for this page when storage is disabled.
        }
      }}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}
