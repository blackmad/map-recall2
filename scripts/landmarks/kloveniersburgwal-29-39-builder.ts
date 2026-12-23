/**
 * The canal corner of the Kloveniersburgwal and the Raamgracht (Kloveniersburgwal 57-67), eleven houses round one block.
 *
 * West, on the canal, from the north: a brown neck-gabled corner house with a stone porch, a brown house on a white arched ground floor under
 * a bell-shaped attic, a black pair under one white cornice, a brown house with a carved crest, and the black neck-gabled corner. South: that
 * corner's long side, twin neck-gabled houses and a taller house under a tiled roof. North, in the alley: the painted raincoat advertisement
 * on the corner house's side wall, a plain brick warehouse and an orange-brick pair with arched doors.
 *
 * Outlines: BAG (CC0); roof heights: 3DBAG LoD2.2 (CC BY 4.0). Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0):
 * TMX7316010203-001975_pano_0000_001204/06/07/44/47 (canal, winter 2021), recording_2025-07-03_03-29-47_03538 and
 * b_20250108_1041_Track19_Sphere_00080/82/84 (south side), b_20250108_1041_Track20_Sphere_00175..183 (alley).
 * The brief's older names for these fronts (Bethaniënstraat 51/53) belong to houses further north and are not drawn.
 *
 * Native metres from the anchor, x east, z south.
 */
import type {BuildingTools} from './cultural-builders';
import * as T from 'three';
import {Front, outline, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const BROWN: Col = 'brick', BLACK: Col = 'greyBrick', RED: Col = 'red', ORANGE: Col = 'ochre', WHITE: Col = 'stone', PLINTH: Col = 'concrete', TILE: Col = 'slate', FLAT: Col = 'sandstone', DOOR: Col = 'bronze';
const mix = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
/** Party points on the canal front, north to south, and the matching rear points of the front houses. */
const W: P2[] = [[-2.52, -21.76], [-5.483, -16.653], [-8.473, -11.523], [-11.554, -6.304], [-14.814, -0.761], [-17.563, 3.947], [-20.493, 8.907]];
/** The south front, west to east. */
const S: P2[] = [[-20.493, 8.907], [-9.543, 12.087], [-5.213, 13.447], [-0.893, 14.797], [4.597, 16.447]];

export function buildKloveniersburgwal2939(_w: number, _d: number, b: BuildingTools) {
  const at = (p: P2, y: number): P3 => [p[0], y, p[1]];
  const flat = (ring: P2[], y: number, up: boolean, c: Col) => {
    const v = ring.map(p => new T.Vector2(...p)), f: number[] = [];
    for (const k of T.ShapeUtils.triangulateShape(v, [])) {
      const [p, q, r] = k.map(i => v[i]), ny = (q.y - p.y) * (r.x - p.x) - (q.x - p.x) * (r.y - p.y);
      for (const m of (ny > 0) === up ? [p, q, r] : [p, r, q]) f.push(m.x, y, m.y);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
  };

  // --- pieces ---------------------------------------------------------------------------------------------------------------------------------
  type Win = {sash?: Col; lights?: number; at?: number[]; trim?: Col | null; sill?: boolean};
  /** A sash window in a pale box frame with a sill; `at` are the bars as shares of the height. */
  const sash = (f: Front, h: Hole, o: Win = {}) => {
    f.glaze(h, {frame: o.sash ?? 'dark', depth: 0.17, lights: o.lights ?? 2, bar: 0.07, transoms: (o.at ?? [0.55]).map(k => h.y0 + (h.y1 - h.y0) * k)});
    if (o.trim !== null) f.surround(h, o.trim ?? 'frame', 0.11, 0.05);
    if (o.sill !== false) f.box(h.t - h.w / 2 - 0.16, h.t + h.w / 2 + 0.16, h.y0 - 0.12, h.y0, 0, 0.12, o.trim ?? 'frame');
  };
  const w = (t: number, wd: number, y0: number, y1: number, rise = 0): Hole => ({t, w: wd, y0, y1, ...(rise ? {rise} : {})});
  const row = (ts: number[], wd: number, y0: number, y1: number, rise = 0) => ts.map(t => w(t, wd, y0, y1, rise));
  /** Panelled door with a light over it, at the back of its reveal. */
  const door = (f: Front, h: Hole, light = 0.7, trim: Col | null = 'frame') => {
    const y = h.y1 - (h.rise ?? 0) - light, d = 0.24; f.glaze({...h, y0: y}, {frame: 'frame', depth: d, lights: 2, bar: 0.07});
    f.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, y, -d + 0.03, DOOR); f.box(h.t - h.w / 2, h.t + h.w / 2, y - 0.05, y + 0.07, -d, -0.06, 'frame');
    for (const [a, c] of [[0.1, 0.42], [0.5, 0.92]]) for (const s of [-1, 1]) f.box(h.t + s * h.w * 0.23 - h.w * 0.16, h.t + s * h.w * 0.23 + h.w * 0.16, h.y0 + (y - h.y0) * a, h.y0 + (y - h.y0) * c, -d + 0.03, -d + 0.08, DOOR);
    if (trim) f.surround(h, trim, 0.13, 0.05);
  };
  /** Stoop: a landing at the door and steps down to one side, with an iron rail. */
  const stoop = (f: Front, t0: number, t1: number, y: number, dir: -1 | 1, out = 1.05) => {
    f.box(t0, t1, 0, y, 0, out, PLINTH); f.box(t0 - 0.04, t1 + 0.04, y, y + 0.08, 0, out + 0.05, WHITE);
    const n = Math.max(2, Math.round(y / 0.24)); for (let i = 1; i < n; i++) { const a = (dir < 0 ? t0 : t1) + dir * (i - 1) * 0.27; f.box(Math.min(a, a + dir * 0.27), Math.max(a, a + dir * 0.27), 0, y * (1 - i / n), 0.08, out, PLINTH); }
    for (const t of [t0 + 0.06, t1 - 0.06]) f.box(t - 0.03, t + 0.03, y + 0.08, y + 0.95, out - 0.09, out - 0.03, DOOR); f.box(t0 + 0.03, t1 - 0.03, y + 0.92, y + 0.98, out - 0.1, out - 0.02, DOOR);
  };
  /** Cellar lights in the foot of a front `y` high, for the wall and its plinth alike. */
  const cellar = (y: number, ts: number[]): Hole[] => ts.map(t => w(t, 0.92, 0.38, y - 0.33));
  /** Grey foot of a front with its cellar lights cut in. */
  const plinth = (f: Front, t0: number, t1: number, y: number, cellars: number[], c: Col = PLINTH) => {
    const hs = cellar(y, cellars);
    f.slab(rect(t0, t1, 0, y), 0, 0.08, c, hs.map(h => outline(h))); f.box(t0, t1, y, y + 0.1, 0, 0.13, c);
    for (const h of hs) { f.surround(h, 'frame', 0.09, 0.05, 0.08); f.patch(h.t - 0.46, h.t + 0.46, h.y0, h.y1, -0.12, 'glass'); f.box(h.t - 0.03, h.t + 0.03, h.y0, h.y1, -0.11, -0.05, 'frame'); }
  };
  /** The part of a front above the roof edge: its rim and back. */
  const parapet = (f: Front, ring: P2[], y: number, c: Col, th = 0.35) => {
    const up = ring.filter(p => p[1] >= y - 1e-6); if (up.length < 3) return;
    f.rim(ring, -th, 0, c, false, (p, q) => p[1] < y - 1e-6 || q[1] < y - 1e-6 || (Math.abs(p[1] - y) < 1e-6 && Math.abs(q[1] - y) < 1e-6));
    new Front(b, f.at(f.len, -th), f.at(0, -th)).face(up.map(([t, v]) => [f.len - t, v] as P2).reverse(), [], 0, c);
  };
  /** Neck gable: brick outline over the shoulders `y`, and its white claw pieces, cap and hoisting beam. */
  const neck = (len: number, y: number, m: number, nw: number, top: number): P2[] => { const a = m - nw / 2, c = m + nw / 2, k = top - y; return [[len, y], [len, y + 0.3], [c + (len - c) * 0.45, y + k * 0.22], [c + 0.1, y + k * 0.55], [c, y + k * 0.7], [c, top], [a, top], [a, y + k * 0.7], [a - 0.1, y + k * 0.55], [a * 0.55, y + k * 0.22], [0, y + 0.3], [0, y]]; };
  const claws = (f: Front, y: number, m: number, nw: number, top: number, round: boolean) => {
    const L = f.len, k = top - y;
    for (const s of [-1, 1]) {
      const e = s < 0 ? 0 : L, c = m + s * nw / 2, u = (q: number) => c + (e - c) * q;
      const r: P2[] = [[u(1), y + 0.05], [u(1), y + 0.42], [u(0.78), y + 0.5], [u(0.45), y + k * 0.24], [u(0.2), y + k * 0.42], [u(0.06), y + k * 0.62], [u(0), y + k * 0.74], [u(0) - s * 0.2, y + k * 0.74], [u(0) - s * 0.18, y + k * 0.45], [u(0.12), y + k * 0.22], [u(0.42), y + 0.12]];
      f.slab(s < 0 ? r.reverse() : r, -0.36, 0.14, WHITE);
      f.put(new T.CylinderGeometry(0.27, 0.27, 0.2, 12).rotateX(Math.PI / 2).translate(u(0.84), y + 0.55, 0.12), WHITE); f.put(new T.CylinderGeometry(0.2, 0.2, 0.2, 10).rotateX(Math.PI / 2).translate(u(0) + s * 0.08, y + k * 0.72, 0.12), WHITE);
      f.box(Math.min(u(1), u(0.72)), Math.max(u(1), u(0.72)), y - 0.12, y + 0.05, -0.36, 0.16, WHITE);
    }
    const h = nw / 2, seg = 10, arc = (g: number, lift: number) => Array.from({length: seg + 1}, (_, i) => { const q = -1 + 2 * i / seg; return [m + q * (h + g), top + lift + 0.55 * (1 - q * q)] as P2; });
    if (round) { f.box(m - h - 0.2, m + h + 0.2, top - 0.12, top + 0.08, -0.36, 0.22, WHITE); const A = arc(0.22, 0.02); f.slab([[m - h - 0.22, top + 0.02], [m + h + 0.22, top + 0.02], ...A.slice(1, -1).reverse()], -0.36, 0.2, WHITE); f.slab([[m - h + 0.15, top + 0.12], [m + h - 0.15, top + 0.12], ...arc(-0.25, -0.1).slice(2, -2).reverse()], 0.2, 0.24, BROWN); }
    else { const A: P2[] = [[m - h - 0.22, top - 0.1], [m + h + 0.22, top - 0.1], [m + h + 0.2, top + 0.16], [m + h * 0.62, top + 0.3], [m + h * 0.5, top + 0.62], [m + 0.18, top + 0.78], [m + 0.12, top + 1.0], [m - 0.12, top + 1.0], [m - 0.18, top + 0.78], [m - h * 0.5, top + 0.62], [m - h * 0.62, top + 0.3], [m - h - 0.2, top + 0.16]]; f.slab(A, -0.36, 0.18, WHITE); f.disc(m, top + 0.42, 0.2, 0.24, RED, 10); }
    f.box(m - 0.07, m + 0.07, top - 0.42, top - 0.26, 0, 0.85, WHITE);
  };
  /** Closed body of a front house under a roof whose ridge runs back from the street. `left`, `right`, `front` walls are drawn by the caller when skipped. */
  const body = (q: {fl: P2; fr: P2; rr: P2; rl: P2}, eave: number, ridge: number, c: Col, skip: ('left' | 'right')[] = [], hip = 1.6) => {
    const {fl, fr, rr, rl} = q, mf = mix(fl, fr, 0.5), mr = mix(rl, rr, 0.5), s = mix(mf, mr, hip / Math.hypot(mr[0] - mf[0], mr[1] - mf[1]));
    if (!skip.includes('right')) { const f = new Front(b, fr, rr); f.patch(0, f.len, 0, eave, 0, c); }
    if (!skip.includes('left')) { const f = new Front(b, rl, fl); f.patch(0, f.len, 0, eave, 0, c); }
    const r = new Front(b, rr, rl); r.face([[0, 0], [r.len, 0], [r.len, eave], [r.len / 2, ridge], [0, eave]], [], 0, c);
    // the roof starts behind the front wall, over a gutter
    const D = Math.hypot(rl[0] - fl[0], rl[1] - fl[1]), a = mix(fl, rl, 0.5 / D), c2 = mix(fr, rr, 0.5 / D), g0 = mix(fl, rl, 0.3 / D), g1 = mix(fr, rr, 0.3 / D);
    roof(b, [at(g0, eave), at(g1, eave), at(c2, eave), at(a, eave)], FLAT);
    roof(b, [at(a, eave), at(s, ridge), at(mr, ridge), at(rl, eave)], TILE); roof(b, [at(c2, eave), at(s, ridge), at(mr, ridge), at(rr, eave)], TILE); roof(b, [at(a, eave), at(c2, eave), at(s, ridge)], TILE);
  };
  /** Plain closed block over any plan ring (viewed from outside, left to right), windows in rows where given. */
  const block = (ring: P2[], y: number, c: Col, rows: [number, number][] = [], glazed: number[] = []) => {
    ring.forEach((p, i) => {
      const f = new Front(b, p, ring[(i + 1) % ring.length]), n = glazed.includes(i) ? Math.max(1, Math.floor(f.len / 2.3)) : 0, hs = Array.from({length: n}, (_, k) => rows.map(([y0, y1]) => w(f.len * (k + 0.5) / n, 1.05, y0, y1))).flat();
      f.wall(rect(0, f.len, 0, y), hs, c, 0, 0.17); hs.forEach(h => sash(f, h, {sash: 'frame'}));
    });
    flat(ring, y, true, FLAT);
  };
  const chimney = (p: P2, y0: number, y1: number, c: Col) => { const f = new Front(b, [p[0] - 0.4, p[1] + 0.3], [p[0] + 0.4, p[1] + 0.3]); f.box(0, 0.8, y0, y1, -0.6, 0, c); f.quad([0.8, y0, -0.6], [0, y0, -0.6], [0, y1, -0.6], [0.8, y1, -0.6], c); f.box(-0.06, 0.86, y1, y1 + 0.14, -0.66, 0.06, PLINTH); f.quad([0.86, y1, -0.66], [-0.06, y1, -0.66], [-0.06, y1 + 0.14, -0.66], [0.86, y1 + 0.14, -0.66], PLINTH); };

  // rear points of the front houses along the party walls
  const R: P2[] = [[8.333, -17.702], [5.353, -12.599], [2.6, -7.38], [-1.9, -3.283], [-4.529, 2.454], [-6.457, 7.421], [-9.543, 12.087]];
  const quad = (i: number) => ({fl: W[i], fr: W[i + 1], rr: R[i + 1], rl: R[i]});
  const canal = (i: number) => new Front(b, W[i], W[i + 1]);

  // --- north corner: brown brick, stone porch, neck gable ------------------------------------------------------------------------------------------
  { const f = canal(0), L = f.len, E = 14.2, top = 17.75, m = 2.98, g = neck(L, E, m, 2.5, top);
    const side = [1.02, 4.88], tall = [...row(side, 0.85, 4.8, 8.1), w(m, 1.5, 4.8, 8.3)], second = [...row(side, 0.85, 9.6, 11.8), w(m, 1.5, 9.7, 12.0)], attic = [w(m, 1.35, 12.9, 14.4), w(m, 0.95, 15.2, 16.3)], ground = row([2.95, 4.72], 1.15, 1.7, 3.95, 0.575), d = w(1.2, 1.05, 1.35, 3.95, 0.525);
    f.wall([[0, 0], [L, 0], ...g], [...tall, ...second, ...attic, ...ground, d, ...cellar(1.2, [3.65, 4.95])], BROWN, 0, 0.2); parapet(f, g, E, BROWN); claws(f, E, m, 2.5, top, true); body(quad(0), E, 17.5, BROWN, ['left']);
    tall.forEach(h => sash(f, h, {lights: h.w > 1 ? 4 : 2, at: [0.3, 0.6, 0.8]})); second.forEach(h => sash(f, h, {lights: h.w > 1 ? 4 : 2, at: [0.33, 0.66]})); attic.forEach(h => sash(f, h, {lights: h.w > 1 ? 3 : 2, at: [0.5]})); ground.forEach(h => sash(f, h, {lights: 3, at: [0.45]})); door(f, d, 0.1, null);
    for (const t of [0.85, 5.1]) { f.put(new T.CylinderGeometry(0.4, 0.4, 0.1, 14).scale(0.72, 1, 1).rotateX(Math.PI / 2).translate(t, 13.35, 0.05), WHITE); f.put(new T.CylinderGeometry(0.2, 0.2, 0.06, 12).scale(0.75, 1, 1).rotateX(Math.PI / 2).translate(t, 13.35, 0.13), 'dark'); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) f.box(m + s * 0.92 - 0.13, m + s * 0.92 + 0.13, 15.0 + i * 0.4, 15.28 + i * 0.4, 0, 0.09, WHITE);
    // porch of white stone with a scrolled head
    f.slab([[0.42, 1.35], [0.42, 3.95], [0.28, 4.05], [0.34, 4.35], [0.62, 4.42], [0.8, 4.7], [1.6, 4.7], [1.78, 4.42], [2.06, 4.35], [2.12, 4.05], [1.98, 3.95], [1.98, 1.35], [1.74, 1.35], ...outline(d).slice(2), [0.66, 1.35]].reverse() as P2[], 0, 0.2, WHITE);
    plinth(f, 0, L, 1.2, [3.65, 4.95]); stoop(f, 0.55, 1.85, 1.3, 1);
    // side wall in the alley: door, small light, two windows by the corner and the painted advertisement
    const n = new Front(b, R[0], W[0]), N = n.len, big = [w(N - 1.35, 1.3, 4.8, 7.6), w(N - 1.35, 1.3, 9.7, 11.8)], up = [w(4.4, 1.05, 4.7, 5.75)], nd = w(4.4, 1.05, 1.1, 3.5);
    n.wall(rect(0, N, 0, E), [...big, ...up, nd], BROWN, 0, 0.2); big.forEach(h => sash(n, h, {lights: 3, at: [0.3, 0.6]})); up.forEach(h => sash(n, h, {lights: 2, at: [0.5]})); door(n, nd, 0.45); stoop(n, 3.75, 5.05, 1.05, 1, 0.95);
    n.box(0, N, E - 0.3, E + 0.05, 0, 0.3, WHITE); n.box(0, N, 0, 0.7, 0, 0.06, PLINTH);
    n.box(6.3, 8.3, 1.4, 3.6, 0, 0.05, BLACK); n.disc(7.3, 2.5, 0.92, 0.1, WHITE, 20);
    n.slab([[7.0, 1.95], [7.75, 2.1], [7.45, 2.75], [7.2, 2.75]], 0.1, 0.15, BLACK); n.slab([[7.12, 2.72], [7.6, 2.72], [7.55, 3.0], [7.2, 3.0]], 0.1, 0.15, RED); n.disc(7.34, 3.1, 0.13, 0.15, RED, 8); n.slab([[7.1, 1.72], [7.22, 1.72], [7.3, 2.0], [7.16, 2.0]], 0.1, 0.15, BLACK); n.slab([[7.62, 1.8], [7.8, 1.78], [7.68, 2.12], [7.55, 2.1]], 0.1, 0.15, BLACK);
    n.box(8.45, 10.75, 1.4, 3.6, 0, 0.05, BLACK); strokeLetters(n, 'ZON OF REGEN', 9.6, 3.25, 0.1, 0.3, WHITE, 2.0); strokeLetters(n, 'EEN', 9.0, 2.78, 0.1, 0.2, WHITE, 0.6); n.slab([[9.35, 2.6], [10.2, 2.66], [10.3, 2.98], [9.45, 2.94]], 0.05, 0.1, WHITE); strokeLetters(n, 'REGENMANTEL', 9.6, 2.3, 0.1, 0.3, WHITE, 2.0); strokeLetters(n, 'KAN ER TEGEN', 9.6, 1.8, 0.1, 0.3, WHITE, 2.0); }

  // --- brown house over a white arched ground floor -------------------------------------------------------------------------------------------------
  /** White attic: a cornice band under a centre part that rises in a bell curve. */
  const bell = (f: Front, y0: number, y1: number, top: number, hw: number): P2[] => { const L = f.len, m = L / 2, u = top - y1; return [[0, y0], [L, y0], [L, y1], [m + hw, y1], [m + hw * 0.82, y1 + u * 0.12], [m + hw * 0.62, y1 + u * 0.5], [m + hw * 0.55, y1 + u * 0.72], [m + hw * 0.3, y1 + u * 0.82], [m + hw * 0.16, top], [m - hw * 0.16, top], [m - hw * 0.3, y1 + u * 0.82], [m - hw * 0.55, y1 + u * 0.72], [m - hw * 0.62, y1 + u * 0.5], [m - hw * 0.82, y1 + u * 0.12], [m - hw, y1], [0, y1]]; };
  const vase = (f: Front, t: number, y: number) => { f.put(new T.CylinderGeometry(0.17, 0.08, 0.34, 8).translate(t, y + 0.17, -0.1), WHITE); f.put(new T.CylinderGeometry(0.03, 0.17, 0.2, 8).translate(t, y + 0.44, -0.1), WHITE); };
  const crest = (f: Front, y0: number, y1: number, top: number, hw: number, hatch: Hole) => {
    const ring = bell(f, y0, y1, top, hw), L = f.len; f.slab(ring, -0.3, 0.14, WHITE, [outline(hatch)]); f.face(outline(hatch), [], 0, 'dark');
    new Front(b, f.at(L, -0.3), f.at(0, -0.3)).face(ring.filter(p => p[1] >= y0).map(([t, v]) => [L - t, v] as P2).reverse(), [], 0, WHITE);
    f.box(0, L, y0 - 0.1, y0 + 0.14, 0, 0.32, WHITE); f.box(0, L / 2 - hw, y1 - 0.12, y1 + 0.08, -0.3, 0.3, WHITE); f.box(L / 2 + hw, L, y1 - 0.12, y1 + 0.08, -0.3, 0.3, WHITE); vase(f, 0.25, y1 + 0.08); vase(f, L - 0.25, y1 + 0.08);
    f.surround(hatch, WHITE, 0.14, 0.08, 0.14); for (const s of [-1, 1]) f.put(new T.CylinderGeometry(0.22, 0.22, 0.12, 10).rotateX(Math.PI / 2).translate(L / 2 + s * hw * 0.86, y1 + 0.3, 0.16), WHITE); f.put(new T.SphereGeometry(0.2, 8, 6).translate(L / 2, top - 0.28, 0.2), WHITE);
  };
  { const f = canal(1), L = f.len, ts = [1.1, 3.05, 4.98], E = 14.4, rows = [...row(ts, 1.2, 6.75, 8.85, 0.16), ...row(ts, 1.2, 9.7, 11.6, 0.16), ...row(ts, 1.2, 12.35, 14.0, 0.14)], d = w(1.1, 1.15, 1.4, 5.35, 0.575), gs = row([3.05, 4.98], 1.2, 1.85, 5.35, 0.6);
    f.wall(rect(0, L, 0, E), [...rows, ...gs, d, ...cellar(1.2, [3.8, 5.05])], BROWN, 0, 0.2); body(quad(1), E, 17.6, BROWN);
    rows.forEach(h => { sash(f, h, {lights: 2, at: [0.62]}); f.hood(h, BLACK, 0.12, 0.06, 0.12); });
    const o = 0.12; f.slab(rect(0, L, 1.35, 6.2), 0, o, WHITE, [...gs, d].map(h => outline(h))); f.box(0, L, 6.2, 6.42, 0, 0.3, WHITE); for (const y of [2.1, 2.9, 3.7]) for (const [a, c] of [[0.03, 0.4], [1.8, 2.3], [3.78, 4.25], [5.68, L - 0.03]]) f.box(a, c, y, y + 0.72, o, o + 0.05, WHITE);
    for (const h of [...gs, d]) { f.hood(h, WHITE, 0.26, 0.06, 0.02, o); f.keystone(h, WHITE, 0.3, 0, 0.42, 0.13, o); }
    gs.forEach(h => { f.glaze(h, {frame: 'dark', depth: 0.17, lights: 2, transoms: [4.5], bar: 0.08}); f.box(h.t - 0.7, h.t + 0.7, h.y0 - 0.12, h.y0, o, o + 0.1, WHITE); }); door(f, d, 0.75, null);
    for (const t of [1.98, 5.78]) f.box(t - 0.09, t + 0.09, 3.6, 4.0, o + 0.05, o + 0.28, 'gold');
    crest(f, E, 15.7, 17.4, 2.45, w(L / 2, 1.0, 15.1, 16.1, 0.2)); plinth(f, 0, L, 1.2, [3.8, 5.05]); stoop(f, 0.45, 1.75, 1.3, 1); }

  // --- the black pair under one white cornice --------------------------------------------------------------------------------------------------------
  for (const i of [2, 3]) {
    const f = canal(i), L = f.len, E = 14.1, ts = i === 2 ? [1.2, 3.15, 5.08] : [1.3, 3.35, 5.32], dt = i === 2 ? ts[2] : ts[0], rows = [...row(ts, 1.28, 5.95, 8.3), ...row(ts, 1.28, 9.15, 11.05), ...row(ts, 1.28, 11.95, 13.55)], gs = row(ts.filter(t => t !== dt), 1.4, 1.75, 4.8), d = w(dt, 1.35, 1.35, 4.8);
    f.wall(rect(0, L, 0, E), [...rows, ...gs, d, ...cellar(1.2, i === 2 ? [0.9, 2.2] : [4.1, 5.4])], BLACK, 0, 0.2); body(quad(i), E, i === 2 ? 17.0 : 17.3, BLACK);
    rows.forEach((h, k) => sash(f, h, {sash: k < 6 ? 'frame' : 'dark', lights: 2, at: [k < 3 ? 0.66 : 0.6]})); gs.forEach(h => sash(f, h, {lights: 2, at: [0.68]})); door(f, d, 1.0);
    // cornice: frieze with dark lights between brackets
    const hatches = ts.filter((_, k) => i === 3 || k !== 1).map(t => w(t, 1.0, 15.2, 15.6)); f.slab(rect(0, L, E, 16.25), 0, 0.12, WHITE, hatches.map(h => outline(h))); hatches.forEach(h => { f.face(outline(h), [], 0.02, 'dark'); f.surround(h, WHITE, 0.09, 0.05, 0.12); });
    f.box(0, L, E - 0.12, E + 0.12, 0, 0.24, WHITE); f.run([[0, 16.2], [0.2, 16.2], [0.55, 16.5], [0.55, 16.72], [0, 16.8]], i === 2 ? 0.02 : 0, L, WHITE); new Front(b, f.at(L, -0.02), f.at(0, -0.02)).patch(0, L, E, 16.8, 0, WHITE);
    for (const t of [0.2, (ts[0] + ts[1]) / 2, (ts[1] + ts[2]) / 2, L - 0.2]) { f.box(t - 0.15, t + 0.15, E - 0.35, 16.2, 0.12, 0.3, WHITE); f.box(t - 0.11, t + 0.11, E - 0.6, E - 0.35, 0, 0.18, WHITE); }
    if (i === 2) { const m = ts[1], h = w(m, 1.15, 15.0, 16.35, 0.4); f.slab([[m - 1.0, 14.9], [m + 1.0, 14.9], [m + 1.0, 16.7], [m + 0.75, 17.05], [m + 0.4, 17.35], [m - 0.4, 17.35], [m - 0.75, 17.05], [m - 1.0, 16.7]], -0.3, 0.42, WHITE, [outline(h)]); f.face(outline(h), [], 0.2, 'dark'); f.hood(h, WHITE, 0.16, 0.1, 0.04, 0.42); f.put(new T.SphereGeometry(0.17, 8, 6).translate(m, 17.05, 0.5), WHITE); for (const s of [-1, 1]) f.box(m + s * 0.8 - 0.35, m + s * 0.8 + 0.35, E - 0.32, E - 0.12, 0, 0.16, WHITE); }
    else f.box(ts[1] - 0.09, ts[1] + 0.09, 16.85, 17.05, -0.4, 1.0, WHITE);
    plinth(f, 0, L, 1.2, i === 2 ? [0.9, 2.2] : [4.1, 5.4]); stoop(f, dt - 0.8, dt + 0.8, 1.3, i === 2 ? -1 : 1);
  }

  // --- brown house with the carved crest and porch -----------------------------------------------------------------------------------------------------
  { const f = canal(4), L = f.len, ts = [0.95, 2.72, 4.5], E = 13.7, rows = [...row(ts, 1.15, 5.8, 8.1), ...row(ts, 1.15, 9.05, 11.05), ...row(ts, 1.15, 11.8, 13.35)], gs = row(ts.slice(0, 2), 1.3, 1.85, 4.5), d = w(ts[2], 1.05, 1.35, 4.15);
    f.wall(rect(0, L, 0, E), [...rows, ...gs, d, ...cellar(1.2, [0.95])], BROWN, 0, 0.2); body(quad(4), E, 17.6, BROWN);
    rows.forEach(h => sash(f, h, {sash: 'frame', lights: 2, at: [0.33, 0.66]})); gs.forEach(h => sash(f, h, {sash: 'frame', lights: 1, at: [0.7]})); door(f, d, 0.7, null);
    f.slab([[ts[2] - 0.8, 1.35], [ts[2] - 0.525, 1.35], [ts[2] - 0.525, 4.15], [ts[2] + 0.525, 4.15], [ts[2] + 0.525, 1.35], [ts[2] + 0.8, 1.35], [ts[2] + 0.8, 4.3], [ts[2] + 0.86, 4.5], [ts[2] + 0.62, 4.75], [ts[2] + 0.5, 5.15], [ts[2] + 0.18, 5.35], [ts[2] - 0.18, 5.35], [ts[2] - 0.5, 5.15], [ts[2] - 0.62, 4.75], [ts[2] - 0.86, 4.5], [ts[2] - 0.8, 4.3]], 0, 0.17, WHITE); f.disc(ts[2], 4.75, 0.22, 0.23, 'gold', 10);
    crest(f, E, 14.6, 17.3, 2.3, w(L / 2, 0.95, 14.6, 15.7, 0.4)); for (const s of [-1, 1]) for (const [k, y, r] of [[1.05, 16.0, 0.24], [0.75, 16.6, 0.2]]) f.put(new T.CylinderGeometry(r, r, 0.12, 10).rotateX(Math.PI / 2).translate(L / 2 + s * k, y, 0.18), WHITE);
    plinth(f, 0, L, 1.2, [0.95]); stoop(f, ts[2] - 0.75, ts[2] + 0.75, 1.3, -1); }

  // --- south corner: black brick with white windows, neck gable to the canal, long side to the Raamgracht --------------------------------------------------
  { const f = canal(5), L = f.len, E = 14.2, m = L / 2, top = 17.15, g = neck(L, E, m, 2.5, top), ts = [1.12, 2.9, 4.68], rows = [...row(ts, 1.2, 3.25, 5.1), ...row(ts, 1.2, 5.95, 8.25), ...row(ts, 1.2, 9.1, 11.05), ...row(ts, 1.2, 12.0, 13.4)], up = w(m, 1.3, 14.4, 15.6), shop = [w(1.2, 1.5, 0.9, 2.4), w(4.5, 1.5, 0.9, 2.4)], d = w(2.9, 1.0, 0.12, 2.4);
    f.wall([[0, 0], [L, 0], ...g], [...rows, up, ...shop, d], BLACK, 0, 0.2); parapet(f, g, E, BLACK); claws(f, E, m, 2.5, top, false); body(quad(5), E, 17.0, BLACK, ['right']);
    [...rows, up].forEach(h => sash(f, h, {sash: 'frame', lights: 2, at: [0.66]})); shop.forEach(h => sash(f, h, {sash: 'frame', lights: 3, at: [0.6], trim: 'blue'})); door(f, d, 0.4, 'blue'); f.box(0, L, 2.55, 2.85, 0, 0.18, 'blue'); f.box(0, L, 0, 0.5, 0, 0.07, 'blue');
    const s = new Front(b, S[0], S[1]), A = [1.15, 8.7, 10.45], sw = [...row(A, 1.1, 11.75, 13.3), ...row([1.15, 6.3, 8.7, 10.45], 1.1, 8.95, 11.0), ...row([1.15, 6.3, 8.7, 10.45], 1.1, 5.9, 8.0), ...row([8.7, 10.45], 1.1, 2.4, 4.7), ...row([1.15], 1.1, 3.1, 5.0)];
    s.wall(rect(0, s.len, 0, E), sw, BLACK, 0, 0.2); sw.forEach(h => sash(s, h, {sash: 'frame', lights: 2, at: [0.68]})); s.box(0, s.len, E - 0.35, E + 0.08, 0, 0.34, WHITE); s.box(0, s.len, E - 0.6, E - 0.35, 0, 0.14, WHITE); s.box(0, s.len, 0, 0.9, 0, 0.07, PLINTH); s.box(s.len - 0.18, s.len - 0.06, 0.9, E - 0.6, 0, 0.12, WHITE);
    // garden shed against the wall
    const sh: P2[] = [s.at(1.8), s.at(1.8, 1.15), s.at(4.5, 1.15), s.at(4.5)]; sh.slice(0, 3).forEach((p, i) => { const k = new Front(b, p, sh[i + 1]), h = w(k.len / 2, 1.0, 0.8, 1.7); if (i === 1) { k.wall(rect(0, k.len, 0, 2.0), [h], 'green', 0, 0.1); k.glaze(h, {frame: 'frame', depth: 0.1, lights: 2}); } else k.patch(0, k.len, 0, 2.0, 0, 'green'); }); flat(sh, 2.0, true, FLAT);
    // dormer and chimney on the canal-side slope
    const slope = (t: number, u: number): P3 => { const p = s.at(t, -u); return [p[0], E + (17.0 - E) * u / 2.88, p[1]]; }, dw = w(1.0, 1.7, 14.95, 16.0), df = new Front(b, s.at(5.9, -0.55), s.at(7.9, -0.55));
    df.wall(rect(0, 2.0, 14.6, 16.2), [dw], WHITE, 0, 0.12); df.glaze(dw, {frame: 'frame', depth: 0.12, lights: 3}); roof(b, [[df.at(-0.1, 0.12)[0], 16.2, df.at(-0.1, 0.12)[1]], [df.at(2.1, 0.12)[0], 16.2, df.at(2.1, 0.12)[1]], slope(8.0, 2.6), slope(5.8, 2.6)], FLAT); df.box(-0.1, 2.1, 16.05, 16.2, 0, 0.12, WHITE);
    for (const [t, sg] of [[0, 1], [2.0, -1]]) { const k = sg > 0 ? new Front(b, df.at(t, -2.0), df.at(t, 0)) : new Front(b, df.at(t, 0), df.at(t, -2.0)); const rg: [number, number, number][] = sg > 0 ? [[2, 14.6, 0], [2, 16.2, 0], [0, 16.6, 0]] : [[0, 14.6, 0], [2, 16.6, 0], [0, 16.2, 0]]; k.tris(rg, WHITE); }
    chimney(s.at(4.3, -1.3), 15.0, 17.9, RED); }

  // --- Raamgracht: the twin neck gables ---------------------------------------------------------------------------------------------------------------------
  for (const i of [1, 2]) {
    const f = new Front(b, S[i], S[i + 1]), L = f.len, E = 12.45, m = L / 2, top = 15.1, g = neck(L, E, m, 1.95, top), ts = [0.82, L / 2, L - 0.82], dt = i === 1 ? ts[0] : ts[2], rows = [...row(ts, 1.0, 5.55, 7.45), ...row(ts, 1.0, 8.2, 9.9), ...row(ts, 1.0, 10.55, 11.95)], up = w(m, 0.95, 12.9, 13.9), gs = row(ts.filter(t => t !== dt), 1.0, 2.2, 4.6), d = w(dt, 1.0, 1.95, 4.6);
    f.wall([[0, 0], [L, 0], ...g], [...rows, up, ...gs, d, ...cellar(1.75, [i === 1 ? L - 0.62 : 0.62])], BROWN, 0, 0.2); parapet(f, g, E, BROWN); claws(f, E, m, 1.95, top, true);
    const back: P2[] = [[-9.543, 12.087], [-6.457, 7.421], [-2.125, 8.777], [2.195, 10.128]], q = {fl: S[i], fr: S[i + 1], rr: back[i + 1], rl: back[i]}; body(q, E, 14.9, BROWN);
    [...rows, up].forEach(h => sash(f, h, {lights: 2, at: [0.6]})); gs.forEach(h => sash(f, h, {lights: 2, at: [0.65]})); door(f, d, 0.75); plinth(f, 0, L, 1.75, [i === 1 ? L - 0.62 : 0.62]); stoop(f, dt - 0.7, dt + 0.7, 1.85, i === 1 ? 1 : -1, 1.1);
  }
  // --- the taller house beside them, tiled roof along the street ------------------------------------------------------------------------------------------------
  { const f = new Front(b, S[3], S[4]), L = f.len, E = 16.2, ts = [1.0, 2.87, 4.75], rows = [...row(ts, 1.2, 5.6, 7.7), ...row(ts, 1.2, 8.7, 10.8), ...row(ts, 1.2, 11.5, 13.3), ...row(ts, 1.2, 14.0, 15.3)], gs = row([2.87, 4.75], 1.2, 2.3, 4.7), d = w(1.0, 1.1, 1.95, 4.7);
    f.wall(rect(0, L, 0, E), [...rows, ...gs, d, ...cellar(1.75, [4.85])], BROWN, 0, 0.2); [...rows, ...gs].forEach(h => sash(f, h, {sash: 'frame', lights: 2, at: [0.6]})); door(f, d, 0.8); plinth(f, 0, L, 1.75, [4.85]); stoop(f, 0.3, 1.7, 1.85, 1, 1.1); f.run([[0, E - 0.5], [0.15, E - 0.5], [0.42, E - 0.15], [0.42, E + 0.08], [0, E + 0.12]], 0, L, WHITE);
    const rl: P2 = [2.195, 10.128], rr: P2 = [8.56, 10.201], prof: [number, number][] = [[0, E], [0.22, 18.6], [0.55, 17.4], [1, 12.2]], pt = (k: number, r: boolean): P2 => mix(r ? S[4] : S[3], r ? rr : rl, k);
    for (let i = 0; i < 3; i++) { const [a, ya] = prof[i], [c, yc] = prof[i + 1]; roof(b, [at(pt(a, false), ya), at(pt(a, true), ya), at(pt(c, true), yc), at(pt(c, false), yc)], TILE); }
    for (const r of [true, false]) { const k = r ? new Front(b, S[4], rr) : new Front(b, rl, S[3]); k.face([[0, 0], [k.len, 0], ...(r ? [...prof].reverse().map(([u, y]) => [u * k.len, y] as P2) : prof.map(([u, y]) => [(1 - u) * k.len, y] as P2))], [], 0, BROWN); }
    const bk = new Front(b, rr, rl), bh = row([1.6, 4.6], 1.1, 5.5, 7.4).concat(row([1.6, 4.6], 1.1, 8.7, 10.5)); bk.wall(rect(0, bk.len, 0, 12.2), bh, BROWN, 0, 0.17); bh.forEach(h => sash(bk, h, {sash: 'frame'})); chimney(pt(0.24, true).map((v, i) => v + (i ? -0.5 : -0.9)) as P2, 17.5, 19.6, BROWN); }

  // --- rear blocks round the light wells ------------------------------------------------------------------------------------------------------------------------
  const rr: [number, number][] = [[2.0, 4.0], [5.6, 7.6], [9.0, 10.8]];
  block([[-6.457, 7.421], [-2.125, 8.777], [2.195, 10.128], [3.365, 8.362], [-1.606, 4.729], [-2.245, 6.61], [-5.532, 5.405]], 11.5, BROWN, rr, [3]);
  block([[-1.9, -3.283], [-4.0, 0.9], [-3.821, 0.37], [-0.48, 1.415], [-1.188, 3.499], [-2.656, 3.04], [-3.018, 4.288], [-1.606, 4.729], [3.476, 8.443], [5.912, 4.688], [8.179, -0.13]], 13.0, BROWN, rr, [8, 9]);
  block([[2.6, -7.38], [-1.9, -3.283], [8.179, -0.13], [10.557, 1.099], [13.195, -3.417], [4.265, -6.758]], 12.8, BROWN, rr, [2]);
  block([[5.353, -12.599], [2.6, -7.38], [4.265, -6.758], [13.195, -3.417], [16.19, -8.545]], 12.9, BROWN);

  // --- alley: brick warehouse ----------------------------------------------------------------------------------------------------------------------------------------
  { const f = new Front(b, [19.142, -13.6], [8.333, -17.702]), L = f.len, E = 13.1, ts = [2.6, 6.2, 9.6], hs = [...row([2.6, 6.2], 2.1, 4.0, 5.7), w(9.6, 1.9, 4.0, 5.9), ...row([2.6, 6.2], 1.6, 6.9, 9.3), w(9.6, 1.9, 6.9, 8.6), ...row(ts, 1.5, 10.3, 11.9)], gs = [w(3.1, 2.4, 0.7, 2.7), w(7.2, 2.4, 0.7, 2.7)], ds = [w(1.1, 1.0, 0.1, 2.7), w(5.1, 1.1, 0.1, 2.7), w(9.8, 1.9, 0.1, 2.7)];
    f.wall(rect(0, L, 0, E), [...hs, ...gs, ...ds], RED, 0, 0.2); hs.forEach(h => sash(f, h, {lights: h.w > 1.7 ? 4 : 3, at: [0.35, 0.68]})); gs.forEach(h => sash(f, h, {lights: 4, at: [0.7]})); ds.forEach(h => door(f, h, 0.5));
    f.box(0.4, 8.6, 2.95, 3.2, 0, 0.2, WHITE); f.box(0, L, 0, 0.45, 0, 0.06, PLINTH); f.box(0, L, E - 0.35, E + 0.06, 0, 0.26, WHITE); f.box(4.35, 4.47, 0.45, E - 0.35, 0, 0.12, PLINTH); f.box(6.1, 6.3, 12.35, 12.6, 0, 1.1, WHITE);
    const a: P2 = [8.333, -17.702], c: P2 = [19.142, -13.6], d: P2 = [16.19, -8.545], e: P2 = [5.353, -12.599], ma = mix(a, e, 0.48), mc = mix(c, d, 0.48), y = 17.4, eb = 12.0;
    roof(b, [at(a, E), at(c, E), at(mc, y), at(ma, y)], TILE); roof(b, [at(e, eb), at(d, eb), at(mc, y), at(ma, y)], TILE);
    const ge = new Front(b, d, c), gw = new Front(b, a, e), bk = new Front(b, e, d); ge.face([[0, 0], [ge.len, 0], [ge.len, E], [ge.len * 0.52, y], [0, eb]], [], 0, RED); gw.face([[0, 0], [gw.len, 0], [gw.len, eb], [gw.len * 0.48, y], [0, E]], [], 0, RED); bk.patch(0, bk.len, 0, eb, 0, RED); }

  // --- alley: orange-brick pair with arched doors --------------------------------------------------------------------------------------------------------------------------
  { const c0: P2 = [28.855, -10.162], c1: P2 = [19.142, -13.6], c2: P2 = [15.5, -7.4], c3: P2 = [24.9, -4.15], E = 10.9, f = new Front(b, c0, c1), L = f.len;
    const one = [...row([1.2, 3.0, 4.75], 1.3, 4.3, 6.8), ...row([6.75, 8.1, 9.45], 0.95, 4.3, 6.8)], two = [...row([1.35, 3.0, 4.65], 1.2, 8.0, 9.7), ...row([7.35, 8.85], 1.05, 8.0, 9.7)], small = [w(1.1, 1.5, 0.8, 2.75), w(6.55, 0.55, 0.9, 2.75), w(9.65, 0.55, 0.9, 2.75)], ar = [w(3.7, 2.1, 0.1, 3.0, 1.05), w(8.1, 1.8, 0.1, 2.9, 0.9)];
    f.wall(rect(0, L, 0, E), [...one, ...two, ...small, ...ar], ORANGE, 0, 0.2); [...one, ...two].forEach(h => { sash(f, h, {lights: 1, at: [0.72], trim: 'frame'}); f.dentils(h.t - h.w / 2, h.t + h.w / 2, h.y1 + 0.18, h.y1 + 0.34, 0.2, 0.55, 0.09, RED); for (const s of [-1, 1]) f.box(h.t + s * (h.w / 2 + 0.16) - 0.12, h.t + s * (h.w / 2 + 0.16) + 0.12, h.y1 + 0.13, h.y1 + 0.42, 0, 0.1, WHITE); });
    small.forEach(h => { sash(f, h, {lights: 1, at: [0.6]}); f.box(h.t - h.w / 2 - 0.15, h.t + h.w / 2 + 0.15, h.y1 + 0.13, h.y1 + 0.4, 0, 0.09, WHITE); });
    ar.forEach(h => { f.glaze(h, {frame: 'dark', depth: 0.2, lights: 4, transoms: [h.y1 - h.w / 2], bar: 0.1}); f.patch(h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, 0.17, 1.0, -0.1, DOOR); f.voussoirs(h, WHITE, 4, 0.02, 0.5, 0.09); f.hood(h, RED, 0.3, 0.05, 0.03); for (const s of [-1, 1]) f.box(h.t + s * (h.w / 2 + 0.17) - 0.15, h.t + s * (h.w / 2 + 0.17) + 0.15, 1.2, 1.75, 0, 0.09, WHITE); });
    for (const y of [3.35, 7.2, 7.45, 10.0]) f.box(0, L, y, y + 0.1, 0, 0.06, WHITE); f.box(0, L, 0, 0.5, 0, 0.07, PLINTH); f.box(5.86, 6.0, 0.5, E - 0.3, 0, 0.12, PLINTH); f.dentils(0, L, E - 0.62, E - 0.36, 0.3, 0.5, 0.14, RED); f.box(0, L, E - 0.32, E + 0.06, 0, 0.3, WHITE);
    const ma = mix(c0, c3, 0.62), mb = mix(c1, c2, 0.5), y = 14.6, eb = 10.6; roof(b, [at(c0, E), at(c1, E), at(mb, y), at(ma, y)], TILE); roof(b, [at(c3, eb), at(c2, eb), at(mb, y), at(ma, y)], TILE);
    const ge = new Front(b, c3, c0), gw = new Front(b, c1, c2), bk = new Front(b, c2, c3), gh = row([ge.len * 0.3, ge.len * 0.7], 1.0, 4.4, 6.3).concat(row([ge.len * 0.3, ge.len * 0.7], 1.0, 7.8, 9.6));
    ge.wall([[0, 0], [ge.len, 0], [ge.len, E], [ge.len * 0.38, y], [0, eb]], gh, ORANGE, 0, 0.17); gh.forEach(h => sash(ge, h, {sash: 'frame'})); gw.face([[0, 0], [gw.len, 0], [gw.len, eb], [gw.len / 2, y], [0, E]], [], 0, ORANGE); bk.patch(0, bk.len, 0, eb, 0, RED);
    // low rear wing
    block([[24.9, -4.15], [15.5, -7.4], [12.315, -1.912], [21.044, 1.652], [19.189, 4.458], [24.058, 6.445], [27.34, 1.038], [22.702, -0.855]], 7.5, RED, [[1.0, 2.9], [4.4, 6.4]], [2, 3, 4, 5, 6, 7]); }
}
