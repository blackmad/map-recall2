import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOGS } from '../../i18n/index.ts';
import { formatPauseTime, pauseStatsText } from './pauseCard.ts';

const tr = (key: 'ride.pauseSummary' | 'ride.pauseStats', vars: Record<string, string | number>) =>
  CATALOGS.en[key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k]));

test('stats: time and distance always; the tally only on a quiz ride with attempts', () => {
  assert.equal(pauseStatsText(tr, { timeS: 693.386, km: 15.97, correct: 0, attempts: 0, freeRide: true }), '11:33  ·  16 km');
  assert.equal(pauseStatsText(tr, { timeS: 693, km: 15.97, correct: 3, attempts: 5, freeRide: true }), '11:33  ·  16 km');
  assert.equal(pauseStatsText(tr, { timeS: 61, km: 1.234, correct: 0, attempts: 0, freeRide: false }), '01:01  ·  1.2 km');
  assert.equal(pauseStatsText(tr, { timeS: 61, km: 1.234, correct: 2, attempts: 3, freeRide: false }), '01:01  ·  1.2 km  ·  2 of 3 named');
});

test('pause time drops milliseconds and gains hours past the hour', () => {
  assert.equal(formatPauseTime(0), '00:00');
  assert.equal(formatPauseTime(693.999), '11:33');
  assert.equal(formatPauseTime(3725), '1:02:05');
  assert.equal(formatPauseTime(Number.NaN), '00:00');
});
