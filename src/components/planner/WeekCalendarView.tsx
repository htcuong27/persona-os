import { useMemo, useState } from 'react';
import { Clapperboard, Plus, Repeat } from 'lucide-react';
import { STORY_ARC_COLOR_STYLES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, StoryArc } from '../../types/models';
import { getTodayDateString, getWeekDates, getWeekdayOfDate } from '../../utils/format';

interface WeekCalendarViewProps {
  selectedDate: string;
  activities: Activity[];
  storyArcs: StoryArc[];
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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
        <span className="font-mono-code">
          {weekDates[0]} → {weekDates[6]}
        </span>

        {hasActiveRoutines && (
          <button
            type="button"
            onClick={onApplyRoutinesToWeek}
            className="inline-flex items-center gap-1.5 rounded-md border border-indigo-500/40 bg-indigo-500/12 px-2.5 py-1 text-[11px] font-medium text-indigo-200 transition-colors hover:bg-indigo-500/20"
          >
            <Repeat className="h-3.5 w-3.5" />
            {t.planner.applyRoutinesWeek}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-7">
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
              className={`flex min-h-[260px] flex-col rounded-lg border transition-colors ${
                isDragOver
                  ? 'border-indigo-400 bg-indigo-500/10'
                  : isSelected
                    ? 'border-indigo-500/60 bg-zinc-900/80'
                    : 'border-zinc-800/90 bg-zinc-900/45'
              }`}
            >
              <div className="flex items-center justify-between border-b border-zinc-800/80 px-2.5 py-2">
                <button
                  type="button"
                  onClick={() => onSelectDay(date)}
                  className="text-left hover:text-indigo-300"
                >
                  <p className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                    {t.planner.weekdaysShort[weekday]}
                  </p>
                  <p
                    className={`font-mono-code text-xs font-semibold ${
                      isToday ? 'text-indigo-400' : 'text-zinc-200'
                    }`}
                  >
                    {date.slice(5)}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onAddForDate(date)}
                  title={t.planner.addActivity}
                  className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex-1 space-y-1.5 p-2">
                {dayItems.length === 0 ? (
                  <p className="py-4 text-center text-[10px] text-zinc-600">{t.common.none}</p>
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
                        onClick={() => onEditActivity(act)}
                        className={`group cursor-grab rounded-md border border-zinc-800 bg-zinc-950/90 p-2 transition-colors hover:border-zinc-700 active:cursor-grabbing ${
                          arcStyle ? `border-l-2 ${arcStyle.border}` : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono-code text-[10px] font-semibold text-indigo-300">
                            {act.timeSlot}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenStudio(act.id);
                            }}
                            title={t.planner.openStudio}
                            className="rounded p-0.5 text-zinc-500 opacity-70 hover:bg-zinc-800 hover:text-indigo-300 group-hover:opacity-100"
                          >
                            <Clapperboard className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] font-medium text-zinc-100">
                          {act.title}
                        </p>
                        <p className="mt-1 text-[9px] text-zinc-500">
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
    </div>
  );
}
