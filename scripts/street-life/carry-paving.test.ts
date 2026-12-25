import assert from 'node:assert/strict';
import test from 'node:test';
import { surfaceKey } from '../../src/canalRecall/paving/looks.ts';
import { carry, type Surface } from './carry-paving.ts';

const box = (k: string, x0: number, y0: number, x1: number, y1: number): Surface => ({ k, rings: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]] });
const key = (s: Surface) => surfaceKey(s.rings[0]);
test('a redrawn surface takes the look of the one it lies on, of its own kind', () => {
  const road = box('klinker', 0, 0, 50, 6), walk = box('paving', 0, 6, 50, 9), now = [box('klinker', 0, 0, 24, 6), box('klinker', 24, 0, 50, 6), walk, box('klinker', 0, 6, 49, 9), box('klinker', 200, 0, 220, 6)];
  const r = carry([[key(road), 1, 2, 3, 4, 5, 6], [key(walk), 9, 9, 9, 9, 9, 9]], [road, walk], now);
  assert.deepEqual(r.looks, [[key(now[0]), 1, 2, 3, 4, 5, 6], [key(now[1]), 1, 2, 3, 4, 5, 6], [key(walk), 9, 9, 9, 9, 9, 9]]);
  assert.deepEqual([r.carried, r.bare, r.gone], [2, 2, 1]);
});
