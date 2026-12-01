import { useMemo, useState, type FormEvent } from 'react';
import { Clapperboard, GripVertical, Pencil, Plus } from 'lucide-react';
import { PRODUCTION_STATUSES, STORY_ARC_COLOR_STYLES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, ProductionStatus, StoryArc } from '../../types/models';
import { formatDuration, getActivityDurationSec } from '../../utils/format';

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
          <select
            value={arcFilter}
            onChange={(e) => setArcFilter(e.target.value)}
            className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="all">{t.memory.showAllArcs}</option>
            <option value="none">{t.memory.noArcOption}</option>
            {storyArcs.map((arc) => (
              <option key={arc.id} value={arc.id}>
                {arc.title}
              </option>
            ))}
          </select>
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
                          <button
                            type="button"
                            onClick={() => onEditActivity(act)}
                            title={t.planner.editActivity}
                            className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenStudio(act.id)}
                            title={t.planner.openStudio}
                            className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-cyan-300"
                          >
                            <Clapperboard className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <h4 className="mt-1.5 text-xs font-semibold text-zinc-100">{act.title}</h4>

                      {arc && arcStyle && (
                        <span
                          className={`mt-1.5 inline-block rounded border px-1.5 py-0.5 text-[9px] font-medium ${arcStyle.badge}`}
                        >
                          {arc.title}
                        </span>
                      )}

                      <div className="mt-2 flex items-center justify-between font-mono-code text-[10px] text-zinc-500">
                        <span>{t.planner.shotSummary(act.shots.length, formatDuration(getActivityDurationSec(act)))}</span>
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
                <input
                  type="text"
                  value={quickTitles[status] ?? ''}
                  onChange={(e) =>
                    setQuickTitles((prev) => ({ ...prev, [status]: e.target.value }))
                  }
                  placeholder={t.planner.kanbanQuickAddPlaceholder}
                  className="min-w-0 flex-1 rounded border border-zinc-800 bg-zinc-950/80 px-2 py-1 text-[11px] text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!(quickTitles[status] ?? '').trim()}
                  title={t.planner.quickAddButton}
                  className="rounded border border-zinc-800 bg-zinc-950 p-1 text-zinc-400 transition-colors hover:border-cyan-500/50 hover:text-cyan-300 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}
