// node --import tsx --test src/canalRecall/roofs/cutEdges.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cutTrimOn, frontChord, onChord, wallTopSegments, type P2 } from './cutEdges.ts';

// A 5 x 12 m house whose front (x = 12) is skewed by half a metre and traced in two pieces.
const ring: P2[] = [[0, 0], [12, 0], [12.25, 2.5], [12.5, 5], [0, 5]];
const rect = { cx: 6, cy: 2.5, ux: 1, uy: 0, len: 12, wid: 5 };

test('the front is found across its joint, looking out', () => {
  const c = frontChord(ring, rect, 1)!;
  assert.deepEqual([c.a, c.b], [[12, 0], [12.5, 5]]);
  assert.ok(c.n[0] > 0.99);
  assert.ok(frontChord(ring, rect, -1)!.n[0] < -0.99);
  assert.ok(onChord([[12.6, 2, 9]], c, 0.6, 0.6) && !onChord([[8, 2, 9]], c, 0.6, 0.6));
});
test('no front where the wall is far narrower than the gable, or out of reach', () => {
  assert.equal(frontChord([[0, 0], [12, 0], [12, 2], [9, 2], [9, 5], [0, 5]], rect, 1), null);
  assert.equal(frontChord(ring, { ...rect, cx: 20 }, 1), null);
});
test('the slopes end on the walls in merged lines, never under the eaves', () => {
  const segs = wallTopSegments([[0, 0], [10, 0], [10, 5], [0, 5]], [[[0, 0, 2.9], [5, 0, 2.9], [5, 2, 4]], [[5, 0, 2.9], [10, 0, 2.9], [5, 2, 4]]], 3);
  assert.equal(segs.length, 1);
  assert.deepEqual([segs[0].a, segs[0].b], [[0, 0, 3], [10, 0, 3]]);
  assert.ok(segs[0].n[1] < 0, 'outwards');
});
test('the switch', () => { (globalThis as { __canalRecallCutTrim?: boolean }).__canalRecallCutTrim = false; assert.equal(cutTrimOn(), false); delete (globalThis as { __canalRecallCutTrim?: boolean }).__canalRecallCutTrim; assert.equal(cutTrimOn(), true); });
