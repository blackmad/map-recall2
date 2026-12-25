import test from 'node:test';
import assert from 'node:assert/strict';
import { levelAtWalls, readGroundWalls, wallFaces, WallIndex, type GroundWall, type WallLevelling } from './groundWalls.js';
import type { MeshArrays } from './drape.js';

/** A wall along y = 0 from x = 0 to 20, the lower ground (0 m) north of it, the higher (3 m) south; the scan smears it over 3 m each way. */
const wall: GroundWall = { ax: 0, ay: 0, bx: 20, by: 0, low: 3, high: 3 };
const ground = (_x: number, y: number) => 3 * Math.min(1, Math.max(0, 0.5 - y / 6));
const o = (extra: Partial<WallLevelling> = {}): WallLevelling => ({ walls: new WallIndex([wall]), ground, drawn: ground, ...extra });
const quad = (x0: number, y0: number, x1: number, y1: number, lift = 0): MeshArrays => ({ positions: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap(([x, y]) => [x, y, ground(x, y) + lift]), uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3] });
const corners = (m: MeshArrays) => m.indices.map(i => [m.positions[i * 3], m.positions[i * 3 + 1], m.positions[i * 3 + 2]]);

test('the pavement before a wall lies level up to it, the ground behind it keeps its own height', () => {
  const built = { paving: quad(5, 0, 15, 4), park: quad(5, -4, 15, 0) };
  assert.ok(levelAtWalls(built, o()) > 0);
  for (const [, , z] of corners(built.paving)) assert.ok(Math.abs(z) < 1e-6, `pavement at ${z}`);
  for (const [, , z] of corners(built.park)) assert.ok(Math.abs(z - 3) < 1e-6, `lawn at ${z}`);
});

test('a triangle across the wall is cut along it, and nothing of it is lost', () => {
  const built = { land: quad(5, -4, 15, 4) };
  levelAtWalls(built, o());
  const m = built.land;
  let area = 0;
  for (let t = 0; t < m.indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => m.indices[t + k] * 3), P = m.positions;
    area += ((P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a])) / 2;
    const ys = [P[a + 1], P[b + 1], P[c + 1]], zs = [P[a + 2], P[b + 2], P[c + 2]];
    assert.ok(Math.min(...ys) >= -1e-6 || Math.max(...ys) <= 1e-6, 'a triangle still crosses the wall');
    assert.ok(Math.max(...zs) - Math.min(...zs) < 1e-6, 'a triangle still climbs the wall');
  }
  assert.ok(Math.abs(area - 80) < 1e-6, `area ${area}`);
});

test('a deck over the wall, ground past its ends and a place set aside stay as they are', () => {
  for (const [mesh, extra] of [[quad(5, -4, 15, 4, 5), {}], [quad(40, -4, 50, 4), {}], [quad(5, -4, 15, 4), { off: () => true }]] as const) {
    const built = { asphalt: mesh }, before = corners(mesh);
    assert.equal(levelAtWalls(built, o(extra)), 0);
    assert.deepEqual(corners(built.asphalt), before);
  }
});

test('a rider stands level on both sides, and the ground away from the wall is the relief', () => {
  const { walls } = o();
  assert.ok(Math.abs(walls.ride(10, 0.2, ground)) < 1e-6);
  assert.ok(Math.abs(walls.ride(10, -0.2, ground) - 3) < 1e-6);
  assert.equal(walls.ride(60, 0.2, ground), ground(60, 0.2));
});

test('the wall reaches from under the lower ground to over the higher, once, in the cell that owns it', () => {
  const m = wallFaces(() => true, o()), z = m.positions.filter((_, i) => i % 3 === 2);
  assert.ok(Math.min(...z) < -0.2 && Math.max(...z) > 3 && Math.max(...z) < 3.2);
  assert.equal(wallFaces(() => false, o()).indices.length, 0);
});

test('the extract reads back as metres', () => {
  assert.deepEqual(readGroundWalls({ version: 1, source: '', walls: [100, -250, 1000, 50, 30, 15] }), [{ ax: 1, ay: -2.5, bx: 11, by: -2, low: 3, high: 1.5 }]);
});
