/**
 * The 2011 complex on the Eerste Constantijn Huygensstraat (BAG pand 0363100012095320): Hotel Mosaic on the canal and, across a parking lane,
 * the Mentrum centre at number 38. One BAG outline wraps both, so they are one model.
 *
 * Plan and heights: BAG and 3DBAG LoD2.2 (hotel wings 21.8 m, its glass 20.2 m; Mentrum blocks 21.7 m, its rear garden terraces 18.4 / 15.1 /
 * 11.9 / 8.4 m, podium and canopy 6 m). Fronts read off rectified Gemeente Amsterdam panoramas (CC BY 4.0):
 *  - Mentrum: recording_2025-07-31_08-46-40_00898 (street front), _02064 (north side), _02080 (south side, the mirror of the north), _02185 (rear);
 *    the leaning ladder with the climber on top from _00898 and _00903.
 *  - Hotel: _01096 (street front), _02066 (balcony side), TMX7316010203-000199_pano_0002_000371 (canal side, leaf-off), _02187 and _02183 (rear).
 * The two inner courts are visible from no street: plain window rows.
 *
 * Native metres from the anchor, x east, z south. Each building has its own plan axes: `s` along the street front, `d` into the block.
 */
import type {BuildingTools} from './cultural-builders';
import {Bow, Front, outline, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

const C = {brick: 'brick', hotel: 'greyBrick', granite: 'ochre', conc: 'stone', steel: 'concrete', curtain: 'canopyGlass', screen: 'dark', timber: 'bronze', letters: 'red'} as const satisfies Record<string, Col>;
type Plan = (s: number, d: number) => P2;
const plan = (o: P2, s1: P2, d1: P2): Plan => {
  const L = Math.hypot(s1[0] - o[0], s1[1] - o[1]), K = Math.hypot(d1[0] - o[0], d1[1] - o[1]);
  return (s, d) => [o[0] + (s1[0] - o[0]) * s / L + (d1[0] - o[0]) * d / K, o[1] + (s1[1] - o[1]) * s / L + (d1[1] - o[1]) * d / K];
};
/** A level roof over a rectangle of the plan. */
const deck = (b: BuildingTools, p: Plan, s0: number, s1: number, d0: number, d1: number, y: number, c: Col = 'slate') =>
  roof(b, ([[s0, d0], [s1, d0], [s1, d1], [s0, d1]] as P2[]).map(([s, d]) => { const [x, z] = p(s, d); return [x, y, z] as [number, number, number]; }), c);
/** The four walls of a rectangle of the plan, in the order street, far end, back, near end. `mirror`: s runs to the viewer's left on the street front. */
const sides = (b: BuildingTools, p: Plan, s0: number, s1: number, d0: number, d1: number, mirror: boolean): Front[] => {
  const q: P2[] = mirror ? [p(s1, d0), p(s0, d0), p(s0, d1), p(s1, d1)] : [p(s0, d0), p(s1, d0), p(s1, d1), p(s0, d1)];
  return q.map((a, i) => new Front(b, a, q[(i + 1) % 4]));
};
/** Mullions and floor edges in front of a glazed wall. */
function grid(f: Front, t0: number, t1: number, y0: number, y1: number, n: number, floors: number[], o: number, floorH = 0.16) {
  f.patch(t0, t1, y0, y1, o, C.curtain);
  for (let k = 0; k <= n; k++) { const t = t0 + 0.04 + (t1 - t0 - 0.08) * k / n; f.box(t - 0.04, t + 0.04, y0, y1, o, o + 0.12, C.steel); }
  for (const y of floors) f.box(t0, t1, y - floorH, y + floorH, o, o + 0.18, C.steel);
}

// ================================================= Hotel Mosaic ===============================================================================
const HT = 21.8, HL = 47.1, HD = 42.0;
/** Pier-and-spandrel openings of the side fronts, ground to top. */
const SIDE_ROWS: P2[] = [[0.15, 4.2], [5.0, 7.3], [8.3, 10.55], [11.55, 13.8], [14.85, 17.1], [18.15, 20.4]];
const LOGGIA: P2 = [14.4, 20.4];

function hotelWindow(f: Front, h: Hole) { f.glaze(h, {frame: 'frame', lights: 2, transoms: h.y1 - h.y0 > 1.8 ? [h.y0 + 0.85] : [], depth: 0.45, bar: 0.07}); }
function hotelGround(f: Front, h: Hole, board: string | null) {
  const y = board === null ? h.y1 : 3.65; f.glaze({...h, y1: y}, {frame: C.screen, lights: 2, transoms: [2.45], depth: 0.45, bar: 0.08});
  if (board === null) return;
  const l = h.t - h.w / 2, r = h.t + h.w / 2;
  f.box(l, r, 3.65, 3.8, -0.45, -0.12, C.screen); f.box(l, r, 3.8, h.y1, -0.45, -0.1, C.conc);
  if (board) strokeLetters(f, board, h.t, 4.42, -0.06, 0.42, C.letters, 1.75, 0.1);
  f.face([[h.t - 0.5, 4.08], [h.t, 3.92], [h.t + 0.5, 4.08]], [], -0.06, C.letters);
}
function balcony(f: Front, t: number, w: number, y: number) {
  f.box(t - w / 2, t + w / 2, y - 0.2, y, 0, 1.5, C.steel);
  f.box(t - w / 2, t + w / 2, y + 0.05, y + 1.05, 1.42, 1.48, C.curtain);
  for (const s of [-1, 1]) { const x = t + s * (w / 2 - 0.03); f.box(x - 0.03, x + 0.03, y + 0.05, y + 1.05, 0, 1.42, C.curtain); }
}

function hotel(b: BuildingTools) {
  const H = plan([-0.93, -49.64], [17.3, -6.2], [-39.7, -33.4]);
  for (const south of [false, true]) {
    const s0 = south ? HL - 16.4 : 0, s1 = south ? HL : 16.4, [east, north, west, south_] = sides(b, H, s0, s1, 0, HD, true);
    const outer = south ? south_ : north, inner = south ? north : south_;
    // street front: five bays between piers
    const x = (t: number) => (south ? t : 16.4 - t), bays = [2.05, 5.15, 8.2, 11.25, 14.3].map(x);
    const ground: Hole[] = bays.map(t => ({t, w: 2.0, y0: 0.15, y1: 4.95})), mid = bays.flatMap(t => ([[5.45, 7.0], [7.75, 10.25], [11.0, 13.5]] as P2[]).map(([y0, y1]) => ({t, w: 2.0, y0, y1}))), log = bays.map(t => ({t, w: 2.0, y0: LOGGIA[0], y1: LOGGIA[1]}));
    east.wall(rect(0, 16.4, 0, 5.2), ground, C.granite, 0, 0.45); east.wall(rect(0, 16.4, 5.2, HT), [...mid, ...log], C.hotel, 0, 0.45);
    mid.forEach(h => hotelWindow(east, h)); ground.forEach((h, i) => hotelGround(east, h, south ? ['', '', 'MOSAIC', 'MOSAIC', 'MOSAIC'][i] : ['', 'DOWNTOWN', 'DOWNTOWN', 'HOTEL', 'MOSAIC'][i]));
    // the two long sides: fifteen bays, the three next to the street opening into the loggia
    const O = outer.len, side = (k: number) => { const d = 1.75 + 2.75 * k; return south ? O - d : d; };
    const holes: Hole[] = [], base: Hole[] = [], open: Hole[] = [];
    for (let k = 0; k < 15; k++) SIDE_ROWS.forEach(([y0, y1], r) => { if (r > 3 && k < 3) { if (r === 4) open.push({t: side(k), w: 1.8, y0: LOGGIA[0], y1: LOGGIA[1]}); return; } (r ? holes : base).push({t: side(k), w: 1.8, y0, y1}); });
    outer.wall(rect(0, O, 0, 4.6), base, C.granite, 0, 0.45); outer.wall(rect(0, O, 4.6, HT), [...holes, ...open], C.hotel, 0, 0.45);
    holes.forEach(h => hotelWindow(outer, h)); base.forEach((h, k) => (k < 2 && south ? hotelGround(outer, {...h}, null) : hotelGround(outer, h, null)));
    if (south) for (let k = 0; k < 14; k++) for (let r = 0; r < 4; r++) { if ((k + r) % 2 || (r > 2 && k < 3)) continue; balcony(outer, side(k) + 0.1, 2.3, SIDE_ROWS[r + 2][0]); }
    else { outer.box(8.4, 34, 4.75, 5.0, 0, 1.4, C.steel); outer.box(8.4, 34, 5.05, 5.95, 1.32, 1.38, C.curtain); }
    // rear end: five bays, some with a balcony
    const back = [2.05, 5.12, 8.2, 11.28, 14.35], rear = back.flatMap(t => SIDE_ROWS.map(([y0, y1]) => ({t, w: 1.9, y0, y1})));
    west.wall(rect(0, 16.4, 0, HT), rear, C.hotel, 0, 0.45); rear.forEach(h => (h.y0 < 1 ? hotelGround(west, h, null) : hotelWindow(west, h)));
    west.band(0, 16.4, 4.45, 4.7, 0.05, C.granite);
    for (const [k, r] of [[1, 4], [3, 4], [2, 3], [0, 2], [3, 2], [1, 1], [4, 3]]) balcony(west, back[k], 2.3, SIDE_ROWS[r + 1][0]);
    // court side
    const court: Hole[] = Array.from({length: 10}, (_, k) => SIDE_ROWS.slice(1, 5).map(([y0, y1]) => ({t: (south ? 6 : inner.len - 6) + (south ? 1 : -1) * k * 3.4, w: 1.6, y0, y1}))).flat();
    inner.wall(rect(0, inner.len, 0, HT), court, C.hotel, 0, 0.2); court.forEach(h => inner.glaze(h, {frame: 'frame', lights: 1, depth: 0.2}));
    deck(b, H, s0, s1, 0, HD, HT);
    for (const f of [east, outer, west, inner]) f.band(0, f.len, HT - 0.16, HT, 0.06, C.steel);
    // the loggia behind the tall corner openings: floor, ceiling, glazed inner walls
    const e = south ? HL : 0, i = south ? -1 : 1, far = 9.2, G = 1.9, lo = LOGGIA[0] - 0.06, hi = LOGGIA[1] + 0.06;
    deck(b, H, s0 + 0.45, s1 - 0.1, 0.45, far, lo, C.steel); deck(b, H, s0 + 0.45, s1 - 0.1, 0.45, far, hi, C.conc);
    const inward = south ? [H(e + i * G, G), H(s0, G)] : [H(s1, G), H(e + i * G, G)], glassE = new Front(b, inward[0], inward[1]);
    grid(glassE, 0, glassE.len, lo, hi, 6, [17.4], 0); // seen from the street
    const g2 = south ? new Front(b, H(e + i * G, far), H(e + i * G, G)) : new Front(b, H(e + i * G, G), H(e + i * G, far));
    grid(g2, 0, g2.len, lo, hi, 4, [17.4], 0);
    const shut = south ? new Front(b, H(e, far), H(e + i * G, far)) : new Front(b, H(e + i * G, far), H(e, far)); shut.patch(0, G, lo, hi, 0, C.hotel);
    for (const h of log) east.box(h.t - 1, h.t + 1, 14.5, 15.45, -0.3, -0.24, C.curtain);
    for (const h of open) outer.box(h.t - 0.9, h.t + 0.9, 14.5, 15.45, -0.3, -0.24, C.curtain);
    // glazed roof pavilions
    for (const [d0, d1] of [[7, 16], [24, 33]]) { const r = sides(b, H, s0 + 5, s0 + 11.6, d0, d1, true); r.forEach((f, k) => grid(f, 0, f.len, HT, 24.9, k % 2 ? 6 : 4, [24.7], 0, 0.12)); deck(b, H, s0 + 5, s0 + 11.6, d0, d1, 24.9, C.steel); }
  }

  // --- the glass front between the wings ------------------------------------------------------------------------------------------------------
  const F = new Front(b, H(HL, 0), H(0, 0)), a = 16.4, z = HL - 16.4, o = -0.6;
  grid(F, a, z, 5.3, 20.2, 9, [7.6, 10.85, 14.05, 17.25, 20.05], o, 0.13);
  F.box(a - 0.35, z + 0.35, 4.95, 5.4, o, 0.3, C.steel);
  F.patch(a, z, 0, 5.0, o, 'glass'); for (let k = 0; k <= 8; k++) { const t = a + 0.05 + (z - a - 0.1) * k / 8; F.box(t - 0.05, t + 0.05, 0, 5.0, o, o + 0.12, k % 3 === 1 ? C.conc : C.steel); } F.box(a, z, 2.75, 2.87, o, o + 0.13, C.steel); F.box(a, z, 0, 0.12, o, o + 0.1, C.granite);
  // the hanging sculpture: branching rods with glass shards, read through the glass
  const rod = (p: P2, q: P2, w = 0.05) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = -(q[1] - p[1]) / L * w, v = (q[0] - p[0]) / L * w; F.face([[p[0] - u, p[1] - v], [q[0] - u, q[1] - v], [q[0] + u, q[1] + v], [p[0] + u, p[1] + v]], [], o + 0.085, C.screen); };
  for (const [p, q] of [[[21.2, 5.5], [18.4, 12.6]], [[21.2, 5.5], [20.6, 17.8]], [[21.2, 7.5], [23.0, 11.2]], [[26.0, 5.5], [28.7, 13.0]], [[26.0, 5.5], [25.8, 18.4]], [[26.0, 7.5], [24.4, 12.2]], [[20.8, 12.0], [19.4, 16.2]], [[25.9, 12.0], [27.6, 17.0]]] as [P2, P2][]) rod(p, q);
  const shards: [number, number, number, number][] = [[19.0, 17.7, 1.2, 0.3], [22.5, 18.0, 1.3, -0.2], [25.4, 18.3, 1.1, 1.2], [28.2, 17.4, 1.2, 1.0], [18.8, 14.9, 0.9, 0.9], [21.6, 15.6, 1.1, 0.1], [25.9, 15.4, 1.1, 1.3], [18.7, 12.2, 1.1, 1.8], [24.3, 13.0, 1.0, 0.5], [27.2, 13.3, 0.9, 1.1], [21.8, 11.5, 0.9, -0.4], [25.2, 11.3, 0.9, 0.6], [19.9, 9.3, 1.0, -0.1], [23.0, 9.0, 0.9, 1.3], [26.5, 8.8, 0.9, 0.7], [23.4, 6.9, 0.8, 0.4]];
  shards.forEach(([t, y, r, g], k) => F.face(([[1, 0], [-0.55, 0.34], [-0.4, -0.3]] as P2[]).map(([u, v]) => [t + r * (u * Math.cos(g) - v * Math.sin(g)), y + r * (u * Math.sin(g) + v * Math.cos(g))] as P2), [], o + 0.045, k % 3 === 0 ? C.conc : C.steel));
  // the low court behind it and the glazed bridge at the back
  deck(b, H, 16.4, z, 0.6, 4.4, 20.2, C.steel); deck(b, H, 16.4, z, 4.4, 38.6, 4.6); deck(b, H, 16.4, z, 38.6, 41.4, 18.1);
  const back1 = new Front(b, H(16.4, 4.4), H(z, 4.4)), back2 = new Front(b, H(z, 38.6), H(16.4, 38.6)), rear = new Front(b, H(16.4, 41.4), H(z, 41.4));
  grid(back1, 0, back1.len, 4.6, 20.2, 7, [], 0); grid(back2, 0, back2.len, 4.6, 18.1, 7, [], 0);
  grid(rear, 0, rear.len, 4.6, 18.1, 8, [7.8, 11.1, 14.4, 17.9], 0);
  const gate: Hole[] = [2.2, 5.6, 9.0, 12.1].map(t => ({t, w: 2.4, y0: 0.15, y1: 4.0})); rear.wall(rect(0, rear.len, 0, 4.6), gate, C.granite, 0, 0.3); gate.forEach(h => rear.glaze(h, {frame: C.screen, depth: 0.3, lights: 2, transoms: [2.45]}));
}

// ================================================= Mentrum ====================================================================================
const MT = 21.7, ML = 46.93, MD = 34.4, WING = 16.6, NORTH = 30.8;
const M_ROWS: P2[] = [[6.15, 8.25], [9.35, 11.5], [12.6, 14.75], [15.75, 17.85], [18.8, 20.95]];

/** A white-framed window with an opening light below and, mostly, a grey sun screen drawn over the upper part. */
function screened(f: Front, h: Hole, o: number, screen: boolean, depth = 0.2) {
  const m = h.y0 + (h.y1 - h.y0) * 0.38; f.glaze(h, {frame: 'frame', lights: 1, transoms: [m], depth, bar: 0.08}, o);
  if (screen) f.patch(h.t - h.w / 2, h.t + h.w / 2, m + 0.05, h.y1, o - depth + 0.11, C.screen);
}
const span = ([t0, t1]: P2, [y0, y1]: P2): Hole => ({t: (t0 + t1) / 2, w: t1 - t0, y0, y1});

/** Timber shopfront under the podium: doors and tall panes below a transom, close-set lights above. */
function timberFront(f: Front, h: Hole, seed: number) {
  const z = -0.45, l = h.t - h.w / 2, n = Math.max(2, Math.round(h.w / 1.2)), m = Math.max(3, Math.round(h.w / 0.5));
  f.glaze(h, {frame: C.timber, lights: 1, transoms: [3.4], depth: 0.45, bar: 0.14});
  for (let k = 1; k < n; k++) { const t = l + h.w * k / n; f.box(t - 0.07, t + 0.07, h.y0, 3.4, z, z + 0.12, C.timber); }
  for (let k = 1; k < m; k++) { const t = l + h.w * k / m; f.patch(t - 0.04, t + 0.04, 3.4, h.y1, z + 0.08, C.timber); }
  for (let k = 0; k < n; k++) if ((k + seed) % 3 === 1) f.box(l + h.w * k / n + 0.07, l + h.w * (k + 1) / n - 0.07, h.y0, 0.75, z, z + 0.09, C.timber);
}
/** The white concrete podium with its shopfronts set back between the columns. */
function podium(f: Front, shops: P2[], seed: number) {
  const holes = shops.map(p => span(p, [0.12, 5.3])); f.wall(rect(0, f.len, 0, 6.0), holes, C.conc, 0, 0.45); holes.forEach((h, i) => timberFront(f, h, seed + i)); f.box(0, f.len, 5.42, 6.02, 0, 0.08, C.conc);
}

/** The long sides: a street-corner strip of single windows, then a shallow bay banded with concrete ledges, windows and brick grilles. `x` mirrors. */
function banded(f: Front, x: (t: number) => number) {
  const p = (a: number, c: number, y: P2): Hole => { const [u, v] = [x(a), x(c)].sort((m, n) => m - n); return span([u, v], y); }, Z0 = 4.15, Z1 = 32.2, L = f.len, O = 0.3;
  podium(f, ([[0.9, 6.8], [7.6, 13.3], [14.5, 20.1], [21.4, 26.7], [28.1, 33.2]] as P2[]).map(([a, c]) => [x(a), x(c)].sort((m, n) => m - n) as P2), 0);
  const top: Hole[] = []; for (const g of [4.75, 11.65, 18.5, 25.4]) for (const [a, w] of [[0, 0.7], [1.0, 1.45], [2.75, 1.45], [4.55, 0.7]]) top.push(p(g + a, g + a + w, [18.75, 20.85]));
  const corner = M_ROWS.flatMap((y, r) => [p(0.75, r % 2 ? 1.45 : 2.2, y), p(r % 2 ? 33.6 : 33.0, 34.1, y)]);
  const [za, zc] = [x(Z0), x(Z1)].sort((m, n) => m - n);
  // the bay stands before the wall from 6.0 to 18.3 m, so the wall is left out behind it
  f.wall([[0, 6], [za, 6], [za, 18.3], [zc, 18.3], [zc, 6], [L, 6], [L, MT], [0, MT]], [...top, ...corner], C.brick, 0, 0.2); top.forEach((h, i) => screened(f, h, 0, i % 5 === 1)); corner.forEach((h, i) => screened(f, h, 0, i % 3 === 0));
  // the banded bay: windows, slits and brick grilles in a repeat of 7.1 m that shifts from floor to floor
  const rows: P2[] = [[6.1, 8.1], [9.3, 11.5], [12.65, 14.9], [16.0, 18.05]], first = [-1.8, 1.7, -1.75, 1.7];
  const cell: [number, number, boolean][] = [[0, 1.35, false], [1.75, 0.6, false], [2.8, 1.1, true], [4.2, 0.6, false], [5.2, 1.35, false]];
  const wins: Hole[] = [], grilles: Hole[] = [];
  rows.forEach((y, r) => { for (let k = 0; k < 6; k++) for (const [q, w, louvre] of cell) { const t = Z0 + first[r] + k * 7.1 + q; if (t < Z0 + 0.35 || t + w > Z1 - 0.35) continue; (louvre ? grilles : wins).push(p(t, t + w, y)); } });
  f.wall(rect(za, zc, 6.0, 18.3), [...wins, ...grilles], C.brick, O, 0.28); wins.forEach((h, i) => screened(f, h, O, i % 3 !== 1, 0.28));
  for (const h of grilles) { f.blind(h, C.brick, 0.28, O); for (let k = 0; k < 5; k++) { const y = h.y0 + 0.2 + k * (h.y1 - h.y0 - 0.3) / 5; f.box(h.t - h.w / 2, h.t + h.w / 2, y, y + 0.16, O - 0.28, O - 0.12, C.brick); } }
  for (const t of [za, zc]) { const s = t === za ? -1 : 1, q: [number, number, number][] = [[t, 6, O], [t, 6, 0], [t, 18.3, 0], [t, 18.3, O]]; f.tris(s > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]], C.brick); }
  f.quad([za, 18.3, O], [zc, 18.3, O], [zc, 18.3, 0], [za, 18.3, 0], C.conc);
  f.box(za - 0.1, zc + 0.1, 5.4, 6.05, 0, O + 0.12, C.conc); f.box(za - 0.1, zc + 0.1, 18.1, 18.45, 0, O + 0.12, C.conc);
  for (const y of [8.14, 9.1, 11.54, 12.45, 14.94, 15.8]) f.box(za - 0.06, zc + 0.06, y, y + 0.14, 0, O + 0.08, C.conc);
}

function mural(f: Front, o: number) {
  const T0 = 17.05, T1 = 30.6, Y0 = 6.1, clip = ([t, y]: P2): P2 => [Math.min(T1, Math.max(T0, t)), Math.max(Y0, y)];
  // organic patches: centre, half sizes, turn, colour, layer
  const patch = (t: number, y: number, rx: number, ry: number, g: number, c: Col, layer: number) => {
    const ring = Array.from({length: 18}, (_, k) => { const a = k / 18 * Math.PI * 2, r = 1 + 0.13 * Math.sin(3 * a + g) + 0.07 * Math.sin(5 * a + 2 * g); return clip([t + rx * r * Math.cos(a), y + ry * r * Math.sin(a)]); });
    f.face(ring.filter((p, i) => { const q = ring[(i + 1) % 18]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; }), [], o + 0.04 * layer, c);
  };
  // two sheets, their joint behind the middle mullion
  f.face([[23.71, Y0], [T1, Y0], [T1, 9.6], [30.0, 10.9], [29.0, 10.6], [28.2, 11.6], [26.6, 11.9], [24.6, 11.8], [23.71, 11.0]], [], o + 0.04, 'green');
  f.face([[T0, Y0], [23.69, Y0], [23.69, 11.0], [23.2, 10.6], [22.0, 10.9], [20.8, 10.2], [19.6, 11.0], [18.4, 11.7], [T0, 11.0]], [], o + 0.04, 'green');
  patch(17.7, 8.4, 0.7, 1.6, 0.4, 'blue', 5); patch(18.0, 6.8, 1.0, 0.9, 1.2, 'pink', 3); patch(19.4, 9.3, 2.0, 1.9, 2.0, 'gold', 2); patch(19.6, 9.2, 1.45, 1.3, 0.5, 'pink', 3); patch(19.8, 9.2, 0.85, 0.75, 1.7, 'green', 4); patch(20.0, 9.2, 0.4, 0.38, 0, 'blue', 5);
  patch(19.6, 6.9, 1.3, 0.7, 2.6, 'gold', 4); patch(21.6, 7.4, 1.2, 1.1, 0.9, 'blue', 3); patch(22.4, 9.6, 0.8, 1.2, 1.9, 'copper', 3);
  patch(25.7, 9.4, 2.7, 2.3, 1.1, 'pink', 2); patch(25.8, 9.6, 2.25, 1.85, 2.4, 'copper', 3); patch(25.8, 9.8, 1.8, 1.45, 0.3, 'blue', 4); patch(25.7, 9.9, 1.35, 1.05, 1.5, 'green', 5); patch(25.6, 10.0, 0.85, 0.65, 2.2, 'gold', 6);
  patch(24.2, 7.0, 1.3, 0.8, 0.2, 'green', 4); patch(26.6, 7.0, 1.4, 0.7, 1.4, 'blue', 5); patch(28.6, 7.4, 1.0, 1.1, 2.8, 'gold', 3); patch(29.7, 8.9, 0.8, 1.2, 0.7, 'blue', 2); patch(30.0, 6.9, 0.7, 0.8, 1.6, 'pink', 5);
  // the two loose figures above
  f.face([[26.7, 15.4], [26.9, 13.2], [27.6, 13.1], [27.9, 13.9], [28.7, 14.2], [29.4, 13.8], [29.8, 14.4], [28.9, 14.7], [28.2, 14.8], [27.7, 15.6]].reverse() as P2[], [], o + 0.04, 'green'); patch(27.4, 14.5, 0.35, 0.3, 0, 'pink', 2);
  f.face([[19.6, 13.4], [19.9, 11.9], [20.4, 12.6], [21.2, 12.8], [20.9, 13.4], [20.2, 13.1]], [], o + 0.04, 'copper');
}

/** The ladder that climbs the glass and leans out over the street, a figure at its top. */
function ladder(f: Front) {
  const rail = (t: number, p: P2, q: P2, w = 0.05) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [-(q[1] - p[1]) / L * w, (q[0] - p[0]) / L * w];
    const pt = (s: number, e: P2, k: number): [number, number, number] => [t + s * w, e[1] + k * n[1], e[0] + k * n[0]];
    for (const [a, c] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) f.quad(pt(a[0], p, a[1]), pt(c[0], p, c[1]), pt(c[0], q, c[1]), pt(a[0], q, a[1]), 'frame');
  };
  const run = (t0: number, t1: number, p: P2, q: P2, n: number) => {
    rail(t0, p, q); rail(t1, p, q);
    for (let k = 1; k < n; k++) { const o = p[0] + (q[0] - p[0]) * k / n, y = p[1] + (q[1] - p[1]) * k / n; f.box(t0, t1, y - 0.03, y + 0.03, o - 0.03, o + 0.03, 'frame'); }
  };
  run(22.4, 23.15, [-0.9, 6.0], [-0.9, 21.2], 22); run(24.3, 25.05, [-0.9, 6.0], [-0.9, 21.2], 22);
  f.box(22.3, 25.15, 21.1, 21.22, -1.0, -0.8, 'frame'); f.box(22.3, 25.15, 15.7, 15.8, -1.6, -0.8, 'frame'); f.box(22.3, 25.15, 9.7, 9.8, -1.6, -0.8, 'frame');
  run(23.3, 24.15, [-0.9, 21.2], [6.2, 28.4], 14);
  // the climber, standing on the last rung
  f.box(23.3, 24.15, 28.2, 28.32, 5.85, 6.15, 'frame');
  f.box(23.52, 23.68, 28.3, 29.0, 5.9, 6.1, 'slate'); f.box(23.78, 23.94, 28.3, 29.0, 5.9, 6.1, 'slate'); f.box(23.48, 23.98, 29.0, 29.6, 5.85, 6.15, 'slate'); f.box(23.6, 23.86, 29.6, 29.9, 5.87, 6.13, 'slate');
}

function mentrum(b: BuildingTools) {
  const M = plan([41.2, 51], [23.1, 7.7], [9.5, 64.4]), F = new Front(b, M(0, 0), M(ML, 0)), N = new Front(b, M(ML, 0), M(ML, MD)), R = new Front(b, M(ML, MD), M(0, MD)), S = new Front(b, M(0, MD), M(0, 0));
  // --- street front --------------------------------------------------------------------------------------------------------------------------
  podium(F, [[1.0, 8.05], [8.65, 10.4], [16.9, 23.6], [23.95, 31.3], [31.75, 39.0], [39.55, 45.4]], 1);
  F.box(11.2, 15.4, 3.6, 5.75, 0, 0.12, C.steel); F.face(rect(11.3, 15.3, 3.7, 5.65), [], 0.16, 'blue'); F.face([[11.3, 5.65], [11.3, 5.1], [13.2, 5.35], [15.3, 5.0], [15.3, 5.65]], [], 0.2, C.conc);
  for (const [k, y] of [[2.2, 4.95], [2.6, 4.6], [2.4, 4.25]]) F.patch(11.6, 11.6 + k, y - 0.08, y + 0.08, 0.2, C.conc);
  const A: P2[] = [[0.6, 1.3], [2.65, 3.4], [3.65, 5.2], [6.5, 8.1], [8.35, 9.1], [38.5, 39.3], [39.55, 41.05], [42.4, 43.9], [44.15, 44.9], [46.0, 46.7]], B: P2[] = [[0.6, 2.1], [3.65, 5.2], [5.45, 6.15], [7.3, 8.1], [8.35, 9.9], [37.75, 39.25], [39.55, 40.25], [41.4, 42.1], [42.4, 43.9], [45.3, 46.7]];
  const wins: {h: Hole; screen: boolean; tall: boolean}[] = M_ROWS.flatMap((y, r) => [
    ...(r % 2 ? B : A).map((p, i) => ({h: span(p, y), screen: r < 4 ? !(r === 1 && i < 5) : i === 3 || i === 4, tall: false})),
    ...([[12.2, 13.0], [14.5, 15.3]] as P2[]).map(p => ({h: span(p, y), screen: false, tall: true})), ...([[31.8, 33.75], [34.3, 36.3]] as P2[]).map(p => ({h: span(p, y), screen: false, tall: false}))]);
  for (const [t0, t1] of [[0, WING], [NORTH, ML]]) { const w = wins.filter(v => v.h.t > t0 && v.h.t < t1); F.wall(rect(t0, t1, 6.0, MT), w.map(v => v.h), C.brick, 0, 0.2); for (const v of w) { if (v.tall) F.glaze(v.h, {frame: 'frame', lights: 1, depth: 0.2, bar: 0.09}); else screened(F, v.h, 0, v.screen); } }
  // the glazed hall between the blocks, 2 m back, with its painting and the ladder
  const o = -2.0; F.patch(WING, NORTH, 6.0, 20.7, o, C.curtain); mural(F, o);
  for (let k = 0; k <= 14; k++) { const t = WING + 0.05 + (NORTH - WING - 0.1) * k / 14; F.box(t - 0.035, t + 0.035, 6.0, 20.6, o + 0.25, o + 0.34, C.steel); }
  for (const y of [8.85, 11.9, 14.75, 17.6, 20.45]) F.box(WING, NORTH, y - 0.12, y + 0.12, o, o + 0.4, C.steel);
  F.box(WING, NORTH, 20.6, 20.85, o - 0.3, o + 0.3, C.steel); F.box(17.4, 22, 6.0, 6.5, -0.7, -0.2, C.screen); F.box(24.2, 29.8, 6.0, 6.5, -0.7, -0.2, C.screen);
  for (const [t, m] of [[WING, 1], [NORTH, -1]] as const) { const f = m > 0 ? new Front(b, M(t, 0), M(t, 2.3)) : new Front(b, M(t, 2.3), M(t, 0)); f.patch(0, 2.3, 6.0, MT, 0, C.brick); }
  deck(b, M, WING, NORTH, 0, 2.1, 6.0, C.conc); deck(b, M, WING, NORTH, 2.0, 5.6, 20.7); ladder(F);
  // --- sides, mirror images ------------------------------------------------------------------------------------------------------------------
  banded(N, t => t); banded(S, t => MD - t);

  // --- rear: two brick wings, glazed garden terraces between them under a curved canopy --------------------------------------------------------
  const a = ML - NORTH, z = ML - WING, strips: P2[] = [[9.0, 13.0], [9.8, 13.0], [10.7, 13.0], [11.5, 13.0]], mirrored: P2[] = [[33.9, 38.1], [33.9, 37.2], [33.9, 36.3], [33.9, 35.5]], RY: P2[] = [[6.35, 8.15], [9.45, 11.3], [12.55, 14.35], [15.6, 17.25]];
  const long: Hole[] = [], dark: Hole[] = [], small: Hole[] = [];
  RY.forEach((y, r) => { long.push(span(strips[r], y), span(mirrored[r], y)); dark.push(span([13.4, a - 0.45], y), span([z + 0.4, 33.5], y)); });
  M_ROWS.forEach((y, r) => { small.push(span([0.9, r % 2 ? 2.3 : 1.55], y), span([ML - (r % 2 ? 2.3 : 1.55), ML - 0.9], y)); if (r === 4 || r === 1) small.push(span([3.1, 4.55], y), span([4.8, 5.5], y), span([ML - 4.55, ML - 3.1], y), span([ML - 5.5, ML - 4.8], y)); });
  for (const [t0, t1] of [[0, a], [z, ML]]) {
    const inside = (h: Hole) => h.t > t0 && h.t < t1; R.wall(rect(t0, t1, 6.0, MT), [...long, ...dark, ...small].filter(inside), C.brick, 0, 0.2);
    long.filter(inside).forEach((h, i) => { R.glaze(h, {frame: 'frame', lights: Math.round(h.w / 0.95), depth: 0.2, bar: 0.09}); if (i === 1) R.patch(h.t - h.w / 2, h.t + h.w / 2, h.y1 - 0.75, h.y1, -0.09, C.screen); });
    dark.filter(inside).forEach(h => R.glaze(h, {frame: C.screen, lights: 2, depth: 0.2, bar: 0.07})); small.filter(inside).forEach(h => screened(R, h, 0, false));
    for (const y of RY) { const t = t0 < 1 ? 13.2 : 33.7; R.box(t - 0.18, t + 0.18, y[0], y[1], 0, 0.05, 'frame'); }
  }
  // returns of the wings with their corner lights
  for (const [s, m] of [[NORTH, 1], [WING, -1]] as const) { const f = m > 0 ? new Front(b, M(s, MD), M(s, MD - 3.2)) : new Front(b, M(s, MD - 3.2), M(s, MD)), h = RY.map(y => span(m > 0 ? [0.4, 2.7] : [0.5, 2.8], y)); f.wall(rect(0, 3.2, 6.0, MT), h, C.brick, 0, 0.2); h.forEach(v => f.glaze(v, {frame: C.screen, lights: 2, depth: 0.2, bar: 0.07})); }
  const c = -3.1; R.patch(a, z, 6.0, 18.4, c, 'glass');
  for (let k = 0; k <= 12; k++) { const t = a + 0.06 + (z - a - 0.12) * k / 12; R.box(t - 0.06, t + 0.06, 6.0, 18.4, c, c + 0.12, 'frame'); }
  for (const y of [8.4, 11.75, 15.05]) R.box(a, z, y - 0.5, y + 0.05, c, c + 0.16, C.curtain); R.box(a, z, 17.75, 18.45, c, c + 0.3, C.curtain); R.box(a - 0.1, z + 0.1, 18.4, 18.55, c - 0.2, c + 0.5, C.screen);
  const terrace = (t0: number, t1: number, y: number, out: number, rise: number) => {
    R.box(t0, t1, y - 0.22, y, c, out - 0.45, C.conc); R.box(t0, t1, y - 0.3, y + 0.3, out - 0.45, out, C.screen);
    const n = Math.round((t1 - t0) / 2.4); for (let k = 0; k <= n; k++) { const t = t0 + 0.05 + (t1 - t0 - 0.1) * k / n; R.box(t - 0.03, t + 0.03, y + 0.3, y + rise, out - 0.5, out - 0.44, C.steel); } R.box(t0, t1, y + 1.2, y + 1.26, out - 0.5, out - 0.44, C.steel); R.box(t0, t1, y + rise - 0.06, y + rise, out - 0.5, out - 0.44, C.steel);
  };
  terrace(18.6, 28.4, 15.05, -0.9, 2.9); terrace(18.6, 28.4, 11.75, -0.5, 2.7); terrace(a, z, 8.4, -0.1, 1.3);
  // glass guard round the roof garden
  R.box(a, z, 18.55, 19.6, c + 0.1, c + 0.14, C.curtain); deck(b, M, WING, NORTH, 22, MD - 2.8, 18.4);
  // canopy: a shallow arc on raking posts, a terrace with a mesh guard on top
  const bow = new Bow(R, 10.7, 36.2, 3.1), e = bow.len; bow.sheet(0, e, 5.3, 6.0, 0, C.steel); bow.sheet(0, e, 6.0, 6.12, 0.1, C.steel); bow.ledge(0, e, 6.0, 0, 0.1, false, C.steel); bow.plate(6.12, 0.1, true, C.conc); bow.plate(5.3, 0, false, C.conc);
  const g0 = bow.sAt(a + 0.3), g1 = bow.sAt(z - 0.3); bow.box(g0, g1, 7.35, 7.42, -0.5, -0.44, C.steel); bow.sheet(g0, g1, 6.1, 6.75, -0.47, C.screen); for (let k = 0; k <= 6; k++) { const g = g0 + 0.04 + (g1 - g0 - 0.08) * k / 6; bow.box(g - 0.03, g + 0.03, 6.1, 7.38, -0.5, -0.44, C.steel); }
  for (const [t, k, q] of [[14.9, 0.5, 1.2], [19.8, 0.25, 2.3], [26.9, -0.25, 2.3], [32.1, -0.5, 1.2]]) { const u: P2[] = [[t - 0.1 + k, 0], [t + 0.1 + k, 0], [t + 0.1 - k * 0.6, 5.35], [t - 0.1 - k * 0.6, 5.35]]; R.prism(u, q, q + 0.2, C.steel); }
  // ground floor under it
  const gate: Hole = {t: 23.3, w: 3.4, y0: 0.05, y1: 4.75}; R.wall([[0, 0], [ML, 0], [ML, 6.0], [0, 6.0]], [gate, span([1.0, 8.4], [0.12, 5.3]), span([38.7, 45.9], [0.12, 5.3])], C.conc, 0, 0.45);
  timberFront(R, span([1.0, 8.4], [0.12, 5.3]), 0); timberFront(R, span([38.7, 45.9], [0.12, 5.3]), 2);
  R.face(outline(gate), [], -0.45, C.screen); for (let k = 1; k < 6; k++) R.box(21.6, 25.0, k * 0.52, k * 0.52 + 0.05, -0.45, -0.4, C.steel); R.box(21.6, 25, 3.15, 3.4, -0.45, -0.2, 'frame'); for (let k = 0; k < 5; k++) R.patch(21.8 + k * 0.66, 22.1 + k * 0.66, 3.17, 3.38, -0.16, 'gold'); R.box(21.7, 24.9, 3.5, 4.65, -0.45, -0.15, 'frame'); R.disc(23.3, 4.25, 0.18, -0.11, 'gold', 10); R.patch(22.7, 23.9, 3.85, 3.93, -0.11, C.screen);
  const block = (t0: number, t1: number) => { R.box(t0, t1, 0.12, 2.65, 0, 0.06, C.curtain); const n = Math.round((t1 - t0) / 0.5); for (let k = 0; k <= n; k++) { const t = t0 + (t1 - t0) * k / n; R.patch(t - 0.025, t + 0.025, 0.12, 2.65, 0.1, C.conc); } for (let k = 1; k < 5; k++) R.patch(t0, t1, k * 0.52, k * 0.52 + 0.05, 0.1, C.conc); };
  block(9.0, 21.5); block(26.0, 28.4); block(32.3, 35.0);
  for (const t of [12.3, 14.7, 17.3, 19.9]) { R.box(t - 0.45, t + 0.45, 0.5, 2.3, 0.1, 0.18, 'gold'); for (let k = 0; k < 5; k++) R.box(t - 0.36, t + 0.36, 0.7 + k * 0.3, 0.78 + k * 0.3, 0.18, 0.23, C.timber); }
  for (const [t0, t1] of [[25.1, 25.9], [28.5, 29.7], [29.8, 31.0], [31.2, 32.2]]) R.box(t0, t1, 0.1, 2.65, 0, 0.12, 'gold');
  R.box(35.1, 38.3, 0.12, 2.65, 0, 0.1, C.screen);
  for (const [t0, t1] of [[9.0, 21.5], [25.1, 38.3]]) { const n = Math.round((t1 - t0) / 0.55), w = (t1 - t0) / n; for (let k = 0; k < n; k++) R.box(t0 + k * w + 0.05, t0 + (k + 1) * w - 0.05, 2.85, 4.75, 0, 0.07, k % 5 === 2 ? C.timber : C.steel); R.box(t0, t1, 2.65, 2.85, 0, 0.12, C.timber); }

  // --- roofs, inner court --------------------------------------------------------------------------------------------------------------------
  for (const [t0, t1] of [[0, WING], [NORTH, ML]]) { deck(b, M, t0, t1, 0, MD, MT); for (const f of sides(b, M, t0, t1, 0, MD, false)) f.band(0, f.len, MT - 0.16, MT, 0.07, C.steel); }
  const courtRow = (f: Front) => { const n = Math.floor(f.len / 3.4), h = M_ROWS.flatMap(y => Array.from({length: n}, (_, k) => span([(k + 0.5) * f.len / n - 0.75, (k + 0.5) * f.len / n + 0.75], y))); f.wall(rect(0, f.len, 5.7, MT), h, C.brick, 0, 0.2); h.forEach(v => f.glaze(v, {frame: 'frame', lights: 1, depth: 0.2})); };
  courtRow(new Front(b, M(WING, 5.6), M(WING, 22))); courtRow(new Front(b, M(NORTH, 22), M(NORTH, 5.6)));
  for (const [s, m] of [[WING, 1], [NORTH, -1]] as const) for (const [d0, d1] of [[2.3, 5.6], [22, MD - 3.2]]) { const f = m > 0 ? new Front(b, M(s, d0), M(s, d1)) : new Front(b, M(s, d1), M(s, d0)); f.patch(0, d1 - d0, 18.3, MT, 0, C.brick); }
  grid(new Front(b, M(NORTH, 5.6), M(WING, 5.6)), 0, NORTH - WING, 5.7, 20.7, 7, [], 0); grid(new Front(b, M(WING, 22), M(NORTH, 22)), 0, NORTH - WING, 5.7, 18.4, 7, [], 0); deck(b, M, WING, NORTH, 5.6, 22, 5.7);
  // barrel roofs, the zinc plant room on the street front, the cooling unit
  for (const [t0, t1, d0, d1, top] of [[2.6, 15.2, 6.5, 30.6, 25.1], [33.6, 44.4, 15.4, 30.6, 24.2]]) {
    const n = 6, at = (k: number): P2 => { const u = -1 + 2 * k / n; return [t0 + (t1 - t0) * k / n, MT + (top - MT) * (1 - u * u)]; }, p3 = ([s, y]: P2, d: number): [number, number, number] => { const [X, Z] = M(s, d); return [X, y, Z]; };
    for (let k = 0; k < n; k++) roof(b, [p3(at(k), d0), p3(at(k + 1), d0), p3(at(k + 1), d1), p3(at(k), d1)], C.steel);
    const arc = Array.from({length: n + 1}, (_, k) => at(k));
    new Front(b, M(0, d0), M(ML, d0)).face([...arc].reverse(), [], 0, C.steel); new Front(b, M(ML, d1), M(0, d1)).face(arc.map(([s, y]) => [ML - s, y] as P2), [], 0, C.steel);
  }
  for (const [t0, t1, d0, d1, top] of [[11.4, WING, 0.3, 6.0, 23.4], [35.6, 37.4, 31.4, 32.8, 23.2]]) { sides(b, M, t0, t1, d0, d1, false).forEach(f => f.patch(0, f.len, MT, top, 0, C.steel)); deck(b, M, t0, t1, d0, d1, top, C.steel); }
  // the boarded bicycle shed beside the rear
  const shed: P2[] = [[-16.5, 24.9], [-13.7, 23.7], [-8.8, 35.6], [-11.6, 36.7]];
  const ring = [...shed].reverse(); ring.forEach((p, i) => { const f = new Front(b, p, ring[(i + 1) % 4]), g = Math.max(2, Math.round(f.len / 0.35)); f.patch(0, f.len, 0, 2.3, 0, C.steel); for (let k = 0; k < g; k++) f.patch((k + 0.06) * f.len / g, (k + 0.94) * f.len / g, 0.1, 2.25, 0.045, C.conc); });
  roof(b, shed.map(([X, Z]) => [X, 2.3, Z]), 'slate');
}

export function buildJanSwammerdamComplex(_w: number, _d: number, b: BuildingTools) {
  hotel(b); mentrum(b);
}
