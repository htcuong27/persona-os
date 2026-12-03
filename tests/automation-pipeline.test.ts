import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ApprovalGateItem } from '../src/types/models';
import { createDefaultAutomationRules } from '../src/utils/automation/defaults';
import { evaluateActivityPipeline } from '../src/utils/automation/pipelineRuleEngine';
import { makeShot, makePublishingMap, makeActivity, makeFinalTake, makeConfig } from './fixtures';

test('pipelineRuleEngine: disabled config is a no-op and empty activity enqueues auto-script once', () => {
  const act = makeActivity();
  const rules = createDefaultAutomationRules('p1');
  const dDisabled = evaluateActivityPipeline({
    activity: act,
    config: makeConfig({ enabled: false }),
    rules,
    teamMembers: [],
    existingGates: [],
    hasPendingJob: () => false,
    hasContinuityEntryForActivity: false,
    webhookPublishUrlConfigured: true,
  });
  assert.equal(dDisabled.jobsToEnqueue.length, 0);

  const dEmpty = evaluateActivityPipeline({
    activity: act,
    config: makeConfig({ autoScriptEmptyActivities: true }),
    rules,
    teamMembers: [],
    existingGates: [],
    hasPendingJob: () => false,
    hasContinuityEntryForActivity: false,
    webhookPublishUrlConfigured: true,
  });
  assert.deepEqual(
    dEmpty.jobsToEnqueue.map((j) => j.kind),
    ['auto-script-shots'],
  );
});

test('pipelineRuleEngine: rejected gate does NOT respawn', () => {
  const act = makeActivity({ shots: [makeShot('s1')] });
  const rejectedGate: ApprovalGateItem = {
    id: 'g1',
    personaId: 'p1',
    gateKind: 'script-before-render',
    status: 'rejected',
    activityId: 'act1',
    title: 'Approve Script',
    summary: 'summary',
    previewDataJson: '{}',
    resumeJobKind: 'render-shot-image',
    createdAt: 1,
  };
  const d = evaluateActivityPipeline({
    activity: act,
    config: makeConfig({
      autonomyMode: 'semi-auto',
      approvalGates: ['script-before-render'],
    }),
    rules: createDefaultAutomationRules('p1'),
    teamMembers: [],
    existingGates: [rejectedGate],
    hasPendingJob: () => false,
    hasContinuityEntryForActivity: false,
    webhookPublishUrlConfigured: true,
  });
  assert.equal(d.gateToCreate, undefined);
  assert.equal(d.jobsToEnqueue.length, 0);
});

test('pipelineRuleEngine: future episode (2099-01-01) NOT dispatched, due episode IS dispatched', () => {
  const take = makeFinalTake();
  const baseShots = [makeShot('s1', { takes: [take], selectedTake: take })];
  const cfg = makeConfig({
    autonomyMode: 'full-autopilot',
    autoDispatchWebhooks: true,
    autoAdaptChannels: true,
    autoDistillMemory: false,
  });
  const rules = createDefaultAutomationRules('p1');
  const now = new Date('2026-12-01T12:00:00Z');

  const futureAct = makeActivity({
    date: '2099-01-01',
    timeSlot: '19:00',
    shots: baseShots,
    outputVideo: { relativePath: 'episode.mp4', fileName: 'episode.mp4' },
    productionStatus: 'ready',
    workflowStage: 'publishing',
    publishing: makePublishingMap({ hook: 'Hook', caption: 'Cap' }),
  });
  const dFuture = evaluateActivityPipeline({
    activity: futureAct,
    config: cfg,
    rules,
    teamMembers: [],
    existingGates: [],
    hasPendingJob: () => false,
    hasContinuityEntryForActivity: true,
    webhookPublishUrlConfigured: true,
    now,
  });
  assert.equal(
    dFuture.jobsToEnqueue.filter((j) => j.kind === 'dispatch-publish-webhook').length,
    0,
  );

  const dueAct = makeActivity({
    date: '2026-11-30',
    timeSlot: '08:00',
    shots: baseShots,
    outputVideo: { relativePath: 'episode.mp4', fileName: 'episode.mp4' },
    productionStatus: 'ready',
    workflowStage: 'publishing',
    publishing: makePublishingMap({
      hook: 'Hook',
      caption: 'Cap',
      scheduledAt: '2026-11-30T08:00:00Z',
    }),
  });
  const dDue = evaluateActivityPipeline({
    activity: dueAct,
    config: cfg,
    rules,
    teamMembers: [],
    existingGates: [],
    hasPendingJob: () => false,
    hasContinuityEntryForActivity: true,
    webhookPublishUrlConfigured: true,
    now,
  });
  assert.equal(
    dDue.jobsToEnqueue.filter((j) => j.kind === 'dispatch-publish-webhook').length,
    4,
  );
});

test('pipelineRuleEngine: completed episode video moves activity to ready and hands off to publishing', () => {
  const take = makeFinalTake();
  const act = makeActivity({
    shots: [makeShot('s1', { takes: [take] })],
    outputVideo: { relativePath: 'episode.mp4', fileName: 'episode.mp4' },
    productionStatus: 'generating',
    workflowStage: 'gen-ai',
  });
  const d = evaluateActivityPipeline({
    activity: act,
    config: makeConfig({ autonomyMode: 'full-autopilot' }),
    rules: createDefaultAutomationRules('p1'),
    teamMembers: [],
    existingGates: [],
    hasPendingJob: () => false,
    hasContinuityEntryForActivity: false,
    webhookPublishUrlConfigured: false,
  });
  assert.equal(d.nextProductionStatus, 'ready');
  assert.equal(d.handoffToStage, 'publishing');
});

test('pipelineRuleEngine: final shot without episode video cannot complete production', () => {
  const activity = makeActivity({ shots: [makeShot('s1', { takes: [makeFinalTake()] })], productionStatus: 'generating' });
  const decision = evaluateActivityPipeline({ activity, config: makeConfig({ autonomyMode: 'full-autopilot' }), rules: createDefaultAutomationRules('p1'), teamMembers: [], existingGates: [], hasPendingJob: () => false, hasContinuityEntryForActivity: false, webhookPublishUrlConfigured: false });
  assert.notEqual(decision.nextProductionStatus, 'ready');
  assert.notEqual(decision.handoffToStage, 'publishing');
});
