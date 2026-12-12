/**
 * Wall mesh defects (lane F, depth round 2026-12-11): measurements over a built chunk's wall triangles, for the census
 * (scripts/look/wall-mesh-census.ts) and the regression tests. Pure arithmetic on the chunk's arrays; draws nothing.
 *
 *   kinks       two coplanar wall triangles sharing an edge, its layer and its uv, whose affine uv maps disagree: the
 *               painted cell bends on the shared edge (feedback 787e77e4 "slant"). `cm` is how far, on the wall, the far
 *               vertex of the second triangle is from where the first triangle's map puts that vertex's uv.
 *   tjunctions  a wall vertex lying inside an edge of another wall triangle (within 2 mm of its line, 5 mm or more from
 *               both ends): the rasteriser leaves pinholes along the edge (feedback 374b9ece "gap in wall").
 *   nearMiss    two wall vertices 0.5 mm to 2 cm apart in plan at the same height: an edge that should be shared is not.
 */
import { THIN_CLASS } from './look/thinFade.ts';

type ChunkArrays = { positions: Float32Array; uvs: Float32Array; layers: Uint8Array; indices: Uint32Array; thin?: Uint8Array };
export type UvKink = { cm: number; layer: number; at: [number, number, number] };
export type TJunction = { mm: number; spanM: number; at: [number, number, number] };
export type NearMiss = { mm: number; at: [number, number, number] };
/** `at` is the footprint vertex, `dir` the unit direction from it along the edge into the missing stretch. */
export type EndGap = { mm: number; at: [number, number, number]; dir: [number, number] };
export type WallMeshDefects = { kinks: UvKink[]; tjunctions: TJunction[]; nearMiss: NearMiss[]; endGaps: EndGap[]; wallTris: number };
export type FootprintEdge = { x0: number; y0: number; x1: number; y1: number };

const KINK_MIN_CM = 1, TJ_LINE_M = 0.002, TJ_END_M = 0.005, NEAR_MIN_M = 0.0005, NEAR_MAX_M = 0.02;

const WALL_CLASSES: readonly number[] = [THIN_CLASS.wall, THIN_CLASS.shell];
/** The wall triangles of a vertex range (thin class `wall` or `shell` unless `classes` says, vertical within ~1 deg). */
export function wallTriangles(ch: ChunkArrays, v0 = 0, v1 = Infinity, classes: readonly number[] = WALL_CLASSES): number[] {
  const P = ch.positions, out: number[] = [];
  for (let t = 0; t < ch.indices.length; t += 3) {
    const a = ch.indices[t], b = ch.indices[t + 1], c = ch.indices[t + 2];
    if (a < v0 || a >= v1 || b < v0 || b >= v1 || c < v0 || c >= v1) continue;
    const cls = ch.thin?.[a * 2 + 1];
    if (ch.thin && !classes.includes(cls!)) continue;
    const n = normal(P, a, b, c);
    if (!n || Math.abs(n[2]) > 0.02) continue;
    out.push(a, b, c);
  }
  return out;
}

function normal(P: Float32Array, a: number, b: number, c: number): [number, number, number] | null {
  const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
  const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
  return l < 1e-6 ? null : [nx / l, ny / l, nz / l];
}

/** Position key at 1 mm. */
const pkey = (P: Float32Array, i: number) => `${Math.round(P[i * 3] * 1000)},${Math.round(P[i * 3 + 1] * 1000)},${Math.round(P[i * 3 + 2] * 1000)}`;

/**
 * The affine uv map of a vertical triangle in wall-plane coordinates (s along the wall's horizontal, z up):
 * uv = [[a, b], [c, d]] * [s, z] + [e, f]. Null when the triangle is degenerate in that plane.
 */
function affineMap(P: Float32Array, UV: Float32Array, tri: readonly number[], sx: number, sy: number) {
  const s = tri.map(i => P[i * 3] * sx + P[i * 3 + 1] * sy), z = tri.map(i => P[i * 3 + 2]);
  const ds1 = s[1] - s[0], dz1 = z[1] - z[0], ds2 = s[2] - s[0], dz2 = z[2] - z[0], det = ds1 * dz2 - ds2 * dz1;
  if (Math.abs(det) < 1e-6) return null;
  const solve = (k: 0 | 1) => {
    const w0 = UV[tri[0] * 2 + k], w1 = UV[tri[1] * 2 + k] - w0, w2 = UV[tri[2] * 2 + k] - w0;
    const gs = (w1 * dz2 - w2 * dz1) / det, gz = (ds1 * w2 - ds2 * w1) / det;
    return { gs, gz, c: w0 - gs * s[0] - gz * z[0] };
  };
  return { u: solve(0), v: solve(1) };
}

/**
 * `footprint`: the pand's ring edges in chunk metres; with them, `endGaps` lists each drawn edge whose wall stops 1 mm to
 * 1 m short of an end (no wall vertex of the pand on the edge's line there): a slit into the building at that vertex.
 */
export function wallMeshDefects(ch: ChunkArrays, v0 = 0, v1 = Infinity, footprint: readonly FootprintEdge[] = [], classes: readonly number[] = WALL_CLASSES): WallMeshDefects {
  const P = ch.positions, UV = ch.uvs, L = ch.layers;
  const tris = wallTriangles(ch, v0, v1, classes);
  const kinks: UvKink[] = [], tjunctions: TJunction[] = [], nearMiss: NearMiss[] = [];
  const T = tris.length / 3;
  // Edges by position, both ends at 1 mm.
  const edges = new Map<string, Array<{ t: number; a: number; b: number; c: number }>>();
  for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) {
    const a = tris[t * 3 + k], b = tris[t * 3 + (k + 1) % 3], c = tris[t * 3 + (k + 2) % 3];
    const ka = pkey(P, a), kb = pkey(P, b), key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
    let list = edges.get(key); if (!list) edges.set(key, list = []);
    list.push({ t, a, b, c });
  }
  const uvSame = (i: number, j: number) => Math.abs(UV[i * 2] - UV[j * 2]) < 1e-4 && Math.abs(UV[i * 2 + 1] - UV[j * 2 + 1]) < 1e-4;
  for (const list of edges.values()) {
    if (list.length < 2) continue;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const A = list[i], B = list[j];
      const nA = normal(P, tris[A.t * 3], tris[A.t * 3 + 1], tris[A.t * 3 + 2]), nB = normal(P, tris[B.t * 3], tris[B.t * 3 + 1], tris[B.t * 3 + 2]);
      if (!nA || !nB || nA[0] * nB[0] + nA[1] * nB[1] < 0.9999) continue;
      if (L[A.a] !== L[B.a] || L[A.a] !== L[A.c] || L[B.a] !== L[B.c]) continue;
      // The shared edge's two ends, matched by position, carry the same uv in both triangles.
      const bMatch = pkey(P, A.a) === pkey(P, B.a) ? [B.a, B.b] : [B.b, B.a];
      if (!uvSame(A.a, bMatch[0]) || !uvSame(A.b, bMatch[1])) continue;
      const hl = Math.hypot(nA[0], nA[1]), sx = -nA[1] / hl, sy = nA[0] / hl;
      const map = affineMap(P, UV, [A.a, A.b, A.c], sx, sy);
      if (!map) continue;
      const s = P[B.c * 3] * sx + P[B.c * 3 + 1] * sy, z = P[B.c * 3 + 2];
      const du = map.u.gs * s + map.u.gz * z + map.u.c - UV[B.c * 2], dv = map.v.gs * s + map.v.gz * z + map.v.c - UV[B.c * 2 + 1];
      // Back to metres on the wall through the inverse of A's map.
      const det = map.u.gs * map.v.gz - map.u.gz * map.v.gs;
      if (Math.abs(det) < 1e-9) continue;
      const ds = (map.v.gz * du - map.u.gz * dv) / det, dz = (-map.v.gs * du + map.u.gs * dv) / det;
      const cm = Math.hypot(ds, dz) * 100;
      if (cm >= KINK_MIN_CM) kinks.push({ cm, layer: L[A.a], at: [P[B.c * 3], P[B.c * 3 + 1], P[B.c * 3 + 2]] });
    }
  }
  // T-junctions: wall vertices hashed in 1 m cells; each triangle edge walks the cells along it.
  const verts = [...new Set(tris)];
  const cell = (x: number) => Math.floor(x);
  const grid = new Map<string, number[]>();
  for (const i of verts) { const k = `${cell(P[i * 3])},${cell(P[i * 3 + 1])},${cell(P[i * 3 + 2])}`; let g = grid.get(k); if (!g) grid.set(k, g = []); g.push(i); }
  const seen = new Set<string>();
  for (const [key, list] of edges) {
    const { a, b } = list[0];
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], bx = P[b * 3], by = P[b * 3 + 1], bz = P[b * 3 + 2];
    const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
    if (len < 2 * TJ_END_M) continue;
    const cells = new Set<string>();
    const steps = Math.ceil(len / 0.5);
    for (let s = 0; s <= steps; s++) {
      const x = ax + dx * s / steps, y = ay + dy * s / steps, z = az + dz * s / steps;
      for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) for (const oz of [-1, 0, 1]) cells.add(`${cell(x) + ox},${cell(y) + oy},${cell(z) + oz}`);
    }
    for (const ck of cells) for (const p of grid.get(ck) ?? []) {
      const px = P[p * 3] - ax, py = P[p * 3 + 1] - ay, pz = P[p * 3 + 2] - az;
      const t = (px * dx + py * dy + pz * dz) / len;
      if (t < TJ_END_M || t > len - TJ_END_M) continue;
      const off = Math.hypot(px - dx * t / len, py - dy * t / len, pz - dz * t / len);
      if (off > TJ_LINE_M) continue;
      const id = `${key}@${pkey(P, p)}`;
      if (seen.has(id)) continue;
      seen.add(id);
      tjunctions.push({ mm: off * 1000, spanM: len, at: [P[p * 3], P[p * 3 + 1], P[p * 3 + 2]] });
    }
  }
  // Near-miss vertices: same height (1 mm), 0.5 mm to 2 cm apart in plan.
  const byZ = new Map<number, number[]>();
  for (const i of verts) { const z = Math.round(P[i * 3 + 2] * 1000); let g = byZ.get(z); if (!g) byZ.set(z, g = []); g.push(i); }
  const nmSeen = new Set<string>();
  for (const list of byZ.values()) {
    if (list.length < 2) continue;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const p = list[i], q = list[j], d = Math.hypot(P[p * 3] - P[q * 3], P[p * 3 + 1] - P[q * 3 + 1]);
      if (d < NEAR_MIN_M || d > NEAR_MAX_M) continue;
      const id = [pkey(P, p), pkey(P, q)].sort().join('|');
      if (nmSeen.has(id)) continue;
      nmSeen.add(id);
      nearMiss.push({ mm: d * 1000, at: [P[p * 3], P[p * 3 + 1], P[p * 3 + 2]] });
    }
  }
  // End gaps: a drawn footprint edge whose wall stops short of one of its ends, with no wall of the pand on its line there.
  const endGaps: EndGap[] = [];
  for (const f of footprint) {
    const len = Math.hypot(f.x1 - f.x0, f.y1 - f.y0);
    if (len < 0.01) continue;
    const ux = (f.x1 - f.x0) / len, uy = (f.y1 - f.y0) / len;
    let lo = Infinity, hi = -Infinity, any = false;
    // Only triangles in the edge's own plane count (a jog's corner vertex lies on the line too).
    for (let t = 0; t < T; t++) {
      const n = normal(P, tris[t * 3], tris[t * 3 + 1], tris[t * 3 + 2]);
      if (!n || Math.abs(n[0] * uy - n[1] * ux) < 0.999) continue;
      for (let k = 0; k < 3; k++) {
        const i = tris[t * 3 + k];
        const dx = P[i * 3] - f.x0, dy = P[i * 3 + 1] - f.y0, a = dx * ux + dy * uy, off = Math.abs(dx * uy - dy * ux);
        if (off > 0.002 || a < -0.001 || a > len + 0.001) continue;
        any = true; lo = Math.min(lo, a); hi = Math.max(hi, a);
      }
    }
    if (!any) continue;
    for (const [gap, at, sign] of [[lo, [f.x0, f.y0], 1], [len - hi, [f.x1, f.y1], -1]] as const) if (gap > 0.001 && gap < 1) endGaps.push({ mm: gap * 1000, at: [at[0], at[1], 0], dir: [ux * sign, uy * sign] });
  }
  kinks.sort((x, y) => y.cm - x.cm); tjunctions.sort((x, y) => y.spanM - x.spanM); nearMiss.sort((x, y) => y.mm - x.mm); endGaps.sort((x, y) => y.mm - x.mm);
  return { kinks, tjunctions, nearMiss, endGaps, wallTris: T };
}
