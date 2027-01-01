import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyMesh, vertex } from './drape.js';
import { isGreenStrip, splitGreenStrips, type StripTests } from './greenStrips.js';

/** Green west of `a` and east of `b`; a road from `r` on. */
const field = (a: number, b: number, r = Infinity): StripTests => ({
  green: x => (x < a || x > b) && x < r, covered: x => x >= r, under: () => 0.85,
  edge: (x0, _y0, x1) => [a, b].some(e => e >= x0 && e <= x1),
});

test('a strip two metres wide between two meadows is grass', () => {
  for (const at of [0.2, 1.4, 2.5, 3.9]) assert.equal(isGreenStrip(2.5, 2.5, 5, field(at, at + 2)), true, `strip at ${at}`);
});

test('between a meadow and a road too', () => {
  assert.equal(isGreenStrip(2.5, 2.5, 5, { green: x => x < 1.5, covered: x => x > 3, under: () => 0, edge: () => true }), true);
});

test('beside a raised pavement it stays land, beside a road it is grass', () => {
  const beside = (raised: boolean): StripTests => ({ green: x => x < 1.5, covered: x => x > 3, raised: x => raised && x > 3, under: () => 0, edge: () => true });
  assert.equal(isGreenStrip(2.5, 2.5, 5, beside(true)), false);
  assert.equal(isGreenStrip(2.5, 2.5, 5, beside(false)), true);
});

test('between two pavements it is not', () => {
  assert.equal(isGreenStrip(2.5, 2.5, 5, { green: (x, y) => x < 0 && y < 0, covered: x => x < 1.5 || x > 3, under: () => 0, edge: () => true }), false);
});

test('the edge of a wide bare place stays bare, and so does open land', () => {
  assert.equal(isGreenStrip(2.5, 2.5, 5, field(2, 40)), false);
  assert.equal(isGreenStrip(22.5, 2.5, 5, field(2, 40)), false);
});

/** `n` land squares of 5 m in a row, at height 1. */
const row = (n: number) => {
  const m = emptyMesh();
  for (let i = 0; i <= n; i++) for (const y of [0, 5]) vertex(m, i * 5, y, 1);
  for (let i = 0; i < n; i++) { const v = i * 2; m.indices.push(v, v + 2, v + 3, v, v + 3, v + 1); }
  return m;
};

test('the split takes the strip square out of the land, whole: nothing under it is left open', () => {
  const { land, strips } = splitGreenStrips(row(4), 5, field(5.5, 7));
  assert.equal(land.indices.length / 3, 6);
  const { positions: p, indices } = strips!;
  let m2 = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t] * 3, indices[t + 1] * 3, indices[t + 2] * 3];
    const area = ((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) / 2;
    assert.ok(area > 0, 'facing up');
    m2 += area;
  }
  assert.ok(Math.abs(m2 - 25) < 1e-9, `${m2} m2 of the square's 25: a road polygon or a green over it may not be drawn whole`);
});

test('a strip keeps under the greens and the road at its sides, and stays at the height of the land where it shows', () => {
  const { positions: p } = splitGreenStrips(row(1), 5, field(1.5, 3.5, 4.5)).strips!;
  for (let i = 0; i < p.length; i += 3) assert.equal(p[i + 2], p[i] < 1.5 || p[i] > 3.5 ? 0.85 : 1);
});

test('under bare earth a strip stays land: nothing left out, and no grass under the sand', () => {
  const t = field(5.5, 7), all = splitGreenStrips(row(4), 5, t), some = splitGreenStrips(row(4), 5, { ...t, soil: x => x >= 7.4 });
  const m2 = (m: { positions: ArrayLike<number>; indices: ArrayLike<number> } | null) => { let s = 0; for (let k = 0; m && k < m.indices.length; k += 3) { const [a, b, c] = [0, 1, 2].map(i => m.indices[k + i] * 3), p = m.positions; s += ((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) / 2; } return s; };
  assert.equal(all.buried, null);
  assert.ok(m2(some.buried) > 11, `${m2(some.buried)} m2 of the 13 under the sand`);
  assert.ok(Math.abs(m2(some.strips) + m2(some.buried) - m2(all.strips)) < 1e-6);
});
