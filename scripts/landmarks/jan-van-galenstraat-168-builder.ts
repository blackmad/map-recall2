import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, ledgeStrip, opening, planFrame, resetFaces, slab, type Col, type Face, type FR, type OpenOpts, type P2} from './modern-front-kit';
import {faceRetailBay} from './hand-block-kit';
import source from './jan-van-galenstraat-168-footprints.json';

/**
 * Jan van Galenstraat 168-176, the Amsterdam School corner on the Admiraal de Ruijterweg side (David 2026-12-22: "gideon is
 * cutting into the building and not getting the vibe"). Three BAG panden in one composition, read from Gemeente Amsterdam
 * panoramas of 2025-09-26, 2025-06-18 and 2019-04-18 (CC BY 4.0), massing heights from 3DBAG:
 *  - the tower (0363100012070659): a flat front beside a bulging round one, white windows that follow the curve, brick
 *    soldier courses over and under them, a painted grey foot; Gideon Italiaander behind the garage opening;
 *  - the corner house (0363100012141954): three white window boxes wrapped round the corner, Kapsalon Intermode below;
 *  - the pizza shop (0363100012066117): a one-storey shop with a round brick end, the flats stepped 5 m back above it.
 * Plan in native metres: x east, z south, origin the tower's BAG ring centre.
 */
const [TOWER, CORNER, LOW] = source.nativeRings as P2[][];
const C = {brick: 'brick', soldier: 'copper', painted: 'greyBrick', pale: 'ochre', white: 'white', frame: 'frame', red: 'red', blue: 'blue', dark: 'dark', roof: 'slate', lead: 'concrete', glass: 'glass', box: 'stone'} as const satisfies Record<string, Col>;
const plan = planFrame([0, 0], [1, 0], [0, 1]);
const {fr, capUp, capDown} = plan;

/** Storey windows, [sill, head], of the tower and of the corner house, whose floors lie about 0.7 m lower. */
const T_Y: P2[] = [[5.35, 7.0], [8.3, 9.75], [11.15, 12.5]];
const K_Y: P2[] = [[4.2, 6.05], [7.1, 8.95], [10.0, 11.8]];
const T_TOP = 14, DRUM_TOP = 15.7, K_TOP = 12.9, L_MAIN = 13.6, L_FRONT = 5.1;
/** Where the set-back flats' front meets the tower's flank. */
const MAIN_E: P2 = [-5.812, -4.292];
/** The painted foot of the tower. */
const PAINT = 3.6, BANNER: P2 = [0.55, 2.5];
const WIN: OpenOpts = {depth: 0.16, edge: 0.09, bar: 0.08, cols: 2};

/** Points of the arc through three points, both ends included. */
export function arcThrough(a: P2, m: P2, b: P2, n: number): P2[] {
  const d = 2 * (a[0] * (m[1] - b[1]) + m[0] * (b[1] - a[1]) + b[0] * (a[1] - m[1]));
  const sq = (p: P2) => p[0] * p[0] + p[1] * p[1];
  const cx = (sq(a) * (m[1] - b[1]) + sq(m) * (b[1] - a[1]) + sq(b) * (a[1] - m[1])) / d, cz = (sq(a) * (b[0] - m[0]) + sq(m) * (a[0] - b[0]) + sq(b) * (m[0] - a[0])) / d;
  const r = Math.hypot(a[0] - cx, a[1] - cz), ang = (p: P2) => Math.atan2(p[1] - cz, p[0] - cx), A = ang(a);
  const turn = (v: number, sign: number) => { const t = ((v - A) * sign % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); return t * sign; };
  const sign = turn(ang(m), 1) < turn(ang(b), 1) ? 1 : -1, sweep = turn(ang(b), sign);
  return Array.from({length: n + 1}, (_, k): P2 => (k === 0 ? a : k === n ? b : [cx + r * Math.cos(A + sweep * k / n), cz + r * Math.sin(A + sweep * k / n)]));
}
const lerp = (p: P2, q: P2, m: number): P2 => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * m / L, p[1] + (q[1] - p[1]) * m / L]; };
/** A corner p-c-q rounded `r` metres back along both walls. */
const rounded = (p: P2, c: P2, q: P2, r: number, n: number): P2[] => {
  const a = lerp(c, p, r), b = lerp(c, q, r), mid: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const L = Math.hypot(c[0] - mid[0], c[1] - mid[1]), half = Math.hypot(a[0] - mid[0], a[1] - mid[1]), R = half * r / L;
  return arcThrough(a, lerp(c, mid, L - (R - Math.sqrt(R * R - half * half))), b, n);
};
/** Soldier course: a flat brick band standing a hand off the wall. */
const course = (b: BuildingTools, F: FR, t0: number, t1: number, y: number, h = 0.2) => band(b, F, t0, t1, y, y + h, 0.07, C.soldier);
/** A name on a wall, centred at t, letters `h` high with their foot at y, `out` metres off it. */
function letters(b: BuildingTools, F: FR, text: string, t: number, y: number, h: number, c: Col, out: number, max: number) {
  const {origin: o, tangent: u, n} = F.f;
  b.sign(text, o[0] + u[0] * t + n[0] * out, y, o[1] + u[1] * t + n[1] * out, h / 7, c, max, Math.atan2(n[0], n[1]));
}
/** A window with its soldier courses over the head and under the sill. */
function flatWindow(b: BuildingTools, F: Face, t: number, w: number, [y0, y1]: P2, o: OpenOpts = WIN) {
  opening(b, F, t, y0, w, y1 - y0, o);
  course(b, F, t - w / 2 - 0.15, t + w / 2 + 0.15, y0 - 0.24);
  course(b, F, t - w / 2 - 0.15, t + w / 2 + 0.15, y1 + 0.04);
}
/** A plain piece of wall. */
const piece = (F: FR, y0: number, y1: number, c: Col) => face(F, y0, y1, c);
/**
 * One window over consecutive facets of a round wall (`pts`, on the wall line, the viewer's left first): panes set back on
 * their own arc with no jambs between facets, a frame along head and sill, posts at the `posts` points.
 */
function curvedWindow(b: BuildingTools, pts: P2[], [y0, y1]: P2, wallCol: Col, panes: Col[], posts: number[]) {
  const DEPTH = 0.14, n = pts.length;
  const normal = (k: number): P2 => { const p = pts[Math.max(0, k - 1)], q = pts[Math.min(n - 1, k + 1)], F = fr(p, q); return [F.f.n[0], F.f.n[1]]; };
  const inset = (d: number) => pts.map((p, k): P2 => { const m = normal(k); return [p[0] - m[0] * d, p[1] - m[1] * d]; });
  const back = inset(DEPTH), rail = inset(DEPTH - 0.06), quad = (F: FR, lo: number, hi: number, c: Col) => addPolys(b, F.f, [{pts: [[0, lo, 0], [F.len, lo, 0], [F.len, hi, 0], [0, hi, 0]]}], c);
  for (let k = 0; k + 1 < n; k++) {
    quad(fr(back[k], back[k + 1]), y0, y1, panes[k]);
    const R = fr(rail[k], rail[k + 1]);
    quad(R, y0, y0 + 0.1, C.frame); quad(R, y1 - 0.09, y1, C.frame);
    capUp(b, [pts[k], pts[k + 1], back[k + 1], back[k]], y0, wallCol); capDown(b, [pts[k], pts[k + 1], back[k + 1], back[k]], y1, wallCol);
  }
  quad(fr(pts[0], back[0]), y0, y1, wallCol); quad(fr(back[n - 1], pts[n - 1]), y0, y1, wallCol);
  for (const k of posts) {
    const F = fr(rail[Math.max(0, k - 1)], rail[Math.min(n - 1, k + 1)]), t = k === 0 ? 0.05 : k === n - 1 ? F.len - 0.05 : F.len / 2;
    ledgeStrip(b, F.f, t, y0, 0.1, y1 - y0, 0.03, C.frame);
  }
}
function parapet(b: BuildingTools, F: FR, top: number) { band(b, F, 0, F.len, top - 0.24, top, 0.06, C.soldier); }

function tower(b: BuildingTools) {
  const west = TOWER[3], turn = TOWER[4], crease = TOWER[5], end = TOWER[24], back = TOWER[25];
  const bend = rounded(west, turn, crease, 0.8, 4);
  // west flank, seen above the pizza shop: one window a floor
  const W = face(fr(MAIN_E, bend[0]), L_FRONT - 0.9, T_TOP, C.brick);
  face(fr(west, MAIN_E), L_MAIN - 0.4, T_TOP, C.brick);
  for (const y of T_Y) flatWindow(b, W, W.len - 1.75, 1.35, y);
  parapet(b, W, T_TOP);
  for (let i = 0; i + 1 < bend.length; i++) { const F = face(fr(bend[i], bend[i + 1]), 0, T_TOP, C.brick); parapet(b, F, T_TOP); }
  // flat front: windows over the garage opening
  const F = face(fr(bend.at(-1)!, crease), PAINT, T_TOP, C.brick), G = face(fr(bend.at(-1)!, crease), 0, PAINT, C.brick);
  for (const y of T_Y) flatWindow(b, F, F.len - 0.88, 1.25, y);
  parapet(b, F, T_TOP);
  const g1 = G.len - 0.1, g0 = g1 - 1.9;
  // the garage stands open on the live shop
  faceRetailBay(b, G, g0, g1, [0.04, 2.45], {front: 'gideon', paint: '#d3172b', signs: {}});
  ledgeStrip(b, G.f, g1 - 0.03, 0.04, 0.12, 2.41, 0.06, C.lead); ledgeStrip(b, G.f, g0 + 0.03, 0.04, 0.12, 2.41, 0.06, C.lead);
  for (const [p, q] of [[g0 - 0.22, g0], [g1, G.len]]) band(b, G, p, q, 0, 2.55, 0.08, C.white);
  // the flats' own front door, in the bend beside the pizza shop
  opening(b, G, 0.42, 0.04, 0.72, 2.35, {depth: 0.18, back: C.dark, frame: C.white, edge: 0.05});
  // Gideon's red board
  band(b, G, g0 - 0.12, G.len - 0.02, 2.55, 3.55, 0.12, C.white);
  band(b, G, g0 - 0.06, G.len - 0.08, 2.68, 3.49, 0.17, C.red);
  const mid = (g0 + g1) / 2;
  letters(b, G, 'GIDEON', mid, 2.89, 0.42, C.white, 0.2, 1.75);
  for (const y of [2.79, 3.35]) band(b, G, mid - 0.8, mid + 0.8, y, y + 0.035, 0.2, C.white);

  // the round front: windows and banners run over several facets as one sheet
  const arc = arcThrough(crease, [0.5, 2.36], end, 12);
  arc.slice(0, -1).forEach((p, i) => {
    const frame = fr(p, arc[i + 1]), lit = i >= 1 && i <= 5, ys = lit ? [PAINT, ...T_Y.flat(), DRUM_TOP] : [PAINT, DRUM_TOP];
    for (let k = 0; k < ys.length; k += 2) piece(frame, ys[k], ys[k + 1], C.brick);
    parapet(b, frame, DRUM_TOP);
    if (lit) for (const [y0, y1] of T_Y) { course(b, frame, 0, frame.len, y0 - 0.24); course(b, frame, 0, frame.len, y1 + 0.04); }
    if (i >= 3 && i <= 6) { piece(frame, 0, BANNER[0], C.painted); piece(frame, BANNER[1], PAINT, C.painted); } else piece(frame, 0, PAINT, C.painted);
    if (i >= 1 && i <= 9) band(b, frame, 0, frame.len, 2.72, 3.05, 0.08, C.painted, [i === 1, i === 9]);
  });
  // casement, white panel, wide light
  for (const y of T_Y) curvedWindow(b, arc.slice(1, 7), y, C.brick, [C.glass, C.glass, C.frame, C.glass, C.glass], [0, 1, 2, 3, 5]);
  // Gideon's two red banners behind the shop window
  curvedWindow(b, arc.slice(3, 8), BANNER, C.painted, [C.red, C.red, C.red, C.red], [0, 2, 4]);
  for (const k of [4, 6]) {
    const A = fr(arc[k - 1], arc[k + 1]);
    [...'GIDEON'].forEach((ch, n) => letters(b, A, ch, A.len / 2, BANNER[1] - 0.41 - n * 0.285, 0.27, C.white, 0.02, 0.4));
  }
  // roofs: the round part stands 1.7 m over the flat one
  const flat: P2[] = [...bend, ...arc, back, TOWER[26], TOWER[0], TOWER[1], TOWER[2], west];
  capUp(b, flat, T_TOP - 0.3, C.roof);
  const chord: P2[] = [...arc, back.map((v, k) => (k ? v + 3.6 : v + 0.95)) as P2, [crease[0] - 0.35, crease[1] - 1.6]];
  capUp(b, chord, DRUM_TOP - 0.25, C.roof);
  const n = arc.length;
  for (const [p, q] of [[chord[n - 1], chord[n]], [chord[n], chord[n + 1]], [chord[n + 1], chord[0]]]) face(fr(p, q), T_TOP - 0.3, DRUM_TOP, C.brick);
  for (const [p, q] of [[end, back], [back, TOWER[26]], [TOWER[26], TOWER[0]]]) face(fr(p, q), K_TOP - 0.4, T_TOP, C.brick);
  for (const [p, q] of [[TOWER[0], TOWER[1]], [TOWER[1], TOWER[2]], [TOWER[2], west]]) face(fr(p, q), 0, T_TOP, C.brick);
}

function corner(b: BuildingTools) {
  const [backE, , backW, , side, tip, east] = CORNER;
  const S = face(fr(side, tip), 3.05, K_TOP, C.brick), P = face(fr(side, tip), 0, 3.05, C.brick);
  const E = face(fr(tip, east), 3.05, K_TOP, C.brick), Q = face(fr(tip, east), 0, 3.05, C.brick);
  // slit windows up the stairs, the top one six-sided in the photo
  for (const [y0, y1, w] of [[4.75, 6.0, 0.42], [7.55, 8.65, 0.42], [10.4, 11.4, 0.6]]) opening(b, S, 0.62, y0, w, y1 - y0, {depth: 0.1, edge: 0.1});
  for (const e of [-1, 1]) addPolys(b, S.f, [{pts: e < 0 ? [[0.32, 10.4, 0.05], [0.32, 11.4, 0.05], [0.08, 10.95, 0.05]] : [[0.92, 10.4, 0.05], [1.16, 10.95, 0.05], [0.92, 11.4, 0.05]]}], C.frame);
  // front door in its white surround
  opening(b, P, 1.5, 0.04, 0.82, 2.2, {depth: 0.3, back: C.dark, frame: C.white, edge: 0.05});
  for (const t of [0.98, 2.02]) slab(b, P.f, t, 0, 0.2, 2.28, 0.1, C.white);
  slab(b, P.f, 1.5, 2.28, 1.3, 0.2, 0.14, C.white);
  // Kapsalon Intermode's grey front on both sides of the corner: piers, a fascia, a white-framed window each side
  const pui = (F: Face, t0: number, t1: number, w0: number, w1: number, cols: number, live: boolean) => {
    for (const [p, q] of [[t0, w0], [w1, t1]]) band(b, F, p, q, 0, 3.05, 0.1, C.painted);
    if (!live) band(b, F, w0, w1, 0, 0.55, 0.1, C.painted, [false, false]);
    band(b, F, w0, w1, 2.4, 3.05, 0.06, C.painted, [false, false]);
    // the room opens to the street side only: two rooms would cut through each other behind the corner
    if (live) { faceRetailBay(b, F, w0, w1, [0.04, 2.4], {front: 'intermode', paint: '#59616b', signs: {}, depth: 3}); return; }
    opening(b, F, (w0 + w1) / 2, 0.55, w1 - w0, 1.85, {depth: 0.16, edge: 0, reveal: C.painted});
    for (const y of [0.55, 2.32]) ledgeStrip(b, F.f, (w0 + w1) / 2, y, w1 - w0, 0.08, 0.08, C.frame, 0.0);
    for (let k = 0; k <= cols; k++) ledgeStrip(b, F.f, w0 + 0.04 + (w1 - w0 - 0.08) * k / cols, 0.55, 0.08, 1.85, 0.08, C.frame, 0.0);
  };
  pui(P, 2.2, P.len + 0.1, 2.62, P.len - 0.5, 1, false);
  pui(Q, 0, 3.75, 0.5, 3.7, 2, true);
  const board = (F: FR, t0: number, t1: number) => {
    band(b, F, t0 + 0.05, t1 - 0.05, 3.17, 3.81, 0.18, C.dark);
    for (const y of [3.11, 3.81]) ledgeStrip(b, F.f, (t0 + t1) / 2, y, t1 - t0, 0.06, 0.25, C.lead);
    for (const t of [t0 + 0.025, t1 - 0.025]) ledgeStrip(b, F.f, t, 3.17, 0.05, 0.64, 0.25, C.lead);
    letters(b, F, 'KAPSALON INTERMODE', (t0 + t1) / 2, 3.31, 0.4, C.white, 0.21, t1 - t0 - 0.3);
  };
  board(S, 1.35, S.len - 0.35); board(E, 0.3, 3.5);
  // the two front doors to the flats at the east end
  for (const t of [4.2, 5.25]) {
    opening(b, Q, t, 0.04, 0.8, 2.2, {depth: 0.3, back: C.dark, frame: C.white, edge: 0.05});
    opening(b, Q, t, 2.32, 0.8, 0.5, {depth: 0.12, frame: C.white, edge: 0.06});
  }
  band(b, Q, 3.7, 5.75, 2.86, 3.0, 0.1, C.white);
  // upper windows on the Jan van Galenstraat and the hoist beam over them
  for (const y of K_Y) { opening(b, E, 2.75, y[0] + 0.1, 1.4, 1.7, {...WIN, rows: 1, bars: [1.2]}); opening(b, E, 4.85, y[0] + 0.1, 0.95, 1.7, {...WIN, cols: 1, bars: [1.2]}); }
  slab(b, E.f, 2.75, 12.2, 0.14, 0.2, 0.9, C.dark);
  // the white window boxes round the corner: 2.9 m along the side, 1.05 m along the street, 0.5 m out
  const u = E.f.tangent, v = E.f.n, at = (p: number, q: number): P2 => [tip[0] + u[0] * p + v[0] * q, tip[1] + u[1] * p + v[1] * q];
  const OUT = 0.5, SIDE = 2.9, STREET = 1.05;
  const ell = [at(0, -SIDE), at(-OUT, -SIDE), at(-OUT, OUT), at(STREET, OUT), at(STREET, 0), at(0, 0)];
  const shelf = [at(0, -SIDE + 0.12), at(-OUT + 0.14, -SIDE + 0.12), at(-OUT + 0.14, OUT - 0.14), at(STREET - 0.12, OUT - 0.14), at(STREET - 0.12, 0), at(0, 0)];
  for (const [y0, y1] of K_Y) {
    const sides = [0, 1, 2, 3].map(k => face(fr(ell[k], ell[k + 1]), y0, y1, C.box));
    const pane = (F: Face, t0: number, t1: number) => {
      opening(b, F, (t0 + t1) / 2, y0 + 0.16, t1 - t0, 1.02, {depth: 0.1, edge: 0.03});
      opening(b, F, (t0 + t1) / 2, y0 + 1.28, t1 - t0, 0.44, {depth: 0.1, edge: 0.03});
    };
    const L = sides[1].len, m = 0.13, step = (L - 2 * m) / 3;
    for (let k = 0; k < 3; k++) pane(sides[1], m + k * step + (k ? 0.05 : 0), m + (k + 1) * step - (k < 2 ? 0.05 : 0));
    pane(sides[2], 0.14, sides[2].len - 0.12); pane(sides[0], 0.12, sides[0].len - 0.1);
    // lead cap over it, dark shelf under it
    const lip = [at(0, -SIDE - 0.05), at(-OUT - 0.08, -SIDE - 0.05), at(-OUT - 0.08, OUT + 0.08), at(STREET + 0.05, OUT + 0.08), at(STREET + 0.05, 0), at(0, 0)];
    for (let k = 0; k < 4; k++) { face(fr(lip[k], lip[k + 1]), y1, y1 + 0.1, C.lead); face(fr(shelf[k], shelf[k + 1]), y0 - 0.16, y0, C.dark); }
    capUp(b, lip, y1 + 0.1, C.lead); capDown(b, lip, y1, C.lead); capDown(b, ell, y0, C.box); capDown(b, shelf, y0 - 0.16, C.dark);
  }
  for (const F of [S, E]) parapet(b, F, K_TOP);
  capUp(b, CORNER, K_TOP - 0.25, C.roof);
  for (const [p, q] of [[east, backE], [backE, backW]]) face(fr(p, q), 0, K_TOP, C.brick);
}

function lowShop(b: BuildingTools) {
  const [ne, nw, , sw, , se, seBack, eastBack] = LOW, mainW: P2 = [-13.08, -2.19], mainE = MAIN_E;
  // the flats, set back
  const M = face(fr(mainW, mainE), 0, L_MAIN, C.brick);
  for (const t of [1.35, 3.9, 6.45]) for (const y of [[5.45, 6.85], [8.2, 9.6], [11.0, 12.35]] as P2[]) opening(b, M, t, y[0], 1.35, y[1] - y[0], WIN);
  for (const y of [8.2, 11.0]) course(b, M, 0, M.len, y - 0.24);
  parapet(b, M, L_MAIN);
  slab(b, M.f, 3.9, 12.75, 0.14, 0.2, 0.9, C.dark);
  for (const [p, q] of [[eastBack, ne], [ne, nw], [nw, mainW]]) face(fr(p as P2, q as P2), 0, L_MAIN, C.brick);
  capUp(b, [nw, mainW, mainE, eastBack, ne], L_MAIN - 0.25, C.roof);
  // the shop in front: brick band over it, running round into the tower
  const bend = rounded(sw, se, seBack, 1.15, 6), F = face(fr(sw, bend[0]), 0, L_FRONT, C.brick);
  parapet(b, F, L_FRONT);
  for (let i = 0; i + 1 < bend.length; i++) { const R = face(fr(bend[i], bend[i + 1]), 3.5, L_FRONT, C.pale); parapet(b, R, L_FRONT); }
  capDown(b, [...bend, se].slice(0, -1), 3.5, C.white);
  const roof: P2[] = [sw, ...bend, seBack, mainE, mainW];
  capUp(b, roof, L_FRONT - 0.7, C.roof);
  face(fr(mainW, sw), 0, L_FRONT, C.brick);
  // the round end hangs over a white panel on the chord, dark grey below
  const under = face(fr(bend[0], bend.at(-1)!), 0, 3.5, C.white);
  band(b, under, 0, under.len, 0, 2.3, 0.06, C.painted);
  // doors to the flats at the west end, diamonds over them
  for (const t of [0.6, 1.6]) {
    opening(b, F, t, 0.04, 0.78, 2.3, {depth: 0.25, back: C.dark, frame: C.white, edge: 0.05});
    for (const s of [-0.09, 0.09]) band(b, F, t + s * 5 - 0.03, t + s * 5 + 0.03, 0, 2.5, 0.08, C.white);
    opening(b, F, t, 2.75, 0.5, 0.32, {depth: 0.08, edge: 0.07});
  }
  // Domino's (panorama 2025-09-26): a dark-framed window with white blinds in its top lights, white letters straight on
  // the brick, and the red and blue tile beside them
  const w = F.len - 0.12 - 2.2, mid = 2.2 + w / 2, HEAD = 3.3;
  faceRetailBay(b, F, 2.2, 2.2 + w, [0.15, HEAD], {front: 'pizza', paint: '#3b3f42', signs: {}});
  letters(b, F, "Domino's", mid + 0.25, 3.5, 0.42, C.white, 0.05, w - 1);
  const tile = (t: number, y: number, r: number, out: number) => {
    // a square on its corner, its upper right half red and its lower left half blue
    addPolys(b, F.f, [{pts: [[t - r / 2, y + r / 2, out], [t + r / 2, y - r / 2, out], [t + r, y, out], [t, y + r, out]]}], C.red);
    addPolys(b, F.f, [{pts: [[t - r, y, out], [t, y - r, out], [t + r / 2, y - r / 2, out], [t - r / 2, y + r / 2, out]]}], C.blue);
  };
  tile(mid - 1.0, 3.74, 0.27, 0.05);
}

export function buildJanVanGalenstraat168(_w: number, _d: number, b: BuildingTools) {
  resetFaces();
  tower(b); corner(b); lowShop(b);
  flushFaces(b);
}
