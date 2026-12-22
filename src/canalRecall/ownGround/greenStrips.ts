// Narrow strips of bare land between two greens drawn as grass (lane small-pieces-20261222).
//
// The survey leaves strips a metre or two wide between meadows, or between a meadow and a verge, in no polygon that an
// extract carries (dry ditches, field edges). What no polygon covers is drawn as bare land, and bare land looks like
// paving: a tiled path ran through the middle of the polder (Bosch van Drakesteinpad 52.37209, 4.77857, Nigtevechtsepad
// 52.28406, 5.02281). A strip with green on both sides is given the grass; the wide bare places beside a green keep
// theirs, so no edge of a yard or a quay goes ragged.
//
// The land is a grid of squares; a square is a strip when every probe on it that lies on no green and under no other
// surface has green within STRIP_REACH_M on one side, and green or another surface on the other. Pure.

import { emptyMesh, vertex, type MeshArrays } from './drape.js';

/** Green (or a road, a path) at most this far to both sides makes a bare point part of a strip (m). */
export const STRIP_REACH_M = 3;
/** Probe distance from the square's middle, as a share of its half side (just past the edge, as groundCell probes it). */
const PROBE = 1.1;
/** A strip's triangle is cut in this many parts a side (a 5 m square: 2.5 m pieces). */
const STRIP_SPLIT = 2;
/** And probed at this many steps a side. */
const STRIP_PROBES = 6;
/** Over the seam of two surfaces, every 12 cm. */
const SEAM_PROBES = 20;
const AXES: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [0.7071, 0.7071], [0.7071, -0.7071]];

export interface StripTests {
  /** Lies (x, y) on a green fill? */
  green(x: number, y: number): boolean;
  /** Lies (x, y) under another drawn surface (road polygon, park surface)? */
  covered(x: number, y: number): boolean;
  /** The surface that covers (x, y), a number of its own for each, or -1. */
  piece(x: number, y: number): number;
  /** May a green's edge run through the box? A square without one is never a strip. */
  edge(x0: number, y0: number, x1: number, y1: number): boolean;
  /** The height a strip's corner keeps under the surface that covers it, so the two never lie in one plane (the Cornelis Lelylaan's meadows). */
  under?(x: number, y: number): number;
}

/** Is the square of side `size` around (x, y) a strip between greens? */
export function isGreenStrip(x: number, y: number, size: number, t: StripTests): boolean {
  const h = size / 2;
  if (!t.edge(x - h, y - h, x + h, y + h)) return false;
  let greens = 0;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    const px = x + i * h * PROBE, py = y + j * h * PROBE;
    if (t.green(px, py)) { greens++; continue; }
    if (t.covered(px, py)) continue;
    // Green on one side at least: a gap between two pavements is paving.
    if (!AXES.some(([ax, ay]) => {
      const qx = px + ax * STRIP_REACH_M, qy = py + ay * STRIP_REACH_M, rx = px - ax * STRIP_REACH_M, ry = py - ay * STRIP_REACH_M;
      const q = t.green(qx, qy), r = t.green(rx, ry);
      return (q && r) || (q && t.covered(rx, ry)) || (r && t.covered(qx, qy));
    })) return false;
  }
  return greens > 0;
}

/** The land grid's triangles in strips, and the rest. The vertices are shared; `strips` is null when there is none. */
export function splitGreenStrips(land: MeshArrays, size: number, tests: StripTests): { land: MeshArrays; strips: MeshArrays | null } {
  const p = land.positions, idx = land.indices, keep: number[] = [], green: number[] = [], known = new Map<string, boolean>();
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const i = Math.floor((p[a] + p[b] + p[c]) / 3 / size), j = Math.floor((p[a + 1] + p[b + 1] + p[c + 1]) / 3 / size), k = `${i},${j}`;
    let strip = known.get(k);
    if (strip === undefined) known.set(k, strip = isGreenStrip((i + 0.5) * size, (j + 0.5) * size, size, tests));
    (strip ? green : keep).push(idx[t], idx[t + 1], idx[t + 2]);
  }
  if (!green.length) return { land, strips: null };
  return { land: { ...land, indices: keep }, strips: openParts(p, green, tests) };
}

/**
 * The strips' own mesh (it goes into another layer than the land): each triangle cut in STRIP_SPLIT² and only the pieces
 * that show between the greens kept, so no strip lies under a lawn or a bare lot and mixes with it. A piece goes only when
 * it lies whole under one surface: over the seam of two there may be a sliver open (Nigtevechtsepad 52.28406, 5.02281).
 */
function openParts(p: ArrayLike<number>, green: readonly number[], tests: StripTests): MeshArrays | null {
  const out = emptyMesh(), n = STRIP_SPLIT, at = new Map<string, number>();
  /** The points of a triangle, `n` steps a side: 0 one is open (or may be), 1 all under one surface, 2 under several greens. */
  const under = (tri: readonly number[][], n: number): 0 | 1 | 2 => {
    let one = -2, seam = false, green = false, other = false;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const u = i / n, v = j / n, k = tests.piece(tri[0][0] + (tri[1][0] - tri[0][0]) * u + (tri[2][0] - tri[0][0]) * v, tri[0][1] + (tri[1][1] - tri[0][1]) * u + (tri[2][1] - tri[0][1]) * v);
      if (k < 0) return 0;
      if (one !== -2 && k !== one) seam = true;
      if (tests.green(tri[0][0] + (tri[1][0] - tri[0][0]) * u + (tri[2][0] - tri[0][0]) * v, tri[0][1] + (tri[1][1] - tri[0][1]) * u + (tri[2][1] - tri[0][1]) * v)) green = true; else other = true;
      one = k;
    }
    // Beside a road the open sliver is a hand wide and slips between any probes: such a piece always stays.
    return seam ? (green && other ? 0 : 2) : 1;
  };
  for (let t = 0; t < green.length; t += 3) {
    const a = green[t] * 3, b = green[t + 1] * 3, c = green[t + 2] * 3;
    const point = (i: number, j: number) => [0, 1, 2].map(k => p[a + k] + (p[b + k] - p[a + k]) * i / n + (p[c + k] - p[a + k]) * j / n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) for (const up of [true, false]) {
      if (!up && i + j > n - 2) continue;
      const tri = up ? [point(i, j), point(i + 1, j), point(i, j + 1)] : [point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
      const first = under(tri, STRIP_PROBES);
      if (first === 1 || (first === 2 && under(tri, SEAM_PROBES))) continue;
      for (const q of tri) {
        const key = q.map(v => v.toFixed(3)).join(' ');
        let v = at.get(key);
        if (v === undefined) at.set(key, v = vertex(out, q[0], q[1], tests.under && tests.piece(q[0], q[1]) >= 0 ? Math.min(q[2], tests.under(q[0], q[1])) : q[2]));
        out.indices.push(v);
      }
    }
  }
  return out.indices.length ? out : null;
}
