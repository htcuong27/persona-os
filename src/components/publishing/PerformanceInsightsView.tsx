import { useMemo, useState } from 'react';
import { BarChart3, Eye, GitBranch, Heart, Package, ShoppingBag } from 'lucide-react';
import { SOCIAL_PLATFORMS, STORY_ARC_COLOR_STYLES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, StoryArc, VaultItem, VaultItemType } from '../../types/models';
import { formatCompactNumber } from '../../utils/format';

interface PerformanceInsightsViewProps {
  activities: Activity[];
  storyArcs: StoryArc[];
  vaultItems: VaultItem[];
}

interface AggregatedMetric {
  id: string;
  label: string;
  sublabel?: string;
  episodes: number;
  views: number;
  engagement: number;
  orders: number;
}

function getActivityTotals(activity: Activity): {
  views: number;
  engagement: number;
  orders: number;
  publishedChannels: number;
} {
  let views = 0;
  let engagement = 0;
  let orders = 0;
  let publishedChannels = 0;

  for (const platform of SOCIAL_PLATFORMS) {
    const entry = activity.publishing[platform];
    if (entry.status === 'published') publishedChannels += 1;
    const perf = entry.performance;
    if (!perf) continue;
    views += perf.views ?? 0;
    engagement +=
      (perf.likes ?? 0) + (perf.comments ?? 0) + (perf.shares ?? 0) + (perf.saves ?? 0);
    orders += perf.affiliateOrders ?? 0;
  }

  return { views, engagement, orders, publishedChannels };
}

export function PerformanceInsightsView({
  activities,
  storyArcs,
  vaultItems,
}: PerformanceInsightsViewProps) {
  const { t } = useTranslation();
  const [vaultTypeFilter, setVaultTypeFilter] = useState<'all' | VaultItemType>('all');

  const summary = useMemo(() => {
    let totalViews = 0;
    let totalEngagement = 0;
    let totalOrders = 0;
    let totalPublished = 0;

    for (const act of activities) {
      const stats = getActivityTotals(act);
      totalViews += stats.views;
      totalEngagement += stats.engagement;
      totalOrders += stats.orders;
      totalPublished += stats.publishedChannels;
    }

    return { totalViews, totalEngagement, totalOrders, totalPublished };
  }, [activities]);

  const arcBreakdown = useMemo(() => {
    const map = new Map<string, AggregatedMetric>();
    for (const arc of storyArcs) {
      map.set(arc.id, {
        id: arc.id,
        label: arc.title,
        episodes: 0,
        views: 0,
        engagement: 0,
        orders: 0,
      });
    }

    for (const act of activities) {
      if (!act.storyArcId) continue;
      const bucket = map.get(act.storyArcId);
      if (!bucket) continue;
      const stats = getActivityTotals(act);
      bucket.episodes += 1;
      bucket.views += stats.views;
      bucket.engagement += stats.engagement;
      bucket.orders += stats.orders;
    }

    return Array.from(map.values())
      .filter((b) => b.episodes > 0)
      .sort((a, b) => b.views - a.views);
  }, [activities, storyArcs]);

  const vaultBreakdown = useMemo(() => {
    const itemMap = new Map(vaultItems.map((item) => [item.id, item]));
    const statsMap = new Map<string, AggregatedMetric>();

    for (const act of activities) {
      const stats = getActivityTotals(act);
      if (stats.views === 0 && stats.engagement === 0 && stats.orders === 0) continue;

      const uniqueIds = new Set(act.attachedVaultItemIds);
      for (const itemId of uniqueIds) {
        const item = itemMap.get(itemId);
        if (!item) continue;
        if (vaultTypeFilter !== 'all' && item.type !== vaultTypeFilter) continue;

        const bucket = statsMap.get(item.id) ?? {
          id: item.id,
          label: item.name,
          sublabel: t.vault.typeShortLabels[item.type],
          episodes: 0,
          views: 0,
          engagement: 0,
          orders: 0,
        };
        bucket.episodes += 1;
        bucket.views += stats.views;
        bucket.engagement += stats.engagement;
        bucket.orders += stats.orders;
        statsMap.set(item.id, bucket);
      }
    }

    return Array.from(statsMap.values()).sort((a, b) => b.views - a.views);
  }, [activities, vaultItems, vaultTypeFilter, t.vault.typeShortLabels]);

  const performanceNotes = useMemo(() => {
    const notes: Array<{
      id: string;
      date: string;
      activityTitle: string;
      platformLabel: string;
      views?: number;
      orders?: number;
      revenueNote?: string;
      notes: string;
    }> = [];

    for (const act of activities) {
      for (const platform of SOCIAL_PLATFORMS) {
        const perf = act.publishing[platform].performance;
        if (!perf?.notes?.trim() && !perf?.revenueNote?.trim()) continue;
        notes.push({
          id: `${act.id}-${platform}`,
          date: act.date,
          activityTitle: act.title,
          platformLabel: t.publishing.platforms[platform],
          views: perf.views,
          orders: perf.affiliateOrders,
          revenueNote: perf.revenueNote,
          notes: perf.notes?.trim() ?? '',
        });
      }
    }
    return notes.sort((a, b) => b.date.localeCompare(a.date));
  }, [activities, t.publishing.platforms]);

  const arcMap = useMemo(() => new Map(storyArcs.map((a) => [a.id, a])), [storyArcs]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-zinc-800/90 bg-zinc-900/55 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t.publishing.perfTotalViews}</span>
            <Eye className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 font-mono-code text-2xl font-semibold text-zinc-100">
            {formatCompactNumber(summary.totalViews)}
          </p>
        </div>

        <div className="rounded-lg border border-zinc-800/90 bg-zinc-900/55 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t.publishing.perfTotalEngagement}</span>
            <Heart className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2 font-mono-code text-2xl font-semibold text-zinc-100">
            {formatCompactNumber(summary.totalEngagement)}
          </p>
        </div>

        <div className="rounded-lg border border-zinc-800/90 bg-zinc-900/55 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t.publishing.perfTotalOrders}</span>
            <ShoppingBag className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono-code text-2xl font-semibold text-emerald-300">
            {formatCompactNumber(summary.totalOrders)}
          </p>
        </div>

        <div className="rounded-lg border border-zinc-800/90 bg-zinc-900/55 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t.publishing.perfPublishedPosts}</span>
            <BarChart3 className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 font-mono-code text-2xl font-semibold text-zinc-100">
            {summary.totalPublished}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-lg border border-zinc-800/90 bg-zinc-900/45 p-4">
          <h2 className="mb-3 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            <GitBranch className="h-3.5 w-3.5 text-cyan-400" />
            {t.publishing.perfByArcHeading}
          </h2>

          {arcBreakdown.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">{t.publishing.perfNoDataHint}</p>
          ) : (
            <div className="space-y-2">
              {arcBreakdown.map((row) => {
                const arc = arcMap.get(row.id);
                const dot = arc ? STORY_ARC_COLOR_STYLES[arc.color].dot : 'bg-cyan-400';
                return (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-zinc-800/80 bg-zinc-950/70 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
                        <p className="truncate text-xs font-semibold text-zinc-100">{row.label}</p>
                      </div>
                      <p className="mt-0.5 font-mono-code text-[10px] text-zinc-500">
                        {t.publishing.perfEpisodesCount(row.episodes)} · Avg{' '}
                        {formatCompactNumber(row.views / Math.max(1, row.episodes))}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 font-mono-code text-[11px]">
                      <span className="text-cyan-300">{formatCompactNumber(row.views)} views</span>
                      <span className="text-emerald-300">{row.orders} ord</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-zinc-800/90 bg-zinc-900/45 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-300 uppercase">
              <Package className="h-3.5 w-3.5 text-amber-400" />
              {t.publishing.perfByVaultHeading}
            </h2>

            <div className="inline-flex rounded border border-zinc-800 bg-zinc-950 p-0.5 text-[10px]">
              {(['all', 'wardrobe', 'location', 'prop'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setVaultTypeFilter(type)}
                  className={`rounded px-2 py-0.5 font-medium ${
                    vaultTypeFilter === type
                      ? 'bg-cyan-500 font-semibold text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {type === 'all' ? t.common.all : t.vault.typeShortLabels[type]}
                </button>
              ))}
            </div>
          </div>

          {vaultBreakdown.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">{t.publishing.perfNoDataHint}</p>
          ) : (
            <div className="space-y-2">
              {vaultBreakdown.map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-zinc-800/80 bg-zinc-950/70 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {row.sublabel && (
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[9px] text-zinc-400">
                          {row.sublabel}
                        </span>
                      )}
                      <p className="truncate text-xs font-semibold text-zinc-100">{row.label}</p>
                    </div>
                    <p className="mt-0.5 font-mono-code text-[10px] text-zinc-500">
                      {t.publishing.perfEpisodesCount(row.episodes)} ·{' '}
                      {formatCompactNumber(row.engagement)} eng
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 font-mono-code text-[11px]">
                    <span className="text-cyan-300">{formatCompactNumber(row.views)} views</span>
                    <span className="text-emerald-300">{row.orders} ord</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {performanceNotes.length > 0 && (
        <section className="rounded-lg border border-zinc-800/90 bg-zinc-900/45 p-4">
          <h2 className="mb-3 text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            {t.publishing.perfNotesFeedHeading}
          </h2>
          <div className="space-y-2">
            {performanceNotes.map((item) => (
              <div
                key={item.id}
                className="rounded-md border border-zinc-800/80 bg-zinc-950/70 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-mono-code text-zinc-500">{item.date}</span>
                    <span className="font-semibold text-zinc-100">{item.activityTitle}</span>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-cyan-300">
                      {item.platformLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono-code text-[10px]">
                    {item.views !== undefined && (
                      <span className="text-zinc-300">{formatCompactNumber(item.views)} views</span>
                    )}
                    {item.orders !== undefined && item.orders > 0 && (
                      <span className="text-emerald-300">{item.orders} ord</span>
                    )}
                    {item.revenueNote && (
                      <span className="text-amber-300">{item.revenueNote}</span>
                    )}
                  </div>
                </div>
                {item.notes && (
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">{item.notes}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
