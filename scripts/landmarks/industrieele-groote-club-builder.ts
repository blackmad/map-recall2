import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archBand, archSlab, setSink, slab, type Frame} from './nearbar-kit';
import {frameAt, makeFrontKit, type Chord, type FrontKit, type Sec} from './street-front-kit';
import {arcLettering, type Col, type XZ} from './venue-kit';
import {Front, outline, rect, roof, round, type Hole, type P2} from './masonry-front-kit';
import source from './industrieele-groote-club-footprints.json' with {type: 'json'};

/**
 * Koninklijke Industrieele Groote Club, Dam 27 (BAG pand 0363100012165129, bouwjaar 1916; the club building of
 * 1913-1916). The BAG pand also holds the house at Dam 21 (Ripley's on the ground floor) and the Kalverstraat backs.
 *
 * The club block between the Dam, the Rokin and the Papenbroeksteeg is drawn front by front on the BAG outline with
 * 3DBAG heights (eaves 23.25 m, gables 30.6 m, low south range 17.9 m, tower 41.8 m); only the Dam 21 house, the
 * passage wing and the backs east of chord s 12.6 keep the 3DBAG LoD2.2 shell (CC BY 4.0) for their roofs.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0), rectified with venue-face-crops.ts at 40 px/m:
 *  - Dam: TMX7316010203-002031_pano_0001_001692 (2021, bare trees), recording_2025-07-03_03-29-47_02632,
 *    b_20250108_1349_Track19_Sphere_00169/_00171 (the tower), TMX7316010203-002031_pano_0003_000009 (the corner bay).
 *  - Rokin: recording_2025-06-19_03-28-47_01347, b_20250108_1349_Track24_Sphere_00198.
 *  - South: b_20241211_0954_Track19_Sphere_00367, TMX7316010203-001643_pano_0002_000371/_000375,
 *    recording_2025-06-19_03-28-47_01350, TMX7316010203-002031_pano_0003_000002.
 *
 * Native frame of industrieele-groote-club-footprints.json (x east, z south, y up from the 1.29 m NAP pavement).
 */
type Shell = {nativeRing: XZ[]; surfaces: Surface[]};
const SRC = source as unknown as Shell;
const R = SRC.nativeRing;
const DM: Chord = {a: R[7], b: R[14]};        // Dam front, s from the Dam 21 party wall westward
const dmF = frameAt(DM, 0, 0);
const BASE = -0.3;

// ---- parts along the Dam chord (s) and the tops the drawn sections stop at ---------------------------------------------------
const LH = [0, 8.61] as const, LINK = [8.61, 12.62] as const, GB = [12.62, 21.7] as const, TW = [21.7, 26.5] as const;
const DAM_END = 37.17;                  // the corner of the bay on the Rokin (BAG vertex 18)
const TOP = {lh: 16.5, link: 14.3};
const GF = 5.95;                       // stone ground floor top
const EAVE = 23.25, FOOT = 24.6, APEX = 30.6, LOW = 17.9;

type Ctx = {K: FrontKit; b: BuildingTools};

/** Chord s and outward offset o of a plan point. */
function chordSO(x: number, z: number): [number, number] {
  const dx = x - dmF.origin[0], dz = z - dmF.origin[1];
  return [dx * dmF.tangent[0] + dz * dmF.tangent[1], dx * dmF.n[0] + dz * dmF.n[1]];
}

// ---- shell: what 3DBAG gives for the Dam 21 house, the passage wing and the backs ----------------------------------------------
function shell(c: Ctx) {
  const kept: Surface[] = [];
  for (const s of SRC.surfaces) {
    const so = s.rings[0].map(p => chordSO(p[0], p[2])), mean = so.reduce((a, p) => a + p[0], 0) / so.length;
    if (mean > (s.type === 'RoofSurface' ? 12.9 : 12.3)) continue;
    const front = s.type === 'WallSurface' && so.every(p => Math.abs(p[1]) < 0.7);
    if (!front) { kept.push(s); continue; }
    const top = mean < LH[1] ? TOP.lh : TOP.link, r = clipAbove(s.rings[0], top);
    if (r.length) kept.push({...s, rings: [r]});
  }
  addShell(c.b, {surfaces: kept, nativeRing: R}, {wall: 'brick', roof: 'slate'});
}
/** The part of a ring above y = h. */
function clipAbove(ring: number[][], h: number): number[][] {
  const out: number[][] = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], sp = p[1] - h, sq = q[1] - h;
    if (sp >= 0) out.push(p);
    if (sp * sq < 0) { const t = sp / (sp - sq); out.push(p.map((v, k) => v + (q[k] - v) * t)); }
  });
  return out.length >= 3 && Math.max(...out.map(p => p[1])) > h + 0.02 ? out : [];
}

// ---- shared pieces --------------------------------------------------------------------------------------------------------------
const ff = (c: Ctx, S: Sec, proud = 0): Frame => c.K.faceFrame(S, proud);
/** Cross window: white frame, a transom at `tr` (absolute y), stone sill and lintel 6 cm proud. */
function cross(c: Ctx, S: Sec, s: number, y0: number, y1: number, w: number, tr: number | null, o: {cols?: number; dress?: Col | null} = {}) {
  c.K.opening(S, s, y0, w, y1 - y0, {frame: 'white', back: 'glass', depth: 0.18, edge: 0.07, cols: o.cols ?? 1, ...(tr !== null ? {bars: [tr - y0]} : {})});
  const f = ff(c, S), dress = o.dress === undefined ? 'stone' : o.dress;
  if (dress) {
    // sill and lintel clear the reveal floor and head by 5 cm (sunk solids would share their planes)
    slab(c.b, f, s, y0 - 0.19, w + 0.2, 0.14, 0.08, dress);
    slab(c.b, f, s, y1 + 0.05, w + 0.12, 0.18, 0.06, dress);
  }
}
/** Round-headed light with a stone arch ring. */
function arched(c: Ctx, S: Sec, s: number, y0: number, y1: number, w: number, back: Col = 'glass', depth = 0.18, ring: Col | null = 'stone', th = 0.12) {
  c.K.opening(S, s, y0, w, y1 - y0, {frame: back === 'glass' ? 'white' : 'stone', back, depth, edge: back === 'glass' ? 0.06 : 0, rise: w / 2});
  if (ring) c.K.archHead(S, s, y1 - w / 2, w, w / 2, th, 0.07, ring);
}
const band = (c: Ctx, S: Sec, s0: number, s1: number, y: number, h: number, d: number, col: Col = 'stone') => slab(c.b, ff(c, S), (s0 + s1) / 2, y, s1 - s0, h, d, col);

// ---- Dam 21 house ----------------------------------------------------------------------------------------------------------------
function leftHouse(c: Ctx) {
  const {K, b} = c;
  const G = K.sec(DM, LH[0], LH[1], BASE, GF, 'stone', 0);
  // the wide arched shop window (photo 1.3-5.2 m, crown 5.0 m) and the house door
  K.opening(G, 3.4, 0.2, 3.9, 4.75, {frame: 'white', back: 'glass', depth: 0.25, edge: 0.08, cols: 3, bars: [3.35], rise: 0.9});
  K.archHead(G, 3.4, 4.95 - 0.9, 3.9, 0.9, 0.25, 0.08, 'stone');
  K.opening(G, 7.15, 0, 1.15, 3.2, {frame: 'white', back: 'dark', depth: 0.2, edge: 0.07, bars: [2.55]});
  const W = K.sec(DM, LH[0], LH[1], GF, TOP.lh, 'brick', 0);
  // oriel: a three-sided bay of four round-arched lights on a stone corbel, balcony on top
  const f = ff(c, W);
  slab(b, f, 2.95, GF - 0.35, 4.9, 0.35, 0.55, 'stone');
  slab(b, f, 2.95, GF, 4.8, 3.6, 0.6, 'brick');
  for (const t of [1.15, 2.35, 3.55, 4.75]) {
    archSlab(b, f, t, GF + 0.62, 0.7, 2.26, 0.06, 'glass', 0.6);
    archBand(b, f, t, GF + 0.55, 0.86, 2.4, 0.09, 0.12, 'stone', 0.6);
  }
  slab(b, f, 2.95, GF + 3.6, 5.0, 0.18, 0.7, 'stone');                    // balcony floor
  for (let k = 0; k <= 12; k++) slab(b, f, 0.55 + k * 0.4, GF + 3.78, 0.1, 0.42, 0.08, 'stone', 0.58);
  slab(b, f, 2.95, GF + 4.2, 5.0, 0.12, 0.7, 'stone');                    // rail
  // side column and the upper floors (two-light middle windows between single ones)
  cross(c, W, 7.15, 6.5, 8.6, 1.15, 7.7, {cols: 2});
  for (const [y0, y1] of [[10.4, 12.6], [13.8, 15.9]] as const) {
    cross(c, W, 1.7, y0, y1, 0.75, y0 + 1.4);
    cross(c, W, 3.2, y0, y1, 1.25, y0 + 1.4, {cols: 2});
    cross(c, W, 4.75, y0, y1, 0.75, y0 + 1.4);
    cross(c, W, 7.15, y0, y1, 1.15, y0 + 1.4, {cols: 2});
  }
  band(c, W, LH[0] + 0.04, LH[1] - 0.04, GF, 0.2, 0.08);
  band(c, W, LH[0] + 0.04, LH[1] - 0.04, 9.95, 0.15, 0.06);
  K.coping(W, TOP.lh - 0.2, 0.3, 0.3, 'stone', LH[0] + 0.04, LH[1] - 0.04, 0.4);
}

// ---- passage wing --------------------------------------------------------------------------------------------------------------
function link(c: Ctx) {
  const {K, b} = c;
  const G = K.sec(DM, LINK[0], LINK[1], BASE, GF, 'stone', 0);
  arched(c, G, 10.6, 0, 4.6, 3.5, 'dark', 0.8, 'stone', 0.3);
  const W = K.sec(DM, LINK[0], LINK[1], GF, TOP.link, 'brick', 0);
  for (const [y0, y1, tr] of [[6.4, 8.9, 7.7], [10.3, 12.4, 11.5]] as const) cross(c, W, 10.7, y0, y1, 1.9, tr, {cols: 2});
  const f = ff(c, W);
  band(c, W, LINK[0] + 0.04, LINK[1] - 0.04, GF, 0.2, 0.08);
  // arched corbel table under the eaves: small stone corbels carrying a brick band
  for (let t = 8.95; t < 12.4; t += 0.42) slab(b, f, t, 13.25, 0.12, 0.35, 0.16, 'stone');
  slab(b, f, (LINK[0] + LINK[1]) / 2, 13.6, LINK[1] - LINK[0] - 0.08, 0.45, 0.2, 'brick');
  K.coping(W, TOP.link - 0.25, 0.25, 0.3, 'stone', LINK[0] + 0.04, LINK[1] - 0.04, 0.4);
}

// ---- the club block: walls with openings cut in ---------------------------------------------------------------------------------
/** A wall sheet that collects its openings, then cuts them all at once and draws their glazing and dressings. */
class Wall {
  private readonly holes: Hole[] = [];
  private readonly rings: P2[][] = [];
  private readonly later: (() => void)[] = [];
  constructor(readonly f: Front, readonly ring: P2[], readonly c: Col, readonly o = 0) {}
  cut(h: Hole, draw: () => void) { this.holes.push(h); this.later.push(draw); }
  /** A hole of any outline. */
  cutRing(ring: P2[], draw: () => void) { this.rings.push(ring); this.later.push(draw); }
  done(depth = 0.24) {
    const all = [...this.holes.map(h => outline(h)), ...this.rings];
    this.f.face(this.ring, all, this.o, this.c); for (const h of all) this.f.rim(h, this.o - depth, this.o, this.c, true);
    for (const d of this.later) d();
  }
}
/** One light in a stone surround: brown frame, glass set back. */
function light(w: Wall, t: number, wd: number, y0: number, y1: number, lights = 1, transoms: number[] = [], rise = 0, bar = 0.06, depth = 0.24) {
  const h: Hole = {t, w: wd, y0, y1, rise};
  w.cut(h, () => w.f.glaze(h, {frame: 'frame', lights, transoms, bar, depth}, w.o));
}
/**
 * The window group of the wings: `big` broad lights under a stone transom, and over it a row of `n` narrow lights between
 * brick piers with pale stone blocks for heads.
 */
function group(w: Wall, t: number, wd: number, y: [number, number, number, number], n = 3, big = 1) {
  const f = w.f, o = w.o, [b0, b1, s0, s1] = y, l = t - wd / 2, r = t + wd / 2, bw = wd / big;
  for (let i = 0; i < big; i++) light(w, l + (i + 0.5) * bw, bw - (big > 1 ? 0.28 : 0.12), b0, b1);
  const pitch = (wd + 0.14) / n;
  for (let i = 0; i < n; i++) light(w, l - 0.07 + (i + 0.5) * pitch, pitch - 0.15, s0, s1, 1, [], 0, 0.035);
  f.box(l - 0.14, r + 0.14, b0 - 0.17, b0 - 0.02, o, o + 0.12, 'stone');
  f.box(l - 0.1, r + 0.1, b1 + 0.02, s0 - 0.03, o, o + 0.09, 'stone');
  for (const s of [l - 0.13, r + 0.01]) f.box(s, s + 0.12, b0, b1, o, o + 0.05, 'stone');
  for (let i = 0; i <= n; i++) { const m = l - 0.07 + i * pitch; f.box(m - 0.1, m + 0.1, s1 - 0.12, s1 + 0.27, o, o + 0.06, 'stone'); }
}
/** Heights of the group storeys: broad light from-to, narrow lights from-to. */
const FIRST: [number, number, number, number] = [6.15, 7.4, 7.75, 8.8], SECOND: [number, number, number, number] = [10.42, 11.55, 11.8, 12.8],
  THIRD: [number, number, number, number] = [14.1, 15.25, 15.5, 16.5], FOURTH: [number, number, number, number] = [17.75, 18.9, 19.15, 20.2];

/** Stone string courses at the first and second floor. */
function belts(f: Front, t0: number, t1: number, o = 0) {
  f.run([[o, GF - 0.12], [o + 0.12, GF - 0.12], [o + 0.24, GF + 0.02], [o + 0.24, GF + 0.08], [o, GF + 0.14]], t0, t1, 'stone');
  f.band(t0, t1, 10.05, 10.2, 0.1, 'stone', o);
}
/** The wing's crown: a corbel arcade in brick, stone blocks and a projecting stone cornice. */
function crown(f: Front, t0: number, t1: number, o = 0) {
  f.corbelArches(t0, t1, EAVE - 1.45, EAVE - 0.78, 0.82, 'brick', 'stone', 0.14, o);
  f.dentils(t0, t1, EAVE - 0.72, EAVE - 0.42, 0.55, 0.42, 0.24, 'stone', o);
  f.run([[o, EAVE - 0.4], [o + 0.26, EAVE - 0.4], [o + 0.5, EAVE - 0.12], [o + 0.5, EAVE + 0.06], [o, EAVE + 0.12]], t0, t1, 'stone');
}
const circle = (t: number, y: number, r: number, n = 16): P2[] => Array.from({length: n}, (_, k) => [t + r * Math.cos(2 * Math.PI * k / n), y + r * Math.sin(2 * Math.PI * k / n)] as P2);
/** Round window in a square stone plate; `rose` puts a stone six-foil in it. */
function oculus(w: Wall, t: number, y: number, r: number, rose = false) {
  const {f, o} = w, q = r * 1.5;
  w.cutRing(circle(t, y, r), () => {
    if (rose) f.slab(circle(t, y, r * 1.45, 12), o, o + 0.1, 'stone', [circle(t, y, r)]); else f.slab(rect(t - q, t + q, y - q, y + q), o, o + 0.1, 'stone', [circle(t, y, r)]);
    f.disc(t, y, r, o - 0.2, 'glass', 16);
    if (rose) for (let k = 0; k < 6; k++) { const a = Math.PI * k / 3, u = t + r * 0.6 * Math.cos(a), v = y + r * 0.6 * Math.sin(a); f.face(circle(u, v, r * 0.3, 8), [circle(u, v, r * 0.17, 8)], o - 0.1, 'stone'); }
  });
}
/** Stone coping, kneelers, apex block and the stepped pale blocks under the rakes of a gable. */
function rakes(f: Front, tc: number, half: number, foot: number, apex: number, o: number, kneel = 0.7) {
  const run = half - kneel, slope = (apex - foot) / run, up = 0.26 * Math.hypot(1, slope);
  for (const s of [-1, 1]) {
    const e = tc + s * run, r: P2[] = [[tc, apex], [e, foot], [e, foot + up], [tc, apex + up]];
    f.slab(s < 0 ? [...r].reverse() : r, o - 0.4, o + 0.16, 'stone');
    f.box(Math.min(e, tc + s * (half + 0.08)), Math.max(e, tc + s * (half + 0.08)), foot - 0.02, foot + 0.24, o - 0.4, o + 0.16, 'stone');
    const n = Math.floor((apex - foot) / 0.72);
    for (let i = 0; i < n; i++) { const y = foot + 0.25 + i * 0.72, d = s * (run - (y + 0.34 - foot) / slope - 0.02); f.box(Math.min(tc + d, tc + d - s * 0.34), Math.max(tc + d, tc + d - s * 0.34), y, y + 0.32, o, o + 0.05, 'stone'); }
  }
  f.box(tc - 0.24, tc + 0.24, apex - 0.15, apex + 0.85, o - 0.42, o + 0.2, 'stone');
}
/** The slate saddle roof behind a gable, `depth` back from its face. */
function saddle(b: BuildingTools, f: Front, tc: number, half: number, foot: number, apex: number, o: number, depth: number, kneel = 0.7, cheek = 2) {
  const P = (t: number, y: number, d: number): [number, number, number] => { const [x, z] = f.at(t, d); return [x, y, z]; };
  for (const s of [-1, 1]) {
    const e = tc + s * half;
    roof(b, [P(tc, apex, o - 0.3), P(tc + s * (half - kneel), foot, o - 0.3), P(tc + s * (half - kneel), foot, o - depth), P(tc, apex, o - depth)], 'slate');
    roof(b, [P(tc + s * (half - kneel), foot, o - 0.3), P(e, foot, o - 0.3), P(e, foot, o - depth), P(tc + s * (half - kneel), foot, o - depth)], 'slate');
    // the back end, inside the main roof
    { const i = P(tc, foot, o - depth), k = P(tc + s * (half - kneel), foot, o - depth), a = P(tc, apex, o - depth), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute((s > 0 ? [k, i, a] : [i, k, a]).flat(), 3)); g.computeVertexNormals(); b.add(g, 'slate'); }
    // cheek walls under the kneelers, down into the main roof
    const q = [P(e, foot - cheek, o), P(e, foot - cheek, o - depth), P(e, foot, o - depth), P(e, foot, o)];
    const g = new T.BufferGeometry(), v = s > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]];
    g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); b.add(g, 'brick');
  }
}
/** Capitals as strokes on a unit cell (x from the left, y from the foot). */
const STROKES: Record<string, P2[][]> = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.35], [0.8, 0.35]]], E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.8, 0.5]]],
  G: [[[1, 0.85], [0.7, 1], [0.2, 1], [0, 0.75], [0, 0.25], [0.2, 0], [0.8, 0], [1, 0.2], [1, 0.45], [0.6, 0.45]]], L: [[[0, 1], [0, 0], [1, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], O: [[[0.25, 0], [0, 0.25], [0, 0.75], [0.25, 1], [0.75, 1], [1, 0.75], [1, 0.25], [0.75, 0], [0.25, 0]]],
  R: [[[0, 0], [0, 1], [0.8, 1], [1, 0.8], [0.8, 0.48], [0, 0.48]], [[0.5, 0.48], [1, 0]]], S: [[[1, 0.85], [0.75, 1], [0.2, 1], [0, 0.75], [0.2, 0.52], [0.8, 0.48], [1, 0.25], [0.8, 0], [0.25, 0], [0, 0.15]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], V: [[[0, 1], [0.5, 0], [1, 1]]], W: [[[0, 1], [0.25, 0], [0.5, 0.7], [0.75, 0], [1, 1]]], X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]], Y: [[[0, 1], [0.5, 0.5], [1, 1]], [[0.5, 0.5], [0.5, 0]]],
};
/** Capitals centred on t, `cap` high, `adv` apart. */
function letters(f: Front, text: string, t: number, y: number, o: number, cap: number, adv: number, c: Col) {
  const w = adv * 0.68, th = cap * 0.075;
  [...text].forEach((ch, k) => {
    const x0 = t + (k - (text.length - 1) / 2) * adv - w / 2;
    for (const line of STROKES[ch] ?? []) for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]].map(([u, v]) => [x0 + u * w, y + (v - 0.5) * cap]), L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L * th, dy = (q[1] - p[1]) / L * th;
      f.face([[p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx], [p[0] - dx - dy, p[1] - dy + dx]], [], o, c);
    }
  });
}
/** Shop window under a segmental stone arch, a sill and cellar grilles below it. */
function shop(w: Wall, t: number, wd: number, y0: number, crownY: number, awn = true) {
  const f = w.f, o = w.o, h: Hole = {t, w: wd, y0, y1: crownY, rise: 0.42};
  w.cut(h, () => {
    f.glaze(h, {frame: 'frame', lights: 3, transoms: [crownY - 1.05], bar: 0.08, depth: 0.32}, o);
    f.hood(h, 'stone', 0.16, 0.1, 0.02, o);
  });
  f.box(t - wd / 2 - 0.1, t + wd / 2 + 0.1, y0 - 0.16, y0 - 0.02, o, o + 0.12, 'stone');
  for (const s of [-1, 1]) f.box(t + s * wd / 4 - wd * 0.19, t + s * wd / 4 + wd * 0.19, 0.15, y0 - 0.32, o, o + 0.13, 'dark');
  if (awn) awning(f, t, wd - 0.1, crownY - 0.4, 0.75, 0.7, o);
}
/** A canvas awning: a sloping sheet with cheeks and a short valance. */
function awning(f: Front, t: number, wd: number, y: number, drop: number, out: number, o: number) {
  const l = t - wd / 2, r = t + wd / 2, a = o + 0.04, z = o + out, v = 0.16, k = 0.05;
  f.quad([l, y - drop, z], [r, y - drop, z], [r, y, a], [l, y, a], 'concrete');
  f.quad([l, y - k, a], [r, y - k, a], [r, y - drop - k, z - k], [l, y - drop - k, z - k], 'concrete');
  f.box(l, r, y - drop - v, y - drop, z - k, z, 'concrete');
  f.tris([[l, y, a], [l, y - drop, a], [l, y - drop, z], [r, y, a], [r, y - drop, z], [r, y - drop, a]], 'concrete');
  f.tris([[l, y, a], [l, y - drop, z], [l, y - drop, a], [r, y, a], [r, y - drop, a], [r, y - drop, z]], 'concrete');
}

/**
 * The club's great gabled bay, once on the Dam and once on the Rokin: a stone frontispiece of five cross windows under a
 * tracery parapet, three brick storeys of five cross windows, an attic row and the pointed gable with its round window.
 */
function clubBay(b: BuildingTools, f: Front, t0: number, t1: number, oS: number, oB: number, stoneRing: P2[], back: number) {
  const tc = (t0 + t1) / 2, half = (t1 - t0) / 2, S = new Wall(f, stoneRing, 'stone', oS);
  const axes = [-2.8, -1.4, 0, 1.4, 2.8].map(v => tc + v);
  for (const t of axes) light(S, t, 1.02, 6.2, 9.25, 1, []);
  S.done();
  for (const t of axes) f.box(t - 0.51, t + 0.51, 7.7, 7.92, oS - 0.24, oS + 0.02, 'stone');
  for (const t of [-2.1, -0.7, 0.7, 2.1].map(v => tc + v)) { f.column(t, oS + 0.02, 6.1, 7.6, 0.14, 'stone'); f.box(t - 0.1, t + 0.1, 9.45, 10.42, oS, oS + 0.16, 'stone'); }
  f.band(tc - 3.45, tc + 3.45, 7.66, 7.8, 0.1, 'stone', oS); f.band(tc - 3.45, tc + 3.45, 9.32, 9.46, 0.14, 'stone', oS);
  for (const t of axes) {
    f.box(t - 0.58, t + 0.58, 9.6, 10.24, oS, oS + 0.05, 'copper');
    for (const k of [-0.29, 0.29]) { f.face(circle(t + k, 9.92, 0.29, 12), [circle(t + k, 9.92, 0.19, 12)], oS + 0.09, 'ochre'); f.face(circle(t + k, 9.92, 0.11, 6), [], oS + 0.09, 'ochre'); }
    f.box(t - 0.58, t + 0.58, 9.58, 9.66, oS, oS + 0.1, 'ochre'); f.box(t - 0.58, t + 0.58, 10.18, 10.26, oS, oS + 0.1, 'ochre');
  }
  f.box(t0 - 0.04, t1 + 0.04, 10.4, 10.58, Math.min(oB, oS) - 0.05, oS + 0.18, 'stone');
  // brick storeys and gable
  const kneel = 0.75, W = new Wall(f, [[t0, 10.5], [t1, 10.5], [t1, FOOT], [t1 - kneel, FOOT], [tc, APEX], [t0 + kneel, FOOT], [t0, FOOT]], 'brick', oB);
  const cols: Array<[number, number]> = [[-2.62, 0.56], [-1.38, 0.82], [0, 0.82], [1.38, 0.82], [2.62, 0.56]];
  for (const [y0, y1] of [[10.72, 12.62], [13.95, 16.35], [17.55, 20.1]] as const) {
    for (const [k, wd] of cols) { light(W, tc + k, wd, y0, y1); f.box(tc + k - wd / 2 - 0.09, tc + k + wd / 2 + 0.09, y0 + (y1 - y0) * 0.5, y0 + (y1 - y0) * 0.5 + 0.13, oB - 0.2, oB + 0.08, 'stone'); }
    f.band(tc - 3.1, tc + 3.1, y1 + 0.03, y1 + 0.2, 0.09, 'stone', oB);
    if (y0 > 11) f.band(tc - 3.0, tc + 3.0, y0 - 0.18, y0 - 0.03, 0.12, 'stone', oB);
    for (const k of [-3.1, -2.05, -0.69, 0.69, 2.05, 3.1]) f.box(tc + k - 0.15, tc + k + 0.15, y1 - 0.04, y1 + 0.3, oB, oB + 0.11, 'stone');
  }
  for (const [k, wd] of cols) {
    const h: Hole = {t: tc + k, w: wd, y0: 21.25, y1: 22.6, rise: 0.2};
    W.cut(h, () => { f.glaze(h, {frame: 'frame', lights: 1, bar: 0.06}, oB); f.hood(h, 'ochre', 0.2, 0.05, 0.02, oB); });
  }
  f.band(tc - 3.1, tc + 3.1, 21.06, 21.2, 0.12, 'stone', oB);
  for (const k of [-3.05, -2.05, -0.69, 0.69, 2.05, 3.05]) f.box(tc + k - 0.13, tc + k + 0.13, 22.5, 23.1, oB, oB + 0.08, 'stone');
  oculus(W, tc, 25.9, 0.72);
  W.done();
  // the bay's cheeks where it stands forward of the wings
  if (oB > 0) for (const t of [t0, t1]) f.box(t - 0.01, t + 0.01, 10.5, FOOT - 2, 0, oB, 'brick');
  rakes(f, tc, half, FOOT, APEX, oB, kneel);
  saddle(b, f, tc, half, FOOT, APEX, oB, back, kneel);
}
/** A slated dormer: a low strip of lights with a round-headed window riding on it. */
function dormer(f: Front, t: number, o: number, y = EAVE + 0.8) {
  f.box(t - 1.15, t + 1.15, y + 0.8, y + 0.85, o - 3, o, 'slate'); f.box(t - 1.25, t + 1.25, y + 0.85, y + 0.98, o - 3, o + 0.12, 'stone');
  for (const s of [-1, 1]) f.box(t + s * 1.14 - 0.01, t + s * 1.14 + 0.01, y - 0.6, y + 0.85, o - 3, o, 'slate');
  // one front sheet: the strip of three lights and the round-headed window over it
  const h = round(t, 1.3, y + 0.85, y + 2.3), top = outline(h, 0, 8).slice(2);
  const w = new Wall(f, [[t - 1.15, y - 0.6], [t + 1.15, y - 0.6], [t + 1.15, y + 0.85], ...top, [t - 0.65, y + 0.85], [t - 1.15, y + 0.85]], 'pink', o);
  for (const k of [-0.72, 0, 0.72]) light(w, t + k, 0.62, y + 0.1, y + 0.74, 1, [], 0, 0.05, 0.12);
  light(w, t, 0.7, y + 1.15, y + 1.95, 1, [], 0.35, 0.05, 0.12);
  w.done(0.12);
  f.rim(outline(h, 0, 8), o - 4, o, 'slate');
}

function clubBlock(c: Ctx) {
  const {b} = c;
  const D = new Front(b, R[7], R[14]), W = new Front(b, R[21], R[34]), bayW = new Front(b, R[19], R[20]);
  const NE: P2 = D.at(GB[0]), NT: P2 = D.at(TW[1], -1.1), SE: P2 = [7.0, 13.3], E1: P2 = [9.3, 8.95];
  const N = new Front(b, NT, R[21]), S0 = new Front(b, R[34], R[39]), SR = new Front(b, R[39], R[40]), S = new Front(b, R[40], R[41]);
  const MS = new Front(b, R[39], SE);
  const P = (q: P2, y: number): [number, number, number] => [q[0], y, q[1]];

  // --- Dam: stone ground floor from the club front to the corner on the Rokin --------------------------------------------------------
  const G = new Wall(D, rect(GB[0], DAM_END, BASE, GF), 'stone'), mid = (GB[0] + GB[1]) / 2, tm = 24.0;
  for (const s of [-1, 1]) {
    const h: Hole = {t: mid + s * 2.15, w: 3.3, y0: s < 0 ? 0.75 : 0.08, y1: 4.35, rise: 0.5};
    G.cut(h, () => { D.glaze(h, {frame: 'frame', lights: s < 0 ? 2 : 3, transoms: [2.95], bar: 0.08, depth: 0.3}); });
  }
  const gate = round(tm, 2.9, 0.02, 4.3);
  G.cut(gate, () => {
    D.face(outline(gate, 0, 14), [], -0.22, 'dark');
    D.hood(gate, 'stone', 0.3, 0.09); D.hood(gate, 'stone', 0.1, 0.13, 0.3);
    // the iron gate with its fan
    for (let k = 1; k < 9; k++) { const t = tm - 1.45 + k * 0.322; D.face(rect(t - 0.02, t + 0.02, 0.1, 2.8), [], -0.15, 'gold'); }
    D.box(tm - 1.43, tm + 1.43, 2.78, 2.9, -0.22, -0.1, 'gold');
    for (let k = 1; k < 8; k++) { const a = Math.PI * k / 8, u = Math.cos(a), v = Math.sin(a); D.face([[tm + 0.3 * u + 0.02 * v, 2.9 + 0.3 * v - 0.02 * u], [tm + 1.35 * u + 0.02 * v, 2.9 + 1.32 * v - 0.02 * u], [tm + 1.35 * u - 0.02 * v, 2.9 + 1.32 * v + 0.02 * u], [tm + 0.3 * u - 0.02 * v, 2.9 + 0.3 * v + 0.02 * u]], [], -0.15, 'gold'); }
  });
  arcLettering(b, dmF, 'DE INDUSTRIEELE GROOTE CLUB', tm, 2.85, 2.13, 0.03, 0.05, 'greyBrick');
  D.box(tm - 0.2, tm + 0.2, 5.28, 5.4, 0, 0.09, 'gold'); for (const k of [-0.15, 0, 0.15]) D.box(tm + k - 0.04, tm + k + 0.04, 5.4, k ? 5.55 : 5.64, 0, 0.09, 'gold');
  const archShop = (w: Wall, h: Hole, door: boolean) => w.cut(h, () => {
    w.f.glaze(h, {frame: 'frame', lights: door ? 3 : 1, transoms: [h.y1 - h.w / 2 + 0.05], bar: 0.08, depth: 0.32}, w.o);
    w.f.hood(h, 'stone', 0.2, 0.08, 0.02, w.o); w.f.hood(h, 'concrete', 0.22, 0.12, -0.24, w.o);
    if (!door) w.f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.15, h.y0 - 0.02, w.o, w.o + 0.1, 'stone');
  });
  archShop(G, round(28.75, 2.4, 0.75, 4.0), false); archShop(G, round(31.97, 2.4, 0.06, 4.0), true); archShop(G, round(35.3, 2.2, 0.75, 4.0), false);
  G.done(0.32);
  D.band(GB[0], mid - 3.85, BASE, 0.6, 0.08, 'stone'); D.band(TW[1], 27.5, BASE, 0.6, 0.08, 'stone'); D.band(33.3, DAM_END, BASE, 0.6, 0.08, 'stone');
  letters(D, 'GASSAN', 31.97, 4.95, 0.06, 0.46, 0.5, 'greyBrick');
  D.run([[0, GF - 0.12], [0.12, GF - 0.12], [0.26, GF + 0.02], [0.26, GF + 0.1], [0, GF + 0.16]], GB[1], DAM_END + 0.1, 'stone');
  const B = new Wall(bayW, rect(0, bayW.len, BASE, GF), 'stone');
  archShop(B, round(bayW.len / 2 + 0.05, 2.5, 0.75, 4.2), false); B.done(0.32);
  bayW.band(0, bayW.len, BASE, 0.6, 0.08, 'stone');
  bayW.run([[0, GF - 0.12], [0.12, GF - 0.12], [0.26, GF + 0.02], [0.26, GF + 0.1], [0, GF + 0.16]], -0.1, bayW.len, 'stone');
  // the corner's moulded corbels
  for (const [y, k] of [[3.7, 0.16], [4.6, 0.24], [5.25, 0.34]]) { D.box(DAM_END - 0.55, DAM_END + k, y, y + 0.32, 0, k, 'stone'); bayW.box(0, 0.55, y, y + 0.32, 0, k, 'stone'); }
  new Front(b, R[20], R[21]).face(rect(0, 0.67, BASE, GF), [], 0, 'stone');
  roof(b, [P(D.at(GB[1]), GF), P(D.at(DAM_END), GF), P(R[19], GF), P(R[20], GF), P(R[21], GF), P(NT, GF)], 'bronze');
  // --- the bay over the corner: stone, three glazed sides, a low slate hip --------------------------------------------------------------
  const q: P2[] = [D.at(33.55, -2.2), D.at(33.55, -0.18), D.at(36.0, -0.18), bayW.at(0.95, -0.18), bayW.at(bayW.len - 0.1, -0.18)], top = 8.45;
  q.slice(1).forEach((e, i) => {
    const f = new Front(b, q[i], e), w = new Wall(f, rect(0, f.len, GF, top), 'stone');
    light(w, f.len / 2, f.len - (i === 2 ? 0.75 : 0.9), 6.45, 7.95, i === 2 ? 1 : 2); w.done(0.2);
    f.band(0, f.len, 6.25, 6.4, 0.08, 'stone'); f.band(-0.05, f.len + 0.05, 8.08, 8.2, 0.08, 'stone'); f.box(-0.12, f.len + 0.12, top - 0.1, top + 0.12, -0.05, 0.28, 'stone');
  });
  { const apex = D.at(34.9, -2.6), hip = [...q, R[20]] as P2[]; for (let i = 1; i < hip.length; i++) roof(b, [P(hip[i - 1], top + 0.1), P(hip[i], top + 0.1), P(apex, 9.9)], 'slate'); }

  // --- Dam club bay and tower --------------------------------------------------------------------------------------------------------------
  const arc = (h: Hole): P2[] => outline(h, 0).slice(2).reverse();
  const sp = 3.95, a1: Hole = {t: mid - 2.15, w: 3.75, y0: 0, y1: 4.85, rise: 0.9}, a2: Hole = {...a1, t: mid + 2.15};
  const OD = 0.34, ring: P2[] = [[GB[0], sp], ...arc(a1), ...arc(a2), [GB[1], sp], [GB[1], 10.5], [GB[0], 10.5]];
  clubBay(b, D, GB[0], GB[1], OD, 0, ring, 7);
  for (let i = 0; i < ring.length; i++) { const p = ring[i], n = ring[(i + 1) % ring.length]; if (p[1] < 9 || n[1] < 9) D.quad([p[0], p[1], OD], [p[0], p[1], 0], [n[0], n[1], 0], [n[0], n[1], OD], 'stone'); }
  D.run([[OD, GF - 0.1], [OD + 0.12, GF - 0.1], [OD + 0.22, GF + 0.04], [OD, GF + 0.12]], GB[0], GB[1], 'stone');
  for (const t of [GB[0] + 0.3, mid, GB[1] - 0.3]) { D.box(t - 0.28, t + 0.28, 3.55, 3.95, 0, 0.42, 'ochre'); D.box(t - 0.2, t + 0.2, 3.2, 3.55, 0, 0.26, 'ochre'); }
  tower(b, D, tm);

  // --- the wing's Dam wall above the terrace ----------------------------------------------------------------------------------------------
  const NW = new Wall(N, rect(0, N.len, GF - 0.2, EAVE), 'brick');
  for (const t of [2.05, 5.3, 8.7]) for (const y of [SECOND, THIRD, FOURTH]) group(NW, t, 1.25, y);
  for (const t of [2.05, 5.3]) group(NW, t, 1.25, FIRST);
  NW.done(); N.band(0, N.len, 10.05, 10.2, 0.1, 'stone'); crown(N, 0, N.len + 0.4);
  for (const t of [2.3, 6.6]) dormer(N, t, -0.3);

  // --- Rokin ------------------------------------------------------------------------------------------------------------------------------------
  const w0 = 6.86, w1 = 16.3, wc = (w0 + w1) / 2, L = W.len, OS = 0.6, OB = 0.34;
  for (const [t0, t1, groups, sh, g1] of [[0, w0, [2.6, 5.27], 3.85, 3.8], [w1, L, [17.9, 20.75], 19.4, 19.35]] as [number, number, number[], number, number][]) {
    const g = new Wall(W, rect(t0, t1, BASE, GF), 'stone'); shop(g, sh, 4.15, t0 ? 0.75 : 1.05, 4.62, t0 > 0); g.done(0.32);
    const w = new Wall(W, rect(t0, t1, GF, EAVE), 'brick');
    for (const t of groups) for (const y of [SECOND, THIRD, FOURTH]) group(w, t, 1.25, y);
    group(w, g1, 3.95, FIRST, 8, 3); w.done();
    W.band(t0, t1, BASE, 0.55, 0.07, 'stone'); belts(W, t0, t1); crown(W, t0 ? t0 : -0.4, t0 ? t1 + 0.4 : t1);
    const drain = t0 ? t0 + 0.14 : t1 - 0.14; W.box(drain - 0.06, drain + 0.06, 0.4, EAVE - 1.5, 0, 0.12, 'concrete');
    dormer(W, t0 ? 18.4 : 4.7, -0.3);
  }
  awning(W, 19.35, 4.0, 7.72, 0.5, 0.85, 0.08);
  const C = new Wall(W, rect(w0, w1, BASE, GF), 'stone', OS), portal = round(wc, 2.55, 0.12, 4.05);
  for (const t of [wc - 3.2, wc + 3.2]) archShop(C, round(t, 1.5, 0.9, 3.65), false);
  C.cut(portal, () => {
    W.face(outline(portal, 0, 14), [], OS - 0.6, 'glass'); W.rim(outline(portal), OS - 0.6, OS - 0.3, 'stone', true);
    for (const t of [wc - 0.62, wc + 0.62]) W.box(t - 0.04, t + 0.04, 0.12, 2.75, OS - 0.6, OS - 0.5, 'frame');
    W.box(wc - 1.27, wc + 1.27, 2.7, 2.82, OS - 0.6, OS - 0.48, 'frame');
    W.hood(portal, 'stone', 0.42, 0.1, 0.02, OS); W.hood(portal, 'stone', 0.12, 0.16, 0.44, OS);
    for (const s of [-1, 1]) { W.column(wc + s * 1.48, OS + 0.05, 0.5, 2.5, 0.13, 'stone'); W.box(wc + s * 1.48 - 0.2, wc + s * 1.48 + 0.2, 2.5, 2.8, OS, OS + 0.24, 'stone'); W.box(wc + s * 1.48 - 0.2, wc + s * 1.48 + 0.2, 0, 0.5, OS, OS + 0.24, 'stone'); }
  });
  C.done(0.32);
  letters(W, 'GASSAN', wc, 5.1, OS + 0.06, 0.52, 0.52, 'greyBrick');
  for (const [t0, t1] of [[w0, wc - 1.75], [wc + 1.75, w1]]) W.band(t0, t1, BASE, 0.55, 0.08, 'stone', OS);
  for (const t of [w0, w1]) W.box(t - 0.01, t + 0.01, BASE, 10.5, 0, OS, 'stone');
  W.run([[OS, GF - 0.12], [OS + 0.12, GF - 0.12], [OS + 0.24, GF + 0.02], [OS + 0.24, GF + 0.08], [OS, GF + 0.14]], w0 - 0.05, w1 + 0.05, 'stone');
  clubBay(b, W, w0, w1, OS, OB, rect(w0, w1, GF, 10.5), 7);
  // the lit sign on the bay's Dam side
  W.box(w0 + 0.02, w0 + 0.42, 6.5, 10.0, OS, OS + 0.75, 'stone');
  { const a = W.at(w0 + 0.02, OS + 0.05), e = W.at(w0 + 0.02, OS + 0.75), side = new Front(b, e, a); [...'ROLEX'].forEach((ch, i) => { letters(W, ch, w0 + 0.22, 9.0 - i * 0.58, OS + 0.79, 0.4, 0.42, 'green'); letters(side, ch, 0.35, 9.0 - i * 0.58, 0.04, 0.4, 0.6, 'green'); }); W.box(w0 + 0.08, w0 + 0.36, 9.45, 9.75, OS + 0.75, OS + 0.79, 'gold'); }

  // --- the short return to the low south range ------------------------------------------------------------------------------------------------
  const s0g = new Wall(S0, rect(0, S0.len, BASE, GF), 'stone'), door = round(1.75, 0.95, 0.35, 2.55);
  s0g.cut(door, () => { S0.glaze(door, {frame: 'frame', lights: 1, bar: 0.1}); S0.hood(door, 'stone', 0.18, 0.07); });
  for (const k of [-0.42, 0, 0.42]) light(s0g, 1.65 + k, 0.26, 3.35, 4.25);
  s0g.done(0.24); S0.box(0.95, 2.35, 3.15, 3.3, 0, 0.09, 'stone'); S0.box(1.15, 2.35, BASE, 0.33, 0, 0.35, 'stone');
  const s0w = new Wall(S0, rect(0, S0.len, GF, EAVE), 'brick'); for (const y of [FIRST, SECOND, THIRD, FOURTH]) group(s0w, 1.45, 0.95, y, 2); s0w.done();
  belts(S0, 0, S0.len); crown(S0, -0.4, S0.len);
  // --- low range: Rokin end with its shallow gable --------------------------------------------------------------------------------------------
  const sg = new Wall(SR, rect(0, SR.len, BASE, GF), 'stone'); shop(sg, 2.45, 2.9, 0.75, 4.7); sg.done(0.32);
  const rc = SR.len / 2, sw = new Wall(SR, [[0, GF], [SR.len, GF], [SR.len, LOW], [rc, LOW + 1.25], [0, LOW]], 'brick');
  for (const y of [FIRST, SECOND, THIRD]) group(sw, rc, 1.3, y); sw.done(); belts(SR, 0, SR.len);
  rakes(SR, rc, rc, LOW, LOW + 1.25, 0, 0.35); for (const k of [-0.2, 0, 0.2]) SR.box(rc + k - 0.05, rc + k + 0.05, 17.75, 18.25, 0, 0.05, 'dark');
  // --- low range: south front ----------------------------------------------------------------------------------------------------------------
  const SL = S.len, m0 = 4.65, m1 = 10.85, gl = m0 / 2, gr = (m1 + SL) / 2, lowApex = 20.7;
  const g = new Wall(S, rect(0, SL, BASE, GF), 'stone'); shop(g, 2.5, 3.2, 0.8, 4.75); shop(g, 13.05, 3.2, 0.8, 4.75);
  for (const [t, wd, dr] of [[5.95, 1.45, 0], [7.75, 1.6, 1], [9.55, 1.45, 0]] as const) {
    const h: Hole = {t, w: wd, y0: dr ? 0.05 : 0.7, y1: 3.15}; g.cut(h, () => S.glaze(h, {frame: 'frame', lights: dr ? 2 : 1, transoms: dr ? [2.4] : [], bar: 0.08, depth: 0.32}));
    const u: Hole = {t, w: wd, y0: 3.45, y1: 4.75, rise: 0.4}; g.cut(u, () => { S.glaze(u, {frame: 'frame', lights: 2, bar: 0.07, depth: 0.32}); S.hood(u, 'stone', 0.14, 0.09); });
  }
  g.done(0.32); belts(S, 0, SL);
  letters(S, 'GASSAN', 2.5, 5.3, 0.06, 0.46, 0.48, 'greyBrick'); letters(S, 'GASSAN', 13.05, 5.3, 0.06, 0.46, 0.48, 'greyBrick');
  for (const t of [m0 + 0.2, 6.85, 8.65, m1 - 0.2]) { S.box(t - 0.2, t + 0.2, 4.6, 5.2, 0, 0.35, 'stone'); S.box(t - 0.2, t + 0.2, 5.2, 5.6, 0, 0.75, 'stone'); }
  S.box(m0 - 0.1, m1 + 0.1, 5.6, 5.85, 0, 1.0, 'stone'); S.box(m0 - 0.1, m1 + 0.1, 6.68, 6.85, 0.82, 1.02, 'stone');
  S.dentils(m0, m1, 5.85, 6.68, 0.27, 0.45, 0.12, 'stone', 0.86); for (const t of [m0, m1]) S.box(t - 0.1, t + 0.1, 5.85, 6.68, 0, 1.0, 'stone');
  const U = new Wall(S, [[0, GF], [SL, GF], [SL, 17.6], [SL - 0.5, 17.6], [gr, lowApex], [m1 + 0.35, 17.6], [m1, 17.6], [m1, LOW], [m0, LOW], [m0, 17.6], [m0 - 0.35, 17.6], [gl, lowApex], [0.5, 17.6], [0, 17.6]], 'brick');
  for (const t of [gl, gr]) for (const y of [FIRST, SECOND, THIRD]) group(U, t, 1.3, y);
  for (const t of [6.0, 7.75, 9.5]) {
    group(U, t, 1.2, [6.98, 7.6, 7.85, 8.8]); group(U, t, 1.2, SECOND);
    for (const k of [-0.42, 0, 0.42]) { light(U, t + k, 0.26, 13.05, 13.85); light(U, t + k, 0.26, 15.6, 16.4); }
    S.box(t - 0.7, t + 0.7, 13.9, 14.05, 0, 0.07, 'stone'); S.box(t - 0.7, t + 0.7, 15.42, 15.56, 0, 0.1, 'stone'); S.box(t - 0.7, t + 0.7, 16.44, 16.6, 0, 0.07, 'stone');
  }
  for (const t of [gl, gr]) oculus(U, t, 18.5, 0.46, true);
  U.done();
  for (const [t, u] of [[m0 + 0.05, m0 - 0.2], [m1 - 0.05, m1 + 0.2]]) { S.box(u - 0.06, u + 0.06, 0.6, 16.9, 0, 0.13, 'concrete'); S.box(t - 0.25, t + 0.25, 16.8, 18.35, 0, 0.22, 'stone'); }
  S.band(m0, m1, 16.95, 17.05, 0.14, 'stone'); S.band(m0, m1, 17.05, 17.72, 0.05, 'ochre'); S.box(m0, m1, 17.72, 17.95, -0.3, 0.18, 'stone');
  { const n = 14, p = (m1 - m0 - 0.6) / n; for (let i = 0; i < n; i++) S.face(circle(m0 + 0.3 + (i + 0.5) * p, 17.38, 0.17, 6), [], 0.1, 'greyBrick'); }
  for (const t of [gl, gr]) { const h = t === gl ? m0 / 2 : (SL - m1) / 2; rakes(S, t, h, 17.6, lowApex, 0, 0.4); saddle(b, S, t, h, 17.6, lowApex, 0, 5.2, 0.4, 0); }
  roof(b, [P(R[39], 17.55), P(R[40], 17.55), P(R[41], 17.55), P([5.5, 15.5], 17.55), P(SE, 17.55)], 'bronze');
  // --- alley side ------------------------------------------------------------------------------------------------------------------------------
  const E0 = new Front(b, R[41], SE), e0g = new Wall(E0, rect(0, E0.len, BASE, GF), 'stone'); shop(e0g, 2.3, 2.6, 0.8, 4.7, false); e0g.done(0.32);
  const e0 = new Wall(E0, rect(0, E0.len, GF, 17.6), 'brick'); for (const y of [FIRST, SECOND, THIRD]) group(e0, 2.3, 1.25, y); e0.done(); belts(E0, 0, E0.len); E0.box(0, E0.len, 17.5, 17.75, -0.3, 0.12, 'stone');
  const ea = new Front(b, SE, E1), eb = new Front(b, E1, NE), eaW = new Wall(ea, rect(0, ea.len, BASE, EAVE), 'brick'), ebW = new Wall(eb, rect(0, eb.len, BASE, EAVE), 'brick');
  for (const y of [FIRST, SECOND, THIRD, FOURTH]) group(eaW, ea.len / 2, 1.25, y); eaW.done(); crown(ea, 0, ea.len);
  for (const t of [2, 5.2, 8.4]) group(ebW, t, 1.25, FOURTH); ebW.done(); eb.box(0, eb.len, EAVE - 0.2, EAVE + 0.1, 0, 0.2, 'stone');

  // --- the main block's south wall over the low range, with the third great gable ------------------------------------------------------------
  const ml = MS.len, gc = 7.95, gh = 4.3, kn = 0.75, uy = 17.0;
  const M = new Wall(MS, [[0, uy], [ml, uy], [ml, EAVE], [gc + gh, EAVE], [gc + gh, FOOT], [gc + gh - kn, FOOT], [gc, APEX], [gc - gh + kn, FOOT], [gc - gh, FOOT], [gc - gh, EAVE], [0, EAVE]], 'brick');
  for (const k of [-2.1, -0.7, 0.7, 2.1]) { const h: Hole = {t: gc + k, w: 0.8, y0: 20.9, y1: 22.7, rise: 0.2}; M.cut(h, () => { MS.glaze(h, {frame: 'frame', lights: 1, transoms: [21.9], bar: 0.06}); MS.hood(h, 'ochre', 0.2, 0.05, 0.02); }); }
  oculus(M, gc, 26.2, 0.72); M.done(); MS.band(gc - 2.9, gc + 2.9, 20.7, 20.84, 0.12, 'stone');
  crown(MS, 0, gc - gh); crown(MS, gc + gh, ml);
  for (const k of [-2.85, -1.4, 0, 1.4, 2.85]) MS.box(gc + k - 0.14, gc + k + 0.14, 22.6, 23.2, 0, 0.08, 'stone');
  letters(MS, 'TWENTY SEVEN', gc, 24.15, 0.08, 0.5, 0.52, 'gold');
  rakes(MS, gc, gh, FOOT, APEX, 0, kn); saddle(b, MS, gc, gh, FOOT, APEX, 0, 7, kn);
  dormer(MS, ml - 3.0, -0.3);

  // --- main roof: four slate slopes to a flat top ---------------------------------------------------------------------------------------------
  const e = EAVE, y = 32.2, tNW: P2 = [-4.9, -4.0], tN: P2 = [4.6, -2.6], tSW: P2 = [-7.3, 4.6], tSE: P2 = [3.0, 6.3], tNE: P2 = [7.4, -1.8];
  roof(b, [P(R[21], e), P(R[34], e), P(tSW, y), P(tNW, y)], 'slate');
  roof(b, [P(R[34], e), P(SE, e), P(tSE, y), P(tSW, y)], 'slate');
  roof(b, [P(SE, e), P(E1, e), P(tSE, y)], 'slate'); roof(b, [P(E1, e), P(NE, e), P(tNE, y), P(tSE, y)], 'slate');
  roof(b, [P(NE, e), P(D.at(TW[1], -3), e), P(tN, y), P(tNE, y)], 'slate'); roof(b, [P(D.at(TW[1], -3), e), P(NT, e), P(tN, y)], 'slate'); roof(b, [P(NT, e), P(R[21], e), P(tNW, y), P(tN, y)], 'slate');
  roof(b, [P(tNW, y), P(tSW, y), P(tSE, y), P(tNE, y), P(tN, y)], 'bronze');
  { const ch = new Front(b, [-5.7, -2.2], [-6.1, -0.4]); ch.box(0, 1.9, 30.4, 33.6, -0.9, 0, 'brick'); ch.quad([1.9, 30.4, -0.9], [0, 30.4, -0.9], [0, 33.6, -0.9], [1.9, 33.6, -0.9], 'brick'); ch.box(-0.1, 2.0, 33.6, 33.85, -1.0, 0.1, 'stone'); }
}

/** The tower: a square brick shaft, an eight-sided lantern of narrow lights under a stone cornice, and the ribbed copper dome with its crown. */
function tower(b: BuildingTools, D: Front, tm: number) {
  const [t0, t1] = TW, d = 5, H = 30.0, sides = [D, new Front(b, D.at(t1), D.at(t1, -d)), new Front(b, D.at(t1, -d), D.at(t0, -d)), new Front(b, D.at(t0, -d), D.at(t0))];
  sides.forEach((f, i) => {
    const a = i ? 0 : t0, e = i ? f.len : t1, c = i === 1 ? 1.4 : i ? f.len / 2 : tm, w = new Wall(f, rect(a, e, i ? (i === 2 ? 23 : i === 1 ? GF : 14) : GF, H), 'brick');
    if (!i) for (const [y0, y1, tr] of [[6.2, 8.6, 7.6], [10.3, 12.6, 11.5], [13.95, 16.35, 15.2], [17.5, 20.0, 18.8], [21.2, 23.65, 22.6]]) {
      for (const k of [-1.0, 0, 1.0]) { const wd = k ? 0.6 : 0.82; light(w, c + k, wd, y0, y1); f.box(c + k - wd / 2 - 0.09, c + k + wd / 2 + 0.09, tr, tr + 0.13, -0.2, 0.08, 'stone'); }
      f.band(c - 1.45, c + 1.45, y0 - 0.17, y0 - 0.02, 0.1, 'stone'); for (const k of [-1.42, -0.55, 0.55, 1.42]) f.box(c + k - 0.13, c + k + 0.13, y1 - 0.12, y1 + 0.3, 0, 0.07, 'stone');
      for (const k of [-0.55, 0.55]) f.box(c + k - 0.09, c + k + 0.09, y0, y1 - 0.12, 0, 0.05, 'stone');
    }
    if (i < 2) for (const k of [-0.62, 0, 0.62]) light(w, c + k, 0.44, 25.1, 26.75);
    if (i < 2) for (const k of [-0.93, -0.31, 0.31, 0.93]) f.box(c + k - 0.13, c + k + 0.13, 26.65, 27.1, 0, 0.07, 'stone');
    if (i < 2) f.band(c - 1.1, c + 1.1, 24.9, 25.04, 0.1, 'stone');
    w.done();
    f.band(a, e, 27.15, 27.35, 0.08, 'stone'); f.band(a - 0.08, e + 0.08, 28.55, 28.8, 0.16, 'stone'); f.band(a - 0.1, e + 0.1, H - 0.15, H + 0.12, 0.18, 'stone');
    if (!i) f.band(a, e, 9.9, 10.05, 0.09, 'stone');
  });
  const c = D.at((t0 + t1) / 2, -d / 2), lid = [D.at(t0), D.at(t1), D.at(t1, -d), D.at(t0, -d)].map(p => [p[0], H + 0.1, p[1]] as [number, number, number]);
  roof(b, lid, 'stone');
  const turn = Math.atan2(dmF.n[1], dmF.n[0]) + Math.PI / 8, r = 2.62, v = Array.from({length: 8}, (_, k) => [c[0] + r * Math.cos(turn + k * Math.PI / 4), c[1] + r * Math.sin(turn + k * Math.PI / 4)] as P2);
  v.forEach((p, k) => {
    const f = new Front(b, v[(k + 1) % 8], p), g = f.at(f.len / 2, 1), out = Math.hypot(g[0] - c[0], g[1] - c[1]) > r, q = out ? f : new Front(b, p, v[(k + 1) % 8]), m = q.len / 2, w = new Wall(q, rect(0, q.len, H, 35.0), 'brick');
    for (const s of [-0.55, 0, 0.55]) light(w, m + s, 0.32, 31.2, 33.5);
    for (const s of [-0.82, -0.275, 0.275, 0.82]) q.box(m + s - 0.12, m + s + 0.12, 33.4, 33.85, 0, 0.07, 'stone');
    w.done(0.2); q.band(0, q.len, 30.95, 31.1, 0.09, 'stone'); q.band(-0.03, q.len + 0.03, 34.1, 34.25, 0.08, 'stone'); q.dentils(0, q.len, 34.45, 34.75, 0.45, 0.5, 0.14, 'stone');
  });
  const add = (g: T.BufferGeometry, col: Col, y: number) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); b.add(n.translate(c[0], y, c[1]), col); };
  add(new T.CylinderGeometry(3.0, 2.75, 0.45, 16), 'stone', 34.95);
  const prof = [[2.55, 0], [2.52, 0.9], [2.38, 1.9], [2.1, 2.9], [1.65, 3.8], [1.0, 4.6], [0.25, 5.0], [0, 5.02]].map(([x, y]) => new T.Vector2(x, y));
  add(new T.LatheGeometry(prof, 16), 'copper', 35.17);
  add(new T.CylinderGeometry(2.58, 2.66, 0.14, 16), 'copper', 35.27); add(new T.CylinderGeometry(2.5, 2.6, 0.16, 16), 'copper', 36.5);
  for (let k = 0; k < 16; k++) { const a = Math.PI * k / 8, rib: number[] = []; for (let i = 1; i < 6; i++) { const [p, q] = [prof[i - 1], prof[i]], P3 = (u: T.Vector2, da: number, g: number) => [(u.x + g) * Math.cos(a + da / Math.max(u.x, 0.6)), u.y, (u.x + g) * Math.sin(a + da / Math.max(u.x, 0.6))]; for (const s of [-1, 1]) { const A = P3(p, 0, 0.09), B = P3(q, 0, 0.09), C = P3(p, 0.08 * s, -0.02), E = P3(q, 0.08 * s, -0.02); rib.push(...(s > 0 ? [...A, ...B, ...C, ...B, ...E, ...C] : [...A, ...C, ...B, ...B, ...C, ...E])); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(rib, 3)); g.computeVertexNormals(); add(g, 'copper', 35.17); }
  add(new T.CylinderGeometry(0.3, 0.42, 0.3, 8), 'copper', 40.25); add(new T.SphereGeometry(0.36, 10, 6), 'gold', 40.72); add(new T.CylinderGeometry(0.34, 0.2, 0.3, 8), 'gold', 41.2); add(new T.CylinderGeometry(0.03, 0.04, 0.45, 5), 'gold', 41.57);
}

export function buildIndustrieeleGrooteClub(_w: number, _d: number, b: BuildingTools) {
  setSink(0.04, true);
  try {
    const K = makeFrontKit(b, 0), c: Ctx = {K, b};
    shell(c);
    leftHouse(c);
    link(c);
    clubBlock(c);
    K.flush();
  } finally {
    setSink(0);
  }
}
