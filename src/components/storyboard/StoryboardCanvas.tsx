import { useMemo } from 'react';
import { Clapperboard, Plus } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActiveProject, useShotCraftStore } from '../../store/useShotCraftStore';
import { SceneSection } from './SceneSection';

export function StoryboardCanvas() {
  const activeProject = useShotCraftStore(selectActiveProject);
  const selectedShotId = useShotCraftStore((s) => s.selectedShotId);
  const viewMode = useShotCraftStore((s) => s.viewMode);
  const addScene = useShotCraftStore((s) => s.addScene);
  const { t } = useTranslation();

  const assetMap = useMemo(() => {
    const map = new Map(activeProject?.assets.map((a) => [a.id, a]));
    return map;
  }, [activeProject?.assets]);

  if (!activeProject) {
    return (
      <main className="flex flex-1 items-center justify-center bg-zinc-950 text-sm text-zinc-500">
        {t.storyboard.selectOrCreate}
      </main>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto bg-zinc-950 p-5 print:hidden">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              {t.storyboard.heading}
            </h2>
            {activeProject.description && (
              <p className="mt-0.5 text-xs text-zinc-500">{activeProject.description}</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => void addScene()}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.storyboard.addScene}
          </button>
        </div>

        {activeProject.scenes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-900/30 py-16 text-center">
            <Clapperboard className="mb-3 h-7 w-7 text-zinc-600" />
            <p className="text-sm font-medium text-zinc-300">{t.storyboard.emptyTitle}</p>
            <p className="mt-1 text-xs text-zinc-500">{t.storyboard.emptyDescription}</p>
            <button
              type="button"
              onClick={() => void addScene(t.storyboard.firstSceneDefaultTitle)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.storyboard.createFirstScene}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {activeProject.scenes.map((scene, sceneIdx) => (
              <SceneSection
                key={scene.id}
                scene={scene}
                sceneIndex={sceneIdx}
                assetMap={assetMap}
                viewMode={viewMode}
                selectedShotId={selectedShotId}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
