import { emptyStoryboard } from '../copilot/episodeContext';
import { SOCIAL_PLATFORMS } from '../../constants/persona';
import { getFinalShotTake } from '../../store/helpers';
import type {
  Activity,
  ApprovalGateItem,
  ApprovalGateKind,
  AutomationJobKind,
  AutomationRule,
  PersonaAutomationConfig,
  ProductionStatus,
  SocialPlatform,
  TeamMember,
  WorkflowStage,
} from '../../types/models';
import { getActivityWorkflowStage } from '../permissions';

export interface ActivityPipelineDecision {
  activityId: string;
  nextProductionStatus?: ProductionStatus;
  handoffToStage?: WorkflowStage;
  autoAssignMemberId?: string;
  jobsToEnqueue: Array<{
    kind: AutomationJobKind;
    shotId?: string;
    platform?: SocialPlatform;
    title: string;
    priority: number;
  }>;
  gateToCreate?: {
    gateKind: ApprovalGateKind;
    title: string;
    summary: string;
    resumeJobKind: AutomationJobKind;
  };
}

function isRuleEnabled(rules: AutomationRule[], trigger: AutomationRule['trigger']): boolean {
  const found = rules.find((r) => r.trigger === trigger);
  return found ? found.enabled : true;
}

function findAssigneeForStage(
  stage: WorkflowStage,
  teamMembers: TeamMember[],
): string | undefined {
  const roleMap: Record<WorkflowStage, TeamMember['role']> = {
    script: 'script',
    'gen-ai': 'gen-ai',
    publishing: 'publisher',
  };
  const targetRole = roleMap[stage];
  const match = teamMembers.find((m) => m.isActive && m.role === targetRole);
  return match?.id;
}

function hasChannelContentAdapted(activity: Activity): boolean {
  return SOCIAL_PLATFORMS.every(
    (p) => activity.publishing[p].hook.trim().length > 0 && activity.publishing[p].caption.trim().length > 0,
  );
}

function isPlatformDue(activity: Activity, platform: SocialPlatform, now: Date): boolean {
  const scheduledAt = activity.publishing[platform].scheduledAt?.trim();
  if (scheduledAt) {
    const parsed = Date.parse(scheduledAt);
    return Number.isFinite(parsed) && parsed <= now.getTime();
  }
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(activity.date);
  if (!dateParts) return false;
  const timeParts = /^(\d{2}):(\d{2})$/.exec(activity.timeSlot.trim());
  const hh = timeParts ? Number(timeParts[1]) : 0;
  const mm = timeParts ? Number(timeParts[2]) : 0;
  const localDue = new Date(
    Number(dateParts[1]),
    Number(dateParts[2]) - 1,
    Number(dateParts[3]),
    hh,
    mm,
  );
  return localDue.getTime() <= now.getTime();
}

/**
 * Pure deterministic Pipeline Rule Engine evaluating what automated state transitions,
 * stage handoffs, approval gates, or jobs an Activity needs right now.
 */
export function evaluateActivityPipeline(params: {
  activity: Activity;
  config: PersonaAutomationConfig;
  rules: AutomationRule[];
  teamMembers: TeamMember[];
  existingGates: ApprovalGateItem[];
  hasPendingJob: (kind: AutomationJobKind, shotId?: string, platform?: SocialPlatform) => boolean;
  hasContinuityEntryForActivity: boolean;
  webhookPublishUrlConfigured: boolean;
  now?: Date;
}): ActivityPipelineDecision {
  const {
    activity,
    config,
    rules,
    teamMembers,
    existingGates,
    hasPendingJob,
    hasContinuityEntryForActivity,
    webhookPublishUrlConfigured,
    now = new Date(),
  } = params;

  const decision: ActivityPipelineDecision = {
    activityId: activity.id,
    jobsToEnqueue: [],
  };

  if (!config.enabled) return decision;

  const currentStage = getActivityWorkflowStage(activity);
  const gatesForActivity = existingGates.filter((g) => g.activityId === activity.id);
  const hasGate = (kind: ApprovalGateKind, status: ApprovalGateItem['status']) =>
    gatesForActivity.some((g) => g.gateKind === kind && g.status === status);

  // Rule 1: Empty activity -> auto-script 4 shots
  if (
    emptyStoryboard(activity) &&
    config.autoScriptEmptyActivities &&
    isRuleEnabled(rules, 'activity_created_empty')
  ) {
    if (!hasPendingJob('auto-script-shots')) {
      decision.jobsToEnqueue.push({
        kind: 'auto-script-shots',
        title: `Auto-Script 4 Shots: ${activity.title}`,
        priority: 90,
      });
    }
    return decision;
  }

  if (activity.shots.length === 0) return decision;

  const allShotsScripted = activity.shots.every((s) => s.action.trim().length > 0);
  const shotsMissingFinalTake = activity.shots.filter((s) => !getFinalShotTake(s));
  const allShotsFinalized = shotsMissingFinalTake.length === 0;

  // Rule 2: Shots scripted, missing Final Takes -> advance to Gen AI & enqueue render (or Script Approval Gate)
  if (allShotsScripted && !allShotsFinalized && isRuleEnabled(rules, 'shots_scripted')) {
    if (activity.productionStatus === 'idea') {
      decision.nextProductionStatus = 'storyboarding';
    }

    const renderProvider = config.autoRenderVideos ? config.videoRenderProvider : config.imageRenderProvider;
    if (renderProvider === 'mock-render' || (!config.autoRenderVideos && !config.autoRenderKeyframes)) {
      return decision;
    }

    const needsScriptGate =
      config.autonomyMode === 'semi-auto' &&
      config.approvalGates.includes('script-before-render') &&
      !hasGate('script-before-render', 'approved');

    if (config.autonomyMode === 'assist') {
      return decision;
    }

    if (hasGate('script-before-render', 'rejected')) {
      return decision;
    }

    if (needsScriptGate) {
      if (!hasGate('script-before-render', 'pending')) {
        decision.gateToCreate = {
          gateKind: 'script-before-render',
          title: `Approve Script before Render: ${activity.title}`,
          summary: `${activity.shots.length} shots scripted (${activity.date} ${activity.timeSlot}). Approve to auto-render keyframes/videos.`,
          resumeJobKind: config.autoRenderVideos ? 'render-shot-video' : 'render-shot-image',
        };
      }
      return decision;
    }

    // Approved or Full-Autopilot: handoff script -> gen-ai and enqueue renders
    if (currentStage === 'script') {
      decision.handoffToStage = 'gen-ai';
      decision.autoAssignMemberId = findAssigneeForStage('gen-ai', teamMembers);
    }
    if (
      activity.productionStatus === 'idea' ||
      activity.productionStatus === 'storyboarding'
    ) {
      decision.nextProductionStatus = 'generating';
    }

    const renderKind: AutomationJobKind | null = config.autoRenderVideos
      ? 'render-shot-video'
      : config.autoRenderKeyframes
        ? 'render-shot-image'
        : null;

    if (renderKind) {
      for (const shot of shotsMissingFinalTake) {
        if (!hasPendingJob(renderKind, shot.id)) {
          decision.jobsToEnqueue.push({
            kind: renderKind,
            shotId: shot.id,
            title: `Auto-Render ${renderKind === 'render-shot-video' ? 'Video' : 'Keyframe'}: ${activity.title} · Shot ${shot.order + 1}`,
            priority: 75,
          });
        }
      }
    }
    return decision;
  }

  // Rule 3: All shots have Final Takes -> ready + memory distill + 4-channel adapt + handoff publishing
  if (allShotsFinalized && activity.outputVideo && isRuleEnabled(rules, 'all_shots_finalized')) {
    if (activity.productionStatus !== 'ready') {
      decision.nextProductionStatus = 'ready';
    }
    if (currentStage !== 'publishing') {
      decision.handoffToStage = 'publishing';
      decision.autoAssignMemberId = findAssigneeForStage('publishing', teamMembers);
    }

    if (
      config.autoDistillMemory &&
      !hasContinuityEntryForActivity &&
      !hasPendingJob('distill-continuity')
    ) {
      decision.jobsToEnqueue.push({
        kind: 'distill-continuity',
        title: `Auto-Distill Memory: ${activity.title}`,
        priority: 65,
      });
    }

    const adapted = hasChannelContentAdapted(activity);
    if (config.autoAdaptChannels && !adapted && !hasPendingJob('adapt-channel-packs')) {
      decision.jobsToEnqueue.push({
        kind: 'adapt-channel-packs',
        title: `Auto-Adapt 4 Channels: ${activity.title}`,
        priority: 70,
      });
      return decision;
    }

    // Rule 4: Ready to publish via Webhook
    if (
      adapted &&
      config.autoDispatchWebhooks &&
      webhookPublishUrlConfigured &&
      config.autonomyMode !== 'assist' &&
      isRuleEnabled(rules, 'publish_time_due')
    ) {
      const pendingPlatforms = SOCIAL_PLATFORMS.filter(
        (p) => activity.publishing[p].status === 'pending' && !activity.publishing[p].delivery && isPlatformDue(activity, p, now),
      );
      if (pendingPlatforms.length === 0) return decision;

      if (hasGate('take-before-publish', 'rejected')) {
        return decision;
      }

      const needsPublishGate =
        config.autonomyMode === 'semi-auto' &&
        config.approvalGates.includes('take-before-publish') &&
        !hasGate('take-before-publish', 'approved');

      if (needsPublishGate) {
        if (!hasGate('take-before-publish', 'pending')) {
          decision.gateToCreate = {
            gateKind: 'take-before-publish',
            title: `Approve 4-Channel Publish: ${activity.title}`,
            summary: `All ${activity.shots.length} shots finalized + 4 platform packs ready. Approve to dispatch to Webhook.`,
            resumeJobKind: 'dispatch-publish-webhook',
          };
        }
        return decision;
      }

      for (const platform of pendingPlatforms) {
        if (!hasPendingJob('dispatch-publish-webhook', undefined, platform)) {
          decision.jobsToEnqueue.push({
            kind: 'dispatch-publish-webhook',
            platform,
            title: `Auto-Publish (${platform}): ${activity.title}`,
            priority: 60,
          });
        }
      }
    }
  }

  return decision;
}
