import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultAutomationSecrets,
  createDefaultWebhookBridge,
} from '../src/utils/automation/defaults';
import {
  computePipelineBlockers,
  evaluateRuntimeChecks,
  parseRuntimeHealthPayload,
} from '../src/utils/automation/runtimeDiagnostics';
import { makeShot, makeActivity, makeFinalTake, makeConfig } from './fixtures';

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
    copilotSettings: { provider: 'gemini', apiKey: '', model: 'gemini-3.5-flash-lite' },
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
  assert.equal(byId.get('publish')?.status, 'manual');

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
