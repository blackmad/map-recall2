/** Triangles, planes and overlaps: what the face resolver (faceResolver.ts) and the sheet spreader (sheetSpread.ts) share. */

export type V3 = [number, number, number];

export interface ResolverMaterial {name: string; /** Glass, frame, door: wins a tie. */ opening?: boolean; /** Blend or cut-out alpha: what is behind it shows. */ seeThrough?: boolean}

export interface ResolverSoup {
  /** xyz per vertex, metres. */
  positions: ArrayLike<number>;
  indices: ArrayLike<number>;
  triMaterial: ArrayLike<number>;
  materials: ResolverMaterial[];
  /** Triangles with different numbers are never re-triangulated together (one per primitive). Default: the material. */
  triGroup?: ArrayLike<number>;
}

export interface ResolverOptions {
  /** Same-facing faces closer than this (m) are resolved. */
  gap: number;
  /** A tilted pair that comes closer than `gap` somewhere is cut as far as the two lie within this distance (m). */
  tilt: number;
  /** Offsets up to this (m) count as one plane (file rounding), so the order comes from the material and size instead. */
  tie: number;
  /** How far (m) the cut face still runs under the one that stays. */
  lip: number;
  /** Neighbouring triangles whose corners stay within this (m) of one plane are cut and re-triangulated as one face. */
  flat: number;
  /** Also cut a material overlapping itself (it cannot flicker, but the audit counts it inside a mixed patch). */
  same: boolean;
  /** Close the slot at every cut edge, also where the face in front runs on past it: more triangles, for models where a slanting look gets in. */
  seal: boolean;
  /** Two faces are parallel when their normals agree within this many degrees. */
  angle: number;
}

export const RESOLVER_DEFAULTS: ResolverOptions = {gap: 0.03, tilt: 0.045, tie: 0.002, lip: 0.004, flat: 0.0005, same: false, seal: false, angle: 2.5};

export interface Tri {i: number; m: number; p: V3[]; n: V3; d: number; area: number; min: V3; max: V3; patch: number}

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const ringArea = (r: number[][]): number => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };

/** What two convex polygons share (Sutherland-Hodgman), 2D; empty under 1e-5 m2. */
export function convexOverlap(a: number[][], b: number[][]): number[][] {
  const orient = (p: number[][]) => (ringArea(p) < 0 ? [...p].reverse() : p);
  let out = orient(a); const clip = orient(b);
  for (let i = 0; i < clip.length && out.length; i++) {
    const p = clip[i], q = clip[(i + 1) % clip.length], side = (v: number[]) => (q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0]);
    const next: number[][] = [];
    for (let k = 0; k < out.length; k++) {
      const c = out[k], d = out[(k + 1) % out.length], sc = side(c), sd = side(d);
      if (sc >= 0) next.push(c);
      if ((sc >= 0) !== (sd >= 0)) { const t = sc / (sc - sd); next.push([c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]); }
    }
    out = next;
  }
  return out.length < 3 || Math.abs(ringArea(out)) < 1e-5 ? [] : out;
}

export function frame(n: V3): [V3, V3] {
  const a: V3 = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], c = cross(a, n), l = Math.hypot(...c), u: V3 = [c[0] / l, c[1] / l, c[2] / l];
  return [u, cross(n, u)];
}

export function pickOnTie(a: Tri, b: Tri, materials: ResolverMaterial[], patchArea: number[], order: PatchOrder): Tri {
  const ahead = order.mean(a, b);
  if (Math.abs(ahead) > order.clear) return ahead > 0 ? a : b;
  const A = materials[a.m], B = materials[b.m];
  if (!!A.seeThrough !== !!B.seeThrough) return A.seeThrough ? b : a;
  if (!!A.opening !== !!B.opening) return A.opening ? a : b;
  // The end of a roof slab in the plane of the wall below it: the wall runs on, whatever the size of the two.
  if (Math.abs(a.n[1]) < 0.3 && Math.abs(ahead) < order.clear / 3) { const p = order.upright(a.m), q = order.upright(b.m); if (p < 0.35 && q > 0.5) return b; if (q < 0.35 && p > 0.5) return a; }
  const x = patchArea[a.patch], y = patchArea[b.patch];
  if (Math.abs(x - y) > 0.02 * Math.max(x, y)) return x < y ? a : b;
  return (A.name !== B.name ? A.name < B.name : a.m !== b.m ? a.m < b.m : a.i < b.i) ? a : b;
}

/** Joins triangles of one material that share a corner and a plane; returns the area per patch. */
export function labelPatches(tris: Tri[], cosTol: number): number[] {
  const parent = tris.map((_, i) => i), find = (i: number): number => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const at = new Map<string, number[]>();
  tris.forEach((t, i) => {
    for (const q of t.p) {
      const key = `${t.m}|${Math.round(q[0] * 200)},${Math.round(q[1] * 200)},${Math.round(q[2] * 200)}`, l = at.get(key);
      if (!l) { at.set(key, [i]); continue; }
      for (const j of l) if (dot(tris[j].n, t.n) > cosTol) { parent[find(i)] = find(j); }
      if (!l.some(j => dot(tris[j].n, t.n) > cosTol)) l.push(i);
    }
  });
  const area: number[] = new Array(tris.length).fill(0);
  tris.forEach((t, i) => { t.patch = find(i); area[t.patch] += t.area; });
  return area;
}


export function readTriangles(s: ResolverSoup): Tri[] {
  const tris: Tri[] = [], P = s.positions;
  for (let i = 0; i < s.indices.length / 3; i++) {
    const p = [0, 1, 2].map(k => { const v = s.indices[i * 3 + k] * 3; return [P[v], P[v + 1], P[v + 2]] as V3; });
    const c = cross(sub(p[1], p[0]), sub(p[2], p[0])), l = Math.hypot(...c);
    if (!(l > 2e-6)) continue;
    const n: V3 = [c[0] / l, c[1] / l, c[2] / l];
    tris.push({i, m: s.triMaterial[i], p, n, d: dot(n, p[0]), area: l / 2, patch: -1,
      min: [0, 1, 2].map(k => Math.min(p[0][k], p[1][k], p[2][k])) as V3, max: [0, 1, 2].map(k => Math.max(p[0][k], p[1][k], p[2][k])) as V3});
  }
  return tris;
}

export const CELL_M = 2;

/** Triangles by the 2 m cells their plane passes through (with `reach` metres to spare). */
export class PlaneCells {
  private cells = new Map<number, number[]>();
  private own: number[][];
  constructor(private tris: Tri[], reach: number) {
    const C = CELL_M, half = (C * Math.sqrt(3)) / 2 + reach;
    this.own = tris.map((t, idx) => {
      const list: number[] = [], lo = t.min.map(v => Math.floor((v - reach) / C)), hi = t.max.map(v => Math.floor((v + reach) / C));
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
        if (Math.abs(t.n[0] * (x + 0.5) * C + t.n[1] * (y + 0.5) * C + t.n[2] * (z + 0.5) * C - t.d) > half) continue;
        const key = this.key(x, y, z), l = this.cells.get(key);
        list.push(key);
        if (l) l.push(idx); else this.cells.set(key, [idx]);
      }
      return list;
    });
  }
  private key(x: number, y: number, z: number): number { return ((x + 4096) * 8192 + (y + 4096)) * 8192 + (z + 4096); }
  at(x: number, y: number, z: number): readonly number[] { return this.cells.get(this.key(x, y, z)) ?? []; }

  /** Every pair of same-facing triangles that overlap within `reach`: `found(q, r, lo, hi)` with the height of q over r's plane across the part they share. */
  overlaps(reach: number, cosTol: number, skip: (a: number, b: number) => boolean, found: (q: number, r: number, lo: number, hi: number) => void): void {
    const tris = this.tris, stamp = new Int32Array(tris.length).fill(-1);
    for (let a = 0; a < tris.length; a++) for (const key of this.own[a]) for (const b of this.cells.get(key)!) {
      if (b <= a || stamp[b] === a) continue;
      stamp[b] = a;
      const A = tris[a], B = tris[b];
      if (dot(A.n, B.n) < cosTol || skip(a, b)) continue;
      if ([0, 1, 2].some(k => A.min[k] > B.max[k] + reach || B.min[k] > A.max[k] + reach)) continue;
      // The larger triangle carries the plane: a thin strip's own normal is noisy in a rounded file.
      const R = A.area >= B.area ? A : B, Q = R === A ? B : A, [u, v] = frame(R.n), flat = (t: Tri) => t.p.map(q => [dot(u, q), dot(v, q)]), shared = convexOverlap(flat(R), flat(Q));
      if (!shared.length) continue;
      let lo = Infinity, hi = -Infinity;
      const qn = dot(Q.n, R.n);
      for (const [x, y] of shared) { const h = (Q.d - dot(Q.n, u) * x - dot(Q.n, v) * y) / qn - R.d; lo = Math.min(lo, h); hi = Math.max(hi, h); }
      if (lo <= reach && hi >= -reach) found(Q === A ? a : b, Q === A ? b : a, lo, hi);
    }
  }
}

/** One step (m) of the grid a stored file rounds its corners to: 14 bits over the model's longest side. */
export function roundingStep(positions: ArrayLike<number>): number {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) { lo[i % 3] = Math.min(lo[i % 3], positions[i]); hi[i % 3] = Math.max(hi[i % 3], positions[i]); }
  return Math.max(...lo.map((v, k) => hi[k] - v)) / 16384;
}

/**
 * How far one surface stands in front of another on average. Rounding moves single corners by millimetres, more than a letter painted 3 mm in front
 * of its board stands clear; over the whole letter it evens out. Two whole planes can still be one
 * rounding step off, so only a mean of more than `clear` gives an order.
 */
export class PatchOrder {
  private sums = new Map<string, {area: number; height: number}>();
  readonly clear: number;
  private stands = new Map<number, {all: number; upright: number}>();
  constructor(tris: Tri[], cells: PlaneCells, positions: ArrayLike<number>, reach: number, cosTol: number, skip: (a: number, b: number) => boolean) {
    this.clear = Math.max(0.0008, roundingStep(positions));
    for (const t of tris) {
      const x = this.stands.get(t.m) ?? {all: 0, upright: 0};
      x.all += t.area; if (Math.abs(t.n[1]) < 0.3) x.upright += t.area;
      this.stands.set(t.m, x);
    }
    cells.overlaps(reach, cosTol, skip, (q, r, lo, hi) => {
      const Q = tris[q], R = tris[r], flip = Q.patch > R.patch, key = flip ? `${R.patch}|${Q.patch}` : `${Q.patch}|${R.patch}`, area = Math.min(Q.area, R.area), height = ((lo + hi) / 2) * (flip ? -1 : 1);
      const sum = this.sums.get(key);
      if (sum) { sum.area += area; sum.height += area * height; } else this.sums.set(key, {area, height: area * height});
    });
  }
  /** The share of a material's surface that stands upright: near 1 for a wall, low for a roof covering. */
  upright(m: number): number { const x = this.stands.get(m); return x && x.all ? x.upright / x.all : 1; }
  mean(a: Tri, b: Tri): number {
    const sum = this.sums.get(a.patch > b.patch ? `${b.patch}|${a.patch}` : `${a.patch}|${b.patch}`);
    return sum ? (sum.height / sum.area) * (a.patch > b.patch ? -1 : 1) : 0;
  }
}
