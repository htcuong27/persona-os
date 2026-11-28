import { Suspense, lazy, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { ToastContainer } from './components/common/ToastContainer';
import { NavRail } from './components/layout/NavRail';
import { TopBar } from './components/layout/TopBar';
import { useTranslation } from './hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from './store/usePersonaStore';

const CreatePersonaScreen = lazy(() =>
  import('./components/onboarding/CreatePersonaScreen').then((m) => ({
    default: m.CreatePersonaScreen,
  })),
);
const MediaVaultView = lazy(() =>
  import('./components/vault/MediaVaultView').then((m) => ({ default: m.MediaVaultView })),
);
const MemoryAndArcsView = lazy(() =>
  import('./components/memory/MemoryAndArcsView').then((m) => ({
    default: m.MemoryAndArcsView,
  })),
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
const CloudSyncModal = lazy(() =>
  import('./components/sync/CloudSyncModal').then((m) => ({ default: m.CloudSyncModal })),
);

function WorkspaceFallback() {
  return (
    <div className="flex min-w-0 flex-1 items-center justify-center bg-zinc-950 text-zinc-500">
      <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
    </div>
  );
}

export default function App() {
  const hydrate = usePersonaStore((s) => s.hydrate);
  const isHydrated = usePersonaStore((s) => s.isHydrated);
  const activePersona = usePersonaStore(selectActivePersona);
  const activeTab = usePersonaStore((s) => s.activeTab);
  const cloudSyncModalOpen = usePersonaStore((s) => s.cloudSyncModalOpen);
  const { t } = useTranslation();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  if (!isHydrated) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-950 text-zinc-400">
        <div className="flex items-center gap-2.5 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
          <span>{t.common.loadingWorkspace}</span>
        </div>
      </div>
    );
  }

  if (!activePersona) {
    return (
      <>
        <Suspense
          fallback={
            <div className="flex h-screen w-screen items-center justify-center bg-zinc-950">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
            </div>
          }
        >
          <CreatePersonaScreen />
        </Suspense>
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <TopBar />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <NavRail />

        <Suspense fallback={<WorkspaceFallback />}>
          {activeTab === 'vault' && <MediaVaultView />}
          {activeTab === 'memory' && <MemoryAndArcsView />}
          {activeTab === 'planner' && <DailyPlannerView />}
          {activeTab === 'studio' && <StudioView />}
          {activeTab === 'publishing' && <PublishingMatrixView />}
          {activeTab === 'copilot' && <CopilotView />}
          {activeTab === 'team' && <TeamWorkflowView />}
        </Suspense>
      </div>

      {cloudSyncModalOpen && (
        <Suspense fallback={null}>
          <CloudSyncModal />
        </Suspense>
      )}
      <ToastContainer />
    </div>
  );
}
