import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { ToastContainer } from './components/common/ToastContainer';
import { LeftSidebar } from './components/layout/LeftSidebar';
import { RightInspector } from './components/layout/RightInspector';
import { TopBar } from './components/layout/TopBar';
import { PrintStoryboard } from './components/print/PrintStoryboard';
import { StoryboardCanvas } from './components/storyboard/StoryboardCanvas';
import { useTranslation } from './hooks/useTranslation';
import { useShotCraftStore } from './store/useShotCraftStore';

export default function App() {
  const hydrate = useShotCraftStore((s) => s.hydrate);
  const isHydrated = useShotCraftStore((s) => s.isHydrated);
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

  return (
    <>
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-zinc-950 text-zinc-100 print:hidden">
        <TopBar />

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <LeftSidebar />
          <StoryboardCanvas />
          <RightInspector />
        </div>

        <ToastContainer />
      </div>

      <PrintStoryboard />
    </>
  );
}
