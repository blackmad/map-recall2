import { test } from 'node:test';
import assert from 'node:assert/strict';
import earcut from 'earcut';
import { fatTriangles } from './fatTriangles.js';

const area = (xy: readonly number[], t: readonly number[]) => { let a = 0; for (let i = 0; i < t.length; i += 3) { const [p, q, r] = [t[i] * 2, t[i + 1] * 2, t[i + 2] * 2]; a += Math.abs((xy[q] - xy[p]) * (xy[r + 1] - xy[p + 1]) - (xy[q + 1] - xy[p + 1]) * (xy[r] - xy[p])) / 2; } return a; };
/** The narrowest height of any triangle over its longest edge. */
const narrow = (xy: readonly number[], t: readonly number[]) => { let w = Infinity; for (let i = 0; i < t.length; i += 3) { const v = [t[i], t[i + 1], t[i + 2]].map(k => [xy[k * 2], xy[k * 2 + 1]]), l = Math.max(...v.map((p, k) => Math.hypot(p[0] - v[(k + 1) % 3][0], p[1] - v[(k + 1) % 3][1]))); w = Math.min(w, 2 * area(xy, [t[i], t[i + 1], t[i + 2]]) / l); } return w; };

test('a street strip with corners every few metres on both sides keeps its area and loses its needles', () => {
  const xy: number[] = [];
  for (let x = 0; x <= 60; x += 3) xy.push(x, Math.sin(x / 9) * 2);
  for (let x = 60; x >= 0; x -= 3) xy.push(x, 6 + Math.sin(x / 9) * 2);
  const before = earcut(xy), after = fatTriangles(xy, before);
  assert.equal(after.length, before.length);
  assert.ok(Math.abs(area(xy, after) - area(xy, before)) < 1e-9);
  assert.ok(narrow(xy, after) > 2 && narrow(xy, after) >= narrow(xy, before), `${narrow(xy, before)} → ${narrow(xy, after)}`);
});

test('a hole and an inward corner stay open', () => {
  const xy = [0, 0, 20, 0, 20, 10, 10, 4, 0, 10, 4, 1, 4, 3, 8, 3, 8, 1], before = earcut(xy, [5]), after = fatTriangles(xy, before);
  assert.ok(Math.abs(area(xy, after) - area(xy, before)) < 1e-9);
  for (let i = 0; i < after.length; i += 3) {
    const cx = (xy[after[i] * 2] + xy[after[i + 1] * 2] + xy[after[i + 2] * 2]) / 3, cy = (xy[after[i] * 2 + 1] + xy[after[i + 1] * 2 + 1] + xy[after[i + 2] * 2 + 1]) / 3;
    assert.ok(!(cx > 4 && cx < 8 && cy > 1 && cy < 3), 'nothing in the hole');
  }
});

test('where `stay` holds the triangles are left alone, and the rest is flipped', () => {
  const xy: number[] = [];
  for (let x = 0; x <= 60; x += 3) xy.push(x, 0);
  for (let x = 60; x >= 0; x -= 3) xy.push(x, 6);
  const before = earcut(xy), sorted = (t: readonly number[]) => Array.from({ length: t.length / 3 }, (_, i) => t.slice(i * 3, i * 3 + 3).sort((a, b) => a - b).join()).sort();
  assert.notDeepEqual(sorted(fatTriangles(xy, before)), sorted(before));
  assert.deepEqual(sorted(fatTriangles(xy, before, () => true)), sorted(before));
});
