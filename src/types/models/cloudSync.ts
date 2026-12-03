export type CloudSyncMode = 'local' | 'remote';

export type PushScheduleIntervalMinutes = 0 | 5 | 15 | 30 | 60;

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface CloudSyncConfig {
  mode: CloudSyncMode;
  autoPushEnabled: boolean;
  pushIntervalMinutes: PushScheduleIntervalMinutes;
  includeMedia: boolean;
}

export interface CloudSyncLog {
  id: string;
  action: 'push' | 'pull' | 'test';
  status: 'success' | 'error';
  message: string;
  timestamp: number;
}
