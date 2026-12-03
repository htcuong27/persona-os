import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToDateKey,
  getTodayDateKey,
  getWeekdayFromDateKey,
} from '../src/utils/automation/defaults';

test('date helpers handle rollover, leap year, weekday, and invalid input fallback', () => {
  assert.equal(addDaysToDateKey('2026-12-31', 1), '2027-01-01');
  assert.equal(addDaysToDateKey('2028-02-28', 1), '2028-02-29');
  assert.equal(addDaysToDateKey('2026-03-01', -1), '2026-02-28');
  assert.equal(getWeekdayFromDateKey('2026-12-01'), 2);
  assert.equal(addDaysToDateKey('invalid-date', 0), getTodayDateKey());
});
