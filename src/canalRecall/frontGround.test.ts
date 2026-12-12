// Lane shop-interiors-20261211 (frontGround.ts): a template front owns the ground floor it stands on.
// Named regressions: David's 12-11 shots (Fysio Beter, pand 0363100012155872, Overtoom: the house's doorcase in front of the
// shop glass and its window heads behind it; a corner bookshop whose front stopped short of the corner with painted-cell
// slivers at both ends) and notes 7e0ce493, 08b9ff6b, 9f30f284, 0f9921f7, f0863d66, 838bed6c.
import test from 'node:test';
import assert from 'node:assert/strict';
import { beforeFront, splitGroundQuad, spansOnRun } from './frontGround.js';
import { buildChunk } from './threeBuildingMesh.js';

test('split: the part under the front is backing, a sliver of a cut cell turns pier, a wider piece keeps', () => {
  // A 12 m wall of four 3 m cells, a front over 3.4-8.5 m: cell 1 is cut at 3.4 (0.4 m left), cell 2 at 8.5 (0.5 m left).
  const p = splitGroundQuad(0, 1, 0, 4, 12, [[3.4, 8.5]])!;
  const m = (q: typeof p, r: string) => q.filter(x => x.role === r).map(x => [+(x.along0 * 12).toFixed(3), +(x.along1 * 12).toFixed(3)]);
  assert.deepEqual(m(p, 'keep'), [[0, 3], [9, 12]]);
  assert.deepEqual(m(p, 'pier'), [[3, 3.4], [8.5, 9]]);
  assert.deepEqual(m(p, 'under'), [[3.4, 8.5]]);
  // A wall reversed in u (u falls along the edge) splits the same way.
  const r = splitGroundQuad(0, 1, 4, 0, 12, [[3.4, 8.5]])!;
  assert.deepEqual(m(r, 'pier'), [[3, 3.4], [8.5, 9]]);
  // Frames 0f9921f7 / Boycott Books: a cut leaving 1.5 m of a cell (a window, a pane) keeps it, clipped at the front.
  const w = splitGroundQuad(0, 1, 0, 4, 12, [[4.5, 8.5]])!;
  assert.deepEqual(m(w, 'keep'), [[0, 4.5], [9, 12]]);
  assert.deepEqual(m(w, 'pier'), [[8.5, 9]]);
  assert.equal(splitGroundQuad(0, 0.3, 0, 1, 12, [[6, 8]]), null, 'a quad no span touches is untouched');
});

test('a run\'s front on its edges; an extra before the front, not one beside it', () => {
  const s = spansOnRun([{ e: 'a', t0: 0, t1: 5 }, { e: 'b', t0: 5, t1: 12 }], 3, 9, 4);
  assert.deepEqual(s.map(x => [x.e, x.a0, x.a1]), [['a', 3, 5], ['b', 0, 4]]);
  const f = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
  assert.ok(beforeFront([[4, -0.5, 0.2], [5, -0.5, 0.2], [4.5, -1, 0.4]], f, 3, 9, 4), 'a stoop step before the front');
  assert.ok(!beforeFront([[10, -0.5, 0.2], [11, -0.5, 0.2], [10.5, -1, 0.4]], f, 3, 9, 4), 'one beside it stays');
  assert.ok(!beforeFront([[4, -0.5, 6], [5, -0.5, 6], [4.5, -1, 6.2]], f, 3, 9, 4), 'a first-floor balcony stays');
});

// A synthetic Fysio Beter (pand 0363100012155872): a c19 house, residential ground cells, a stone stoop at its door, and a
// famHealth template front on the 11 m street wall.
const g = globalThis as { __canalRecallFrontGround?: boolean };
const origin = { lng: 4.8696, lat: 52.3614 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
const ll = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
const ring = [ll(0, 0), ll(11, 0), ll(11, 12), ll(0, 12), ll(0, 0)];
const fysio = { id: 'NL.IMBAG.Pand.0363100012155872', polygons: [[ring]], heightM: 13, minHeightM: 0, style: 'c19', wallHex: '#7a5038', plainLayer: 1,
  layers: { upper: 82, ground: 83, door: 84 }, lid: { hex: '#555555', flatLayer: 2 }, stoop: { steps: 3, material: 'stone' },
  retailFront: { template: 'famHealth', word: 'FYSIO BETER', at: ll(5.5, -0.5) } } as unknown as Parameters<typeof buildChunk>[0][number];
const streets = Float32Array.from([-20, -6, 30, -6]);
const build = (mode: 'walls' | 'extras', on: boolean) => {
  g.__canalRecallFrontGround = on;
  try { return buildChunk([fysio], origin, mode, streets); } finally { delete g.__canalRecallFrontGround; }
};

test('Fysio Beter (David 12-11): the house\'s ground cells under the front are backing; off is unchanged', () => {
  // The extras half (stoop, doorcase, grilles before the front) is pinned on the real tiles by the census:
  // scripts/feedback/extras-census.ts --ground (houseExtrasInRun goes to 0).
  const w = build('walls', true), wOff = build('walls', false);
  assert.notDeepEqual(Array.from(w.layers ?? []), Array.from(wOff.layers ?? []), 'the cells under the front are backing');
  const again = build('walls', false);
  assert.deepEqual(Array.from(wOff.positions), Array.from(again.positions));
});
