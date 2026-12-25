import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hoursToday, parseHours } from './hours.ts';

// Tuesday 22 December 2026, 11:30 in Amsterdam.
const tuesday = new Date('2026-12-22T10:30:00Z');

test('today, a later rule that closes a day, and two sittings', () => {
  assert.deepEqual(hoursToday('Mo-Su 10:00-17:00', tuesday), { state: 'open', today: '10:00–17:00' });
  assert.deepEqual(hoursToday('Mo-Sa 09:00-18:00; Tu off; PH off', tuesday), { state: 'closed', today: '' });
  assert.deepEqual(hoursToday('Tu 09:00-11:00,12:00-17:00', tuesday), { state: 'closed', today: '09:00–11:00, 12:00–17:00' });
});

test('a bar is still open after midnight', () => {
  assert.equal(hoursToday('Mo 18:00-02:00; Tu 18:00-02:00', new Date('2026-12-22T00:15:00Z'))?.state, 'open');
});

test('a comma before a day starts a new rule', () => {
  assert.deepEqual(parseHours('Su-Th 12:00-01:00, Fr,Sa 12:00-02:00')?.[4], [[720, 1560]]);
});

test('hours that cannot be read, or do not state today, say nothing', () => {
  for (const v of ['"By appointment"', 'week 1-53/2 Mo 10:00-12:00', 'Mo-Su 12:00+', 'Sa[1,3] 13:00-16:00', '', undefined, 'Fr 10:00-12:00'])
    assert.equal(hoursToday(v, tuesday), null, String(v));
});
