import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distillActivityContinuity } from '../src/utils/automation/memoryDistiller';
import { buildOfflineHeuristicSuggestions } from '../src/utils/copilot/heuristic';
import {
  canRoleOperateStage,
  getActivityWorkflowStage,
  getRolePermissions,
} from '../src/utils/permissions';
import { persona, vaultItems, makeShot, makeActivity } from './fixtures';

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
