// A flat footprint's hidden top lies under the paving the survey draws on it (2026-12-19, the Westerdok drawbridge).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flatDeckBody } from './decks.js';
import type { Vec2 } from './surface.js';

const RING: Vec2[] = [[-3, -12], [3, -12], [3, 12], [-3, 12]], water = (_x: number, y: number) => Math.abs(y) < 8, street = () => 0;
/** The highest corner of the top on the bank past y = `from`. */
const highest = (top: { positions: ArrayLike<number> }, at: (y: number) => boolean): number => { let z = -Infinity; for (let v = 0; v < top.positions.length; v += 3) if (at(top.positions[v + 1])) z = Math.max(z, top.positions[v + 2]); return z; };

test('a road over the whole footprint hides its grey top, on the bank and over the water', () => {
  const { top } = flatDeckBody(RING, street, water, 0.02, 0.45, { covered: () => true });
  assert.ok(highest(top, () => true) < -0.05, 'every corner is under the street and under the land (-0.03)');
});
test('no surveyed surface on it: the top stays the deck the rider sees', () => {
  const { top } = flatDeckBody(RING, street, water, 0.02, 0.45, { covered: () => false });
  assert.ok(Math.abs(highest(top, () => true) - 0.02) < 1e-6);
  assert.deepEqual(top.positions, flatDeckBody(RING, street, water).top.positions, 'the same top as without the rule');
});
test('paving on the south bank only: no triangle that reaches it keeps a raised corner over it', () => {
  const { top } = flatDeckBody(RING, street, water, 0.02, 0.45, { covered: (_x, y) => y < -8 });
  assert.ok(highest(top, y => y < -8) < -0.05); assert.ok(highest(top, y => y > 0) > 0.01);
  for (let t = 0; t < top.indices.length; t += 3) { const p = [0, 1, 2].map(k => top.indices[t + k] * 3); if (p.some(v => top.positions[v + 1] < -8)) assert.ok(p.every(v => top.positions[v + 2] < 0.0201 && (top.positions[v + 1] >= -8 || top.positions[v + 2] < -0.05))); }
});
