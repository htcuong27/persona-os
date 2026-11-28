import { useMemo, useState } from 'react';
import { Check, Copy, Lock, X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { SavedTake } from '../../types/models';
import { COMPILER_METADATA } from '../../utils/compilers';
import { formatTimestamp } from '../../utils/format';
import { MediaImage } from '../common/MediaImage';

interface TakeSnapshotModalProps {
  open: boolean;
  take: SavedTake | undefined;
  onClose: () => void;
}

/**
 * Hiển thị bản chụp tham chiếu bất biến của SavedTake.
 * ĐỌC 100% TỪ take.snapshot — không đọc ảnh/mô tả hiện hành từ Media Vault.
 */
export function TakeSnapshotModal({ open, take, onClose }: TakeSnapshotModalProps) {
  const liveVaultItems = usePersonaStore((s) => s.vaultItems);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const liveVaultMap = useMemo(
    () => new Map(liveVaultItems.map((item) => [item.id, item])),
    [liveVaultItems],
  );

  if (!open || !take) return null;

  const { snapshot } = take;
  const meta = COMPILER_METADATA[take.target];

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(take.promptText);
      setCopied(true);
      addToast(t.compiler.copiedMainToast(meta.label), 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      addToast(t.compiler.clipboardDenied, 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-lg border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-start justify-between border-b border-zinc-800 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-zinc-100">{t.take.snapshotModalTitle}</h2>
              <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-300">
                {meta.label}
              </span>
              <span className="font-mono-code text-[10px] text-zinc-500">
                {t.take.savedAtLabel(formatTimestamp(take.savedAt))}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-400">{t.take.snapshotModalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
            aria-label={t.common.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {(take.resultThumbnailMediaId || snapshot.keyframeImageId) && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {take.resultThumbnailMediaId && (
                <div>
                  <h3 className="mb-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                    {t.take.snapshotResultHeading}
                  </h3>
                  <div className="aspect-video overflow-hidden rounded-md border border-zinc-800 bg-zinc-950">
                    <MediaImage
                      mediaId={take.resultThumbnailMediaId}
                      alt={t.take.snapshotResultHeading}
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
              )}
              {snapshot.keyframeImageId && (
                <div>
                  <h3 className="mb-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                    {t.take.snapshotKeyframeHeading}
                  </h3>
                  <div className="aspect-video overflow-hidden rounded-md border border-zinc-800 bg-zinc-950">
                    <MediaImage
                      mediaId={snapshot.keyframeImageId}
                      alt={t.take.snapshotKeyframeHeading}
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                {t.take.snapshotPromptHeading}
              </h3>
              <button
                type="button"
                onClick={() => void handleCopyPrompt()}
                className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-zinc-700"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copied ? t.common.copied : t.common.copy}
              </button>
            </div>
            <pre className="max-h-48 overflow-y-auto rounded-md border border-zinc-800 bg-zinc-950 p-3 font-mono-code text-[11px] leading-relaxed whitespace-pre-wrap text-zinc-200">
              {take.promptText}
            </pre>
            {take.negativePrompt && (
              <p className="mt-2 rounded border border-zinc-800/80 bg-zinc-950/70 px-3 py-2 font-mono-code text-[10px] text-zinc-400">
                <strong className="text-zinc-300">Negative:</strong> {take.negativePrompt}
              </p>
            )}
            {take.notes && (
              <p className="mt-2 text-xs text-zinc-300">{take.notes}</p>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
              {t.take.snapshotRefsHeading(snapshot.usedVaultItems.length)}
            </h3>

            {snapshot.usedVaultItems.length === 0 ? (
              <p className="text-xs text-zinc-500">{t.take.snapshotNoRefs}</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {snapshot.usedVaultItems.map((snapItem) => {
                  const liveItem = liveVaultMap.get(snapItem.itemId);
                  const isOutdated = liveItem && liveItem.version !== snapItem.version;
                  const isDeleted = !liveItem;

                  return (
                    <div
                      key={`${snapItem.itemId}-${snapItem.version}`}
                      className="flex gap-3 rounded-md border border-zinc-800 bg-zinc-950/80 p-2.5"
                    >
                      <div className="h-20 w-16 shrink-0 overflow-hidden rounded border border-zinc-800 bg-zinc-900">
                        <MediaImage
                          mediaId={snapItem.referenceImageId}
                          alt={snapItem.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                            {t.vault.typeShortLabels[snapItem.type]}
                          </span>
                          <span className="font-mono-code text-[10px] font-semibold text-emerald-400">
                            v{snapItem.version}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs font-medium text-zinc-100">
                          {snapItem.name}
                        </p>
                        <p className="mt-0.5 line-clamp-2 font-mono-code text-[10px] text-zinc-400">
                          {snapItem.promptDescription}
                        </p>
                        {isOutdated && (
                          <p className="mt-1 text-[10px] text-amber-400">
                            {t.take.snapshotOutdatedBadge(snapItem.version, liveItem.version)}
                          </p>
                        )}
                        {isDeleted && (
                          <p className="mt-1 text-[10px] text-amber-400">
                            {t.take.snapshotDeletedBadge}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-md border border-zinc-800/80 bg-zinc-950/60 p-3">
            <h3 className="mb-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
              {t.take.snapshotIdentityHeading} · {snapshot.personaName}
            </h3>
            <dl className="grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
              {snapshot.identity.ageRange && (
                <div>
                  <dt className="text-zinc-500">{t.persona.ageRange}</dt>
                  <dd className="text-zinc-200">{snapshot.identity.ageRange}</dd>
                </div>
              )}
              {snapshot.identity.filmingStyle && (
                <div>
                  <dt className="text-zinc-500">{t.persona.filmingStyle}</dt>
                  <dd className="text-zinc-200">{snapshot.identity.filmingStyle}</dd>
                </div>
              )}
              {snapshot.identity.faceAndHair && (
                <div className="sm:col-span-2">
                  <dt className="text-zinc-500">{t.persona.faceAndHair}</dt>
                  <dd className="text-zinc-200">{snapshot.identity.faceAndHair}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
