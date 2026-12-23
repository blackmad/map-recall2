import assert from 'node:assert/strict';
import test from 'node:test';
import { LIFT_M, liftOverlaps } from './liftOverlaps.ts';

/** Two triangles, a rectangle in the plane z facing +z. */
const quad = (x0: number, y0: number, x1: number, y1: number, z: number) => [x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z];
const zOf = (p: Float32Array, face: number) => p[face * 9 + 2];

test('a pane in its wall comes 12 cm out, whichever is listed first; the wall stays', () => {
  for (const z of [0, 0.03, -0.03]) {
    const p = new Float32Array([...quad(2, 2, 3, 4, z), ...quad(0, 0, 10, 10, 0)]);
    assert.equal(liftOverlaps(p, f => (f < 2 ? 1 : 0)), 2);
    assert.ok(Math.abs(zOf(p, 0) - LIFT_M) < 1e-5 && Math.abs(zOf(p, 1) - LIFT_M) < 1e-5);
    assert.equal(zOf(p, 2), 0);
  }
});

test('a frame on the pane on the wall: each stands before the one it lies on', () => {
  const p = new Float32Array([...quad(0, 0, 10, 10, 0), ...quad(2, 2, 5, 5, 0), ...quad(2, 2, 5, 2.5, 0)]);
  liftOverlaps(p, f => f >> 1);
  assert.ok(Math.abs(zOf(p, 2) - LIFT_M) < 1e-5 && Math.abs(zOf(p, 4) - 2 * LIFT_M) < 1e-5);
});

test('left alone: a pane beside the wall, well before it, behind it, facing the other way, or of its own material', () => {
  const wall = quad(0, 0, 10, 10, 0), back = [...quad(2, 2, 3, 4, 0)];
  for (let i = 0; i < 18; i += 9) for (let k = 0; k < 3; k++) [back[i + 3 + k], back[i + 6 + k]] = [back[i + 6 + k], back[i + 3 + k]];
  for (const pane of [quad(11, 2, 12, 4, 0), quad(2, 2, 3, 4, 0.3), quad(2, 2, 3, 4, -0.2), back]) assert.equal(liftOverlaps(new Float32Array([...wall, ...pane]), f => f >> 1), 0);
  assert.equal(liftOverlaps(new Float32Array([...wall, ...quad(2, 2, 3, 4, 0)]), () => 0), 0);
});
