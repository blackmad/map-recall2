import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyMesh, vertex } from './drape.js';
import { isGreenStrip, splitGreenStrips, type StripTests } from './greenStrips.js';

/** Green west of `a` and east of `b`; a road from `r` on. */
const field = (a: number, b: number, r = Infinity): StripTests => ({
  green: x => (x < a || x > b) && x < r, covered: x => x >= r, piece: x => (x >= r ? 2 : x < a ? 0 : x > b ? 1 : -1),
  edge: (x0, _y0, x1) => [a, b].some(e => e >= x0 && e <= x1),
});

test('a strip two metres wide between two meadows is grass', () => {
  for (const at of [0.2, 1.4, 2.5, 3.9]) assert.equal(isGreenStrip(2.5, 2.5, 5, field(at, at + 2)), true, `strip at ${at}`);
});

test('between a meadow and a road too', () => {
  assert.equal(isGreenStrip(2.5, 2.5, 5, { green: x => x < 1.5, covered: x => x > 3, piece: () => -1, edge: () => true }), true);
});

test('between two pavements it is not', () => {
  assert.equal(isGreenStrip(2.5, 2.5, 5, { green: (x, y) => x < 0 && y < 0, covered: x => x < 1.5 || x > 3, piece: () => -1, edge: () => true }), false);
});

test('the edge of a wide bare place stays bare, and so does open land', () => {
  assert.equal(isGreenStrip(2.5, 2.5, 5, field(2, 40)), false);
  assert.equal(isGreenStrip(22.5, 2.5, 5, field(2, 40)), false);
});

test('the split takes the strip square out of the land and draws only what shows between the greens', () => {
  const m = emptyMesh();
  for (let i = 0; i <= 4; i++) for (const y of [0, 5]) vertex(m, i * 5, y, 1);
  for (let i = 0; i < 4; i++) { const v = i * 2; m.indices.push(v, v + 2, v + 3, v, v + 3, v + 1); }
  const { land, strips } = splitGreenStrips(m, 5, field(5.5, 7));
  assert.equal(land.indices.length / 3, 6);
  const xs = strips!.positions.filter((_, i) => i % 3 === 0);
  assert.ok(Math.min(...xs) <= 5.5 && Math.max(...xs) >= 7, 'the whole strip is covered');
  assert.ok(Math.max(...xs) < 10, 'and it does not run on under the meadow');
  assert.ok(strips!.positions.every((v, i) => i % 3 !== 2 || v === 1), 'at the height of the land');
});

test('a sliver a hand wide between a meadow and a road is not left open', () => {
  const m = emptyMesh();
  for (const x of [0, 5]) for (const y of [0, 5]) vertex(m, x, y, 0);
  m.indices.push(0, 2, 3, 0, 3, 1);
  const { strips } = splitGreenStrips(m, 5, { green: x => x < 2.02, covered: x => x > 2.12, piece: x => (x < 2.02 ? 0 : x > 2.12 ? 1 : -1), edge: () => true });
  const xs = strips!.positions.filter((_, i) => i % 3 === 0);
  assert.ok(Math.min(...xs) <= 2.02 && Math.max(...xs) >= 2.12);
});

test('a strip keeps under the greens at its sides and stays at its own height where it shows', () => {
  const m = emptyMesh();
  for (const x of [0, 5]) for (const y of [0, 5]) vertex(m, x, y, 1);
  m.indices.push(0, 2, 3, 0, 3, 1);
  const { strips } = splitGreenStrips(m, 5, { ...field(1.5, 3.5), under: () => 0.94 });
  for (let i = 0; i < strips!.positions.length; i += 3) assert.equal(strips!.positions[i + 2], strips!.positions[i] < 1.5 || strips!.positions[i] > 3.5 ? 0.94 : 1);
});
