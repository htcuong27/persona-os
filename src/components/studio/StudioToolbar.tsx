import { memo, useMemo } from 'react';
import {
  ArrowLeft,
  FolderOpen,
  Ellipsis,
  GitBranch,
  LayoutGrid,
  List,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Zap,
} from 'lucide-react';
import { PRODUCTION_STATUSES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, ProductionStatus, StoryboardViewMode } from '../../types/models';
import { formatDuration } from '../../utils/format';
import {
  Badge,
  Button,
  IconButton,
  SegmentedControl,
  Select,
  type SegmentedOption,
  type SelectOption,
} from '../ui';

export type StudioSurface = 'storyboard' | 'board';
type SurfaceViewKey = 'grid' | 'list' | 'board';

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
  onBatchRenderEpisode?: () => void;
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

  const activityOptions = useMemo<SelectOption<string>[]>(
    () =>
      activities.map((act) => ({
        value: act.id,
        label: `${act.date} ${act.timeSlot} · ${act.title}`,
      })),
    [activities],
  );

  const statusOptions = useMemo<SelectOption<ProductionStatus>[]>(
    () =>
      PRODUCTION_STATUSES.map((status) => ({
        value: status,
        label: t.planner.productionStatuses[status],
      })),
    [t.planner.productionStatuses],
  );

  const surfaceOptions = useMemo<SegmentedOption<SurfaceViewKey>[]>(
    () => [
      {
        value: 'grid',
        icon: <LayoutGrid className="h-3.5 w-3.5" />,
        label: <span className="hidden md:inline">{t.studio.storyboardView}</span>,
        title: t.studio.viewGrid,
        ariaLabel: t.studio.viewGrid,
      },
      {
        value: 'list',
        icon: <List className="h-3.5 w-3.5" />,
        title: t.studio.viewList,
        ariaLabel: t.studio.viewList,
      },
      {
        value: 'board',
        icon: <GitBranch className="h-3.5 w-3.5" />,
        label: <span className="hidden md:inline">{t.studio.board}</span>,
        title: t.studio.board,
        ariaLabel: t.studio.board,
      },
    ],
    [t.studio.board, t.studio.storyboardView, t.studio.viewGrid, t.studio.viewList],
  );

  const activeSurfaceKey: SurfaceViewKey =
    studioSurface === 'board' ? 'board' : viewMode;

  return (
    <header className="relative flex shrink-0 flex-wrap items-center justify-between gap-2 pb-1">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="xs"
          aria-label={t.studio.backToPlanner}
          onClick={onBackToPlanner}
          leftIcon={<ArrowLeft className="h-3 w-3" />}
          className="text-zinc-400"
        >
          <span className="hidden sm:inline">{t.studio.backToPlanner}</span>
        </Button>

        <Select
          size="xs"
          fullWidth={false}
          searchable
          menuMinWidth={260}
          aria-label={t.studio.activitySelectorLabel}
          value={activity.id}
          onChange={onSelectActivity}
          options={activityOptions}
          triggerClassName="max-w-[calc(100vw-13rem)] font-medium sm:max-w-xs"
        />

        <Badge mono>{activity.aspectRatio}</Badge>
        <Badge variant="amber" size="sm" mono>
          {formatDuration(totalDurationSec)}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <SegmentedControl
          size="xs"
          value={activeSurfaceKey}
          onChange={(next) => {
            if (next === 'board') {
              onSelectSurfaceAndView('board');
            } else {
              onSelectSurfaceAndView('storyboard', next);
            }
          }}
          options={surfaceOptions}
        />

        <details className="group">
          <summary className="flex min-h-7 cursor-pointer select-none list-none items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 text-xs font-medium text-zinc-300 transition-colors duration-150 hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100">
            <Ellipsis className="h-3.5 w-3.5" aria-hidden="true" /> {t.studio.tools}
          </summary>
          <div className="absolute inset-x-3 z-30 mt-1.5 flex flex-col items-start gap-2 rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 shadow-2xl sm:inset-x-auto sm:right-4">
            <Select
              size="xs"
              fullWidth={false}
              align="end"
              menuMinWidth={160}
              aria-label={t.planner.productionStatusLabel}
              value={activity.productionStatus}
              onChange={onChangeProductionStatus}
              options={statusOptions}
              triggerClassName="text-zinc-200"
            />

            <Button
              variant="outline"
              size="xs"
              onClick={onOpenFolderDrawer}
              title={t.localFolder.toolbarButton}
              leftIcon={<FolderOpen className="h-3.5 w-3.5" />}
              className={
                localFolderName
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/20'
                  : undefined
              }
            >
              <span className="max-w-48 truncate">
                {localFolderName
                  ? `${localFolderName} (${localFilesCount})`
                  : t.localFolder.toolbarButton}
              </span>
            </Button>

            {onBatchRenderEpisode && <Button
              variant="accent-subtle"
              size="xs"
              loading={isAutomationRunning}
              disabled={activity.shots.length === 0}
              onClick={onBatchRenderEpisode}
              title={t.automation.inline.batchRenderEpisodeButton}
              leftIcon={<Zap className="h-3.5 w-3.5" />}
            >
              {t.automation.inline.batchRenderEpisodeButton}
            </Button>}
          </div>
        </details>

        <Button
          variant="primary"
          size="xs"
          onClick={onAddShot}
          leftIcon={<Plus className="h-3.5 w-3.5" />}
        >
          {t.studio.addShot}
        </Button>

        <IconButton
          aria-label={t.inspector.heading}
          title={t.inspector.heading}
          variant={inspectorOpen ? 'accent-subtle' : 'outline'}
          size="sm"
          onClick={onToggleInspector}
          icon={
            inspectorOpen ? (
              <PanelRightClose className="h-3.5 w-3.5" />
            ) : (
              <PanelRightOpen className="h-3.5 w-3.5" />
            )
          }
        />
      </div>
    </header>
  );
});
