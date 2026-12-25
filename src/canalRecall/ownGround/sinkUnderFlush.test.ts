import assert from 'node:assert/strict';
import test from 'node:test';
import { reliefGrid, type MeshArrays } from './drape.js';
import { FLUSH_SINK_M, FLUSH_SINK_VISIBLE_M, sinkUnderFlush } from './sinkUnderFlush.js';

/** The height of a mesh at a point (the highest triangle over it), NaN off the mesh. */
const heightAt = (m: MeshArrays, x: number, y: number): number => {
  let best = NaN;
  const p = m.positions;
  for (let t = 0; t < m.indices.length; t += 3) {
    const [a, b, c] = [m.indices[t] * 3, m.indices[t + 1] * 3, m.indices[t + 2] * 3];
    const d = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1]);
    const u = ((x - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (y - p[a + 1])) / d, v = ((p[b] - p[a]) * (y - p[a + 1]) - (x - p[a]) * (p[b + 1] - p[a + 1])) / d;
    if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
    const z = p[a + 2] + u * (p[b + 2] - p[a + 2]) + v * (p[c + 2] - p[a + 2]);
    if (!(z <= best)) best = z;
  }
  return best;
};
const slope = (x: number) => 0.2 * x;
const land = () => reliefGrid(0, 0, 40, 40, 5, slope, () => true);
/** A flush path 7 m wide across the slope. */
const path = (x: number, _y: number) => x > 16 && x < 23;

test('on a slope the land goes down under a flush piece and stays beside it', () => {
  const m = sinkUnderFlush(land(), path, path, FLUSH_SINK_VISIBLE_M);
  for (let y = 1.3; y < 39; y += 2.9) {
    assert.ok(heightAt(m, 19.5, y) < slope(19.5) - FLUSH_SINK_M * 0.5, `under the path at ${y}`);
    for (let x = 0.7; x < 40; x += 0.9) if (!path(x, y)) assert.ok(slope(x) - heightAt(m, x, y) < FLUSH_SINK_VISIBLE_M + 1e-6, `beside the path at ${x}, ${y}`);
  }
});

test('where something else covers the ground beside the piece, the land goes down whole', () => {
  const m = sinkUnderFlush(land(), path, () => true, FLUSH_SINK_VISIBLE_M);
  assert.ok(Math.abs(slope(20) - heightAt(m, 20, 20) - FLUSH_SINK_M) < 1e-6);
});

test('a mesh no flush piece reaches is handed back as it is', () => {
  const m = land();
  assert.equal(sinkUnderFlush(m, () => false, () => false, FLUSH_SINK_VISIBLE_M), m);
});

test('flat ground is not cut finer', () => {
  const flat = reliefGrid(0, 0, 40, 40, 5, () => 1, () => true);
  assert.equal(sinkUnderFlush(flat, path, path, FLUSH_SINK_VISIBLE_M).indices.length, flat.indices.length);
});
