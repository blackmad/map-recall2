import assert from 'node:assert/strict';
import test from 'node:test';
import {corniceProfile, dropOutline, festoonPoints, quoinBlocks, scrollOutline, stoopSteps, swagOutline} from './canal-front-kit';

test('cornice layers stack to the full height and reach the projection at the corona', () => {
  const L = corniceProfile(0.9, 0.7);
  assert.equal(L.length, 5);
  assert.ok(Math.abs(L.at(-1)!.y + L.at(-1)!.h - 0.9) < 1e-9);
  for (let i = 1; i < L.length; i++) assert.ok(Math.abs(L[i].y - (L[i - 1].y + L[i - 1].h)) < 1e-9, 'contiguous');
  assert.equal(Math.max(...L.map(l => l.d)), 0.7);
  for (let i = 1; i < 4; i++) assert.ok(L[i].d > L[i - 1].d, 'grows to the corona');
  assert.ok(L[4].d < L[3].d, 'cyma steps back');
});

test('quoins alternate long and short and stay inside the strip', () => {
  const q = quoinBlocks(0.4, 16.4, 0.55);
  assert.ok(q.length >= 28);
  q.forEach((b, i) => { assert.equal(b.long, i % 2 === 0); assert.ok(b.y >= 0.4 - 1e-9 && b.y + b.h <= 16.4 + 1e-9); });
  assert.deepEqual(quoinBlocks(3, 2, 0.5), []);
});

test('stoop steps descend from the landing and never reach it or the ground', () => {
  const s = stoopSteps(2.2, {t: 10, dir: 1, n: 7});
  assert.equal(s.length, 7);
  for (let i = 0; i < s.length; i++) {
    assert.ok(s[i].top < 2.2 && s[i].top > 0);
    if (i) { assert.ok(s[i].top < s[i - 1].top); assert.ok(s[i].t > s[i - 1].t); }
  }
  const left = stoopSteps(2.2, {t: 10, dir: -1, n: 7});
  assert.ok(left[6].t < 10);
});

test('festoon sags to its drop at the middle and meets its ends', () => {
  const p = festoonPoints(1, 3, 5, 0.4, 6);
  assert.deepEqual(p[0], [1, 5]);
  assert.ok(Math.abs(p[6][0] - 3) < 1e-9 && Math.abs(p[6][1] - 5) < 1e-9);
  assert.ok(Math.abs(p[3][1] - 4.6) < 1e-9);
});

test('splitWallsAt cuts a wall crossing the plane into two that share the cut', async () => {
  const {splitWallsAt} = await import('./canal-front-kit');
  const F = {origin: [0, 0] as [number, number], tangent: [1, 0] as [number, number], n: [0, 1] as [number, number]};
  const wall = {type: 'WallSurface', rings: [[[0, 0, 0], [10, 0, 0], [10, 16, 0], [0, 16, 0]]]};
  const roof = {type: 'RoofSurface', rings: [[[0, 16, 0], [10, 16, 0], [10, 16, -5]]]};
  const out = splitWallsAt([wall, roof], F, 4);
  assert.equal(out.length, 3);
  const xs = out.filter(s => s.type === 'WallSurface').map(s => s.rings[0].map(p => p[0]));
  assert.deepEqual(xs.map(x => [Math.min(...x), Math.max(...x)]), [[0, 4], [4, 10]]);
  assert.deepEqual(splitWallsAt([wall], F, 12), [wall]);
});

test('relief outlines: scroll band spans its box, swag sags in the middle, drop tapers to a point', () => {
  const s = scrollOutline(0.4, 1.0, 0.12);
  const xs = s.band.map(p => p[0]), ys = s.band.map(p => p[1]);
  assert.ok(Math.min(...ys) < 0 && Math.max(...ys) > 1.0 - 1e-9, 'band covers the rise');
  assert.ok(Math.min(...xs) > -0.1 && Math.max(...xs) < 0.5);
  assert.deepEqual(s.volutes.map(v => [v[0], v[1]]), [[0, 0], [0.4, 1.0]]);
  const w = swagOutline(1.5, 0.3, 0.14);
  const mid = w[6], end = w[0];
  assert.ok(mid[1] < end[1] - 0.29, 'sags by the drop');
  assert.ok(w.every(p => p[0] >= 0 && p[0] <= 1.5));
  const d = dropOutline(0.4, 1.0);
  assert.equal(Math.min(...d.map(p => p[1])), -1);
  assert.ok(Math.abs(Math.max(...d.map(p => p[0])) - 0.2) < 1e-9 && Math.abs(Math.min(...d.map(p => p[0])) + 0.2) < 1e-9, 'symmetric');
});

test('cutWallBand removes the band from walls on the plane and keeps the rest, tagged', async () => {
  const {cutWallBand} = await import('./canal-front-kit');
  const F = {origin: [0, 0] as [number, number], tangent: [1, 0] as [number, number], n: [0, 1] as [number, number]};
  // a 10 m wall with a gable to 16 m at x 5, a wall round the corner, a roof
  const wall = {type: 'WallSurface', rings: [[[0, 0, 0.1], [10, 0, 0.1], [10, 12, 0.1], [5, 16, 0.1], [0, 12, 0.1]]]};
  const side = {type: 'WallSurface', rings: [[[10, 0, 0], [10, 0, -5], [10, 12, -5], [10, 12, 0]]]};
  const roof = {type: 'RoofSurface', rings: [[[0, 12, 0], [10, 12, 0], [10, 12, -5]]]};
  const out = cutWallBand([wall, side, roof], F, 2, 8, 0, 11);
  assert.ok(out.includes(side) && out.includes(roof), 'off-plane walls and roofs untouched');
  const parts = out.filter(s => s.part).map(s => s.part).sort();
  assert.deepEqual(parts, ['above', 'left', 'right']);
  const above = out.find(s => s.part === 'above')!.rings[0];
  assert.ok(above.every(p => p[1] >= 11 - 1e-9 && p[0] >= 2 - 1e-9 && p[0] <= 8 + 1e-9));
  assert.ok(Math.abs(Math.max(...above.map(p => p[1])) - 16) < 1e-9, 'gable apex kept');
  assert.ok(above.every(p => p[2] === 0.1), 'stays on the wall plane');
  // area is conserved: removed band 6 x 11 = 66
  const area = (r: number[][]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const kept = out.filter(s => s.part).reduce((s, x) => s + area(x.rings[0]), 0);
  assert.ok(Math.abs(area(wall.rings[0]) - 66 - kept) < 1e-6);
  // a band clear of the wall leaves it as it was
  assert.deepEqual(cutWallBand([wall], F, 12, 14, 0, 5), [wall]);
  // a band from y0 > 0 keeps the piece below
  const two = cutWallBand([wall], F, 0, 10, 4, 11);
  assert.deepEqual(two.map(s => s.part).sort(), ['above', 'below']);
});

test('holeShellWalls cuts openings into on-plane shell walls of any outline, with reveals and backs', async () => {
  const {holeShellWalls} = await import('./canal-front-kit');
  const F = {origin: [0, 0] as [number, number], tangent: [1, 0] as [number, number], n: [0, 1] as [number, number]};
  // a 10 m wall whose top slopes from 6 m to 12 m, 0.1 m off the frame plane; a wall round the corner; a roof
  const wall = {type: 'WallSurface', rings: [[[0, 0, 0.1], [10, 0, 0.1], [10, 12, 0.1], [0, 6, 0.1]]]};
  const side = {type: 'WallSurface', rings: [[[10, 0, 0.1], [10, 0, -5], [10, 12, -5], [10, 12, 0.1]]]};
  const roof = {type: 'RoofSurface', rings: [[[0, 6, 0.1], [10, 12, 0.1], [10, 12, -5], [0, 6, -5]]]};
  const ops = [
    {t0: 1, t1: 2, y0: 1, y1: 3, depth: 0.2},      // fits
    {t0: 1, t1: 2, y0: 5, y1: 6.5, depth: 0.2},    // pokes through the slope at t 1-2 (top 6.6-7.2 with the margin)
    {t0: 7, t1: 9, y0: 8, y1: 10, depth: 0.2},     // under the slope at t 7-9 (top 10.2-11.4): fits
    {t0: 1.5, t1: 2.5, y0: 2, y1: 4, depth: 0.2},  // overlaps the first
  ];
  const {rest, walls, taken} = holeShellWalls([wall, side, roof], F, ops);
  assert.deepEqual(taken, [true, false, true, false]);
  assert.ok(rest.includes(side) && rest.includes(roof) && !rest.includes(wall), 'only the holed wall leaves rest');
  assert.equal(walls.length, 1);
  const w = walls[0];
  assert.ok(Math.abs(w.off - 0.1) < 1e-9, 'drawn on the shell wall plane');
  const area = (tri: number[][]) => ((tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0])) / 2;
  const faceArea = w.face.reduce((a, t) => a + area(t), 0);
  // trapezoid 10 x (6 + 12) / 2 = 90 m2, less 2 + 4 m2 of openings; every face triangle counter-clockwise (faces +o)
  assert.ok(Math.abs(faceArea - 84) < 1e-6, `face area ${faceArea}`);
  assert.ok(w.face.every(t => area(t) > 0));
  assert.equal(w.reveals.length, 16);
  assert.deepEqual(w.backs.map(b => b.k), [0, 2]);
  assert.ok(w.backs.every(b => b.tris.every(t => t.every(p => Math.abs(p[2] + 0.1) < 1e-9) && area(t) > 0)), 'backs 0.2 m behind the wall at o 0.1');
  assert.ok(w.face.every(t => t.every(p => Math.abs(p[2] - 0.1) < 1e-9)), 'face on the wall plane');
  // nothing fits: the wall is returned untouched
  const none = holeShellWalls([wall], F, [{t0: -1, t1: 0.5, y0: 1, y1: 2, depth: 0.2}]);
  assert.deepEqual(none.rest, [wall]);
  assert.equal(none.walls.length, 0);
});

test('mergePlaneWalls unites the split walls of one facade and leaves the rest', async () => {
  const {mergePlaneWalls, holeShellWalls} = await import('./canal-front-kit');
  const F = {origin: [0, 0] as [number, number], tangent: [1, 0] as [number, number], n: [0, 1] as [number, number]};
  // one front in two walls (10 m to 20 m high, then 10-20 m to 12 m) with a T-junction at (10, 12); a wall round the corner
  const a = {type: 'WallSurface', rings: [[[0, 0, 0], [10, 0, 0], [10, 12, 0], [10, 20, 0], [0, 20, 0]]]};
  const b = {type: 'WallSurface', rings: [[[10, 0, 0], [20, 0, 0], [20, 12, 0], [10, 12, 0]]]};
  const side = {type: 'WallSurface', rings: [[[20, 0, 0], [20, 0, -5], [20, 12, -5], [20, 12, 0]]]};
  const out = mergePlaneWalls([a, b, side], F);
  assert.ok(out.includes(side));
  const merged = out.filter(s => s !== side);
  assert.equal(merged.length, 1);
  const r = merged[0].rings[0];
  let area = 0;
  for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; area += p[0] * q[1] - q[0] * p[1]; }
  assert.ok(Math.abs(Math.abs(area / 2) - 320) < 1e-6, `union area ${area / 2}`);
  assert.ok(r.every(p => p[2] === 0), 'on the plane');
  // an opening across the old split now fits
  assert.deepEqual(holeShellWalls(merged, F, [{t0: 8, t1: 12, y0: 2, y1: 4, depth: 0.2}]).taken, [true]);
  assert.deepEqual(holeShellWalls([a, b], F, [{t0: 8, t1: 12, y0: 2, y1: 4, depth: 0.2}]).taken, [false]);
  // a lone wall comes back as the same object
  const lone = mergePlaneWalls([a, side], F);
  assert.ok(lone.length === 2 && lone.includes(a) && lone.includes(side));
});

test('fitWallPlane recovers a tilted wall plane', async () => {
  const {fitWallPlane} = await import('./canal-front-kit');
  const [a, b, c] = fitWallPlane([[0, 0, 0.1], [10, 0, 0.15], [10, 12, 0.03], [0, 12, -0.02]]);
  assert.ok(Math.abs(a - 0.1) < 1e-9 && Math.abs(b - 0.005) < 1e-9 && Math.abs(c + 0.01) < 1e-9, `${a} ${b} ${c}`);
});

test('weldTJunctions inserts a neighbour vertex lying on an edge, and leaves a welded shell equal', async () => {
  const {weldTJunctions} = await import('./canal-front-kit');
  // a 4 m tall wall at x = 0 and two stacked walls beside it at z = 0..1, split at y = 1.5
  const tall = {type: 'WallSurface', rings: [[[0, 0, 0], [0, 0, 1], [0, 4, 1], [0, 4, 0]]]};
  const low = {type: 'WallSurface', rings: [[[0, 0, 1], [1, 0, 1], [1, 1.5, 1], [0, 1.5, 1]]]};
  const high = {type: 'WallSurface', rings: [[[0, 1.5, 1], [1, 1.5, 1], [1, 4, 1], [0, 4, 1]]]};
  const out = weldTJunctions([tall, low, high]);
  assert.deepEqual(out[0].rings[0], [[0, 0, 0], [0, 0, 1], [0, 1.5, 1], [0, 4, 1], [0, 4, 0]]);
  assert.equal(out[1], low);
  assert.equal(out[2], high);
  const again = weldTJunctions(out);
  assert.deepEqual(again.map(s => s.rings), out.map(s => s.rings));
});
