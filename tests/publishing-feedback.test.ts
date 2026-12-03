import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computePerformanceFeedback } from '../src/utils/automation/feedbackAnalyzer';
import { makePublishingMap, makeActivity } from './fixtures';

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
