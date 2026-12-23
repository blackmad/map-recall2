import type { MeshArrays } from './drape.js';

/** Metres the land and the grass fills go down under a flush road piece. */
export const FLUSH_SINK_M = 0.25;
/** A vertex goes down only where the flush piece also covers the points this far round it. */
const FLUSH_SINK_MARGIN_M = 0.1;
/** Land that nothing covers may go down by this much at most, a grass fill beside the piece by the second (it lies this close over the land). */
export const FLUSH_SINK_VISIBLE_M = 0.02, FILL_SINK_VISIBLE_M = 0.002;

/** A triangle steeper than this (rise over run), of this area or more, and partly under a flush piece is cut finer, into SPLIT parts a side. */
const SPLIT_SLOPE = 0.08, SPLIT = 4, SPLIT_MIN_AREA_M2 = 3;

type At = (x: number, y: number) => boolean;
type Depth = (x: number, y: number) => number;
/** Coordinate `k` of the point at weights `w` in a triangle. */
const at = (p: ArrayLike<number>, tri: readonly number[], w: readonly number[], k: number): number => p[tri[0] * 3 + k] * w[0] + p[tri[1] * 3 + k] * w[1] + p[tri[2] * 3 + k] * w[2];

/** Barycentric samples of a triangle (steps of a quarter), the corners left out. */
const SAMPLES: readonly (readonly [number, number, number])[] = (() => {
  const out: [number, number, number][] = [];
  for (let i = 0; i <= 4; i++) for (let j = 0; i + j <= 4; j++) { const k = 4 - i - j; if (Math.max(i, j, k) < 4) out.push([i / 4, j / 4, k / 4]); }
  return out;
})();

/**
 * The surfaces under a flush road piece (a verge or paving level with the street, roadVerges.ts) go down, so they cannot
 * show through it. A flush piece lies 3 cm over the land where a pavement lies 10 cm over it, and the two are cut into
 * different triangles, so on a slope the 5 m land squares came through the paving (the viaducts' embankments, PR 615).
 * A vertex goes down only as far as leaves the ground beside the piece where it was, within `visibleM`.
 * `flushAt`: a flush piece is drawn at the point; `covered`: something drawn over this mesh is; `most`: how far a point may go
 * down at all (a grass fill goes no further than the land under it, landDrop).
 */
export function sinkUnderFlush(mesh: MeshArrays, flushAt: At, covered: At, visibleM: number, most: Depth = () => FLUSH_SINK_M): MeshArrays {
  const first = drops(mesh, flushAt, covered, visibleM, most);
  if (!first.touched) return mesh;
  const fine = split(mesh, flushAt, first.drop);
  const drop = fine === mesh ? first.drop : drops(fine, flushAt, covered, visibleM, most).drop;
  if (!drop.size) return mesh;
  const positions = Array.from(fine.positions);
  for (const [v, d] of drop) positions[v * 3 + 2] -= d;
  return { ...fine, positions };
}

/** How far each vertex may go down; `touched`: a triangle reaches a flush piece at all. */
function drops(mesh: MeshArrays, flushAt: At, covered: At, visibleM: number, most: Depth): { drop: Map<number, number>; touched: boolean } {
  const p = mesh.positions, r = FLUSH_SINK_MARGIN_M, drop = new Map<number, number>();
  let touched = false;
  for (let v = 0; v * 3 < p.length; v++) {
    const x = p[v * 3], y = p[v * 3 + 1];
    if (!flushAt(x, y)) continue;
    touched = true;
    if (flushAt(x - r, y) && flushAt(x + r, y) && flushAt(x, y - r) && flushAt(x, y + r)) { const d = Math.min(FLUSH_SINK_M, most(x, y)); if (d > 0) drop.set(v, d); }
  }
  const idx = mesh.indices;
  for (let t = 0; t < idx.length; t += 3) {
    const tri = [idx[t], idx[t + 1], idx[t + 2]];
    if (!tri.some(v => drop.has(v))) continue;
    for (const w of SAMPLES) {
      // The weight of the corners that go down: the share of the drop this point takes.
      const share = tri.reduce((s, v, i) => s + (drop.has(v) ? w[i] : 0), 0);
      if (!share || covered(at(p, tri, w, 0), at(p, tri, w, 1))) continue;
      for (const v of tri) { const d = drop.get(v); if (d !== undefined) drop.set(v, Math.min(d, visibleM / share)); }
    }
  }
  return { drop, touched };
}

/**
 * On a slope, a triangle that is partly under a flush piece is cut into sixteen in its own plane, so that the part under
 * the piece can go down while the part beside it stays. On flat ground the 3 cm between the two is enough.
 */
function split(mesh: MeshArrays, flushAt: At, drop: ReadonlyMap<number, number>): MeshArrays {
  const p = mesh.positions, idx = mesh.indices, n = SPLIT;
  const cut = new Set<number>();
  for (let t = 0; t < idx.length; t += 3) {
    const tri = [idx[t], idx[t + 1], idx[t + 2]];
    if (tri.every(v => drop.get(v) === FLUSH_SINK_M)) continue;
    const [a, b, c] = tri.map(v => [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]]);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nz = ux * vy - uy * vx;
    if (Math.abs(nz) / 2 < SPLIT_MIN_AREA_M2 || Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz) < SPLIT_SLOPE * Math.abs(nz)) continue;
    if (SAMPLES.some(w => flushAt(at(p, tri, w, 0), at(p, tri, w, 1)))) cut.add(t);
  }
  if (!cut.size) return mesh;
  const positions = Array.from(p), uvs = Array.from(mesh.uvs), colors = mesh.colors ? Array.from(mesh.colors) : undefined, indices: number[] = [];
  const known = new Map<string, number>();
  for (let t = 0; t < idx.length; t += 3) {
    const tri = [idx[t], idx[t + 1], idx[t + 2]];
    if (!cut.has(t)) { indices.push(...tri); continue; }
    const row: number[][] = [];
    for (let i = 0; i <= n; i++) {
      row.push([]);
      for (let j = 0; i + j <= n; j++) {
        const w = [(n - i - j) / n, i / n, j / n], corner = w.indexOf(1);
        if (corner >= 0) { row[i].push(tri[corner]); continue; }
        // Two triangles share the points on their edge.
        const key = tri.map((v, q) => [v, w[q]]).filter(q => q[1] > 0).sort((q, s) => q[0] - s[0]).join(' ');
        let v = known.get(key);
        if (v === undefined) {
          v = positions.length / 3;
          positions.push(at(p, tri, w, 0), at(p, tri, w, 1), at(p, tri, w, 2));
          uvs.push(...[0, 1].map(k => tri.reduce((s, c, q) => s + mesh.uvs[c * 2 + k] * w[q], 0)));
          if (colors) colors.push(...[0, 1, 2].map(k => tri.reduce((s, c, q) => s + mesh.colors![c * 3 + k] * w[q], 0)));
          known.set(key, v);
        }
        row[i].push(v);
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; i + j < n; j++) {
      indices.push(row[i][j], row[i + 1][j], row[i][j + 1]);
      if (i + j < n - 1) indices.push(row[i + 1][j], row[i + 1][j + 1], row[i][j + 1]);
    }
  }
  return { positions, uvs, indices, ...(colors ? { colors } : {}) };
}

/** A grass fill's triangles and the land's have their corners in different places: landDrop takes the least this far round. */
const DROP_ROUND_M = 1.5;

/** How far the land went down round a point; Infinity where no land is drawn. `ground`: the land's height before. */
export function landDrop(land: MeshArrays, ground: Depth, cellM: number): Depth {
  const p = land.positions, idx = land.indices, grid = new Map<string, number[]>();
  const key = (x: number, y: number) => `${Math.floor(x / cellM)} ${Math.floor(y / cellM)}`;
  // A land triangle lies inside one square of the land grid, whole or cut finer: its middle names the square.
  for (let t = 0; t < idx.length; t += 3) {
    const k = key((p[idx[t] * 3] + p[idx[t + 1] * 3] + p[idx[t + 2] * 3]) / 3, (p[idx[t] * 3 + 1] + p[idx[t + 1] * 3 + 1] + p[idx[t + 2] * 3 + 1]) / 3);
    const l = grid.get(k);
    if (l) l.push(t); else grid.set(k, [t]);
  }
  const dropAt = (x: number, y: number): number => {
    for (const t of grid.get(key(x, y)) ?? []) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const d = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1]);
      const u = ((x - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (y - p[a + 1])) / d, v = ((p[b] - p[a]) * (y - p[a + 1]) - (x - p[a]) * (p[b + 1] - p[a + 1])) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return Math.max(0, ground(x, y) - (p[a + 2] + u * (p[b + 2] - p[a + 2]) + v * (p[c + 2] - p[a + 2])));
    }
    return Infinity;
  };
  const r = DROP_ROUND_M;
  return (x, y) => Math.min(dropAt(x, y), dropAt(x - r, y), dropAt(x + r, y), dropAt(x, y - r), dropAt(x, y + r));
}
