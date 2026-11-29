import {
  Clock,
  Cloud,
  CloudDownload,
  CloudUpload,
  HardDrive,
  Loader2,
  Lock,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { PUSH_SCHEDULE_INTERVALS } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActiveMember, usePersonaStore } from '../../store/usePersonaStore';
import type { CloudSyncMode } from '../../types/models';
import { getRolePermissions } from '../../utils/permissions';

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

  if (!open) return null;

  const isSyncing = status === 'syncing';
  const isRemote = config.mode === 'remote';
  const canManageSync = getRolePermissions(activeMember?.role ?? 'admin').canManageSync;
  const pullDisabled = !isRemote || config.autoPushEnabled || isSyncing || !canManageSync;
  const pushDisabled = !isRemote || isSyncing || !canManageSync;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-indigo-400" />
            <h2 className="text-sm font-semibold text-zinc-100">{t.v3.sync.modalTitle}</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <div className="space-y-2">
            <p className="text-xs text-zinc-400">{t.v3.sync.subtitle}</p>
            {authUser && (
              <div className="inline-flex items-center gap-2 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-[11px] text-indigo-200">
                <Cloud className="h-3.5 w-3.5 text-indigo-400" />
                <span>{t.v3.sync.accountScopedHint(authUser.email)}</span>
              </div>
            )}
          </div>

          {!canManageSync && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              {t.v3.team.adminOnlyHint}
            </div>
          )}

          {/* 2-Mode Switcher: Local vs Remote */}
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
                      ? 'border-indigo-500 bg-indigo-500/12 text-zinc-100'
                      : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className={`h-4 w-4 ${selected ? 'text-indigo-400' : 'text-zinc-500'}`} />
                    <p className="text-xs font-semibold">{t.v3.sync.modes[mode]}</p>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {t.v3.sync.modeDescs[mode]}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Local Mode Info */}
          {!isRemote && (
            <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-4 text-xs leading-relaxed text-zinc-400">
              {t.v3.sync.localRestoreHint}
            </div>
          )}

          {/* Remote Mode Controls */}
          {isRemote && (
            <div className="space-y-4">
              {/* Auto-Push toggle & schedule */}
              <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-950/70 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-zinc-100">{t.v3.sync.autoPushTitle}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                      {t.v3.sync.autoPushDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={config.autoPushEnabled}
                    disabled={!canManageSync}
                    onClick={() =>
                      void updateConfig({ autoPushEnabled: !config.autoPushEnabled })
                    }
                    className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors disabled:opacity-50 ${
                      config.autoPushEnabled
                        ? 'border-indigo-400 bg-indigo-600'
                        : 'border-zinc-700 bg-zinc-800'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        config.autoPushEnabled ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {config.autoPushEnabled && (
                  <div className="space-y-2 border-t border-zinc-800/80 pt-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
                      <Clock className="h-3.5 w-3.5 text-indigo-400" />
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
                              ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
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
                    className="h-3.5 w-3.5 rounded border-zinc-700 bg-zinc-900 text-indigo-500 focus:ring-indigo-500"
                  />
                  <span>{t.v3.sync.includeMediaLabel}</span>
                </label>
              </div>

              {/* Realtime Sync — Locked Pro Tier */}
              <div className="flex items-start justify-between gap-4 rounded-lg border border-zinc-800/80 bg-zinc-950/40 p-4 opacity-80">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                    <p className="text-xs font-semibold text-zinc-200">
                      {t.v3.sync.realtimeTitle}
                    </p>
                    <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/40 bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-300">
                      <Lock className="h-2.5 w-2.5" />
                      {t.v3.sync.realtimeBadge}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-zinc-500">
                    {t.v3.sync.realtimeDesc}
                  </p>
                </div>
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-not-allowed items-center rounded-full border border-zinc-800 bg-zinc-900"
                >
                  <span className="inline-block h-3.5 w-3.5 translate-x-0.5 rounded-full bg-zinc-600" />
                </button>
              </div>
            </div>
          )}

          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-950/60 px-4 py-3">
            <div className="text-[11px] text-zinc-400">
              {lastSyncedAt
                ? t.v3.sync.lastSynced(new Date(lastSyncedAt).toLocaleString())
                : t.v3.sync.neverSynced}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!isRemote || isSyncing || !canManageSync}
                onClick={() => void testConnection()}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-600 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isSyncing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>{t.v3.sync.testButton}</span>
              </button>

              <button
                type="button"
                disabled={pullDisabled}
                title={config.autoPushEnabled ? t.v3.sync.autoPushDisablesPullHint : undefined}
                onClick={() => void pullFromCloud()}
                className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CloudDownload className="h-3.5 w-3.5" />
                <span>{t.v3.sync.pullButton}</span>
              </button>

              <button
                type="button"
                disabled={pushDisabled}
                onClick={() => void pushToCloud()}
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                <span>{t.v3.sync.pushButton}</span>
              </button>
            </div>
          </div>

          {/* Sync logs */}
          {logs.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-zinc-400">{t.v3.sync.logsTitle}</p>
              <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-3 text-[11px]"
                  >
                    <span
                      className={
                        log.status === 'success' ? 'text-emerald-300' : 'text-rose-300'
                      }
                    >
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
        </div>
      </div>
    </div>
  );
}
