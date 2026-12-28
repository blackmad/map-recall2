// The painted arrow before a crossing (roadArrow.ts) as a draped mesh: a band along the way and a head at its end, laid
// on whatever the road does under it (a humped bridge above all).

import { emptyMesh, ribbon, vertex, type MeshArrays } from './drape.js';
import type { HeightFn, Vec2 } from './surface.js';

/** m. Longer than it is wide, as road paint is, because the rider sees it at a slant. */
export const ROAD_ARROW = { shaft: 0.95, headWidth: 2.9, headLength: 3.4, casing: 0.16 } as const;

const HEAD_ROWS = 5;

/** m the road may fall behind its highest point before a rider close behind the bike loses the arrow's head there. */
const CREST_FALL = 0.12;
/** An arrow shorter than this keeps its far end, crest or not (m). */
const CREST_MIN = 7;

/**
 * Over a humped quay or bridge the head would lie on the far slope, out of sight from the bike: a plain white stripe is left
 * (Reguliersgracht by the Keizersgracht, 52.36302, 4.89581). A straight arrow then ends on the crest. One that bends after it keeps its bend.
 */
export function endOnCrest(path: readonly Vec2[], height: HeightFn): readonly Vec2[] {
  const z = path.map(p => height(p[0], p[1])), top = z.reduce((best, h, i) => (h > z[best] ? i : best), 0), last = path.length - 1;
  if (top < 1 || top === last || z[top] - z[last] < CREST_FALL) return path;
  const long = path.slice(1, top + 1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);
  const before = Math.atan2(path[top][1] - path[0][1], path[top][0] - path[0][0]), after = Math.atan2(path[last][1] - path[top][1], path[last][0] - path[top][0]);
  return long < CREST_MIN || Math.cos(after - before) < 0.9 ? path : path.slice(0, top + 1);
}

/** Arrows for one or two ways. `grow`: metres of rim on every side, for the dark edge under the white. */
export function roadArrowMesh(paths: readonly (readonly Vec2[])[], height: HeightFn, lift: number, grow = 0): MeshArrays {
  const m = emptyMesh();
  for (const full of paths) {
    const path = endOnCrest(full, height), n = path.length;
    if (n < 2) continue;
    const along = [0];
    for (let i = 1; i < n; i++) along.push(along[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const total = along[n - 1], headAt = Math.max(0, total - ROAD_ARROW.headLength);
    let k = 1;
    while (k < n - 1 && along[k] < headAt) k++;
    const t = (headAt - along[k - 1]) / (along[k] - along[k - 1] || 1);
    const neck: Vec2 = [path[k - 1][0] + (path[k][0] - path[k - 1][0]) * t, path[k - 1][1] + (path[k][1] - path[k - 1][1]) * t];
    const tip = path[n - 1], length = Math.hypot(tip[0] - neck[0], tip[1] - neck[1]) || 1;
    const dx = (tip[0] - neck[0]) / length, dy = (tip[1] - neck[1]) / length;
    // The rim starts a little before the paint and stops where the head's own rim begins.
    const shaft: Vec2[] = [...path.slice(0, k), neck];
    if (grow && shaft.length > 1) {
      const [a, b] = shaft, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      shaft[0] = [a[0] - (b[0] - a[0]) / l * grow, a[1] - (b[1] - a[1]) / l * grow];
    }
    if (headAt > 0.2) ribbon(m, shaft, 0, ROAD_ARROW.shaft + 2 * grow, height, lift, { step: 1 });
    const half = ROAD_ARROW.headWidth / 2 + 1.9 * grow, from = -grow, to = length + 2.3 * grow;
    let last: [number, number] | null = null;
    for (let row = 0; row <= HEAD_ROWS; row++) {
      const u = row / HEAD_ROWS, s = from + (to - from) * u, w = half * (1 - u);
      const x = neck[0] + dx * s, y = neck[1] + dy * s;
      const place = (o: number): number => { const px = x - dy * o, py = y + dx * o; return vertex(m, px, py, height(px, py) + lift); };
      const left = place(w), right = place(-w);
      if (last) m.indices.push(last[1], right, left, last[1], left, last[0]);
      last = [left, right];
    }
  }
  return m;
}
