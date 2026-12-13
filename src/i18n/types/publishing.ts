import type {
  ChannelPublishStatus,
  SocialPlatform,
} from '../../types/models';

export interface PublishingTranslations {
  publishing: {
    manualSchedule: string;
    due: string;
    cancelFirst: string;
    changeFirst: string;
    removeOutput: string;
    cloud: string;
    accepted: string;
    failed: string;
    unknown: string;
    queuedLocal: string;
    retryUnknown: string;
    invalidData: string;
    heading: string;
    subtitle: string;
    tabMatrix: string;
    tabInsights: string;
    filterAll: string;
    filterPendingOnly: string;
    platforms: Record<SocialPlatform, string>;
    statuses: Record<ChannelPublishStatus, string>;
    columnActivity: string;
    columnStatus: string;
    emptyTitle: string;
    emptyDescription: string;
    drawerTitle: (platform: string) => string;
    statusLabel: string;
    hookLabel: string;
    hookPlaceholder: string;
    captionLabel: string;
    captionPlaceholder: string;
    hashtagsLabel: string;
    hashtagsPlaceholder: string;
    scheduledAtLabel: string;
    postUrlLabel: string;
    postUrlPlaceholder: string;
    copyFullPack: string;
    copiedPackToast: (platform: string) => string;
    performanceHeading: string;
    perfViews: string;
    perfLikes: string;
    perfComments: string;
    perfShares: string;
    perfSaves: string;
    perfOrders: string;
    perfRevenueLabel: string;
    perfRevenuePlaceholder: string;
    perfNotesLabel: string;
    perfNotesPlaceholder: string;
    perfTotalViews: string;
    perfTotalEngagement: string;
    perfTotalOrders: string;
    perfPublishedPosts: string;
    perfByArcHeading: string;
    perfByVaultHeading: string;
    perfNoDataHint: string;
    perfEpisodesCount: (count: number) => string;
    perfNotesFeedHeading: string;
    cycleStatusTooltip: string;
    rowAiAdaptTooltip: string;
    metricsSectionToggle: string;
  };
}
