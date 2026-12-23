import test from 'node:test';
import assert from 'node:assert/strict';
import {insetRing, layStrip} from './gallery-block-kit';

test('an outline moves inwards on every side, round inner corners too', () => {
  assert.deepEqual(insetRing([[0, 0], [10, 0], [10, 6], [0, 6]], 1).map(p => p.map(v => Math.round(v * 1e6) / 1e6)), [[1, 1], [9, 1], [9, 5], [1, 5]]);
  const step = insetRing([[0, 0], [10, 0], [10, 2], [14, 2], [14, 8], [0, 8]], 0.5).map(p => p.map(v => Math.round(v * 1e6) / 1e6));
  assert.deepEqual(step, [[0.5, 0.5], [9.5, 0.5], [9.5, 2.5], [13.5, 2.5], [13.5, 7.5], [0.5, 7.5]]);
  assert.deepEqual(insetRing([[0, 0], [10, 0], [10, 6], [0, 6]], [2, 0, 1, 0]).map(p => p.map(v => Math.round(v * 1e6) / 1e6)), [[0, 2], [10, 2], [10, 5], [0, 5]]);
});

test('a strip repeats a whole number of times and fills the side exactly', () => {
  const s = {fields: [{k: 'post' as const, w: 1}, {k: 'glass' as const, w: 4}]};
  const laid = layStrip(s, 21);
  assert.equal(laid.length, 8);
  assert.ok(Math.abs(laid.at(-1)!.t1 - 21) < 1e-9);
  assert.equal(layStrip({...s, repeat: false}, 21).length, 2);
});
