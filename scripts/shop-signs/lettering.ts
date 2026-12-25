/**
 * Lettering on hand-made buildings, measured on the model itself (David 2026-12-25: "bad sign", "signs look a little off").
 * A sign is a cluster of lettering triangles (materials `decal-*` and `sign-label-*`). Pure geometry, no files.
 */
export type V3 = [number, number, number];
export type Tri = [V3, V3, V3];
/** A shop bay in the model's frame: plan ends (x, z), viewer's left to right, and its heights. */
export type BayRect = {a: [number, number]; b: [number, number]; y0: number; y1: number; lettersItself: boolean; glass?: {paneM?: number; headM?: number}};
export type Sign = {tris: Tri[]; n: V3; min: V3; max: V3; wide: number; high: number; centre: V3};
export type SignFault = 'hidden' | 'bars' | 'tiny' | 'double' | 'canopy';

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normal = (t: Tri): V3 => cross(sub(t[1], t[0]), sub(t[2], t[0]));

/** A name: letters within this distance of each other, along the wall or up it (m), facing the same way. */
const LETTER_GAP_M = 0.7, LINE_GAP_M = 0.08;
/** The front faces of the lettering (upright, outward), grouped into names. */
export function signsOf(tris: readonly Tri[]): Sign[] {
  const items = tris.flatMap(t => {
    const m = normal(t), l = Math.hypot(...m); if (l < 2e-4) return [];
    const n: V3 = [m[0] / l, m[1] / l, m[2] / l]; if (Math.abs(n[1]) > 0.3) return [];
    const c: V3 = [0, 1, 2].map(k => (t[0][k] + t[1][k] + t[2][k]) / 3) as V3;
    return [{t, n, c, lo: [0, 1, 2].map(k => Math.min(t[0][k], t[1][k], t[2][k])) as V3, hi: [0, 1, 2].map(k => Math.max(t[0][k], t[1][k], t[2][k])) as V3}];
  });
  const seen = new Uint8Array(items.length), signs: Sign[] = [];
  for (let i = 0; i < items.length; i++) {
    if (seen[i]) continue; seen[i] = 1; const g = [items[i]];
    for (let q = 0; q < g.length; q++) for (let j = 0; j < items.length; j++) {
      if (seen[j] || dot(items[j].n, g[q].n) < 0.95 || Math.abs(dot(sub(items[j].c, g[q].c), g[q].n)) > 0.15) continue;
      const p = g[q], r = items[j], gx = Math.max(p.lo[0] - r.hi[0], r.lo[0] - p.hi[0], 0), gz = Math.max(p.lo[2] - r.hi[2], r.lo[2] - p.hi[2], 0), gy = Math.max(p.lo[1] - r.hi[1], r.lo[1] - p.hi[1]);
      const tall = Math.max(p.hi[1] - p.lo[1], r.hi[1] - r.lo[1]);
      if (Math.hypot(gx, gz) > Math.min(LETTER_GAP_M, Math.max(0.12, tall * 1.2)) || gy > LINE_GAP_M) continue;
      seen[j] = 1; g.push(r);
    }
    const min = [0, 1, 2].map(k => Math.min(...g.map(e => e.lo[k]))) as V3, max = [0, 1, 2].map(k => Math.max(...g.map(e => e.hi[k]))) as V3, sum = g.reduce((q, e) => { const m = normal(e.t), k = Math.sign(dot(m, e.n)); return [q[0] + m[0] * k, q[1] + m[1] * k, q[2] + m[2] * k] as V3; }, [0, 0, 0] as V3), size = Math.hypot(...sum), n: V3 = [sum[0] / size, sum[1] / size, sum[2] / size];
    // the edges of raised letters are not a face to read: they are bent or cover next to nothing
    const along = g.flatMap(e => e.t.map(v => dot(v, n))), wide = Math.hypot(max[0] - min[0], max[2] - min[2]), high = max[1] - min[1], ink = g.reduce((q, e) => q + Math.hypot(...normal(e.t)) / 2, 0);
    if (Math.max(...along) - Math.min(...along) > 0.06 || ink < 0.08 * wide * high) continue;
    signs.push({tris: g.map(e => e.t), n, min, max, wide, high, centre: [0, 1, 2].map(k => (min[k] + max[k]) / 2) as V3});
  }
  return signs;
}

function hit(o: V3, d: V3, t: Tri, reach: number): boolean {
  const e1 = sub(t[1], t[0]), e2 = sub(t[2], t[0]), p = cross(d, e2), det = dot(e1, p); if (Math.abs(det) < 1e-9) return false;
  const s = sub(o, t[0]), u = dot(s, p) / det; if (u < 0 || u > 1) return false;
  const q = cross(s, e1), v = dot(d, q) / det; if (v < 0 || u + v > 1) return false;
  const k = dot(e2, q) / det; return k > 0.004 && k < reach;
}
/** Share of the lettering a rider cannot see from any distance down the street: the best of near, over the road and far. */
export const hiddenAnywhere = (s: Sign, solid: readonly Tri[]) => Math.min(...[12, 25, 50, ...(s.centre[1] > 18 ? [130] : [])].map(m => hiddenShare(s, solid, m)));
/** Share of the lettering a rider `away` metres before it cannot see, eye 1.7 m over the ground: another part of the building stands in front. */
export function hiddenShare(s: Sign, solid: readonly Tri[], away = 12, eye = 1.7): number {
  const reach = 4, near = solid.filter(t => { for (const k of [0, 1, 2]) if (Math.max(t[0][k], t[1][k], t[2][k]) < s.min[k] - reach || Math.min(t[0][k], t[1][k], t[2][k]) > s.max[k] + reach) return false; return t.some(p => dot(sub(p, s.centre), s.n) > -0.1); });
  const from: V3 = [s.centre[0] + s.n[0] * away, eye, s.centre[2] + s.n[2] * away]; let all = 0, lost = 0;
  const step = Math.max(1, Math.floor(s.tris.length / 160));
  for (let i = 0; i < s.tris.length; i += step) {
    const t = s.tris[i], c: V3 = [0, 1, 2].map(k => (t[0][k] + t[1][k] + t[2][k]) / 3) as V3, area = Math.hypot(...normal(t)), d = sub(from, c), l = Math.hypot(...d), u: V3 = [d[0] / l, d[1] / l, d[2] / l];
    all += area; if (near.some(q => hit(c, u, q, reach))) lost += area;
  }
  return all ? lost / all : 0;
}
/** The live front's window bars stand this far out of the wall (retailFront FRONT.frameOutM less its lip): letters further out hang before them. */
export const BARS_OUT_M = 0.07;
const POST_M = 0.22, PANE_M = 1.9, HEAD_M = 2.4, BAR_M = 0.08;
/** The live front's bars that cut through this sign: uprights between the panes and the bar under the top lights. */
export function barsThrough(s: Sign, bays: readonly BayRect[]): number {
  let cuts = 0;
  for (const {a, b, y0, y1, glass} of bays) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], off = (q: V3) => (q[0] - a[0]) * -d[1] + (q[2] - a[1]) * d[0];
    if (Math.abs(s.n[0] * d[0] + s.n[2] * d[1]) > 0.3 || Math.abs(off(s.centre)) > BARS_OUT_M || s.min[1] > y1 - 0.02 || s.max[1] < y0 + 0.02) continue;
    const along = s.tris.flatMap(t => t.map(p => (p[0] - a[0]) * d[0] + (p[2] - a[1]) * d[1])), t0 = Math.min(...along), t1 = Math.max(...along); if (t1 < 0 || t0 > l) continue;
    const w = l - 2 * POST_M, panes = Math.max(1, Math.ceil(w / (glass?.paneM ?? PANE_M) - 1e-6)), head = glass?.headM ?? Math.min(y0 + HEAD_M, y1);
    for (let k = 1; k < panes; k++) { const x = POST_M + w * k / panes; if (x > t0 + 0.02 && x < t1 - 0.02) cuts++; }
    if (y1 - head > 0.25 && s.min[1] < head + BAR_M - 0.01 && s.max[1] > head + 0.01) cuts++;
  }
  return cuts;
}
/** Share of a live shop's own name board (the top of its bay, just before the wall) that a canopy or balcony of the building hides from a rider. */
export function boardHidden({a, b, y1}: BayRect, solid: readonly Tri[]): number {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: V3 = [-d[1], 0, d[0]], tris: Tri[] = [];
  for (let k = 0; k < 8; k++) for (const y of [y1 - 0.38, y1 - 0.12]) { const t = l * (k + 0.5) / 8, p = (e: number, h: number): V3 => [a[0] + d[0] * (t + e) + n[0] * 0.16, y + h, a[1] + d[1] * (t + e) + n[2] * 0.16]; tris.push([p(-0.1, -0.05), p(0.1, -0.05), p(0, 0.05)]); }
  const mid: V3 = [(a[0] + b[0]) / 2 + n[0] * 0.16, y1 - 0.25, (a[1] + b[1]) / 2 + n[2] * 0.16], e = l / 2;
  return hiddenAnywhere({tris, n, centre: mid, min: [mid[0] - e, y1 - 0.45, mid[2] - e], max: [mid[0] + e, y1, mid[2] + e], wide: l, high: 0.4}, solid);
}
/** The model letters a shop that the live front letters too: a sign over a bay that keeps its own board. */
export const twiceNamed = (s: Sign, bays: readonly BayRect[]) => bays.some(({a, b, y1, lettersItself}) => {
  if (!lettersItself || s.min[1] < 1.5 || s.min[1] > y1 + 1.2) return false;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = [s.centre[0] - a[0], s.centre[2] - a[1]], t = p[0] * d[0] + p[1] * d[1], o = Math.abs(p[0] * d[1] - p[1] * d[0]);
  return o < 0.6 && t > 0 && t < l;
});
