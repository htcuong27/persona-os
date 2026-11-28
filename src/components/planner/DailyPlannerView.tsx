import { useMemo, useState } from 'react';
import { CalendarClock, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { Activity } from '../../types/models';
import { getTodayDateString, shiftDateString } from '../../utils/format';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ActivityCard } from './ActivityCard';
import { ActivityModal } from './ActivityModal';
import { ContinuityRecallBanner } from './ContinuityRecallBanner';

export function DailyPlannerView() {
  const activities = usePersonaStore((s) => s.activities);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const selectedDate = usePersonaStore((s) => s.selectedDate);
  const setSelectedDate = usePersonaStore((s) => s.setSelectedDate);
  const openActivityInStudio = usePersonaStore((s) => s.openActivityInStudio);
  const deleteActivity = usePersonaStore((s) => s.deleteActivity);
  const setProductionStatus = usePersonaStore((s) => s.setProductionStatus);
  const updateContinuityNote = usePersonaStore((s) => s.updateContinuityNote);
  const { t } = useTranslation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Activity | null>(null);

  const vaultMap = useMemo(
    () => new Map(vaultItems.map((item) => [item.id, item])),
    [vaultItems],
  );

  const dayActivities = useMemo(
    () =>
      activities
        .filter((a) => a.date === selectedDate)
        .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot)),
    [activities, selectedDate],
  );

  const scheduledDates = useMemo(() => {
    const dates = new Set(activities.map((a) => a.date));
    return Array.from(dates).sort((a, b) => b.localeCompare(a)).slice(0, 7);
  }, [activities]);

  return (
    <main className="flex-1 overflow-y-auto bg-zinc-950 p-5">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
              {t.planner.heading}
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">{t.planner.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-md border border-zinc-800 bg-zinc-900 p-0.5">
              <button
                type="button"
                onClick={() => void setSelectedDate(shiftDateString(selectedDate, -1))}
                title={t.planner.prevDay}
                className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) void setSelectedDate(e.target.value);
                }}
                className="bg-transparent px-2 font-mono-code text-xs text-zinc-100 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void setSelectedDate(shiftDateString(selectedDate, 1))}
                title={t.planner.nextDay}
                className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => void setSelectedDate(getTodayDateString())}
              className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
            >
              {t.common.today}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingActivity(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.planner.addActivity}
            </button>
          </div>
        </div>

        {scheduledDates.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {scheduledDates.map((dateStr) => {
              const count = activities.filter((a) => a.date === dateStr).length;
              const isSelected = dateStr === selectedDate;
              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => void setSelectedDate(dateStr)}
                  className={`rounded-md border px-2.5 py-1 font-mono-code text-[11px] transition-colors ${
                    isSelected
                      ? 'border-indigo-500/60 bg-indigo-500/15 text-indigo-200'
                      : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  {dateStr} ({count})
                </button>
              );
            })}
          </div>
        )}

        <ContinuityRecallBanner activities={activities} maxItems={3} />

        {dayActivities.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-900/30 py-16 text-center">
            <CalendarClock className="mb-3 h-7 w-7 text-zinc-600" />
            <p className="text-sm font-medium text-zinc-300">{t.planner.emptyDayTitle}</p>
            <p className="mt-1 max-w-md text-xs text-zinc-500">{t.planner.emptyDayDescription}</p>
            <button
              type="button"
              onClick={() => {
                setEditingActivity(null);
                setModalOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.planner.addActivity}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {dayActivities.map((activity) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                vaultMap={vaultMap}
                onOpenStudio={openActivityInStudio}
                onEdit={(target) => {
                  setEditingActivity(target);
                  setModalOpen(true);
                }}
                onDelete={(target) => setPendingDelete(target)}
                onChangeStatus={(id, status) => void setProductionStatus(id, status)}
                onUpdateContinuityNote={(id, note) => void updateContinuityNote(id, note)}
              />
            ))}
          </div>
        )}
      </div>

      <ActivityModal
        open={modalOpen}
        defaultDate={selectedDate}
        editingActivity={editingActivity}
        vaultItems={vaultItems}
        allActivities={activities}
        onClose={() => setModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t.planner.deleteTitle}
        description={pendingDelete ? t.planner.deleteDescription(pendingDelete.title) : ''}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            void deleteActivity(pendingDelete.id);
          }
          setPendingDelete(null);
        }}
      />
    </main>
  );
}
