// Open ground settled under the paving, and smooth ground normals (lane ground-tonight-20261218, T1 and T2), with the level
// model only (`?levels=1`, CellInput.settle). Pure, DOM-free.
//
// settleLayers: one owner per point. Every ground surface drapes on the same relief at its own lift (2-5 cm apart) but on
// its own triangles, so between their vertices a lower-ranked surface (the bare land, a lawn, a garden) comes through a
// higher-ranked one: grey in the green, green on the paving. Each lower surface's triangles that come through a higher one
// are split down to SETTLE_EDGE_M there and their vertices under the cover lie SETTLE_UNDER_M below it. Vertices at the
// cover's border and outside it keep their heights, so no seam opens, and the surface stays under the cover as its backing.
//
// gradientNormals: the drapes share no vertices (drape.ts vertex), so every triangle was lit by its own plane: a field of
// flat facets. The normals come from the ground height field's own slope instead, sampled on one world grid, so they are
// continuous over triangles, layers and cells. Heights do not change. A vertex whose plane stands more than
// NORMAL_KEEP_DEG off the field's slope (a skirt, a kerb side, a wall) keeps its own normal.
import type { MeshArrays } from '../drape.js';
import { ChunkNodes } from './chunks.js';
import type { HeightFn } from '../surface.js';

export const SETTLE_RES_M = 0.5, SETTLE_EDGE_M = 0.75, SETTLE_UNDER_M = 0.02, SETTLE_FIGHT_M = 0.004, SETTLE_MAX_M = 1, SETTLE_HANG_M = 0.12;
/** NORMAL_NEAR_M: a vertex farther than this off the field (a road on a deck) keeps its own normal. */
export const NORMAL_STEP_M = 2, NORMAL_KEEP_DEG = 30, NORMAL_NEAR_M = 0.4;

/** The settled layers, highest owner first (groundAudit.ts SURFACE_RANK); pitches (turf, clay) and decks are left out. */
export const SETTLE_RANK: Readonly<Record<string, number>> = {
  cycle: 7, asphalt: 6, brick: 6, klinker: 6, paving: 5, gravel: 5, square: 3, parking: 3, parkPath: 2.4,
  lawn: 2, bed: 2, shrub: 2, bark: 2, park: 2, wood: 2, parkGravel: 1.9, garden: 1.5, bare: 1, sand: 1, land: 0,
};
/** Only these are moved (the open ground); the paved layers are cover only. */
export const SETTLE_MOVES: ReadonlySet<string> = new Set(['lawn', 'bed', 'shrub', 'bark', 'park', 'wood', 'parkGravel', 'garden', 'bare', 'sand', 'land']);

/** Layers the seam skirts leave alone (groundCell.ts): the ground beside them is not moved. */
export const SETTLE_BESIDE: readonly string[] = ['ballast', 'track', 'deckTop'];

/** `coarse` for the phone build: 5 m pieces at the borders, hidden ones sunk whole: 4 to 6 % more triangles and 87 to 93 % less poke-through
 * (the desktop's 0.75 m cuts cost it 30 to 55 % more; five cells, 2026-12-22). */
export const SETTLE_TOUCH = { edgeM: 5, sinkM: 0.3 } as const;

/** Settle the open-ground layers of one cell in place; returns how many triangles were split. `hang`: also lay a verge that hangs over its cover's border under it (the default game; the level model's own ground does not have them). */
export function settleLayers(layers: Partial<Record<string, MeshArrays>>, rect: readonly [number, number, number, number], hang = false, coarse?: Readonly<{ edgeM: number; sinkM: number }>): number {
  const EDGE = coarse?.edgeM ?? SETTLE_EDGE_M;
  const R = SETTLE_RES_M, x0 = Math.floor(rect[0] / R) * R - 2, y0 = Math.floor(rect[1] / R) * R - 2, w = Math.ceil((rect[2] - x0 + 2) / R), h = Math.ceil((rect[3] - y0 + 2) / R);
  const cov = new Float32Array(w * h).fill(NaN);
  // Rail beds and deck tops take no seam skirt (groundCell.ts), so the ground beside them keeps its height: their samples and
  // the ones round them are never cover.
  const fixed = new Uint8Array(w * h);
  const ranks = [...new Set(Object.values(SETTLE_RANK))].sort((a, b) => b - a);
  let split = 0;
  /** Calls f(sample, z) at every sample centre inside the triangle: all of them, or only those with a cover (1) or without one (2). */
  const scan = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, f: (k: number, z: number) => void, only: 0 | 1 | 2 = 0) => {
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-9) return;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / R - 0.5)), i1 = Math.min(w - 1, Math.floor((Math.max(ax, bx, cx) - x0) / R - 0.5));
    const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - y0) / R - 0.5)), j1 = Math.min(h - 1, Math.floor((Math.max(ay, by, cy) - y0) / R - 0.5));
    const ux = by - cy, vx = cy - ay;
    for (let j = j0; j <= j1; j++) {
      const y = y0 + (j + 0.5) * R, uy = (cx - bx) * (y - cy), vy = (ax - cx) * (y - cy), row = j * w;
      let from = i0, to = i1;
      // A wide triangle fills half its box: the row's ends from its edges, a sample wider each way; the test below decides.
      if (i1 - i0 > 5) {
        let lo = Infinity, hi = -Infinity;
        for (let e = 0; e < 3; e++) {
          const px = e === 0 ? ax : e === 1 ? bx : cx, py = e === 0 ? ay : e === 1 ? by : cy, qx = e === 0 ? bx : e === 1 ? cx : ax, qy = e === 0 ? by : e === 1 ? cy : ay;
          const l = Math.min(py, qy), g = Math.max(py, qy);
          if (y < l - R || y > g + R) continue;
          const s = g - l < 1e-9 ? NaN : Math.max(0, Math.min(1, (y - py) / (qy - py))), x = px + (qx - px) * s;
          if (s === s) { lo = Math.min(lo, x); hi = Math.max(hi, x); } else { lo = Math.min(lo, px, qx); hi = Math.max(hi, px, qx); }
        }
        if (hi >= lo) { from = Math.max(i0, Math.floor((lo - x0) / R - 0.5) - 1); to = Math.min(i1, Math.ceil((hi - x0) / R - 0.5) + 1); }
      }
      for (let i = from; i <= to; i++) {
        if (only && (cov[row + i] === cov[row + i]) !== (only === 1)) continue;
        const x = x0 + (i + 0.5) * R, u = (ux * (x - cx) + uy) / det, v = (vx * (x - cx) + vy) / det;
        if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) f(row + i, u * az + v * bz + (1 - u - v) * cz);
      }
    }
  };
  for (const name of SETTLE_BESIDE) {
    const m = layers[name];
    if (m) for (let t = 0, p = m.positions, ix = m.indices; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3; scan(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2], k => { for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const q = k + dj * w + di; if (q >= 0 && q < fixed.length) fixed[q] = 1; } }); }
  }
  /** The lowest cover over the four samples round a point; NaN unless all four are covered near z. */
  const coverAt = (x: number, y: number, z: number): number => {
    const i = Math.floor((x - x0) / R - 0.5), j = Math.floor((y - y0) / R - 0.5);
    if (i < 0 || j < 0 || i + 1 >= w || j + 1 >= h) return NaN;
    let lo = Infinity;
    for (const k of [j * w + i, j * w + i + 1, (j + 1) * w + i, (j + 1) * w + i + 1]) { const c = cov[k]; if (!(Math.abs(z - c) <= SETTLE_MAX_M)) return NaN; if (c < lo) lo = c; }
    return lo;
  };
  /**
   * A split's corner at the cover's border, SETTLE_HANG_M and more over it: the height that lays it under the cover its own samples have,
   * else NaN. Left up, the verge hung over the path's edge in teeth (Uitdammerdijk, 52.385712,5.018465: 25-35 cm of lawn).
   */
  const hangAt = (x: number, y: number, z: number): number => {
    const i = Math.floor((x - x0) / R - 0.5), j = Math.floor((y - y0) / R - 0.5);
    if (i < 0 || j < 0 || i + 1 >= w || j + 1 >= h) return NaN;
    let lo = Infinity;
    for (const k of [j * w + i, j * w + i + 1, (j + 1) * w + i, (j + 1) * w + i + 1]) { const c = cov[k]; if (z - c >= SETTLE_HANG_M && z - c <= SETTLE_MAX_M && c < lo) lo = c; }
    return lo === Infinity ? NaN : lo;
  };
  for (const rank of ranks) {
    const names = Object.keys(SETTLE_RANK).filter(l => SETTLE_RANK[l] === rank && layers[l]?.indices.length);
    for (const name of names) {
      if (!SETTLE_MOVES.has(name)) continue;
      const m = layers[name]!, p = m.positions, hit = new Uint8Array(w * h), ix = m.indices;
      const tri = (t: number, f: (k: number, z: number) => void) => { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3; scan(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2], f, 1); };
      let any = false;
      // The samples where this layer comes through (or lies within a depth step of) its cover, with their neighbours.
      for (let t = 0; t < ix.length; t += 3) tri(t, (k, z) => { const d = z - cov[k]; if (d > -SETTLE_FIGHT_M && d <= SETTLE_MAX_M) { any = true; const i = k % w; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const q = k + dj * w + di; if (q >= 0 && q < hit.length && i + di >= 0 && i + di < w) hit[q] = 1; } } });
      if (!any) continue;
      const touches = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): boolean => {
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / R)), i1 = Math.min(w - 1, Math.floor((Math.max(ax, bx, cx) - x0) / R)), j0 = Math.max(0, Math.floor((Math.min(ay, by, cy) - y0) / R)), j1 = Math.min(h - 1, Math.floor((Math.max(ay, by, cy) - y0) / R));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (hit[j * w + i]) return true;
        return false;
      };
      /** The whole piece laid under its cover, where every sample in its box is covered near it and the lowered plane stays under them; else null (split on). */
      const lowered = (q: readonly number[], r: readonly number[], s: readonly number[]): number[][] | null => {
        const i0 = Math.floor((Math.min(q[0], r[0], s[0]) - x0) / R - 0.5), i1 = Math.ceil((Math.max(q[0], r[0], s[0]) - x0) / R - 0.5), j0 = Math.floor((Math.min(q[1], r[1], s[1]) - y0) / R - 0.5), j1 = Math.ceil((Math.max(q[1], r[1], s[1]) - y0) / R - 0.5);
        if (i0 < 0 || j0 < 0 || i1 >= w || j1 >= h) return null;
        const z = Math.max(q[2], r[2], s[2]), lo = Math.min(q[2], r[2], s[2]);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = cov[j * w + i]; if (!(z - c <= SETTLE_MAX_M && c - lo <= SETTLE_MAX_M)) return null; }
        const v = [q, r, s].map(p0 => { const d = p0.slice(); d[2] = Math.min(d[2], coverAt(d[0], d[1], d[2]) - SETTLE_UNDER_M); return d; });
        if (v.some(d => d[2] !== d[2])) return null;
        // `coarse`: a hidden piece goes as deep as its highest point asks, up to sinkM, instead of being split to follow the cover.
        if (coarse) {
          let up = 0;
          scan(v[0][0], v[0][1], v[0][2], v[1][0], v[1][1], v[1][2], v[2][0], v[2][1], v[2][2], (k, zz) => { up = Math.max(up, zz - cov[k] + SETTLE_UNDER_M); }, 1);
          if (up > coarse.sinkM) return null;
          for (const d of v) d[2] -= up;
          return v;
        }
        let ok = true;
        scan(v[0][0], v[0][1], v[0][2], v[1][0], v[1][1], v[1][2], v[2][0], v[2][1], v[2][2], (k, zz) => { if (zz > cov[k] - SETTLE_FIGHT_M) ok = false; }, 1);
        return ok ? v : null;
      };
      const keep: number[] = [], uv = m.uvs, col = m.colors, width = 5 + (col ? 3 : 0);
      const at = (q: number): number[] => [p[q * 3], p[q * 3 + 1], p[q * 3 + 2], uv[q * 2], uv[q * 2 + 1], ...(col ? [col[q * 3], col[q * 3 + 1], col[q * 3 + 2]] : [])];
      const mid = (a: readonly number[], b: readonly number[]): number[] => { const m: number[] = []; for (let i = 0; i < width; i++) m.push((a[i] + b[i]) / 2); return m; };
      const emit = (v: readonly number[]): number => { p.push(v[0], v[1], v[2]); uv.push(v[3], v[4]); if (col) col.push(v[5], v[6], v[7]); return p.length / 3 - 1; };
      const n = ix.length;
      for (let t = 0; t < n; t += 3) {
        const ia = ix[t] * 3, ib = ix[t + 1] * 3, ic = ix[t + 2] * 3, ax = p[ia], ay = p[ia + 1], bx = p[ib], by = p[ib + 1], cx = p[ic], cy = p[ic + 1];
        const flat = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) < 1e-6;
        if (flat || !touches(ax, ay, bx, by, cx, cy)) { keep.push(ix[t], ix[t + 1], ix[t + 2]); continue; }
        const stack = [[at(ix[t]), at(ix[t + 1]), at(ix[t + 2])]], out: number[][][] = [];
        let moved = false;
        while (stack.length) {
          const [q, r, s] = stack.pop()!;
          if (touches(q[0], q[1], r[0], r[1], s[0], s[1])) {
            const e1 = Math.hypot(r[0] - q[0], r[1] - q[1]), e2 = Math.hypot(s[0] - r[0], s[1] - r[1]), e3 = Math.hypot(q[0] - s[0], q[1] - s[1]), e = Math.max(e1, e2, e3);
            const whole = e > EDGE ? lowered(q, r, s) : null;
            if (whole) { moved = true; out.push(whole); continue; }
            if (e > EDGE) {
              if (e === e1) { const k = mid(q, r); stack.push([q, k, s], [k, r, s]); } else if (e === e2) { const k = mid(r, s); stack.push([q, r, k], [q, k, s]); } else { const k = mid(s, q); stack.push([q, r, k], [k, r, s]); }
              continue;
            }
            const low = [q, r, s].map(v => { let lo = coverAt(v[0], v[1], v[2]); if (hang && lo !== lo) lo = hangAt(v[0], v[1], v[2]); if (!(v[2] > lo - SETTLE_UNDER_M)) return v; moved = true; const d = v.slice(); d[2] = lo - SETTLE_UNDER_M; return d; });
            out.push(low);
          } else out.push([q, r, s]);
        }
        if (!moved) { keep.push(ix[t], ix[t + 1], ix[t + 2]); continue; }
        split++;
        const seen = new Map<string, number>();
        for (const o of out) for (const v of o) { const k = `${v[0]},${v[1]},${v[2]}`; let q = seen.get(k); if (q === undefined) seen.set(k, q = emit(v)); keep.push(q); }
      }
      layers[name] = { ...m, indices: keep };
    }
    // This rank covers the lower ones (the highest rank at a sample rules); nothing lies under the last.
    if (rank === ranks[ranks.length - 1]) break;
    for (const name of names) {
      const { positions: p, indices: ix } = layers[name]!;
      for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3; scan(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2], (k, z) => { if (cov[k] !== cov[k] && !fixed[k]) cov[k] = z; }, 2); }
    }
  }
  return split;
}

/** The ground field's slope and height at a point: [dz/dx, dz/dy, z]. */
export type SlopeFn = (x: number, y: number) => [number, number, number] | null;

/** The slope of `height` on one world grid of NORMAL_STEP_M, bilinear between nodes: a normal function shared by every cell. */
export function slopeField(height: HeightFn): SlopeFn {
  const S = NORMAL_STEP_M, nodes = new ChunkNodes(3), heights = new ChunkNodes(1), G = new Float64Array(12);
  // Central differences over the grid's own nodes: one height per node, read by its four neighbours.
  const at = (i: number, j: number): number => { if (heights.find(i, j)) return heights.v[heights.o]; const { v, o } = heights; return v[o] = height(i * S, j * S); };
  /** The node's slope and height into G from `t`. */
  const node = (i: number, j: number, t: number): void => {
    const had = nodes.find(i, j), { v, o } = nodes;
    if (!had) { v[o] = (at(i + 1, j) - at(i - 1, j)) / (2 * S); v[o + 1] = (at(i, j + 1) - at(i, j - 1)) / (2 * S); v[o + 2] = at(i, j); }
    G[t] = v[o]; G[t + 1] = v[o + 1]; G[t + 2] = v[o + 2];
  };
  return (x, y) => {
    const i = Math.floor(x / S), j = Math.floor(y / S), u = x / S - i, v = y / S - j;
    node(i, j, 0); node(i + 1, j, 3); node(i, j + 1, 6); node(i + 1, j + 1, 9);
    const gx = (G[0] * (1 - u) + G[3] * u) * (1 - v) + (G[6] * (1 - u) + G[9] * u) * v, gy = (G[1] * (1 - u) + G[4] * u) * (1 - v) + (G[7] * (1 - u) + G[10] * u) * v, z = (G[2] * (1 - u) + G[5] * u) * (1 - v) + (G[8] * (1 - u) + G[11] * u) * v;
    return gx === gx && gy === gy && z === z ? [gx, gy, z] : null;
  };
}

/** Replace the drape vertices' facet normals with the field's, in place. */
export function gradientNormals(mesh: { positions: Float32Array; normals: Float32Array }, slope: SlopeFn): void {
  const { positions: p, normals: n } = mesh, min = Math.cos(NORMAL_KEEP_DEG * Math.PI / 180);
  for (let k = 0; k < p.length; k += 3) {
    const g = slope(p[k], p[k + 1]);
    if (!g || Math.abs(p[k + 2] - g[2]) > NORMAL_NEAR_M) continue;
    const l = Math.hypot(g[0], g[1], 1), nx = -g[0] / l, ny = -g[1] / l, nz = 1 / l;
    if (n[k] * nx + n[k + 1] * ny + n[k + 2] * nz < min) continue;
    n[k] = nx; n[k + 1] = ny; n[k + 2] = nz;
  }
}
