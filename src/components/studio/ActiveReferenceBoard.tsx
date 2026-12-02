import { memo, useMemo, useState, type DragEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Film,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { ACCEPTED_IMAGE_TYPES, DND_VAULT_ITEM } from '../../constants/dnd';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { Activity, ActivityShot, Persona, VaultItem, VaultItemType } from '../../types/models';
import { compileShotPrompt } from '../../utils/compilers';
import { parseVaultItemPayload } from '../../utils/dndDrop';
import { formatShotCode } from '../../utils/format';
import {
  buildCompositeReferenceBoardPayload,
  buildReferenceBoardSlots,
  triggerDataUrlDownload,
  validateShotForVideoWebhook,
  type ReferenceBoardSource,
} from '../../utils/referenceBoard';
import { MediaImage } from '../common/MediaImage';

interface ActiveReferenceBoardProps {
  persona: Persona;
  activity: Activity;
  shot: ActivityShot;
  shotIndex: number;
  vaultItems: VaultItem[];
  onOpenPinPicker: () => void;
}

const SLOT_BADGE_CLASSES: Record<VaultItemType, string> = {
  'character-sheet': 'bg-cyan-500 text-zinc-950 font-semibold',
  wardrobe: 'bg-emerald-600 text-white',
  location: 'bg-blue-600 text-white',
  prop: 'bg-amber-600 text-white',
  'supporting-cast': 'bg-purple-600 text-white',
};

const SOURCE_PILL_CLASSES: Record<ReferenceBoardSource, string> = {
  'persona-default': 'bg-zinc-800/90 text-zinc-300',
  activity: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30',
  'shot-override': 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/35',
};

export const ActiveReferenceBoard = memo(function ActiveReferenceBoard({
  persona,
  activity,
  shot,
  shotIndex,
  vaultItems,
  onOpenPinPicker,
}: ActiveReferenceBoardProps) {
  const enqueueShotRender = usePersonaStore((s) => s.enqueueShotRender);
  const syncInboundWebhookEventsNow = usePersonaStore((s) => s.syncInboundWebhookEventsNow);
  const toggleShotCharacterSheet = usePersonaStore((s) => s.toggleShotCharacterSheet);
  const toggleShotVaultItem = usePersonaStore((s) => s.toggleShotVaultItem);
  const updateShot = usePersonaStore((s) => s.updateShot);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const [collapsed, setCollapsed] = useState(false);
  const [quickVaultOpen, setQuickVaultOpen] = useState(false);
  const [isDragOverBoard, setIsDragOverBoard] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSendingVideo, setIsSendingVideo] = useState(false);

  const shotCode = formatShotCode(shotIndex);

  const slots = useMemo(
    () => buildReferenceBoardSlots(persona, activity, shot, vaultItems),
    [persona, activity, shot, vaultItems],
  );

  const compiledVideo = useMemo(
    () =>
      compileShotPrompt(persona.defaultVideoCompiler, {
        personaName: persona.name,
        identity: persona.identity,
        shot,
        resolvedVaultItems: slots.map((s) => s.item),
        aspectRatio: activity.aspectRatio,
      }),
    [persona, shot, slots, activity.aspectRatio],
  );

  const videoPromptText =
    shot.promptOverrides[persona.defaultVideoCompiler] ?? compiledVideo.prompt;
  const videoNegativePrompt =
    compiledVideo.negativePrompt?.trim() || shot.negativePrompt?.trim() || '';

  const videoGate = useMemo(
    () => validateShotForVideoWebhook(shot, videoPromptText, videoNegativePrompt),
    [shot, videoPromptText, videoNegativePrompt],
  );

  const hasVisualRefs = slots.some((s) => Boolean(s.item.referenceImageId));
  const totalVisualCount =
    slots.length + (shot.keyframeImageId ? 1 : 0) + (videoGate.sourceImageUrl ? 1 : 0);

  const handleCopySlot = async (slotTag: string) => {
    try {
      await navigator.clipboard.writeText(slotTag);
      addToast(t.referenceBoard.copiedSlotToast(slotTag), 'success');
    } catch {
      addToast(t.compiler.clipboardDenied, 'error');
    }
  };

  const handleUnpinShotOverride = (item: VaultItem) => {
    if (item.type === 'character-sheet') {
      void toggleShotCharacterSheet(activity.id, shot.id, item.id);
    } else {
      void toggleShotVaultItem(activity.id, shot.id, item.id);
    }
  };

  const handleExportComposite = async () => {
    setIsExporting(true);
    try {
      const composite = await buildCompositeReferenceBoardPayload({
        persona,
        activity,
        shot,
        shotCode,
        slots,
      });
      if (!composite) {
        addToast(t.referenceBoard.exportNoImagesToast, 'error');
        return;
      }
      const safeTitle = activity.title.replace(/[^a-zA-Z0-9-_]+/g, '_').slice(0, 32) || 'shot';
      triggerDataUrlDownload(composite.dataUrl, `${safeTitle}_${shotCode}_ref_board.jpg`);
      addToast(t.referenceBoard.exportSuccessToast(shotCode), 'success');
    } catch {
      addToast(t.referenceBoard.exportFailedToast, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSyncCallbacks = async () => {
    setIsSyncing(true);
    try {
      await syncInboundWebhookEventsNow({ silent: false });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSendToVideoWebhook = async () => {
    if (!videoGate.ready) return;
    setIsSendingVideo(true);
    try {
      await enqueueShotRender(activity.id, shot.id, 'video');
    } finally {
      setIsSendingVideo(false);
    }
  };

  const missingLabels = videoGate.missing.map((key) => t.referenceBoard.gateMissing[key]).join(', ');
  const activeSlotIds = useMemo(() => new Set(slots.map((s) => s.item.id)), [slots]);

  const pinVaultItemToShot = async (item: VaultItem) => {
    if (item.type === 'character-sheet') {
      if (!shot.characterSheetIds.includes(item.id)) {
        await toggleShotCharacterSheet(activity.id, shot.id, item.id);
      }
    } else if (!shot.vaultItemIds.includes(item.id)) {
      await toggleShotVaultItem(activity.id, shot.id, item.id);
    }
    addToast(t.studio.droppedRefPinnedToast(item.name, shot.title), 'success');
  };

  const handleBoardDrop = async (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragOverBoard(false);
    const vaultPayload = parseVaultItemPayload(e.dataTransfer.getData(DND_VAULT_ITEM));
    if (vaultPayload) {
      const found = vaultItems.find((v) => v.id === vaultPayload.id);
      if (found) {
        await pinVaultItemToShot(found);
      }
      return;
    }
    const file = e.dataTransfer.files?.[0];
    if (file && ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      try {
        const saved = await saveMediaFile(persona.id, file);
        await updateShot(activity.id, shot.id, { keyframeImageId: saved.id });
        addToast(t.studio.droppedKeyframeToast(shot.title), 'success');
      } catch (err) {
        addToast(err instanceof Error ? err.message : t.inspector.uploadFailed, 'error');
      }
    }
  };

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDragOverBoard) setIsDragOverBoard(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsDragOverBoard(false);
        }
      }}
      onDrop={(e) => void handleBoardDrop(e)}
      className={`mx-4 mt-3 rounded-xl border px-3.5 py-2.5 shadow-sm transition-colors ${isDragOverBoard
          ? 'border-cyan-400 bg-cyan-500/10 ring-1 ring-cyan-400/50'
          : 'border-cyan-500/25 bg-zinc-900/55'
        }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-left"
        >
          <Layers className="h-3.5 w-3.5 text-cyan-400" />
          <span className="text-[11px] font-semibold tracking-wider text-zinc-200 uppercase">
            {t.referenceBoard.heading(totalVisualCount)}
          </span>
          <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-cyan-300 ring-1 ring-cyan-500/30">
            {shotCode}
          </span>
          {collapsed ? (
            <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-zinc-500" />
          )}
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          {vaultItems.length > 0 && (
            <button
              type="button"
              onClick={() => setQuickVaultOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${quickVaultOpen
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-cyan-500/50'
                }`}
            >
              <GripVertical className="h-3 w-3 text-cyan-400" />
              {t.referenceBoard.quickVaultButton}
            </button>
          )}

          <button
            type="button"
            disabled={!hasVisualRefs || isExporting}
            onClick={() => void handleExportComposite()}
            className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition-colors hover:bg-cyan-400/25 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isExporting ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Download className="h-3 w-3" />
            )}
            {t.referenceBoard.exportSheetButton}
          </button>

          <button
            type="button"
            disabled={isSyncing}
            onClick={() => void handleSyncCallbacks()}
            title={t.referenceBoard.syncR2Tooltip}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-zinc-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`} />
            {t.referenceBoard.syncR2Button}
          </button>

          <button
            type="button"
            disabled={!videoGate.ready || isSendingVideo}
            onClick={() => void handleSendToVideoWebhook()}
            title={
              videoGate.ready
                ? t.referenceBoard.sendVideoReadyTooltip
                : t.referenceBoard.gateBlockedTooltip(missingLabels)
            }
            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            {isSendingVideo ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Film className="h-3 w-3" />
            )}
            {t.referenceBoard.sendToMetaVideoButton}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="mt-2.5 space-y-2">
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {slots.map(({ slot, item, source }) => (
              <div
                key={item.id}
                onClick={() => void handleCopySlot(slot)}
                title={`${slot} · ${item.name} — ${t.compiler.clickRefToCopyHint}`}
                className="group relative flex w-28 shrink-0 cursor-pointer flex-col overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 transition-colors hover:border-cyan-500/60"
              >
                <div className="relative h-24 w-full bg-zinc-900">
                  {item.referenceImageId ? (
                    <MediaImage
                      mediaId={item.referenceImageId}
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-zinc-700">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                  )}

                  <span
                    className={`absolute top-1.5 left-1.5 rounded px-1.5 py-0.5 font-mono-code text-[9px] font-bold shadow ${SLOT_BADGE_CLASSES[item.type]}`}
                  >
                    {slot}
                  </span>

                  {source === 'shot-override' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUnpinShotOverride(item);
                      }}
                      title={t.referenceBoard.unpinShotRefTooltip}
                      className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-zinc-950/85 text-zinc-300 opacity-0 ring-1 ring-zinc-700 transition-opacity group-hover:opacity-100 hover:bg-red-600 hover:text-white"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1 p-1.5">
                  <p className="truncate text-[10px] font-medium text-zinc-200" title={item.name}>
                    {item.name}
                  </p>
                  <span
                    className={`inline-block max-w-full truncate rounded px-1.5 py-0.5 text-[9px] font-medium ${SOURCE_PILL_CLASSES[source]}`}
                  >
                    {t.vault.typeShortLabels[item.type]} · {t.referenceBoard.sources[source]}
                  </span>
                </div>
              </div>
            ))}

            {shot.keyframeImageId && (
              <div className="relative flex w-28 shrink-0 flex-col overflow-hidden rounded-lg border border-amber-500/40 bg-zinc-950">
                <div className="relative h-24 w-full bg-zinc-900">
                  <MediaImage
                    mediaId={shot.keyframeImageId}
                    alt={t.referenceBoard.keyframeCardLabel}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 rounded bg-zinc-950/90 px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-amber-300 ring-1 ring-amber-500/40">
                    {t.referenceBoard.keyframeCardLabel}
                  </span>
                </div>
                <div className="space-y-0.5 p-1.5">
                  <p className="truncate text-[10px] font-medium text-amber-200">
                    {t.referenceBoard.startFrameSubtitle}
                  </p>
                  <p className="truncate text-[9px] text-zinc-500">{shotCode}</p>
                </div>
              </div>
            )}

            {videoGate.sourceImageUrl && (
              <div className="relative flex w-28 shrink-0 flex-col overflow-hidden rounded-lg border border-emerald-500/50 bg-emerald-950/20">
                <div className="relative h-24 w-full bg-zinc-900">
                  <img
                    src={videoGate.sourceImageUrl}
                    alt={t.referenceBoard.r2StartFrameLabel}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 rounded bg-emerald-600 px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-white shadow">
                    R2 FRAME
                  </span>
                </div>
                <div className="space-y-0.5 p-1.5">
                  <p className="truncate text-[10px] font-medium text-emerald-200">
                    {t.referenceBoard.r2StartFrameLabel}
                  </p>
                  <p className="truncate text-[9px] text-emerald-400/80">
                    {t.referenceBoard.r2ReadySubtitle}
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onOpenPinPicker}
              className="flex min-h-[138px] w-24 shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-700 bg-zinc-950/50 px-2 text-zinc-400 transition-colors hover:border-cyan-500/70 hover:bg-cyan-400/10 hover:text-cyan-200"
            >
              <Plus className="h-4 w-4" />
              <span className="text-[11px] font-medium">{t.referenceBoard.pinRefButton}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
            {videoGate.ready ? (
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <CheckCircle2 className="h-3 w-3 shrink-0" />
                {t.referenceBoard.gateReadyLabel}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-300/90">
                <AlertCircle className="h-3 w-3 shrink-0" />
                {t.referenceBoard.gateBlockedLabel(missingLabels)}
              </span>
            )}
          </div>

          {quickVaultOpen && vaultItems.length > 0 && (
            <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/75 p-2">
              <p className="mb-1.5 text-[10px] text-zinc-400">{t.referenceBoard.quickVaultHint}</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {vaultItems.map((item) => {
                  const alreadyPinned = activeSlotIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          DND_VAULT_ITEM,
                          JSON.stringify({ id: item.id, type: item.type }),
                        );
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onClick={() => void pinVaultItemToShot(item)}
                      title={`${item.name} — ${t.referenceBoard.quickVaultHint}`}
                      className={`flex w-28 shrink-0 cursor-grab items-center gap-1.5 rounded-md border px-2 py-1.5 text-left transition-colors active:cursor-grabbing ${alreadyPinned
                          ? 'border-cyan-500/50 bg-cyan-500/12 text-cyan-200'
                          : 'border-zinc-800 bg-zinc-900/80 text-zinc-200 hover:border-cyan-500/50'
                        }`}
                    >
                      <span className="h-6 w-6 shrink-0 overflow-hidden rounded bg-zinc-950">
                        {item.referenceImageId ? (
                          <MediaImage
                            mediaId={item.referenceImageId}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-zinc-600">
                            <ImageIcon className="h-3 w-3" />
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[10px] font-medium">{item.name}</span>
                        <span className="block truncate text-[9px] text-zinc-500">
                          {t.vault.typeShortLabels[item.type]}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
});
