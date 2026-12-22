import assert from 'node:assert/strict';
import test from 'node:test';
import { lowTriangles, standsOnModel } from './clearModels.ts';

test('only the low parts of a model count: a step, not a wall, a wall's foot or an awning', () => {
  const at = (y0: number, y1: number) => [0, y0, 0, 1, y0, 0, 0, y1, 1];
  const positions = [...at(0.7, 0.7), ...at(0, 9), ...at(2.6, 2.6), ...at(0, 1.2)];
  assert.deepEqual(lowTriangles(positions, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), [0, 1, 2]);
});

test('a set on the steps goes, one that only touches them stays', () => {
  const steps = ([, y]: readonly [number, number]) => y > 0;
  assert.equal(standsOnModel([0, 0, 10, 0], 'set-bistro', steps), true);
  assert.equal(standsOnModel([0, 0, -4, 0], 'set-bistro', steps), false);
  assert.equal(standsOnModel([0, 0, -30, 0], 'set-bistro', steps), false);
});
