import { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Clapperboard, Loader2, Plus } from 'lucide-react';
import type { LocalMediaFileEntry } from '../../db/localFolderService';
import { useLocalMediaFolder } from '../../hooks/useLocalMediaFolder';
import { useTranslation } from '../../hooks/useTranslation';
import { getShotTakes } from '../../store/helpers';
import {
  selectActiveActivity,
  selectActivePersona,
  usePersonaStore,
} from '../../store/usePersonaStore';
import type {
  ActivityShot,
  ProductionStatus,
  SavedTake,
  StoryboardViewMode,
} from '../../types/models';
import { formatShotCode, getActivityDurationSec } from '../../utils/format';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { ActiveCompiledPrompt } from '../inspector/DualPromptCompilerPanel';
import { ShotCardGrid } from '../storyboard/ShotCardGrid';
import { ShotRowList } from '../storyboard/ShotRowList';
import { ActiveReferenceBoard } from './ActiveReferenceBoard';
import { LocalMediaFolderDrawer } from './LocalMediaFolderDrawer';
import { ReferencePinPopover } from './ReferencePinPopover';
import { SaveTakeModal } from './SaveTakeModal';
import { StudioInspectorPanel, type InspectorTab } from './StudioInspectorPanel';
import { StudioToolbar, type StudioSurface } from './StudioToolbar';
import { TakeSnapshotModal } from './TakeSnapshotModal';
import { useStudioActions } from './useStudioActions';

const EpisodeReferenceBoard = lazy(() =>
  import('./EpisodeReferenceBoard').then((m) => ({ default: m.EpisodeReferenceBoard })),
);

export function StudioView() {
  const persona = usePersonaStore(selectActivePersona);
  const activities = usePersonaStore((s) => s.activities);
  const activity = usePersonaStore(selectActiveActivity);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const selectedShotId = usePersonaStore((s) => s.selectedShotId);
  const viewMode = usePersonaStore((s) => s.viewMode);
  const setViewMode = usePersonaStore((s) => s.setViewMode);
  const setActiveTab = usePersonaStore((s) => s.setActiveTab);
  const openActivityInStudio = usePersonaStore((s) => s.openActivityInStudio);
  const selectShot = usePersonaStore((s) => s.selectShot);
  const setProductionStatus = usePersonaStore((s) => s.setProductionStatus);
  const updateContinuityNote = usePersonaStore((s) => s.updateContinuityNote);
  const addShot = usePersonaStore((s) => s.addShot);
  const duplicateShot = usePersonaStore((s) => s.duplicateShot);
  const deleteShot = usePersonaStore((s) => s.deleteShot);
  const reorderShot = usePersonaStore((s) => s.reorderShot);
  const setFinalTake = usePersonaStore((s) => s.setFinalTake);
  const deleteTakeById = usePersonaStore((s) => s.deleteTakeById);
  const updateShot = usePersonaStore((s) => s.updateShot);
  const enqueueActivityRender = usePersonaStore((s) => s.enqueueActivityRender);
  const isAutomationRunning = usePersonaStore((s) => s.isAutomationRunning);
  const activeCompilerMode = usePersonaStore((s) => s.activeCompilerMode);
  const { t } = useTranslation();

  const localFolder = useLocalMediaFolder(persona?.id ?? null);

  const [studioSurface, setStudioSurface] = useState<StudioSurface>('storyboard');
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('shot');
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pendingDeleteShot, setPendingDeleteShot] = useState<ActivityShot | null>(null);
  const [saveTakeDraft, setSaveTakeDraft] = useState<ActiveCompiledPrompt | null>(null);
  const [preselectedLocalEntry, setPreselectedLocalEntry] = useState<LocalMediaFileEntry | null>(
    null,
  );
  const [viewingTake, setViewingTake] = useState<SavedTake | null>(null);
  const [folderDrawerOpen, setFolderDrawerOpen] = useState(false);

  const { selectedShot, resolvedIndex } = useMemo(() => {
    if (!activity || activity.shots.length === 0) {
      return { selectedShot: undefined, resolvedIndex: 0 };
    }
    const idx = activity.shots.findIndex((s) => s.id === selectedShotId);
    const resolved = idx >= 0 ? idx : 0;
    return { selectedShot: activity.shots[resolved], resolvedIndex: resolved };
  }, [activity, selectedShotId]);

  const selectedShotTakes = useMemo(
    () => (selectedShot ? getShotTakes(selectedShot) : []),
    [selectedShot],
  );
  const selectedShotCode = formatShotCode(resolvedIndex);
  const totalDurationSec = useMemo(
    () => (activity ? getActivityDurationSec(activity) : 0),
    [activity],
  );

  const {
    compileCurrentPromptDraft,
    handleQuickSaveTake,
    handleDropImageOnShot,
    handleDropVideoOnShot,
    handleDropVaultItemOnShot,
    handleDropLocalPathOnShot,
  } = useStudioActions({
    persona,
    activity,
    selectedShot,
    vaultItems,
    localFiles: localFolder.files,
  });

  const openSaveModalFromCurrent = useCallback(
    (localEntry?: LocalMediaFileEntry) => {
      const draft = compileCurrentPromptDraft();
      if (!draft) return;
      setPreselectedLocalEntry(localEntry ?? null);
      setSaveTakeDraft(draft);
    },
    [compileCurrentPromptDraft],
  );

  const handleOpenPinPicker = useCallback(() => setPinModalOpen(true), []);
  const handleBackToPlanner = useCallback(() => void setActiveTab('planner'), [setActiveTab]);
  const handleSelectSurfaceAndView = useCallback(
    (surface: StudioSurface, mode?: StoryboardViewMode) => {
      setStudioSurface(surface);
      if (mode) setViewMode(mode);
    },
    [setViewMode],
  );
  const handleChangeProductionStatus = useCallback(
    (status: ProductionStatus) => {
      if (activity) void setProductionStatus(activity.id, status);
    },
    [activity, setProductionStatus],
  );
  const handleOpenFolderDrawer = useCallback(() => setFolderDrawerOpen(true), []);
  const handleBatchRenderEpisode = useCallback(() => {
    if (activity) void enqueueActivityRender(activity.id, activeCompilerMode);
  }, [activity, enqueueActivityRender, activeCompilerMode]);
  const handleAddShot = useCallback(() => {
    if (activity) void addShot(activity.id);
  }, [activity, addShot]);
  const handleToggleInspector = useCallback(() => setInspectorOpen((prev) => !prev), []);

  const handleSelectShot = useCallback((shotId: string) => selectShot(shotId), [selectShot]);

  const handleReorderShot = useCallback(
    (fromIdx: number, toIdx: number) => {
      if (activity) void reorderShot(activity.id, fromIdx, toIdx);
    },
    [activity, reorderShot],
  );

  const handleDuplicateShot = useCallback(
    (shotId: string) => {
      if (activity) void duplicateShot(activity.id, shotId);
    },
    [activity, duplicateShot],
  );

  const handleTriggerSaveTake = useCallback((compiled: ActiveCompiledPrompt) => {
    setPreselectedLocalEntry(null);
    setSaveTakeDraft(compiled);
  }, []);

  const handleSetFinalTake = useCallback(
    (takeId: string) => {
      if (activity && selectedShot) void setFinalTake(activity.id, selectedShot.id, takeId);
    },
    [activity, selectedShot, setFinalTake],
  );

  const handleDeleteTake = useCallback(
    (takeId: string) => {
      if (activity && selectedShot) void deleteTakeById(activity.id, selectedShot.id, takeId);
    },
    [activity, selectedShot, deleteTakeById],
  );

  const handleUseRemoteKeyframe = useCallback(
    (url: string) => {
      if (activity && selectedShot) {
        void updateShot(activity.id, selectedShot.id, { remoteKeyframeUrl: url });
      }
    },
    [activity, selectedShot, updateShot],
  );

  if (!persona) return null;

  if (!activity) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center bg-zinc-950 p-6 text-center">
        <Clapperboard className="mb-3 h-8 w-8 text-zinc-600" />
        <h2 className="text-sm font-semibold text-zinc-200">{t.studio.noActivityTitle}</h2>
        <p className="mt-1 max-w-md text-xs text-zinc-500">{t.studio.noActivityDescription}</p>
        <button
          type="button"
          onClick={handleBackToPlanner}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.studio.backToPlanner}
        </button>
      </main>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-zinc-950">
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-zinc-950">
        <StudioToolbar
          activity={activity}
          activities={activities}
          totalDurationSec={totalDurationSec}
          studioSurface={studioSurface}
          viewMode={viewMode}
          inspectorOpen={inspectorOpen}
          isAutomationRunning={isAutomationRunning}
          localFolderName={localFolder.folderName}
          localFilesCount={localFolder.files.length}
          onBackToPlanner={handleBackToPlanner}
          onSelectActivity={openActivityInStudio}
          onSelectSurfaceAndView={handleSelectSurfaceAndView}
          onChangeProductionStatus={handleChangeProductionStatus}
          onOpenFolderDrawer={handleOpenFolderDrawer}
          onBatchRenderEpisode={handleBatchRenderEpisode}
          onAddShot={handleAddShot}
          onToggleInspector={handleToggleInspector}
        />

        {studioSurface === 'board' ? (
          <Suspense
            fallback={
              <div className="flex min-h-0 flex-1 items-center justify-center bg-zinc-950 text-zinc-500">
                <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
              </div>
            }
          >
            <EpisodeReferenceBoard
              key={activity.id}
              activity={activity}
              vaultItems={vaultItems}
              files={localFolder.files}
              selectedShotId={selectedShot?.id ?? null}
            />
          </Suspense>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            {selectedShot && (
              <ActiveReferenceBoard
                persona={persona}
                activity={activity}
                shot={selectedShot}
                shotIndex={resolvedIndex}
                vaultItems={vaultItems}
                onOpenPinPicker={handleOpenPinPicker}
              />
            )}

            <section className="px-4 pt-3 pb-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                    {t.referenceBoard.storyboardHeading}
                  </h2>
                  <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-400 ring-1 ring-zinc-800">
                    {activity.shots.length}
                  </span>
                </div>

                <div className="flex min-w-[200px] flex-1 items-center gap-1.5 rounded-md border border-zinc-800/80 bg-zinc-900/50 px-2.5 py-1 md:max-w-sm">
                  <BookOpen className="h-3 w-3 shrink-0 text-amber-400" />
                  <input
                    type="text"
                    value={activity.continuityNote}
                    onChange={(e) => void updateContinuityNote(activity.id, e.target.value)}
                    placeholder={t.studio.continuityPlaceholder}
                    className="w-full bg-transparent text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none"
                  />
                </div>
              </div>

              {activity.shots.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 py-16 text-center">
                  <Clapperboard className="mb-3 h-7 w-7 text-zinc-600" />
                  <p className="text-sm font-medium text-zinc-300">{t.studio.emptyShotsTitle}</p>
                  <p className="mt-1 text-xs text-zinc-500">{t.studio.emptyShotsDescription}</p>
                  <button
                    type="button"
                    onClick={() => void addShot(activity.id, 'hook')}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t.studio.addShot}
                  </button>
                </div>
              ) : viewMode === 'grid' ? (
                <div
                  className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${
                    inspectorOpen
                      ? 'lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'
                      : 'lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6'
                  }`}
                >
                  {activity.shots.map((shot, idx) => (
                    <ShotCardGrid
                      key={shot.id}
                      shot={shot}
                      index={idx}
                      totalShots={activity.shots.length}
                      aspectRatio={activity.aspectRatio}
                      isSelected={selectedShot?.id === shot.id}
                      onSelect={handleSelectShot}
                      onReorder={handleReorderShot}
                      onDuplicate={handleDuplicateShot}
                      onDelete={setPendingDeleteShot}
                      onDropImageFile={handleDropImageOnShot}
                      onDropVideoFile={handleDropVideoOnShot}
                      onDropVaultItem={handleDropVaultItemOnShot}
                      onDropLocalFilePath={handleDropLocalPathOnShot}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {activity.shots.map((shot, idx) => (
                    <ShotRowList
                      key={shot.id}
                      shot={shot}
                      index={idx}
                      totalShots={activity.shots.length}
                      isSelected={selectedShot?.id === shot.id}
                      onSelect={handleSelectShot}
                      onReorder={handleReorderShot}
                      onDuplicate={handleDuplicateShot}
                      onDelete={setPendingDeleteShot}
                      onDropImageFile={handleDropImageOnShot}
                      onDropVideoFile={handleDropVideoOnShot}
                      onDropVaultItem={handleDropVaultItemOnShot}
                      onDropLocalFilePath={handleDropLocalPathOnShot}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {inspectorOpen && (
        <StudioInspectorPanel
          persona={persona}
          activity={activity}
          selectedShot={selectedShot}
          selectedShotCode={selectedShotCode}
          selectedShotTakes={selectedShotTakes}
          vaultItems={vaultItems}
          inspectorTab={inspectorTab}
          onChangeTab={setInspectorTab}
          onOpenPinPicker={handleOpenPinPicker}
          onQuickSaveTake={handleQuickSaveTake}
          onTriggerSaveTake={handleTriggerSaveTake}
          onOpenSaveModal={openSaveModalFromCurrent}
          onOpenSnapshot={setViewingTake}
          onSetFinalTake={handleSetFinalTake}
          onDeleteTake={handleDeleteTake}
          onUseAsRemoteKeyframe={handleUseRemoteKeyframe}
        />
      )}

      {selectedShot && (
        <ReferencePinPopover
          open={pinModalOpen}
          persona={persona}
          activity={activity}
          shot={selectedShot}
          shotCode={selectedShotCode}
          vaultItems={vaultItems}
          onClose={() => setPinModalOpen(false)}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteShot)}
        title={t.studio.deleteShotTitle}
        description={
          pendingDeleteShot ? t.studio.deleteShotDescription(pendingDeleteShot.title) : ''
        }
        onCancel={() => setPendingDeleteShot(null)}
        onConfirm={() => {
          if (pendingDeleteShot) {
            void deleteShot(activity.id, pendingDeleteShot.id);
          }
          setPendingDeleteShot(null);
        }}
      />

      {selectedShot && saveTakeDraft && (
        <SaveTakeModal
          open={Boolean(saveTakeDraft)}
          personaId={persona.id}
          activityId={activity.id}
          shotId={selectedShot.id}
          nextTakeNumber={selectedShotTakes.length + 1}
          mode={saveTakeDraft.mode}
          target={saveTakeDraft.target}
          promptText={saveTakeDraft.promptText}
          negativePrompt={saveTakeDraft.negativePrompt}
          localFiles={localFolder.files}
          preselectedLocalEntry={preselectedLocalEntry}
          onClose={() => {
            setSaveTakeDraft(null);
            setPreselectedLocalEntry(null);
          }}
        />
      )}

      <TakeSnapshotModal
        open={Boolean(viewingTake)}
        take={viewingTake ?? undefined}
        localFiles={localFolder.files}
        onClose={() => setViewingTake(null)}
      />

      <LocalMediaFolderDrawer
        open={folderDrawerOpen}
        folder={localFolder}
        hasSelectedShot={Boolean(selectedShot)}
        onAttachToNewTake={(entry) => {
          setFolderDrawerOpen(false);
          openSaveModalFromCurrent(entry);
        }}
        onClose={() => setFolderDrawerOpen(false)}
      />
    </div>
  );
}
