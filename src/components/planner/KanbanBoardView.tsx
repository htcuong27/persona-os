import { useMemo, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Clapperboard, GripVertical, Pencil, Plus } from 'lucide-react';
import { PRODUCTION_STATUSES, STORY_ARC_COLOR_STYLES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, ProductionStatus, StoryArc } from '../../types/models';
import { formatDuration, getActivityDurationSec } from '../../utils/format';
import { IconButton, Input, Select, type SelectOption } from '../ui';

interface KanbanBoardViewProps {
  activities: Activity[];
  storyArcs: StoryArc[];
  onChangeStatus: (activityId: string, status: ProductionStatus) => void;
  onQuickAdd: (title: string, status: ProductionStatus, storyArcId?: string) => Promise<void>;
  onOpenStudio: (activityId: string) => void;
  onEditActivity: (activity: Activity) => void;
}

export function KanbanBoardView({
  activities,
  storyArcs,
  onChangeStatus,
  onQuickAdd,
  onOpenStudio,
  onEditActivity,
}: KanbanBoardViewProps) {
  const { t } = useTranslation();
  const [arcFilter, setArcFilter] = useState<string>('all');
  const [dragOverStatus, setDragOverStatus] = useState<ProductionStatus | null>(null);
  const [quickTitles, setQuickTitles] = useState<Partial<Record<ProductionStatus, string>>>({});

  const arcMap = useMemo(() => new Map(storyArcs.map((a) => [a.id, a])), [storyArcs]);

  const arcOptions = useMemo<SelectOption<string>[]>(
    () => [
      { value: 'all', label: t.memory.showAllArcs },
      { value: 'none', label: t.memory.noArcOption },
      ...storyArcs.map((arc) => ({ value: arc.id, label: arc.title })),
    ],
    [storyArcs, t.memory.noArcOption, t.memory.showAllArcs],
  );

  const filteredActivities = useMemo(() => {
    if (arcFilter === 'all') return activities;
    if (arcFilter === 'none') return activities.filter((a) => !a.storyArcId);
    return activities.filter((a) => a.storyArcId === arcFilter);
  }, [activities, arcFilter]);

  const grouped = useMemo(() => {
    const map: Record<ProductionStatus, Activity[]> = {
      idea: [],
      storyboarding: [],
      generating: [],
      'post-production': [],
      ready: [],
    };
    for (const act of filteredActivities) {
      map[act.productionStatus].push(act);
    }
    return map;
  }, [filteredActivities]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-zinc-500">{t.planner.kanbanDragHint}</p>

        {storyArcs.length > 0 && (
          <Select
            size="xs"
            fullWidth={false}
            align="end"
            menuMinWidth={180}
            aria-label={t.memory.linkedArcLabel}
            value={arcFilter}
            onChange={setArcFilter}
            options={arcOptions}
            triggerClassName="bg-zinc-900 text-zinc-200"
          />
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
        {PRODUCTION_STATUSES.map((status) => {
          const items = grouped[status];
          const isOver = dragOverStatus === status;

          return (
            <div
              key={status}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverStatus !== status) setDragOverStatus(status);
              }}
              onDragLeave={() => {
                if (dragOverStatus === status) setDragOverStatus(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverStatus(null);
                const activityId = e.dataTransfer.getData('text/plain');
                if (activityId) {
                  onChangeStatus(activityId, status);
                }
              }}
              className={`flex min-h-[380px] flex-col rounded-lg border transition-colors ${
                isOver
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-zinc-800/90 bg-zinc-900/40'
              }`}
            >
              <div className="flex items-center justify-between border-b border-zinc-800/80 px-3 py-2.5">
                <span
                  className={`text-xs font-semibold ${
                    status === 'ready' ? 'text-emerald-300' : 'text-zinc-200'
                  }`}
                >
                  {t.planner.productionStatuses[status]}
                </span>
                <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-400">
                  {items.length}
                </span>
              </div>

              <div className="flex-1 space-y-2 p-2.5">
                {items.map((act) => {
                  const arc = act.storyArcId ? arcMap.get(act.storyArcId) : undefined;
                  const arcStyle = arc ? STORY_ARC_COLOR_STYLES[arc.color] : null;

                  return (
                    <article
                      key={act.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', act.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      className={`cursor-grab rounded-md border border-zinc-800 bg-zinc-950/90 p-2.5 transition-colors hover:border-zinc-700 active:cursor-grabbing ${
                        arcStyle ? `border-l-2 ${arcStyle.border}` : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1 font-mono-code text-[10px] text-zinc-500">
                          <GripVertical className="h-3 w-3 text-zinc-600" />
                          {act.date.slice(5)} · {act.timeSlot}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <IconButton
                            aria-label={t.planner.editActivity}
                            title={t.planner.editActivity}
                            variant="ghost"
                            size="xs"
                            onClick={() => onEditActivity(act)}
                            icon={<Pencil className="h-3 w-3" />}
                          />
                          <IconButton
                            aria-label={t.planner.openStudio}
                            title={t.planner.openStudio}
                            variant="ghost"
                            size="xs"
                            onClick={() => onOpenStudio(act.id)}
                            icon={<Clapperboard className="h-3 w-3" />}
                            className="hover:text-cyan-300"
                          />
                        </div>
                      </div>

                      <h4 className="mt-1.5 break-words text-xs font-semibold text-zinc-100">{act.title}</h4>

                      {arc && arcStyle && (
                        <span
                          className={`mt-1.5 inline-block rounded border px-1.5 py-0.5 text-[11px] font-medium ${arcStyle.badge}`}
                        >
                          {arc.title}
                        </span>
                      )}

                      <div className="mt-2 flex items-center justify-between gap-2 font-mono-code text-[11px] text-zinc-400">
                        <span className="truncate">
                          {t.planner.shotSummary(act.shots.length, formatDuration(getActivityDurationSec(act)))}
                        </span>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconButton
                            aria-label={t.planner.productionStatuses[PRODUCTION_STATUSES[Math.max(0, PRODUCTION_STATUSES.indexOf(status) - 1)]]}
                            title={t.planner.productionStatuses[PRODUCTION_STATUSES[Math.max(0, PRODUCTION_STATUSES.indexOf(status) - 1)]]}
                            variant="ghost"
                            size="xs"
                            disabled={PRODUCTION_STATUSES.indexOf(status) === 0}
                            onClick={() => {
                              const idx = PRODUCTION_STATUSES.indexOf(status);
                              if (idx > 0) onChangeStatus(act.id, PRODUCTION_STATUSES[idx - 1]);
                            }}
                            icon={<ChevronLeft className="h-3 w-3" />}
                          />
                          <IconButton
                            aria-label={t.planner.productionStatuses[PRODUCTION_STATUSES[Math.min(PRODUCTION_STATUSES.length - 1, PRODUCTION_STATUSES.indexOf(status) + 1)]]}
                            title={t.planner.productionStatuses[PRODUCTION_STATUSES[Math.min(PRODUCTION_STATUSES.length - 1, PRODUCTION_STATUSES.indexOf(status) + 1)]]}
                            variant="ghost"
                            size="xs"
                            disabled={PRODUCTION_STATUSES.indexOf(status) === PRODUCTION_STATUSES.length - 1}
                            onClick={() => {
                              const idx = PRODUCTION_STATUSES.indexOf(status);
                              if (idx < PRODUCTION_STATUSES.length - 1) {
                                onChangeStatus(act.id, PRODUCTION_STATUSES[idx + 1]);
                              }
                            }}
                            icon={<ChevronRight className="h-3 w-3" />}
                          />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              <form
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  const title = (quickTitles[status] ?? '').trim();
                  if (!title) return;
                  const resolvedArcId =
                    arcFilter !== 'all' && arcFilter !== 'none' ? arcFilter : undefined;
                  setQuickTitles((prev) => ({ ...prev, [status]: '' }));
                  void onQuickAdd(title, status, resolvedArcId);
                }}
                className="flex items-center gap-1 border-t border-zinc-800/80 p-2"
              >
                <Input
                  type="text"
                  size="xs"
                  value={quickTitles[status] ?? ''}
                  onChange={(e) =>
                    setQuickTitles((prev) => ({ ...prev, [status]: e.target.value }))
                  }
                  placeholder={t.planner.kanbanQuickAddPlaceholder}
                  className="h-6 min-w-0 flex-1 bg-zinc-950/80"
                />
                <IconButton
                  type="submit"
                  aria-label={t.planner.quickAddButton}
                  title={t.planner.quickAddButton}
                  variant="outline"
                  size="xs"
                  disabled={!(quickTitles[status] ?? '').trim()}
                  icon={<Plus className="h-3.5 w-3.5" />}
                  className="hover:border-cyan-500/50 hover:text-cyan-300"
                />
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}
