import { persona, vaultItems } from './fixtures';
import { autoScriptActivityShots, planRollingHorizon } from '../src/utils/automation/autopilotPlanner';
import { computePerformanceFeedback } from '../src/utils/automation/feedbackAnalyzer';
import { generateAdaptedChannelPacks } from '../src/utils/automation/channelAdapterService';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ApprovalGateItem, CopilotSettings } from '../src/types/models';
import { createDefaultAutomationRules } from '../src/utils/automation/defaults';
import { generatePersonaGenesisBlueprint } from '../src/utils/automation/genesisService';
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
  const evaluateDue = () => evaluateActivityPipeline({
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
    evaluateDue().jobsToEnqueue.filter((j) => j.kind === 'dispatch-publish-webhook').length,
    4,
  );
  dueAct.publishing.tiktok.delivery = 'unknown';
  dueAct.publishing.facebook.delivery = 'accepted';
  dueAct.publishing.instagram.delivery = 'cloud';
  dueAct.publishing.youtube.delivery = 'failed';
  assert.equal(evaluateDue().jobsToEnqueue.some((j) => j.kind === 'dispatch-publish-webhook'), false);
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

test('genesisService: offline-heuristic succeeds without fallbackReason and missing API key falls back gracefully', async () => {
  const offlineSettings: CopilotSettings = {
    provider: 'offline-heuristic',
    apiKey: '',
    model: '',
  };
  const offlineRes = await generatePersonaGenesisBlueprint('Minimalist coffee creator in Saigon', offlineSettings);
  assert.equal(offlineRes.usedFallback, true);
  assert.equal(offlineRes.fallbackReason, undefined);
  assert.ok(offlineRes.blueprint.name.length > 0);
  assert.ok(offlineRes.blueprint.starterVaultItems.length > 0);

  const missingKeySettings: CopilotSettings = {
    provider: 'gemini',
    apiKey: '',
    model: 'gemini-3.5-flash-lite',
  };
  const missingKeyRes = await generatePersonaGenesisBlueprint('Minimalist tech creator in Saigon', missingKeySettings);
  assert.equal(missingKeyRes.usedFallback, true);
  assert.ok(missingKeyRes.fallbackReason && missingKeyRes.fallbackReason.includes('Missing Gemini API key'));
  assert.ok(missingKeyRes.blueprint.name.length > 0);
  assert.ok(missingKeyRes.blueprint.starterRoutines.length > 0);
});

test('genesisService: external AI HTTP error and invalid JSON fall back gracefully to local heuristic', async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async () =>
      new Response('Model not found', { status: 404 })) as typeof fetch;

    const httpErrRes = await generatePersonaGenesisBlueprint('Urban fitness creator', {
      provider: 'gemini',
      apiKey: 'test-key',
      model: 'gemini-3.5-flash-lite',
    });
    assert.equal(httpErrRes.usedFallback, true);
    assert.ok(httpErrRes.fallbackReason && httpErrRes.fallbackReason.includes('404'));
    assert.ok(httpErrRes.blueprint.starterVaultItems.length > 0);

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'not valid json {{{' }] } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    const badJsonRes = await generatePersonaGenesisBlueprint('Urban fitness creator', {
      provider: 'gemini',
      apiKey: 'test-key',
      model: 'gemini-3.5-flash-lite',
    });
    assert.equal(badJsonRes.usedFallback, true);
    assert.ok(badJsonRes.fallbackReason && badJsonRes.fallbackReason.toLowerCase().includes('json'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Manual storyboard waits for media without an approval gate or simulated render job', () => {
  const decision = evaluateActivityPipeline({
    activity: makeActivity({ shots: [makeShot('manual', { action: 'Walking to a café', takes: [] })] }),
    config: makeConfig({ imageRenderProvider: 'mock-render', autoRenderKeyframes: true }),
    rules: createDefaultAutomationRules('p1'), teamMembers: [], existingGates: [],
    hasPendingJob: () => false, hasContinuityEntryForActivity: false, webhookPublishUrlConfigured: false,
  });
  assert.deepEqual(decision.jobsToEnqueue, []);
  assert.equal(decision.gateToCreate, undefined);
  assert.notEqual(decision.nextProductionStatus, 'generating');
});

test('incomplete AI drafts re-enter auto-script and partial channel packs identify templates', async () => {
  const original = globalThis.fetch;
  const activity = makeActivity();
  const input = {
    persona, vaultItems, activity, activities: [], storyArcs: [], continuityEntries: [],
    feedback: computePerformanceFeedback([], [], vaultItems),
    copilotSettings: { provider: 'gemini' as const, model: 'test', apiKey: 'fake' },
  };
  const shots = ['hook', 'body', 'twist', 'cta'].map((role) => ({ role, action: role }));
  let calls = 0;
  try {
    globalThis.fetch = async () => {
      calls++;
      const text = JSON.stringify(calls === 4
        ? { tiktok: { hook: 'a', caption: 'b', hashtags: '#c' }, instagram: { hook: 'x' } }
        : { suggestions: [{ title: 'Demo', shots: shots.slice(0, calls < 3 ? 3 : 4) }] });
      return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
    };
    const plan = await planRollingHorizon({
      ...input, lookaheadDays: 1, autoApplyRoutines: false, existingActivities: [], routineTemplates: [],
    });
    assert.deepEqual(plan.aiActivitiesToCreate[0].shots, []);
    const scripted = await autoScriptActivityShots(input);
    assert.deepEqual(scripted.shots.map(s => s.role), shots.map(s => s.role));
    const result = await generateAdaptedChannelPacks({
      ...input, preferredTimes: { facebook: '09:00', tiktok: '09:00', instagram: '09:00', youtube: '09:00' },
    });
    assert.equal(result.usedFallback, true);
    assert.equal(result.packs.tiktok.caption, 'b');
    assert.deepEqual(result.fallbackPlatforms.sort(), ['facebook', 'instagram', 'youtube']);
  } finally {
    globalThis.fetch = original;
  }
});
