import type {
  StoryArcStatus,
} from '../../types/models';

export interface MemoryTranslations {
  memory: {
    heading: string;
    subtitle: string;
    addArcButton: string;
    addLogButton: string;
    arcsSectionTitle: (count: number) => string;
    showAllArcs: string;
    emptyArcsTitle: string;
    emptyArcsDescription: string;
    arcStatuses: Record<StoryArcStatus, string>;
    arcEpisodeCount: (episodes: number, ready: number) => string;
    arcEpisodesHeading: (count: number) => string;
    newArcTitle: string;
    editArcTitle: string;
    arcTitleLabel: string;
    arcTitlePlaceholder: string;
    arcDescLabel: string;
    arcDescPlaceholder: string;
    arcStatusLabel: string;
    arcColorLabel: string;
    startDateLabel: string;
    endDateLabel: string;
    deleteArcTitle: string;
    deleteArcDescription: (title: string) => string;
    linkedArcLabel: string;
    noArcOption: string;
    continuityLogHeading: (count: number) => string;
    searchLogPlaceholder: string;
    emptyLogTitle: string;
    emptyLogDescription: string;
    sourceActivity: string;
    sourceMilestone: string;
    newLogTitle: string;
    editLogTitle: string;
    logTitleLabel: string;
    logTitlePlaceholder: string;
    logContentLabel: string;
    logContentPlaceholder: string;
    deleteLogTitle: string;
    deleteLogDescription: (title: string) => string;
  };
}
