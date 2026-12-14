import { StudioQwenDraft } from './StudioQwenDraft';
import { VaultItemModal } from '../vault/VaultItemModal';
import { navigateTo, buildPath } from '../../router';
import { Suspense, lazy, useCallback, useMemo, useRef, useState } from 'react';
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
import { ShotPreview } from './ShotPreview';
import type { ActiveCompiledPrompt } from '../inspector/DualPromptCompilerPanel';
import { ShotCardGrid } from '../storyboard/ShotCardGrid';
import { ShotRowList } from '../storyboard/ShotRowList';
import { Badge, Button, EmptyState, Input } from '../ui';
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
  const studioSurface = usePersonaStore((s) => s.studioSurface);
  const setStudioSurface = usePersonaStore((s) => s.setStudioSurface);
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

  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('shot');
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const editingRef = vaultItems.find((item) => item.id === editingRefId && item.personaId === persona?.id);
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
  const handleBackToPlanner = useCallback(() => {
    if (activity) navigateTo(buildPath({ kind: 'planner', activityId: activity.id, date: activity.date }));
    else void setActiveTab('planner');
  }, [activity, setActiveTab]);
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
  const renderProvider = usePersonaStore((s) => activeCompilerMode === 'video'
    ? s.automationConfig?.videoRenderProvider : s.automationConfig?.imageRenderProvider);
  const manual = !renderProvider || renderProvider === 'mock-render';
  const handleBatchRenderEpisode = useCallback(() => {
    if (activity) void enqueueActivityRender(activity.id, activeCompilerMode);
  }, [activity, enqueueActivityRender, activeCompilerMode]);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const handleAddShot = useCallback(() => {
    if (activity) {
      setInspectorOpen(true);
      setInspectorTab('shot');
      setStudioSurface('storyboard');
      workspaceRef.current?.scrollTo({ top: 0 });
      void addShot(activity.id);
    }
  }, [activity, addShot, setStudioSurface]);
  const handleToggleInspector = useCallback(() => setInspectorOpen((prev) => !prev), []);

  const handleSelectShot = useCallback((shotId: string) => {
    workspaceRef.current?.scrollTo({ top: 0 });
    selectShot(shotId);
    setInspectorOpen(true);
    setInspectorTab('shot');
  }, [selectShot]);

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
        <Button
          variant="primary"
          size="md"
          onClick={handleBackToPlanner}
          leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
          className="mt-4"
        >
          {t.studio.backToPlanner}
        </Button>
      </main>
    );
  }

  return (
    <div ref={workspaceRef} className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto bg-zinc-950 p-3 lg:overflow-hidden lg:px-[3%] lg:py-5">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <h1 className="min-w-0 truncate text-2xl font-semibold lg:text-3xl" title={activity.title}>{activity.title}</h1>
        <StudioQwenDraft activity={activity} shot={selectedShot} />
      </div>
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
        onBatchRenderEpisode={manual ? undefined : handleBatchRenderEpisode}
        onAddShot={handleAddShot}
        onToggleInspector={handleToggleInspector}
      />

      <div className="contents lg:flex lg:min-h-0 lg:flex-1 lg:gap-4">
        <main className="contents lg:flex lg:min-h-0 lg:min-w-0 lg:flex-1 lg:flex-col lg:overflow-hidden">
          {studioSurface === 'board' ? (
            <div className="flex h-[65dvh] shrink-0 min-h-0 flex-col lg:h-auto lg:flex-1">
              <Suspense
                fallback={
                  <div className="flex min-h-0 flex-1 items-center justify-center bg-zinc-950 text-zinc-500">
                    <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
                  </div>
                }
              >
                <EpisodeReferenceBoard
                  onFile={handleDropImageOnShot}
                  onEditRef={setEditingRefId}
                  key={activity.id}
                  activity={activity}
                  persona={persona}
                  onOpenFolder={handleOpenFolderDrawer}
                  vaultItems={vaultItems}
                  files={localFolder.files}
                  selectedShotId={selectedShot?.id ?? null}
                />
              </Suspense>
            </div>
          ) : (
            <div className="contents lg:block lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
              <div className={selectedShot ? 'contents lg:grid lg:gap-4 lg:h-full lg:grid-cols-[minmax(310px,37%)_minmax(0,1fr)]' : 'contents lg:block'}>
                <div className="order-2 min-w-0 shrink-0 lg:order-none lg:min-h-0 lg:overflow-y-auto">
                  <section className="min-h-full rounded-(--panel-radius) border border-zinc-800 bg-zinc-900 p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold text-zinc-100">
                          {t.referenceBoard.storyboardHeading}
                        </h2>
                        <Badge mono className="bg-zinc-900 text-zinc-400">
                          {activity.shots.length}
                        </Badge>
                      </div>

                      <details className="max-w-full text-xs text-zinc-400">
                        <summary className="cursor-pointer">
                          <BookOpen className="mr-1 inline h-3 w-3" />
                          {t.studio.continuityLabel}
                        </summary>
                        <Input
                          type="text"
                          size="xs"
                          aria-label={t.studio.continuityPlaceholder}
                          value={activity.continuityNote}
                          onChange={(e) => void updateContinuityNote(activity.id, e.target.value)}
                          className="mt-2"
                        />
                      </details>
                    </div>

                    {activity.shots.length === 0 ? (
                      <EmptyState
                        className="rounded-xl bg-zinc-900/30 py-16"
                        icon={<Clapperboard className="h-7 w-7 text-zinc-600" />}
                        title={<span className="text-sm">{t.studio.emptyShotsTitle}</span>}
                        description={t.studio.emptyShotsDescription}
                        action={
                          <Button
                            variant="primary"
                            size="md"
                            onClick={handleAddShot}
                            leftIcon={<Plus className="h-3.5 w-3.5" />}
                          >
                            {t.studio.addShot}
                          </Button>
                        }
                      />
                    ) : viewMode === 'grid' ? (
                      <div
                        className="grid grid-cols-2 gap-2 lg:grid-cols-1 xl:grid-cols-2"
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
                {selectedShot && (
                  <ShotPreview onFile={handleDropImageOnShot} shots={activity.shots} index={resolvedIndex} onSelect={handleSelectShot} />
                )}
              </div>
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
            onQuickSaveTake={handleQuickSaveTake}
            onTriggerSaveTake={handleTriggerSaveTake}
            onOpenSaveModal={openSaveModalFromCurrent}
            onOpenSnapshot={setViewingTake}
            onSetFinalTake={handleSetFinalTake}
            onDeleteTake={handleDeleteTake}
            onUseAsRemoteKeyframe={handleUseRemoteKeyframe}
          >
            {selectedShot && (
              <ActiveReferenceBoard
                onEditRef={setEditingRefId}
                persona={persona}
                activity={activity}
                shot={selectedShot}
                shotIndex={resolvedIndex}
                vaultItems={vaultItems}
                onOpenPinPicker={handleOpenPinPicker}
              />
            )}
          </StudioInspectorPanel>
        )}
      </div>

      {editingRef && (
        <VaultItemModal
          open
          personaId={persona.id}
          editingItem={editingRef}
          defaultType={editingRef.type}
          onClose={() => setEditingRefId(null)}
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
