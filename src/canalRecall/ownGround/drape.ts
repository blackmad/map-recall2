// Draped geometry on a height function: ribbons along polylines, junction
// discs, subdivided polygons, a relief grid, kerbs and walls (pure, no three).
//
// Every vertex takes z = height(x, y) + lift, so street bands, the route
// ribbon and the question-street highlight follow ramps and bridge humps
// exactly as the land does. UVs are world metres (tiled textures stay put).

import type { HeightFn, Vec2 } from './surface.js';
import { ChunkNodes } from './levels/chunks.js';

export interface MeshArrays { positions: number[]; uvs: number[]; indices: number[]; colors?: number[] }
export const emptyMesh = (colors = false): MeshArrays => ({ positions: [], uvs: [], indices: [], ...(colors ? { colors: [] } : {}) });

export function vertex(m: MeshArrays, x: number, y: number, z: number, colour?: [number, number, number]): number {
  m.positions.push(x, y, z);
  m.uvs.push(x, y);
  if (m.colors) m.colors.push(...(colour ?? [1, 1, 1]));
  return m.positions.length / 3 - 1;
}

export const triangleCount = (m: MeshArrays) => m.indices.length / 3;

/** Polyline length and cumulative stations. */
export function stations(pts: readonly Vec2[]): number[] {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return s;
}

/** Point at station `t` along a polyline (clamped). */
export function pointAt(pts: readonly Vec2[], st: readonly number[], t: number): Vec2 {
  if (t <= 0) return pts[0];
  if (t >= st[st.length - 1]) return pts[pts.length - 1];
  let i = 1;
  while (st[i] < t) i++;
  const u = (t - st[i - 1]) / ((st[i] - st[i - 1]) || 1);
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
}

/** The parts of a polyline outside the given station intervals (sorted, merged here). */
export function cutIntervals(pts: readonly Vec2[], cuts: [number, number][]): Vec2[][] {
  const st = stations(pts), total = st[st.length - 1];
  const merged: [number, number][] = [];
  for (const c of [...cuts].sort((a, b) => a[0] - b[0])) {
    const last = merged[merged.length - 1];
    if (last && c[0] <= last[1]) last[1] = Math.max(last[1], c[1]); else merged.push([c[0], c[1]]);
  }
  const keep: [number, number][] = [];
  let at = 0;
  for (const [a, b] of merged) { if (a > at) keep.push([at, Math.min(a, total)]); at = Math.max(at, b); }
  if (at < total) keep.push([at, total]);
  return keep.filter(([a, b]) => b - a > 0.05).map(([a, b]) => {
    const out: Vec2[] = [pointAt(pts, st, a)];
    for (let i = 0; i < pts.length; i++) if (st[i] > a && st[i] < b) out.push(pts[i]);
    out.push(pointAt(pts, st, b));
    return out;
  });
}

/** Resample a polyline so no segment exceeds `step` (keeps original vertices). */
export function densify(pts: readonly Vec2[], step: number): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  if (pts.length) out.push(pts[pts.length - 1]);
  return out;
}

/**
 * Resample a polyline where the relief bends: a segment is halved while it is longer than `maxStep`, or at least
 * twice `minStep` with the surface at its midpoint or quarter points more than `tol` off the chord (keeps original
 * vertices). A graded street's kerb keeps its own corners; a hump or a quay ramp gets the stations.
 */
export function densifyOnRelief(pts: readonly Vec2[], height: HeightFn, tol: number, minStep: number, maxStep: number, /** No cuts for the height here (the end of a deck over dry land). */ calm?: (x: number, y: number) => boolean): Vec2[] {
  const out: Vec2[] = [];
  const off = (a: Vec2, za: number, b: Vec2, zb: number, t: number) => Math.abs(height(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) - (za + (zb - za) * t)) > tol;
  const run = (a: Vec2, za: number, b: Vec2, zb: number): void => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len > maxStep || (len >= 2 * minStep && !calm?.((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) && (off(a, za, b, zb, 0.5) || off(a, za, b, zb, 0.25) || off(a, za, b, zb, 0.75)))) {
      const m: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], zm = height(m[0], m[1]);
      run(a, za, m, zm); out.push(m); run(m, zm, b, zb);
    }
  };
  let za = pts.length ? height(pts[0][0], pts[0][1]) : 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const zb = height(pts[i + 1][0], pts[i + 1][1]);
    out.push(pts[i]); run(pts[i], za, pts[i + 1], zb); za = zb;
  }
  if (pts.length) out.push(pts[pts.length - 1]);
  return out;
}

/** A line this steep that rises this far between two of its points follows a jump in the ground, not a slope. */
export const JUMP_GRADE = 0.6, JUMP_M = 1;
/** The stretch between two points, read every half metre, that rises over JUMP_M at more than JUMP_GRADE: its two ends, or null. */
function stepBetween(a: Vec2, za: number, b: Vec2, height: HeightFn): [Vec2, Vec2] | null {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(len / 0.5), at = (k: number): Vec2 => (k === n ? b : [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  const z = Array.from({ length: n + 1 }, (_, k) => (k ? height(...at(k)) : za)), way = (k: number) => (Math.abs(z[k] - z[k - 1]) > JUMP_GRADE * len / n ? Math.sign(z[k] - z[k - 1]) : 0);
  for (let k = 1, from = 1; k <= n; k++) {
    if (!way(k) || way(k) !== way(from)) from = k;
    if ((k === n || way(k + 1) !== way(from)) && Math.abs(z[k] - z[from - 1]) > JUMP_M) return [at(from - 1), at(k)];
  }
  return null;
}
/**
 * The pieces of a draped line without the segments that jump between two levels: a street that clips the corner of a
 * bridge's lift had one kerb point 4 m up, drawn as a spike (the canal bridge at the Provincialeweg, 52.33191, 4.97540).
 */
export function withoutJumps(line: Vec2[], height: HeightFn): Vec2[][] {
  const out: Vec2[][] = [];
  let piece: Vec2[] = line.slice(0, 1), cut = false, za = line.length ? height(line[0][0], line[0][1]) : 0;
  const end = () => { cut = true; if (piece.length > 1) out.push(piece); };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], zb = height(b[0], b[1]), rise = Math.abs(zb - za);
    if (rise > JUMP_M) {
      if (rise > JUMP_GRADE * Math.hypot(b[0] - a[0], b[1] - a[1])) { end(); piece = []; } else {
        // The points lie far apart, so the line between them looks like a ramp: up to the step, and on from it.
        const step = stepBetween(a, za, b, height);
        if (step) { if (step[0][0] !== a[0] || step[0][1] !== a[1]) piece.push(step[0]); end(); piece = step[1][0] !== b[0] || step[1][1] !== b[1] ? [step[1]] : []; }
      }
    }
    piece.push(b);
    za = zb;
  }
  if (!cut) return [line];
  if (piece.length > 1) out.push(piece);
  return out;
}

/**
 * Left normals per vertex with mitred joins (limited, so a hairpin does not
 * shoot a spike). Returns [nx, ny, miterScale] per vertex.
 */
export function vertexNormals(pts: readonly Vec2[], miterLimit = 2.5): [number, number, number][] {
  const n = pts.length, out: [number, number, number][] = [];
  const segN = (i: number): Vec2 => {
    const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  };
  for (let i = 0; i < n; i++) {
    const a = i > 0 ? segN(i - 1) : null, b = i < n - 1 ? segN(i) : null;
    if (!a || !b) { const s = (a ?? b)!; out.push([s[0], s[1], 1]); continue; }
    let mx = a[0] + b[0], my = a[1] + b[1];
    const ml = Math.hypot(mx, my);
    if (ml < 1e-6) { out.push([b[0], b[1], 1]); continue; }
    mx /= ml; my /= ml;
    const cos = mx * b[0] + my * b[1];
    out.push([mx, my, Math.min(miterLimit, 1 / Math.max(cos, 1e-3))]);
  }
  return out;
}

export interface RibbonOptions {
  /** edgeWall: the colour of the wall's foot (`colour` at its top). */
  footColour?: [number, number, number];
  /** Max segment length along the ribbon before draping, metres. */
  step?: number;
  /** Extra vertices across (for wide bands on cambered/sloped ground). */
  across?: number;
  colour?: [number, number, number];
  /** A colour ramp across the ribbon: the left edge's colour to the right edge's, linear (overrides `colour`). */
  ramp?: { left: [number, number, number]; right: [number, number, number] };
}

/**
 * A band `width` wide whose centre is offset `offset` metres to the left of the
 * polyline, draped at height + lift. CCW from above.
 */
export function ribbon(m: MeshArrays, pts: readonly Vec2[], offset: number, width: number, height: HeightFn, lift: number, opts: RibbonOptions = {}): void {
  if (pts.length < 2 || width <= 0) return;
  const dense = densify(pts, opts.step ?? 3);
  const normals = vertexNormals(dense);
  const across = Math.max(1, opts.across ?? (width > 7 ? 2 : 1));
  let prev: number[] | null = null;
  for (let i = 0; i < dense.length; i++) {
    const [nx, ny, k] = normals[i], row: number[] = [];
    for (let c = 0; c <= across; c++) {
      const o = (offset + width / 2 - (width * c) / across) * k; // left edge first
      const x = dense[i][0] + nx * o, y = dense[i][1] + ny * o;
      const r = opts.ramp, u = c / across;
      const colour: [number, number, number] | undefined = r ? [0, 1, 2].map(j => r.left[j] + (r.right[j] - r.left[j]) * u) as [number, number, number] : opts.colour;
      row.push(vertex(m, x, y, height(x, y) + lift, colour));
    }
    if (prev) for (let c = 0; c < across; c++) {
      // prev = start, row = end; left→right across. CCW seen from above.
      const a = prev[c], b = prev[c + 1], cc = row[c + 1], d = row[c];
      m.indices.push(b, cc, d, b, d, a);
    }
    prev = row;
  }
}

/**
 * A vertical face along the offset edge of a band (kerb faces, deck fascias):
 * from height + top down to height + bottom, facing `facing` (+1 left, −1 right of travel).
 */
export function edgeWall(m: MeshArrays, pts: readonly Vec2[], offset: number, height: HeightFn, top: number, bottom: number, facing: 1 | -1, opts: RibbonOptions = {}): void {
  if (pts.length < 2) return;
  const dense = densify(pts, opts.step ?? 3);
  const normals = vertexNormals(dense);
  let prev: [number, number] | null = null;
  for (let i = 0; i < dense.length; i++) {
    const [nx, ny, k] = normals[i];
    const x = dense[i][0] + nx * offset * k, y = dense[i][1] + ny * offset * k, h = height(x, y);
    const t = vertex(m, x, y, h + top, opts.colour), b = vertex(m, x, y, h + bottom, opts.footColour ?? opts.colour);
    if (prev) {
      if (facing === 1) m.indices.push(prev[0], b, prev[1], prev[0], t, b);
      else m.indices.push(prev[0], prev[1], b, prev[0], b, t);
    }
    prev = [t, b];
  }
}

/** A vertical end cap across a band at a polyline end (raised sidewalks cut at a junction). */
export function endCap(m: MeshArrays, p: Vec2, dir: Vec2, offset: number, width: number, height: HeightFn, top: number, bottom: number, facingForward: boolean, colour?: [number, number, number]): void {
  const nx = -dir[1], ny = dir[0];
  const l = offset + width / 2, r = offset - width / 2;
  const L: Vec2 = [p[0] + nx * l, p[1] + ny * l], R: Vec2 = [p[0] + nx * r, p[1] + ny * r];
  const hl = height(L[0], L[1]), hr = height(R[0], R[1]);
  const lt = vertex(m, L[0], L[1], hl + top, colour), lb = vertex(m, L[0], L[1], hl + bottom, colour);
  const rt = vertex(m, R[0], R[1], hr + top, colour), rb = vertex(m, R[0], R[1], hr + bottom, colour);
  if (facingForward) m.indices.push(lt, rb, lb, lt, rt, rb); else m.indices.push(lt, lb, rb, lt, rb, rt);
}

/** A draped disc (junction fill), `sides` around. */
export function disc(m: MeshArrays, c: Vec2, r: number, height: HeightFn, lift: number, sides = 12, colour?: [number, number, number]): void {
  // A centre-and-rim fan cuts across a ramp: a junction disc at a bridge end sat up to 0.25 m above the deck under it, a visible tear
  // where the approach meets the deck. Where the surface under the disc is not planar (half-radius samples off the centre/rim
  // average by over 1.5 cm) it gets concentric rings about 1.5 m apart; flat ground, nearly all discs, keeps the cheap fan
  // (rings on every disc added 47% triangles and 10x the cell build time).
  const h0 = height(c[0], c[1]);
  let bump = 0;
  for (let s = 0; s < 8; s++) {
    const t = (s / 8) * Math.PI * 2, cx = Math.cos(t), cy = Math.sin(t);
    bump = Math.max(bump, Math.abs(height(c[0] + cx * r / 2, c[1] + cy * r / 2) - (h0 + height(c[0] + cx * r, c[1] + cy * r)) / 2));
  }
  const rings = bump > 0.015 ? Math.max(2, Math.min(4, Math.ceil(r / 1.5))) : 1;
  const centre = vertex(m, c[0], c[1], h0 + lift, colour);
  let prev = -1;
  for (let k = 1; k <= rings; k++) {
    const first = m.positions.length / 3, rk = (r * k) / rings;
    for (let s = 0; s < sides; s++) {
      const t = (s / sides) * Math.PI * 2, x = c[0] + Math.cos(t) * rk, y = c[1] + Math.sin(t) * rk;
      vertex(m, x, y, height(x, y) + lift, colour);
    }
    for (let s = 0; s < sides; s++) {
      const n = (s + 1) % sides;
      if (prev < 0) m.indices.push(centre, first + s, first + n);
      else m.indices.push(prev + s, first + s, first + n, prev + s, first + n, prev + n);
    }
    prev = first;
  }
}

/**
 * Triangles (flat 2D coords + index triples, e.g. from earcut) subdivided so no
 * edge exceeds `maxEdge`, then draped. Each triangle is split uniformly into n²;
 * neighbours with a different n meet at T-junctions a few millimetres apart,
 * which the relief beneath hides.
 */
export function drapeTriangles(m: MeshArrays, coords: ArrayLike<number>, tris: ArrayLike<number>, height: HeightFn, lift: number, maxEdge = 4, colour?: [number, number, number]): void {
  for (let t = 0; t < tris.length; t += 3) {
    const ax = coords[tris[t] * 2], ay = coords[tris[t] * 2 + 1], bx = coords[tris[t + 1] * 2], by = coords[tris[t + 1] * 2 + 1], cx = coords[tris[t + 2] * 2], cy = coords[tris[t + 2] * 2 + 1];
    const longest = Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - bx, cy - by), Math.hypot(ax - cx, ay - cy));
    const n = Math.max(1, Math.min(64, Math.ceil(longest / maxEdge)));
    // Make it CCW from above.
    const ccw = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax) > 0;
    const idx: number[][] = [];
    for (let i = 0; i <= n; i++) {
      idx.push([]);
      for (let j = 0; j <= n - i; j++) {
        const u = i / n, v = j / n, w = 1 - u - v;
        const x = ax * w + bx * u + cx * v, y = ay * w + by * u + cy * v;
        idx[i].push(vertex(m, x, y, height(x, y) + lift, colour));
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      const a = idx[i][j], b = idx[i + 1][j], c = idx[i][j + 1];
      if (ccw) m.indices.push(a, b, c); else m.indices.push(a, c, b);
      if (j < n - i - 1) {
        const d = idx[i + 1][j + 1];
        if (ccw) m.indices.push(b, d, c); else m.indices.push(b, c, d);
      }
    }
  }
}

/**
 * The relief as a regular grid over [x0,x1]×[y0,y1]; quads for which `keep`
 * says false (e.g. deep inside a canal) are skipped.
 */
export function reliefGrid(x0: number, y0: number, x1: number, y1: number, step: number, height: HeightFn, keep: (x: number, y: number) => boolean = () => true): MeshArrays {
  const m = emptyMesh();
  const nx = Math.ceil((x1 - x0) / step), ny = Math.ceil((y1 - y0) / step);
  const index = new Int32Array((nx + 1) * (ny + 1)).fill(-1);
  const at = (i: number, j: number) => {
    const k = j * (nx + 1) + i;
    if (index[k] < 0) { const x = x0 + i * step, y = y0 + j * step; index[k] = vertex(m, x, y, height(x, y)); }
    return index[k];
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!keep(x0 + (i + 0.5) * step, y0 + (j + 0.5) * step)) continue;
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    m.indices.push(a, b, c, a, c, d);
  }
  return m;
}

/**
 * The relief grid's own surface: the piecewise-planar interpolation of
 * `reliefGrid(…, step, height)` on global multiples of `step` (its triangles
 * a-b-c and a-c-d per quad). Bands draped on this instead of the true field
 * sit exactly `lift` over the land at every vertex, so a coarse land grid
 * cannot poke through a street between the street's own vertices (it did at
 * LOD 1: a 10 m grid over a 6 m drape hid half of De Clercqstraat).
 */
export function gridHeight(height: HeightFn, step: number): HeightFn {
  const cache = new Map<number, number>();
  const at = (i: number, j: number): number => {
    const k = i * 1_048_576 + j;
    let z = cache.get(k);
    if (z === undefined) { z = height(i * step, j * step); cache.set(k, z); }
    return z;
  };
  return (x, y) => {
    const fi = x / step, fj = y / step, i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j;
    const za = at(i, j), zb = at(i + 1, j), zc = at(i + 1, j + 1), zd = at(i, j + 1);
    return u >= v ? za + u * (zb - za) + v * (zc - zb) : za + v * (zd - za) + u * (zc - zd);
  };
}

/** Concatenate meshes, into arrays of the final size (growing ones hold up to half as much again). */
/** Under this many indices a mesh stays as it is: the buffers' own overhead would outweigh it. */
const OFF_HEAP_MIN = 300;
/**
 * A finished mesh in typed buffers, for reading only. A page's workers share one JavaScript heap of about 4 GB, and typed
 * buffers lie outside it: three ground workers with their pieces in plain lists filled it to the limit and the page
 * crashed (2026-12-25). Doubles stay doubles, so whatever is built from it is the same to the bit.
 */
export function offHeap(m: MeshArrays): MeshArrays {
  if (m.indices.length < OFF_HEAP_MIN || !Array.isArray(m.positions)) return m;
  const f = (a: number[]) => Float64Array.from(a) as unknown as number[];
  return { ...m, positions: f(m.positions), uvs: f(m.uvs), indices: Uint32Array.from(m.indices) as unknown as number[], ...(m.colors ? { colors: f(m.colors) } : {}) };
}
/** The mesh in plain lists again, which can be written to. */
export const onHeap = (m: MeshArrays): MeshArrays => (Array.isArray(m.positions) ? m : { ...m, positions: Array.from(m.positions), uvs: Array.from(m.uvs), indices: Array.from(m.indices), ...(m.colors ? { colors: Array.from(m.colors) } : {}) });

export function merge(meshes: readonly MeshArrays[]): MeshArrays {
  const total = (of: (m: MeshArrays) => number) => new Array<number>(meshes.reduce((n, m) => n + of(m), 0));
  const positions = total(m => m.positions.length), uvs = total(m => m.uvs.length), indices = total(m => m.indices.length);
  const colors = meshes.some(m => m.colors) ? total(m => m.colors ? m.colors.length : m.positions.length) : null;
  let p = 0, u = 0, c = 0, t = 0;
  for (const m of meshes) {
    const base = p / 3;
    for (const v of m.positions) positions[p++] = v;
    for (const v of m.uvs) uvs[u++] = v;
    if (colors) { if (m.colors) for (const v of m.colors) colors[c++] = v; else for (let k = 0; k < m.positions.length; k++) colors[c++] = 1; }
    for (const i of m.indices) indices[t++] = i + base;
  }
  return { positions, uvs, indices, ...(colors ? { colors } : {}) };
}

/**
 * Float bound on the land grid (lane G1 item D, issue #376). The 5 m land grid's surface floats over the relief in
 * every hollow narrower than a quad (a ditch, a dike's foot, a path's dip), and every natural layer drapes on that
 * surface (gridHeight), so the lawns, parks and open ground floated with it: G0's audit measured 26,292 m2 of float at
 * the named places, a third of their shard area. A quad whose surface stands more than `tol` over the relief at any of
 * its five half-step nodes (edge midpoints, centre) is split into four half-step quads on the relief; a quad beside a
 * split one takes the shared edge's midpoint and is fanned from its centre (relief), so the mesh stays watertight. The
 * split is a pure function of the quad's position (cells agree at their seams). Where no quad within one step splits,
 * the mesh and the surface are the grid's own, byte for byte.
 */
export interface FloatBoundGrid { height: HeightFn; mesh: (x0: number, y0: number, x1: number, y1: number, keep?: (x: number, y: number) => boolean) => MeshArrays; splits: () => number }
export function floatBoundGrid(height: HeightFn, step: number, tol: number): FloatBoundGrid {
  const h2 = step / 2;
  const node = new ChunkNodes(1);
  /** Height at half-step node (I, J) (global, in half steps). */
  const at2 = (I: number, J: number): number => {
    if (node.find(I, J)) return node.v[node.o];
    const { v, o } = node;
    return v[o] = height(I * h2, J * h2);
  };
  const coarse = (i: number, j: number, u: number, v: number): number => {
    const za = at2(2 * i, 2 * j), zb = at2(2 * i + 2, 2 * j), zc = at2(2 * i + 2, 2 * j + 2), zd = at2(2 * i, 2 * j + 2);
    return u >= v ? za + u * (zb - za) + v * (zc - zb) : za + v * (zd - za) + u * (zc - zd);
  };
  const splitMemo = new Map<number, boolean>();
  let nSplit = 0;
  const split = (i: number, j: number): boolean => {
    const k = i * 1_048_576 + j;
    let s = splitMemo.get(k);
    if (s === undefined) {
      s = coarse(i, j, 0.5, 0) - at2(2 * i + 1, 2 * j) > tol || coarse(i, j, 1, 0.5) - at2(2 * i + 2, 2 * j + 1) > tol || coarse(i, j, 0.5, 1) - at2(2 * i + 1, 2 * j + 2) > tol || coarse(i, j, 0, 0.5) - at2(2 * i, 2 * j + 1) > tol || coarse(i, j, 0.5, 0.5) - at2(2 * i + 1, 2 * j + 1) > tol;
      splitMemo.set(k, s);
      if (s) nSplit++;
    }
    return s;
  };
  /** The quad's triangles as half-step nodes, six numbers (aI, aJ, bI, bJ, cI, cJ) each (null: the plain a-b-c, a-c-d quad). */
  const triangles = (i: number, j: number): number[] | null => {
    const I = 2 * i, J = 2 * j;
    if (split(i, j)) {
      const out: number[] = [];
      for (let q = 0; q < 4; q++) { const a = I + (q & 1), b = J + (q >> 1); out.push(a, b, a + 1, b, a + 1, b + 1, a, b, a + 1, b + 1, a, b + 1); }
      return out;
    }
    const s = split(i, j - 1), e = split(i + 1, j), n = split(i, j + 1), w = split(i - 1, j);
    if (!s && !e && !n && !w) return null;
    // Transition: the ring a, (s), b, (e), c, (n), d, (w), fanned from the centre.
    const ring: number[] = [I, J];
    if (s) ring.push(I + 1, J);
    ring.push(I + 2, J);
    if (e) ring.push(I + 2, J + 1);
    ring.push(I + 2, J + 2);
    if (n) ring.push(I + 1, J + 2);
    ring.push(I, J + 2);
    if (w) ring.push(I, J + 1);
    const out: number[] = [];
    for (let k = 0; k < ring.length; k += 2) { const l = (k + 2) % ring.length; out.push(I + 1, J + 1, ring[k], ring[k + 1], ring[l], ring[l + 1]); }
    return out;
  };
  /** Kept per quad: every point draped on the land asks for its quad's. */
  const trisMemo = new Map<number, number[] | null>();
  const tris = (i: number, j: number): number[] | null => {
    const k = i * 1_048_576 + j;
    let t = trisMemo.get(k);
    if (t === undefined) trisMemo.set(k, t = triangles(i, j));
    return t;
  };
  const h = (x: number, y: number): number => {
    const fi = x / step, fj = y / step, i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j;
    const t = tris(i, j);
    if (!t) return coarse(i, j, u, v);
    const X = x / h2, Y = y / h2;
    for (let q = 0; q < t.length; q += 6) {
      const a0 = t[q], a1 = t[q + 1], b0 = t[q + 2], b1 = t[q + 3], c0 = t[q + 4], c1 = t[q + 5];
      const det = (b1 - c1) * (a0 - c0) + (c0 - b0) * (a1 - c1);
      const l1 = ((b1 - c1) * (X - c0) + (c0 - b0) * (Y - c1)) / det, l2 = ((c1 - a1) * (X - c0) + (a0 - c0) * (Y - c1)) / det, l3 = 1 - l1 - l2;
      if (l1 >= -1e-9 && l2 >= -1e-9 && l3 >= -1e-9) return l1 * at2(a0, a1) + l2 * at2(b0, b1) + l3 * at2(c0, c1);
    }
    return coarse(i, j, u, v);
  };
  const mesh = (x0: number, y0: number, x1: number, y1: number, keep: (x: number, y: number) => boolean = () => true): MeshArrays => {
    const m = emptyMesh();
    const nx = Math.ceil((x1 - x0) / step), ny = Math.ceil((y1 - y0) / step), i0 = Math.round(x0 / step), j0 = Math.round(y0 / step);
    const index = new Map<number, number>();
    const vid = (I: number, J: number) => { const k = I * 2_097_152 + J; let r = index.get(k); if (r === undefined) { r = vertex(m, I * h2, J * h2, at2(I, J)); index.set(k, r); } return r; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (!keep(x0 + (i + 0.5) * step, y0 + (j + 0.5) * step)) continue;
      const gi = i0 + i, gj = j0 + j, t = tris(gi, gj);
      if (!t) { const a = vid(2 * gi, 2 * gj), b = vid(2 * gi + 2, 2 * gj), c = vid(2 * gi + 2, 2 * gj + 2), d = vid(2 * gi, 2 * gj + 2); m.indices.push(a, b, c, a, c, d); continue; }
      for (let q = 0; q < t.length; q += 2) m.indices.push(vid(t[q], t[q + 1]));
    }
    return m;
  };
  return { height: h, mesh, splits: () => nSplit };
}

/** The triangles of `m` in a box that `touches` cut to pieces of at most 0.9 m and laid on `height`, the others as they are. */
export function refineMesh(m: MeshArrays, touches: (x0: number, y0: number, x1: number, y1: number) => boolean, height: HeightFn): MeshArrays {
  const p = m.positions, indices: number[] = [], out: MeshArrays = { positions: [...p], uvs: [...m.uvs], indices };
  for (let t = 0; t < m.indices.length; t += 3) {
    const [a, b, c] = [m.indices[t] * 3, m.indices[t + 1] * 3, m.indices[t + 2] * 3];
    const ax = p[a], ay = p[a + 1], bx = p[b], by = p[b + 1], cx = p[c], cy = p[c + 1];
    if (!touches(Math.min(ax, bx, cx), Math.min(ay, by, cy), Math.max(ax, bx, cx), Math.max(ay, by, cy))) { indices.push(m.indices[t], m.indices[t + 1], m.indices[t + 2]); continue; }
    const n = 2 ** Math.ceil(Math.log2(Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - bx, cy - by), Math.hypot(ax - cx, ay - cy)) / 0.9)), ids: number[][] = [];
    for (let i = 0; i <= n; i++) { ids.push([]); for (let j = 0; j <= n - i; j++) { const x = ax + ((bx - ax) * i + (cx - ax) * j) / n, y = ay + ((by - ay) * i + (cy - ay) * j) / n; ids[i].push(vertex(out, x, y, height(x, y))); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { indices.push(ids[i][j], ids[i + 1][j], ids[i][j + 1]); if (j < n - i - 1) indices.push(ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]); }
  }
  return out;
}
