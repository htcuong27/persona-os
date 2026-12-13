import { ThemeToggle } from './ThemeToggle';
import { useMemo } from 'react';
import { Cloud, Loader2, LogOut, Pause, Play, Sparkles, Users, Zap } from 'lucide-react';
import { TEAM_ROLE_STYLES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { RouteLink, navigateTo } from '../../router';
import {
  selectActiveMember,
  usePersonaStore,
} from '../../store/usePersonaStore';
import { PersonaSwitcher } from './PersonaSwitcher';
import { Badge, Button, IconButton } from '../ui';

export function TopBar() {
  const activeMember = usePersonaStore(selectActiveMember);
  const teamModeEnabled = usePersonaStore((s) => s.teamModeEnabled);
  const copilotDrawerOpen = usePersonaStore((s) => s.copilotDrawerOpen);
  const setCopilotDrawerOpen = usePersonaStore((s) => s.setCopilotDrawerOpen);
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
  const { t } = useTranslation();

  const pendingGateCount = useMemo(
    () => approvalGates.filter((g) => g.status === 'pending').length,
    [approvalGates],
  );

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-1 border-b border-zinc-800 bg-zinc-900 px-2 sm:px-4">
      <div className="flex min-w-0 items-center gap-4">
        <RouteLink to="/planner" className="hidden items-center gap-2 text-base font-semibold md:flex">
          <img src="/favicon.svg" alt="" className="size-8" /> Persona OS
        </RouteLink>
        <PersonaSwitcher />
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <ThemeToggle />
        {automationConfig && (
          <div className="inline-flex items-center overflow-hidden rounded-md border border-zinc-800 bg-zinc-950">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                navigateTo('/automation');
              }}
              title={t.nav.automation.label}
              aria-label={t.nav.automation.label}
              className="rounded-none text-zinc-200 hover:bg-zinc-900"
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
              <span className="hidden lg:inline">{t.automation.modes[automationConfig.autonomyMode].shortLabel}</span>
              {pendingGateCount > 0 && (
                <Badge variant="amber" mono>
                  {pendingGateCount}
                </Badge>
              )}
            </Button>
            <IconButton
              aria-label={
                automationConfig.enabled
                  ? t.automation.pauseAutopilot
                  : t.automation.resumeAutopilot
              }
              title={
                automationConfig.enabled
                  ? t.automation.pauseAutopilot
                  : t.automation.resumeAutopilot
              }
              variant="ghost"
              size="xs"
              onClick={() => void toggleAutonomyPause()}
              icon={
                automationConfig.enabled ? (
                  <Pause className="h-3 w-3 text-amber-400" />
                ) : (
                  <Play className="h-3 w-3 text-emerald-400" />
                )
              }
              className="max-sm:hidden h-7 w-7 rounded-none border-l border-zinc-800 hover:bg-zinc-900"
            />
          </div>
        )}

        {teamModeEnabled && activeMember && (
          <Button
            variant="outline"
            size="xs"
            onClick={() => {
              navigateTo('/team');
            }}
            title={`${activeMember.name} · ${t.v3.roles[activeMember.role]}`}
            leftIcon={<Users className="h-3 w-3" />}
            className={`max-md:hidden ${TEAM_ROLE_STYLES[activeMember.role]}`}
          >
            <span className="max-w-[110px] truncate">{activeMember.name}</span>
          </Button>
        )}

        <Button
          variant={copilotDrawerOpen ? 'accent-subtle' : 'outline'}
          size="xs"
          onClick={() => setCopilotDrawerOpen(!copilotDrawerOpen)}
          aria-label={t.topBar.copilotButton}
          title={t.nav.copilot.description}
          leftIcon={<Sparkles className="h-3.5 w-3.5 text-cyan-400" />}
        >
          <span className="hidden sm:inline">{t.topBar.copilotButton}</span>
        </Button>

        <Button
          variant="outline"
          size="xs"
          onClick={() => setCloudSyncModalOpen(true)}
          aria-label={t.v3.sync.modalTitle}
          title={t.v3.sync.modalTitle}
          leftIcon={<Cloud className="h-3.5 w-3.5 text-cyan-400" />}
          rightIcon={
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
          }
          className="bg-zinc-950/70 hover:border-cyan-500/40"
        >
          <span className="hidden sm:inline">
            {cloudSyncConfig.mode === 'local'
              ? t.v3.sync.topBarLocal
              : cloudSyncConfig.autoPushEnabled
                ? t.v3.sync.topBarAutoPush
                : t.v3.sync.topBarRemote}
          </span>
        </Button>

        {authUser && (
          <div className="flex items-center gap-1.5 border-l border-zinc-800 pl-2">
            <button
              type="button"
              aria-label={t.settings.navButtonLabel}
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
            <IconButton
              aria-label={t.v3.auth.signOut}
              title={`${authUser.email} — ${t.v3.auth.signOut}`}
              variant="outline"
              size="sm"
              onClick={() => void logout()}
              icon={<LogOut className="h-3.5 w-3.5" />}
              className="bg-zinc-950/70 text-zinc-400"
            />
          </div>
        )}
      </div>
    </header>
  );
}
