import type { CloudSyncTranslations } from '../types/cloudSync';

export const EN_CLOUD_SYNC: CloudSyncTranslations = {
  toastSyncTestSuccess: 'Cloud Sync connection verified!',
  toastSyncPushSuccess: 'Pushed Persona snapshot to Cloud!',
  toastSyncPullSuccess: 'Pulled and restored Persona from Cloud!',
  sync: {
    topBarLabel: 'Cloud Sync',
    topBarLocal: 'Local',
    topBarRemote: 'Remote',
    topBarAutoPush: 'Auto-Push',
    modalTitle: 'Cloud Sync — Account-Scoped Studio Sync',
    subtitle:
      'Choose Local mode (browser-only) or Remote mode to sync Gzip-compressed per-Persona snapshots to your Google account.',
    accountScopedHint: (email) => `Connected to private Studio for ${email} (max 1 active device at a time).`,
    modes: {
      local: 'Local (Browser Only)',
      remote: 'Remote (Cloud Sync)',
    },
    modeDescs: {
      local: 'Zero network sync. All edits stay in this browser’s IndexedDB.',
      remote: 'Pull previous cloud backups or enable scheduled Auto-Push.',
    },
    localRestoreHint:
      'You are currently in Local mode. To restore an older snapshot from the cloud, switch to Remote and click Pull.',
    autoPushTitle: 'Scheduled Cloud Push (Auto-Push)',
    autoPushDesc:
      'Only uploads Personas that changed (hash diff + Gzip). While Auto-Push is enabled, Pull is disabled to prevent accidental overwrites.',
    autoPushDisablesPullHint: 'Turn off Auto-Push if you want to Pull an older cloud snapshot.',
    scheduleLabel: 'Auto-Push interval',
    intervals: {
      0: 'Manual Push only',
      5: 'Every 5 minutes',
      15: 'Every 15 minutes',
      30: 'Every 30 minutes',
      60: 'Every 1 hour',
    },
    realtimeTitle: 'Realtime Sync',
    realtimeBadge: 'PRO · Coming Soon',
    realtimeDesc:
      'Instant patch-level sync over WebSockets. Available in the upcoming paid Pro tier.',
    includeMediaLabel:
      'Include reference images in cloud snapshots (keep off for ultra-fast lightweight sync)',
    lastSynced: (time) => `Last synced: ${time}`,
    neverSynced: 'Not synced yet',
    testButton: 'Check Connection',
    pullButton: 'Pull Backup',
    pushButton: 'Push Now',
    logsTitle: 'Recent Sync Activity',
  },
};
