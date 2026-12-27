import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FRONT_END_GAP_M, frontToRunEnds } from './frontEnds.js';

test('a front that filled its run reaches the run ends (Golden Thali, Olympiaplein, 7.95 m run)', () => {
  assert.deepEqual(frontToRunEnds(0.3, 7.65, 7.95), [FRONT_END_GAP_M, 7.95 - FRONT_END_GAP_M]);
});
test('only the end that stopped at the old inset moves', () => {
  assert.deepEqual(frontToRunEnds(0.3, 9.3, 14), [FRONT_END_GAP_M, 9.3]);
  assert.ok(Math.abs(frontToRunEnds(4, 13.7, 14)[1] - (14 - FRONT_END_GAP_M)) < 1e-9);
});
test('an end set by a unit edge, a wall cut or a corner stays', () => {
  assert.deepEqual(frontToRunEnds(0.9, 6.1, 7), [0.9, 6.1]);
  assert.deepEqual(frontToRunEnds(0, 7, 7), [0, 7]);
});
test('two neighbouring fronts leave no slit, and neither reads as a front that turns the corner', () => {
  const [a] = frontToRunEnds(0.3, 5.7, 6);
  assert.ok(a > 0 && 2 * a < 0.01);
});
