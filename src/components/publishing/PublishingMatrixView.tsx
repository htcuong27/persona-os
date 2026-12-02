import { useMemo, useState } from 'react';
import {
  BarChart3,
  Clapperboard,
  ExternalLink,
  FileText,
  Share2,
  Sparkles,
  Table2,
} from 'lucide-react';
import { SOCIAL_PLATFORMS, STORY_ARC_COLOR_STYLES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { ChannelPublishStatus, SocialPlatform } from '../../types/models';
import { formatCompactNumber } from '../../utils/format';
import { Button, EmptyState, IconButton, SegmentedControl } from '../ui';
import { ChannelContentPackDrawer } from './ChannelContentPackDrawer';
import { PerformanceInsightsView } from './PerformanceInsightsView';

const CELL_STATUS_STYLES: Record<ChannelPublishStatus, string> = {
  pending: 'border-amber-500/30 bg-amber-500/10 text-amber-300 hover:border-amber-500/60',
  scheduled: 'border-blue-500/30 bg-blue-500/10 text-blue-300 hover:border-blue-500/60',
  published: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-500/60',
  skipped: 'border-zinc-800 bg-zinc-900/60 text-zinc-500 hover:border-zinc-700',
};

const NEXT_CYCLE_STATUS: Record<ChannelPublishStatus, ChannelPublishStatus> = {
  pending: 'scheduled',
  scheduled: 'published',
  published: 'pending',
  skipped: 'pending',
};

const STATUS_DOT_CLASSES: Record<ChannelPublishStatus, string> = {
  pending: 'bg-amber-400',
  scheduled: 'bg-blue-400',
  published: 'bg-emerald-400',
  skipped: 'bg-zinc-500',
};

export function PublishingMatrixView() {
  const activities = usePersonaStore((s) => s.activities);
  const storyArcs = usePersonaStore((s) => s.storyArcs);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const openActivityInStudio = usePersonaStore((s) => s.openActivityInStudio);
  const updateChannelPublish = usePersonaStore((s) => s.updateChannelPublish);
  const autoAdaptActivityChannels = usePersonaStore((s) => s.autoAdaptActivityChannels);
  const { t } = useTranslation();

  const [subTab, setSubTab] = useState<'matrix' | 'insights'>('matrix');
  const [pendingOnly, setPendingOnly] = useState(false);
  const [adaptingActivityId, setAdaptingActivityId] = useState<string | null>(null);
  const [selectedCell, setSelectedCell] = useState<{
    activityId: string;
    platform: SocialPlatform;
  } | null>(null);

  const arcMap = useMemo(() => new Map(storyArcs.map((a) => [a.id, a])), [storyArcs]);

  const sortedActivities = useMemo(() => {
    const ordered = [...activities].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.timeSlot.localeCompare(a.timeSlot);
    });
    if (!pendingOnly) return ordered;
    return ordered.filter((act) =>
      SOCIAL_PLATFORMS.some((platform) => act.publishing[platform].status === 'pending'),
    );
  }, [activities, pendingOnly]);

  const pendingByPlatform = useMemo(() => {
    const counts: Record<SocialPlatform, number> = {
      tiktok: 0,
      instagram: 0,
      youtube: 0,
      facebook: 0,
    };
    for (const act of activities) {
      for (const platform of SOCIAL_PLATFORMS) {
        if (act.publishing[platform].status === 'pending') {
          counts[platform] += 1;
        }
      }
    }
    return counts;
  }, [activities]);

  const activeDrawerActivity = selectedCell
    ? activities.find((a) => a.id === selectedCell.activityId)
    : undefined;

  return (
    <main className="flex-1 overflow-y-auto bg-zinc-950 p-5">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
              {t.publishing.heading}
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">{t.publishing.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              value={subTab}
              onChange={setSubTab}
              size="xs"
              options={[
                {
                  value: 'matrix',
                  label: t.publishing.tabMatrix,
                  icon: <Table2 className="h-3.5 w-3.5" />,
                },
                {
                  value: 'insights',
                  label: t.publishing.tabInsights,
                  icon: <BarChart3 className="h-3.5 w-3.5" />,
                },
              ]}
            />

            {subTab === 'matrix' && (
              <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-900 p-0.5 text-xs">
                <Button
                  size="xs"
                  variant={!pendingOnly ? 'secondary' : 'ghost'}
                  onClick={() => setPendingOnly(false)}
                  className={!pendingOnly ? 'bg-zinc-800 text-zinc-100 border-transparent' : ''}
                >
                  {t.publishing.filterAll} ({activities.length})
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => setPendingOnly(true)}
                  className={
                    pendingOnly
                      ? 'bg-amber-600 text-white hover:bg-amber-500 hover:text-white'
                      : ''
                  }
                >
                  {t.publishing.filterPendingOnly}
                </Button>
              </div>
            )}
          </div>
        </div>

        {subTab === 'insights' ? (
          <PerformanceInsightsView
            activities={activities}
            storyArcs={storyArcs}
            vaultItems={vaultItems}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SOCIAL_PLATFORMS.map((platform) => (
                <div
                  key={platform}
                  className="flex items-center justify-between rounded-lg border border-zinc-800/90 bg-zinc-900/50 px-3.5 py-2.5"
                >
                  <span className="text-xs font-medium text-zinc-200">
                    {t.publishing.platforms[platform]}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-mono-code text-[11px] font-semibold ${
                      pendingByPlatform[platform] > 0
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {pendingByPlatform[platform]} {t.publishing.statuses.pending}
                  </span>
                </div>
              ))}
            </div>

            {sortedActivities.length === 0 ? (
              <EmptyState
                icon={<Share2 className="h-7 w-7 text-zinc-600" />}
                title={t.publishing.emptyTitle}
                description={t.publishing.emptyDescription}
                className="py-16"
              />
            ) : (
              <div className="overflow-x-auto rounded-lg border border-zinc-800/90 bg-zinc-900/40">
                <table className="w-full min-w-[820px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-900/80 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                      <th className="px-4 py-3">{t.publishing.columnActivity}</th>
                      <th className="w-36 px-3 py-3">{t.publishing.columnStatus}</th>
                      {SOCIAL_PLATFORMS.map((platform) => (
                        <th key={platform} className="w-40 px-3 py-3">
                          {t.publishing.platforms[platform]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70">
                    {sortedActivities.map((activity) => {
                      const arc = activity.storyArcId
                        ? arcMap.get(activity.storyArcId)
                        : undefined;
                      const arcStyle = arc ? STORY_ARC_COLOR_STYLES[arc.color] : null;

                      return (
                        <tr key={activity.id} className="hover:bg-zinc-900/60">
                          <td className="px-4 py-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-mono-code text-[10px] text-zinc-500">
                                  {activity.date} · {activity.timeSlot}
                                </p>
                                <p className="mt-0.5 truncate text-xs font-semibold text-zinc-100">
                                  {activity.title}
                                </p>
                                {arc && arcStyle && (
                                  <span
                                    className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[9px] font-medium ${arcStyle.badge}`}
                                  >
                                    {arc.title}
                                  </span>
                                )}
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <IconButton
                                  aria-label={t.publishing.rowAiAdaptTooltip}
                                  title={t.publishing.rowAiAdaptTooltip}
                                  size="xs"
                                  variant="accent-subtle"
                                  loading={adaptingActivityId === activity.id}
                                  disabled={adaptingActivityId === activity.id}
                                  onClick={async () => {
                                    setAdaptingActivityId(activity.id);
                                    try {
                                      await autoAdaptActivityChannels(activity.id);
                                    } finally {
                                      setAdaptingActivityId(null);
                                    }
                                  }}
                                  icon={<Sparkles className="h-3.5 w-3.5" />}
                                />
                                <IconButton
                                  aria-label={t.planner.openStudio}
                                  title={t.planner.openStudio}
                                  size="xs"
                                  variant="outline"
                                  onClick={() => openActivityInStudio(activity.id)}
                                  className="border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-cyan-300"
                                  icon={<Clapperboard className="h-3.5 w-3.5" />}
                                />
                              </div>
                            </div>
                          </td>

                          <td className="px-3 py-3">
                            <span
                              className={`inline-block rounded px-2 py-0.5 text-[10px] font-medium ${
                                activity.productionStatus === 'ready'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-zinc-800 text-zinc-300'
                              }`}
                            >
                              {t.planner.productionStatuses[activity.productionStatus]}
                            </span>
                          </td>

                          {SOCIAL_PLATFORMS.map((platform) => {
                            const entry = activity.publishing[platform];
                            const hasPack = Boolean(
                              entry.hook.trim() || entry.caption.trim() || entry.hashtags.trim(),
                            );
                            const perf = entry.performance;
                            const hasMetrics = Boolean(
                              (perf?.views ?? 0) > 0 || (perf?.affiliateOrders ?? 0) > 0,
                            );

                            return (
                              <td key={platform} className="px-2.5 py-2.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedCell({ activityId: activity.id, platform })
                                  }
                                  className={`flex w-full flex-col items-start rounded-md border px-2.5 py-1.5 text-left transition-colors ${CELL_STATUS_STYLES[entry.status]}`}
                                >
                                  <div className="flex w-full items-center justify-between gap-1">
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium">
                                      <span
                                        role="button"
                                        tabIndex={0}
                                        title={t.publishing.cycleStatusTooltip}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          void updateChannelPublish(activity.id, platform, {
                                            status: NEXT_CYCLE_STATUS[entry.status],
                                          });
                                        }}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            void updateChannelPublish(activity.id, platform, {
                                              status: NEXT_CYCLE_STATUS[entry.status],
                                            });
                                          }
                                        }}
                                        className={`h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-zinc-950/60 transition-transform hover:scale-125 ${STATUS_DOT_CLASSES[entry.status]}`}
                                      />
                                      {t.publishing.statuses[entry.status]}
                                    </span>
                                    <div className="flex items-center gap-1 opacity-75">
                                      {hasPack && <FileText className="h-3 w-3" />}
                                      {entry.postUrl && <ExternalLink className="h-3 w-3" />}
                                    </div>
                                  </div>

                                  {hasMetrics && perf && (
                                    <span className="mt-0.5 truncate font-mono-code text-[9px] opacity-90">
                                      {perf.views ? `${formatCompactNumber(perf.views)} views` : ''}
                                      {perf.views && perf.affiliateOrders ? ' · ' : ''}
                                      {perf.affiliateOrders ? `${perf.affiliateOrders} ord` : ''}
                                    </span>
                                  )}

                                  {!hasMetrics &&
                                    entry.scheduledAt &&
                                    entry.status === 'scheduled' && (
                                      <span className="mt-0.5 truncate font-mono-code text-[9px] opacity-80">
                                        {entry.scheduledAt.replace('T', ' ')}
                                      </span>
                                    )}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      <ChannelContentPackDrawer
        activity={activeDrawerActivity}
        platform={selectedCell?.platform ?? null}
        onClose={() => setSelectedCell(null)}
      />
    </main>
  );
}
