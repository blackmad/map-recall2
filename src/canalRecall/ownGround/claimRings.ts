/**
 * "Near a flat deck footprint" for the way-deck claim test (groundStore.ts claimedBy), with a box per ring
 * (lane hitch-aerial-ground 2026-11-30).
 *
 * claimedBy asks, for every station of every OSM bridge way it plans (way decks, way openings, dry decks), whether any
 * flat footprint of the 3x3 lies within `clearM`: inside the ring, or nearer than `clearM` to one of its edges. It walked
 * every ring and every edge per station; from the air the page prepares a cell every few hundred ms and that walk
 * (`nearRing` in a CPU profile of the aerial centre ride) was ~420 ms of the ride's ~1.1 s of way openings, in slices of
 * 3-26 ms (`ground-slice` ids `openings-*`, `waydecks`). A ring whose box grown by `clearM` misses the point cannot
 * answer true (inside means inside its box; an edge nearer than `clearM` means the point is within `clearM` of its box),
 * so the boxed test returns exactly what the walk did. `boxed: false` keeps the plain walk (the A/B's off arm).
 */

import { pointInRing } from './decks.js';

type Vec2 = [number, number] | readonly [number, number];

/** True where (x, y) is inside `ring` or nearer than `clearM` to one of its edges (the walk claimedBy always did). */
export function nearRing(ring: readonly Vec2[], x: number, y: number, clearM: number): boolean {
  return pointInRing(ring as readonly [number, number][], x, y) || ring.some((a, i) => {
    const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1e-9)));
    return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < clearM;
  });
}

/** A test "near any of `rings`": each ring tested only when (x, y) lies within its box grown by `clearM`. */
export function nearRings(rings: readonly (readonly Vec2[])[], clearM: number, boxed = true): (x: number, y: number) => boolean {
  if (!boxed) return (x, y) => rings.some(r => nearRing(r, x, y, clearM));
  const n = rings.length, box = new Float64Array(n * 4);
  for (let k = 0; k < n; k++) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of rings[k]) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
    box[k * 4] = x0 - clearM; box[k * 4 + 1] = y0 - clearM; box[k * 4 + 2] = x1 + clearM; box[k * 4 + 3] = y1 + clearM;
  }
  return (x, y) => {
    for (let k = 0; k < n; k++) {
      // Strictly outside the grown box: no point of the ring, and no edge, is within clearM.
      if (x < box[k * 4] || y < box[k * 4 + 1] || x > box[k * 4 + 2] || y > box[k * 4 + 3]) continue;
      if (nearRing(rings[k], x, y, clearM)) return true;
    }
    return false;
  };
}
