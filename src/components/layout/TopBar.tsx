import { useMemo } from 'react';
import { Cloud, Loader2, LogOut, Pause, Play, Sparkles, Users, Zap } from 'lucide-react';
import { SOCIAL_PLATFORMS, TEAM_ROLE_STYLES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import {
  selectActiveMember,
  selectActivePersona,
  usePersonaStore,
} from '../../store/usePersonaStore';
import { MediaImage } from '../common/MediaImage';

export function TopBar() {
  const persona = usePersonaStore(selectActivePersona);
  const activeMember = usePersonaStore(selectActiveMember);
  const teamModeEnabled = usePersonaStore((s) => s.teamModeEnabled);
  const copilotDrawerOpen = usePersonaStore((s) => s.copilotDrawerOpen);
  const setCopilotDrawerOpen = usePersonaStore((s) => s.setCopilotDrawerOpen);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const activities = usePersonaStore((s) => s.activities);
  const automationConfig = usePersonaStore((s) => s.automationConfig);
  const approvalGates = usePersonaStore((s) => s.approvalGates);
  const isAutomationRunning = usePersonaStore((s) => s.isAutomationRunning);
  const toggleAutonomyPause = usePersonaStore((s) => s.toggleAutonomyPause);
  const cloudSyncConfig = usePersonaStore((s) => s.cloudSyncConfig);
  const cloudSyncStatus = usePersonaStore((s) => s.cloudSyncStatus);
  const authUser = usePersonaStore((s) => s.authUser);
  const logout = usePersonaStore((s) => s.logout);
  const setCloudSyncModalOpen = usePersonaStore((s) => s.setCloudSyncModalOpen);
  const openSettingsModal = usePersonaStore((s) => s.openSettingsModal);
  const setActiveTab = usePersonaStore((s) => s.setActiveTab);
  const { t } = useTranslation();

  const pendingChannelCount = useMemo(() => {
    let count = 0;
    for (const activity of activities) {
      for (const platform of SOCIAL_PLATFORMS) {
        if (activity.publishing[platform].status === 'pending') {
          count += 1;
        }
      }
    }
    return count;
  }, [activities]);

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-zinc-800/80 bg-zinc-900/90 px-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-cyan-500 text-xs font-bold text-zinc-950">
            P
          </span>
          <span className="text-xs font-semibold tracking-tight text-zinc-100">Persona OS</span>
        </div>

        {persona && (
          <>
            <span className="text-zinc-700">/</span>
            <div className="flex min-w-0 items-center gap-2">
              {persona.avatarMediaId && (
                <div className="h-6 w-6 shrink-0 overflow-hidden rounded-full border border-zinc-700 bg-zinc-950">
                  <MediaImage
                    mediaId={persona.avatarMediaId}
                    alt={persona.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <span className="truncate text-xs font-medium text-zinc-100">{persona.name}</span>
              {persona.niche && (
                <span className="hidden truncate rounded bg-zinc-800/80 px-1.5 py-0.5 text-[10px] text-zinc-400 md:inline">
                  {persona.niche}
                </span>
              )}
            </div>

            <div className="hidden items-center gap-2 border-l border-zinc-800 pl-3 font-mono-code text-[11px] text-zinc-500 lg:flex">
              <span>{t.topBar.vaultCount(vaultItems.length)}</span>
              <span>·</span>
              <span>{t.topBar.activityCount(activities.length)}</span>
              <span>·</span>
              <span className={pendingChannelCount > 0 ? 'text-amber-400' : 'text-emerald-400'}>
                {t.topBar.pendingChannels(pendingChannelCount)}
              </span>
            </div>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {automationConfig && (
          <div className="hidden items-center overflow-hidden rounded-md border border-zinc-800 bg-zinc-950 sm:inline-flex">
            <button
              type="button"
              onClick={() => void setActiveTab('automation')}
              className="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-zinc-900"
            >
              {isAutomationRunning ? (
                <Loader2 className="h-3 w-3 animate-spin text-cyan-400" />
              ) : (
                <Zap
                  className={`h-3 w-3 ${
                    automationConfig.enabled ? 'text-emerald-400' : 'text-zinc-500'
                  }`}
                />
              )}
              <span>{t.automation.modes[automationConfig.autonomyMode].shortLabel}</span>
              {approvalGates.filter((g) => g.status === 'pending').length > 0 && (
                <span className="rounded bg-amber-500/20 px-1 font-mono-code text-[10px] text-amber-300">
                  {approvalGates.filter((g) => g.status === 'pending').length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => void toggleAutonomyPause()}
              title={
                automationConfig.enabled
                  ? t.automation.pauseAutopilot
                  : t.automation.resumeAutopilot
              }
              className="border-l border-zinc-800 px-1.5 py-1 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
            >
              {automationConfig.enabled ? (
                <Pause className="h-3 w-3 text-amber-400" />
              ) : (
                <Play className="h-3 w-3 text-emerald-400" />
              )}
            </button>
          </div>
        )}

        {teamModeEnabled && activeMember && (
          <button
            type="button"
            onClick={() => void setActiveTab('team')}
            title={`${activeMember.name} · ${t.v3.roles[activeMember.role]}`}
            className={`hidden items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors md:inline-flex ${TEAM_ROLE_STYLES[activeMember.role]}`}
          >
            <Users className="h-3 w-3" />
            <span className="max-w-[110px] truncate">{activeMember.name}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setCopilotDrawerOpen(!copilotDrawerOpen)}
          title={t.nav.copilot.description}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
            copilotDrawerOpen
              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
              : 'border-zinc-800 bg-zinc-950/70 text-zinc-200 hover:border-cyan-500/50 hover:bg-zinc-900'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
          <span className="hidden sm:inline">{t.topBar.copilotButton}</span>
        </button>

        <button
          type="button"
          onClick={() => setCloudSyncModalOpen(true)}
          title={t.v3.sync.modalTitle}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:border-cyan-500/40 hover:text-zinc-100"
        >
          <Cloud className="h-3.5 w-3.5 text-cyan-400" />
          <span className="hidden sm:inline">
            {cloudSyncConfig.mode === 'local'
              ? t.v3.sync.topBarLocal
              : cloudSyncConfig.autoPushEnabled
                ? t.v3.sync.topBarAutoPush
                : t.v3.sync.topBarRemote}
          </span>
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              cloudSyncStatus === 'syncing'
                ? 'animate-pulse bg-amber-400'
                : cloudSyncStatus === 'error'
                  ? 'bg-red-400'
                  : cloudSyncConfig.mode === 'remote'
                    ? 'bg-emerald-400'
                    : 'bg-zinc-600'
            }`}
          />
        </button>

        {authUser && (
          <div className="flex items-center gap-1.5 border-l border-zinc-800 pl-2">
            <button
              type="button"
              onClick={() => openSettingsModal('general')}
              title={`${authUser.name} (${authUser.email})`}
              className="rounded-full transition-opacity hover:opacity-85"
            >
              {authUser.avatarUrl ? (
                <img
                  src={authUser.avatarUrl}
                  alt={authUser.name}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 rounded-full border border-zinc-700 object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 text-[10px] font-semibold text-zinc-200">
                  {authUser.name.slice(0, 1).toUpperCase()}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              title={`${authUser.email} — ${t.v3.auth.signOut}`}
              className="inline-flex items-center rounded-md border border-zinc-800 bg-zinc-950/70 p-1.5 text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
