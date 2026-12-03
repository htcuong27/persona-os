import { test } from 'node:test';
import assert from 'node:assert/strict';
import type {
  Activity,
  ActivityShot,
  ApprovalGateItem,
  ChannelPublishEntry,
  CompilerTarget,
  IdentityDNA,
  Persona,
  PersonaAutomationConfig,
  PersonaOSExportPayload,
  SavedTake,
  SocialPlatform,
  VaultItem,
} from '../src/types/models';
import {
  buildPath,
  buildWorkspacePathFromState,
  normalizePathname,
  parseLocation,
} from '../src/router/routes';
import { COMPILER_METADATA, compileShotPrompt } from '../src/utils/compilers';
import {
  buildPath,
  buildWorkspacePathFromState,
  normalizePathname,
  parseLocation,
  type WorkspaceRouteState,
} from '../src/router/routes';
import { preparePersonaImportFromPayload } from '../src/utils/exportImport';
import { isPersonaOSExportPayload } from '../src/utils/exportImport/validators';
import {
  addDaysToDateKey,
  createDefaultAutomationConfig,
  createDefaultAutomationRules,
  createDefaultAutomationSecrets,
  createDefaultWebhookBridge,
  getTodayDateKey,
  getWeekdayFromDateKey,
} from '../src/utils/automation/defaults';
import { computePerformanceFeedback } from '../src/utils/automation/feedbackAnalyzer';
import { distillActivityContinuity } from '../src/utils/automation/memoryDistiller';
import { evaluateActivityPipeline } from '../src/utils/automation/pipelineRuleEngine';
import {
  computePipelineBlockers,
  evaluateRuntimeChecks,
  parseRuntimeHealthPayload,
} from '../src/utils/automation/runtimeDiagnostics';
import { buildOfflineHeuristicSuggestions } from '../src/utils/copilot/heuristic';
import {
  areCopilotSettingsEqual,
  getProviderCredentials,
  mergeCopilotSettingsPatch,
  normalizeCopilotSettings,
  switchCopilotProvider,
} from '../src/utils/copilot/settings';
import {
  buildReferenceBoardSlots,
  validateShotForImageWebhook,
  validateShotForVideoWebhook,
} from '../src/utils/referenceBoard';
import {
  canRoleOperateStage,
  getActivityWorkflowStage,
  getRolePermissions,
} from '../src/utils/permissions';
import {
  safeDecodeURIComponent,
  timingSafeEqual,
  validateOutboundUrl,
} from '../worker/security';

const identity: IdentityDNA = {
  ageRange: '24',
  faceAndHair: 'oval face, long wavy black hair',
  bodyAndBuild: 'slim athletic build',
  voiceAndPacing: 'warm, upbeat cadence',
  personality: 'warm & witty',
  catchphrases: 'Chill thoi!',
  filmingStyle: 'handheld 9:16 lifestyle vlog',
};

const persona: Persona = {
  id: 'p1',
  name: 'Linh AI',
  niche: 'Lifestyle',
  bio: 'Coffee lover',
  identity,
  defaultCharacterSheetIds: ['v_char'],
  defaultImageCompiler: 'flux',
  defaultVideoCompiler: 'kling-3.0',
  createdAt: 1,
  updatedAt: 1,
};

const vaultItems: VaultItem[] = [
  {
    id: 'v_char',
    personaId: 'p1',
    type: 'character-sheet',
    name: 'Linh Front',
    promptDescription: 'young Vietnamese woman portrait',
    version: 1,
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: 'v_out',
    personaId: 'p1',
    type: 'wardrobe',
    name: 'Cream Trench',
    promptDescription: 'tailored cream trench coat',
    version: 1,
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: 'v_loc',
    personaId: 'p1',
    type: 'location',
    name: 'Saigon Cafe',
    promptDescription: 'sunlit minimalist cafe',
    version: 1,
    createdAt: 1,
    updatedAt: 1,
  },
];

function makeShot(id: string, overrides: Partial<ActivityShot> = {}): ActivityShot {
  return {
    id,
    order: 0,
    role: 'hook',
    title: 'Shot 1',
    durationSec: 5,
    keyframeImageId: undefined,
    characterSheetIds: ['v_char'],
    vaultItemIds: ['v_out', 'v_loc'],
    cameraAngle: 'close-up',
    cameraMotion: 'dolly-in',
    lighting: 'natural-daylight',
    action: 'sips iced latte and smiles at camera',
    audioDialogue: 'Morning Saigon!',
    promptOverrides: {},
    takes: [],
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

function makePubEntry(overrides: Partial<ChannelPublishEntry> = {}): ChannelPublishEntry {
  return {
    status: 'pending',
    hook: '',
    caption: '',
    hashtags: '',
    ...overrides,
  };
}

function makePublishingMap(
  overrides: Partial<ChannelPublishEntry> = {},
): Record<SocialPlatform, ChannelPublishEntry> {
  return {
    tiktok: makePubEntry(overrides),
    instagram: makePubEntry(overrides),
    youtube: makePubEntry(overrides),
    facebook: makePubEntry(overrides),
  };
}

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: 'act1',
    personaId: 'p1',
    date: '2026-12-01',
    timeSlot: '08:00',
    title: 'Morning Coffee',
    summary: 'Starts the day',
    workflowStage: 'script',
    productionStatus: 'idea',
    aspectRatio: '9:16',
    attachedVaultItemIds: ['v_out', 'v_loc'],
    continuityNote: '',
    shots: [],
    publishing: makePublishingMap(),
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

function makeFinalTake(): SavedTake {
  return {
    id: 'take_1',
    isFinal: true,
    savedAt: 1,
    mode: 'image',
    target: 'flux',
    promptText: 'prompt text',
    snapshot: {
      capturedAt: 1,
      personaName: persona.name,
      identity,
      usedVaultItems: [],
    },
  };
}

function makeConfig(overrides: Partial<PersonaAutomationConfig> = {}): PersonaAutomationConfig {
  return {
    ...createDefaultAutomationConfig('p1'),
    enabled: true,
    ...overrides,
  };
}

// 1. Dual Prompt Compilers
test('all 7 dual prompt compilers produce non-empty prompts with shot action', () => {
  const targets = Object.keys(COMPILER_METADATA) as CompilerTarget[];
  assert.equal(targets.length, 7);
  const shot = makeShot('s1');
  for (const target of targets) {
    const out = compileShotPrompt(target, {
      personaName: persona.name,
      identity,
      shot,
      resolvedVaultItems: vaultItems,
      aspectRatio: '9:16',
    });
    assert.ok(out.prompt.length > 20, `${target} prompt too short`);
    assert.ok(out.prompt.includes('iced latte'), `${target} missing shot action`);
    assert.equal(out.target, target);
  }
});

// 2. Export/Import v1-v4 validators & ID remapping
test('exportImport validator accepts v1..v4, rejects v5, and rejects malformed v4 automation fields', () => {
  const activity = makeActivity({ shots: [makeShot('s1')], productionStatus: 'storyboarding' });
  const base = {
    exportedAt: '2026-12-01T00:00:00Z',
    app: 'PersonaOS',
    persona,
    vaultItems,
    activities: [activity],
    media: [],
  };
  assert.equal(isPersonaOSExportPayload({ ...base, schemaVersion: 1 }), true);
  assert.equal(isPersonaOSExportPayload({ ...base, schemaVersion: 3 }), true);
  assert.equal(isPersonaOSExportPayload({ ...base, schemaVersion: 4 }), true);
  assert.equal(isPersonaOSExportPayload({ ...base, schemaVersion: 5 }), false);

  assert.equal(
    isPersonaOSExportPayload({
      ...base,
      schemaVersion: 4,
      automationConfig: { enabled: true },
    }),
    false,
  );
  assert.equal(
    isPersonaOSExportPayload({
      ...base,
      schemaVersion: 4,
      automationRules: 'not-an-array',
    }),
    false,
  );
  assert.equal(
    isPersonaOSExportPayload({
      ...base,
      schemaVersion: 4,
      webhookBridge: { outboundPublishUrl: 'https://example.com' },
    }),
    false,
  );
});

test('exportImport remaps IDs cleanly on valid v4 bundle', async () => {
  const activity = makeActivity({ shots: [makeShot('s1')], productionStatus: 'storyboarding' });
  const validV4: PersonaOSExportPayload = {
    schemaVersion: 4,
    exportedAt: '2026-12-01T00:00:00Z',
    app: 'PersonaOS',
    persona,
    vaultItems,
    activities: [activity],
    storyArcs: [
      {
        id: 'arc1',
        personaId: 'p1',
        title: 'Arc',
        description: 'd',
        color: 'indigo',
        status: 'active',
        createdAt: 1,
        updatedAt: 1,
      },
    ],
    automationConfig: createDefaultAutomationConfig('p1'),
    automationRules: createDefaultAutomationRules('p1'),
    webhookBridge: {
      personaId: 'p1',
      outboundPublishUrl: 'https://hook.test/publish',
      outboundRenderUrl: '',
      enabledPlatforms: ['tiktok'],
      autoRetryCount: 2,
      updatedAt: 1,
    },
    media: [],
  };
  const bundle = await preparePersonaImportFromPayload(validV4);
  assert.notEqual(bundle.persona.id, 'p1');
  assert.equal(bundle.automationConfig?.personaId, bundle.persona.id);
  assert.equal(bundle.webhookBridge?.personaId, bundle.persona.id);
  assert.equal(bundle.automationRules?.[0].personaId, bundle.persona.id);
  assert.notEqual(bundle.automationRules?.[0].id, validV4.automationRules?.[0].id);
  assert.equal(bundle.vaultItems[0].personaId, bundle.persona.id);
  assert.notEqual(bundle.vaultItems[0].id, 'v_char');
});

// 3. Pipeline Rule Engine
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

// 4. Feedback Analyzer
test('feedbackAnalyzer: handles empty history, ignores NaN/negative metrics, and deduplicates winningHooks', () => {
  const empty = computePerformanceFeedback([], [], []);
  assert.equal(empty.bestPlatform, null);
  assert.equal(empty.totalTrackedPosts, 0);

  const invalidAct = makeActivity({
    publishing: makePublishingMap({
      hook: 'Bad metrics',
      performance: { views: Number.NaN, likes: -10 },
    }),
  });
  const invalidRes = computePerformanceFeedback([invalidAct], [], []);
  assert.equal(invalidRes.totalTrackedPosts, 0);

  const dupHookAct = makeActivity({
    publishing: makePublishingMap({
      hook: 'Same Hook',
      performance: { likes: 25 },
    }),
  });
  const dupRes = computePerformanceFeedback([dupHookAct], [], []);
  assert.deepEqual(dupRes.winningHooks, ['Same Hook']);
});

// 5. Date helpers
test('date helpers handle rollover, leap year, weekday, and invalid input fallback', () => {
  assert.equal(addDaysToDateKey('2026-12-31', 1), '2027-01-01');
  assert.equal(addDaysToDateKey('2028-02-28', 1), '2028-02-29');
  assert.equal(addDaysToDateKey('2026-03-01', -1), '2026-02-28');
  assert.equal(getWeekdayFromDateKey('2026-12-01'), 2);
  assert.equal(addDaysToDateKey('invalid-date', 0), getTodayDateKey());
});

// 6. Worker security helpers
test('worker security helpers: timingSafeEqual, validateOutboundUrl, and safeDecodeURIComponent', () => {
  assert.equal(timingSafeEqual('secret-abc', 'secret-abc'), true);
  assert.equal(timingSafeEqual('secret-abc', 'secret-abd'), false);
  assert.equal(timingSafeEqual('short', 'longer-string'), false);

  assert.equal(validateOutboundUrl('https://n8n.example.com/webhook/abc').ok, true);
  assert.equal(validateOutboundUrl('http://n8n.example.com/webhook').ok, false);
  assert.equal(validateOutboundUrl('https://localhost/hook').ok, false);
  assert.equal(validateOutboundUrl('https://127.0.0.1/hook').ok, false);
  assert.equal(validateOutboundUrl('https://10.0.0.1/hook').ok, false);
  assert.equal(validateOutboundUrl('https://169.254.169.254/latest/meta-data').ok, false);
  assert.equal(validateOutboundUrl('https://[::1]/hook').ok, false);
  assert.equal(validateOutboundUrl('https://user:pass@example.com/hook').ok, false);

  assert.equal(safeDecodeURIComponent('hello%20world'), 'hello world');
  assert.equal(safeDecodeURIComponent('%E0%A4%A'), null);
});

// 7. RBAC, memoryDistiller, and offline heuristic copilot
test('RBAC permissions, memoryDistiller, and offline heuristic copilot work as expected', () => {
  assert.equal(canRoleOperateStage('script', 'script'), true);
  assert.equal(canRoleOperateStage('script', 'publishing'), false);
  assert.equal(canRoleOperateStage('gen-ai', 'gen-ai'), true);
  assert.equal(canRoleOperateStage('publisher', 'publishing'), true);
  assert.equal(canRoleOperateStage('admin', 'publishing'), true);
  assert.equal(getRolePermissions('script').canManageTeam, false);
  assert.equal(getRolePermissions('admin').canManageTeam, true);

  const act = makeActivity({ shots: [makeShot('s1')] });
  assert.equal(getActivityWorkflowStage(act), 'script');

  const distilled = distillActivityContinuity(act, persona, vaultItems);
  assert.equal(distilled.entryTitle, 'Memory: Morning Coffee');
  assert.ok(distilled.entryContent.includes('[HOOK]'));
  assert.ok(distilled.continuityNote.includes('Cream Trench'));

  const copilotRes = buildOfflineHeuristicSuggestions('daily-plan', 'Morning espresso vlog', {
    persona,
    vaultItems,
    storyArcs: [],
    continuityEntries: [],
    activities: [act],
    selectedDate: '2026-12-01',
    language: 'vi',
  });
  assert.ok(copilotRes.suggestions.length >= 1);
  assert.ok(copilotRes.suggestions[0].shots.length >= 3);
});

test('referenceBoard slots and 2-stage GPT/Meta AI webhook hard gates enforce single R2 image + negativePrompt', () => {
  const shot = makeShot('s1', {
    characterSheetIds: [],
    action: 'Pours iced matcha latte slowly by the sunlit window',
    negativePrompt: 'blurry face, extra fingers',
  });
  const act = makeActivity({ shots: [shot] });

  const slots = buildReferenceBoardSlots(persona, act, shot, vaultItems);
  assert.ok(slots.length >= 2);
  assert.equal(slots[0].slot, '@Ref1');
  assert.equal(slots[0].item.type, 'character-sheet');
  assert.equal(slots[0].source, 'persona-default');

  // Gate 1: Image webhook requires both prompt and negativePrompt
  assert.equal(validateShotForImageWebhook('Valid prompt', '').ready, false);
  assert.deepEqual(validateShotForImageWebhook('Valid prompt', '').missing, ['negativePrompt']);
  assert.equal(validateShotForImageWebhook('Valid prompt', 'blurry, watermark').ready, true);

  // Gate 2: Video webhook blocks when R2 image is missing
  const blockedNoImage = validateShotForVideoWebhook(shot, 'Compiled video prompt', 'blurry face');
  assert.equal(blockedNoImage.ready, false);
  assert.deepEqual(blockedNoImage.missing, ['image']);

  // Gate 2: Video webhook blocks when negativePrompt is missing even if R2 image is saved
  const shotWithR2 = makeShot('s2', {
    remoteKeyframeUrl: 'https://cdn.example.com/r2/shot_s2.png',
    action: 'Smiles warmly while holding coffee cup',
    negativePrompt: '',
  });
  const blockedNoNeg = validateShotForVideoWebhook(shotWithR2, 'Compiled video prompt', '');
  assert.equal(blockedNoNeg.ready, false);
  assert.deepEqual(blockedNoNeg.missing, ['negativePrompt']);

  // Gate 2: Passes when 1 R2 image is saved AND complete script + negativePrompt exist
  const readyGate = validateShotForVideoWebhook(
    shotWithR2,
    'Compiled video prompt',
    'morphing faces, jittery camera',
  );
  assert.equal(readyGate.ready, true);
  assert.equal(readyGate.sourceImageUrl, 'https://cdn.example.com/r2/shot_s2.png');
  assert.equal(readyGate.missing.length, 0);
});

test('all 7 compilers sync @Ref1..@RefN tags with Reference Board and respect includeRefTags flag', () => {
  const shot = makeShot('s-ref', {
    action: 'Lifts iced matcha latte with a warm smile',
  });
  const act = makeActivity({ shots: [shot] });
  const slots = buildReferenceBoardSlots(persona, act, shot, vaultItems);
  const resolvedVaultItems = slots.map((s) => s.item);

  assert.ok(slots.length >= 2);
  assert.equal(slots[0].slot, '@Ref1');

  const targets = Object.keys(COMPILER_METADATA) as Array<keyof typeof COMPILER_METADATA>;
  for (const target of targets) {
    const withTags = compileShotPrompt(target, {
      personaName: persona.name,
      identity: persona.identity,
      shot,
      resolvedVaultItems,
      aspectRatio: act.aspectRatio,
      includeRefTags: true,
    });
    assert.ok(withTags.prompt.includes('@Ref1'), `expected @Ref1 in ${target} prompt`);
    assert.ok(
      withTags.hints.some((h) => h.includes('Reference Board Slots:') && h.includes('@Ref1')),
      `expected Reference Board Slots hint in ${target}`,
    );

    const withoutTags = compileShotPrompt(target, {
      personaName: persona.name,
      identity: persona.identity,
      shot,
      resolvedVaultItems,
      aspectRatio: act.aspectRatio,
      includeRefTags: false,
    });
    assert.equal(withoutTags.prompt.includes('@Ref1'), false, `expected no @Ref1 in ${target}`);
  }
});

test('runtimeDiagnostics distinguishes live, simulated, and blocked states and detects pipeline blockers', () => {
  const health = parseRuntimeHealthPayload({
    ok: true,
    runtime: 'vite-local-dev',
    copilotSecrets: { gemini: true, openai: false },
    automationSecrets: { fal: false, replicate: false },
  });
  assert.ok(health);
  assert.equal(health.runtime, 'vite-local-dev');

  const checks = evaluateRuntimeChecks({
    health,
    config: makeConfig({ imageRenderProvider: 'fal-ai', videoRenderProvider: 'gemini-media' }),
    copilotSettings: { provider: 'gemini', apiKey: '', model: 'gemini-2.5-flash' },
    secrets: createDefaultAutomationSecrets(),
    webhookBridge: createDefaultWebhookBridge('p1'),
  });
  const byId = new Map(checks.map((c) => [c.id, c]));
  assert.equal(byId.get('backend')?.status, 'ready');
  assert.equal(byId.get('copilot')?.status, 'ready');
  assert.equal(byId.get('img')?.status, 'blocked');
  assert.equal(byId.get('img')?.detailKey, 'renderMissingKey');
  assert.equal(byId.get('vid')?.status, 'blocked');
  assert.equal(byId.get('vid')?.detailKey, 'renderVideoUnsupported');
  assert.equal(byId.get('publish')?.status, 'blocked');

  const blockers = computePipelineBlockers(
    [makeActivity({ id: 'act-no-vid', shots: [makeShot('s1', { takes: [makeFinalTake()] })] })],
    [
      {
        id: 'g1',
        personaId: 'p1',
        gateKind: 'script-before-render',
        status: 'pending',
        activityId: 'act-no-vid',
        title: 'Approve',
        summary: 'Wait',
        createdAt: 1,
      },
    ],
    [
      {
        id: 'j1',
        personaId: 'p1',
        kind: 'render-shot-image',
        status: 'failed',
        priority: 90,
        title: 'Render Shot 1',
        attempts: 1,
        errorMessage: 'Missing FAL_API_KEY',
        createdAt: 1,
        updatedAt: 1,
      },
    ],
  );
  assert.equal(blockers.pendingGates, 1);
  assert.equal(blockers.missingOutputCount, 1);
  assert.equal(blockers.firstMissingOutputId, 'act-no-vid');
  assert.equal(blockers.failedCount, 1);
  assert.equal(blockers.latestFailedMessage, 'Missing FAL_API_KEY');
});

test('CopilotSettings: switching providers isolates API keys & models without leaking old keys', () => {
  const initial = normalizeCopilotSettings({
    provider: 'gemini',
    apiKey: 'AIza-gemini-key',
    model: 'gemini-2.5-flash',
  });

  // Switch from Gemini to OpenAI-compatible: must NOT keep Gemini key
  const switchedToOpenAI = switchCopilotProvider(initial, 'openai-compatible');
  assert.equal(switchedToOpenAI.provider, 'openai-compatible');
  assert.equal(switchedToOpenAI.apiKey, '');
  assert.equal(switchedToOpenAI.model, 'gpt-4o-mini');
  assert.equal(switchedToOpenAI.baseUrl, 'https://api.openai.com/v1');

  // Enter OpenAI key & confirm save (trim)
  const savedOpenAI = mergeCopilotSettingsPatch(
    switchedToOpenAI,
    { apiKey: '  sk-openai-key  ', model: 'gpt-4.1-mini' },
    { trim: true },
  );
  assert.equal(savedOpenAI.apiKey, 'sk-openai-key');
  assert.equal(savedOpenAI.model, 'gpt-4.1-mini');

  // Switch back to Gemini: restores Gemini key, does NOT leak OpenAI key
  const backToGemini = switchCopilotProvider(savedOpenAI, 'gemini');
  assert.equal(backToGemini.provider, 'gemini');
  assert.equal(backToGemini.apiKey, 'AIza-gemini-key');
  assert.equal(backToGemini.model, 'gemini-2.5-flash');
  assert.equal(getProviderCredentials(backToGemini, 'openai-compatible').apiKey, 'sk-openai-key');

  // Switch to offline-heuristic: active apiKey is cleared
  const offline = switchCopilotProvider(backToGemini, 'offline-heuristic');
  assert.equal(offline.provider, 'offline-heuristic');
  assert.equal(offline.apiKey, '');

  // Equality check detects unsaved changes & ignores whitespace differences
  assert.equal(
    areCopilotSettingsEqual(
      savedOpenAI,
      mergeCopilotSettingsPatch(savedOpenAI, { apiKey: ' sk-openai-key ' }),
    ),
    true,
  );
  assert.equal(areCopilotSettingsEqual(savedOpenAI, backToGemini), false);
});

test('Client router: parseLocation, buildPath, and buildWorkspacePathFromState handle all routes and edge cases', () => {
  assert.equal(normalizePathname(''), '/');
  assert.equal(normalizePathname('/planner///'), '/planner');
  assert.equal(normalizePathname('vault/memory/'), '/vault/memory');

  // Root & OAuth error preservation
  const rootWithError = parseLocation('/', '?auth_error=access_denied&settings=ai-keys');
  assert.deepEqual(rootWithError, {
    route: { kind: 'root' },
    settingsSection: 'ai-keys',
    authError: 'access_denied',
  });

  // Vault & legacy /memory alias
  assert.deepEqual(parseLocation('/vault').route, { kind: 'vault', subTab: 'assets' });
  assert.deepEqual(parseLocation('/vault/assets').route, { kind: 'vault', subTab: 'assets' });
  assert.deepEqual(parseLocation('/vault/memory').route, { kind: 'vault', subTab: 'memory' });
  assert.deepEqual(parseLocation('/memory').route, { kind: 'vault', subTab: 'memory' });

  // Planner view & date validation
  assert.deepEqual(parseLocation('/planner/week', '?date=2026-12-05').route, {
    kind: 'planner',
    viewMode: 'week',
    date: '2026-12-05',
  });
  assert.deepEqual(parseLocation('/planner', '?date=invalid-date').route, {
    kind: 'planner',
    date: undefined,
  });
  assert.equal(parseLocation('/planner/unknown-view').route.kind, 'not-found');

  // Studio activity, shot, and reference board
  assert.deepEqual(parseLocation('/studio').route, {
    kind: 'studio',
    surface: 'storyboard',
    shotId: undefined,
  });
  assert.deepEqual(parseLocation('/studio/board').route, {
    kind: 'studio',
    surface: 'board',
    shotId: undefined,
  });
  assert.deepEqual(parseLocation('/studio/act_123/board', '?shot=shot_2&settings=webhooks'), {
    route: {
      kind: 'studio',
      activityId: 'act_123',
      surface: 'board',
      shotId: 'shot_2',
    },
    settingsSection: 'webhooks',
    authError: undefined,
  });

  // Automation sub-tabs & unknown routes -> 404
  assert.deepEqual(parseLocation('/automation').route, { kind: 'automation', subTab: 'control' });
  assert.deepEqual(parseLocation('/automation/approvals').route, {
    kind: 'automation',
    subTab: 'approvals',
  });
  assert.deepEqual(parseLocation('/does/not/exist').route, {
    kind: 'not-found',
    pathname: '/does/not/exist',
  });

  // Canonical path building
  assert.equal(
    buildPath(
      { kind: 'planner', viewMode: 'day', date: '2026-12-03' },
      { today: '2026-12-03' },
    ),
    '/planner',
  );
  assert.equal(
    buildPath(
      { kind: 'planner', viewMode: 'kanban', date: '2026-12-10' },
      { today: '2026-12-03', settingsSection: 'general' },
    ),
    '/planner/kanban?date=2026-12-10&settings=general',
  );
  assert.equal(
    buildPath({ kind: 'studio', activityId: 'act_1', shotId: 's_2', surface: 'board' }),
    '/studio/act_1/board?shot=s_2',
  );

  // Disabled team mode falls back to planner
  const fallbackTeamUrl = buildWorkspacePathFromState(
    {
      activeTab: 'team',
      vaultSubTab: 'assets',
      plannerViewMode: 'week',
      selectedDate: '2026-12-03',
      activeActivityId: null,
      selectedShotId: null,
      studioSurface: 'storyboard',
      automationSubTab: 'control',
      settingsModalOpen: false,
      settingsModalSection: 'general',
      teamModeEnabled: false,
    },
    '2026-12-03',
  );
  assert.equal(fallbackTeamUrl, '/planner/week');
});
