import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { parapetTrace } from './bridgeKit.ts';
import { flatSides } from './decks.ts';
import { buildCell } from './groundCell.ts';
import { GroundStore, toLocal } from './groundStore.ts';
import { railEndFolds, railRuns, type RailLine } from './railingRuns.ts';
import type { Vec2 } from './surface.ts';

test('a deck cut at a slant: each side runs to its own corner, not round the end', () => {
  const [left, right] = flatSides([[0, 0], [10, 0], [12, 2], [1, 2]], [1, 0]);
  const x = (s: number) => s + (0 + 10 + 12 + 1) / 4;
  assert.deepEqual(left!.s.map(x), [1, 12]);
  assert.deepEqual(right!.s.map(x), [0, 10]);
});

test('a curved/L-shaped deck keeps both sides along the arm instead of clipping it as an end cut', () => {
  // Constant-width arm angled ~30 deg off global u=[1, 0] from x=2 to x=10, then a slanted end cut.
  const ring: Vec2[] = [[0, 0], [2, 0], [10, 5], [9.5, 6.2], [2, 1.5], [0, 1.5]];
  const [left, right] = flatSides(ring, [1, 0]);
  const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length;
  assert.ok(right!.s[1] + cx > 9.9, `right side runs to end of curved arm, got ${right!.s[1] + cx}`);
  assert.ok(left!.s[1] + cx > 9.4, `left side runs to end of curved arm, got ${left!.s[1] + cx}`);
});

// A deck 2 m to its edge over the water that steps in to 1 m on the bank, the last 2 m of its railing.
const rows = (wetTo: number) => Array.from({ length: 21 }, (_, s) => {
  const w = s <= 18 ? 2 : 1, n: Vec2 = [0, 1];
  return { s, c: [s, 0] as Vec2, n, L: [s, w] as Vec2, R: [s, -w] as Vec2, water: s <= wetTo, wL: s <= wetTo, wR: s <= wetTo, oL: s <= 19 || undefined, oR: s <= 19 || undefined };
});
test('a railing stops where the deck steps in on the bank', () => { assert.deepEqual(railRuns(rows(16), 0, 20, 1).map(r => r[1]), [18]); });
test('a deck that narrows over the water keeps its railing on its edge', () => { assert.ok(railRuns(rows(20), 0, 20, 1)[0][1] > 19); });

const PINS: [string, number, number][] = [
  ['Geert Geertsenbrug', 4.84959, 52.37408],
  ['footprint deck BRU1904', 4.92273, 52.37008],
  ['footprint deck at 4.91399,52.36393', 4.91399, 52.36393],
  ['BRU0229', 4.89921, 52.36802],
  ['notched footprint deck at 5.01249,52.31211', 5.01249, 52.31211],
  ['L-shaped footprint deck at 4.90621,52.40329', 4.90621, 52.40329],
];
test('no railing folds in across the path at its end', { timeout: 240_000 }, async t => {
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  for (const [name, lng, lat] of PINS) await t.test(name, async () => {
    const [x, y] = toLocal(lng, lat), lines: RailLine[] = [];
    parapetTrace.fn = (_id, _side, line) => { if (line.some(q => Math.hypot(q.p[0] - x, q.p[1] - y) < 4)) lines.push(line); };
    try { buildCell(await store.cellInput(store.cellAt(x, y), 0)); } finally { parapetTrace.fn = null; }
    assert.ok(lines.length, 'a railing is drawn here');
    assert.deepEqual(lines.flatMap(railEndFolds).filter(f => f && Math.hypot(f.at[0] - x, f.at[1] - y) < 4), []);
  });
});
