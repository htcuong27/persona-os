import { SOCIAL_PLATFORMS } from '../../constants/persona';
import type {
  Activity,
  ChannelPerformance,
  PerformanceFeedbackSummary,
  SocialPlatform,
  StoryArc,
  VaultItem,
} from '../../types/models';

function safeMetric(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

function scorePerformance(perf: ChannelPerformance | undefined): number {
  if (!perf) return 0;
  return (
    safeMetric(perf.views) * 0.01 +
    safeMetric(perf.likes) * 1 +
    safeMetric(perf.comments) * 3 +
    safeMetric(perf.shares) * 5 +
    safeMetric(perf.saves) * 4 +
    safeMetric(perf.affiliateOrders) * 50
  );
}

/**
 * Pure function analyzing historical publishing metrics to produce a closed-loop
 * optimization directive injected automatically into Auto-Planner & Content Adapter.
 */
export function computePerformanceFeedback(
  activities: Activity[],
  storyArcs: StoryArc[],
  vaultItems: VaultItem[],
): PerformanceFeedbackSummary {
  const arcScores = new Map<string, number>();
  const vaultScores = new Map<string, number>();
  const platformScores: Record<SocialPlatform, number> = {
    tiktok: 0,
    instagram: 0,
    youtube: 0,
    facebook: 0,
  };
  const platformBestSlot: Partial<Record<SocialPlatform, { slot: string; score: number }>> = {};
  const scoredHooks: Array<{ hook: string; score: number }> = [];
  let totalTrackedPosts = 0;

  for (const activity of activities) {
    let activityTotalScore = 0;

    for (const platform of SOCIAL_PLATFORMS) {
      const entry = activity.publishing[platform];
      const s = scorePerformance(entry.performance);
      if (!Number.isFinite(s) || s <= 0) continue;

      totalTrackedPosts += 1;
      activityTotalScore += s;
      platformScores[platform] += s;

      if (entry.hook.trim()) {
        scoredHooks.push({ hook: entry.hook.trim(), score: s });
      }

      const slot =
        entry.scheduledAt && entry.scheduledAt.includes('T')
          ? entry.scheduledAt.slice(11, 16)
          : activity.timeSlot;
      const currentBest = platformBestSlot[platform];
      if (!currentBest || s > currentBest.score) {
        platformBestSlot[platform] = { slot, score: s };
      }
    }

    if (activityTotalScore > 0) {
      if (activity.storyArcId) {
        arcScores.set(
          activity.storyArcId,
          (arcScores.get(activity.storyArcId) ?? 0) + activityTotalScore,
        );
      }
      for (const vid of activity.attachedVaultItemIds) {
        vaultScores.set(vid, (vaultScores.get(vid) ?? 0) + activityTotalScore);
      }
    }
  }

  const arcMap = new Map(storyArcs.map((a) => [a.id, a]));
  const vaultMap = new Map(vaultItems.map((v) => [v.id, v]));

  const topArcIds = [...arcScores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([id]) => id);
  const topArcTitles = topArcIds
    .map((id) => arcMap.get(id)?.title)
    .filter((t): t is string => Boolean(t));

  const topVaultItemIds = [...vaultScores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);
  const topVaultItemNames = topVaultItemIds
    .map((id) => vaultMap.get(id)?.name)
    .filter((n): n is string => Boolean(n));

  const sortedPlatforms = SOCIAL_PLATFORMS.map((p) => ({ p, score: platformScores[p] })).sort(
    (a, b) => b.score - a.score,
  );
  const bestPlatform = sortedPlatforms[0]?.score > 0 ? sortedPlatforms[0].p : null;

  const bestTimeSlots: Partial<Record<SocialPlatform, string>> = {};
  for (const platform of SOCIAL_PLATFORMS) {
    const best = platformBestSlot[platform];
    if (best) bestTimeSlots[platform] = best.slot;
  }

  const seenHooks = new Set<string>();
  const winningHooks: string[] = [];
  for (const item of scoredHooks.sort((a, b) => b.score - a.score)) {
    const key = item.hook.trim().toLowerCase();
    if (!key || seenHooks.has(key)) continue;
    seenHooks.add(key);
    winningHooks.push(item.hook);
    if (winningHooks.length >= 3) break;
  }

  const directiveParts: string[] = [];
  if (topArcTitles.length > 0) {
    directiveParts.push(`Prioritize top-performing Story Arcs: ${topArcTitles.join(', ')}.`);
  }
  if (topVaultItemNames.length > 0) {
    directiveParts.push(`Feature high-converting Vault Items: ${topVaultItemNames.join(', ')}.`);
  }
  if (winningHooks.length > 0) {
    directiveParts.push(`Mirror proven 3s hook energy like: "${winningHooks[0]}".`);
  }
  if (bestPlatform) {
    directiveParts.push(`Optimize primary rhythm for top channel: ${bestPlatform}.`);
  }

  return {
    totalTrackedPosts,
    topArcIds,
    topArcTitles,
    topVaultItemIds,
    topVaultItemNames,
    bestPlatform,
    bestTimeSlots,
    winningHooks,
    promptDirective:
      directiveParts.length > 0
        ? directiveParts.join(' ')
        : 'No historical metrics yet — balance active Story Arcs and signature Vault assets.',
  };
}
