import assert from 'node:assert/strict';
import test from 'node:test';
import { plainWallUv, unsmear } from '../../src/canalRecall/threeBuildingMesh.ts';
import { looseTrim, onPanel, paintedPier, smearedWall, type WallTri } from './facadeFaults.ts';

/** The lower triangle of a wall piece along x (metres), facing -y. */
const wall = (w: number, z0: number, z1: number, uv: { u0: number; u1: number; v0: number; v1: number }, tint = [120, 90, 70], kind: WallTri['kind'] = 'plain'): WallTri =>
  ({ kind, p: [[0, 0, z0], [w, 0, z0], [w, 0, z1]], uv: [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1]], tint });

test('the pillars at Kalverstraat 219: one brick cell over 0.3 m by the whole height is a fault, to scale it is not', () => {
  assert.equal(smearedWall(wall(0.3, 0, 12, { u0: 0, u1: 1, v0: 0, v1: 1 }), 0), true);
  assert.equal(smearedWall(wall(0.3, 0, 12, plainWallUv(0.3, 0, 12)), 0), false);
});

test('a short edge drawn with a whole plain cell goes back to scale, a normal one keeps its cell', () => {
  const q = { e: { len: 1.11 }, along0: 0, along1: 1, z0: 0, z1: 3.72, u0: 0, u1: 1, v1: 1 };
  unsmear(q);
  assert.ok(Math.abs(q.u1 - 1.11 / 5) < 1e-9 && Math.abs(q.v1 - 3.72 / 3) < 1e-9);
  const ok = { e: { len: 5.3 }, along0: 0, along1: 1, z0: 0, z1: 3.2, u0: 0, u1: 1, v1: 1 };
  unsmear(ok);
  assert.equal(ok.u1, 1);
});

test('the green strip at Kalverstraat 11: a pier in the shop\'s paint under a brown wall is a fault, in the wall\'s colour it is not', () => {
  const upper = { ...wall(5, 3.6, 12, plainWallUv(5, 3.6, 12)), p: [[0, 0, 3.6], [0, 0, 12], [5, 0, 3.6]] };
  const green = wall(0.3, 0, 3.6, plainWallUv(0.3, 0, 3.6), [40, 110, 70]), brown = wall(0.3, 0, 3.6, plainWallUv(0.3, 0, 3.6));
  assert.equal(paintedPier(green, [green, upper], 0), true);
  assert.equal(paintedPier(brown, [brown, upper], 0), false);
});

test('the white lines at Kalverstraat 113: a sill with only plain wall above and below is a fault, beside a window it is not', () => {
  const full = (kind: WallTri['kind']): WallTri => ({ kind, p: [[-9, 0, 0], [9, 0, 0], [0, 0, 20]], uv: [], tint: [0, 0, 0] });
  const sill = { frame: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 }, x: 0, z0: 4, z1: 4.08 };
  assert.equal(looseTrim(sill, [full('plain')]), true);
  assert.equal(looseTrim(sill, [full('cell')]), false);
});

test('the grooves of a closed garage door lie on its leaf; a sill on brick, or over a flat strip, does not', () => {
  const frame = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 }, groove = { frame, x: 2, z0: 1, z1: 1.024 };
  assert.equal(onPanel(groove, [{ frame, x0: 1, x1: 3, z0: 0.02, z1: 2.15 }]), true);
  assert.equal(onPanel(groove, [{ frame, x0: 4, x1: 6, z0: 0.02, z1: 2.15 }]), false, 'the next door');
  assert.equal(onPanel(groove, [{ frame, x0: 1, x1: 3, z0: 1, z1: 1.024 }]), false, 'itself');
  assert.equal(onPanel(groove, [{ frame: { ...frame }, x0: 1, x1: 3, z0: 0.02, z1: 2.15 }]), false, 'another wall');
});
