import assert from 'node:assert/strict';
import test from 'node:test';
import {failingPerPlot, guardPatches, judgeRevise, plotShape, type PlotScore, type Raw} from './reviseGuard.ts';

/** A W x H image: rows above `top` are `sky`, the rest `wall`, except rows top..roofTo which are `roof`. */
function img(W: number, H: number, sky: number[], top: number, wall: number[], roof?: {to: number; c: number[]}): Raw {
  const rgb = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) rgb.set(y < top ? sky : roof && y < roof.to ? roof.c : wall, (y * W + x) * 3);
  return {rgb, width: W, height: H};
}
const WHITE = [245, 246, 248], MODEL_BG = [160, 180, 204], BRICK = [120, 70, 55], SLATE = [70, 74, 82], TILE = [170, 80, 50];

test('plotShape: skyline error in metres and roof chroma (exposure-free) against the same strip', () => {
  const strip = img(40, 200, WHITE, 40, BRICK, {to: 80, c: SLATE});
  const same = plotShape(strip, img(40, 200, MODEL_BG, 40, BRICK, {to: 80, c: [90, 94, 102]}), [0, 40], 80, 20);
  assert.equal(same.silhouetteM, 0);
  assert.ok(same.roofChroma! < 3, `slate drawn lighter slate: ${same.roofChroma}`);
  const low = plotShape(strip, img(40, 200, MODEL_BG, 60, BRICK, {to: 80, c: TILE}), [0, 40], 80, 20);
  assert.equal(low.silhouetteM, 1, '20 px at 20 px/m');
  assert.ok(low.roofChroma! > 25, `red tile against slate: ${low.roofChroma}`);
  // all sky in the strip: no silhouette reading
  assert.equal(plotShape(img(40, 200, WHITE, 200, BRICK), img(40, 200, MODEL_BG, 40, BRICK), [0, 40], 80, 20).silhouetteM, null);
});

test('judgeRevise: bree-151-195 round 9, d6 grew its roof (silhouette worse), d2 unchanged', () => {
  const s = (design: string, failing: number, silhouetteM: number | null, roofChroma: number | null, i: number): PlotScore => ({pandId: `p${i}`, design, failing, silhouetteM, roofChroma});
  // measured on the round 9 renders (r2 before, p2 after): plots 4, 6 (d2) and 12-15 (d6)
  const before = [s('d2', 0, 0.6, 7.96, 4), s('d2', 0, 0.63, 7.7, 6), s('d6', 0, 1.07, 30.62, 12), s('d6', 0, 1.75, 29.8, 13), s('d6', 0, 1.8, 29.07, 14), s('d6', 0, 1.73, 30.34, 15)];
  const after = [s('d2', 0, 0.59, 7.98, 4), s('d2', 0, 0.63, 7.86, 6), s('d6', 0, 1.44, 35.72, 12), s('d6', 0, 2.35, 35.86, 13), s('d6', 0, 2.38, 34.59, 14), s('d6', 0, 2.3, 36.49, 15)];
  const g = judgeRevise(before, after, ['d2', 'd6']);
  assert.deepEqual(g.keep, ['d2']);
  assert.equal(g.worse.length, 1);
  assert.equal(g.worse[0].design, 'd6');
  assert.equal(g.worse[0].shape, true);
  assert.equal(g.worse[0].checks, false);
  // round 10: the same roof grew again with the skyline unchanged (roof chroma medians 30.2 -> 36.7): worse on colour alone
  const r10b = [s('d6', 0, 1.07, 30.62, 12), s('d6', 0, 1.75, 29.8, 13), s('d6', 0, 1.8, 29.07, 14), s('d6', 0, 1.73, 30.42, 15)];
  const r10a = [s('d6', 0, 1.07, 36.71, 12), s('d6', 0, 1.75, 36.71, 13), s('d6', 0, 1.8, 35.55, 14), s('d6', 0, 1.73, 37.27, 15)];
  assert.match(judgeRevise(r10b, r10a, ['d6']).worse[0]?.why ?? '', /^roof colour/);
  // a design that fails one more self-check is worse on checks; unread readings do not vote
  const c = judgeRevise([s('d1', 1, null, null, 1)], [s('d1', 2, null, null, 1)], ['d1']);
  assert.equal(c.worse[0].checks, true);
  assert.deepEqual(judgeRevise([s('d1', 1, null, 10, 1)], [s('d1', 1, 3, 30, 1)], ['d1']).worse[0].why, 'roof colour 10 -> 30 (Lab a*b*)');
});

test('guardPatches: a skyline loss drops the skyline patches only (ruysdaelkade-15-55 plot 8), a check loss drops all', () => {
  const heads = {op: 'set', plot: null, design: 'd4', scope: 'front', field: 'windowHead'};
  const pediment = {op: 'set', plot: null, design: 'd4', scope: 'front', field: 'crowns.main.dormerHead'};
  const roof = {op: 'set', plot: 8, design: null, scope: 'roof', field: 'roof.material'};
  const other = {op: 'set', plot: null, design: 'd1', scope: 'front', field: 'crowns.main.dormers'};
  const designOf = (n: number) => (n === 8 ? 'd4' : 'd1');
  const shape = guardPatches([heads, pediment, roof, other], [{design: 'd4', checks: false, shape: true, why: 'silhouette 0.28 -> 0.63 m'}], designOf);
  assert.deepEqual(shape.kept, [heads, other]);
  assert.deepEqual(shape.dropped.map(d => d.patch), [pediment, roof]);
  const checks = guardPatches([heads, pediment, other], [{design: 'd4', checks: true, shape: false, why: 'failing self-checks 0 -> 1'}], designOf);
  assert.deepEqual(checks.kept, [other]);
  // worse in shape with no skyline patch: the cause is elsewhere in the design, all its patches go
  assert.deepEqual(guardPatches([heads], [{design: 'd4', checks: false, shape: true, why: 's'}], designOf).kept, []);
});

test('failingPerPlot attributes by design and by pand id', () => {
  const plots = [{pandId: '0363100012161756', design: 'd3'}, {pandId: '0363100012161809', design: 'd4'}];
  assert.deepEqual(failingPerPlot([{pass: false, design: 'd3'}, {pass: false, detail: 'plot 11 (161809) roof 1.01 m'}, {pass: true, design: 'd4'}], plots), [1, 1]);
});
