import { useState } from 'react';
import { BarChart3, Check, Copy, ExternalLink, Send, Sparkles, X } from 'lucide-react';
import { CHANNEL_PUBLISH_STATUSES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type {
  Activity,
  ChannelPerformance,
  ChannelPublishStatus,
  SocialPlatform,
} from '../../types/models';

interface ChannelContentPackDrawerProps {
  activity: Activity | undefined;
  platform: SocialPlatform | null;
  onClose: () => void;
}

const STATUS_BUTTON_STYLES: Record<ChannelPublishStatus, string> = {
  pending: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
  scheduled: 'border-sky-500/50 bg-sky-500/15 text-sky-300',
  published: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
  skipped: 'border-zinc-600 bg-zinc-800 text-zinc-300',
};

export function ChannelContentPackDrawer({
  activity,
  platform,
  onClose,
}: ChannelContentPackDrawerProps) {
  const updateChannelPublish = usePersonaStore((s) => s.updateChannelPublish);
  const autoAdaptActivityChannels = usePersonaStore((s) => s.autoAdaptActivityChannels);
  const dispatchChannelNow = usePersonaStore((s) => s.dispatchChannelNow);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [busyAction, setBusyAction] = useState<'adapt' | 'dispatch' | null>(null);

  if (!activity || !platform) return null;

  const entry = activity.publishing[platform];
  const perf = entry.performance ?? {};
  const platformLabel = t.publishing.platforms[platform];

  const updatePerf = (patch: Partial<ChannelPerformance>) => {
    void updateChannelPublish(activity.id, platform, {
      performance: { ...perf, ...patch },
    });
  };

  const parseNumInput = (raw: string): number | undefined => {
    if (!raw.trim()) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
  };

  const handleCopyFullPack = async () => {
    const sections = [entry.hook.trim(), entry.caption.trim(), entry.hashtags.trim()].filter(
      Boolean,
    );
    if (sections.length === 0) return;

    try {
      await navigator.clipboard.writeText(sections.join('\n\n'));
      setCopied(true);
      addToast(t.publishing.copiedPackToast(platformLabel), 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      addToast(t.compiler.clipboardDenied, 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-zinc-800 bg-zinc-900 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-zinc-800 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-zinc-100">
              {t.publishing.drawerTitle(platformLabel)}
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-zinc-400">
              {activity.date} {activity.timeSlot} · {activity.title}
            </p>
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

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              {t.publishing.statusLabel}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {CHANNEL_PUBLISH_STATUSES.map((status) => {
                const active = entry.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => void updateChannelPublish(activity.id, platform, { status })}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? STATUS_BUTTON_STYLES[status]
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    {t.publishing.statuses[status]}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.publishing.hookLabel}
            </label>
            <input
              type="text"
              value={entry.hook}
              onChange={(e) =>
                void updateChannelPublish(activity.id, platform, { hook: e.target.value })
              }
              placeholder={t.publishing.hookPlaceholder}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.publishing.captionLabel}
            </label>
            <textarea
              rows={5}
              value={entry.caption}
              onChange={(e) =>
                void updateChannelPublish(activity.id, platform, { caption: e.target.value })
              }
              placeholder={t.publishing.captionPlaceholder}
              className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs leading-relaxed text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.publishing.hashtagsLabel}
            </label>
            <input
              type="text"
              value={entry.hashtags}
              onChange={(e) =>
                void updateChannelPublish(activity.id, platform, { hashtags: e.target.value })
              }
              placeholder={t.publishing.hashtagsPlaceholder}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono-code text-xs text-indigo-300 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.publishing.scheduledAtLabel}
            </label>
            <input
              type="datetime-local"
              value={entry.scheduledAt ?? ''}
              onChange={(e) =>
                void updateChannelPublish(activity.id, platform, {
                  scheduledAt: e.target.value || undefined,
                })
              }
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono-code text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.publishing.postUrlLabel}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="url"
                value={entry.postUrl ?? ''}
                onChange={(e) =>
                  void updateChannelPublish(activity.id, platform, {
                    postUrl: e.target.value || undefined,
                  })
                }
                placeholder={t.publishing.postUrlPlaceholder}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
              {entry.postUrl && (
                <a
                  href={entry.postUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-md border border-zinc-800 bg-zinc-950 p-2 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          <div className="space-y-3 border-t border-zinc-800 pt-4">
            <div className="flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5 text-emerald-400" />
              <h3 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                {t.publishing.performanceHeading}
              </h3>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['views', t.publishing.perfViews],
                  ['likes', t.publishing.perfLikes],
                  ['comments', t.publishing.perfComments],
                  ['shares', t.publishing.perfShares],
                  ['saves', t.publishing.perfSaves],
                  ['affiliateOrders', t.publishing.perfOrders],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="mb-1 block text-[10px] font-medium text-zinc-400">
                    {label}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={perf[field] ?? ''}
                    onChange={(e) => updatePerf({ [field]: parseNumInput(e.target.value) })}
                    placeholder="0"
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 font-mono-code text-xs text-zinc-100 placeholder-zinc-700 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                {t.publishing.perfRevenueLabel}
              </label>
              <input
                type="text"
                value={perf.revenueNote ?? ''}
                onChange={(e) => updatePerf({ revenueNote: e.target.value || undefined })}
                placeholder={t.publishing.perfRevenuePlaceholder}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                {t.publishing.perfNotesLabel}
              </label>
              <textarea
                rows={3}
                value={perf.notes ?? ''}
                onChange={(e) => updatePerf({ notes: e.target.value || undefined })}
                placeholder={t.publishing.perfNotesPlaceholder}
                className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs leading-relaxed text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={async () => {
                setBusyAction('adapt');
                try {
                  await autoAdaptActivityChannels(activity.id);
                } finally {
                  setBusyAction(null);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.automation.inline.autoAdapt4ChannelsButton}
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={async () => {
                setBusyAction('dispatch');
                try {
                  await dispatchChannelNow(activity.id, platform);
                } finally {
                  setBusyAction(null);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {t.automation.inline.dispatchWebhookButton}
            </button>

            <button
              type="button"
              onClick={() => void handleCopyFullPack()}
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? t.common.copied : t.publishing.copyFullPack}
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-zinc-700 bg-zinc-800/70 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            {t.common.close}
          </button>
        </div>
      </div>
    </div>
  );
}
