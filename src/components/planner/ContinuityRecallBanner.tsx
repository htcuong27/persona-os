import { useMemo } from 'react';
import { BookOpen } from 'lucide-react';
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
    <section className="rounded-lg border border-amber-500/25 bg-amber-500/6 p-3.5">
      <div className="mb-2 flex items-center gap-2 text-amber-300">
        <BookOpen className="h-3.5 w-3.5 shrink-0" />
        <h3 className="text-[11px] font-semibold tracking-wider uppercase">
          {t.planner.continuityRecallHeading}
        </h3>
      </div>

      <ul className="space-y-2">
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
    </section>
  );
}
