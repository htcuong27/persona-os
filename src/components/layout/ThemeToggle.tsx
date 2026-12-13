import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from '../../hooks/useTranslation';

const key = 'persona-os-theme';

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#141414' : '#f8f6f2');
}

export function initializeTheme() {
  try {
    applyTheme(localStorage.getItem(key) === 'dark');
  } catch {
    applyTheme(false);
  }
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
      title={label}
      className="flex size-9 shrink-0 items-center justify-center rounded-full text-cyan-400 hover:bg-cyan-500/10"
      onClick={() => {
        applyTheme(!dark);
        setDark(!dark);
        try {
          localStorage.setItem(key, dark ? 'light' : 'dark');
        } catch {
          // The theme still works for this page when storage is disabled.
        }
      }}
    >
      <Icon className="size-[18px]" />
    </button>
  );
}
