import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, planarPolygon, type Surface} from './worship-shell';
import {Front, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import {courtSkin} from './gratama-haga-parts';
import source from './stuyt-hilligaert-zuid-footprints.json';

/**
 * J. Stuyt's housing on the Vincent van Goghstraat, north side (1923; ordekaart orde 1, object 10726, eleven BAG panden).
 *
 * The street front is symmetric about a four-storey middle house: on either side three low houses of three storeys, each with a stair
 * risalit a metre forward (green door under a concrete slab, pairs of narrow lights under striped half-round panels, own hipped roof),
 * wide white three-light windows with a gabled white dormer over each column and iron balconies on the party lines. Taller corner
 * buildings close both ends. Two dark courses over the ground storey, a yellow zigzag under white eaves, orange-red pantiles.
 *
 * Outline, main roofs and court walls: 3DBAG LoD2.2 of the panden (stuyt-hilligaert-zuid-footprints.json, native metres x east, z south);
 * the front slopes and the risalits' roofs are laid by hand on the same heights. Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0)
 * rectified onto each wall line: TMX7316010203-002470_pano_0000_000268, _272, _276, _343, _347, _348 and
 * TMX7316010203-002115_pano_0000_006071, _6074. The court has no public view: plain windows, inferred.
 */
type Src = {surfaces: Surface[]; surfacePand: number[]; nativeRing: number[][]};
type P3 = [number, number, number];
type Row = readonly [number, number];
const src = source as unknown as Src;
const C = {brick: 'brick', arch: 'greyBrick', dark: 'blue', concrete: 'concrete', frame: 'frame', door: 'bronze', eaves: 'stone', cream: 'gold', zig: 'ochre', tile: 'red', flat: 'slate', rail: 'pink'} as const satisfies Record<string, Col>;

// street lines, viewer's left to right; every wall is given by its place along the line and its depth `o` before it
const S: [P2, P2] = [[7.75, 21.71], [117.32, 31.59]], W: [P2, P2] = [[-4.39, -7], [-6.58, 16.81]], E: [P2, P2] = [[131.96, 31.9], [133.74, 12.5]], CHAMFER: [P2, P2] = [[129.81, 33.71], [131.96, 31.9]];
/** A plan point as (along, before) a street line. */
const on = ([a, e]: [P2, P2], x: number, z: number): P2 => { const L = Math.hypot(e[0] - a[0], e[1] - a[1]), u = (e[0] - a[0]) / L, v = (e[1] - a[1]) / L; return [(x - a[0]) * u + (z - a[1]) * v, -(x - a[0]) * v + (z - a[1]) * u]; };
const back = ([a, e]: [P2, P2], t: number, o: number): P2 => { const L = Math.hypot(e[0] - a[0], e[1] - a[1]), u = (e[0] - a[0]) / L, v = (e[1] - a[1]) / L; return [a[0] + t * u - o * v, a[1] + t * v + o * u]; };

const LOW = 9.95, RIDGE = 12.25, STAIRS = [7.4, 22.2, 37, 73, 87.8, 102.6], HALF = 1.47;
const LROWS: Row[] = [[3.95, 5.55], [6.75, 8.35]], LGROUND: Row = [1.25, 2.8];
const h = (t: number, w: number, [y0, y1]: Row): Hole => ({t, w, y0, y1});

export function buildStuytHilligaertZuid(_w: number, _d: number, b: BuildingTools) {
  const pand = src.surfacePand, low = (p: number) => [2, 3, 4, 6, 7, 8].includes(p);
  const all = (s: Surface, test: (p: number[]) => boolean) => s.rings[0].every(test);
  const inS = (p: number[]) => { const [t, o] = on(S, p[0], p[2]); return o > -0.35 && t > -10.75 && t < 122.8; };
  const inW = (p: number[]) => { const [t, o] = on(W, p[0], p[2]); return o > -0.1 && t < 24; };
  const inE = (p: number[]) => { const [t, o] = on(E, p[0], p[2]); return o > -0.95 && t > -0.1; };
  const skip = (s: Surface, i: number) => {
    const p = pand[i], above = Math.min(...s.rings[0].map(q => q[1])) > 12.8;
    if (p === 5 && (above || s.type === 'RoofSurface' || all(s, q => on(S, q[0], q[2])[1] < -8.1))) return true;
    if (p === 9 && s.type === 'WallSurface' && (i === 481 || Math.min(...s.rings[0].map(q => q[1])) > 15.6)) return true;
    // front slopes laid by hand: the low houses, the west front, the north-east end, the flank over the first low house
    if (low(p) && (s.type === 'RoofSurface' || Math.min(...s.rings[0].map(q => q[1])) > 9.5) && all(s, q => on(S, q[0], q[2])[1] > -2.6)) return true;
    if (s.type === 'WallSurface') return [58, 60, 62, 63, 71, 72, 82, 84, 86, 87, 93, 246, 283, 447, 490].includes(i) || all(s, inS) || all(s, inW) || all(s, inE);
        return [30, 31, 32, 33, 35, 100, 506, 509, 510, 512, 518, 519, 521, 522, 537].includes(i);
  };
  const surfaces = src.surfaces.map((s, i): Surface => ({...s, rings: s.rings.map(r => (i === 106 ? r.filter(p => { const [t, o] = on(S, p[0], p[2]); return !(t < -8.5 && o > -4.9); }) : r).map(p => fix(p, s.type === 'RoofSurface', pand[i]))) as Surface['rings']}));
  const tilt = (s: Surface) => { const y = s.rings[0].map(p => p[1]); return Math.max(...y) - Math.min(...y); };
  addShell(b, {...src, surfaces}, {
    wall: C.brick, roof: C.flat, skip, roofFor: s => tilt(s) > 0.9 ? C.tile : C.flat,
    wallFor: s => Math.min(...s.rings[0].map(p => p[1])) > 11.6 ? C.tile : C.brick,
  });
  const f = new Front(b, ...S);
  lowHouses(b, f, -1, 45.07, [7.4, 22.2, 37], [2.75, 11.7, 17.9, 26.5, 32.7, 41.3], [-0.35, 44.05], [14.8, 29.6]);
  lowHouses(b, f, 64.94, 110.95, [73, 87.8, 102.6], [68.7, 77.3, 83.5, 92.1, 98.3, 106.9], [65.95, 109.95], [80.4, 95.2]);
  middle(b, f);
  southEast(b, f);
  eastFront(b);
  southWest(b, f);
  westFront(b);
  court(b, surfaces, skip);
}

/** 3DBAG roof points tidied: straight inner edges behind the hand-laid slopes, level eaves elsewhere. */
function fix(p: number[], isRoof: boolean, pand: number): P3 {
  const q: P3 = [p[0], p[1] < 0.35 ? 0 : p[1], p[2]]; if (!isRoof) return q;
  const [t, o] = on(S, p[0], p[2]), [tw, ow] = on(W, p[0], p[2]), [te, oe] = on(E, p[0], p[2]);
  const to = (l: [P2, P2], u: number, v: number, y: number): P3 => { const k = back(l, u, v); return [k[0], y, k[1]]; };
  if ([2, 3, 4, 6, 7, 8].includes(pand)) return o > -2.12 && p[1] > 11.9 ? to(S, t, -2.12, RIDGE) : q;
  if (pand === 0) return ow > -2.2 && p[1] > 15 ? to(W, tw, -2.2, p[1]) : q;
  if (pand === 1) {
    if (o > 1.1) return to(S, t, 0.97, 13);
    if (o > 0.8) return [p[0], 13, p[2]];
    if (tw > 14.5 && tw < 20.3 && ow > 0.2) return to(W, tw, Math.min(ow, 0.45), 12.7);
    if ((tw > 20 && ow > -0.2) || (o > 0.2 && t < -5) || (p[1] < 12.4 && tw > 20)) return [p[0], 12.4, p[2]];
  }
  if (pand === 9 && te > 2.4 && te < 7.2 && oe > -0.4 && p[1] > 14.9) return to(E, te, -1.4, p[1]);
  if (pand === 9 && (o > 0.6 || (oe > -0.15 && te < 13.6) || (t > 122 && p[1] < 15 && oe > -0.6))) return [p[0], 14.15, p[2]];
  return q;
}

// ---- parts ---------------------------------------------------------------------------------------------------------------------------
type Kind = 3 | 2 | 1 | 'sash' | 'french';
/** White wooden window with its brick sill: three lights with a cross bar in the middle one, or fewer. */
function win(f: Front, q: Hole, o = 0, kind: Kind = q.w > 1.7 ? 3 : q.w > 1.2 ? 2 : 'sash') {
  const d = 0.13, z = o - d + 0.07, a = q.t - q.w / 2, e = q.t + q.w / 2, mid = q.y0 + (q.y1 - q.y0) * 0.52;
  f.glaze(q, {frame: C.frame, depth: d, lights: kind === 'french' ? 3 : kind === 'sash' ? 1 : kind, bar: q.w < 0.8 ? 0.09 : 0.12}, o);
  if (kind === 3) f.patch(q.t - q.w * 0.16, q.t + q.w * 0.16, mid - 0.04, mid + 0.04, z + 0.01, C.frame);
  if (kind === 'sash') f.patch(a + 0.05, e - 0.05, mid - 0.045, mid + 0.045, z + 0.01, C.frame);
  if (kind === 'french') f.patch(a + 0.05, e - 0.05, q.y0 + 0.1, q.y0 + 0.65, z + 0.01, C.frame);
  else f.box(a - 0.05, e + 0.05, q.y0 - 0.1, q.y0, o, o + 0.09, C.arch);
}
/** The half-round panel over stair lights: cream and pale stripes in a ring of upright bricks. */
function fan(f: Front, t: number, y: number, w: number, o: number, rise = w / 2) {
  const n = 10, ring = (k: number): P2[] => Array.from({length: n + 1}, (_, i): P2 => { const g = Math.PI * i / n; return [t + Math.cos(g) * (w / 2 + k), y + Math.sin(g) * (rise + k)]; });
  const inner = ring(0), outer = ring(0.17);
  for (let i = 0; i < n; i++) f.quad([inner[i][0], inner[i][1], o + 0.045], [outer[i][0], outer[i][1], o + 0.045], [outer[i + 1][0], outer[i + 1][1], o + 0.045], [inner[i + 1][0], inner[i + 1][1], o + 0.045], C.arch);
  f.slab(inner, o, o + 0.05, C.cream);
  const m = Math.max(2, Math.round(w / 0.3)), p = w / m;
  for (let k = 0; k < m; k++) { const u = -w / 2 + (k + 0.28) * p, v = u + p * 0.44, top = (x: number) => rise * Math.sqrt(Math.max(0, 1 - (2 * x / w) ** 2)); f.tris([[t + u, y, o + 0.09], [t + v, y, o + 0.09], [t + v, y + top(v), o + 0.09], [t + u, y, o + 0.09], [t + v, y + top(v), o + 0.09], [t + u, y + top(u), o + 0.09]], C.eaves); }
}
/** Yellow brick zigzag; more rows make the corner buildings' lattice. */
function zig(f: Front, t0: number, t1: number, y0: number, y1: number, o: number, rows = 1) {
  const n = Math.max(2, Math.round((t1 - t0) / 0.62) * 2), p = (t1 - t0) / n, k = 0.065, H = (y1 - y0) / rows, z = o + 0.05;
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const up = (i + r) % 2 === 0, a = t0 + i * p, e = a + p - (i % 6 === 5 ? 0.01 : 0), ya = y0 + r * H + (up ? 0 : H), ye = y0 + r * H + (up ? H : 0);
    f.quad([a, ya - k, z], [e, ye - k, z], [e, ye + k, z], [a, ya + k, z], C.zig);
  }
  for (const y of [y0 - 0.1, y1 + 0.06]) f.patch(t0, t1, y, y + 0.05, z, C.zig);
}
/** A return wall between two depths of a front. `side` 1 looks to the viewer's right. */
function cheek(f: Front, t: number, o0: number, o1: number, y0: number, y1: number, side: 1 | -1, c: Col = C.brick) {
  if (side > 0) f.quad([t, y0, o1], [t, y0, o0], [t, y1, o0], [t, y1, o1], c); else f.quad([t, y0, o0], [t, y0, o1], [t, y1, o1], [t, y1, o0], c);
}
/** The two dark courses over the ground storey and those of the plinth, with gaps for doors and slabs. */
function courses(f: Front, t0: number, t1: number, o: number, gaps: [number, number][] = [], high = true) {
  const run = (y0: number, y1: number, out: number, cut: [number, number][]) => { let a = t0; for (const [u, v] of [...cut.filter(g => g[1] > t0 && g[0] < t1).sort((p, q) => p[0] - q[0]), [t1, t1] as [number, number]]) { if (u - a > 0.05) f.box(a, Math.min(u, t1), y0, y1, o, o + out, C.dark); a = Math.max(a, v); } };
  run(0, 0.28, 0.05, gaps); run(0.92, 1.02, 0.045, gaps); if (high) { run(3.02, 3.14, 0.045, []); run(3.4, 3.52, 0.045, []); }
}
/** White eaves box over a wall with its rafter ends; `y` is the wall's top. */
function eaves(f: Front, t0: number, t1: number, y: number, o: number, out = 0.48, ends = true) {
  f.prism(rect(t0, t1, y - 0.2, y + 0.03), o - 0.02, o + out, C.eaves);
  if (ends) for (let n = Math.max(1, Math.round((t1 - t0) / 0.85)), k = 0; k < n; k++) { const t = t0 + (t1 - t0) * (k + 0.5) / n; f.box(t - 0.045, t + 0.045, y - 0.32, y - 0.2, o, o + out - 0.1, C.eaves); }
}
const slope = (b: BuildingTools, f: Front, p: P3[]) => roof(b, p.map(([t, y, o]): P3 => { const q = f.at(t, o); return [q[0], y, q[1]]; }), C.tile);
/** Hipped roof on eaves: front depth `o`, its eaves running back to `bk` and its ridge to `rb`. */
function hip(b: BuildingTools, f: Front, t0: number, t1: number, y: number, top: number, o: number, bk: number, rb = bk) {
  const c = (t0 + t1) / 2, r = o - (t1 - t0) / 2 * 0.85;
  slope(b, f, [[t0, y, o], [t1, y, o], [c, top, r]]); slope(b, f, [[t1, y, o], [t1, y, bk], [c, top, rb], [c, top, r]]); slope(b, f, [[t0, y, bk], [t0, y, o], [c, top, r], [c, top, rb]]); slope(b, f, [[t0, y, bk], [t1, y, bk], [c, top, rb]]);
}
/** White gabled dormer with its hoist beam, standing in a slope of 46 degrees that starts at `y`. */
function dormer(b: BuildingTools, f: Front, t: number, y: number, o = -0.35) {
  const w = 0.66, y0 = y + 0.15, y1 = y + 0.95, top = y + 1.95, bk = o - 1.75;
  f.prism([[t - w, y0], [t + w, y0], [t + w, y1], [t, top - 0.25], [t - w, y1]], bk, o, C.frame);
  f.slab([[t - 0.5, y0 + 0.32], [t + 0.5, y0 + 0.32], [t + 0.5, y1], [t + 0.24, y1 + 0.36], [t - 0.24, y1 + 0.36], [t - 0.5, y1]], o, o + 0.055, 'glass');
  for (const s of [-1, 1]) f.box(t + s * 0.17 - 0.035, t + s * 0.17 + 0.035, y0 + 0.32, y1 + 0.36, o, o + 0.11, C.frame);
  const e: P2 = [1.12, y1 - 0.32];
  for (const s of [-1, 1]) {
    const line: P2[] = [[t + s * e[0], e[1] - 0.1], [t, top - 0.1], [t, top - 0.26], [t + s * (e[0] - 0.02), e[1] - 0.26]];
    f.prism(s < 0 ? [...line].reverse() : line, o - 0.02, o + 0.3, C.frame);
    slope(b, f, [[t, top + 0.02, o + 0.32], [t + s * (e[0] + 0.03), e[1] + 0.02, o + 0.32], [t + s * (e[0] + 0.03), e[1] + 0.02, bk + 0.6], [t, top + 0.02, bk - 0.2]]);
  }
  f.box(t - 0.07, t + 0.07, top - 0.3, top - 0.08, o, o + 0.85, C.frame);
}
/** Iron balcony on a concrete slab. */
function balcony(f: Front, t: number, w: number, y: number, o: number, out = 0.85) {
  f.prism(rect(t - w / 2, t + w / 2, y - 0.18, y), o, o + out, C.concrete); for (const s of [-1, 1]) f.run([[o, y - 0.5], [o + 0.12, y - 0.5], [o + out * 0.6, y - 0.18], [o, y - 0.18]], t + s * (w / 2 - 0.35) - 0.09, t + s * (w / 2 - 0.35) + 0.09, C.concrete);
  const top = y + 0.95, z = o + out - 0.06;
  f.box(t - w / 2, t + w / 2, top - 0.05, top, z - 0.05, z, C.rail); f.box(t - w / 2, t + w / 2, y + 0.1, y + 0.14, z - 0.045, z, C.rail);
  for (let n = Math.round(w / 0.16), k = 0; k <= n; k++) { const x = t - w / 2 + 0.02 + (w - 0.04) * k / n; f.patch(x - 0.016, x + 0.016, y, top, z - 0.02, C.rail); f.quad([x + 0.016, y, z - 0.03], [x - 0.016, y, z - 0.03], [x - 0.016, top, z - 0.03], [x + 0.016, top, z - 0.03], C.rail); }
  for (const s of [-1, 1]) { const x = t + s * (w / 2 - 0.03); f.box(x - 0.025, x + 0.025, top - 0.05, top, o, z, C.rail); for (let k = 0; k < 5; k++) { const u = o + (z - o) * (k + 0.3) / 5; f.box(x - 0.012, x + 0.012, y, top, u - 0.012, u + 0.012, C.rail); } }
}
/** Dark green door with a transom, white frame. */
function door(f: Front, t: number, w: number, top: number, o: number, transom = true, jamb: Col = C.frame): Hole {
  const q = h(t, w, [0.06, top]), z = o - 0.2, y = transom ? top - 0.42 : top;
  f.face(rect(t - w / 2, t + w / 2, 0.06, y), [], z, C.door); f.surround(q, jamb, 0.09, 0.05, o);
  if (transom) { f.box(t - w / 2, t + w / 2, y, top, z - 0.02, z + 0.03, 'glass'); f.box(t - w / 2, t + w / 2, y - 0.04, y + 0.05, z, z + 0.08, C.frame); }
  for (const v of [0.75, 1.35]) f.box(t - w * 0.33, t + w * 0.33, v, v + 0.05, z, z + 0.05, C.dark);
  return q;
}
const pipe = (f: Front, t: number, top: number, o: number) => f.box(t - 0.05, t + 0.05, 0, top, o + 0.04, o + 0.14, C.eaves);

// ---- the low houses --------------------------------------------------------------------------------------------------------------------
/** Entrance under a concrete slab: door between white frames with the letterbox panels. */
function porch(f: Front, c: number, o: number): Hole {
  const q = h(c, 2.06, [0.06, 2.66]), z = o - 0.12;
  f.face(rect(c - 1.03, c + 1.03, 0.06, 2.66), [], z, C.frame); f.box(c - 0.48, c + 0.48, 0.1, 2.5, z, z + 0.05, C.door); for (const y of [0.75, 1.35, 1.95]) f.box(c - 0.42, c + 0.42, y, y + 0.05, z + 0.05, z + 0.105, C.dark);
  for (const s of [-1, 1]) { f.box(c + s * 0.77 - 0.17, c + s * 0.77 + 0.17, 0.85, 1.85, z, z + 0.05, C.dark); f.box(c + s * 1.0 - 0.06, c + s * 1.0 + 0.06, 0.06, 2.66, z, o + 0.03, C.frame); f.box(c + s * 0.77 - 0.24, c + s * 0.77 + 0.24, 0.06, 0.55, z, z + 0.07, C.brick); }
  f.box(c - 1.3, c + 1.3, 2.68, 2.98, o, o + 0.14, C.concrete);
  return q;
}
/** A stair risalit with pairs of narrow lights in `rows`, its attic lights and hipped roof. */
function risalit(b: BuildingTools, f: Front, c: number, o0: number, o: number, rows: Row[], top: number, bk: number, ridge: number) {
  const lights = rows.flatMap(r => [-0.53, 0.53].map(s => h(c + s, 0.68, r))), attic = [-0.53, 0.53].map(s => h(c + s, 0.58, [top - 0.98, top - 0.42]));
  f.wall(rect(c - HALF, c + HALF, 0, top), [porch(f, c, o), ...lights, ...attic], C.brick, o, 0.2);
  for (const q of lights) win(f, q, o, 1); for (const q of attic) win(f, q, o, 1);
  for (const r of rows) fan(f, c, r[1] + 0.12, 1.66, o, 0.78);
  for (const s of [-1, 1] as const) cheek(f, c + s * HALF, Math.min(o0, bk), o, 0, top, s);
  courses(f, c - HALF, c + HALF, o, [[c - 1.15, c + 1.15]]);
  f.box(c - HALF - 0.02, c + HALF + 0.02, top - 1.28, top - 1.14, o, o + 0.06, C.zig);
  for (const [u, v] of [[-HALF, -0.95], [-0.13, 0.13], [0.95, HALF]]) for (let k = 0; k < 3; k++) f.patch(c + u + 0.03, c + v - 0.03, top - 0.95 + k * 0.2, top - 0.88 + k * 0.2, o + 0.05, C.zig);
  f.prism(rect(c - HALF - 0.42, c + HALF + 0.42, top - 0.02, top + 0.2), bk, o + 0.44, C.eaves); for (const s of [-1.3, -0.65, 0, 0.65, 1.3]) f.box(c + s - 0.05, c + s + 0.05, top - 0.17, top - 0.02, o, o + 0.34, C.dark);
  hip(b, f, c - HALF - 0.44, c + HALF + 0.44, top + 0.2, ridge, o + 0.46, bk, -2.3);
}
function lowHouses(b: BuildingTools, f: Front, t0: number, t1: number, stairs: number[], mains: number[], narrow: number[], balconies: number[]) {
  const cuts = [t0, ...stairs.flatMap(c => [c - HALF, c + HALF]), t1];
  const wide = [LGROUND, ...LROWS].flatMap(r => mains.map(t => h(t, 1.98, r))), slim = [LGROUND, ...LROWS].flatMap(r => narrow.map(t => h(t, 1.0, r)));
  const doors = LROWS.flatMap(r => balconies.map(t => h(t, 1.5, [r[0] - 0.02, r[1]]))), under = balconies.map(t => h(t, 1.1, LGROUND));
  const holes = [...wide, ...slim, ...doors, ...under];
  for (let i = 0; i < cuts.length; i += 2) {
    const [a, e] = [cuts[i], cuts[i + 1]];
    f.wall(rect(a, e, 0, LOW), holes.filter(q => q.t > a && q.t < e), C.brick, 0, 0.2); courses(f, a, e, 0); zig(f, a + 0.05, e - 0.05, 8.85, 9.3, 0); eaves(f, a, e, LOW, 0);
    slope(b, f, [[a, LOW + 0.03, 0.5], [e, LOW + 0.03, 0.5], [e, RIDGE, -2.12], [a, RIDGE, -2.12]]);
    if (i > 0) pipe(f, a + 0.14, LOW - 0.2, 0); if (i + 2 < cuts.length) for (const y of [3.75, 6.4]) f.disc(e - 0.45, y, 0.1, 0.05, C.dark, 8);
  }
  for (const c of stairs) { slope(b, f, [[c - HALF, 11.2, -0.9], [c + HALF, 11.2, -0.9], [c + HALF, RIDGE, -2.12], [c - HALF, RIDGE, -2.12]]); risalit(b, f, c, 0, 1, [[3.6, 5.0], [6.5, 7.9]], 11.05, -1.2, 12.3); }
  for (const q of wide) win(f, q); for (const q of slim) win(f, q); for (const q of under) win(f, q, 0, 'sash'); for (const q of doors) win(f, q, 0, 'french');
  for (const t of balconies) for (const r of LROWS) balcony(f, t, 2.6, r[0] - 0.1, 0);
  for (const t of mains) dormer(b, f, t, LOW);
  const stack = t0 < 0 ? 42.9 : 67.3; f.prism(rect(stack - 0.3, stack + 0.3, 11.6, 14), -3.1, -2.2, C.brick); f.prism(rect(stack - 0.34, stack + 0.34, 14, 14.12), -3.14, -2.16, C.dark);
}

// ---- the middle house --------------------------------------------------------------------------------------------------------------------
const MROWS: Row[] = [[4.1, 5.8], [7.15, 8.85], [10.2, 11.9]], CROWS: Row[] = [[3.9, 5.5], [6.85, 8.5], [9.7, 11.35]];
/** White dormer under a hipped tiled cap. */
function capped(b: BuildingTools, f: Front, t: number, y: number, o: number) {
  f.prism(rect(t - 0.75, t + 0.75, y, y + 1.1), o - 2.2, o, C.frame);
  for (const s of [-1, 1]) f.box(t + s * 0.33 - 0.27, t + s * 0.33 + 0.27, y + 0.35, y + 0.95, o, o + 0.055, 'glass');
  f.prism(rect(t - 0.95, t + 0.95, y + 1.1, y + 1.2), o - 2.2, o + 0.25, C.frame); hip(b, f, t - 1.0, t + 1.0, y + 1.2, y + 1.75, o + 0.3, o - 2.6);
  f.box(t - 0.06, t + 0.06, y + 1.45, y + 1.62, o - 0.6, o + 0.75, C.frame);
}
function middle(b: BuildingTools, f: Front) {
  const T0 = 45.07, T1 = 64.94, A = 51.57, Z = 58.39, o = 1.02, q0 = 0.37, top = 13, foot = 3.05;
  for (const s of [1, -1] as const) {
    // the wing runs from the corner (its ground storey cut off at 45 degrees round a second door) to the recessed middle
    const corner = s > 0 ? T0 : T1, inner = s > 0 ? A : Z, at = (d: number) => corner + s * d, span = (p: number, q: number): [number, number] => p < q ? [p, q] : [q, p];
    const main = at(3.75), slit = at(0.92), ground = h(main, 2.2, [1.15, 2.85]), d = door(f, at(1.74), 0.92, 2.62, o), ups = MROWS.map(r => h(main, 2.2, r)), small = MROWS.map(r => h(slit, 0.82, [r[0] + 0.75, r[1] - 0.05]));
    f.wall(rect(...span(at(1.02), inner), 0, foot), [ground, d], C.brick, o, 0.22); f.wall(rect(...span(corner, inner), foot, top), [...ups, ...small], C.brick, o, 0.2);
    for (const q of [ground, ...ups]) win(f, q, o, 3); for (const q of small) win(f, q, o, 1); for (const q of small.slice(0, 2)) fan(f, slit, q.y1 + 0.1, 0.9, o, 0.48);
    const p0 = f.at(corner, 0), p1 = f.at(at(1.02), o), g = s > 0 ? new Front(b, p0, p1) : new Front(b, p1, p0), gd = door(g, g.len / 2, 0.84, 2.55, 0, true, C.eaves);
    g.wall(rect(0, g.len, 0, foot), [gd], C.brick, 0, 0.2);
    // the stone corbel that carries the square corner over the cut one, stepped to a small gable on the outer side
    f.tris(s > 0 ? [[corner, foot, 0], [at(1.02), foot, o], [corner, foot, o]] : [[corner, foot, 0], [corner, foot, o], [at(1.02), foot, o]], C.concrete);
    f.prism(s > 0 ? [[corner - 0.02, foot], [at(1.1), foot], [at(0.75), foot + 0.3], [at(0.45), foot + 0.65], [corner - 0.02, foot + 0.9]] : [[at(1.1), foot], [corner + 0.02, foot], [corner + 0.02, foot + 0.9], [at(0.45), foot + 0.65], [at(0.75), foot + 0.3]], o, o + 0.1, C.concrete);
    cheek(f, corner, 0, o, foot, top, s > 0 ? -1 : 1); cheek(f, corner, -8.35, 0, 0, top, s > 0 ? -1 : 1); const side = (y0: number, y1: number, u: number, v: number) => f.box(...span(corner, corner - s * 0.1), y0, y1, u, v, C.concrete);
    side(foot, foot + 0.3, 0.02, o + 0.1); side(foot + 0.3, foot + 0.6, 0.35, o + 0.1); side(foot + 0.6, foot + 0.9, 0.68, o + 0.1);
    cheek(f, inner, q0, o, 0, top, s);
    courses(f, ...span(at(1.02), inner), o, [span(at(1.2), at(2.28))]); zig(f, ...span(at(0.05), inner - s * 0.05), 12.15, 12.6, o); pipe(f, inner - s * 0.15 + s * 0.3, top - 0.2, q0);
    // eaves round the corner
    f.prism(rect(...span(corner - s * 0.45, inner + s * 0.45), top - 0.2, top + 0.03), -0.5, o + 0.48, C.eaves); for (let k = 0; k < 8; k++) { const t = at(0.3 + k * 0.84); f.box(t - 0.045, t + 0.045, top - 0.32, top - 0.2, o, o + 0.36, C.eaves); }
    const [u, v] = span(corner - s * 0.47, inner + s * 0.3), c = (u + v) / 2; hip(b, f, u, v, top + 0.06, 17.2, o + 0.5, -7.2);
    slope(b, f, [[u, top + 0.06, -7.2], [c, 17.2, -7.2], [u, top + 0.06, -8.4]]); slope(b, f, [[v, top + 0.06, -7.2], [c, 17.2, -7.2], [v, top + 0.06, -8.4]]); slope(b, f, [[u, top + 0.06, -8.4], [v, top + 0.06, -8.4], [c, 17.2, -7.2]]);
    const k = f.at(c, o + 0.5 - (v - u) / 2 * 0.85); finial(b, [k[0], 17.2, k[1]]); capped(b, f, main - s * 0.4, top + 0.5, o - 0.3);
  }
  const ground = [h(53.9, 2.0, [1.15, 2.75]), h(56.7, 2.0, [1.15, 2.75])], d = door(f, 52.25, 0.9, 2.55, q0), ups = CROWS.flatMap(r => [52.75, 54.98, 57.2].map(t => h(t, 1.16, r)));
  f.wall(rect(A, Z, 0, top - 0.1), [...ground, d, ...ups], C.brick, q0, 0.2); for (const q of ground) win(f, q, q0, 3); for (const q of ups) win(f, q, q0, 'sash');
  courses(f, A, Z, q0, [[51.7, 52.8]]); zig(f, A + 0.05, Z - 0.05, 11.85, 12.3, q0); eaves(f, A + 0.45, Z - 0.45, top - 0.1, q0); capped(b, f, 54.98, top + 0.4, q0 - 0.4);
  slope(b, f, [[A, top - 0.07, q0 + 0.5], [Z, top - 0.07, q0 + 0.5], [Z + 1.2, 15.4, -1.8], [A - 1.2, 15.4, -1.8]]); const flat = (t0: number, t1: number, o0: number, o1: number, y: number) => roof(b, ([[t0, o1], [t1, o1], [t1, o0], [t0, o0]] as P2[]).map(([t, u]): P3 => { const p = f.at(t, u); return [p[0], y, p[1]]; }), C.flat);
  flat(A - 1.2, Z + 1.2, -8.35, -1.8, 15.4); flat(55, T1, -9.35, -8.2, 13.3); f.quad([60, 13.2, -8.34], [55, 13.2, -8.34], [55, 15.4, -8.34], [60, 15.4, -8.34], C.brick);
  // the court side: the wing's back wall, the deeper eastern part and its low outhouse
  const wall = (t1: number, t0: number, d: number, y0: number, y1: number, win = true) => { const g = new Front(b, f.at(t1, d), f.at(t0, d)); g.patch(0, g.len, y0, y1, 0, C.brick); if (win) columns(g, y0, y1); };
  wall(50.38, T0, -8.35, 0, 13.05); wall(55, 50.38, -8.35, 0, 15.4); wall(T1, 55, -9.35, 0, 13.3); cheek(f, 55, -9.35, -8.35, 0, 13.3, -1); cheek(f, T1, -9.35, -8.35, 0, 13.3, 1);
  flat(55.2, T1, -11.15, -9.35, 2.95); wall(T1, 55.2, -11.15, 0, 2.95, false); cheek(f, 55.2, -11.15, -9.35, 0, 2.95, -1); cheek(f, T1, -11.15, -9.35, 0, 2.95, 1); f.prism(rect(A + 1.6, A + 2.5, 15.3, 17.1), -4, -3.2, C.brick);
}

// ---- the two corner buildings ------------------------------------------------------------------------------------------------------------
const EROWS: Row[] = [[4.0, 5.7], [7.0, 8.7], [9.9, 11.6]], EAVE = 14.15;
/** A corner building's flat front: windows by storey, strip lights in the lattice frieze, a concrete band over shop windows. */
function tall(f: Front, t0: number, t1: number, o: number, top: number, rows: Row[], cols: [number, number][], ground: [number, number, number][], doors: Hole[], frieze: number, strips: [number, number][], shop = false) {
  const ups = rows.flatMap(r => cols.map(([t, w]) => h(t, w, r))), low = ground.map(([t, w, y0]) => h(t, w, [y0, 2.88])), slits = strips.map(([t, w]) => h(t, w, [top - 0.95, top - 0.45]));
  f.wall(rect(t0, t1, 0, top), [...ups, ...low, ...doors, ...slits], C.brick, o, 0.2);
  for (const q of [...ups, ...low]) win(f, q, o); for (const q of slits) win(f, q, o, q.w > 1 ? 2 : 1);
  courses(f, t0, t1, o, doors.map(q => [q.t - q.w / 2 - 0.1, q.t + q.w / 2 + 0.1]), !shop); if (shop) f.box(t0, t1, 3.05, 3.5, o, o + 0.08, C.concrete);
  const edges = [t0 + 0.04, ...[...slits].sort((p, q) => p.t - q.t).flatMap(q => [q.t - q.w / 2 - 0.12, q.t + q.w / 2 + 0.12]), t1 - 0.04], y1 = slits.length ? top - 1.15 : top - 0.4;
  zig(f, t0 + 0.04, t1 - 0.04, y1 - frieze, y1, o, Math.round(frieze / 0.4)); if (slits.length) for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.2) for (let k = 0; k < 3; k++) f.patch(edges[i], edges[i + 1], top - 0.92 + k * 0.18, top - 0.87 + k * 0.18, o + 0.05, C.zig);
}
/** Dark spike on the point of a roof. */
function finial(b: BuildingTools, [x, y, z]: P3) { b.add(new T.CylinderGeometry(0.035, 0.07, 0.75, 5).translate(x, y + 0.3, z), C.dark); b.add(new T.OctahedronGeometry(0.13).translate(x, y + 0.5, z), C.dark); }
/** Stair tower of the eastern corner: single lights under cream panels, two green doors under a deep concrete band. */
function tower(b: BuildingTools, f: Front, t0: number, t1: number, o0: number, o: number) {
  const c = (t0 + t1) / 2, top = 15.45, rows: Row[] = [[4.65, 6.0], [7.75, 9.1], [10.85, 12.2]], ups = rows.map(r => h(c, 1.02, r)), attic = h(c, 0.95, [13.85, 14.85]), dd = [-0.68, 0.68].map(s => door(f, c + s, 0.95, 2.72, o));
  f.wall(rect(t0, t1, 0, top), [...ups, attic, ...dd], C.brick, o, 0.24); for (const q of [...ups, attic]) win(f, q, o, 1); for (const q of ups) fan(f, c, q.y1 + 0.1, 1.05, o, 0.5);
  cheek(f, t0, -1.5, o, 0, top, -1); cheek(f, t1, -1.5, o, 0, top, 1); f.box(t0 - 0.06, t1 + 0.06, 2.95, 3.5, o0, o + 0.4, C.concrete);
  courses(f, t0, t1, o, [[c - 1.3, c + 1.3]], false); f.box(t0, t1, 13.4, 13.52, o, o + 0.05, C.zig);
  f.prism(rect(t0 - 0.45, t1 + 0.45, top - 0.02, top + 0.2), -1.6, o + 0.46, C.eaves); for (let k = 0; k < 5; k++) f.box(t0 + 0.2 + k * (t1 - t0 - 0.4) / 4 - 0.05, t0 + 0.2 + k * (t1 - t0 - 0.4) / 4 + 0.05, top - 0.17, top - 0.02, o, o + 0.36, C.dark);
  hip(b, f, t0 - 0.47, t1 + 0.47, top + 0.2, 17.1, o + 0.48, -1.8); const k = f.at(c, o + 0.48 - (t1 - t0 + 0.94) / 2 * 0.85); finial(b, [k[0], 17.1, k[1]]);
}
function southEast(b: BuildingTools, f: Front) {
  const o = 0.99, a = 110.95, p = 115.86, q = 119.03, z = 122.65;
  cheek(f, a, 0, o, 0, EAVE, -1); cheek(f, a, -1.95, 0, LOW, EAVE, -1);
  tall(f, a, p, o, EAVE, EROWS, [[113.3, 2.3]], [[113.3, 2.3, 1.1]], [], 0.8, [[113.3, 1.9]]); f.prism(rect(a - 0.45, p, EAVE - 0.2, EAVE + 0.03), -0.6, o + 0.48, C.eaves); slope(b, f, [[a - 0.47, EAVE + 0.04, o + 0.5], [p, EAVE + 0.04, o + 0.5], [p, EAVE + 0.45, o], [a, EAVE + 0.45, o]]);
  tower(b, f, p, q, o, 1.69);
  tall(f, q, z, o, EAVE, EROWS, [[120.75, 1.35]], [[120.85, 2.5, 0.85]], [], 0.8, [[120.75, 1.3]], true); eaves(f, q, z, EAVE, o);
  const g = new Front(b, ...CHAMFER), L = g.len, d = door(g, L / 2, 1.1, 2.85, 0);
  tall(g, 0, L, 0, EAVE, EROWS, [[L / 2, 1.45]], [], [d], 0.8, [[L / 2, 1.2]]); eaves(g, 0, L, EAVE, 0);
  corner(b, [f.at(z, o), f.at(z, o + 0.48), g.at(0, 0.48)], EAVE); const e = new Front(b, ...E); corner(b, [g.at(L), g.at(L, 0.48), e.at(0, 0.48)], EAVE);
  // the pyramid over the corner, from the eaves of its three fronts up to one finial
  const ring: P3[] = [[f, p, 1.49, 14.19], [f, z, 1.49, 14.19], [g, 0, 0.5, 14.19], [g, L, 0.5, 14.19], [e, 0, 0.5, 14.19], [e, 4.2, 0.5, 14.19], [e, 6.6, -1.2, 15.6]].map(([k, t, d, y]): P3 => { const u = (k as Front).at(t as number, d as number); return [u[0], y as number, u[1]]; });
  ring.push([126, 15.6, 24.9], [122.6, 15.6, 26.2]); const tip: P3 = [127.4, 18.2, 28.6]; ring.forEach((u, k) => roof(b, [u, ring[(k + 1) % ring.length], tip], C.tile)); finial(b, tip);
  pipe(f, a + 0.2, LOW, o); pipe(f, q + 0.15, EAVE - 0.2, o);
}
/** The wedge of an eaves box between two fronts that meet at an open angle. */
function corner(b: BuildingTools, ring: P2[], top: number) {
  const at = (y: number, r: P2[]) => { const g = planarPolygon([r.map(p => [p[0], y, p[1]])]); if (g) b.add(g, C.eaves); };
  const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), up = area < 0 ? ring : [...ring].reverse();
  at(top + 0.03, up); at(top - 0.2, [...up].reverse()); new Front(b, ring[1], ring[2]).patch(0, Math.hypot(ring[1][0] - ring[2][0], ring[1][1] - ring[2][1]), top - 0.2, top + 0.03, 0, C.eaves);
}
function eastFront(b: BuildingTools) {
  const f = new Front(b, ...E), p = 3.6, q = 6.76, z = 13.05, L = f.len;
  tall(f, 0, p, 0, EAVE, EROWS, [[1.9, 1.4]], [[1.8, 2.5, 0.85]], [], 0.8, [[1.9, 1.3]], true); eaves(f, 0, p, EAVE, 0);
  tower(b, f, p, q, 0, 0.7);
  tall(f, q, z, 0, EAVE, EROWS, [[8.75, 2.3], [11.75, 1.05]], [[8.75, 2.3, 1.1], [11.75, 1.05, 1.1]], [], 0.8, [[8.75, 1.9], [11.75, 0.9]]); eaves(f, q, z, EAVE, 0); pipe(f, q + 0.15, EAVE - 0.2, 0);
  // the last house: a canted bay with a balcony on it, a stair with paired lights
  const o = -0.77, top = 12.9, c = 15.5, rows: Row[] = [[4.0, 5.6], [6.9, 8.5]], st = 18.4, y = 9.75;
  cheek(f, z, -2.8, 0, 0, EAVE, 1);
  const pairs = [[3.6, 4.9], [6.6, 7.9], [9.5, 10.8]].flatMap(r => [-0.45, 0.45].map(s => h(st + s, 0.62, r as unknown as Row))), french = h(c, 2.3, [y + 0.12, 11.9]), attic = [-0.45, 0.45].map(s => h(st + s, 0.52, [12.0, 12.45]));
  const d = door(f, st, 1.0, 2.55, o); f.wall(rect(z, L, 0, top), [...pairs, french, ...attic, d], C.brick, o, 0.2); for (const g of [...pairs, ...attic]) win(f, g, o, 1); win(f, french, o, 'french');
  for (const r of [4.9, 7.9]) fan(f, st, r + 0.12, 1.5, o, 0.7); f.box(st - 0.95, st + 0.9, 2.75, 3.05, o, o + 0.12, C.concrete); courses(f, 17.15, L, o, [[st - 0.6, st + 0.6]]); zig(f, z + 0.05, c - 1.3, 12.0, 12.45, o); eaves(f, z, L, top, o, 0.45);
  const plan: P2[] = [[13.95, o], [14.72, 0], [16.26, 0], [17.08, o]];
  for (let i = 1; i < 4; i++) { const g = new Front(b, f.at(...plan[i - 1]), f.at(...plan[i])), w = i === 2 ? 1.05 : 0.6, hs = [[1.2, 2.85] as Row, ...rows].map(r => h(g.len / 2, w, r)); g.wall(rect(0, g.len, 0, y), hs, C.brick, 0, 0.16); hs.forEach(u => win(g, u, 0, i === 2 ? 'sash' : 1)); courses(g, 0, g.len, 0); }
  f.prism(rect(13.85, 17.18, y, y + 0.14), o, 0.12, C.concrete); rails(f, 13.95, 17.08, y + 0.14, o, 0.02);
  slope(b, f, [[z, top + 0.03, o + 0.47], [L, top + 0.03, o + 0.47], [L, 15.8, -2.75], [z, 15.8, -2.75]]); capped(b, f, 15.5, top + 0.35, o - 0.35);
}
/** White rail on top of a bay. */
function rails(f: Front, t0: number, t1: number, y: number, o0: number, o1: number) {
  const top = y + 0.9; f.box(t0, t1, top - 0.05, top, o1 - 0.05, o1, C.rail); for (const t of [t0, t1]) f.box(t - 0.025, t + 0.025, top - 0.05, top, o0, o1, C.rail);
  for (let n = Math.round((t1 - t0) / 0.17), k = 0; k <= n; k++) { const t = t0 + (t1 - t0) * k / n; f.box(t - 0.014, t + 0.014, y, top, o1 - 0.045, o1 - 0.015, C.rail); }
  for (const t of [t0, t1]) for (let k = 0; k < 5; k++) { const u = o0 + (o1 - o0) * (k + 0.4) / 5; f.box(t - 0.014, t + 0.014, y, top, u - 0.014, u + 0.014, C.rail); }
}
/** Square bay over ground, first and second storey with a balcony on it, a wide concrete slab over its ground window. */
function squareBay(f: Front, t0: number, t1: number, o0: number, o: number, rows: Row[], y: number) {
  const c = (t0 + t1) / 2, hs = [h(c, 2.4, [0.95, 2.85]), ...rows.slice(0, 2).map(r => h(c, 2.4, r))];
  f.wall(rect(t0, t1, 0, y), hs, C.brick, o, 0.18); hs.forEach(q => win(f, q, o, 3)); cheek(f, t0, o0, o, 0, y, -1); cheek(f, t1, o0, o, 0, y, 1); courses(f, t0, t1, o, [], false);
  f.box(t0 - 0.08, t1 + 0.08, 3.02, 3.45, o0, o + 0.22, C.concrete); f.prism(rect(t0 - 0.1, t1 + 0.1, y, y + 0.14), o0, o + 0.12, C.concrete); rails(f, t0 + 0.02, t1 - 0.02, y + 0.14, o0, o + 0.04);
}
const WROWS: Row[] = [[4.0, 5.7], [6.95, 8.65], [9.9, 11.55]], SW = 12.4;
function southWest(b: BuildingTools, f: Front) {
  const a = -10.6, p = -5.6, q = -1, o = 0.5, o1 = 0.97, top = 13;
  // the front west of the bay
  const ups = WROWS.map(r => h(-8.2, 2.3, r)), g = h(-8.2, 2.3, [0.95, 2.85]); f.wall(rect(a, p, 0, SW), [...ups, g], C.brick, o, 0.2); [...ups, g].forEach(k => win(f, k, o, 3)); courses(f, a, p, o, [], false); f.box(a, p, 3.02, 3.42, o, o + 0.08, C.concrete); eaves(f, a, p, SW, o);
  // the pier with its bay, a French window over it, the lattice under the eaves
  const french = h(-3.43, 2.3, [10.0, 12.0]); f.wall(rect(p, q, 0, top), [french], C.brick, o1, 0.2); win(f, french, o1, 'french'); courses(f, p, -5, o1); courses(f, -1.86, q, o1); zig(f, p + 0.05, q - 0.05, 12.2, 12.65, o1);
  cheek(f, p, o, o1, 0, top, -1); cheek(f, p, -0.4, o, SW, top, -1); cheek(f, q, 0, o1, 0, top, 1); cheek(f, q, -6.7, 0, 9.5, top, 1); squareBay(f, -5, -1.86, o1, 1.68, WROWS, 9.85);
  f.prism(rect(p - 0.4, q + 0.45, top - 0.2, top + 0.03), -0.3, o1 + 0.48, C.eaves); f.prism(rect(q, q + 0.45, top - 0.2, top + 0.03), -6.7, -0.3, C.eaves);
  slope(b, f, [[p - 0.42, top + 0.04, o1 + 0.5], [q + 0.47, top + 0.04, o1 + 0.5], [q, top + 0.45, o1], [p, top + 0.45, o1]]);
  slope(b, f, [[q + 0.47, top + 0.03, o1 + 0.5], [q + 0.47, top + 0.03, -6.7], [-2.8, 15.25, -6.7], [-2.8, 15.25, -0.8]]);
  // three short faces that step back to the west front: south, south-west, west
  const pts: P2[] = [[-6.58, 16.81], [-4.45, 17.0], [-2.65, 19.11], f.at(a, o)];
  for (let i = 1; i < 4; i++) {
    const k = new Front(b, pts[i - 1], pts[i]), L = k.len, d = i === 2 ? [door(k, L / 2, 1.0, 2.75, 0)] : [], hs = [...WROWS.map(r => h(L / 2, 1.05, r)), ...(i === 2 ? [] : [h(L / 2, 1.05, [1.2, 2.85])])];
    k.wall(rect(0, L, 0, SW), [...hs, ...d], C.brick, 0, 0.2); hs.forEach(u => win(k, u)); courses(k, 0, L, 0, d.map(u => [u.t - 0.6, u.t + 0.6])); eaves(k, 0, L, SW, 0);
    // the slope over the cut face, between the 3DBAG roofs on either side of it
    if (i === 2) for (const p of [[[-4.45, SW, 17], [-2.65, SW, 19.11], [-0.1, 15.3, 17.91], [-3.86, 15.3, 15.67]], [[-4.45, SW, 17], [-3.86, 15.3, 15.67], [-3.94, SW, 16.96]], [[-2.65, SW, 19.11], [-1.68, SW, 18.96], [-0.1, 15.3, 17.91]]] as P3[][]) roof(b, p, C.tile);
  }
  const s = new Front(b, pts[0], pts[1]), w = new Front(b, ...W), v = new Front(b, pts[2], pts[3]); corner(b, [w.at(w.len), w.at(w.len, 0.48), s.at(0, 0.48)], SW); corner(b, [v.at(v.len), v.at(v.len, 0.48), f.at(a, o + 0.48)], SW);
}
function westFront(b: BuildingTools) {
  const f = new Front(b, ...W), c = 6.95, top = 12.7, L = f.len, bay: [number, number] = [15.95, 19.0], o = 0.45;
  const grid = (t: number, w: number) => [[1.15, 2.85] as Row, ...WROWS].map(r => h(t, w, r));
  for (const [a, e, cols] of [[0, c - HALF, [[0.75, 1.0], [3.3, 2.3]]], [c + HALF, 15.25, [[10.9, 2.3], [13.9, 1.05]]]] as [number, number, [number, number][]][]) {
    const hs = cols.flatMap(([t, w]) => grid(t, w)); f.wall(rect(a, e, 0, top), hs, C.brick, 0, 0.2); hs.forEach(q => win(f, q)); courses(f, a, e, 0); zig(f, a + 0.05, e - 0.05, 11.8, 12.25, 0); eaves(f, a, e, top, 0);
  }
  slope(b, f, [[0, top + 0.03, 0.5], [14, top + 0.03, 0.5], [14, 15.27, -2.2], [0, 15.27, -2.2]]); slope(b, f, [[14, top + 0.03, 0.5], [15.25, top + 0.03, 0.5], [15.25, top + 0.45, 0], [14, top + 0.45, 0]]);
  risalit(b, f, c, 0, 0.46, [[3.6, 4.95], [6.6, 7.95], [9.6, 10.95]], 14.0, -1.6, 15.35); pipe(f, c + HALF + 0.15, top - 0.2, 0); capped(b, f, 2.9, top + 0.35, -0.45); capped(b, f, 10.9, top + 0.35, -0.45);
  // the bay with its balcony between two piers
  const french = h((bay[0] + bay[1]) / 2, 2.3, [10.0, 11.9]); f.wall(rect(15.25, 20.2, 0, top), [french], C.brick, o, 0.2); win(f, french, o, 'french'); cheek(f, 15.25, 0, o, 0, top, -1); cheek(f, 20.2, -0.3, o, 0, top, 1); courses(f, 15.25, bay[0], o); courses(f, bay[1], 20.2, o);
  squareBay(f, ...bay, o, 1.15, WROWS, 9.85); f.prism(rect(14.9, 20.55, top - 0.2, top + 0.03), -0.3, o + 0.48, C.eaves); slope(b, f, [[14.88, top + 0.04, o + 0.5], [20.57, top + 0.04, o + 0.5], [20.2, top + 0.45, o], [15.25, top + 0.45, o]]);
  const hs = [...WROWS.map(r => h(22, 2.3, r)), h(22, 2.4, [0.95, 2.85])]; f.wall(rect(20.2, L, 0, SW), hs, C.brick, 0, 0.2); hs.forEach(q => win(f, q)); courses(f, 20.2, L, 0, [], false); f.box(20.2, L, 3.02, 3.42, 0, 0.08, C.concrete); eaves(f, 20.2, L, SW, 0);
}

/** Court walls of the 3DBAG shell: plain white windows on each storey (no public view, inferred). */
function court(b: BuildingTools, surfaces: Surface[], skip: (s: Surface, i: number) => boolean) {
  surfaces.forEach((s, i) => {
    if (s.type !== 'WallSurface' || skip(s, i)) return;
    const r = s.rings[0], ys = r.map(p => p[1]), y1 = Math.max(...ys), foot = Math.min(...ys); if (foot > 4 || y1 < 6 || new Set(ys.filter(y => y > 4).map(y => Math.round(y))).size > 1) return;
    const n = new T.Vector3(); r.forEach((p, k) => { const q = r[(k + 1) % r.length]; n.x += (p[1] - q[1]) * (p[2] + q[2]); n.z += (p[0] - q[0]) * (p[1] + q[1]); });
    if (Math.abs(n.z) < Math.abs(n.x) || n.z > 0 || i === 48) return; // 48: the party wall of the western corner
    let a: P2 = [r[0][0], r[0][2]], e = a, best = 0; for (const p of r) for (const q of r) { const d = Math.hypot(p[0] - q[0], p[2] - q[2]); if (d > best) { best = d; a = [p[0], p[2]]; e = [q[0], q[2]]; } }
    if (best < 3.6) return;
    if (-(e[1] - a[1]) * n.x + (e[0] - a[0]) * n.z < 0) [a, e] = [e, a];
    columns(new Front(b, a, e), foot, y1);
  });
}
/** Window columns 2.7 m apart on a court wall, set into a 16 cm skin. */
function columns(f: Front, foot: number, y1: number) {
  const k = Math.max(1, Math.floor((f.len - 0.8) / 2.7));
  const holes = Array.from({length: k}, (_, j) => f.len / 2 + (j - (k - 1) / 2) * 2.7).flatMap(t => [1.2, 4.0, 6.8, 9.7].filter(y => y + 1.5 < y1 - 0.5 && y > foot + 0.3).map((y0): Hole => ({t, w: 1.5, y0, y1: y0 + 1.4})));
  courtSkin(f, holes, foot, y1, C.frame, C.brick);
}
