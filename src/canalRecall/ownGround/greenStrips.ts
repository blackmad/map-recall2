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
const AXES: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [0.7071, 0.7071], [0.7071, -0.7071]];

export interface StripTests {
  /** Lies (x, y) on a green fill? */
  green(x: number, y: number): boolean;
  /** Lies (x, y) under another drawn surface (road polygon, park surface)? */
  covered(x: number, y: number): boolean;
  /** Lies (x, y) on paving at pavement height (a sidewalk, a square)? A bare sliver beside that is a bed's edge in a street. */
  raised?(x: number, y: number): boolean;
  /** May a green's edge run through the box? A square without one is never a strip. */
  edge(x0: number, y0: number, x1: number, y1: number): boolean;
  /** The height a strip's corner keeps under the surface that covers it, so the two never lie in one plane (the Cornelis Lelylaan's meadows). */
  under(x: number, y: number): number;
}

/** Is the square of side `size` around (x, y) a strip between greens? */
export function isGreenStrip(x: number, y: number, size: number, t: StripTests): boolean {
  const h = size / 2;
  if (!t.edge(x - h, y - h, x + h, y + h)) return false;
  let greens = 0;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    const px = x + i * h * PROBE, py = y + j * h * PROBE;
    // A bed beside a raised pavement comes up level with it (greenBeds.ts), and grass lower than both was a pit between the two
    // that also kept the bed down (Haarlemmer Houttuinen 52.38256, 4.88888: a 74 m2 bed, 12 cm). The land there stays land.
    if (t.raised?.(px, py)) return false;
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
  return { land: { ...land, indices: keep }, strips: sunkParts(p, green, tests) };
}

/**
 * The strips' own mesh (it goes into another layer than the land): each triangle cut in STRIP_SPLIT², and every corner under
 * another surface laid lower (`under`), so the grass shows only between the greens. Nothing is left out: a road polygon is
 * not drawn whole near a bridge, nor a green beside a railway, and leaving out what they cover opened the floor
 * (Naaldwijkstraat 52.34587, 4.84188: 16 m2; the metro bank at 52.32582, 4.97092: 62 m2; both 2026-12-22).
 */
function sunkParts(p: ArrayLike<number>, green: readonly number[], tests: StripTests): MeshArrays {
  const out = emptyMesh(), n = STRIP_SPLIT, at = new Map<string, number>();
  const corner = (x: number, y: number, z: number): number => {
    const key = `${x.toFixed(3)} ${y.toFixed(3)} ${z.toFixed(3)}`;
    let v = at.get(key);
    if (v === undefined) at.set(key, v = vertex(out, x, y, tests.green(x, y) || tests.covered(x, y) ? Math.min(z, tests.under(x, y)) : z));
    return v;
  };
  for (let t = 0; t < green.length; t += 3) {
    const a = green[t] * 3, b = green[t + 1] * 3, c = green[t + 2] * 3;
    const point = (i: number, j: number) => { const [x, y, z] = [0, 1, 2].map(k => p[a + k] + (p[b + k] - p[a + k]) * i / n + (p[c + k] - p[a + k]) * j / n); return corner(x, y, z); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      out.indices.push(point(i, j), point(i + 1, j), point(i, j + 1));
      if (i + j <= n - 2) out.indices.push(point(i + 1, j), point(i + 1, j + 1), point(i, j + 1));
    }
  }
  return out;
}
