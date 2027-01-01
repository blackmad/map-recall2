// Two faults where the survey stacks one surface over another (David, 2026-12-14: Jan van Galenstraat over the A10,
// 52.372473, 4.841700, and Tussen de Bogen, 52.385002, 4.885486).
//
// 1. The paved slope under a viaduct (h 0) climbs to the deck's own level where the two meet, and with its pavement lift it
//    came up through the carriageway: a jagged kerb across the road. The survey says it lies under the deck, so the part
//    that would show there is cut away (`cutAbove`); the rest of the slope stays.
// 2. The service paths up on a railway bridge (h 1) have no road deck to lie on. Over water they were drawn all the same,
//    at street level: strips of paving lying in the canal under the tracks (`onRailway`). The bridge draws its own top.
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import type { RailWay } from './railTracks.js';
import type { HeightFn, Vec2 } from './surface.js';

/** What lies under a deck stays this far below its top, metres: less than a slab's thickness, more than the drape's tolerance. */
export const UNDER_TOP_M = 0.3;
/** A surveyed strip on a railway bridge lies this near a track's middle, metres: between two tracks, or the path beside one. */
export const RAIL_REACH_M = 5;
/** Share of a polygon that must lie there, and share that lies over water: on land the ground under such a strip was fitted to it (Nieuwe Haagseweg). */
export const RAIL_SHARE = 0.6, RAIL_WET_SHARE = 0.5;

/** `m` without its parts above `ceiling` (NaN: no ceiling there); the cut runs straight through each triangle. */
export function cutAbove(m: MeshArrays, ceiling: HeightFn): { mesh: MeshArrays; cutM2: number } {
  const C = m.colors, out = emptyMesh(!!C), P = m.positions, n = P.length / 3, room = new Float64Array(n), ids = new Int32Array(n).fill(-1);
  for (let v = 0; v < n; v++) { const c = ceiling(P[v * 3], P[v * 3 + 1]); room[v] = c === c ? c - P[v * 3 + 2] : Infinity; }
  const colour = (a: number, b: number, f: number): [number, number, number] | undefined => (C ? [0, 1, 2].map(o => C[a * 3 + o] + (C[b * 3 + o] - C[a * 3 + o]) * f) as [number, number, number] : undefined);
  const keep = (v: number) => (ids[v] >= 0 ? ids[v] : (ids[v] = vertex(out, P[v * 3], P[v * 3 + 1], P[v * 3 + 2], colour(v, v, 0))));
  const area = (a: number, b: number, c: number, Q: readonly number[]) => ((Q[b * 3] - Q[a * 3]) * (Q[c * 3 + 1] - Q[a * 3 + 1]) - (Q[c * 3] - Q[a * 3]) * (Q[b * 3 + 1] - Q[a * 3 + 1])) / 2;
  let cutM2 = 0;
  for (let t = 0; t < m.indices.length; t += 3) {
    const T = [m.indices[t], m.indices[t + 1], m.indices[t + 2]], whole = Math.abs(area(T[0], T[1], T[2], P));
    if (T.every(v => room[v] >= 0)) { out.indices.push(...T.map(keep)); continue; }
    cutM2 += whole;
    if (T.every(v => room[v] < 0)) continue;
    const poly: number[] = [];
    for (let i = 0; i < 3; i++) {
      const a = T[i], b = T[(i + 1) % 3], ra = room[a], rb = room[b];
      if (ra >= 0) poly.push(keep(a));
      if (ra >= 0 !== rb >= 0) {
        // Beside a point with no ceiling the cut lies at the other one.
        const f = ra === Infinity ? 1 : rb === Infinity ? 0 : ra / (ra - rb);
        poly.push(vertex(out, P[a * 3] + (P[b * 3] - P[a * 3]) * f, P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * f, P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * f, colour(a, b, f)));
      }
    }
    for (let i = 2; i < poly.length; i++) {
      const left = Math.abs(area(poly[0], poly[i - 1], poly[i], out.positions));
      if (left < 1e-6) continue;
      out.indices.push(poly[0], poly[i - 1], poly[i]);
      cutM2 -= left;
    }
  }
  return { mesh: out, cutM2 };
}

/** The points (i, j) x `step` inside a triangulation. */
export function gridPoints(flat: ArrayLike<number>, tris: ArrayLike<number>, step: number, at: (i: number, j: number) => void): void {
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t] * 2, tris[t + 1] * 2, tris[t + 2] * 2], ax = flat[a], ay = flat[a + 1], ux = flat[b] - ax, uy = flat[b + 1] - ay, vx = flat[c] - ax, vy = flat[c + 1] - ay, det = ux * vy - vx * uy;
    if (Math.abs(det) < 1e-6) continue;
    const i1 = Math.floor(Math.max(ax, flat[b], flat[c]) / step), j0 = Math.ceil(Math.min(ay, flat[b + 1], flat[c + 1]) / step), j1 = Math.floor(Math.max(ay, flat[b + 1], flat[c + 1]) / step);
    for (let i = Math.ceil(Math.min(ax, flat[b], flat[c]) / step); i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = i * step - ax, y = j * step - ay, u = (x * vy - vx * y) / det, v = (ux * y - x * uy) / det;
      if (u >= 0 && v >= 0 && u + v <= 1) at(i, j);
    }
  }
}

/** Puts `add`'s triangles into `m`. */
export function append(m: MeshArrays, add: MeshArrays): void {
  const at = m.positions.length / 3;
  for (const p of add.positions) m.positions.push(p);
  for (const p of add.uvs) m.uvs.push(p);
  if (m.colors) for (let i = 0; i < add.positions.length; i++) m.colors.push(add.colors?.[i] ?? 1);
  for (const i of add.indices) m.indices.push(at + i);
}

type At = (x: number, y: number) => boolean;
export type OnRailway = (flat: readonly number[], tris: readonly number[], carried: At, wet: At) => boolean;
/** Does a polygon's triangulation lie on a railway bridge over water (`wet`), along a track, and on no deck of its own (`carried`)? */
export function onRailway(rails: readonly RailWay[]): OnRailway {
  const lines = rails.filter(w => w.bridge && w.points.length > 1).map(w => w.points);
  const near = (x: number, y: number): boolean => lines.some(l => {
    for (let i = 1; i < l.length; i++) if (segment(l[i - 1], l[i], x, y) <= RAIL_REACH_M) return true;
    return false;
  });
  return (flat, tris, carried, wet) => {
    if (!lines.length) return false;
    let on = 0, over = 0, all = 0;
    for (let t = 0; t < tris.length; t += 3) {
      const [a, b, c] = [tris[t] * 2, tris[t + 1] * 2, tris[t + 2] * 2];
      const m2 = Math.abs((flat[b] - flat[a]) * (flat[c + 1] - flat[a + 1]) - (flat[c] - flat[a]) * (flat[b + 1] - flat[a + 1])) / 2;
      const x = (flat[a] + flat[b] + flat[c]) / 3, y = (flat[a + 1] + flat[b + 1] + flat[c + 1]) / 3;
      all += m2;
      if (wet(x, y)) over += m2;
      if (near(x, y) && !carried(x, y)) on += m2;
    }
    return all > 0 && over >= RAIL_WET_SHARE * all && on >= RAIL_SHARE * all;
  };
}

function segment(a: Vec2, b: Vec2, x: number, y: number): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0;
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
}

/** The street rises to a deck it runs on to over MEET_M metres, where the two end at most STEP_MAX_M apart: more is a wall or a quay. */
export const MEET_M = 2, STEP_MAX_M = 0.45;

export type Rings = readonly (readonly Vec2[])[];
export interface Edge { x: number; y: number; d: number }
/** The point of a polygon's edge nearest to (x, y) within `reach`. */
export function nearestEdge(rings: Rings, x: number, y: number, reach: number): Edge | null {
  let best = reach, at: Edge | null = null;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j], b = ring[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0;
    const px = a[0] + dx * t, py = a[1] + dy * t, d = Math.hypot(x - px, y - py);
    if (d < best) { best = d; at = { x: px, y: py, d }; }
  }
  return at;
}

/** A deck polygon has a pit when its edge lies PIT_M or more under the deck PIT_IN_M further in and beyond, over PIT_LONG_M of its edges: two lanes. */
export const PIT_M = 0.5, PIT_IN_M = 2.5, PIT_LONG_M = 6;
/**
 * Does a deck polygon fall away at an edge? A skew deck stops short of its polygon's end, and the road there falls towards the ground under it.
 * `deck`: its height, NaN where nothing carries it. A steady slope is no pit: the level at the edge is carried on from two points inside.
 */
export function fallsAway(deck: HeightFn, inside: (x: number, y: number) => boolean, rings: Rings): boolean {
  let long = 0;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j], b = ring[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(l);
    for (let t = 0.5; t < n; t++) {
      const x = a[0] + (b[0] - a[0]) * t / l, y = a[1] + (b[1] - a[1]) * t / l, z = deck(x, y);
      for (const s of [1, -1]) {
        const u = -s * (b[1] - a[1]) / l * PIT_IN_M, v = s * (b[0] - a[0]) / l * PIT_IN_M;
        if (!inside(x + u, y + v) || !inside(x + 2 * u, y + 2 * v)) continue;
        const near = deck(x + u, y + v), on = Math.min(near, 2 * near - deck(x + 2 * u, y + 2 * v));
        if (on - z >= PIT_M && ++long >= PIT_LONG_M) return true;
      }
    }
  }
  return false;
}

/**
 * The street's height with its last MEET_M before a deck's edge raised to the deck: the two ended up to 0.4 m apart, and the ground showed
 * in the step between them. `near`: the deck polygons whose edge may be that near a point; `level`: one's level at its edge, NaN where nothing carries it.
 */
export function meetDecks(street: HeightFn, near: (x: number, y: number) => readonly number[] | undefined, rings: (k: number) => Rings, level: (k: number, at: Edge) => number): HeightFn {
  return (x, y) => {
    const z = street(x, y);
    let up = 0;
    for (const k of near(x, y) ?? []) {
      const at = nearestEdge(rings(k), x, y, MEET_M);
      if (!at) continue;
      const step = level(k, at) - street(at.x, at.y);
      if (step > 0 && step <= STEP_MAX_M) up = Math.max(up, step * (1 - at.d / MEET_M));
    }
    return z + up;
  };
}
