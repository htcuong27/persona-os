import {
  Clock,
  Cloud,
  CloudDownload,
  CloudUpload,
  HardDrive,
  Lock,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { PUSH_SCHEDULE_INTERVALS } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActiveMember, usePersonaStore } from '../../store/usePersonaStore';
import type { CloudSyncMode } from '../../types/models';
import { getRolePermissions } from '../../utils/permissions';
import { Badge, Button, Modal, Switch } from '../ui';

const SYNC_MODES: readonly CloudSyncMode[] = ['local', 'remote'];

export function CloudSyncModal() {
  const open = usePersonaStore((s) => s.cloudSyncModalOpen);
  const setOpen = usePersonaStore((s) => s.setCloudSyncModalOpen);
  const config = usePersonaStore((s) => s.cloudSyncConfig);
  const status = usePersonaStore((s) => s.cloudSyncStatus);
  const lastSyncedAt = usePersonaStore((s) => s.lastSyncedAt);
  const logs = usePersonaStore((s) => s.cloudSyncLogs);
  const authUser = usePersonaStore((s) => s.authUser);
  const activeMember = usePersonaStore(selectActiveMember);
  const updateConfig = usePersonaStore((s) => s.updateCloudSyncConfig);
  const testConnection = usePersonaStore((s) => s.testCloudSyncConnection);
  const pushToCloud = usePersonaStore((s) => s.pushPersonaToCloud);
  const pullFromCloud = usePersonaStore((s) => s.pullPersonaFromCloud);
  const { t } = useTranslation();

  const isSyncing = status === 'syncing';
  const isRemote = config.mode === 'remote';
  const canManageSync = getRolePermissions(activeMember?.role ?? 'admin').canManageSync;
  const pullDisabled = !isRemote || config.autoPushEnabled || isSyncing || !canManageSync;
  const pushDisabled = !isRemote || isSyncing || !canManageSync;

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      size="lg"
      className="overflow-hidden rounded-xl"
      icon={<Cloud className="h-4 w-4 text-cyan-400" />}
      title={t.v3.sync.modalTitle}
      bodyClassName="space-y-5"
    >
      <div className="space-y-2">
        <p className="text-xs text-zinc-400">{t.v3.sync.subtitle}</p>
        {authUser && (
          <div className="inline-flex items-center gap-2 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-[11px] text-cyan-200">
            <Cloud className="h-3.5 w-3.5 text-cyan-400" />
            <span>{t.v3.sync.accountScopedHint(authUser.email)}</span>
          </div>
        )}
      </div>

      {!canManageSync && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
          {t.v3.team.adminOnlyHint}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SYNC_MODES.map((mode) => {
          const selected = config.mode === mode;
          const Icon = mode === 'local' ? HardDrive : Cloud;
          return (
            <button
              key={mode}
              type="button"
              disabled={!canManageSync}
              onClick={() => void updateConfig({ mode })}
              className={`rounded-lg border p-3.5 text-left transition-colors disabled:opacity-50 ${
                selected
                  ? 'border-cyan-500 bg-cyan-500/12 text-zinc-100'
                  : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${selected ? 'text-cyan-400' : 'text-zinc-500'}`} />
                <p className="text-xs font-semibold">{t.v3.sync.modes[mode]}</p>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                {t.v3.sync.modeDescs[mode]}
              </p>
            </button>
          );
        })}
      </div>

      {!isRemote && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-4 text-xs leading-relaxed text-zinc-400">
          {t.v3.sync.localRestoreHint}
        </div>
      )}

      {isRemote && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-zinc-100">{t.v3.sync.autoPushTitle}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                  {t.v3.sync.autoPushDesc}
                </p>
              </div>
              <Switch
                checked={config.autoPushEnabled}
                disabled={!canManageSync}
                onChange={(next) => void updateConfig({ autoPushEnabled: next })}
                ariaLabel={t.v3.sync.autoPushTitle}
                className="mt-0.5"
              />
            </div>

            {config.autoPushEnabled && (
              <div className="space-y-2 border-t border-zinc-800/80 pt-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
                  <Clock className="h-3.5 w-3.5 text-cyan-400" />
                  <span>{t.v3.sync.scheduleLabel}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PUSH_SCHEDULE_INTERVALS.map((interval) => (
                    <button
                      key={interval}
                      type="button"
                      disabled={!canManageSync}
                      onClick={() => void updateConfig({ pushIntervalMinutes: interval })}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        config.pushIntervalMinutes === interval
                          ? 'border-cyan-500 bg-cyan-500/20 text-cyan-200'
                          : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                      }`}
                    >
                      {t.v3.sync.intervals[interval]}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-amber-300/90">
                  {t.v3.sync.autoPushDisablesPullHint}
                </p>
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 border-t border-zinc-800/80 pt-3 text-xs text-zinc-300">
              <input
                type="checkbox"
                disabled={!canManageSync}
                checked={config.includeMedia}
                onChange={(e) => void updateConfig({ includeMedia: e.target.checked })}
                className="h-3.5 w-3.5 rounded border-zinc-700 bg-zinc-900 text-cyan-500 focus:ring-cyan-500"
              />
              <span>{t.v3.sync.includeMediaLabel}</span>
            </label>
          </div>

          <div className="flex items-start justify-between gap-4 rounded-lg border border-zinc-800/80 bg-zinc-950/40 p-4 opacity-80">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                <p className="text-xs font-semibold text-zinc-200">{t.v3.sync.realtimeTitle}</p>
                <Badge variant="violet" pill icon={<Lock className="h-2.5 w-2.5" />}>
                  {t.v3.sync.realtimeBadge}
                </Badge>
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-500">
                {t.v3.sync.realtimeDesc}
              </p>
            </div>
            <Switch
              checked={false}
              disabled
              onChange={() => {}}
              ariaLabel={t.v3.sync.realtimeTitle}
              className="mt-0.5"
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-950/60 px-4 py-3">
        <div className="text-[11px] text-zinc-400">
          {lastSyncedAt
            ? t.v3.sync.lastSynced(new Date(lastSyncedAt).toLocaleString())
            : t.v3.sync.neverSynced}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            loading={isSyncing}
            disabled={!isRemote || !canManageSync}
            onClick={() => void testConnection()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            className="border-zinc-700 bg-zinc-900 text-zinc-200"
          >
            {t.v3.sync.testButton}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            disabled={pullDisabled}
            title={config.autoPushEnabled ? t.v3.sync.autoPushDisablesPullHint : undefined}
            onClick={() => void pullFromCloud()}
            leftIcon={<CloudDownload className="h-3.5 w-3.5" />}
            className="border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
          >
            {t.v3.sync.pullButton}
          </Button>

          <Button
            variant="primary"
            size="sm"
            disabled={pushDisabled}
            onClick={() => void pushToCloud()}
            leftIcon={<CloudUpload className="h-3.5 w-3.5" />}
          >
            {t.v3.sync.pushButton}
          </Button>
        </div>
      </div>

      {logs.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium text-zinc-400">{t.v3.sync.logsTitle}</p>
          <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-3 text-[11px]">
                <span className={log.status === 'success' ? 'text-emerald-300' : 'text-rose-300'}>
                  [{log.action.toUpperCase()}] {log.message}
                </span>
                <span className="shrink-0 font-mono-code text-[10px] text-zinc-500">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
