import { makeActivity, makeShot } from './fixtures';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPath,
  buildWorkspacePathFromState,
  normalizePathname,
  parseLocation,
  resolveActivityTarget,
} from '../src/router/routes';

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
  assert.deepEqual(parseLocation('/automation/webhooks').route, parseLocation('/automation').route);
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

test('Planner and Publishing preserve focused activity and settings on reload', () => {
  const activityId = 'a+B/2';
  for (const kind of ['planner', 'publishing'] as const) {
    const url = new URL(buildPath({ kind, activityId }, { settingsSection: 'webhooks' }), 'https://local.test');
    const parsed = parseLocation(url.pathname, url.search);
    assert.equal(parsed.route.kind, kind);
    assert.equal('activityId' in parsed.route && parsed.route.activityId, activityId);
    assert.equal(parsed.settingsSection, 'webhooks');
  }
  assert.deepEqual(parseLocation('/planner', '?date=2027-02-29').route, { kind: 'planner', date: undefined });
});

test('Studio rejects deleted, foreign and mismatched shots without selecting another episode', () => {
  const episode = makeActivity({ id: 'a', personaId: 'owner', shots: [makeShot('s')] });
  const route = parseLocation('/studio/a/board', '?shot=s').route;
  assert.equal(resolveActivityTarget(route, [episode], 'owner', null).target, episode);
  assert.ok(resolveActivityTarget(route, [], 'owner', 'other').invalid);
  assert.ok(resolveActivityTarget(route, [episode], 'another', 'a').invalid);
  const stale = parseLocation('/studio/a', '?shot=gone').route;
  assert.ok(resolveActivityTarget(stale, [episode], 'owner', 'a').invalid);
  assert.ok(resolveActivityTarget(parseLocation('/studio/missing').route, [episode], 'owner', 'a').invalid);
});
