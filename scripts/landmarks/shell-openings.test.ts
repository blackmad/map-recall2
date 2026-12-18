import assert from 'node:assert/strict';
import test from 'node:test';
import type {Frame} from './nearbar-kit';
import {archOutline, cutShellOpenings, rectOutline, revealTriangles} from './shell-openings';
import {planarPolygon, type Surface} from './worship-shell';

// a wall along +x facing -z (n = [-tz, tx] with tangent [1, 0] gives n = [0, 1]: facing +z)
const f: Frame = {origin: [0, 0], tangent: [1, 0], n: [0, 1]};
const wall = (t0: number, t1: number, o = 0, h = 10): Surface => ({type: 'WallSurface', rings: [[[t0, 0, o], [t1, 0, o], [t1, h, o], [t0, h, o], [t0, 0, o]]]});
const area = (g: ReturnType<typeof planarPolygon>) => {
  const p = g!.getAttribute('position'), idx = g!.getIndex()!;
  let a = 0, nz = 0;
  for (let k = 0; k < idx.count; k += 3) {
    const [A, B, C] = [0, 1, 2].map(j => [p.getX(idx.getX(k + j)), p.getY(idx.getX(k + j)), p.getZ(idx.getX(k + j))]);
    const u = B.map((v, i) => v - A[i]), v = C.map((x, i) => x - A[i]);
    const z = u[0] * v[1] - u[1] * v[0];
    a += Math.abs(z) / 2; nz += z;
  }
  return {a, nz};
};

test('cutShellOpenings: a hole across two coplanar walls is cut from both; facing and plane kept; other walls untouched', () => {
  const side: Surface = {type: 'WallSurface', rings: [[[0, 0, 0], [0, 0, -5], [0, 10, -5], [0, 10, 0]]]};
  const roof: Surface = {type: 'RoofSurface', rings: [[[0, 10, 0], [10, 10, 0], [10, 10, -5]]]};
  const srcs = [wall(0, 4, 0.02), wall(4, 10, 0.02), side, roof];
  const out = cutShellOpenings(srcs, f, [rectOutline(3, 5, 2, 4)]);
  assert.equal(out.length, 4);
  assert.equal(out[2], side);
  assert.equal(out[3], roof);
  const before = srcs.slice(0, 2).map(s => area(planarPolygon(s.rings)));
  const after = out.slice(0, 2).map(s => area(planarPolygon(s.rings)));
  assert.ok(Math.abs(after[0].a - (before[0].a - 2)) < 1e-6 && Math.abs(after[1].a - (before[1].a - 2)) < 1e-6, `areas ${after.map(a => a.a)}`);
  // still facing +z, still 2 cm off the frame line
  for (const s of after) assert.ok(s.nz > 0);
  for (const s of out.slice(0, 2)) for (const r of s.rings) for (const p of r) assert.ok(Math.abs(p[2] - 0.02) < 1e-9);
});

test('cutShellOpenings: a hole splitting a wall appends the second piece; an outline on no wall throws', () => {
  const out = cutShellOpenings([wall(0, 10)], f, [rectOutline(4, 6, -1, 11)]);
  assert.equal(out.length, 2);
  assert.throws(() => cutShellOpenings([wall(0, 10, 0.5)], f, [rectOutline(4, 6, 2, 4)]), /overlap no shell wall/);
});

test('revealTriangles: one quad per edge from the face back, each facing into the opening', () => {
  const tris = revealTriangles(f, rectOutline(1, 3, 2, 5), 0, -0.2);
  assert.equal(tris.length, 4 * 2 * 9);
  for (let k = 0; k < tris.length; k += 9) {
    const A = tris.slice(k, k + 3), B = tris.slice(k + 3, k + 6), C = tris.slice(k + 6, k + 9);
    const u = B.map((v, i) => v - A[i]), v = C.map((x, i) => x - A[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const c = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
    // from the face centre (2, 3.5) the inward normal points back towards the centre
    assert.ok(n[0] * (2 - c[0]) + n[1] * (3.5 - c[1]) > 0, `triangle ${k / 9} faces out of the opening`);
    for (const z of [A[2], B[2], C[2]]) assert.ok(z <= 1e-9 && z >= -0.2 - 1e-9);
  }
});

test('archOutline: the archSlab outline, bottom at y, crown at y + h', () => {
  const o = archOutline(2, 1, 1.2, 2.8, 10);
  const ys = o.map(p => p[1]), ts = o.map(p => p[0]);
  assert.ok(Math.abs(Math.min(...ys) - 1) < 1e-9 && Math.abs(Math.max(...ys) - 3.8) < 1e-9);
  assert.ok(Math.abs(Math.min(...ts) - 1.4) < 1e-9 && Math.abs(Math.max(...ts) - 2.6) < 1e-9);
  assert.equal(o.length, 3 + 20);
});
