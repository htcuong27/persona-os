import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { STORY_ARC_COLOR_STYLES, WEEKDAYS_ORDERED } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, StoryArc } from '../../types/models';
import { getMonthGridDates, getTodayDateString } from '../../utils/format';
import { IconButton } from '../ui';

interface MonthCalendarViewProps {
  selectedDate: string;
  activities: Activity[];
  storyArcs: StoryArc[];
  onSelectDay: (date: string) => void;
  onAddForDate: (date: string) => void;
  onMoveActivityDate: (activityId: string, newDate: string) => void;
  onOpenStudio: (activityId: string) => void;
}

export function MonthCalendarView({
  selectedDate,
  activities,
  storyArcs,
  onSelectDay,
  onAddForDate,
  onMoveActivityDate,
  onOpenStudio,
}: MonthCalendarViewProps) {
  const { t } = useTranslation();
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const today = getTodayDateString();

  const cells = useMemo(() => getMonthGridDates(selectedDate), [selectedDate]);
  const arcMap = useMemo(() => new Map(storyArcs.map((a) => [a.id, a])), [storyArcs]);

  const activitiesByDate = useMemo(() => {
    const map = new Map<string, Activity[]>();
    for (const act of activities) {
      const existing = map.get(act.date);
      if (existing) {
        existing.push(act);
      } else {
        map.set(act.date, [act]);
      }
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));
    }
    return map;
  }, [activities]);

  return (
    <div className="overflow-x-auto pb-1">
      <div className="min-w-[640px] space-y-2">
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS_ORDERED.map((weekday) => (
            <div
              key={weekday}
              className="py-1 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase"
            >
              {t.planner.weekdaysShort[weekday]}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
        {cells.map(({ date, inCurrentMonth }) => {
          const dayItems = activitiesByDate.get(date) ?? [];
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
                if (activityId) onMoveActivityDate(activityId, date);
              }}
              className={`group flex min-h-[104px] flex-col rounded-md border p-1.5 transition-colors ${
                isDragOver
                  ? 'border-cyan-400 bg-cyan-500/15'
                  : isSelected
                    ? 'border-cyan-500/70 bg-zinc-900/90'
                    : inCurrentMonth
                      ? 'border-zinc-800/90 bg-zinc-900/50'
                      : 'border-zinc-900 bg-zinc-950/60 opacity-50'
              }`}
            >
              <div className="mb-1 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onSelectDay(date)}
                  className={`rounded px-1 font-mono-code text-[11px] font-semibold ${
                    isToday
                      ? 'bg-cyan-500 font-semibold text-zinc-950'
                      : 'text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100'
                  }`}
                >
                  {Number(date.slice(8))}
                </button>

                <IconButton
                  aria-label={t.planner.addActivity}
                  title={t.planner.addActivity}
                  size="xs"
                  variant="ghost"
                  onClick={() => onAddForDate(date)}
                  className="p-0.5 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
                  icon={<Plus className="h-3 w-3" />}
                />
              </div>

              <div className="space-y-1">
                {dayItems.slice(0, 3).map((act) => {
                  const arc = act.storyArcId ? arcMap.get(act.storyArcId) : undefined;
                  const dotClass = arc ? STORY_ARC_COLOR_STYLES[arc.color].dot : 'bg-zinc-500';
                  return (
                    <button
                      key={act.id}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', act.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onClick={() => onOpenStudio(act.id)}
                      className="flex w-full items-center gap-1 truncate rounded border border-zinc-800 bg-zinc-950/90 px-1.5 py-0.5 text-left text-[10px] text-zinc-200 hover:border-cyan-500/50"
                    >
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
                      <span className="shrink-0 font-mono-code text-[10px] text-zinc-400">
                        {act.timeSlot}
                      </span>
                      <span className="truncate">{act.title}</span>
                    </button>
                  );
                })}
                {dayItems.length > 3 && (
                  <button
                    type="button"
                    onClick={() => onSelectDay(date)}
                    className="w-full text-left font-mono-code text-[10px] text-cyan-400 hover:underline"
                  >
                    +{dayItems.length - 3}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </div>
  );
}
