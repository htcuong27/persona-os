import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { ToastContainer } from './components/common/ToastContainer';
import { CopilotView } from './components/copilot/CopilotView';
import { NavRail } from './components/layout/NavRail';
import { TopBar } from './components/layout/TopBar';
import { MemoryAndArcsView } from './components/memory/MemoryAndArcsView';
import { CreatePersonaScreen } from './components/onboarding/CreatePersonaScreen';
import { DailyPlannerView } from './components/planner/DailyPlannerView';
import { PublishingMatrixView } from './components/publishing/PublishingMatrixView';
import { StudioView } from './components/studio/StudioView';
import { CloudSyncModal } from './components/sync/CloudSyncModal';
import { TeamWorkflowView } from './components/team/TeamWorkflowView';
import { MediaVaultView } from './components/vault/MediaVaultView';
import { useTranslation } from './hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from './store/usePersonaStore';

export default function App() {
  const hydrate = usePersonaStore((s) => s.hydrate);
  const isHydrated = usePersonaStore((s) => s.isHydrated);
  const activePersona = usePersonaStore(selectActivePersona);
  const activeTab = usePersonaStore((s) => s.activeTab);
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
        <CreatePersonaScreen />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <TopBar />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <NavRail />

        {activeTab === 'vault' && <MediaVaultView />}
        {activeTab === 'memory' && <MemoryAndArcsView />}
        {activeTab === 'planner' && <DailyPlannerView />}
        {activeTab === 'studio' && <StudioView />}
        {activeTab === 'publishing' && <PublishingMatrixView />}
        {activeTab === 'copilot' && <CopilotView />}
        {activeTab === 'team' && <TeamWorkflowView />}
      </div>

      <CloudSyncModal />
      <ToastContainer />
    </div>
  );
}
