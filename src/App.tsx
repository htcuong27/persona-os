import { Suspense, lazy, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { ToastContainer } from './components/common/ToastContainer';
import { WorkspaceErrorBoundary } from './components/common/WorkspaceErrorBoundary';
import { NavRail } from './components/layout/NavRail';
import { NotFoundView } from './components/layout/NotFoundView';
import { TopBar } from './components/layout/TopBar';
import { useAutopilotTimer } from './hooks/useAutopilotSchedule';
import { usePublishReminders } from './hooks/usePublishReminders';
import { useTranslation } from './hooks/useTranslation';
import { useAppRouterSync } from './router';
import { selectActivePersona, usePersonaStore } from './store/usePersonaStore';

const LandingPage = lazy(() =>
  import('./components/landing/LandingPage').then((m) => ({
    default: m.LandingPage,
  })),
);
const CreatePersonaScreen = lazy(() =>
  import('./components/onboarding/CreatePersonaScreen').then((m) => ({
    default: m.CreatePersonaScreen,
  })),
);
const MediaVaultView = lazy(() =>
  import('./components/vault/MediaVaultView').then((m) => ({ default: m.MediaVaultView })),
);
const DailyPlannerView = lazy(() =>
  import('./components/planner/DailyPlannerView').then((m) => ({
    default: m.DailyPlannerView,
  })),
);
const StudioView = lazy(() =>
  import('./components/studio/StudioView').then((m) => ({ default: m.StudioView })),
);
const PublishingMatrixView = lazy(() =>
  import('./components/publishing/PublishingMatrixView').then((m) => ({
    default: m.PublishingMatrixView,
  })),
);
const CopilotView = lazy(() =>
  import('./components/copilot/CopilotView').then((m) => ({ default: m.CopilotView })),
);
const TeamWorkflowView = lazy(() =>
  import('./components/team/TeamWorkflowView').then((m) => ({
    default: m.TeamWorkflowView,
  })),
);
const AutomationHubView = lazy(() =>
  import('./components/automation/AutomationHubView').then((m) => ({
    default: m.AutomationHubView,
  })),
);
const CloudSyncModal = lazy(() =>
  import('./components/sync/CloudSyncModal').then((m) => ({ default: m.CloudSyncModal })),
);
const CopilotDrawer = lazy(() =>
  import('./components/copilot/CopilotDrawer').then((m) => ({ default: m.CopilotDrawer })),
);
const SettingsModal = lazy(() =>
  import('./components/settings/SettingsModal').then((m) => ({ default: m.SettingsModal })),
);

function WorkspaceFallback() {
  return (
    <div className="flex min-w-0 flex-1 items-center justify-center bg-zinc-950 text-zinc-500">
      <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
    </div>
  );
}

export default function App() {
  const checkAuthSession = usePersonaStore((s) => s.checkAuthSession);
  const authChecked = usePersonaStore((s) => s.authChecked);
  const authUser = usePersonaStore((s) => s.authUser);
  const isHydrated = usePersonaStore((s) => s.isHydrated);
  const activePersona = usePersonaStore(selectActivePersona);
  const activeTab = usePersonaStore((s) => s.activeTab);
  const cloudSyncConfig = usePersonaStore((s) => s.cloudSyncConfig);
  const cloudSyncModalOpen = usePersonaStore((s) => s.cloudSyncModalOpen);
  const copilotDrawerOpen = usePersonaStore((s) => s.copilotDrawerOpen);
  const settingsModalOpen = usePersonaStore((s) => s.settingsModalOpen);
  const pushPersonaToCloud = usePersonaStore((s) => s.pushPersonaToCloud);
  const automationConfig = usePersonaStore((s) => s.automationConfig);
  const pollLocalFolderWatcherNow = usePersonaStore((s) => s.pollLocalFolderWatcherNow);
  const syncInboundWebhookEventsNow = usePersonaStore((s) => s.syncInboundWebhookEventsNow);
  const { t } = useTranslation();
  const router = useAppRouterSync();
  usePublishReminders();
  useAutopilotTimer(isHydrated && !!activePersona && !!automationConfig?.enabled);

  useEffect(() => {
    void checkAuthSession();
  }, [checkAuthSession]);

  // Scheduled Auto-Push when in Remote mode with Auto-Push enabled
  useEffect(() => {
    if (
      !authUser ||
      !isHydrated ||
      !activePersona ||
      cloudSyncConfig.mode !== 'remote' ||
      !cloudSyncConfig.autoPushEnabled ||
      cloudSyncConfig.pushIntervalMinutes <= 0
    ) {
      return;
    }

    const intervalMs = cloudSyncConfig.pushIntervalMinutes * 60 * 1000;
    const timer = window.setInterval(() => {
      void pushPersonaToCloud({ silent: true });
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [
    authUser,
    isHydrated,
    activePersona,
    cloudSyncConfig.mode,
    cloudSyncConfig.autoPushEnabled,
    cloudSyncConfig.pushIntervalMinutes,
    pushPersonaToCloud,
  ]);

  // Background Local Folder Auto-Watcher & Inbound Webhook Event Sync (V4 Autonomous Engine)
  useEffect(() => {
    if (!authUser || !isHydrated || !activePersona || !automationConfig?.enabled) {
      return;
    }

    const folderTimer = automationConfig.autoWatchLocalFolder
      ? window.setInterval(() => {
          void pollLocalFolderWatcherNow({ interactive: false });
        }, 8_000)
      : null;

    const webhookTimer = window.setInterval(() => {
      void syncInboundWebhookEventsNow({ silent: true });
    }, 60_000);

    return () => {
      if (folderTimer !== null) window.clearInterval(folderTimer);
      window.clearInterval(webhookTimer);
    };
  }, [
    authUser,
    isHydrated,
    activePersona,
    automationConfig?.enabled,
    automationConfig?.autoWatchLocalFolder,
    pollLocalFolderWatcherNow,
    syncInboundWebhookEventsNow,
  ]);

  if (!authChecked || (authUser && !isHydrated)) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-zinc-950 text-zinc-400">
        <div className="flex items-center gap-2.5 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
          <span>{t.common.loadingWorkspace}</span>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return (
      <>
        <Suspense
          fallback={
            <div className="flex h-dvh w-full items-center justify-center bg-zinc-950">
              <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
            </div>
          }
        >
          <LandingPage />
        </Suspense>
        <ToastContainer />
      </>
    );
  }

  if (!activePersona) {
    return (
      <>
        <Suspense
          fallback={
            <div className="flex h-dvh w-full items-center justify-center bg-zinc-950">
              <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
            </div>
          }
        >
          <CreatePersonaScreen />
        </Suspense>
        {settingsModalOpen && (
          <Suspense fallback={null}>
            <SettingsModal />
          </Suspense>
        )}
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="workspace-shell fixed inset-0 flex h-dvh w-full flex-col overflow-clip bg-zinc-950 text-zinc-100 print:static">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-cyan-500 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-zinc-950 focus:shadow-lg"
      >
        Skip to content
      </a>
      <TopBar />
      <NavRail />

      <div id="main-content" className="flex min-h-0 flex-1 overflow-hidden xl:col-span-full">
        <WorkspaceErrorBoundary resetKey={`${activeTab}:${router.pathname}`}>
          <Suspense fallback={<WorkspaceFallback />}>
            {router.isNotFound ? (
              <NotFoundView pathname={router.pathname} />
            ) : (
              <>
                {(activeTab === 'vault' || activeTab === 'memory') && <MediaVaultView />}
                {activeTab === 'planner' && <DailyPlannerView />}
                {activeTab === 'studio' && <StudioView />}
                {activeTab === 'publishing' && <PublishingMatrixView />}
                {activeTab === 'copilot' && <CopilotView />}
                {activeTab === 'team' && <TeamWorkflowView />}
                {activeTab === 'automation' && <AutomationHubView />}
              </>
            )}
          </Suspense>
        </WorkspaceErrorBoundary>
      </div>

      {copilotDrawerOpen && (
        <Suspense fallback={null}>
          <CopilotDrawer />
        </Suspense>
      )}
      {cloudSyncModalOpen && (
        <Suspense fallback={null}>
          <CloudSyncModal />
        </Suspense>
      )}
      {settingsModalOpen && (
        <Suspense fallback={null}>
          <SettingsModal />
        </Suspense>
      )}
      <ToastContainer />
    </div>
  );
}
