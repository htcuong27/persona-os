import { memo, useCallback, useMemo, useRef, useState, type DragEvent } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useShotCraftStore } from '../../store/useShotCraftStore';
import type { Asset, Scene, StoryboardViewMode } from '../../types/models';
import { formatShotCode } from '../../utils/format';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { SceneHeader } from './SceneHeader';
import { ShotCardGrid } from './ShotCardGrid';
import { ShotRowList } from './ShotRowList';

interface SceneSectionProps {
  scene: Scene;
  sceneIndex: number;
  assetMap: ReadonlyMap<string, Asset>;
  viewMode: StoryboardViewMode;
  selectedShotId: string | null;
}

export const SceneSection = memo(function SceneSection({
  scene,
  sceneIndex,
  assetMap,
  viewMode,
  selectedShotId,
}: SceneSectionProps) {
  const renameScene = useShotCraftStore((s) => s.renameScene);
  const toggleSceneCollapsed = useShotCraftStore((s) => s.toggleSceneCollapsed);
  const deleteScene = useShotCraftStore((s) => s.deleteScene);
  const addShot = useShotCraftStore((s) => s.addShot);
  const selectShot = useShotCraftStore((s) => s.selectShot);
  const duplicateShot = useShotCraftStore((s) => s.duplicateShot);
  const deleteShot = useShotCraftStore((s) => s.deleteShot);
  const reorderShot = useShotCraftStore((s) => s.reorderShot);
  const { t } = useTranslation();

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const dragIndexRef = useRef<number | null>(null);

  const sceneDuration = useMemo(
    () => scene.shots.reduce((acc, sh) => acc + sh.durationSec, 0),
    [scene.shots],
  );

  const handleDragStart = useCallback((index: number, e: DragEvent<HTMLDivElement>) => {
    dragIndexRef.current = index;
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (targetIndex: number, e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const fromIndex = dragIndexRef.current;
      if (fromIndex !== null && fromIndex !== targetIndex) {
        void reorderShot(scene.id, fromIndex, targetIndex);
      }
      dragIndexRef.current = null;
    },
    [reorderShot, scene.id],
  );

  const handleDuplicate = useCallback(
    (shotId: string) => void duplicateShot(scene.id, shotId),
    [duplicateShot, scene.id],
  );

  const handleDelete = useCallback(
    (shotId: string) => void deleteShot(scene.id, shotId),
    [deleteShot, scene.id],
  );

  const handleMove = useCallback(
    (fromIndex: number, toIndex: number) => void reorderShot(scene.id, fromIndex, toIndex),
    [reorderShot, scene.id],
  );

  return (
    <section className="rounded-lg border border-zinc-800/80 bg-[#111114]/80">
      <SceneHeader
        title={scene.title}
        collapsed={Boolean(scene.collapsed)}
        shotCount={scene.shots.length}
        sceneDurationSec={sceneDuration}
        onToggleCollapsed={() => void toggleSceneCollapsed(scene.id)}
        onRename={(newTitle) => renameScene(scene.id, newTitle)}
        onAddShot={() => void addShot(scene.id)}
        onRequestDelete={() => setConfirmDeleteOpen(true)}
      />

      {!scene.collapsed && (
        <div className="p-3.5">
          {scene.shots.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-zinc-800 py-8 text-center">
              <p className="text-xs text-zinc-400">{t.storyboard.noShotsInScene}</p>
              <button
                type="button"
                onClick={() => void addShot(scene.id)}
                className="mt-2 inline-flex items-center gap-1 rounded-md bg-indigo-600/20 px-2.5 py-1 text-xs font-medium text-indigo-300 ring-1 ring-indigo-500/30 hover:bg-indigo-600/30"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.storyboard.createFirstShot}
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {scene.shots.map((shot, idx) => (
                <ShotCardGrid
                  key={shot.id}
                  shot={shot}
                  shotIndex={idx}
                  shotCode={formatShotCode(sceneIndex, idx)}
                  assetMap={assetMap}
                  isSelected={shot.id === selectedShotId}
                  canMovePrev={idx > 0}
                  canMoveNext={idx < scene.shots.length - 1}
                  onSelect={selectShot}
                  onDuplicate={handleDuplicate}
                  onDelete={handleDelete}
                  onMove={handleMove}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-1.5">
              {scene.shots.map((shot, idx) => (
                <ShotRowList
                  key={shot.id}
                  shot={shot}
                  shotIndex={idx}
                  shotCode={formatShotCode(sceneIndex, idx)}
                  assetMap={assetMap}
                  isSelected={shot.id === selectedShotId}
                  canMovePrev={idx > 0}
                  canMoveNext={idx < scene.shots.length - 1}
                  onSelect={selectShot}
                  onDuplicate={handleDuplicate}
                  onDelete={handleDelete}
                  onMove={handleMove}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        title={t.storyboard.deleteSceneTitle}
        description={t.storyboard.deleteSceneDescription(scene.title, scene.shots.length)}
        confirmLabel={t.storyboard.deleteSceneConfirm}
        onConfirm={() => {
          void deleteScene(scene.id);
          setConfirmDeleteOpen(false);
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </section>
  );
});
