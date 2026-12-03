import type { CloudSyncMode, PushScheduleIntervalMinutes } from '../../types/models';

export interface CloudSyncTranslations {
  toastSyncTestSuccess: string;
  toastSyncPushSuccess: string;
  toastSyncPullSuccess: string;
  sync: {
    topBarLabel: string;
    topBarLocal: string;
    topBarRemote: string;
    topBarAutoPush: string;
    modalTitle: string;
    subtitle: string;
    accountScopedHint: (email: string) => string;
    modes: Record<CloudSyncMode, string>;
    modeDescs: Record<CloudSyncMode, string>;
    localRestoreHint: string;
    autoPushTitle: string;
    autoPushDesc: string;
    autoPushDisablesPullHint: string;
    scheduleLabel: string;
    intervals: Record<PushScheduleIntervalMinutes, string>;
    realtimeTitle: string;
    realtimeBadge: string;
    realtimeDesc: string;
    includeMediaLabel: string;
    lastSynced: (time: string) => string;
    neverSynced: string;
    testButton: string;
    pullButton: string;
    pushButton: string;
    logsTitle: string;
  };
}
