import { useActivityFocus } from '../../hooks/useActivityFocus';
import { useMemo, useRef, useState } from 'react';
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
import { Button, IconButton, Input, SegmentedControl, type SegmentedOption } from '../ui';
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
  useActivityFocus();
  const { t } = useTranslation();

  const [modalOpen, setModalOpen] = useState(false);
  const [modalDate, setModalDate] = useState(selectedDate);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Activity | null>(null);
  const ideaRef = useRef<HTMLInputElement>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const localQwen = usePersonaStore((s) => s.copilotSettings.provider.endsWith('-local'));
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

  const viewModeOptions = useMemo<SegmentedOption<PlannerViewMode>[]>(
    () =>
      VIEW_MODES.map(({ mode, icon: Icon }) => ({
        value: mode,
        label: t.planner.viewModes[mode],
        icon: <Icon className="hidden size-3.5 sm:block" />,
      })),
    [t.planner.viewModes],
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

  const handleDailyQuickAdd = async (openStudio: boolean, scriptWithQwen = false) => {
    const trimmed = quickTitle.trim();
    if (!trimmed || isQuickAdding) return;
    setIsQuickAdding(true);
    try {
      const created = await addActivity({
        date: selectedDate,
        timeSlot: computeNextTimeSlot(selectedDate),
        title: trimmed,
        scriptWithQwen,
        initialShotAction: openStudio ? trimmed : undefined,
        aspectRatio: '9:16',
      });
      if (!created) return;
      setQuickTitle('');
      if (openStudio && usePersonaStore.getState().activeTab === 'planner') openActivityInStudio(created.id);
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
    <main className="min-w-0 flex-1 overflow-y-auto bg-zinc-950 p-3 sm:p-5">
      <div className="mx-auto max-w-6xl space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
              {t.planner.heading}
            </h1>
            <p className="sr-only">{t.planner.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(plannerViewMode === 'day' ||
              plannerViewMode === 'week' ||
              plannerViewMode === 'month') && (
              <>
                <div className="flex items-center rounded-md border border-zinc-800 bg-zinc-900 p-0.5">
                  <IconButton
                    aria-label={t.planner.prevDay}
                    title={t.planner.prevDay}
                    variant="ghost"
                    size="xs"
                    onClick={() => handleStepDate(-1)}
                    icon={<ChevronLeft className="h-3.5 w-3.5" />}
                  />
                  <Input
                    type="date"
                    size="xs"
                    aria-label={t.planner.heading}
                    mono
                    value={selectedDate}
                    onChange={(e) => {
                      if (e.target.value) void setSelectedDate(e.target.value);
                    }}
                    className="h-6 w-auto border-0 bg-transparent px-2"
                  />
                  <IconButton
                    aria-label={t.planner.nextDay}
                    title={t.planner.nextDay}
                    variant="ghost"
                    size="xs"
                    onClick={() => handleStepDate(1)}
                    icon={<ChevronRight className="h-3.5 w-3.5" />}
                  />
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void setSelectedDate(getTodayDateString())}
                  className="bg-zinc-900"
                >
                  {t.common.today}
                </Button>
              </>
            )}

            <Button
              variant="outline"
              size="sm"
              disabled={isAutomationRunning}
              onClick={() => void runAutoPlanHorizonNow()}
              leftIcon={<Zap className="h-3.5 w-3.5" />}
            >
              {t.automation.inline.autoFillWeekButton}
            </Button>

            <Button
              variant={plannerViewMode === 'day' ? 'outline' : 'primary'}
              size="sm"
              onClick={() => openNewModalForDate(selectedDate)}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              {t.planner.addActivity}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl
            size="sm"
            value={plannerViewMode}
            onChange={(mode) => void setPlannerViewMode(mode)}
            options={viewModeOptions}
            className="flex-wrap bg-zinc-900/80 p-1"
          />

          {plannerViewMode === 'day' && scheduledDates.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {scheduledDates.map((dateStr) => {
                const count = activities.filter((a) => a.date === dateStr).length;
                const isSelected = dateStr === selectedDate;
                return (
                  <button
                    key={dateStr}
                    type="button"
                    aria-pressed={isSelected}
                    title={dateStr}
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
              onSubmit={(event) => {
                event.preventDefault();
                void handleDailyQuickAdd(false);
              }}
              className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 focus-within:border-cyan-500/50 sm:p-5"
            >
              <label htmlFor="daily-idea" className="block font-semibold text-zinc-100">
                {dayActivities.length ? t.planner.ideaLabel : t.planner.emptyDayTitle}
              </label>
              {!dayActivities.length && (
                <p className="text-sm text-zinc-400">{t.planner.emptyDayDescription}</p>
              )}
              <div className="flex flex-col gap-2 lg:flex-row">
                <Input
                  ref={ideaRef}
                  id="daily-idea"
                  size="md"
                  value={quickTitle}
                  readOnly={isQuickAdding}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder={t.planner.quickAddPlaceholder}
                  className="min-w-0 text-base sm:text-sm md:flex-1"
                />
                <Button type="submit" variant="outline" size="md" disabled={!quickTitle.trim() || isQuickAdding}>
                  {t.planner.saveOnly}
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  disabled={!quickTitle.trim() || isQuickAdding}
                  onClick={() => void handleDailyQuickAdd(true)}
                >
                  {t.planner.saveOpen}
                </Button>
                {localQwen && (
                  <Button type="button" variant="accent-subtle" size="md" loading={isQuickAdding}
                    disabled={!quickTitle.trim() || isQuickAdding}
                    onClick={() => void handleDailyQuickAdd(true, true)}>
                    {t.planner.qwenScript}
                  </Button>
                )}
              </div>
              {!dayActivities.length && !quickTitle.trim() && (
                <div className="flex flex-wrap gap-2">
                  {t.planner.ideas.map((idea) => (
                    <Button key={idea} variant="outline" size="sm" onClick={() => {
                      setQuickTitle(idea);
                      ideaRef.current?.focus();
                    }}>{idea}</Button>
                  ))}
                </div>
              )}
            </form>

            <ContinuityRecallBanner activities={activities} maxItems={3} />

            {dayActivities.length > 0 && (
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
            vaultMap={vaultMap}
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
