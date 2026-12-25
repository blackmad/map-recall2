// Finds shop awnings in a finished model's triangles, whichever builder drew them, and measures what a passer-by would
// notice: how high the cloth's lower edge hangs over the pavement, whether a wall stands behind it, and whether its ends
// stick out past that wall. Pure: scripts/awnings/census.ts runs it over every hand-made model.

/** Metres, y up; `t` is nine numbers a triangle. */
export interface AwningTris { material: string; t: ArrayLike<number> }
export interface FoundAwning {
  material: string;
  /** Middle of the cloth on the ground plane (x, z) and the way it faces. */
  at: [number, number]; out: [number, number];
  widthM: number; depthM: number; topM: number;
  /** The lowest edge, the hanging drop included, and the cloth's own front edge over it. */
  footM: number; edgeM: number;
  /** How far the cloth's back edge stands off the wall behind its middle; null: no wall there. */
  gapM: number | null;
  /** How far the cloth runs on past the last wall behind it, the longer end. */
  pastM: number;
}

const KEEP = { low: 1, high: 5.2, minWidth: 1.2, minDepth: 0.4, maxDepth: 3, minDrop: 0.1, minArea: 0.6 } as const;

/** Every awning-like sheet: sloped, joined up, 0.4 to 3 m deep, between 1 and 5.2 m over `floorM`. */
export function findAwnings(parts: readonly AwningTris[], floorM = 0): FoundAwning[] {
  type Tri = { p: number[]; n: [number, number, number]; area: number };
  const found: FoundAwning[] = [], walls: Tri[] = [], cloth: { material: string; tris: Tri[] }[] = [];
  for (const part of parts) {
    const mine: Tri[] = [];
    for (let i = 0; i + 8 < part.t.length; i += 9) {
      const p = Array.from({ length: 9 }, (_, k) => part.t[i + k]), y0 = Math.min(p[1], p[4], p[7]) - floorM;
      if (y0 > KEEP.high + 1) continue;
      const a = [p[3] - p[0], p[4] - p[1], p[5] - p[2]], b = [p[6] - p[0], p[7] - p[1], p[8] - p[2]];
      const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(c[0], c[1], c[2]);
      if (l < 1e-5) continue;
      const tri: Tri = { p, n: [c[0] / l, c[1] / l, c[2] / l], area: l / 2 };
      if (Math.abs(tri.n[1]) < 0.05) walls.push(tri);
      else if (tri.n[1] > 0.1 && tri.n[1] < 0.985 && y0 > KEEP.low && Math.max(p[1], p[4], p[7]) - floorM < KEEP.high) mine.push(tri);
    }
    if (mine.length) cloth.push({ material: part.material, tris: mine });
  }
  for (const { material, tris } of cloth) for (const group of joined(tris.map(t => t.p), tris.map(t => { const l = Math.hypot(t.n[0], t.n[2]) || 1; return [t.n[0] / l, t.n[2] / l] as const; })).map(ix => ix.map(i => tris[i]))) {
    const area = group.reduce((s, t) => s + t.area, 0); if (area < KEEP.minArea) continue;
    const ox = group.reduce((s, t) => s + t.n[0] * t.area, 0), oz = group.reduce((s, t) => s + t.n[2] * t.area, 0), l = Math.hypot(ox, oz);
    // A hipped or round roof faces every way at once; an awning faces one.
    if (l < area * 0.15) continue;
    const out: [number, number] = [ox / l, oz / l], off = (p: ArrayLike<number>, k: number) => p[k] * out[0] + p[k + 2] * out[1], along = (p: ArrayLike<number>, k: number) => p[k + 2] * out[0] - p[k] * out[1];
    let o0 = Infinity, o1 = -Infinity, s0 = Infinity, s1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const t of group) for (let k = 0; k < 9; k += 3) { const o = off(t.p, k), s = along(t.p, k), y = t.p[k + 1] - floorM; o0 = Math.min(o0, o); o1 = Math.max(o1, o); s0 = Math.min(s0, s); s1 = Math.max(s1, s); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (s1 - s0 < KEEP.minWidth || o1 - o0 < KEEP.minDepth || o1 - o0 > KEEP.maxDepth || y1 - y0 < KEEP.minDrop) continue;
    // The drop hanging from the front edge, and the walls behind the cloth that face the same way.
    let foot = y0; const mid = (s0 + s1) / 2, back: { s: [number, number]; o: number }[] = [];
    for (const w of walls) {
      const face = w.n[0] * out[0] + w.n[2] * out[1]; if (face < 0.9) continue;
      const S = [0, 3, 6].map(k => along(w.p, k)), O = [0, 3, 6].map(k => off(w.p, k)), Y = [1, 4, 7].map(k => w.p[k] - floorM), a = Math.min(...S), b = Math.max(...S), lo = Math.min(...Y), hi = Math.max(...Y);
      if (Math.min(b, s1) - Math.max(a, s0) < 0.02) continue;
      if (Math.max(...O) > o1 - 0.2 && Math.min(...O) < o1 + 0.2 && Math.min(...O) > o1 - 0.35 && hi > y0 - 0.12 && hi < y0 + 0.45 && lo > y0 - 0.9 && b - a > 0.3 * Math.min(1, s1 - s0)) foot = Math.min(foot, lo);
      if (Math.min(...O) < o0 + 0.3 && Math.max(...O) > o0 - 1.5 && hi > y0) back.push({ s: [a, b], o: Math.max(...O) });
    }
    const near = back.filter(w => w.s[0] < mid + 0.6 && w.s[1] > mid - 0.6), gap = near.length ? Math.max(0, o0 - Math.max(...near.map(w => w.o))) : null;
    const w0 = Math.min(...back.map(w => w.s[0])), w1 = Math.max(...back.map(w => w.s[1])), c = (o0 + o1) / 2, r = (v: number) => +v.toFixed(2);
    found.push({ material, at: [r(c * out[0] - mid * out[1]), r(c * out[1] + mid * out[0])], out: [r(out[0]), r(out[1])], widthM: r(s1 - s0), depthM: r(o1 - o0), topM: r(y1), footM: r(foot), edgeM: r(y0), gapM: gap === null ? null : r(gap), pastM: back.length ? r(Math.max(0, w0 - s0, s1 - w1)) : 0 });
  }
  return found;
}

/** Triangles joined at a corner (to the centimetre), as lists of indices. With `facing`, only those that look the same way:
 *  an awning round a corner house is one cloth a street. */
function joined(tris: readonly number[][], facing?: readonly (readonly [number, number])[]): number[][] {
  const up = tris.map((_, i) => i), root = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map<string, number[]>();
  tris.forEach((p, i) => { for (let k = 0; k < 9; k += 3) {
    const key = `${Math.round(p[k] * 100)},${Math.round(p[k + 1] * 100)},${Math.round(p[k + 2] * 100)}`, at = seen.get(key) ?? seen.set(key, []).get(key)!;
    const j = at.find(q => !facing || facing[q][0] * facing[i][0] + facing[q][1] * facing[i][1] > 0.9);
    if (j === undefined) at.push(i); else up[root(i)] = root(j);
  } });
  const groups = new Map<number, number[]>(); tris.forEach((_, i) => { const r = root(i); (groups.get(r) ?? groups.set(r, []).get(r)!).push(i); });
  return [...groups.values()];
}

/** Canopies drawn as one closed box on the front (a flat awning, a luifel): 0.12 to 0.7 m high, 0.4 to 2.8 m deep, under 5.2 m. */
export function findCanopies(parts: readonly AwningTris[], floorM = 0): FoundAwning[] {
  const found: FoundAwning[] = [], r = (v: number) => +v.toFixed(2);
  for (const part of parts) {
    const tris: number[][] = [];
    for (let i = 0; i + 8 < part.t.length; i += 9) {
      const p = Array.from({ length: 9 }, (_, k) => part.t[i + k]), lo = Math.min(p[1], p[4], p[7]) - floorM, hi = Math.max(p[1], p[4], p[7]) - floorM;
      if (lo > 1.9 && hi < KEEP.high && hi - lo < 0.7) tris.push(p);
    }
    for (const group of joined(tris)) {
      // The largest upright face looks out.
      let best = 0, out: [number, number] = [0, 0], y0 = Infinity, y1 = -Infinity;
      for (const i of group) {
        const p = tris[i], a = [p[3] - p[0], p[4] - p[1], p[5] - p[2]], b = [p[6] - p[0], p[7] - p[1], p[8] - p[2]], c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(c[0], c[1], c[2]);
        if (l > best && Math.abs(c[1]) < 0.05 * l) { best = l; const h = Math.hypot(c[0], c[2]); out = [c[0] / h, c[2] / h]; }
        for (const k of [1, 4, 7]) { y0 = Math.min(y0, p[k] - floorM); y1 = Math.max(y1, p[k] - floorM); }
      }
      if (!best || y1 - y0 < 0.12 || y1 - y0 > 0.7) continue;
      let o0 = Infinity, o1 = -Infinity, s0 = Infinity, s1 = -Infinity;
      for (const i of group) for (let k = 0; k < 9; k += 3) { const p = tris[i], o = p[k] * out[0] + p[k + 2] * out[1], s = p[k + 2] * out[0] - p[k] * out[1]; o0 = Math.min(o0, o); o1 = Math.max(o1, o); s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
      if (s1 - s0 < KEEP.minWidth || o1 - o0 < KEEP.minDepth || o1 - o0 > KEEP.maxDepth - 0.2) continue;
      const c = (o0 + o1) / 2, mid = (s0 + s1) / 2;
      found.push({ material: part.material, at: [r(c * out[0] - mid * out[1]), r(c * out[1] + mid * out[0])], out: [r(out[0]), r(out[1])], widthM: r(s1 - s0), depthM: r(o1 - o0), topM: r(y1), footM: r(y0), edgeM: r(y1), gapM: null, pastM: 0 });
    }
  }
  return found;
}
