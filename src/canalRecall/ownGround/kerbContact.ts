/**
 * Does the kerb meet the street? (David, 2026-12-25, Saltetstraat: "notice kerb on the left looks like part meets the
 * street, parts doesn't"; 2026-12-23, Burgemeester De Vlugtlaan: the dark edge "is non-continuous on the bike path".)
 *
 * Measured on a built cell's triangles, every SAMPLE_M along every kerb:
 *   shade  a flat dark strip of the kerb mesh lying over the low side: how high it hangs over the street drawn there.
 *          Over FLOAT_M the rider looks under it and it reads as a gap; under 0 the street hides it and it breaks off.
 *   foot   the upright face's lower edge against the street in front of it: over FOOT_GAP_M there is air under the stone.
 */
import type { MeshArrays } from './drape.js';

export const SAMPLE_M = 0.5, FLOAT_M = 0.01, FOOT_GAP_M = 0.005;
/** The face looks this far out for the street it stands on, metres. */
const REACH_M = 0.04;
/** The stone also has a back, and the pavement belongs against that. A face is the back when the street, lower than what lies before the face by STREET_LOWER_M, is on the other side of the stone (STONE_M thick with its joint) within SIDE_M. */
const STONE_M = 0.29, SIDE_M = 1.01, STREET_LOWER_M = 0.04;
/** A kerb face is at least this high; anything lower in the kerb mesh is a seam's skirt. */
const FACE_MIN_M = 0.15;
/** Further off than this it is another level (a street under a bridge), not a bad joint. */
const OTHER_LEVEL_M = 0.4;

export interface KerbContact {
  /** Metres of dark strip lying on the street, hanging over it and hidden by it. */
  shadeOnM: number; shadeFloatM: number; shadeHiddenM: number;
  /** Metres of kerb face with street in front of it, and of those with air under the stone. */
  faceM: number; faceGapM: number;
  /** Metres of face that stand behind the pavement's edge: the pavement sticks out over the street with nothing under it. */
  behindM: number;
  /** The worst places: metres of height, local x and y. */
  worst: { kind: 'float' | 'hidden' | 'gap' | 'behind'; z: number; x: number; y: number }[];
}

type Meshes = Partial<Record<string, Pick<MeshArrays, 'positions' | 'indices' | 'colors'>>>;
/** What the wheel runs on: everything flat a kerb's low side can be drawn with. */
const STREET = ['asphalt', 'klinker', 'brick', 'cycle', 'parking', 'gravel', 'klinkerRun', 'paving', 'pavingTile', 'pavingSett', 'pavingSlab', 'square', 'deckTop'] as const;

/** Heights of the drawn street at a point, from its triangles in a 2 m grid. */
export function streetSampler(layers: Meshes, names: readonly string[] = STREET): (x: number, y: number) => number[] {
  const G = 2, grid = new Map<number, number[]>(), tri: number[] = [], key = (i: number, j: number) => (i + 32768) * 65536 + j + 32768;
  for (const name of names) {
    const m = layers[name];
    if (!m) continue;
    const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, id = tri.length;
      tri.push(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]);
      const x0 = Math.floor(Math.min(p[a], p[b], p[c]) / G), x1 = Math.floor(Math.max(p[a], p[b], p[c]) / G), y0 = Math.floor(Math.min(p[a + 1], p[b + 1], p[c + 1]) / G), y1 = Math.floor(Math.max(p[a + 1], p[b + 1], p[c + 1]) / G);
      for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k = key(i, j), l = grid.get(k); if (l) l.push(id); else grid.set(k, [id]); }
    }
  }
  return (x, y) => {
    const out: number[] = [];
    for (const i of grid.get(key(Math.floor(x / G), Math.floor(y / G))) ?? []) {
      const x3 = tri[i + 6], y3 = tri[i + 7], det = (tri[i + 4] - y3) * (tri[i] - x3) + (x3 - tri[i + 3]) * (tri[i + 1] - y3);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((tri[i + 4] - y3) * (x - x3) + (x3 - tri[i + 3]) * (y - y3)) / det, v = ((y3 - tri[i + 1]) * (x - x3) + (tri[i] - x3) * (y - y3)) / det;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) out.push(u * tri[i + 2] + v * tri[i + 5] + (1 - u - v) * tri[i + 8]);
    }
    return out;
  };
}

/** The street nearest in height to `z`, or null where none is drawn at this level. */
const nearest = (zs: readonly number[], z: number): number | null => {
  let best: number | null = null;
  for (const s of zs) if (Math.abs(s - z) < OTHER_LEVEL_M && (best === null || Math.abs(s - z) < Math.abs(best - z))) best = s;
  return best;
};

export function kerbContact(layers: Meshes): KerbContact {
  const r: KerbContact = { shadeOnM: 0, shadeFloatM: 0, shadeHiddenM: 0, faceM: 0, faceGapM: 0, behindM: 0, worst: [] };
  const kerb = layers.kerb;
  if (!kerb) return r;
  const at = streetSampler(layers), p = kerb.positions, ix = kerb.indices, col = kerb.colors;
  /** The lowest thing drawn on one side of a face, from `from` metres off it. */
  const lowest = (x: number, y: number, z: number, ux: number, uy: number, from: number) => {
    let low = Infinity;
    for (let d = from; d <= SIDE_M; d += 0.12) for (const q of at(x + ux * d, y + uy * d)) if (Math.abs(q - z) < OTHER_LEVEL_M) low = Math.min(low, q);
    return low;
  };
  // The lowest corner at each spot along the line: a face's lower edge joins two of them, its diagonal does not.
  const xy = (q: ArrayLike<number>, o = 0) => `${q[o].toFixed(3)},${q[o + 1].toFixed(3)}`, low = new Map<string, number>();
  for (let i = 0; i < p.length; i += 3) { const k = xy(p, i); low.set(k, Math.min(low.get(k) ?? Infinity, p[i + 2])); }
  for (let t = 0; t < ix.length; t += 3) {
    const v = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], P = v.map(i => [p[i], p[i + 1], p[i + 2]]);
    const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2], wx = P[2][0] - P[0][0], wy = P[2][1] - P[0][1], wz = P[2][2] - P[0][2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, len = Math.hypot(nx, ny, nz);
    if (len < 1e-9) continue;
    if (Math.abs(nz) < 0.05 * len) {
      // The face: its lower edge, if this triangle has it (two corners at the foot).
      const [i, j] = [[0, 1], [1, 2], [2, 0]].find(([a, b]) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) > 1e-3 && [a, b].every(q => P[q][2] - low.get(xy(P[q]))! < 1e-3)) ?? [-1, -1];
      if (i < 0) continue;
      const a = P[i], b = P[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.hypot(nx, ny), ox = nx / h * REACH_M, oy = ny / h * REACH_M, n = Math.max(1, Math.round(l / SAMPLE_M)), top = Math.max(P[0][2], P[1][2], P[2][2]);
      // A skirt under a seam (seamTears.ts) is no kerb face.
      if (top - Math.min(a[2], b[2]) < FACE_MIN_M) continue;
      for (let k = 0; k < n; k++) {
        const f = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, z = a[2] + (b[2] - a[2]) * f, zs = at(x + ox, y + oy), s = nearest(zs, z);
        if (s === null) continue;
        if (zs.some(q => Math.abs(q - z - (top - Math.min(a[2], b[2]))) < 0.06) && lowest(x, y, z, nx / h, ny / h, REACH_M) < lowest(x, y, z, -nx / h, -ny / h, STONE_M) + STREET_LOWER_M) { r.behindM += l / n; r.worst.push({ kind: 'behind', z: 0, x, y }); }
        r.faceM += l / n;
        if (z - s > FOOT_GAP_M) { r.faceGapM += l / n; r.worst.push({ kind: 'gap', z: z - s, x, y }); }
      }
    } else if (col && v.some(i => col[i] + col[i + 1] + col[i + 2] < 2.4)) {
      // The dark strip: two triangles a piece, so each counts half its length.
      const area = Math.abs(nz) / 2, long = Math.max(Math.hypot(ux, uy), Math.hypot(wx, wy), Math.hypot(ux - wx, uy - wy)), n = Math.max(1, Math.round(long / SAMPLE_M));
      if (area < 1e-4) continue;
      // Along a median, so the points are spread over the triangle.
      for (let k = 0; k < n; k++) {
        const f = (k + 0.5) / n, g = [1 - f, f / 2, f / 2], x = g[0] * P[0][0] + g[1] * P[1][0] + g[2] * P[2][0], y = g[0] * P[0][1] + g[1] * P[1][1] + g[2] * P[2][1], z = g[0] * P[0][2] + g[1] * P[1][2] + g[2] * P[2][2], s = nearest(at(x, y), z), m = long / 2 / n;
        if (s === null) continue;
        const d = z - s;
        if (d < 0) { r.shadeHiddenM += m; r.worst.push({ kind: 'hidden', z: d, x, y }); } else if (d > FLOAT_M) { r.shadeFloatM += m; r.worst.push({ kind: 'float', z: d, x, y }); } else r.shadeOnM += m;
      }
    }
  }
  r.worst.sort((a, b) => Math.abs(b.z) - Math.abs(a.z));
  return r;
}
