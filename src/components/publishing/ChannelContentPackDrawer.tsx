import { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Send,
  Sparkles,
} from 'lucide-react';
import { CHANNEL_PUBLISH_STATUSES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type {
  Activity,
  ChannelPerformance,
  ChannelPublishStatus,
  SocialPlatform,
} from '../../types/models';
import { Button, Drawer, FormField, Input, Textarea } from '../ui';

interface ChannelContentPackDrawerProps {
  activity: Activity | undefined;
  platform: SocialPlatform | null;
  onClose: () => void;
}

const STATUS_BUTTON_STYLES: Record<ChannelPublishStatus, string> = {
  pending: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
  scheduled: 'border-blue-500/50 bg-blue-500/15 text-blue-300',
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
  const [metricsOpen, setMetricsOpen] = useState(false);

  useEffect(() => {
    if (!activity || !platform) return;
    const p = activity.publishing[platform].performance;
    const hasAnyMetric = Boolean(
      p &&
        ((p.views ?? 0) > 0 ||
          (p.likes ?? 0) > 0 ||
          (p.comments ?? 0) > 0 ||
          (p.shares ?? 0) > 0 ||
          (p.saves ?? 0) > 0 ||
          (p.affiliateOrders ?? 0) > 0 ||
          p.revenueNote?.trim() ||
          p.notes?.trim()),
    );
    setMetricsOpen(hasAnyMetric);
  }, [activity, platform]);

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

  const scheduledInputValue =
    entry.scheduledAt && Number.isFinite(Date.parse(entry.scheduledAt))
      ? new Date(
          new Date(entry.scheduledAt).getTime() -
            new Date(entry.scheduledAt).getTimezoneOffset() * 60000,
        )
          .toISOString()
          .slice(0, 16)
      : '';

  return (
    <Drawer
      open={Boolean(activity && platform)}
      onClose={onClose}
      size="md"
      className="bg-zinc-900"
      title={t.publishing.drawerTitle(platformLabel)}
      subtitle={`${activity.date} ${activity.timeSlot} · ${activity.title}`}
      bodyClassName="space-y-4"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant="accent-subtle"
              size="sm"
              loading={busyAction === 'adapt'}
              disabled={busyAction !== null}
              onClick={async () => {
                setBusyAction('adapt');
                try {
                  await autoAdaptActivityChannels(activity.id);
                } finally {
                  setBusyAction(null);
                }
              }}
              leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            >
              {t.automation.inline.autoAdapt4ChannelsButton}
            </Button>

            <Button
              variant="outline"
              size="sm"
              loading={busyAction === 'dispatch'}
              disabled={busyAction !== null}
              onClick={async () => {
                setBusyAction('dispatch');
                try {
                  await dispatchChannelNow(activity.id, platform);
                } finally {
                  setBusyAction(null);
                }
              }}
              leftIcon={<Send className="h-3.5 w-3.5" />}
              className="border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
            >
              {t.automation.inline.dispatchWebhookButton}
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => void handleCopyFullPack()}
              leftIcon={
                copied ? (
                  <Check className="h-3.5 w-3.5 text-zinc-950" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )
              }
            >
              {copied ? t.common.copied : t.publishing.copyFullPack}
            </Button>
          </div>

          <Button variant="secondary" size="sm" onClick={onClose}>
            {t.common.close}
          </Button>
        </div>
      }
    >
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

      <FormField label={t.publishing.hookLabel}>
        <Input
          type="text"
          size="md"
          value={entry.hook}
          onChange={(e) =>
            void updateChannelPublish(activity.id, platform, { hook: e.target.value })
          }
          placeholder={t.publishing.hookPlaceholder}
        />
      </FormField>

      <FormField label={t.publishing.captionLabel}>
        <Textarea
          rows={5}
          value={entry.caption}
          onChange={(e) =>
            void updateChannelPublish(activity.id, platform, { caption: e.target.value })
          }
          placeholder={t.publishing.captionPlaceholder}
        />
      </FormField>

      <FormField label={t.publishing.hashtagsLabel}>
        <Input
          type="text"
          size="md"
          mono
          value={entry.hashtags}
          onChange={(e) =>
            void updateChannelPublish(activity.id, platform, { hashtags: e.target.value })
          }
          placeholder={t.publishing.hashtagsPlaceholder}
          className="text-cyan-300"
        />
      </FormField>

      <FormField label={t.publishing.scheduledAtLabel}>
        <Input
          type="datetime-local"
          size="md"
          mono
          value={scheduledInputValue}
          onChange={(e) =>
            void updateChannelPublish(activity.id, platform, {
              scheduledAt: e.target.value || undefined,
            })
          }
        />
      </FormField>

      <FormField label={t.publishing.postUrlLabel}>
        <div className="flex items-center gap-1.5">
          <Input
            type="url"
            size="md"
            value={entry.postUrl ?? ''}
            onChange={(e) =>
              void updateChannelPublish(activity.id, platform, {
                postUrl: e.target.value || undefined,
              })
            }
            placeholder={t.publishing.postUrlPlaceholder}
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
      </FormField>

      <div className="rounded-lg border border-zinc-800 bg-zinc-950/50">
        <button
          type="button"
          onClick={() => setMetricsOpen((prev) => !prev)}
          className="flex w-full items-center justify-between px-3 py-2.5 text-left"
        >
          <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            <BarChart3 className="h-3.5 w-3.5 text-emerald-400" />
            {t.publishing.metricsSectionToggle}
          </span>
          {metricsOpen ? (
            <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
          )}
        </button>

        {metricsOpen && (
          <div className="space-y-3 border-t border-zinc-800 p-3">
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
                  <Input
                    type="number"
                    size="sm"
                    mono
                    min={0}
                    value={perf[field] ?? ''}
                    onChange={(e) => updatePerf({ [field]: parseNumInput(e.target.value) })}
                    placeholder="0"
                    className="px-2 placeholder-zinc-700"
                  />
                </div>
              ))}
            </div>

            <FormField label={t.publishing.perfRevenueLabel} compact>
              <Input
                type="text"
                size="sm"
                value={perf.revenueNote ?? ''}
                onChange={(e) => updatePerf({ revenueNote: e.target.value || undefined })}
                placeholder={t.publishing.perfRevenuePlaceholder}
              />
            </FormField>

            <FormField label={t.publishing.perfNotesLabel} compact>
              <Textarea
                rows={3}
                size="sm"
                value={perf.notes ?? ''}
                onChange={(e) => updatePerf({ notes: e.target.value || undefined })}
                placeholder={t.publishing.perfNotesPlaceholder}
                className="leading-relaxed"
              />
            </FormField>
          </div>
        )}
      </div>
    </Drawer>
  );
}
