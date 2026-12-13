import { useMemo, useState } from 'react';
import { Clapperboard, Clock, Pencil, Plus, Repeat } from 'lucide-react';
import { STORY_ARC_COLOR_STYLES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, StoryArc, VaultItem } from '../../types/models';
import { getTodayDateString, getWeekDates, getWeekdayOfDate } from '../../utils/format';
import { MediaImage } from '../common/MediaImage';
import { resolveShotPreview } from '../storyboard/shotDisplay';
import { Button, IconButton } from '../ui';

interface WeekCalendarViewProps {
  selectedDate: string;
  activities: Activity[];
  storyArcs: StoryArc[];
  vaultMap: Map<string, VaultItem>;
  hasActiveRoutines: boolean;
  onSelectDay: (date: string) => void;
  onAddForDate: (date: string) => void;
  onMoveActivityDate: (activityId: string, newDate: string) => void;
  onOpenStudio: (activityId: string) => void;
  onEditActivity: (activity: Activity) => void;
  onApplyRoutinesToWeek: () => void;
}

export function WeekCalendarView({
  selectedDate,
  activities,
  storyArcs,
  vaultMap,
  hasActiveRoutines,
  onSelectDay,
  onAddForDate,
  onMoveActivityDate,
  onOpenStudio,
  onEditActivity,
  onApplyRoutinesToWeek,
}: WeekCalendarViewProps) {
  const { t } = useTranslation();
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const today = getTodayDateString();

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const arcMap = useMemo(() => new Map(storyArcs.map((a) => [a.id, a])), [storyArcs]);

  const activitiesByDate = useMemo(() => {
    const map = new Map<string, Activity[]>();
    for (const date of weekDates) {
      map.set(date, []);
    }
    for (const act of activities) {
      const list = map.get(act.date);
      if (list) list.push(act);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));
    }
    return map;
  }, [activities, weekDates]);

  const selectedActivity = activities.find((activity) =>
    activity.id === selectedActivityId && weekDates.includes(activity.date),
  );
  const attachedAssets = selectedActivity?.attachedVaultItemIds.flatMap((id) => {
    const item = vaultMap.get(id);
    return item ? [item] : [];
  }) ?? [];
  const preview = selectedActivity?.shots[0] && resolveShotPreview(selectedActivity.shots[0]);
  const coverId = preview?.previewMediaId ?? attachedAssets.find((item) => item.referenceImageId)?.referenceImageId;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
        <span className="font-mono-code">
          {weekDates[0]} → {weekDates[6]}
        </span>

        {hasActiveRoutines && (
          <Button
            size="xs"
            variant="accent-subtle"
            leftIcon={<Repeat className="h-3.5 w-3.5" />}
            onClick={onApplyRoutinesToWeek}
          >
            {t.planner.applyRoutinesWeek}
          </Button>
        )}
      </div>

      <div className={selectedActivity ? 'grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]' : ''}>
        <div className="grid min-w-0 grid-cols-1 gap-2.5 lg:grid-cols-7">
          {weekDates.map((date) => {
            const dayItems = activitiesByDate.get(date) ?? [];
            const weekday = getWeekdayOfDate(date);
            const isToday = date === today;
            const isSelected = date === selectedDate;
            const isDragOver = dragOverDate === date;

            return (
              <div
                key={date}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverDate !== date) setDragOverDate(date);
                }}
                onDragLeave={() => {
                  if (dragOverDate === date) setDragOverDate(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverDate(null);
                  const activityId = e.dataTransfer.getData('text/plain');
                  if (activityId) {
                    onMoveActivityDate(activityId, date);
                  }
                }}
                className={`flex min-w-0 md:min-h-[260px] flex-col rounded-lg border transition-colors ${
                  isDragOver
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : isSelected
                      ? 'border-cyan-500/60 bg-zinc-900/80'
                      : 'border-zinc-800/90 bg-zinc-900/45'
                }`}
              >
                <div className="flex items-center justify-between border-b border-zinc-800/80 px-2.5 py-2">
                  <button
                    type="button"
                    onClick={() => onSelectDay(date)}
                    className="text-left hover:text-cyan-300"
                  >
                    <p className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                      {t.planner.weekdaysShort[weekday]}
                    </p>
                    <p
                      className={`font-mono-code text-xs font-semibold ${
                        isToday ? 'text-cyan-400' : 'text-zinc-200'
                      }`}
                    >
                      {date.slice(5)}
                    </p>
                  </button>

                  <IconButton
                    aria-label={t.planner.addActivity}
                    title={t.planner.addActivity}
                    size="xs"
                    variant="ghost"
                    onClick={() => onAddForDate(date)}
                    icon={<Plus className="h-3.5 w-3.5" />}
                  />
                </div>

                <div className="flex-1 space-y-1.5 p-2">
                  {dayItems.length === 0 ? (
                    <p className="py-1 text-center text-[10px] text-zinc-600">{t.common.none}</p>
                  ) : (
                    dayItems.map((act) => {
                      const arc = act.storyArcId ? arcMap.get(act.storyArcId) : undefined;
                      const arcStyle = arc ? STORY_ARC_COLOR_STYLES[arc.color] : null;
                      return (
                        <div
                          key={act.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', act.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          className={`group cursor-grab rounded-md border bg-zinc-950/90 p-2 transition-colors active:cursor-grabbing ${act.id === selectedActivityId ? 'border-cyan-400' : 'border-zinc-800 hover:border-zinc-700'} ${
                            arcStyle ? `border-l-2 ${arcStyle.border}` : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono-code text-[10px] font-semibold text-cyan-300">
                              {act.timeSlot}
                            </span>
                            <IconButton
                              aria-label={t.planner.openStudio}
                              title={t.planner.openStudio}
                              size="xs"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenStudio(act.id);
                              }}
                              className="p-0.5 opacity-70 hover:text-cyan-300 group-hover:opacity-100"
                              icon={<Clapperboard className="h-3 w-3" />}
                            />
                          </div>
                          <button
                            type="button"
                            aria-pressed={act.id === selectedActivityId}
                            onClick={() => setSelectedActivityId(act.id)}
                            className="mt-1 block w-full break-words text-left text-[11px] font-medium text-zinc-100 hover:text-cyan-200"
                          >
                            {act.title}
                          </button>
                          <p className="mt-1 text-[11px] text-zinc-400">
                            {t.planner.productionStatuses[act.productionStatus]}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {selectedActivity && (
          <aside className="order-first space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/55 p-4 xl:order-none">
            {(coverId || preview?.remotePreviewUrl) && (
              <div className="aspect-video overflow-hidden rounded-lg bg-zinc-950">
                {coverId ? (
                  <MediaImage mediaId={coverId} alt={selectedActivity.title} className="size-full object-cover" />
                ) : (
                  <img
                    src={preview?.remotePreviewUrl}
                    alt={selectedActivity.title}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                )}
              </div>
            )}
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-100">{selectedActivity.title}</h2>
              <IconButton
                variant="outline"
                aria-label={t.planner.editActivity}
                title={t.planner.editActivity}
                onClick={() => onEditActivity(selectedActivity)}
                icon={<Pencil className="h-4 w-4" />}
              />
            </div>
            <p className="flex items-center gap-2 text-xs text-zinc-400">
              <Clock className="h-4 w-4" /> {selectedActivity.date} · {selectedActivity.timeSlot}
            </p>
            {attachedAssets.length > 0 && (
              <div className="space-y-2 border-t border-zinc-800 pt-3">
                <h3 className="text-sm font-medium">{t.planner.attachedVaultLabel}</h3>
                <div className="grid grid-cols-3 gap-2">
                  {attachedAssets.map((item) => (
                    <div key={item.id} className="min-w-0 overflow-hidden rounded-lg border border-zinc-800">
                      <div className="aspect-square">
                        <MediaImage mediaId={item.referenceImageId} alt={item.name} className="size-full object-cover" />
                      </div>
                      <p className="truncate px-1 py-1.5 text-xs" title={item.name}>{item.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <Button
              fullWidth
              variant="primary"
              onClick={() => onOpenStudio(selectedActivity.id)}
              leftIcon={<Clapperboard className="h-4 w-4" />}
            >
              {t.planner.openStudio}
            </Button>
          </aside>
        )}
      </div>
    </div>
  );
}
