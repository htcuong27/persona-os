import { useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Plus,
  Repeat,
  Zap,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { Activity, PlannerViewMode, ProductionStatus } from '../../types/models';
import { getTodayDateString, shiftDateString, shiftMonthString } from '../../utils/format';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ActivityCard } from './ActivityCard';
import { ActivityModal } from './ActivityModal';
import { ContinuityRecallBanner } from './ContinuityRecallBanner';
import { KanbanBoardView } from './KanbanBoardView';
import { MonthCalendarView } from './MonthCalendarView';
import { RoutineTemplatesView } from './RoutineTemplatesView';
import { WeekCalendarView } from './WeekCalendarView';

const VIEW_MODES: Array<{ mode: PlannerViewMode; icon: typeof CalendarClock }> = [
  { mode: 'day', icon: CalendarClock },
  { mode: 'week', icon: CalendarDays },
  { mode: 'month', icon: Calendar },
  { mode: 'kanban', icon: Columns3 },
  { mode: 'routines', icon: Repeat },
];

export function DailyPlannerView() {
  const activities = usePersonaStore((s) => s.activities);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const storyArcs = usePersonaStore((s) => s.storyArcs);
  const routineTemplates = usePersonaStore((s) => s.routineTemplates);
  const selectedDate = usePersonaStore((s) => s.selectedDate);
  const plannerViewMode = usePersonaStore((s) => s.plannerViewMode);
  const setSelectedDate = usePersonaStore((s) => s.setSelectedDate);
  const setPlannerViewMode = usePersonaStore((s) => s.setPlannerViewMode);
  const openActivityInStudio = usePersonaStore((s) => s.openActivityInStudio);
  const addActivity = usePersonaStore((s) => s.addActivity);
  const updateActivity = usePersonaStore((s) => s.updateActivity);
  const deleteActivity = usePersonaStore((s) => s.deleteActivity);
  const setProductionStatus = usePersonaStore((s) => s.setProductionStatus);
  const updateContinuityNote = usePersonaStore((s) => s.updateContinuityNote);
  const applyRoutineTemplatesToWeek = usePersonaStore((s) => s.applyRoutineTemplatesToWeek);
  const runAutoPlanHorizonNow = usePersonaStore((s) => s.runAutoPlanHorizonNow);
  const isAutomationRunning = usePersonaStore((s) => s.isAutomationRunning);
  const { t } = useTranslation();

  const [modalOpen, setModalOpen] = useState(false);
  const [modalDate, setModalDate] = useState(selectedDate);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Activity | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [isQuickAdding, setIsQuickAdding] = useState(false);

  const vaultMap = useMemo(
    () => new Map(vaultItems.map((item) => [item.id, item])),
    [vaultItems],
  );

  const arcMap = useMemo(() => new Map(storyArcs.map((a) => [a.id, a])), [storyArcs]);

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

  const hasActiveRoutines = useMemo(
    () => routineTemplates.some((r) => r.isActive),
    [routineTemplates],
  );

  const handleStepDate = (direction: -1 | 1) => {
    if (plannerViewMode === 'week') {
      void setSelectedDate(shiftDateString(selectedDate, direction * 7));
    } else if (plannerViewMode === 'month') {
      void setSelectedDate(shiftMonthString(selectedDate, direction));
    } else {
      void setSelectedDate(shiftDateString(selectedDate, direction));
    }
  };

  const openNewModalForDate = (date: string) => {
    setEditingActivity(null);
    setModalDate(date);
    setModalOpen(true);
  };

  const computeNextTimeSlot = (dateStr: string): string => {
    const slots = activities
      .filter((a) => a.date === dateStr)
      .map((a) => a.timeSlot)
      .sort();
    const last = slots[slots.length - 1];
    if (!last) return '09:00';
    const [hh] = last.split(':').map(Number);
    if (!Number.isFinite(hh)) return '09:00';
    const nextHour = Math.min(22, hh + 1);
    return `${String(nextHour).padStart(2, '0')}:00`;
  };

  const handleDailyQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed || isQuickAdding) return;
    setIsQuickAdding(true);
    try {
      await addActivity({
        date: selectedDate,
        timeSlot: computeNextTimeSlot(selectedDate),
        title: trimmed,
        aspectRatio: '9:16',
      });
      setQuickTitle('');
    } finally {
      setIsQuickAdding(false);
    }
  };

  const handleKanbanQuickAdd = async (
    title: string,
    status: ProductionStatus,
    storyArcId?: string,
  ) => {
    const created = await addActivity({
      date: selectedDate,
      timeSlot: computeNextTimeSlot(selectedDate),
      title,
      storyArcId,
      aspectRatio: '9:16',
    });
    if (created && status !== 'idea') {
      await setProductionStatus(created.id, status);
    }
  };

  return (
    <main className="flex-1 overflow-y-auto bg-zinc-950 p-5">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
              {t.planner.heading}
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">{t.planner.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(plannerViewMode === 'day' ||
              plannerViewMode === 'week' ||
              plannerViewMode === 'month') && (
              <>
                <div className="flex items-center rounded-md border border-zinc-800 bg-zinc-900 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleStepDate(-1)}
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
                    onClick={() => handleStepDate(1)}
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
              </>
            )}

            <button
              type="button"
              disabled={isAutomationRunning}
              onClick={() => void runAutoPlanHorizonNow()}
              className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-400/25 disabled:opacity-50"
            >
              <Zap className="h-3.5 w-3.5" />
              {t.automation.inline.autoFillWeekButton}
            </button>

            <button
              type="button"
              onClick={() => openNewModalForDate(selectedDate)}
              className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-400"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.planner.addActivity}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900/80 p-1">
            {VIEW_MODES.map(({ mode, icon: Icon }) => {
              const active = plannerViewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => void setPlannerViewMode(mode)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-cyan-500 font-semibold text-zinc-950'
                      : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.planner.viewModes[mode]}
                </button>
              );
            })}
          </div>

          {plannerViewMode === 'day' && scheduledDates.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {scheduledDates.map((dateStr) => {
                const count = activities.filter((a) => a.date === dateStr).length;
                const isSelected = dateStr === selectedDate;
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => void setSelectedDate(dateStr)}
                    className={`rounded-md border px-2 py-1 font-mono-code text-[11px] transition-colors ${
                      isSelected
                        ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                        : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    {dateStr.slice(5)} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {plannerViewMode === 'day' && (
          <>
            <form
              onSubmit={(e) => void handleDailyQuickAdd(e)}
              className="flex items-center gap-2 rounded-lg border border-zinc-800/90 bg-zinc-900/50 p-1.5"
            >
              <input
                type="text"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder={t.planner.quickAddPlaceholder}
                className="min-w-0 flex-1 bg-transparent px-2.5 py-1 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!quickTitle.trim() || isQuickAdding}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.planner.quickAddButton}
              </button>
            </form>

            <ContinuityRecallBanner activities={activities} maxItems={3} />

            {dayActivities.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-900/30 py-16 text-center">
                <CalendarClock className="mb-3 h-7 w-7 text-zinc-600" />
                <p className="text-sm font-medium text-zinc-300">{t.planner.emptyDayTitle}</p>
                <p className="mt-1 max-w-md text-xs text-zinc-500">
                  {t.planner.emptyDayDescription}
                </p>
                <button
                  type="button"
                  onClick={() => openNewModalForDate(selectedDate)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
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
                    storyArc={activity.storyArcId ? arcMap.get(activity.storyArcId) : undefined}
                    onOpenStudio={openActivityInStudio}
                    onEdit={(target) => {
                      setEditingActivity(target);
                      setModalDate(target.date);
                      setModalOpen(true);
                    }}
                    onDelete={(target) => setPendingDelete(target)}
                    onChangeStatus={(id, status) => void setProductionStatus(id, status)}
                    onUpdateContinuityNote={(id, note) => void updateContinuityNote(id, note)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {plannerViewMode === 'week' && (
          <WeekCalendarView
            selectedDate={selectedDate}
            activities={activities}
            storyArcs={storyArcs}
            hasActiveRoutines={hasActiveRoutines}
            onSelectDay={(date) => {
              void setSelectedDate(date);
              void setPlannerViewMode('day');
            }}
            onAddForDate={openNewModalForDate}
            onMoveActivityDate={(activityId, newDate) =>
              void updateActivity(activityId, { date: newDate })
            }
            onOpenStudio={openActivityInStudio}
            onEditActivity={(target) => {
              setEditingActivity(target);
              setModalDate(target.date);
              setModalOpen(true);
            }}
            onApplyRoutinesToWeek={() => void applyRoutineTemplatesToWeek(selectedDate)}
          />
        )}

        {plannerViewMode === 'month' && (
          <MonthCalendarView
            selectedDate={selectedDate}
            activities={activities}
            storyArcs={storyArcs}
            onSelectDay={(date) => {
              void setSelectedDate(date);
              void setPlannerViewMode('day');
            }}
            onAddForDate={openNewModalForDate}
            onMoveActivityDate={(activityId, newDate) =>
              void updateActivity(activityId, { date: newDate })
            }
            onOpenStudio={openActivityInStudio}
          />
        )}

        {plannerViewMode === 'kanban' && (
          <KanbanBoardView
            activities={activities}
            storyArcs={storyArcs}
            onChangeStatus={(id, status) => void setProductionStatus(id, status)}
            onQuickAdd={handleKanbanQuickAdd}
            onOpenStudio={openActivityInStudio}
            onEditActivity={(target) => {
              setEditingActivity(target);
              setModalDate(target.date);
              setModalOpen(true);
            }}
          />
        )}

        {plannerViewMode === 'routines' && (
          <RoutineTemplatesView
            selectedDate={selectedDate}
            routineTemplates={routineTemplates}
            storyArcs={storyArcs}
            vaultItems={vaultItems}
          />
        )}
      </div>

      <ActivityModal
        open={modalOpen}
        defaultDate={modalDate}
        editingActivity={editingActivity}
        vaultItems={vaultItems}
        storyArcs={storyArcs}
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
