import { isLocalWorkspace } from '../../utils/copilot/localDraft';
import { ChannelQwenDraft } from './ChannelQwenDraft';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { localSchedule, validPostLink } from '../../utils/publishing';
import { useEffect, useId, useRef, useState } from 'react';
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
  const openActivityOutput = usePersonaStore((s) => s.openActivityOutput);
  const updateChannelPublish = usePersonaStore((s) => s.updateChannelPublish);
  const autoAdaptActivityChannels = usePersonaStore((s) => s.autoAdaptActivityChannels);
  const hasWebhook = usePersonaStore((s) => Boolean(s.webhookBridge?.outboundPublishUrl.trim()));
  const dispatchChannelNow = usePersonaStore((s) => s.dispatchChannelNow);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();
  const [retry, setRetry] = useState(false);
  const queued = usePersonaStore((s) => s.automationJobs.some((job) =>
    job.kind === 'dispatch-publish-webhook' && job.activityId === activity?.id &&
    job.platform === platform && job.status === 'queued'));
  const [copied, setCopied] = useState(false);
  const [busyAction, setBusyAction] = useState<'adapt' | 'dispatch' | null>(null);
  const [metricsOpen, setMetricsOpen] = useState<boolean | null>(null);
  const [attemptedStatus, setAttemptedStatus] = useState<ChannelPublishStatus | null>(null);
  const activityId = activity?.id;
  const needsCopy = activity && Object.values(activity.publishing).some(
    item => item.status === 'pending' && !item.delivery && (!item.hook || !item.caption || !item.hashtags),
  );
  const scheduledAtId = useId();
  const postUrlId = useId();
  const scheduleInput = useRef<HTMLInputElement>(null);
  const postUrlInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRetry(false);
    setMetricsOpen(null);
    setAttemptedStatus(null);
  }, [activityId, platform]);

  if (!activity || !platform) return null;

  const entry = activity.publishing[platform];
  const perf = entry.performance ?? {};
  const platformLabel = t.publishing.platforms[platform];
  const showMetrics = metricsOpen ?? Boolean(Object.values(perf).some(Boolean));
  const validPostUrl = validPostLink(entry.postUrl);
  const checkingSchedule = (attemptedStatus ?? entry.status) === 'scheduled';
  const blockedByOutput = checkingSchedule && !activity.outputVideo;
  const blockedByDate = checkingSchedule && !blockedByOutput && !localSchedule(entry.scheduledAt);
  const blockedByUrl = (attemptedStatus ?? entry.status) === 'published' && !validPostUrl;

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

  const scheduledInputValue = localSchedule(entry.scheduledAt);
  const send = async (confirmed = false) => {
    setBusyAction('dispatch');
    try {
      await dispatchChannelNow(activity.id, platform, confirmed);
    } finally {
      setBusyAction(null);
    }
  };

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
            {!isLocalWorkspace() && needsCopy && <Button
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
            </Button>}

            {hasWebhook && <Button
              variant="outline"
              size="sm"
              loading={busyAction === 'dispatch'}
              disabled={busyAction !== null || queued || entry.status === 'published' || entry.status === 'skipped' ||
                entry.delivery === 'cloud' || entry.delivery === 'accepted'}
              onClick={() => entry.delivery === 'unknown' ? setRetry(true) : void send()}
              leftIcon={<Send className="h-3.5 w-3.5" />}
              className="border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
            >
              {t.automation.inline.dispatchWebhookButton}
            </Button>}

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
      {isLocalWorkspace() && <ChannelQwenDraft key={activity.id + platform}
        activity={activity} platform={platform} disabled={!!busyAction} />}
      <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-3 text-xs text-zinc-300">
        <ConfirmDialog open={retry} title={t.publishing.unknown} description={t.publishing.retryUnknown}
          onCancel={() => setRetry(false)} onConfirm={() => { setRetry(false); void send(true); }} />
        {entry.delivery && <p role="status">{t.publishing[entry.delivery]}</p>}
        {!entry.delivery && !queued && entry.status !== 'published' && entry.status !== 'skipped' && <p>{t.publishing.manualSchedule}</p>}
        {queued && <p>{t.publishing.queuedLocal}</p>}
        {t.studio.output} · {activity.outputVideo?.fileName ?? t.studio.noOutput}
      </div>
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
                onClick={() => {
                  setAttemptedStatus(status);
                  const details = status === 'scheduled'
                    ? { scheduledAt: scheduleInput.current?.value || undefined }
                    : status === 'published'
                      ? { postUrl: postUrlInput.current?.value.trim() || undefined }
                      : {};
                  void updateChannelPublish(activity.id, platform, { status, ...details });
                }}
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

      {blockedByOutput && (
        <div role="status" className="flex flex-wrap items-center gap-2 text-xs text-amber-300">
          {t.studio.needsOutput}
          <Button
            size="xs"
            variant="outline"
            onClick={() => {
              onClose();
              openActivityOutput(activity.id);
            }}
          >
            {t.automation.actions.openStudioBoard}
          </Button>
        </div>
      )}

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

      <FormField label={t.publishing.scheduledAtLabel} htmlFor={scheduledAtId} error={blockedByDate ? t.studio.needsDate : undefined}>
        <Input
          id={scheduledAtId}
          key={`${activity.id}-${platform}`}
          ref={scheduleInput}
          type="datetime-local"
          size="md"
          mono
          title={entry.status === 'scheduled' ? t.publishing.cancelFirst : undefined}
          readOnly={entry.status === 'scheduled' && Boolean(scheduledInputValue)}
          defaultValue={scheduledInputValue}
          onChange={(e) =>
            void updateChannelPublish(activity.id, platform, {
              scheduledAt: e.currentTarget.value || undefined,
            })
          }
        />
      </FormField>

      <FormField label={t.publishing.postUrlLabel} htmlFor={postUrlId} error={blockedByUrl ? t.studio.needsUrl : undefined}>
        <div className="flex items-center gap-1.5">
          <Input
            id={postUrlId}
            ref={postUrlInput}
            type="url"
            size="md"
            readOnly={entry.status === 'published' && validPostUrl}
            title={entry.status === 'published' ? t.publishing.changeFirst : undefined}
            key={activity.id + platform + entry.status}
            defaultValue={entry.postUrl ?? ''}
            onChange={(e) => {
              const postUrl = e.currentTarget.value.trim();
              if (entry.status !== 'published' || validPostLink(postUrl)) {
                void updateChannelPublish(activity.id, platform, { postUrl: postUrl || undefined });
              }
            }}
            placeholder={t.publishing.postUrlPlaceholder}
          />
          {validPostUrl && (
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
          onClick={() => setMetricsOpen(!showMetrics)}
          className="flex w-full items-center justify-between px-3 py-2.5 text-left"
        >
          <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            <BarChart3 className="h-3.5 w-3.5 text-emerald-400" />
            {t.publishing.metricsSectionToggle}
          </span>
          {showMetrics ? (
            <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
          )}
        </button>

        {showMetrics && (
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
