import test from 'node:test';
import assert from 'node:assert/strict';
import { closeGreenCracks } from './greenCracks.js';
import type { MeshArrays } from './drape.js';

/** A level or sloping rectangle; `z` at its left and right side. */
const box = (x0: number, y0: number, x1: number, y1: number, z0 = 0, z1 = z0): MeshArrays => ({ positions: [x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0], uvs: [x0, y0, x1, y0, x1, y1, x0, y1], indices: [0, 1, 2, 0, 2, 3] });
const flat = () => 0;
const area = (m: MeshArrays, from: number) => { let a = 0; for (let t = from * 3; t < m.indices.length; t += 3) { const [i, j, k] = [m.indices[t] * 3, m.indices[t + 1] * 3, m.indices[t + 2] * 3], p = m.positions; a += ((p[j] - p[i]) * (p[k + 1] - p[i + 1]) - (p[j + 1] - p[i + 1]) * (p[k] - p[i])) / 2; } return a; };

test('two lawns 40 cm apart meet in the middle, each in its own material, facing up', () => {
  const layers = { garden: box(0, 0, 5, 4, 0.1), park: box(5.4, 0, 10, 4, 0.2) };
  const { m, from } = closeGreenCracks(layers, flat);
  assert.ok(Math.abs(m - 8) < 1e-6, `${m} m of border`);
  assert.ok(Math.abs(area(layers.garden, 2) - 0.8) < 1e-6 && Math.abs(area(layers.park, 2) - 0.8) < 1e-6);
  // The new vertices reach the middle at the mean height.
  const p = layers.garden.positions; let middle = 0;
  for (let v = 4; v < p.length / 3; v++) if (Math.abs(p[v * 3] - 5.2) < 1e-6) { middle++; assert.ok(Math.abs(p[v * 3 + 2] - 0.15) < 1e-6); }
  assert.ok(middle > 0);
  assert.equal(from.get('garden')!.length, layers.garden.indices.length / 3 - 2);
});

test('grass sunk under the greens neither stops a strip nor counts as a side (Rietzangerweg, 52.38717, 4.91706)', () => {
  const layers = { garden: box(0, 0, 5, 4, 0.02), park: box(5.4, 0, 10, 4, 0.02), lawn: box(4, 0, 5.2, 4, -0.15) };
  assert.ok(Math.abs(closeGreenCracks(layers, flat).m2 - 1.6) < 1e-6);
  assert.equal(layers.lawn.indices.length, 6);
});

test('left alone: a path in between, a wide gap, a step of the land, lawns that touch', () => {
  for (const layers of [
    { garden: box(0, 0, 5, 4), park: box(5.4, 0, 10, 4), paving: box(5, 0, 5.4, 4) },
    { garden: box(0, 0, 5, 4), park: box(6, 0, 10, 4) },
    { garden: box(0, 0, 5, 4), park: box(5.4, 0, 10, 4, 0.5) },
    { garden: box(0, 0, 5, 4), park: box(5, 0, 10, 4) },
  ]) assert.equal(closeGreenCracks(layers, flat).m, 0);
});
