import { useMemo } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity } from '../../types/models';

interface ContinuityRecallBannerProps {
  activities: Activity[];
  excludeActivityId?: string;
  maxItems?: number;
}

export function ContinuityRecallBanner({
  activities,
  excludeActivityId,
  maxItems = 3,
}: ContinuityRecallBannerProps) {
  const { t } = useTranslation();

  const recentNotes = useMemo(() => {
    return [...activities]
      .filter((a) => a.id !== excludeActivityId && a.continuityNote.trim().length > 0)
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.timeSlot.localeCompare(a.timeSlot);
      })
      .slice(0, maxItems);
  }, [activities, excludeActivityId, maxItems]);

  if (recentNotes.length === 0) return null;

  return (
    <details className="group text-xs text-zinc-400">
      <summary className="flex w-fit list-none items-center gap-2 py-1.5 hover:text-zinc-200">
        <BookOpen className="size-4 text-amber-300" />
        {t.planner.continuityRecallHeading} ({recentNotes.length})
        <ChevronDown className="size-4 group-open:rotate-180" />
      </summary>
      <ul className="mt-2 space-y-2">
        {recentNotes.map((activity) => (
          <li
            key={activity.id}
            className="rounded-md border border-amber-500/15 bg-zinc-950/70 px-3 py-2"
          >
            <p className="font-mono-code text-[10px] text-amber-400/90">
              {t.planner.fromDateLabel(`${activity.date} ${activity.timeSlot}`, activity.title)}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-200">{activity.continuityNote}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}
