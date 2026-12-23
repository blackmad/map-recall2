/**
 * W. Noorlander's 1915 housing on the Bellamystraat (Kinkerbuurt; 13 BAG panden, gemeentelijk monument 224012): the Van Effenstraat corner, the
 * Bellamystraat row and the Tweede Kostverlorenkade leg.
 *
 * One rhythm all round: flush brick bays under steep gables, each over a pair of sash windows, and between them bays set back a little under a
 * white boxed eaves with dormers above. The bays between hold single windows, or the stairs: small lights over rows of glazed tiles, with
 * the green front doors below. Outline and heights: BAG and 3DBAG LoD2.2 (street eaves 13.1 m, flat top 15.45 m, court eaves 12.2 m).
 * Positions read off rectified Gemeente Amsterdam panoramas (CC BY 4.0), metres from the left end of each front:
 * b_20241211_0838_Track41_Sphere_00338 and recording_2025-07-31_10-03-10_01296 (Bellamystraat west), Sphere_00346 and _01287 (east),
 * _01312 and _01316 (kade), Sphere_00357 and _00354 (Van Effenstraat). The court side is not visible from any street: a plain window rhythm.
 *
 * Native metres from the anchor, x east, z south.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, type Hole, type P2} from './masonry-front-kit';

export const EAVE = 13.1, TOP = 15.45, SLOPE = 2.6;
const COURT = 12.2, COURT_SLOPE = 3.3, RECESS = 0.14;
/** Sill and head per storey, pavement to third floor. */
export const ROWS: P2[] = [[0.8, 2.75], [3.8, 5.8], [6.8, 8.85], [9.85, 11.9]];

/** One street front. `gables`: apex positions; `flush`: spans that stay in the front plane although they carry no gable; `rise`: eaves this much
 * higher (a front without gables); `over`: how far the eaves run past each end (0.55). */
export interface Row {
  a: P2; e: P2; gables: number[]; flush: P2[]; big: number[]; small: number[]; pairs: number[]; doors: number[]; dormers: number[]; hoists: number[]; pipes: number[]; rise?: number; over?: P2;
}
export const HALF = 1.92;

const A: P2 = [46.97, -19.83], B: P2 = [38.9, -40.51], C: P2 = [7.17, -26.41], C2: P2 = [8.21, -24.14], D: P2 = [-28.34, -7.96], E: P2 = [-41.52, 16.41];
const ROWS_OF: Row[] = [
  {a: A, e: B, gables: [12.5], flush: [[2.3, 8.6], [14.4, 22.2]], big: [3.4, 5.15, 7.5, 11.65, 13.35, 15.45, 17.25, 20.15], small: [1.2, 9.65], pairs: [1.2, 9.65, 15.45], doors: [], dormers: [1.2, 7.5, 9.6, 17.0], hoists: [5.15], pipes: [8.6, 18.8]},
  {a: B, e: C, gables: [11.05, 16.9, 24.4, 31.25], flush: [[0, 9.1]], big: [3.0, 6.05, 8.2, 10.15, 11.95, 16.0, 17.8, 23.55, 25.3, 27.85, 30.35, 32.15], small: [14.0, 19.9, 21.65, 33.95], pairs: [14.0, 19.95], doors: [21.75, 27.15, 28.5, 33.95],
    dormers: [14.0, 19.9, 21.6, 27.85], hoists: [6.05], pipes: [9.05, 14.9, 22.35, 26.45]},
  {a: C2, e: D, gables: [3.9, 10.6, 17.4, 24.15, 32.3], flush: [[34.4, 40]], big: [2.95, 4.8, 7.4, 9.75, 11.5, 16.5, 18.3, 20.75, 23.25, 25.1, 31.35, 33.1, 35.9, 37.65], small: [1.0, 13.4, 14.7, 27.0, 28.75], pairs: [28.2], doors: [1.0, 6.7, 7.95, 13.35, 14.6],
    dormers: [1.1, 7.4, 13.4, 14.8, 20.75, 27.0, 28.7], hoists: [36.4], pipes: [1.75, 5.95, 15.35, 19.5, 30.2, 34.45]},
  {a: D, e: E, gables: [11.35, 15.2, 23.1], flush: [[0, 3.4], [5.7, 7.7], [18.9, 21.1]], big: [1.95, 6.6, 10.6, 12.35, 14.35, 16.05, 19.95, 22.3, 24.0], small: [4.6, 8.75, 17.9, 26.1], pairs: [8.75, 17.9, 26.1], doors: [4.6], dormers: [4.6, 6.6, 8.6, 17.9, 20.0, 26.2], hoists: [], pipes: [9.6, 13.35, 21.1, 25.1]},
];
/** Court side, from the kade end round to the Van Effenstraat end. */
const COURT_LINE: P2[] = [[-33.6, 20.22], [-23.12, 0.82], [-21.76, -1.68], [-13.43, -5.37], [-12.84, -4.05], [12.2, -15.13], [10.98, -17.88], [23.62, -23.5], [23.93, -22.81], [29.05, -25.08], [28.35, -26.65], [33.86, -29.1], [38.72, -16.62]];

const cross = (p: P2, u: P2, q: P2, v: P2): P2 => { const d = u[0] * v[1] - u[1] * v[0], s = ((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]) / d; return [p[0] + u[0] * s, p[1] + u[1] * s]; };
/** A line moved `d` to its inner side (its right hand is outside), its ends kept on the end walls `first` and `last`. */
export function inset(line: P2[], d: number, first: P2, last: P2): P2[] {
  const seg = line.slice(1).map((q, i) => { const p = line[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]), u: P2 = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; return {p: [p[0] + u[1] * d, p[1] - u[0] * d] as P2, u}; });
  const dir = (p: P2, q: P2): P2 => [q[0] - p[0], q[1] - p[1]];
  return line.map((p, i) => i === 0 ? cross(seg[0].p, seg[0].u, p, dir(p, first)) : i === line.length - 1 ? cross(seg[i - 1].p, seg[i - 1].u, p, dir(p, last)) : cross(seg[i - 1].p, seg[i - 1].u, seg[i].p, seg[i].u));
}

/** A sash window: small panes over one sheet of glass, dark brick sill and a header course. */
export function sash(f: Front, h: Hole, o: number, plain = false) {
  const z = o - 0.2, l = h.t - h.w / 2, r = h.t + h.w / 2, big = h.y1 - h.y0 > 1.6, mid = big ? h.y0 + (h.y1 - h.y0) * 0.45 : h.y0;
  f.glaze(h, {frame: 'frame', depth: 0.2, lights: 1, transoms: big ? [mid] : [], bar: 0.09}, o);
  if (plain) return;
  for (const k of [1, 2]) f.patch(l + h.w * k / 3 - 0.02, l + h.w * k / 3 + 0.02, mid + 0.04, h.y1 - 0.08, z + 0.05, 'frame');
  f.patch(l + 0.08, r - 0.08, (mid + h.y1) / 2 - 0.02, (mid + h.y1) / 2 + 0.02, z + 0.05, 'frame');
  f.box(l - 0.08, r + 0.08, h.y0 - 0.12, h.y0, o, o + 0.08, 'greyBrick');
  f.box(l - 0.1, r + 0.1, h.y1, h.y1 + 0.2, o, o + 0.035, 'greyBrick');
}
/** Front doors under a barred top light, one or two in a cream frame. */
function entrance(f: Front, h: Hole, n: number, o: number) {
  const z = o - 0.24, l = h.t - h.w / 2, r = h.t + h.w / 2, post = n > 1 ? 0.22 : 0, w = (h.w - 0.2 - post) / n;
  const leaf = (i: number) => l + 0.1 + i * (w + post), top = Array.from({length: n}, (_, i) => rect(leaf(i), leaf(i) + w, 2.24, 2.72)), pane = Array.from({length: n}, (_, i) => rect(leaf(i) + w * 0.2, leaf(i) + w * 0.8, 1.45, 1.95));
  f.face(outline(h), [...top, ...pane], z, 'frame'); f.patch(l, r, 2.15, h.y1, z - 0.06, 'glass'); for (const p of pane) f.patch(p[0][0], p[1][0], 1.45, 1.95, z, 'glass'); f.box(l, r, 0, 0.12, z, o + 0.06, 'greyBrick');
  for (let i = 0; i < n; i++) {
    const a = leaf(i);
    f.slab(rect(a, a + w, 0.12, 2.12), z, z + 0.05, 'green', [pane[i]]);
    f.patch(a + w * 0.48, a + w * 0.52, 1.45, 1.95, z + 0.04, 'green'); f.box(a + w * 0.3, a + w * 0.7, 0.98, 1.05, z, z + 0.09, 'frame');
    f.box(a + 0.1, a + w - 0.1, 0.3, 0.8, z + 0.05, z + 0.09, 'green');
    for (let k = 1; k < 4; k++) f.patch(a + w * k / 4 - 0.018, a + w * k / 4 + 0.018, 2.24, 2.72, z, 'frame');
    f.patch(a, a + w, 2.46, 2.5, z, 'frame');
  }
  f.box(l - 0.1, r + 0.1, h.y1, h.y1 + 0.2, o, o + 0.035, 'greyBrick');
}
/** The street slope's height at depth `d` behind the front. */
export const slopeAt = (d: number) => EAVE + (TOP - EAVE) * d / SLOPE;

export function dormer(f: Front, t: number, w: number, hoist: boolean, rise = 0) {
  const d = 0.45, y0 = slopeAt(d) + rise - 0.08, y1 = 14.82 + rise, back = (y1 - rise - EAVE) * SLOPE / (TOP - EAVE), n = hoist ? 2 : 1;
  const lights: Hole[] = Array.from({length: n}, (_, i) => ({t: t + (i - (n - 1) / 2) * 0.62, w: hoist ? 0.52 : w - 0.4, y0: y0 + 0.22, y1: y1 - 0.12}));
  f.wall(rect(t - w / 2, t + w / 2, y0, y1), lights, 'stone', -d, 0.12);
  for (const h of lights) f.glaze(h, {frame: 'frame', depth: 0.12, lights: hoist ? 1 : 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.6], bar: 0.05}, -d);
  for (const s of [-1, 1]) { const x = t + s * w / 2, p: [number, number, number][] = [[x, y0, -d], [x, y1, -d], [x, y1, -back]]; f.tris(s > 0 ? [p[0], p[2], p[1]] : p, 'stone'); }
  f.box(t - w / 2 - 0.14, t + w / 2 + 0.14, y1, y1 + 0.13, -back - 0.3, -d + 0.16, 'stone');
  if (hoist) f.box(t - 0.06, t + 0.06, y1 - 0.02, y1 + 0.12, -d + 0.1, 1.35, 'pink');
}

export function streetFront(b: BuildingTools, r: Row) {
  const up0 = r.rise ?? 0, eave = EAVE + up0, over = r.over ?? [0.55, 0.55];
  const f = new Front(b, r.a, r.e), L = f.len, gab = r.gables.map(g => [Math.max(0, g - HALF), Math.min(L, g + HALF)] as P2);
  // neighbours closer than 0.4 m share their edge
  gab.forEach((g, i) => { if (i && g[0] - gab[i - 1][1] < 0.4) { const m = (g[0] + gab[i - 1][1]) / 2; g[0] = m; gab[i - 1][1] = m; } });
  const edges: P2[] = []; let at = 0; for (const [p, q] of gab) { if (p > at + 0.05) edges.push([at, p]); at = q; } if (at < L - 0.05) edges.push([at, L]);
  // openings
  const doors: {h: Hole; n: number}[] = [...r.pairs.map(t => ({n: 2, h: {t, w: 1.9, y0: 0, y1: 2.8}})), ...r.doors.map(t => ({n: 1, h: {t, w: 1.0, y0: 0, y1: 2.8}}))];
  const wins: Hole[] = r.big.flatMap(t => ROWS.map(([y0, y1]) => ({t, w: 1.14, y0, y1}))).filter(h => h.y0 > 1 || !doors.some(d => Math.abs(d.h.t - h.t) < (d.h.w + h.w) / 2 + 0.1));
  const lights: Hole[] = r.small.flatMap(t => ROWS.slice(1).map(([, y1]) => ({t, w: 0.98, y0: y1 - 1.05, y1})));
  const attic: Hole[] = r.gables.map(t => ({t, w: 1.05, y0: 12.95, y1: 14.35}));
  // bays between the gables stand back from the first floor up
  const bays = edges.flatMap(([p, q]) => { let cut: P2[] = [[p, q]]; for (const [u, v] of r.flush) cut = cut.flatMap(([x, y]) => [[x, Math.min(y, u)], [Math.max(x, v), y]].filter(([s, e]) => e - s > 0.5) as P2[]); return cut; }).map(([p, q]) => ({t: (p + q) / 2, w: q - p - 0.08, y0: 3.35, y1: 12.45 + up0}) as Hole);
  const bayOf = (h: Hole) => bays.find(z => Math.abs(z.t - h.t) < z.w / 2 && h.y0 > 3), up = [...wins, ...lights];
  const ring: P2[] = [[0, 0], [L, 0]]; // up the right end, then back along the eaves and over the gables
  ring.push([L, eave]);
  for (let i = gab.length - 1; i >= 0; i--) { const [p, q] = gab[i], g = r.gables[i]; ring.push([q, EAVE], [q, 13.75], [g + 0.12, 15.62], [g - 0.12, 15.62], [p, 13.75], [p, EAVE]); }
  ring.push([0, eave]);
  const clean = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });
  f.wall(clean, [...bays.map(z => z), ...up.filter(h => !bayOf(h)), ...attic, ...doors.map(d => d.h)], 'brick', 0, RECESS);
  for (const z of bays) f.wall(outline(z), up.filter(h => bayOf(h) === z), 'brick', -RECESS, 0.2);
  // deepen the reveals of the openings that stand in the front plane
  for (const h of [...up.filter(h => !bayOf(h)), ...attic, ...doors.map(d => d.h)]) f.rim(outline(h), -0.3, -RECESS, 'brick', true);
  for (const h of up) sash(f, h, bayOf(h) ? -RECESS : 0);
  for (const h of attic) sash(f, h, 0);
  for (const d of doors) entrance(f, d.h, d.n, 0);
  // glazed tiles under the stair lights
  for (const h of lights) {
    const o = bayOf(h) ? -RECESS : 0, y = h.y0 - 0.98;
    f.box(h.t - 0.13, h.t + 0.13, y - 0.13, y + 0.13, o, o + 0.05, 'blue');
    for (const k of [-0.52, -0.31, 0.31, 0.52]) f.box(h.t + k - 0.07, h.t + k + 0.07, y - 0.07, y + 0.07, o, o + 0.05, 'blue');
  }
  // plinth of darker brick, broken at the doors
  let s = 0; for (const d of [...doors].sort((p, q) => p.h.t - q.h.t)) { f.band(s, d.h.t - d.h.w / 2, 0, 0.42, 0.05, 'greyBrick'); s = d.h.t + d.h.w / 2; } f.band(s, L, 0, 0.42, 0.05, 'greyBrick');
  // boxed eaves on brackets, with the foot of the tiles over it
  for (const [p, q] of edges) {
    const a = p < 0.01 ? -over[0] : p + 0.02, e = q > L - 0.01 ? L + over[1] : q - 0.02;
    f.box(a, e, 12.72 + up0, 13.05 + up0, -0.3, 0.62, 'stone'); f.box(a, e, 13.05 + up0, 13.13 + up0, -0.3, 0.7, 'stone');
    const n = Math.max(1, Math.round((e - a) / 0.75)); for (let i = 0; i <= n; i++) { const t = a + 0.1 + (e - a - 0.2) * i / n; if (t > 0 && t < L) f.box(t - 0.05, t + 0.05, 12.5 + up0, 12.72 + up0, 0, 0.5, 'stone'); }
    f.dentils(p + 0.1, q - 0.1, 12.2 + up0, 12.4 + up0, 0.5, 0.5, 0.06, 'greyBrick');
  }
  // gables: stone-coped rakes, shoulder blocks, saddle roof into the slope, hoisting beam
  r.gables.forEach((g, i) => {
    const [p, q] = gab[i];
    for (const [x, m] of [[p, -1], [q, 1]] as const) {
      const c: P2[] = [[g + m * 0.12, 15.62], [x, 13.75], [x, 13.87], [g + m * 0.12, 15.74]]; f.slab(m > 0 ? [...c].reverse() : c, -0.25, 0.06, 'greyBrick');
      f.box(m < 0 ? x - 0.05 : x - 0.32, m < 0 ? x + 0.32 : x + 0.05, 13.3, 13.95, -0.25, 0.08, 'greyBrick');
      const at3 = (t: number, y: number, d: number): [number, number, number] => { const [X, Z] = f.at(t, -d); return [X, y, Z]; }, foot = (13.72 - EAVE) * SLOPE / (TOP - EAVE);
      roof(b, [at3(g, 15.6, 0), at3(g, 15.6, SLOPE + 0.2), at3(x, 13.72, foot), at3(x, 13.72, 0)], 'red');
      const cheek: [number, number, number][] = [[x, EAVE, 0], [x, 13.75, 0], [x, 13.75, -foot]]; f.tris(m > 0 ? [cheek[0], cheek[2], cheek[1]] : cheek, 'brick');
    }
    f.box(g - 0.06, g + 0.06, 14.85, 15.0, 0, 1.5, 'pink'); f.box(g - 0.16, g + 0.16, 15.6, 15.86, -0.25, 0.1, 'greyBrick');
  });
  for (const t of r.dormers) dormer(f, t, 1.08, false, up0);
  for (const t of r.hoists) dormer(f, t, 1.5, true, up0);
  for (const t of r.pipes) { f.column(t, 0.1, 0.1, 12.75 + up0, 0.055, 'pink', 6); }
}

export function buildNoorlanderBellamy(b: BuildingTools) {
  for (const r of ROWS_OF) streetFront(b, r);
  // the row steps back 2.5 m: a plain return
  const ret = new Front(b, C, C2); ret.face(rect(0, ret.len, 0, EAVE), [], 0, 'brick'); ret.band(0, ret.len, 0, 0.42, 0.05, 'greyBrick'); ret.box(-0.6, ret.len, 12.72, 13.13, -0.3, 0.6, 'stone');

  const street = [A, B, C, C2, D, E], K0 = COURT_LINE[0], K1 = COURT_LINE[COURT_LINE.length - 1];
  const up = inset(street, SLOPE, K1, K0), down = inset(COURT_LINE, COURT_SLOPE, E, A);
  const v = (p: P2, y: number): [number, number, number] => [p[0], y, p[1]];
  roof(b, [v(C, EAVE), v(C2, EAVE), v(up[3], TOP), v(up[2], TOP)], 'red');
  ([[ROWS_OF[0], 0], [ROWS_OF[1], 1], [ROWS_OF[2], 3], [ROWS_OF[3], 4]] as const).forEach(([r, i]) => {
    // the slope runs from end to end; under a gable it starts behind the attic window
    const f = new Front(b, r.a, r.e), foot = (13.72 - EAVE) * SLOPE / (TOP - EAVE), at = (t: number, d: number) => v(f.at(t, -d), slopeAt(d)), cuts = r.gables.flatMap(g => [g - HALF, g + HALF]);
    const edge = [0, ...cuts, f.len];
    for (let k = 1; k < edge.length; k++) {
      const [p, q] = [edge[k - 1], edge[k]], d = k % 2 ? 0 : foot; if (q - p < 0.02) continue;
      roof(b, [at(p, d), at(q, d), k === edge.length - 1 ? v(up[i + 1], TOP) : at(q, SLOPE), k === 1 ? v(up[i], TOP) : at(p, SLOPE)], 'red');
    }
  });
  COURT_LINE.slice(1).forEach((q, i) => {
    const p = COURT_LINE[i], f = new Front(b, p, q), L = f.len, n = L > 3 ? Math.round(L / 2.9) : 0;
    const holes: Hole[] = Array.from({length: n}, (_, k) => ROWS.map(([y0, y1]) => ({t: (k + 0.5) * L / n, w: 1.1, y0, y1}))).flat();
    f.wall(rect(0, L, 0, COURT), holes, 'brick', 0, 0.2); holes.forEach(h => sash(f, h, 0, true));
    f.box(0, L, COURT - 0.2, COURT + 0.02, 0, 0.15, 'stone');
    roof(b, [v(p, COURT), v(q, COURT), v(down[i + 1], TOP), v(down[i], TOP)], 'red');
  });
  const deck = [...up, ...down], g = new Front(b, [0, 0], [1, 0]);
  g.put(flat(deck), 'slate');
  // party walls at both ends
  for (const [p, q, a, c] of [[E, K0, up[5], down[0]], [K1, A, down[down.length - 1], up[0]]] as const) {
    const f = new Front(b, p, q), L = f.len, along = (x: P2) => Math.hypot(x[0] - p[0], x[1] - p[1]), kade = p === E;
    f.face([[0, 0], [L, 0], [L, kade ? COURT : EAVE], [along(c), TOP], [along(a), TOP], [0, kade ? EAVE : COURT]], [], 0, 'brick');
  }
}

/** The flat deck over a plan ring, facing up. */
export function flat(ring: P2[]) {
  const s = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z))); return new T.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, TOP, 0);
}
