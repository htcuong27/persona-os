import type {
  ApprovalGateKind,
  AutomationAutonomyMode,
  AutomationJobStatus,
  RenderProviderKind,
} from '../../types/models';

export interface AutomationTranslations {
  automation: {
    heading: string;
    subtitle: string;
    runCycleNow: string;
    runningCycle: string;
    pauseAutopilot: string;
    resumeAutopilot: string;
    pausedBadge: string;
    activeBadge: string;
    quotaLabel: (used: number, max: number) => string;
    pendingGatesBadge: (count: number) => string;
    tabs: {
      control: string;
      approvals: (count: number) => string;
      queue: (count: number) => string;
      webhooks: string;
    };
    modes: Record<AutomationAutonomyMode, { label: string; shortLabel: string; desc: string }>;
    providers: Record<RenderProviderKind, string>;
    gates: Record<ApprovalGateKind, string>;
    jobStatuses: Record<AutomationJobStatus, string>;
    control: {
      autonomyHeading: string;
      lookaheadLabel: string;
      dailyQuotaLabel: string;
      imageProviderLabel: string;
      videoProviderLabel: string;
      togglesHeading: string;
      autoApplyRoutines: string;
      autoScriptEmpty: string;
      autoRenderKeyframes: string;
      autoRenderVideos: string;
      autoMarkFirstTakeFinal: string;
      autoWatchLocalFolder: string;
      autoDistillMemory: string;
      autoAdaptChannels: string;
      autoDispatchWebhooks: string;
      usePerformanceFeedback: string;
      approvalGatesHeading: string;
      feedbackLoopHeading: string;
      feedbackNoData: string;
      publishTimesHeading: string;
    };
    approvals: {
      emptyTitle: string;
      emptyDesc: string;
      approveButton: string;
      rejectButton: string;
      approveAllButton: string;
      openStudioButton: string;
    };
    queue: {
      emptyTitle: string;
      emptyDesc: string;
      clearCompleted: string;
      confirmClearCompletedTitle: string;
      confirmClearCompletedDesc: string;
      exportManifest: string;
      retryButton: string;
      cancelButton: string;
      pollFolderNow: string;
    };
    webhooks: {
      bridgeHeading: string;
      outboundPublishLabel: string;
      outboundRenderLabel: string;
      outboundVideoRenderLabel: string;
      signingSecretLabel: string;
      inboundCallbackUrlLabel: string;
      inboundTokenLabel: string;
      copyButton: string;
      testPingButton: string;
      syncEventsButton: string;
      exportN8nButton: string;
      providerKeysHeading: string;
      falKeyLabel: string;
      replicateTokenLabel: string;
      customWebhookTokenLabel: string;
      rulesHeading: string;
      logsHeading: string;
      clearLogs: string;
      confirmClearLogsTitle: string;
      confirmClearLogsDesc: string;
      emptyLogs: string;
    };
    toasts: {
      copied: (label: string) => string;
      clipboardDenied: string;
      downloaded: (file: string) => string;
      exported: (file: string) => string;
      autopilotResumed: string;
      autopilotPaused: string;
      autopilotDone: string;
      autoPlanCreated: (count: number) => string;
      autoPlanUpToDate: string;
      autoWatcherIngested: (count: number) => string;
      syncedCallbacks: (count: number) => string;
      approvedGates: (count: number) => string;
      queuedBatchRender: (count: number, title: string) => string;
      finishedBatchRender: (count: number) => string;
      adaptedChannels: string;
      genesisCreated: (name: string) => string;
      genesisFailed: string;
    };
    inline: {
      genesisTab: string;
      manualTab: string;
      genesisTitle: string;
      genesisDesc: string;
      genesisPlaceholder: string;
      genesisButton: string;
      genesisGenerating: string;
      visionAutoDescribe: string;
      visionAnalyzing: string;
      autoFillWeekButton: string;
      autoRenderShotButton: string;
      batchRenderEpisodeButton: string;
      autoAdapt4ChannelsButton: string;
      dispatchWebhookButton: string;
    };
  };
}
