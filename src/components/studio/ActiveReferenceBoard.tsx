import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { Activity, ActivityShot, Persona, VaultItem, VaultItemType } from '../../types/models';
import { compileShotPrompt } from '../../utils/compilers';
import { formatShotCode } from '../../utils/format';
import {
  buildCompositeReferenceBoardPayload,
  buildReferenceBoardSlots,
  triggerDataUrlDownload,
  validateShotForVideoWebhook,
} from '../../utils/referenceBoard';
import { MediaImage } from '../common/MediaImage';

interface ActiveReferenceBoardProps {
  persona: Persona;
  activity: Activity;
  shot: ActivityShot;
  shotIndex: number;
  vaultItems: VaultItem[];
}

const SLOT_BADGE_CLASSES: Record<VaultItemType, string> = {
  'character-sheet': 'bg-indigo-600 text-white',
  wardrobe: 'bg-emerald-600 text-white',
  location: 'bg-sky-600 text-white',
  prop: 'bg-amber-600 text-white',
  'supporting-cast': 'bg-purple-600 text-white',
};

export function ActiveReferenceBoard({
  persona,
  activity,
  shot,
  shotIndex,
  vaultItems,
}: ActiveReferenceBoardProps) {
  const enqueueShotRender = usePersonaStore((s) => s.enqueueShotRender);
  const syncInboundWebhookEventsNow = usePersonaStore((s) => s.syncInboundWebhookEventsNow);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const [collapsed, setCollapsed] = useState(false);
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

  return (
    <section className="border-b border-zinc-800/80 bg-zinc-900/45 px-4 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-left"
        >
          <Layers className="h-3.5 w-3.5 text-indigo-400" />
          <span className="text-[11px] font-semibold tracking-wider text-zinc-200 uppercase">
            {t.referenceBoard.heading(slots.length)}
          </span>
          <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono-code text-[10px] text-indigo-300 ring-1 ring-indigo-500/30">
            {shotCode}
          </span>
          {collapsed ? (
            <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-zinc-500" />
          )}
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!hasVisualRefs || isExporting}
            onClick={() => void handleExportComposite()}
            className="inline-flex items-center gap-1 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2 py-1 text-[11px] font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-45"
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
          <div className="flex gap-2 overflow-x-auto pb-1">
            {slots.length === 0 && !videoGate.sourceImageUrl ? (
              <div className="flex w-full items-center justify-center rounded-md border border-dashed border-zinc-800 bg-zinc-950/60 px-3 py-4 text-[11px] text-zinc-500">
                {t.referenceBoard.emptyHint}
              </div>
            ) : (
              <>
                {slots.map(({ slot, item, source }) => (
                  <div
                    key={item.id}
                    className="group relative flex w-28 shrink-0 flex-col overflow-hidden rounded-md border border-zinc-800 bg-zinc-950"
                  >
                    <div className="relative h-24 w-full bg-zinc-900">
                      {item.referenceImageId ? (
                        <MediaImage
                          mediaId={item.referenceImageId}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-zinc-700">
                          <ImageIcon className="h-5 w-5" />
                        </div>
                      )}
                      <span
                        className={`absolute top-1 left-1 rounded px-1.5 py-0.5 font-mono-code text-[9px] font-bold shadow ${SLOT_BADGE_CLASSES[item.type]}`}
                      >
                        {slot}
                      </span>
                    </div>
                    <div className="space-y-0.5 p-1.5">
                      <p className="truncate text-[10px] font-medium text-zinc-200" title={item.name}>
                        {item.name}
                      </p>
                      <p className="truncate text-[9px] text-zinc-500">
                        {t.vault.typeShortLabels[item.type]} · {t.referenceBoard.sources[source]}
                      </p>
                    </div>
                  </div>
                ))}

                {videoGate.sourceImageUrl && (
                  <div className="relative flex w-28 shrink-0 flex-col overflow-hidden rounded-md border border-emerald-500/50 bg-emerald-950/20">
                    <div className="relative h-24 w-full bg-zinc-900">
                      <img
                        src={videoGate.sourceImageUrl}
                        alt={t.referenceBoard.r2StartFrameLabel}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute top-1 left-1 rounded bg-emerald-600 px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-white shadow">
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
              </>
            )}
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
        </div>
      )}
    </section>
  );
}
