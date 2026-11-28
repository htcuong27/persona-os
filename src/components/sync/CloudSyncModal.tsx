import { useState } from 'react';
import {
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { CLOUD_SYNC_PROVIDERS } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActiveMember, usePersonaStore } from '../../store/usePersonaStore';
import { SUPABASE_SYNC_SQL } from '../../utils/cloudSyncService';
import { getRolePermissions } from '../../utils/permissions';

export function CloudSyncModal() {
  const open = usePersonaStore((s) => s.cloudSyncModalOpen);
  const setOpen = usePersonaStore((s) => s.setCloudSyncModalOpen);
  const config = usePersonaStore((s) => s.cloudSyncConfig);
  const status = usePersonaStore((s) => s.cloudSyncStatus);
  const lastSyncedAt = usePersonaStore((s) => s.lastSyncedAt);
  const logs = usePersonaStore((s) => s.cloudSyncLogs);
  const activeMember = usePersonaStore(selectActiveMember);
  const updateConfig = usePersonaStore((s) => s.updateCloudSyncConfig);
  const testConnection = usePersonaStore((s) => s.testCloudSyncConnection);
  const pushToCloud = usePersonaStore((s) => s.pushPersonaToCloud);
  const pullFromCloud = usePersonaStore((s) => s.pullPersonaFromCloud);
  const { t } = useTranslation();

  const [copiedSql, setCopiedSql] = useState(false);

  if (!open) return null;

  const isSyncing = status === 'syncing';
  const canManageSync = getRolePermissions(activeMember?.role ?? 'admin').canManageSync;

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SYNC_SQL);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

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
          <p className="text-xs text-zinc-400">{t.v3.sync.subtitle}</p>

          {!canManageSync && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              {t.v3.team.adminOnlyHint}
            </div>
          )}

          {/* Provider selector */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {CLOUD_SYNC_PROVIDERS.map((prov) => (
              <button
                key={prov}
                type="button"
                disabled={!canManageSync}
                onClick={() => void updateConfig({ provider: prov })}
                className={`rounded-lg border p-3 text-left transition-colors disabled:opacity-50 ${
                  config.provider === prov
                    ? 'border-indigo-500 bg-indigo-500/12 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <p className="text-xs font-semibold">{t.v3.sync.providers[prov]}</p>
                <p className="mt-0.5 text-[10px] text-zinc-500">{t.v3.sync.providerDescs[prov]}</p>
              </button>
            ))}
          </div>

          {config.provider !== 'none' && (
            <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-950/70 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    {config.provider === 'supabase-rest'
                      ? t.v3.sync.supabaseUrlLabel
                      : t.v3.sync.endpointUrlLabel}
                  </label>
                  <input
                    type="url"
                    disabled={!canManageSync}
                    value={config.endpointUrl}
                    onChange={(e) => void updateConfig({ endpointUrl: e.target.value })}
                    placeholder={
                      config.provider === 'supabase-rest'
                        ? 'https://your-project.supabase.co'
                        : 'https://api.example.com/persona-sync'
                    }
                    className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    {t.v3.sync.apiKeyLabel}
                  </label>
                  <input
                    type="password"
                    disabled={!canManageSync}
                    value={config.apiKey}
                    onChange={(e) => void updateConfig({ apiKey: e.target.value })}
                    placeholder="eyJ... / Bearer token"
                    className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    {t.v3.sync.workspaceKeyLabel}
                  </label>
                  <input
                    type="text"
                    disabled={!canManageSync}
                    value={config.workspaceKey}
                    onChange={(e) => void updateConfig({ workspaceKey: e.target.value })}
                    placeholder="studio-team-alpha"
                    className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {config.provider === 'supabase-rest' && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                      {t.v3.sync.tableNameLabel}
                    </label>
                    <input
                      type="text"
                      disabled={!canManageSync}
                      value={config.tableName}
                      onChange={(e) => void updateConfig({ tableName: e.target.value })}
                      placeholder="persona_os_snapshots"
                      className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  disabled={!canManageSync}
                  checked={config.includeMedia}
                  onChange={(e) => void updateConfig({ includeMedia: e.target.checked })}
                  className="rounded border-zinc-700 bg-zinc-900 text-indigo-500"
                />
                <span>{t.v3.sync.includeMediaLabel}</span>
              </label>

              {config.provider === 'supabase-rest' && (
                <div className="space-y-1.5 rounded-md border border-zinc-800 bg-zinc-900/80 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-zinc-300">
                      {t.v3.sync.sqlSetupTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopySql()}
                      className="inline-flex items-center gap-1 rounded border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-300 hover:border-indigo-500 hover:text-indigo-300"
                    >
                      {copiedSql ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedSql ? t.common.copied : t.common.copy}
                    </button>
                  </div>
                  <pre className="overflow-x-auto font-mono-code text-[10px] leading-relaxed text-zinc-400">
                    {SUPABASE_SYNC_SQL}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
            <div className="text-[11px] text-zinc-500">
              {lastSyncedAt
                ? t.v3.sync.lastSynced(new Date(lastSyncedAt).toLocaleString())
                : t.v3.sync.neverSynced}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isSyncing || !canManageSync}
                onClick={() => void testConnection()}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 disabled:opacity-40"
              >
                {isSyncing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {t.v3.sync.testButton}
              </button>

              <button
                type="button"
                disabled={isSyncing || config.provider === 'none' || !canManageSync}
                onClick={() => void pullFromCloud()}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-indigo-500/50 hover:text-indigo-200 disabled:opacity-40"
              >
                <CloudDownload className="h-3.5 w-3.5" />
                {t.v3.sync.pullButton}
              </button>

              <button
                type="button"
                disabled={isSyncing || config.provider === 'none' || !canManageSync}
                onClick={() => void pushToCloud()}
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                {t.v3.sync.pushButton}
              </button>
            </div>
          </div>

          {/* Sync Logs */}
          {logs.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-[11px] font-semibold text-zinc-400">{t.v3.sync.logsTitle}</h3>
              <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 font-mono-code text-[10px]">
                {logs.map((log) => (
                  <div key={log.id} className="flex items-start justify-between gap-2">
                    <span
                      className={
                        log.status === 'success' ? 'text-emerald-400' : 'text-red-400'
                      }
                    >
                      [{log.action.toUpperCase()}] {log.message}
                    </span>
                    <span className="shrink-0 text-zinc-600">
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
