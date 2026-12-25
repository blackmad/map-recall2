import assert from 'node:assert/strict';
import test from 'node:test';
import { bayFit, slipped, type WallSpan } from './fit.ts';

const near = (f: ReturnType<typeof bayFit>, left: number, right: number) => { assert.ok(f); assert.ok(Math.abs(f.left - left) < 1e-6 && Math.abs(f.right - right) < 1e-6, JSON.stringify(f)); };

test('a corner post of 5 cm, cut as two triangles, is wall (Bilderdijkstraat 37, the Etos corner)', () => {
  near(bayFit([[-0.05, -0.022], [-0.022, 0], [1.33, 1.737]], 1.33), 0, 0);
});

test('a column before the middle of the glass is not wall (Weteringschans 165, De Opgang)', () => {
  near(bayFit([[-0.39, 0], [2.631, 2.705], [2.705, 2.791], [5.411, 5.71]], 5.411), 0, 0);
  near(bayFit([[-0.35, 0], [2.33, 2.871], [7.726, 8.271], [13.081, 13.622], [15.9, 16.25]], 15.9), 0, 0);
});

test('a bay half a metre beside its opening is still caught, also with a thin pier', () => {
  const pier: WallSpan[] = [[0.3, 0.5], [4.5, 4.9]];
  assert.ok(slipped(bayFit(pier, 4)!));
});

test('nothing on one side, or real wall across the middle: nothing to measure', () => {
  assert.equal(bayFit([[-0.3, 0]], 4), null);
  assert.equal(bayFit([[-0.3, 0], [1.5, 2.5], [4, 4.3]], 4), null);
});
