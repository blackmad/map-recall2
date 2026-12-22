import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyMesh, vertex } from './drape.js';
import { isGreenStrip, splitGreenStrips, type StripTests } from './greenStrips.js';

/** Green west of `a` and east of `b`; a road from `r` on. */
const field = (a: number, b: number, r = Infinity): StripTests => ({
  green: x => (x < a || x > b) && x < r, covered: x => x >= r,
  edge: (x0, _y0, x1) => [a, b].some(e => e >= x0 && e <= x1),
});

test('a strip two metres wide between two meadows is grass', () => {
  for (const at of [0.2, 1.4, 2.5, 3.9]) assert.equal(isGreenStrip(2.5, 2.5, 5, field(at, at + 2)), true, `strip at ${at}`);
});

test('between a meadow and a road too', () => {
  assert.equal(isGreenStrip(2.5, 2.5, 5, { green: x => x < 1.5, covered: x => x > 3, edge: () => true }), true);
});

test('between two pavements it is not', () => {
  assert.equal(isGreenStrip(2.5, 2.5, 5, { green: (x, y) => x < 0 && y < 0, covered: x => x < 1.5 || x > 3, edge: () => true }), false);
});

test('the edge of a wide bare place stays bare, and so does open land', () => {
  assert.equal(isGreenStrip(2.5, 2.5, 5, field(2, 40)), false);
  assert.equal(isGreenStrip(22.5, 2.5, 5, field(2, 40)), false);
});

test('the split takes the strip square out of the land and draws only what shows between the greens', () => {
  const m = emptyMesh();
  for (let i = 0; i <= 4; i++) for (const y of [0, 5]) vertex(m, i * 5, y, 1);
  for (let i = 0; i < 4; i++) { const v = i * 2; m.indices.push(v, v + 2, v + 3, v, v + 3, v + 1); }
  const { land, strips } = splitGreenStrips(m, 5, field(6, 8));
  assert.equal(land.indices.length / 3, 6);
  const xs = strips!.positions.filter((_, i) => i % 3 === 0);
  assert.ok(Math.min(...xs) <= 6 && Math.max(...xs) >= 8, 'the whole strip is covered');
  assert.ok(Math.max(...xs) < 10, 'and it does not run on under the meadow');
  assert.ok(strips!.positions.every((v, i) => i % 3 !== 2 || v === 1), 'at the height of the land');
});
