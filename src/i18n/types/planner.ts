import type {
  PlannerViewMode,
  ProductionStatus,
  Weekday,
} from '../../types/models';

export interface PlannerTranslations {
  planner: {
    heading: string;
    subtitle: string;
    viewModes: Record<PlannerViewMode, string>;
    weekdaysShort: Record<Weekday, string>;
    prevDay: string;
    nextDay: string;
    addActivity: string;
    emptyDayTitle: string;
    emptyDayDescription: string;
    continuityRecallHeading: string;
    continuityRecallEmpty: string;
    fromDateLabel: (date: string, title: string) => string;
    productionStatusLabel: string;
    productionStatuses: Record<ProductionStatus, string>;
    attachedVaultLabel: string;
    noAttachedVault: string;
    continuityNoteLabel: string;
    continuityNotePlaceholder: string;
    openStudio: string;
    editActivity: string;
    deleteActivity: string;
    deleteTitle: string;
    deleteDescription: (title: string) => string;
    modalNewTitle: string;
    modalEditTitle: string;
    dateLabel: string;
    timeSlotLabel: string;
    titleLabel: string;
    titlePlaceholder: string;
    summaryLabel: string;
    summaryPlaceholder: string;
    aspectRatioLabel: string;
    attachVaultHeading: string;
    noVaultItemsHint: string;
    shotSummary: (count: number, duration: string) => string;
    channelSummary: (published: number, total: number) => string;
    kanbanDragHint: string;
    routinesHeading: string;
    routinesSubtitle: string;
    addRoutineButton: string;
    applyRoutinesWeek: string;
    applyRoutineToSelectedDate: (date: string) => string;
    emptyRoutinesTitle: string;
    emptyRoutinesDescription: string;
    newRoutineTitle: string;
    editRoutineTitle: string;
    routineTitlePlaceholder: string;
    repeatWeekdaysLabel: string;
    routineActive: string;
    routinePaused: string;
    deleteRoutineTitle: string;
    deleteRoutineDescription: (title: string) => string;
    qwenScript: string;
    qwenFailed: string;
    quickAddPlaceholder: string;
    saveOpen: string;
    saveOnly: string;
    ideaLabel: string;
    ideas: string[];
    quickAddButton: string;
    kanbanQuickAddPlaceholder: string;
  };
}
