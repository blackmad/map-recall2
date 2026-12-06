import test from 'node:test';
import assert from 'node:assert/strict';
import {clipWall, dropPartyWalls, toRing, unbacked} from './multi-pand-shell-prepare.ts';
import {bays} from './harmoniehof-builder.ts';
import {nudgeColumns, roofAt, towerTop} from './harmoniehof-flats-builder.ts';
import {moduleKinds} from './cooperatiehof-builder.ts';
import {cantedBays, fitOn, flatLayout, looksIntoCourt, pandModules, squareStubs} from './stuyt-israels-builder.ts';

const wall = (x0: number, z0: number, x1: number, z1: number, top: number) => ({type: 'WallSurface', rings: [[[x0, top, z0], [x0, 0, z0], [x1, 0, z1], [x1, top, z1]]]});
const A = [[0, 0], [10, 0], [10, 8], [0, 8]], B = [[10, 0], [20, 0], [20, 8], [10, 8]];

test('toRing measures the distance to the outline', () => {
  assert.equal(toRing(A, 5, -2), 2);
  assert.equal(toRing(A, 5, 4), 4);
});

test('a shared wall of equal height is dropped from both panden; outer walls stay', () => {
  const r = dropPartyWalls([A, B], [[wall(10, 0, 10, 8, 9), wall(0, 0, 10, 0, 9)], [wall(10, 8, 10, 0, 9), wall(10, 0, 20, 0, 9)]]);
  assert.equal(r.dropped, 2);
  assert.equal(r.surfaces.length, 2);
  assert.deepEqual(r.pandOf, [0, 1]);
});

test('the taller side of a step keeps its party wall (the face above the lower roof)', () => {
  const r = dropPartyWalls([A, B], [[wall(10, 0, 10, 8, 12)], [wall(10, 8, 10, 0, 9)]]);
  assert.equal(r.dropped, 1);
  assert.equal(r.pandOf[0], 0);
});

test('Harmoniehof bays: an erker face carries one wide bay, a recess door / wide / door, a 16 m front five bays', () => {
  assert.deepEqual(bays(1.5), []);
  assert.deepEqual(bays(2.8).map(b => b.wide), [true]);
  assert.deepEqual(bays(8.2).map(b => b.wide), [false, true, false]);
  const five = bays(16);
  assert.deepEqual(five.map(b => b.wide), [true, false, true, false, true]);
  assert.ok(Math.abs(five[2].s - 8) < 1e-9);
});

test('levelToCommonGround raises a pand above its foot by its ground difference; equal grounds change nothing', async () => {
  const {levelToCommonGround} = await import('./multi-pand-shell-prepare.ts');
  const s = [wall(0, 0, 10, 0, 9), wall(10, 0, 20, 0, 9)];
  assert.deepEqual(levelToCommonGround(s, [0, 1], [0.4, 0.4]), s);
  const out = levelToCommonGround(s, [0, 1], [0.4, 0.5]);
  assert.equal(out[0], s[0]);
  assert.deepEqual(out[1].rings[0].map(p => p[1]), [9.1, 0, 0, 9.1]);
});

test('snapAcrossPands closes a seam between panden but never moves one pand on its own', async () => {
  const {snapAcrossPands} = await import('./multi-pand-shell-prepare.ts');
  const a = wall(0, 0, 10, 0, 9), b = wall(10.04, 0, 20, 0, 9);
  const [sa, sb] = snapAcrossPands([a, b], [0, 1]);
  assert.deepEqual(sa.rings[0][2], [10.02, 0, 0]);
  assert.deepEqual(sb.rings[0][0], [10.02, 9, 0]);
  assert.deepEqual(sa.rings[0][0], [0, 9, 0]);
  const same = [wall(0, 0, 10, 0, 9), wall(10.04, 0, 20, 0, 9)];
  assert.deepEqual(snapAcrossPands(same, [0, 0]), same);
});

test('a step wall at a seam faces the street and stays, though it lies on the neighbour\'s outline', () => {
  // A stands 0.12 m ahead of B (inside the 0.15 m outline tolerance): A's step wall at x = 10 lies on B's outline but has the
  // street behind it, so it stays; the shared walls further back are dropped from both
  const A2 = [[0, -0.12], [10, -0.12], [10, 8], [0, 8]];
  const r = dropPartyWalls([A2, B], [[wall(10, -0.12, 10, 0, 9), wall(10, 0, 10, 8, 9)], [wall(10, 8, 10, 0, 9)]]);
  assert.equal(r.dropped, 2);
  assert.deepEqual(r.pandOf, [0]);
  assert.equal(r.surfaces[0].rings[0][0][2], -0.12);
});

test('nudgeColumns slides a seam-straddling column clear and pushes the next one on; unfit columns stay put', () => {
  // one seam at 7.68 (pieces 0.57-7.68 and 7.68-14.65, 0.12 m clear of each end), 1 m windows on a 1.6 m pitch
  const fit = (s: number) => [[0.57, 7.68], [7.68, 14.65]].some(([p, q]) => s - 0.5 >= p + 0.12 && s + 0.5 <= q - 0.12);
  const out = nudgeColumns([6.0, 7.6, 9.2, 10.8], 1, 0.75, fit);
  assert.equal(out[0], 6.0);
  assert.ok(fit(out[1]) && Math.abs(out[1] - 8.35) < 1e-6, `seam column at ${out[1]}`);
  assert.ok(out[2] - out[1] >= 1.25 - 1e-9 && fit(out[2]));
  assert.ok(Math.abs(out[3] - 10.85) < 1e-6, "the push carries on while the pier is short");
  // no slide within reach: returned unmoved
  assert.deepEqual(nudgeColumns([7.6], 1, 0.3, fit), [7.6]);
  // every column already fits: unchanged
  assert.deepEqual(nudgeColumns([2, 3.6, 5.2], 1, 0.7, fit), [2, 3.6, 5.2]);
});

test('towerTop clears a roof just above or below it; roofAt reads the highest roof plane over a point', () => {
  assert.equal(towerTop(15.2, 15.23), 15.63);
  assert.equal(towerTop(15.2, 13.0), 15.2);
  assert.equal(towerTop(15.2, -Infinity), 15.2);
  const roof = (y0: number, y1: number) => ({type: 'RoofSurface', rings: [[[0, y0, 0], [10, y1, 0], [10, y1, 10], [0, y0, 10]]]});
  const src = {surfaces: [roof(10, 12), roof(13, 13), {type: 'WallSurface', rings: [[[0, 0, 0], [10, 0, 0], [10, 20, 0]]]}]} as never;
  assert.ok(Math.abs(roofAt(src, 5, 5) - 13) < 1e-9);
  assert.ok(Math.abs(roofAt({surfaces: [roof(10, 12)]} as never, 5, 5) - 11) < 1e-9);
  assert.equal(roofAt(src, 20, 5), -Infinity);
});

test('Coöperatiehof front module: a door bay at every third column from the second; short fronts are all windows', () => {
  assert.deepEqual(moduleKinds(3), ['wide', 'door', 'wide']);
  assert.deepEqual(moduleKinds(7), ['wide', 'door', 'wide', 'wide', 'door', 'wide', 'wide']);
  assert.deepEqual(moduleKinds(2), ['wide', 'wide']);
  assert.deepEqual(moduleKinds(0), []);
});

test('stuyt cantedBays finds a bay whose cheeks run out, not the recess between two bays', () => {
  const run = (a: [number, number], b: [number, number], n: [number, number]) => ({a, b, n, len: Math.hypot(b[0] - a[0], b[1] - a[1])});
  const bay = [run([-3, 0], [0, 0], [0, 1]), run([0, 0], [0.5, 0.6], [-0.77, 0.64]), run([0.5, 0.6], [2, 0.6], [0, 1]), run([2, 0.6], [2.5, 0], [0.77, 0.64]), run([2.5, 0], [5, 0], [0, 1])];
  const found = cantedBays(bay);
  assert.equal(found.length, 1);
  assert.equal(found[0].front, 2);
  assert.deepEqual(found[0].cheeks, [1, 3]);
  const recess = [run([0, 0], [0.5, -0.6], [0.77, 0.64]), run([0.5, -0.6], [2, -0.6], [0, 1]), run([2, -0.6], [2.5, 0], [-0.77, 0.64])];
  assert.equal(cantedBays(recess).length, 0);
});

test('stuyt flatLayout puts the portiek at the end of the longest piece and a column in the rest', () => {
  assert.deepEqual(flatLayout(6, [[0, 6]]), {porch: 3, cols: []});
  const l = flatLayout(10, [[0, 4], [4, 10]]);
  assert.equal(l.porch, 7.25);
  assert.deepEqual(l.cols, [2.375]);
  assert.deepEqual(flatLayout(2, [[0, 2]]), {porch: null, cols: []});
});

test('stuyt pandModules: bay houses put the portiek away from the bay, a house without one backs onto its neighbour', () => {
  const m = pandModules([{p: 0, q: 8, bay: 7}, {p: 8, q: 16, bay: 9}, {p: 16, q: 24, bay: null}]);
  assert.deepEqual(m.porches, [2.75, 13.25, 18.75]);
  assert.deepEqual(m.cols, [22.4]);
});

test('stuyt fitOn slides an opening off a piece seam, or gives up past max', () => {
  const pieces = [{p: 0, q: 3}, {p: 3, q: 6}];
  assert.equal(fitOn(pieces, 1.5, 1), 1.5);
  assert.equal(fitOn(pieces, 3, 1), null);
  assert.ok(Math.abs((fitOn(pieces, 3, 1, 0.7) ?? 0) - 2.35) < 1e-9);
});

test('stuyt looksIntoCourt tests the point 1.5 m out against the court rectangle', () => {
  const c = {rd: [110, 210] as [number, number], theta: 0, hu: 5, hv: 3};
  assert.equal(looksIntoCourt(c, [100, 200], [1, 0], 4, -10), true);
  assert.equal(looksIntoCourt(c, [100, 200], [-1, 0], 4, -10), false);
  assert.equal(looksIntoCourt(c, [100, 200], [0, -1], 10, -6), true);
  assert.equal(looksIntoCourt(c, [100, 200], [0, 1], 10, 1), false);
});

test('unbacked/clipWall: a party wall keeps only the stretch its neighbour does not back', () => {
  const wall = (z0: number, z1: number) => ({type: 'WallSurface', rings: [[[0, 0, z0], [0, 0, z1], [0, 10, z1], [0, 10, z0]]]});
  assert.deepEqual(unbacked([0, 0, 0], [0, 0, 4], [wall(0, 4)]), []);
  assert.deepEqual(unbacked([0, 0, 0], [0, 0, 4], [wall(0, 2), wall(2.03, 4)]), []);
  // the jog: the neighbour backs 0-3.6 m of the wall, 3.6-4 m stays open to the court
  const gaps = unbacked([0, 0, 0], [0, 0, 4], [wall(0, 3.6)]);
  assert.equal(gaps.length, 1);
  assert.ok(Math.abs(gaps[0][0] - 3.6) < 1e-9 && gaps[0][1] === 4);
  const cut = clipWall(wall(0, 4), [0, 0, 0], [0, 0, 4], 3.6, 4);
  assert.deepEqual(cut.rings[0].map(p => p.map(v => Math.round(v * 100) / 100)), [[0, 0, 3.6], [0, 0, 4], [0, 10, 4], [0, 10, 3.6]]);
});

test('stuyt squareStubs turns a short wall a degree off the street onto it, its shared corners following', () => {
  const wall = (a: number[], b: number[]) => ({type: 'WallSurface', rings: [[[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 10, b[1]], [a[0], 10, a[1]]]]});
  // a 10 m wall along x, a 0.16 m stub 1.2 degrees off it, a roof corner on the stub's end
  const stubEnd = [10.16, 0.0034];
  const src = {surfaces: [wall([0, 0], [10, 0]), wall([10, 0], stubEnd), {type: 'RoofSurface', rings: [[[stubEnd[0], 10, stubEnd[1]], [0, 10, 0], [0, 10, 5]]]}]};
  const out = squareStubs(src as never);
  const stub = out.surfaces[1].rings[0];
  // the stub now runs along x: its two ends at one z
  assert.ok(Math.abs(stub[0][2] - stub[1][2]) < 1e-9);
  // its free end moved 3.4 mm (pivoting on the long wall's corner) and the roof corner on it moved with it
  assert.ok(Math.hypot(stub[1][0] - stubEnd[0], stub[1][2] - stubEnd[1]) < 0.004);
  assert.deepEqual(out.surfaces[2].rings[0][0], stub[2].length ? [stub[1][0], 10, stub[1][2]] : null);
  // the long wall is untouched; a stub square to it is left alone
  assert.deepEqual(out.surfaces[0], src.surfaces[0]);
  assert.equal(squareStubs({surfaces: [wall([0, 0], [10, 0]), wall([10, 0], [10, 0.3])]} as never).surfaces[1].rings[0][1][2], 0.3);
});
