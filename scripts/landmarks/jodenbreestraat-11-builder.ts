import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, geom, ledgeStrip, opening, planFrame, resetFaces, strut, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {letters, setSink} from './nearbar-kit';

/**
 * Jodenbreestraat 11 (BAG pand 0363100012185418, 1996): shops and offices between the Jodenbreestraat (south-west), the
 * Valkenburgerstraat (south-east), the canal (north-east) and the Uilenburgerstraat (north-west).
 *
 * Plan and heights: the BAG ring and the 3DBAG levels in jodenbreestraat-11-footprints.json, written in the block's own frame:
 * u runs along the Jodenbreestraat front from its first brick front (viewer's left to right), v into the block, both in metres.
 * Fronts are read off municipal panoramas rectified on these planes (2017, 2020-2022, 2025):
 *  - Jodenbreestraat: three brick fronts of 3 x 3 windows with white sun screens over a colonnade of round grey columns, the
 *    shops 3.4 m back, a ribbed concrete fascia, and three tall green glass bays with a tilted glass canopy on top;
 *  - Jumbo corner and north-west side: brick over a dark stone base with wide shop windows;
 *  - south corner: a glass drum between two brick returns, two steel canopies, a terrace and the green glass fan;
 *  - Valkenburgerstraat: five brick-framed bays of three wide lights with ribbed spandrels;
 *  - canal: four end-on brick blocks (the middle two lower, each with a glazed stair slot), low links with French windows, and
 *    cream rendered office walls round the courts behind them;
 *  - all round the high parts a set-back glazed top floor under a thin oversailing roof.
 * Inferred: the far ends of the cream court walls (their window rhythm is copied from the parts the boat panoramas show).
 */
const O: P2 = [-64.046, -13.787], U: P2 = [0.8268, 0.5625], V: P2 = [0.5625, -0.8268];
const {A, fr, capUp, capDown} = planFrame(O, U, V);

type Row = [number, number];
/** Window sill and head per storey: the Jodenbreestraat fronts, the Valkenburgerstraat bays, every other brick wall. */
const ROWS_JB: Row[] = [[6.3, 8.8], [9.6, 12.1], [13.0, 15.45], [16.2, 18.2]];
const ROWS_VB: Row[] = [[6.1, 8.6], [9.4, 12.0], [12.75, 15.3], [16.2, 18.15]];
const ROWS: Row[] = [[6.75, 8.95], [10.0, 12.2], [13.25, 15.4], [16.4, 18.15]];
const BAND = 18.42, TOP = 20.3, FASCIA: Row = [5.0, 5.75], COURT = 6.1, WING_ROOF = 19.4;
const SHOP_V = 3.44;

/** Shallow sunk panel in a wall, returned as its own face, with the light band the building carries along its head. */
function panel(b: BuildingTools, F: Face, t0: number, t1: number, y0: number, y1: number, depth = 0.12, head = true): Face {
  F.holes.push({t0, t1, y0, y1, depth, back: null});
  const P = face(sub(F, t0, t1 - t0, -depth), y0, y1, F.c);
  if (head) band(b, F, t0 - 0.1, t1 + 0.1, y1, y1 + 0.2, 0.09, 'stone');
  return P;
}
/** Window cut into a face, its frame and bars one flat sheet 9 cm before the glass (the many office windows; a third of the triangles of `opening`). */
function light(b: BuildingTools, F: Face, t: number, y: number, w: number, h: number, vs: number[], hs: number[], depth = 0.2, bar = 0.07) {
  F.holes.push({t0: t - w / 2, t1: t + w / 2, y0: y, y1: y + h, depth, back: 'glass'});
  const o = 0.09 - depth, l = t - w / 2, r = t + w / 2, e = 0.08, q = (t0: number, t1: number, y0: number, y1: number) => ({pts: [[t0, y0, o], [t1, y0, o], [t1, y1, o], [t0, y1, o]] as [number, number, number][]});
  const xs = [l + e, ...vs.map(v => l + w * v), r - e];
  addPolys(b, F.f, [q(l, l + e, y, y + h), q(r - e, r, y, y + h), q(l + e, r - e, y, y + e), q(l + e, r - e, y + h - e, y + h),
    ...vs.map(v => q(l + w * v - bar / 2, l + w * v + bar / 2, y + e, y + h - e)),
    ...hs.flatMap(k => xs.slice(1).map((x, i) => q(xs[i] + (i ? bar / 2 : 0), x - (i + 2 < xs.length ? bar / 2 : 0), y + h * k - bar / 2, y + h * k + bar / 2)))], 'frame');
}
/** Light screen box over a window: front and underside only. */
const lintel = (b: BuildingTools, F: FR, t: number, y: number, w: number) => addPolys(b, F.f, [{pts: [[t - w / 2, y, 0.13], [t + w / 2, y, 0.13], [t + w / 2, y + 0.15, 0.13], [t - w / 2, y + 0.15, 0.13]]}, {pts: [[t - w / 2, y, 0], [t + w / 2, y, 0], [t + w / 2, y, 0.13], [t - w / 2, y, 0.13]]}, {pts: [[t - w / 2, y + 0.15, 0.13], [t + w / 2, y + 0.15, 0.13], [t + w / 2, y + 0.15, 0], [t - w / 2, y + 0.15, 0]]}], 'stone');
/** The office window: grey cross frame deep in its reveal, a light screen box above it, a dark sill. */
function office(b: BuildingTools, F: Face, t: number, [y0, y1]: Row, w: number, bar = 0.62) {
  light(b, F, t, y0, w, y1 - y0, [0.5], [bar]); lintel(b, F, t, y1, w + 0.12);
  ledgeStrip(b, F.f, t, y0 - 0.08, w + 0.1, 0.08, 0.08, 'frame');
}
/** White fabric screen let down over the upper half of a window, its lower part held out on arms. */
function screen(b: BuildingTools, F: FR, t: number, [, y1]: Row, w: number, drop: number) {
  const a = t - w / 2 + 0.04, c = t + w / 2 - 0.04, y = y1 - drop, tip: [number, number] = [y - 0.34, 0.72];
  addPolys(b, F.f, [{pts: [[a, y, -0.05], [c, y, -0.05], [c, y1, -0.05], [a, y1, -0.05]]}, {pts: [[a, tip[0], tip[1]], [c, tip[0], tip[1]], [c, y, -0.05], [a, y, -0.05]]}], 'white');
}
/** Fine projecting brick courses of the attic. */
const courses = (b: BuildingTools, F: FR, t0: number, t1: number) => { for (const y of [18.98, 19.42, 19.86]) band(b, F, t0, t1, y, y + 0.2, 0.06, 'brick'); };
/** Ribbed concrete fascia: a body, three ribs and a coping. */
function ribbed(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, proj: number) {
  band(b, F, t0, t1, y0, y1 - 0.14, proj, 'concrete');
  const n = 3, p = (y1 - y0 - 0.34) / n;
  for (let i = 0; i < n; i++) ledgeStrip(b, F.f, (t0 + t1) / 2, y0 + 0.16 + i * p, t1 - t0 - 0.1, p * 0.5, 0.06, 'stone', proj);
  band(b, F, t0, t1, y1 - 0.14, y1, proj + 0.12, 'stone');
}
/** Curtain wall: glass sheet with a grid of steel mullions standing proud; `ts` mullion positions, `ys` transoms. */
function curtain(b: BuildingTools, F: FR, y0: number, y1: number, ts: number[], ys: number[], o: {glass?: Col; bar?: Col; mw?: number; md?: number} = {}) {
  wall(b, F, y0, y1, o.glass ?? 'canopyGlass');
  const w = o.mw ?? 0.16, d = o.md ?? 0.12, c = o.bar ?? 'copper';
  for (const t of ts) band(b, F, Math.max(0, t - w / 2), Math.min(F.len, t + w / 2), y0, y1, d, c);
  for (const y of ys) band(b, F, 0, F.len, y - 0.07, y + 0.07, d * 0.6, c, [false, false]);
}

/** Ring moved outward (positive) or inward per edge; collinear neighbours with different moves keep a step (two points per vertex). */
function shift(ring: P2[], d: (edge: number) => number): P2[] {
  const n = ring.length, line = (i: number) => {
    const p = ring[i], q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], k = d(i);
    return {p: [p[0] + t[1] * k, p[1] - t[0] * k] as P2, t, k};
  };
  return ring.flatMap((v, i): P2[] => {
    const a = line((i + n - 1) % n), c = line(i), x = a.t[0] * c.t[1] - a.t[1] * c.t[0];
    if (Math.abs(x) < 1e-3) return [[v[0] + a.t[1] * a.k, v[1] - a.t[0] * a.k], c.p];
    const s = ((c.p[0] - a.p[0]) * c.t[1] - (c.p[1] - a.p[1]) * c.t[0]) / x, m: P2 = [a.p[0] + a.t[0] * s, a.p[1] + a.t[1] * s];
    return [m, m];
  });
}
/** Sloped or flat sheet between two rings of `shift`, at heights y0 and y1. */
function skirt(b: BuildingTools, r0: P2[], y0: number, r1: P2[], y1: number, c: Col, up: boolean) {
  const pos: number[] = [], at = (p: P2, y: number) => { const q = A(p[0], p[1]); return [q[0], y, q[1]]; };
  r0.forEach((p, i) => {
    const j = (i + 1) % r0.length, q = [at(p, y0), at(r0[j], y0), at(r1[j], y1), at(r1[i], y1)];
    for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) {
      const [a, e, f] = t, m = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], k = [f[0] - a[0], f[1] - a[1], f[2] - a[2]];
      if (Math.hypot(m[1] * k[2] - m[2] * k[1], m[2] * k[0] - m[0] * k[2], m[0] * k[1] - m[1] * k[0]) < 1e-3) continue;
      const ny = m[2] * k[0] - m[0] * k[2];
      pos.push(...a, ...((ny > 0) === up || Math.abs(ny) < 1e-6 ? [...e, ...f] : [...f, ...e]));
    }
  });
  b.add(geom(pos), c);
}

const box = (b: BuildingTools, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: Col, roof: Col = c) => {
  const r: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  r.forEach((p, i) => wall(b, fr(p, r[(i + 1) % 4]), y0, y1, c)); capUp(b, r, y1, roof);
};

/** One brick front on the Jodenbreestraat: three groups of three windows, narrow slots in the piers between them. */
function streetFront(b: BuildingTools, u0: number, u1: number, seed: number) {
  const F = face(fr([u0, 0], [u1, 0]), FASCIA[0], TOP, 'brick'), mid = F.len / 2;
  for (const g of [-1, 0, 1]) {
    const c = mid + g * 7.35, P = panel(b, F, c - 2.75, c + 2.75, FASCIA[1], BAND);
    for (const k of [-1, 0, 1]) ROWS_JB.forEach((r, s) => {
      const t = 2.75 + k * 1.87, w = 1.36;
      office(b, P, t, r, w);
      if (s === 0) P.holes.push({t0: t - w / 2, t1: t + w / 2, y0: FASCIA[1] + 0.02, y1: r[0] - 0.1, depth: 0.1, back: 'stone'});
      const n = (seed * 5 + (g + 1) * 7 + (k + 1) * 3 + s * 4) % 9;
      if (n < 4) screen(b, P, t, r, w, n < 2 ? 1.15 : 0.8);
    });
  }
  for (const t of [mid - 3.675, mid + 3.675, 0.75, F.len - 0.75]) F.holes.push({t0: t - 0.24, t1: t + 0.24, y0: FASCIA[1], y1: 18.6, depth: 0.1, back: 'brick'});
  courses(b, F, 0.02, F.len - 0.02);
}

/** Tall green glass bay standing out of the front over the colonnade, its steel tray, terrace rail and tilted glass canopy. */
function glassBay(b: BuildingTools, u0: number, u1: number, back: number) {
  const out = -0.6, y0 = 6.05, y1 = 20.0, w = u1 - u0, ys = [9.6, 12.95, 16.35];
  const front = fr([u0, out], [u1, out]), west = fr([u0, back], [u0, out]), east = fr([u1, out], [u1, 0]);
  const cuts = [0.08, w * 0.355, w * 0.74, w - 0.08];
  curtain(b, front, y0, y1, cuts, ys, {mw: 0.24, md: 0.16});
  curtain(b, west, y0, y1, back > 1 ? [0.08, west.len * 0.33, west.len * 0.66, west.len - 0.08] : [0.08, west.len - 0.08], ys);
  curtain(b, east, y0, y1, [0.08, east.len - 0.08], ys);
  const ring: P2[] = [[u0 - 0.12, out - 0.14], [u1 + 0.12, out - 0.14], [u1 + 0.12, back], [u0 - 0.12, back]];
  for (const [a, c, bot, top] of [[y0 - 0.3, y0, 'copper', 'copper'], [y1, y1 + 0.28, 'copper', 'slate']] as [number, number, Col, Col][]) {
    ring.forEach((p, i) => { if (i !== 2) wall(b, fr(p, ring[(i + 1) % 4]), a, c, 'copper'); });
    capDown(b, ring, a, bot); capUp(b, ring, c, top);
  }
  const R = fr([u0, out + 0.05], [u1, out + 0.05]);
  for (const y of [20.75, 21.1]) band(b, R, 0, w, y, y + 0.05, 0.05, 'copper');
  for (let i = 0; i <= 4; i++) band(b, R, 0.02 + (w - 0.1) * i / 4, 0.08 + (w - 0.1) * i / 4, y1 + 0.28, 21.1, 0.05, 'copper');
  tilted(b, u0 + 0.1, u1 - 0.1);
}
/** Canopy of a glass bay: a green glass sheet in a steel grid, rising towards the street, on two posts. */
function tilted(b: BuildingTools, u0: number, u1: number) {
  const v0 = 1.75, v1 = -1.75, y = (v: number) => 22.98 + (v0 - v) * 0.24;
  const P = (u: number, v: number, dy: number) => { const q = A(u, v); return [q[0], y(v) + dy, q[1]] as [number, number, number]; };
  const pos: number[] = [], q = (a: number[], c: number[], d: number[], e: number[]) => pos.push(...a, ...c, ...d, ...a, ...d, ...e);
  q(P(u0, v1, 0), P(u1, v1, 0), P(u1, v0, 0), P(u0, v0, 0));
  b.add(geom(pos), 'green');
  for (let i = 0; i <= 4; i++) { const u = u0 + (u1 - u0) * i / 4; strut(b, P(u, v0, 0), P(u, v1, 0), 0.07, 'copper', 4); }
  for (let i = 0; i <= 2; i++) { const v = v0 + (v1 - v0) * i / 2; strut(b, P(u0, v, 0), P(u1, v, 0), 0.07, 'copper', 4); }
  for (const u of [u0 + 0.5, u1 - 0.5]) { const g = A(u, 0); strut(b, [g[0], 20.2, g[1]], P(u, 0, 0), 0.06, 'copper', 5); }
}

/** Colonnade: columns, soffit, raised floor with two steps, and the shops set back behind it. */
function colonnade(b: BuildingTools, u0: number, u1: number) {
  const F = fr([u0, 0], [u1, 0]), n = Math.round((u1 - u0) / 1.84), pitch = (u1 - u0) / n;
  ribbed(b, F, 0, F.len, FASCIA[0], FASCIA[1], 0.28);
  for (let i = 0; i <= n; i++) { const u = Math.min(u1 - 0.25, Math.max(u0 + 0.25, u0 + i * pitch)), p = A(u, 0.1); strut(b, [p[0], 0.38, p[1]], [p[0], 5.0, p[1]], 0.18, 'copper', 8); }
  const strip = (v0: number, v1: number): P2[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  capDown(b, strip(-0.28, SHOP_V), FASCIA[0], 'pink');
  for (const [k, v] of [[0, -0.2], [1, -0.5]] as const) {
    const y = 0.4 - k * 0.2;
    wall(b, fr([u0, v], [u1, v]), 0, y, 'concrete'); wall(b, fr([u0, k ? -0.2 : SHOP_V], [u0, v]), 0, y, 'concrete'); wall(b, fr([u1, v], [u1, k ? -0.2 : SHOP_V]), 0, y, 'concrete');
    capUp(b, strip(v, k ? -0.2 : SHOP_V), y, 'concrete');
  }
  const S = face(fr([u0, SHOP_V], [u1, SHOP_V]), 0.4, 5.0, 'bronze');
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * pitch, door = i % 6 === 2;
    opening(b, S, t, door ? 0.42 : 0.75, pitch - 0.16, door ? 4.33 : 4.0, {depth: 0.14, frame: 'dark', edge: 0.06, cols: door ? 2 : 1, bars: [door ? 2.85 : 2.55], bar: 0.08});
  }
}
/** Oval shop sign hung under the fascia, square to the street. */
function oval(b: BuildingTools, u: number, c: Col, text = '', ink: Col = 'stone') {
  const F = fr([u - 1, -0.12], [u + 1, -0.12]), ring = (r: number, o: number): [number, number, number][] => Array.from({length: 14}, (_, k) => [1 + r * 0.72 * Math.cos(k * Math.PI / 7), 4.32 + r * 0.42 * Math.sin(k * Math.PI / 7), o]);
  const f = ring(1, 0.09), k = ring(1, -0.09);
  addPolys(b, F.f, [{pts: f}, {pts: k.slice().reverse()}, ...f.map((p, i) => ({pts: [k[i], k[(i + 1) % 14], f[(i + 1) % 14], p]}))], c);
  band(b, F, 0.96, 1.04, 4.7, 5.0, 0.04, 'copper');
  if (text) { const px = Math.min(0.07, 1.05 / (text.length * 6 - 1)); letters(b, F.f, text, 1, 4.32 - 3.5 * px, 0.09, px, 0.05, ink); }
}

/** Dark stone shop base under brick: wide windows, a door bay, the light cornice above. */
function stoneBase(b: BuildingTools, F: FR, wide: Row[], doors: number[] = []) {
  const S = face(F, 0, 5.5, 'greyBrick');
  wide.forEach(([a, c], i) => {
    const d = doors.includes(i);
    opening(b, S, (a + c) / 2, d ? 0.25 : 0.95, c - a, d ? 5.0 : 4.3, {depth: 0.3, cols: 2, bars: [d ? 3.0 : 2.85], edge: 0.1, bar: 0.09});
    if (!d) band(b, S, a - 0.06, c + 0.06, 0.83, 0.95, 0.09, 'stone');
  });
  band(b, F, 0, F.len, 5.5, 5.62, 0.1, 'stone', [true, true]); band(b, F, 0, F.len, 5.62, 5.88, 0.05, 'concrete'); band(b, F, 0, F.len, 5.88, 6.0, 0.14, 'stone');
}
/** Brick wall with the light band and rows of office windows at `ts`. */
function officeWall(b: BuildingTools, F: Face, ts: number[], p0: number, p1: number, y0: number, w = 1.2) {
  const P = panel(b, F, p0, p1, y0, BAND);
  for (const t of ts) for (const r of ROWS) office(b, P, t - p0, r, w);
  return P;
}

function jumboCorner(b: BuildingTools) {
  const F = fr([-18, SHOP_V], [-5.77, SHOP_V]), W = face(F, 6.0, TOP, 'brick');
  officeWall(b, W, [4.45, 6.3, 8.1, 9.9], 1.2, 11.7, 6.02); courses(b, W, 0.02, W.len - 0.02);
  stoneBase(b, F, [[4.0, 6.8], [7.5, 10.3]], [1]);
  band(b, F, 7.6, 10.2, 3.55, 4.25, -0.12, 'dark'); // sign board inside the door bay
  letters(b, F.f, 'JUMBO', 8.9, 3.66, -0.12, 0.068, 0.06, 'gold');
  // north-west side: the same base and brick, fourteen window columns, then the blank canal tower behind a 1 m notch
  const N = fr([-18, 37.35], [-18, SHOP_V]), B = face(N, 6.0, TOP, 'brick'), at = (t: number) => t - 7.05;
  officeWall(b, B, [11.5, 13.2, 14.9, 16.5, 19.7, 21.35, 23.0, 24.7, 27.8, 29.5, 31.2, 32.85, 35.8, 37.5].map(at), 2.4, 32.7, 6.02); courses(b, B, 0.02, N.len - 0.02);
  stoneBase(b, N, ([[11.0, 13.65], [14.35, 17.0], [19.3, 21.95], [22.65, 25.3], [27.35, 30.0], [30.7, 33.35], [35.5, 38.15]] as Row[]).map(([a, c]) => [at(a), at(c)] as Row));
  const tw = face(fr([-18, 45.3], [-18, 39.7]), 0, TOP, 'brick');
  tw.holes.push({t0: 1.2, t1: 4.4, y0: 4.6, y1: 18.6, depth: 0.12, back: 'brick'});
  opening(b, tw, 2.8, 0.05, 2.1, 3.6, {depth: 0.7, back: 'dark', cols: 2, bars: [2.5], edge: 0.09});
  wall(b, fr([-18, 39.7], [-17.05, 39.7]), 0, TOP, 'brick'); wall(b, fr([-17.05, 37.35], [-18, 37.35]), 0, TOP, 'brick');
  const slot = fr([-17.05, 39.7], [-17.05, 37.35]); wall(b, slot, 0, 4.2, 'brick'); curtain(b, slot, 4.2, TOP, [0.08, 1.17, 2.27], [6.7, 9.9, 13.2, 16.4], {glass: 'glass', md: 0.06});
}

/** Corner of Jodenbreestraat and Valkenburgerstraat: glass drum between brick returns, steel canopies, terrace, green fan. */
const C0: P2 = [83.13, 9.1], R_GLASS = 6.05;
const L0: P2 = [83.07, 0], C1: P2 = [91.42, 5.71], C2: P2 = [109.12, 45.4];
// where the brick returns meet the drum
const into = (p: P2, d: P2): P2 => { const x = p[0] - C0[0], y = p[1] - C0[1], m = x * d[0] + y * d[1], s = -m - Math.sqrt(m * m - x * x - y * y + R_GLASS * R_GLASS); return [p[0] + d[0] * s, p[1] + d[1] * s]; };
const L = into(L0, [0, 1]), Q = into(C1, [-(C2[1] - C1[1]) / 43.46, (C2[0] - C1[0]) / 43.46]);
function corner(b: BuildingTools) {
  wall(b, fr(L0, L), FASCIA[0], TOP, 'brick'); wall(b, fr(Q, C1), 0, TOP, 'brick');
  const ang = (p: P2) => Math.atan2(p[1] - C0[1], p[0] - C0[0]), a0 = ang(L), a1 = ang(Q), N = 8;
  const pt = (r: number, k: number, n = N): P2 => { const a = a0 + (a1 - a0) * k / n; return [C0[0] + r * Math.cos(a), C0[1] + r * Math.sin(a)]; };
  for (let k = 0; k < N; k++) {
    const F = fr(pt(R_GLASS, k), pt(R_GLASS, k + 1)), m = k % 2 ? 0.1 : 0.26;
    for (const [y0, y1, ys] of [[6.25, 12.1, [9.2]], [12.75, 18.45, [15.6]]] as [number, number, number[]][]) {
      curtain(b, F, y0, y1, [], ys, {glass: 'glass', md: 0.12});
      band(b, F, 0, m / 2, y0, y1, 0.14, 'copper'); band(b, F, F.len - (k % 2 ? 0.26 : 0.1) / 2, F.len, y0, y1, 0.14, 'copper');
    }
    for (const [y0, y1, c] of [[5.0, 5.75, 'concrete'], [5.75, 6.25, 'copper'], [12.1, 12.75, 'copper'], [18.45, 19.2, 'copper']] as [number, number, Col][]) wall(b, F, y0, y1, c);
    // the set-back entrance below: tall lights over glass doors
    const E = face(fr(pt(4.9, k), pt(4.9, k + 1)), 0, 5.0, 'bronze');
    opening(b, E, E.len / 2, 0.06, E.len - 0.26, 2.35, {depth: 0.12, frame: k > 2 && k < 6 ? 'stone' : 'dark', cols: k > 2 && k < 6 ? 2 : 1, edge: 0.07});
    opening(b, E, E.len / 2, 2.6, E.len - 0.26, 2.3, {depth: 0.12, frame: 'dark', bars: [1.6], edge: 0.06});
  }
  const arc = (r: number): P2[] => Array.from({length: N + 1}, (_, k) => pt(r, k));
  // soffit under the drum, and the entrance hall's cheeks back to the shop line and to the brick return
  capDown(b, [...arc(R_GLASS), ...arc(4.9).reverse()], 5.0, 'pink');
  const E0 = pt(4.9, 0), E1 = pt(4.9, N);
  wall(b, fr([83.07, SHOP_V], E0), 0, 5.0, 'bronze'); wall(b, fr(E1, Q), 0, 5.0, 'bronze');
  // two canopies of curved steel with glass between the ribs, a third round the terrace
  for (const [y, r] of [[5.95, 7.15], [12.35, 7.0], [19.05, 6.9]] as const) {
    const inner = arc(R_GLASS), outer = arc(r);
    for (let k = 0; k < N; k++) { const q: P2[] = [outer[k], outer[k + 1], inner[k + 1], inner[k]]; capUp(b, q, y + 0.04, 'green'); capDown(b, q, y, 'green'); const F = fr(outer[k], outer[k + 1]); wall(b, F, y - 0.12, y + 0.16, 'copper'); wall(b, fr(outer[k + 1], outer[k]), y - 0.12, y + 0.16, 'copper'); }
    for (let k = 0; k <= N; k++) { const p = A(...inner[k]), q = A(...outer[k]); strut(b, [p[0], y - 0.02, p[1]], [q[0], y - 0.02, q[1]], 0.07, 'copper', 4); }
  }
  capUp(b, arc(R_GLASS), 19.2, 'slate'); wall(b, fr(L, Q), 19.2, TOP, 'brick');
  for (let k = 0; k < N; k++) { const F = fr(pt(6.75, k), pt(6.75, k + 1)); for (const y of [19.5, 19.8, 20.15]) band(b, F, 0, F.len, y, y + 0.06, 0.05, 'copper'); band(b, F, 0, 0.07, 19.1, 20.15, 0.05, 'copper'); }
  // the fan: green glass between steel ribs, rising from a foot on the terrace edge to a wide rim over the street
  const n: P2 = [Math.sin(0.6), -Math.cos(0.6)], foot: P2 = [86.2, 4.75], half = 1.36, seg = 12, y0 = 21.9, y1 = 24.1, R = 5.2, base = Math.atan2(n[1], n[0]);
  const fan = (r: number, k: number): [number, number, number] => { const a = base - half + 2 * half * k / seg, p = A(foot[0] + r * Math.cos(a), foot[1] + r * Math.sin(a)); return [p[0], y0 + (y1 - y0) * (r / R) ** 0.8, p[1]]; };
  const tri: number[] = [], rs = [0.5, 1.9, 3.5, R];
  for (let k = 0; k < seg; k++) for (let i = 0; i + 1 < rs.length; i++) { const [p, q, s, t] = [fan(rs[i], k), fan(rs[i + 1], k), fan(rs[i + 1], k + 1), fan(rs[i], k + 1)]; tri.push(...p, ...s, ...q, ...p, ...t, ...s); }
  b.add(geom(tri), 'green');
  for (let k = 0; k <= seg; k++) for (let i = 0; i + 1 < rs.length; i++) strut(b, fan(rs[i], k), fan(rs[i + 1], k), k % 3 ? 0.05 : 0.08, 'copper', 4);
  for (const r of [3.5, R]) for (let k = 0; k < seg; k++) strut(b, fan(r, k), fan(r, k + 1), r === R ? 0.1 : 0.06, 'copper', 4);
  const f = A(...foot); strut(b, [f[0], 19.0, f[1]], [f[0], y0 + 0.5, f[1]], 0.4, 'copper', 10);
  for (const k of [2, 6, 10]) strut(b, [f[0], 20.4, f[1]], fan(3.5, k), 0.06, 'copper', 5);
}

/** Valkenburgerstraat: five brick-framed bays, three wide lights a storey, ribbed spandrels. */
function valkenburger(b: BuildingTools) {
  const F = face(fr(C1, C2), 0, TOP, 'brick'), bays: Row[] = [[3.6, 8.9], [11.2, 16.45], [18.65, 23.9], [26.25, 31.5], [33.85, 39.1]];
  bays.forEach(([a, c], i) => {
    const P = panel(b, F, a, c, 5.2, BAND, 0.14), w = c - a;
    ROWS_VB.forEach(([y0, y1], s) => {
      P.holes.push({t0: 0, t1: w, y0, y1, depth: 0.16, back: 'glass'});
      const S = sub(P, 0, w, -0.16);
      for (let k = 0; k <= 6; k++) { const t = w * k / 6, m = k % 2 ? 0.07 : 0.16; band(b, S, Math.max(0, t - m / 2), Math.min(w, t + m / 2), y0, y1, k % 2 ? 0.09 : 0.12, 'frame', [true, true]); }
      for (const y of [y0 + 0.05, y0 + (y1 - y0) * 0.6, y1 - 0.05]) band(b, S, 0, w, y - 0.05, y + 0.05, 0.08, 'frame', [false, false]);
      band(b, P, 0, w, y1, y1 + 0.13, 0.1, 'stone', [false, false]);
      const low = s ? ROWS_VB[s - 1][1] + 0.13 : 5.2;
      band(b, P, 0, w, low, y0, 0.06, 'concrete', [false, false]);
      const n = Math.max(2, Math.round((y0 - low) / 0.2)), p = (y0 - low) / n;
      for (let k = 0; k < n; k++) ledgeStrip(b, P.f, w / 2, low + (k + 0.3) * p, w, p * 0.45, 0.05, 'stone', 0.06);
    });
    F.holes.push({t0: a, t1: c, y0: 0.12, y1: 5.2, depth: 0.38, back: 'glass'});
    const S = sub(F, a, w, -0.38), door = i === 4;
    for (let k = 0; k <= 3; k++) band(b, S, Math.max(0, w * k / 3 - 0.09), Math.min(w, w * k / 3 + 0.09), 0.12, 5.2, 0.16, 'frame');
    for (let k = 0; k < 3; k++) band(b, S, w * (k + 0.5) / 3 - 0.04, w * (k + 0.5) / 3 + 0.04, door && k === 1 ? 0.12 : 3.1, 5.2, 0.1, 'frame');
    for (const y of [0.2, 3.1, 4.15, 5.12]) band(b, S, 0, w, y - 0.07, y + 0.07, 0.12, 'frame', [false, false]);
    if (door) for (const s of [-1, 1]) band(b, S, w / 2 + s * 0.4 - 0.32, w / 2 + s * 0.4 + 0.32, 0.12, 0.7, 0.07, 'frame');
  });
  for (let i = 0; i < 4; i++) { const t = (bays[i][1] + bays[i + 1][0]) / 2; F.holes.push({t0: t - 0.28, t1: t + 0.28, y0: 0.3, y1: 18.6, depth: 0.1, back: 'brick'}); }
  for (const [a, c] of [[0.7, 2.6], [40.2, 42.9]]) F.holes.push({t0: a, t1: c, y0: 0.3, y1: 18.6, depth: 0.1, back: 'brick'});
  courses(b, F, 0.02, F.len - 0.02);
}

/** Canal end of a block: brick, five storeys, the ground row tall over a stone coping and a darker quay wall. */
function tall(b: BuildingTools, P: Face, t: number, w: number, y0 = 1.75, y1 = 4.85) {
  light(b, P, t, y0, w, y1 - y0, [0.5], [0.74]); lintel(b, P, t, y1, w + 0.12); ledgeStrip(b, P.f, t, y0 - 0.08, w + 0.1, 0.08, 0.08, 'frame');
}
const quay = (b: BuildingTools, F: FR, t0: number, t1: number) => { band(b, F, t0, t1, 0, 1.4, 0.06, 'red'); band(b, F, t0, t1, 1.4, 1.62, 0.13, 'concrete'); };

function canalWing(b: BuildingTools, u0: number, u1: number) {
  const F = face(fr([u1, 45.35], [u0, 45.35]), 0, WING_ROOF + 0.95, 'brick'), m = F.len / 2, w = 1.18, P = panel(b, F, 1.05, F.len - 1.05, 1.62, BAND);
  for (const s of [-1, 1]) for (const o of [1.85, 3.55, 5.25]) { const t = m + s * o - 1.05; for (const r of ROWS) office(b, P, t, r, w); tall(b, P, t, w); }
  // stair slot: one glazed strip through four storeys
  opening(b, P, m - 1.05, 6.35, 1.35, 11.9, {depth: 0.2, cols: 2, bars: [2.3, 3.25, 5.5, 6.45, 8.8, 9.75], edge: 0.09, bar: 0.09});
  courses(b, F, 0.02, F.len - 0.02); quay(b, F, 0, F.len);
  // brick returns, then the cream court walls; roof behind a parapet
  for (const [p, q] of [[[u0, 45.35], [u0, 43.9]], [[u1, 43.9], [u1, 45.35]]] as [P2, P2][]) { wall(b, fr(p, q), 0, WING_ROOF + 0.95, 'brick'); band(b, fr(p, q), 0, 1.45, WING_ROOF + 0.95, WING_ROOF + 1.07, 0.06, 'stone'); }
  band(b, F, 0, F.len, WING_ROOF + 0.95, WING_ROOF + 1.07, 0.06, 'stone');
  courtWall(b, [u0, 43.9], [u0, 16.3], WING_ROOF + 0.95); courtWall(b, [u1, 16.3], [u1, 43.9], WING_ROOF + 0.95);
  capUp(b, [[u0, 16.3], [u1, 16.3], [u1, 45.35], [u0, 45.35]], WING_ROOF, 'slate');
  const back = fr([u0 + 0.25, 45.1], [u1 - 0.25, 45.1]); wall(b, back, WING_ROOF, WING_ROOF + 1.07, 'brick');
  for (const [p, q] of [[[u0 + 0.25, 16.3], [u0 + 0.25, 45.1]], [[u1 - 0.25, 45.1], [u1 - 0.25, 16.3]]] as [P2, P2][]) wall(b, fr(p, q), WING_ROOF, WING_ROOF + 1.07, 'ochre');
  for (const [p, q] of [[[u0, 16.3], [u0 + 0.25, 45.1]], [[u1 - 0.25, 16.3], [u1, 45.1]], [[u0, 45.1], [u1, 45.35]]] as [P2, P2][]) capUp(b, [p, [q[0], p[1]], q, [p[0], q[1]]], WING_ROOF + 1.07, 'stone');
}
/** Cream rendered office wall round a court: wide windows of three stacked lights, two by two. */
function courtWall(b: BuildingTools, p: P2, q: P2, top: number) {
  const F = face(fr(p, q), COURT, top, 'ochre'), n = Math.max(1, Math.floor((F.len - 1.2) / 3.45)), pitch = 3.45, t0 = (F.len - (n - 1) * pitch) / 2;
  for (let k = 0; k < n; k++) for (const [y0, y1] of ROWS) {
    light(b, F, t0 + k * pitch, y0 + 0.15, 2.45, y1 - y0 - 0.2, [0.5], [0.34, 0.67], 0.16, 0.06);
  }
}
/** Low link between two canal blocks: six French windows with railings under a ribbed concrete parapet. */
function link(b: BuildingTools, u0: number, u1: number, windows: boolean) {
  const F = face(fr([u1, 44.35], [u0, 44.35]), 0, 5.35, 'brick'), m = F.len / 2;
  ribbed(b, F, 0, F.len, 5.35, 6.5, 0.05);
  if (windows) for (const o of [-4.4, -2.64, -0.88, 0.88, 2.64, 4.4]) {
    tall(b, F, m + o, 1.12, 1.75, 4.6);
    for (const y of [2.05, 2.78]) band(b, F, m + o - 0.62, m + o + 0.62, y, y + 0.05, 0.12, 'copper');
    for (let k = 0; k <= 5; k++) band(b, F, m + o - 0.62 + k * 0.242, m + o - 0.59 + k * 0.242, 2.1, 2.78, 0.1, 'copper', [false, false]);
  } else {
    // car park: two gates, and the steel frame with the escape stair in front of the wall
    for (const s of [-1, 1]) opening(b, F, m + s * 2.3 + 0.8, 0.05, 3.9, 2.2, {depth: 0.6, back: 'dark', cols: 2, edge: 0.12});
    band(b, F, m - 4.2, m + 5.7, 2.4, 2.75, 0.14, 'stone');
    const at = (t: number, y: number, o: number): [number, number, number] => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, y, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];
    for (let k = 0; k <= 6; k++) { const t = 1.4 + k * 1.75; strut(b, at(t, 2.6, 0.95), at(t, 6.9, 0.95), 0.06, 'copper', 5); strut(b, at(t, 2.75, 0), at(t, 2.75, 1.0), 0.06, 'copper', 4); strut(b, at(t, 6.3, 0), at(t, 6.3, 1.0), 0.06, 'copper', 4); }
    for (const y of [2.75, 4.7, 6.8]) strut(b, at(1.4, y, 0.95), at(11.9, y, 0.95), 0.05, 'copper', 4);
    for (const d of [0.25, 0.8]) for (const y of [0, 0.95]) strut(b, at(2.0, 2.8 + y, d), at(8.4, 6.4 + y, d), 0.06, 'copper', 4);
  }
  capUp(b, [[u0, 16.3], [u1, 16.3], [u1, 44.35], [u0, 44.35]], COURT, 'slate');
  wall(b, fr([u0, 44.05], [u1, 44.05]), COURT, 6.5, 'concrete'); capUp(b, [[u0, 44.05], [u1, 44.05], [u1, 44.35], [u0, 44.35]], 6.5, 'stone');
}

function canalSide(b: BuildingTools) {
  // north-west block
  const N = face(fr([7.25, 45.3], [-18, 45.3]), 0, TOP, 'brick'), P = panel(b, N, 1.3, 23.6, 1.62, BAND);
  for (const u of [4.55, 2.65, 0.75, -2.4, -4.35, -6.25, -8.15, -11.25, -13.1, -15.0]) { const t = 7.25 - u - 1.3; for (const r of ROWS) office(b, P, t, r, 1.2); tall(b, P, t, 1.2); }
  courses(b, N, 0.02, N.len - 0.02); quay(b, N, 0, N.len);
  wall(b, fr([7.25, 43.9], [7.25, 45.3]), 0, TOP, 'brick'); courtWall(b, [7.25, 16.3], [7.25, 43.9], TOP);
  link(b, 7.25, 20.54, true); canalWing(b, 20.54, 35.72); link(b, 35.72, 49.0, true); canalWing(b, 49.0, 64.18); link(b, 64.18, 77.46, false);
  // south-east block: three groups of three, a glass slot, the blank corner tower
  const E = face(fr([99.16, 45.4], [77.46, 45.4]), 0, TOP, 'brick'), Q = panel(b, E, 1.0, 20.6, 6.0, BAND);
  for (const u of [96.75, 94.95, 93.2, 90.25, 88.45, 86.65, 83.75, 81.95, 80.15]) for (const r of ROWS) office(b, Q, 99.16 - u - 1.0, r, 1.2);
  for (const [t, w, h] of [[2.6, 3.0, 3.6], [6.6, 3.0, 3.6], [18.6, 2.4, 3.4]]) { opening(b, E, t, 0.05, w, h, {depth: 0.35, back: 'copper', frame: 'frame', edge: 0.1, bars: [0.7, 1.4, 2.1, 2.8]}); band(b, E, t - w / 2 - 0.1, t + w / 2 + 0.1, h + 0.05, h + 0.25, 0.1, 'stone'); }
  courses(b, E, 0.02, E.len - 0.02);
  const T1 = face(fr(C2, [101.56, 45.4]), 0, TOP, 'brick'); T1.holes.push({t0: 1.1, t1: 6.5, y0: 4.2, y1: 18.6, depth: 0.12, back: 'brick'});
  opening(b, T1, 2.2, 0.05, 1.1, 2.7, {depth: 0.3, back: 'copper', bars: [2.1]});
  opening(b, T1, 5.0, 0.05, 2.2, 3.0, {depth: 0.3, back: 'copper', cols: 2, bars: [2.3]});
  wall(b, fr([101.56, 45.4], [101.56, 44.46]), 0, TOP, 'brick'); wall(b, fr([99.16, 44.46], [99.16, 45.4]), 0, TOP, 'brick');
  curtain(b, fr([101.56, 44.46], [99.16, 44.46]), 0, TOP, [0.08, 1.2, 2.32], [3.3, 6.5, 9.7, 13.0, 16.2], {md: 0.06});
  wall(b, fr([77.46, 45.4], [77.46, 43.9]), 0, TOP, 'brick'); courtWall(b, [77.46, 43.9], [77.46, 18.6], TOP);
  // the back of the street block over each court, and the glass stair drum in the last corner
  for (const [a, c] of [[20.54, 7.25], [49.0, 35.72], [75.2, 64.18]]) courtWall(b, [a, 16.3], [c, 16.3], TOP);
  for (const [a, c] of [[35.72, 20.54], [64.18, 49.0]]) wall(b, fr([a, 16.3], [c, 16.3]), WING_ROOF, TOP, 'ochre');
  const n = 7, d = (k: number): P2 => { const a = Math.PI * (0.5 + 0.5 * k / n); return [77.46 + 2.3 * Math.cos(a), 16.3 + 2.3 * Math.sin(a)]; };
  for (let k = 0; k < n; k++) curtain(b, fr(d(k), d(k + 1)), COURT, 21.7, [0.04], [9.4, 12.6, 15.8, 19.0], {glass: 'glass', mw: 0.1, md: 0.08});
  capUp(b, [[77.46, 16.3], ...Array.from({length: n + 1}, (_, k) => d(k))], 21.7, 'slate');
}

/** The set-back glazed top floor and the thin roof that sails over the walls, notched behind the bays and the corner terrace. */
function topFloor(b: BuildingTools) {
  const W: P2[] = [[-18, SHOP_V], [-5.77, SHOP_V], [-5.77, 0], [0, 0], [24.67, 0], [29.37, 0], [53.92, 0], [58.72, 0], L0, L, Q, C1, C2, [77.46, 45.4], [77.46, 16.3], [7.25, 16.3], [7.25, 45.3], [-18, 45.3]];
  const notch = new Set([1, 2, 4, 6]), bend = new Set([8, 9, 10]); // behind the bays; round the corner terrace
  const glass = shift(W, i => (notch.has(i) ? -2.1 : -1.3)), eave = shift(W, i => (notch.has(i) ? -1.7 : bend.has(i) ? -0.5 : 0.85)), rim = shift(W, () => 0), cop = shift(W, () => -0.3);
  skirt(b, rim, TOP + 0.12, cop, TOP + 0.12, 'stone', true); skirt(b, cop, TOP + 0.02, glass, TOP + 0.02, 'slate', true); skirt(b, cop, TOP + 0.02, cop, TOP + 0.12, 'stone', true);
  W.forEach((p, i) => { if (!notch.has(i) && !bend.has(i)) band(b, fr(p, W[(i + 1) % W.length]), 0, Math.hypot(W[(i + 1) % W.length][0] - p[0], W[(i + 1) % W.length][1] - p[1]), TOP, TOP + 0.12, 0.08, 'stone'); });
  const inY = 22.0, outY = 22.67, top = 22.85;
  glass.forEach((p, i) => {
    const q = glass[(i + 1) % glass.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 0.05) return;
    const F = fr(p, q); wall(b, F, TOP + 0.02, inY, 'glass');
    band(b, F, 0, l, TOP + 0.02, TOP + 0.2, 0.08, 'frame', [false, false]); band(b, F, 0, l, inY - 0.12, inY, 0.08, 'frame', [false, false]);
    const n = Math.max(1, Math.round(l / 1.25)); for (let k = 0; k <= n; k++) { const t = Math.min(l - 0.06, Math.max(0.06, l * k / n)); addPolys(b, F.f, [{pts: [[t - 0.06, TOP + 0.2, 0.08], [t + 0.06, TOP + 0.2, 0.08], [t + 0.06, inY - 0.12, 0.08], [t - 0.06, inY - 0.12, 0.08]]}], k % 2 ? 'frame' : 'copper'); }
  });
  skirt(b, glass, inY, eave, outY, 'stone', false); // the underside is drawn in shade: light, or it reads as a black slab
  eave.forEach((p, i) => { const q = eave[(i + 1) % eave.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.05) wall(b, fr(p, q), outY, top, 'copper'); });
  capUp(b, eave.filter((p, i) => { const q = eave[(i + 1) % eave.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-3; }), top, 'slate');
  // plant on the roofs, from the 3DBAG levels
  for (const [u0, u1, v0, v1, y1, y0] of [[-9.9, -7, 9.8, 13.2, 24.1, top], [-7, 0.1, 9.9, 13, 25.6, top], [75.6, 80.8, 10.2, 16.2, 25.7, top], [90.4, 93.0, 19, 26, 25.1, top], [23, 26.7, 17.3, 27.4, 22.2, WING_ROOF], [30.5, 32, 16.8, 25.7, 20.75, WING_ROOF], [51.2, 52.8, 16.8, 21.6, 20.8, WING_ROOF], [55.4, 57.4, 17.7, 25.5, 20.9, WING_ROOF], [57.2, 60.8, 36.3, 42, 20.4, WING_ROOF]] as number[][]) box(b, u0, u1, v0, v1, y0, y1, 'copper', 'slate');
  // flagpoles behind the fan
  for (const [u, v] of [[82.2, 8.2], [85.2, 10.4]]) { const p = A(u, v); strut(b, [p[0], top, p[1]], [p[0], 28.6, p[1]], 0.06, 'stone', 5); }
}

export function buildJodenbreestraat11(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  resetFaces(); setSink(0);
  streetFront(b, 0, 24.67, 1); streetFront(b, 29.37, 53.92, 2); streetFront(b, 58.72, 83.07, 4);
  glassBay(b, -5.77, 0, SHOP_V); glassBay(b, 24.67, 29.37, 0); glassBay(b, 53.92, 58.72, 0);
  colonnade(b, -5.77, 83.07);
  oval(b, -0.6, 'gold', 'JUMBO', 'dark'); oval(b, 3.9, 'stone', 'ETOS', 'dark'); oval(b, 11, 'stone'); oval(b, 19.7, 'stone'); oval(b, 27, 'gold'); oval(b, 34.4, 'gold');
  for (const u of [42.9, 49.7, 57.2]) oval(b, u, 'blue', 'AH'); oval(b, 71.4, 'dark', 'GALL');
  jumboCorner(b); corner(b); valkenburger(b); canalSide(b); topFloor(b);
  flushFaces(b);
}
