import { useMemo } from 'react';
import { Clapperboard, Clock, Layers } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActiveProject, useShotCraftStore } from '../../store/useShotCraftStore';
import { formatDuration, getProjectStats } from '../../utils/format';
import { TopBarActions } from './TopBarActions';

export function TopBar() {
  const activeProject = useShotCraftStore(selectActiveProject);
  const { t } = useTranslation();

  const stats = useMemo(
    () => (activeProject ? getProjectStats(activeProject) : null),
    [activeProject],
  );

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-zinc-800/80 bg-zinc-950 px-4 print:hidden">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
            <Clapperboard className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-100">ShotCraft</span>
        </div>

        <span className="h-4 w-px bg-zinc-800" />

        {activeProject && stats && (
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="truncate text-sm font-medium text-zinc-200">{activeProject.name}</h1>
            <span className="hidden rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono-code text-[11px] text-zinc-400 sm:inline-block">
              {activeProject.aspectRatio}
            </span>
            <div className="hidden items-center gap-3 text-xs text-zinc-400 md:flex">
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-zinc-500" />
                {t.topBar.sceneCount(stats.sceneCount)} · {t.topBar.shotCount(stats.shotCount)}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-code text-amber-400/90">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(stats.totalDurationSec)}
              </span>
            </div>
          </div>
        )}
      </div>

      <TopBarActions activeProject={activeProject} />
    </header>
  );
}
