import assert from 'node:assert/strict';
import test from 'node:test';
import { withoutJumps } from './drape.js';
import type { Vec2 } from './surface.js';

const line: Vec2[] = [[0, 0], [4, 0], [8, 0], [12, 0], [16, 0]];

test('withoutJumps: a kerb over the corner of a bridge\'s lift loses the spike and keeps both ends (Provincialeweg)', () => {
  const spike = (x: number) => (x === 8 ? 2.9 : -1.1);
  assert.deepEqual(withoutJumps(line, spike), [[[0, 0], [4, 0]], [[12, 0], [16, 0]]]);
});

test('withoutJumps: a kerb up a ramp or over a low step is left as it is', () => {
  assert.deepEqual(withoutJumps(line, x => x * 0.25), [line]);
  assert.deepEqual(withoutJumps([[0, 0], [0.2, 0], [4, 0]], x => (x > 0.1 ? 0.5 : 0)).length, 1);
});

test('withoutJumps: a step between two points far apart is a jump too, and the kerb runs up to it on both sides (Hoogoorddreef)', () => {
  assert.deepEqual(withoutJumps([[0, 0], [4, 0], [12, 0], [16, 0]], x => (x < 7.2 ? -0.5 : -4.05)), [[[0, 0], [4, 0], [7, 0]], [[7.5, 0], [12, 0], [16, 0]]]);
  const ramp: Vec2[] = [[0, 0], [8, 0]];
  assert.deepEqual(withoutJumps(ramp, x => x * 0.5), [ramp]);
});
