import assert from 'node:assert/strict';
import test from 'node:test';
import type { Vec2 } from './surface.js';
import { bandedRing } from './wetGround.js';

/** The plain even-odd test bandedRing stands in for: every edge, in order. */
const inRing = (r: readonly Vec2[], x: number, y: number): boolean => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

test('bandedRing answers as the plain test does, on corners, band edges and outside', () => {
  let seed = 7;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const corners of [3, 11, 12, 60, 400]) for (let k = 0; k < 6; k++) {
    // Self-crossing on purpose; every other ring sits on a 1 m grid, so its edges and corners lie on the probes' rows.
    const ring = Array.from({ length: corners }, (): Vec2 => { const p: Vec2 = [rand() * 120 - 60, rand() * 90 - 30]; return k % 2 ? p : [Math.round(p[0]), Math.round(p[1])]; });
    const banded = bandedRing(ring);
    for (let x = -64; x <= 64; x += 2) for (let y = -36; y <= 64; y++) assert.equal(banded(x, y), inRing(ring, x, y), `${corners} corners, ring ${k}, ${x},${y}`);
    for (const [x, y] of ring) assert.equal(banded(x, y), inRing(ring, x, y));
  }
});
