import { memo } from 'react';
import {
  ArrowLeft,
  FolderOpen,
  GitBranch,
  LayoutGrid,
  List,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Zap,
} from 'lucide-react';
import { PRODUCTION_STATUSES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, ProductionStatus, StoryboardViewMode } from '../../types/models';
import { formatDuration } from '../../utils/format';

export type StudioSurface = 'storyboard' | 'board';

interface StudioToolbarProps {
  activity: Activity;
  activities: Activity[];
  totalDurationSec: number;
  studioSurface: StudioSurface;
  viewMode: StoryboardViewMode;
  inspectorOpen: boolean;
  isAutomationRunning: boolean;
  localFolderName: string | null;
  localFilesCount: number;
  onBackToPlanner: () => void;
  onSelectActivity: (activityId: string) => void;
  onSelectSurfaceAndView: (surface: StudioSurface, mode?: StoryboardViewMode) => void;
  onChangeProductionStatus: (status: ProductionStatus) => void;
  onOpenFolderDrawer: () => void;
  onBatchRenderEpisode: () => void;
  onAddShot: () => void;
  onToggleInspector: () => void;
}

export const StudioToolbar = memo(function StudioToolbar({
  activity,
  activities,
  totalDurationSec,
  studioSurface,
  viewMode,
  inspectorOpen,
  isAutomationRunning,
  localFolderName,
  localFilesCount,
  onBackToPlanner,
  onSelectActivity,
  onSelectSurfaceAndView,
  onChangeProductionStatus,
  onOpenFolderDrawer,
  onBatchRenderEpisode,
  onAddShot,
  onToggleInspector,
}: StudioToolbarProps) {
  const { t } = useTranslation();

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-900/60 px-4 py-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onBackToPlanner}
          className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
        >
          <ArrowLeft className="h-3 w-3" />
          <span className="hidden sm:inline">{t.studio.backToPlanner}</span>
        </button>

        <select
          aria-label={t.studio.activitySelectorLabel}
          value={activity.id}
          onChange={(e) => onSelectActivity(e.target.value)}
          className="max-w-[220px] truncate rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-100 focus:border-cyan-500 focus:outline-none sm:max-w-xs"
        >
          {activities.map((act) => (
            <option key={act.id} value={act.id}>
              {act.date} {act.timeSlot} · {act.title}
            </option>
          ))}
        </select>

        <span className="rounded bg-zinc-800/90 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-300">
          {activity.aspectRatio}
        </span>
        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono-code text-[11px] font-medium text-amber-300 ring-1 ring-amber-500/30">
          {formatDuration(totalDurationSec)}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-950 p-0.5">
          <button
            type="button"
            onClick={() => onSelectSurfaceAndView('storyboard', 'grid')}
            title={t.studio.viewGrid}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] transition-colors ${
              studioSurface === 'storyboard' && viewMode === 'grid'
                ? 'bg-cyan-500 font-semibold text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectSurfaceAndView('storyboard', 'list')}
            title={t.studio.viewList}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] transition-colors ${
              studioSurface === 'storyboard' && viewMode === 'list'
                ? 'bg-cyan-500 font-semibold text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectSurfaceAndView('board')}
            title={t.studio.board}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] transition-colors ${
              studioSurface === 'board'
                ? 'bg-cyan-500 font-semibold text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">{t.studio.board}</span>
          </button>
        </div>

        <select
          value={activity.productionStatus}
          onChange={(e) => onChangeProductionStatus(e.target.value as ProductionStatus)}
          className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200 focus:border-cyan-500 focus:outline-none"
        >
          {PRODUCTION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {t.planner.productionStatuses[status]}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onOpenFolderDrawer}
          title={t.localFolder.toolbarButton}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
            localFolderName
              ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/20'
              : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
          }`}
        >
          <FolderOpen className="h-3.5 w-3.5" />
          <span className="hidden max-w-[120px] truncate 2xl:inline">
            {localFolderName
              ? `${localFolderName} (${localFilesCount})`
              : t.localFolder.toolbarButton}
          </span>
        </button>

        <button
          type="button"
          disabled={isAutomationRunning || activity.shots.length === 0}
          onClick={onBatchRenderEpisode}
          title={t.automation.inline.batchRenderEpisodeButton}
          className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition-colors hover:bg-cyan-400/25 disabled:opacity-50"
        >
          {isAutomationRunning ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Zap className="h-3.5 w-3.5" />
          )}
          <span className="hidden md:inline">{t.automation.inline.batchRenderEpisodeButton}</span>
        </button>

        <button
          type="button"
          onClick={onAddShot}
          className="inline-flex items-center gap-1 rounded-md bg-cyan-500 px-2.5 py-1 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-400"
        >
          <Plus className="h-3.5 w-3.5" />
          {t.studio.addShot}
        </button>

        <button
          type="button"
          onClick={onToggleInspector}
          title={t.inspector.heading}
          className={`rounded-md border p-1.5 transition-colors ${
            inspectorOpen
              ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
              : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
          }`}
        >
          {inspectorOpen ? (
            <PanelRightClose className="h-3.5 w-3.5" />
          ) : (
            <PanelRightOpen className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </header>
  );
});
