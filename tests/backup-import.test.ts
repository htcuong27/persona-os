import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PersonaOSExportPayload } from '../src/types/models';
import { preparePersonaImportFromPayload } from '../src/utils/exportImport';
import { isPersonaOSExportPayload } from '../src/utils/exportImport/validators';
import {
  createDefaultAutomationConfig,
  createDefaultAutomationRules,
} from '../src/utils/automation/defaults';
import { persona, vaultItems, makeShot, makeActivity } from './fixtures';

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
  activity.publishing.youtube.delivery = 'unknown';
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
  assert.equal(bundle.activities[0].publishing.youtube.delivery, 'unknown');
  assert.notEqual(bundle.persona.id, 'p1');
  assert.equal(bundle.automationConfig?.personaId, bundle.persona.id);
  assert.equal(bundle.webhookBridge?.personaId, bundle.persona.id);
  assert.equal(bundle.automationRules?.[0].personaId, bundle.persona.id);
  assert.notEqual(bundle.automationRules?.[0].id, validV4.automationRules?.[0].id);
  assert.equal(bundle.vaultItems[0].personaId, bundle.persona.id);
  assert.notEqual(bundle.vaultItems[0].id, 'v_char');
});
