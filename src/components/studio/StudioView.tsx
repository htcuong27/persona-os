import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clapperboard,
  FolderOpen,
  History,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from 'lucide-react';
import { PRODUCTION_STATUSES } from '../../constants/persona';
import {
  extractVideoThumbnailFile,
  type LocalMediaFileEntry,
} from '../../db/localFolderService';
import { saveMediaFile } from '../../db/mediaService';
import { useLocalMediaFolder } from '../../hooks/useLocalMediaFolder';
import { useTranslation } from '../../hooks/useTranslation';
import { getShotTakes, resolveEffectiveVaultItems } from '../../store/helpers';
import {
  selectActiveActivity,
  selectActivePersona,
  usePersonaStore,
} from '../../store/usePersonaStore';
import type { ActivityShot, ProductionStatus, SavedTake, VaultItemType } from '../../types/models';
import { compileShotPrompt } from '../../utils/compilers';
import { formatDuration, formatShotCode, getActivityDurationSec } from '../../utils/format';
import { ConfirmDialog } from '../common/ConfirmDialog';
import {
  DualPromptCompilerPanel,
  type ActiveCompiledPrompt,
} from '../inspector/DualPromptCompilerPanel';
import { ShotEditor } from '../inspector/ShotEditor';
import { ShotCardGrid } from '../storyboard/ShotCardGrid';
import { ShotRowList } from '../storyboard/ShotRowList';
import { ActiveReferenceBoard } from './ActiveReferenceBoard';
import { LocalMediaFolderDrawer } from './LocalMediaFolderDrawer';
import { ReferencePinPopover } from './ReferencePinPopover';
import { SaveTakeModal } from './SaveTakeModal';
import { SavedTakeCard } from './SavedTakeCard';
import { TakeSnapshotModal } from './TakeSnapshotModal';

type InspectorTab = 'shot' | 'compiler' | 'takes';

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
  const saveTake = usePersonaStore((s) => s.saveTake);
  const toggleShotCharacterSheet = usePersonaStore((s) => s.toggleShotCharacterSheet);
  const toggleShotVaultItem = usePersonaStore((s) => s.toggleShotVaultItem);
  const addToast = usePersonaStore((s) => s.addToast);
  const updateShot = usePersonaStore((s) => s.updateShot);
  const enqueueActivityRender = usePersonaStore((s) => s.enqueueActivityRender);
  const isAutomationRunning = usePersonaStore((s) => s.isAutomationRunning);
  const activeCompilerMode = usePersonaStore((s) => s.activeCompilerMode);
  const { t } = useTranslation();

  const localFolder = useLocalMediaFolder(persona?.id ?? null);

  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('shot');
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pendingDeleteShot, setPendingDeleteShot] = useState<ActivityShot | null>(null);
  const [saveTakeDraft, setSaveTakeDraft] = useState<ActiveCompiledPrompt | null>(null);
  const [preselectedLocalEntry, setPreselectedLocalEntry] = useState<LocalMediaFileEntry | null>(
    null,
  );
  const [viewingTake, setViewingTake] = useState<SavedTake | null>(null);
  const [folderDrawerOpen, setFolderDrawerOpen] = useState(false);

  if (!persona) return null;

  if (!activity) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center bg-zinc-950 p-6 text-center">
        <Clapperboard className="mb-3 h-8 w-8 text-zinc-600" />
        <h2 className="text-sm font-semibold text-zinc-200">{t.studio.noActivityTitle}</h2>
        <p className="mt-1 max-w-md text-xs text-zinc-500">{t.studio.noActivityDescription}</p>
        <button
          type="button"
          onClick={() => void setActiveTab('planner')}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.studio.backToPlanner}
        </button>
      </main>
    );
  }

  const selectedShotIndex = activity.shots.findIndex((s) => s.id === selectedShotId);
  const selectedShot =
    selectedShotIndex >= 0 ? activity.shots[selectedShotIndex] : activity.shots[0];
  const resolvedIndex = selectedShotIndex >= 0 ? selectedShotIndex : 0;
  const selectedShotTakes = selectedShot ? getShotTakes(selectedShot) : [];
  const selectedShotCode = formatShotCode(resolvedIndex);

  const compileCurrentPromptDraft = (): ActiveCompiledPrompt | null => {
    if (!selectedShot) return null;
    const mode = usePersonaStore.getState().activeCompilerMode;
    const target =
      mode === 'image' ? persona.defaultImageCompiler : persona.defaultVideoCompiler;
    const resolvedVaultItems = resolveEffectiveVaultItems(
      persona,
      activity,
      selectedShot,
      vaultItems,
    );
    const compiled = compileShotPrompt(target, {
      personaName: persona.name,
      identity: persona.identity,
      shot: selectedShot,
      resolvedVaultItems,
      aspectRatio: activity.aspectRatio,
    });
    const promptText = selectedShot.promptOverrides[target] ?? compiled.prompt;
    return {
      mode,
      target,
      promptText,
      negativePrompt: compiled.negativePrompt,
    };
  };

  const openSaveModalFromCurrent = (localEntry?: LocalMediaFileEntry) => {
    const draft = compileCurrentPromptDraft();
    if (!draft) return;
    setPreselectedLocalEntry(localEntry ?? null);
    setSaveTakeDraft(draft);
  };

  const handleQuickSaveTake = async (draftOverride?: ActiveCompiledPrompt) => {
    if (!selectedShot) return;
    const draft = draftOverride ?? compileCurrentPromptDraft();
    if (!draft) return;
    await saveTake(activity.id, selectedShot.id, {
      label: `Take ${selectedShotTakes.length + 1}`,
      markAsFinal: true,
      mode: draft.mode,
      target: draft.target,
      promptText: draft.promptText,
      negativePrompt: draft.negativePrompt,
    });
  };

  const handleDropImageOnShot = async (targetShot: ActivityShot, file: File) => {
    try {
      const saved = await saveMediaFile(persona.id, file);
      await updateShot(activity.id, targetShot.id, { keyframeImageId: saved.id });
      selectShot(targetShot.id);
      addToast(t.studio.droppedKeyframeToast(targetShot.title), 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.inspector.uploadFailed, 'error');
    }
  };

  const handleDropVideoOnShot = async (
    targetShot: ActivityShot,
    file: File,
    localEntry?: LocalMediaFileEntry,
  ) => {
    try {
      const resolvedVaultItems = resolveEffectiveVaultItems(
        persona,
        activity,
        targetShot,
        vaultItems,
      );
      const targetCompiler = persona.defaultVideoCompiler;
      const compiled = compileShotPrompt(targetCompiler, {
        personaName: persona.name,
        identity: persona.identity,
        shot: targetShot,
        resolvedVaultItems,
        aspectRatio: activity.aspectRatio,
      });
      const promptText = targetShot.promptOverrides[targetCompiler] ?? compiled.prompt;
      const thumb = await extractVideoThumbnailFile(file);
      const savedThumb = thumb ? await saveMediaFile(persona.id, thumb) : undefined;
      const takes = getShotTakes(targetShot);
      await saveTake(activity.id, targetShot.id, {
        label: `Take ${takes.length + 1}`,
        markAsFinal: true,
        mode: 'video',
        target: targetCompiler,
        promptText,
        negativePrompt: compiled.negativePrompt,
        resultThumbnailMediaId: savedThumb?.id,
        localMediaRelativePath: localEntry?.relativePath,
        localMediaFileName: localEntry?.name ?? file.name,
        localMediaMimeType: localEntry?.mimeType ?? file.type,
      });
      selectShot(targetShot.id);
      addToast(t.studio.droppedTakeToast(targetShot.title), 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.inspector.uploadFailed, 'error');
    }
  };

  const handleDropVaultItemOnShot = async (
    targetShot: ActivityShot,
    itemId: string,
    itemType: VaultItemType,
  ) => {
    const item = vaultItems.find((v) => v.id === itemId);
    if (!item) return;
    if (itemType === 'character-sheet') {
      if (!targetShot.characterSheetIds.includes(itemId)) {
        await toggleShotCharacterSheet(activity.id, targetShot.id, itemId);
      }
    } else if (!targetShot.vaultItemIds.includes(itemId)) {
      await toggleShotVaultItem(activity.id, targetShot.id, itemId);
    }
    selectShot(targetShot.id);
    addToast(t.studio.droppedRefPinnedToast(item.name, targetShot.title), 'success');
  };

  const handleDropLocalPathOnShot = async (targetShot: ActivityShot, relativePath: string) => {
    const entry = localFolder.files.find((f) => f.relativePath === relativePath);
    if (!entry?.file) return;
    if (entry.kind === 'video') {
      await handleDropVideoOnShot(targetShot, entry.file, entry);
      return;
    }
    try {
      const saved = await saveMediaFile(persona.id, entry.file);
      const resolvedVaultItems = resolveEffectiveVaultItems(
        persona,
        activity,
        targetShot,
        vaultItems,
      );
      const targetCompiler = persona.defaultImageCompiler;
      const compiled = compileShotPrompt(targetCompiler, {
        personaName: persona.name,
        identity: persona.identity,
        shot: targetShot,
        resolvedVaultItems,
        aspectRatio: activity.aspectRatio,
      });
      const promptText = targetShot.promptOverrides[targetCompiler] ?? compiled.prompt;
      const takes = getShotTakes(targetShot);
      await saveTake(activity.id, targetShot.id, {
        label: `Take ${takes.length + 1}`,
        markAsFinal: true,
        mode: 'image',
        target: targetCompiler,
        promptText,
        negativePrompt: compiled.negativePrompt,
        resultThumbnailMediaId: saved.id,
        localMediaRelativePath: entry.relativePath,
        localMediaFileName: entry.name,
        localMediaMimeType: entry.mimeType,
      });
      selectShot(targetShot.id);
      addToast(t.studio.droppedTakeToast(targetShot.title), 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.inspector.uploadFailed, 'error');
    }
  };

  const buildShotDndProps = (shot: ActivityShot) => ({
    onReorderDrop: (fromIdx: number, toIdx: number) =>
      void reorderShot(activity.id, fromIdx, toIdx),
    onDropImageFile: (file: File) => void handleDropImageOnShot(shot, file),
    onDropVideoFile: (file: File) => void handleDropVideoOnShot(shot, file),
    onDropVaultItem: (itemId: string, itemType: VaultItemType) =>
      void handleDropVaultItemOnShot(shot, itemId, itemType),
    onDropLocalFilePath: (relativePath: string) =>
      void handleDropLocalPathOnShot(shot, relativePath),
  });

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-zinc-950">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-zinc-800/80 bg-zinc-900/50 px-4 py-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void setActiveTab('planner')}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              <ArrowLeft className="h-3 w-3" />
              {t.studio.backToPlanner}
            </button>

            <select
              aria-label={t.studio.activitySelectorLabel}
              value={activity.id}
              onChange={(e) => openActivityInStudio(e.target.value)}
              className="max-w-xs truncate rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-100 focus:border-cyan-500 focus:outline-none"
            >
              {activities.map((act) => (
                <option key={act.id} value={act.id}>
                  {act.date} {act.timeSlot} · {act.title}
                </option>
              ))}
            </select>

            <span className="rounded bg-zinc-800/90 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-300">
              {activity.aspectRatio}
            </span>
            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono-code text-[11px] font-medium text-amber-300 ring-1 ring-amber-500/30">
              {formatDuration(getActivityDurationSec(activity))}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isAutomationRunning || activity.shots.length === 0}
              onClick={() => void enqueueActivityRender(activity.id, activeCompilerMode)}
              className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition-colors hover:bg-cyan-400/25 disabled:opacity-50"
            >
              {isAutomationRunning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Zap className="h-3.5 w-3.5" />
              )}
              {t.automation.inline.batchRenderEpisodeButton}
            </button>

            <button
              type="button"
              onClick={() => setFolderDrawerOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                localFolder.folderName
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/20'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>
                {localFolder.folderName
                  ? `${localFolder.folderName} (${localFolder.files.length})`
                  : t.localFolder.toolbarButton}
              </span>
            </button>

            <select
              value={activity.productionStatus}
              onChange={(e) =>
                void setProductionStatus(activity.id, e.target.value as ProductionStatus)
              }
              className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200 focus:border-cyan-500 focus:outline-none"
            >
              {PRODUCTION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t.planner.productionStatuses[status]}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-950 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title={t.studio.viewGrid}
                className={`rounded p-1 ${
                  viewMode === 'grid'
                    ? 'bg-cyan-500 font-semibold text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title={t.studio.viewList}
                className={`rounded p-1 ${
                  viewMode === 'list'
                    ? 'bg-cyan-500 font-semibold text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => void addShot(activity.id)}
              className="inline-flex items-center gap-1 rounded-md bg-cyan-500 px-2.5 py-1 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.studio.addShot}
            </button>
          </div>
        </div>

        {selectedShot && (
          <ActiveReferenceBoard
            persona={persona}
            activity={activity}
            shot={selectedShot}
            shotIndex={resolvedIndex}
            vaultItems={vaultItems}
            onOpenPinPicker={() => setPinModalOpen(true)}
          />
        )}

        <div className="flex flex-1 flex-col overflow-y-auto px-4 pt-3 pb-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                {t.referenceBoard.storyboardHeading}
              </h2>
              <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-400 ring-1 ring-zinc-800">
                {activity.shots.length}
              </span>
            </div>

            <div className="flex min-w-[220px] flex-1 items-center gap-1.5 rounded-md border border-zinc-800/80 bg-zinc-900/50 px-2.5 py-1 md:max-w-sm">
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
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {activity.shots.map((shot, idx) => (
                <ShotCardGrid
                  key={shot.id}
                  shot={shot}
                  index={idx}
                  totalShots={activity.shots.length}
                  aspectRatio={activity.aspectRatio}
                  isSelected={selectedShot?.id === shot.id}
                  onSelect={() => selectShot(shot.id)}
                  onMoveEarlier={() => void reorderShot(activity.id, idx, idx - 1)}
                  onMoveLater={() => void reorderShot(activity.id, idx, idx + 1)}
                  onDuplicate={() => void duplicateShot(activity.id, shot.id)}
                  onDelete={() => setPendingDeleteShot(shot)}
                  {...buildShotDndProps(shot)}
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
                  onSelect={() => selectShot(shot.id)}
                  onMoveEarlier={() => void reorderShot(activity.id, idx, idx - 1)}
                  onMoveLater={() => void reorderShot(activity.id, idx, idx + 1)}
                  onDuplicate={() => void duplicateShot(activity.id, shot.id)}
                  onDelete={() => setPendingDeleteShot(shot)}
                  {...buildShotDndProps(shot)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <aside className="flex w-[430px] shrink-0 flex-col overflow-hidden border-l border-zinc-800/80 bg-zinc-900/60">
        {selectedShot ? (
          <>
            <div className="shrink-0 border-b border-zinc-800/80 bg-zinc-950/75 px-4 pt-3 pb-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="shrink-0 rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono-code text-[11px] font-semibold text-cyan-300 ring-1 ring-cyan-500/35">
                    {selectedShotCode}
                  </span>
                  <h2 className="truncate text-xs font-semibold text-zinc-100">
                    {selectedShot.title}
                  </h2>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                    {t.studio.shotRoles[selectedShot.role]}
                  </span>
                  <span className="font-mono-code text-[11px] font-medium text-amber-300">
                    {formatDuration(selectedShot.durationSec)}
                  </span>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
                {(
                  [
                    {
                      id: 'shot',
                      label: t.inspector.tabs.shot,
                      icon: SlidersHorizontal,
                    },
                    {
                      id: 'compiler',
                      label: t.inspector.tabs.compiler,
                      icon: Sparkles,
                    },
                    {
                      id: 'takes',
                      label: t.inspector.tabs.takes(selectedShotTakes.length),
                      icon: History,
                    },
                  ] as const
                ).map(({ id, label, icon: Icon }) => {
                  const active = inspectorTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setInspectorTab(id)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-cyan-500 font-semibold text-zinc-950 shadow-xs'
                          : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {inspectorTab === 'shot' && (
                <ShotEditor
                  persona={persona}
                  activity={activity}
                  shot={selectedShot}
                  vaultItems={vaultItems}
                  onOpenPinPicker={() => setPinModalOpen(true)}
                />
              )}

              {inspectorTab === 'compiler' && (
                <DualPromptCompilerPanel
                  persona={persona}
                  activity={activity}
                  shot={selectedShot}
                  vaultItems={vaultItems}
                  onQuickSaveTake={(compiled) => void handleQuickSaveTake(compiled)}
                  onTriggerSaveTake={(compiled) => {
                    setPreselectedLocalEntry(null);
                    setSaveTakeDraft(compiled);
                  }}
                />
              )}

              {inspectorTab === 'takes' && (
                <SavedTakeCard
                  takes={selectedShotTakes}
                  activeRemoteKeyframeUrl={selectedShot.remoteKeyframeUrl}
                  onQuickSaveTake={() => void handleQuickSaveTake()}
                  onOpenSaveModal={() => openSaveModalFromCurrent()}
                  onOpenSnapshot={(take) => setViewingTake(take)}
                  onSetFinalTake={(takeId) => void setFinalTake(activity.id, selectedShot.id, takeId)}
                  onDeleteTake={(takeId) => void deleteTakeById(activity.id, selectedShot.id, takeId)}
                  onUseAsRemoteKeyframe={(url) =>
                    void updateShot(activity.id, selectedShot.id, { remoteKeyframeUrl: url })
                  }
                />
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-medium text-zinc-300">{t.inspector.noShotSelected}</p>
            <p className="mt-1 text-[11px] text-zinc-500">{t.inspector.noShotDescription}</p>
          </div>
        )}
      </aside>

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
