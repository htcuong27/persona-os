import { nextCycle, scheduleKey } from '../src/utils/automation/schedule';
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

test('local schedules skip elapsed slots and roll over midnight', () => {
  const at = (day: number, hour: number, minute: number) => new Date(2026, 11, day, hour, minute).getTime();
  const now = at(31, 23, 30);
  assert.equal(nextCycle('15', now), at(31, 23, 45));
  assert.equal(nextCycle('30', now), at(32, 0, 0));
  assert.equal(nextCycle('60', now), at(32, 0, 0));
  assert.equal(nextCycle('23:30', now), at(32, 23, 30));
  assert.equal(nextCycle('23:31', now), now + 60000);
  for (const value of ['', '0', '5', '25:00', '12:60']) assert.equal(nextCycle(value, now), null);
  assert.notEqual(scheduleKey('a', 'b'), scheduleKey('a', 'c'));
  assert.notEqual(scheduleKey('a', 'b'), scheduleKey('c', 'b'));
});
