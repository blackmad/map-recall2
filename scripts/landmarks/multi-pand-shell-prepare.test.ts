import test from 'node:test';
import assert from 'node:assert/strict';
import {dropPartyWalls, toRing} from './multi-pand-shell-prepare.ts';
import {bays} from './harmoniehof-builder.ts';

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
