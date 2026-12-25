/**
 * Van Gogh Museum: Rietveld's grey-brick museum of 1973 on Paulus Potterstraat (BAG 0363100012098679), Kurokawa's oval wing of 1999 on
 * Museumplein and the glass entrance hall of 2015 in the northern half of the same oval (BAG 0363100012211564).
 *
 * Outlines and heights: BAG and 3DBAG LoD2.2 (heights above +0.6 m NAP). Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0):
 * recording_2025-07-30_09-59-09_01498 and _01571 (Paulus Potterstraat), b_20250115_1006_Track23_Sphere_00005 (Van Baerlestraat side),
 * b_20250115_1006_Track21_Sphere_00035 (glass block, hall entrance), recording_2025-09-29_08-09-56_00772, _00765 (Museumplein side),
 * _00815, _00789, _00798 and TMX7316010203-002454_pano_0000_000313 (oval and hall).
 *
 * Native metres from the anchor, x east, z south.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import {lettering} from './venue-kit';

type P3 = [number, number, number];
const WING = 12.95, PODIUM = 7.2, MAIN = 21, GLASS = 18.85, LANTERN = 23.95;

/** The dark museum board: a thin panel with the name in four lines. */
function board(b: BuildingTools, f: Front, t: number, y: number, w: number, o = 0) {
  const h = w * 1.04, len = Math.hypot(f.e[0] - f.a[0], f.e[1] - f.a[1]), tan: P2 = [(f.e[0] - f.a[0]) / len, (f.e[1] - f.a[1]) / len];
  f.box(t - w / 2, t + w / 2, y, y + h, o, o + 0.18, 'blue');
  const frame = {origin: f.a, tangent: tan, n: [-tan[1], tan[0]] as P2};
  (['Van', 'Gogh', 'Museum'] as const).forEach((s, i) => lettering(b, frame, s, t, y + h * (0.7 - i * 0.2), w * 0.034, 0.04, 'white', o + 0.2));
  lettering(b, frame, 'Amsterdam', t, y + h * 0.1, w * 0.017, 0.04, 'white', o + 0.2);
}

export function buildVanGoghMuseum(b: BuildingTools) {
  const plan = (ring: P2[], y: number, c: Col = 'slate') => {
    const s = new T.ShapeGeometry(new T.Shape(ring.map(p => new T.Vector2(p[0], -p[1])))).toNonIndexed();
    s.rotateX(-Math.PI / 2); s.translate(0, y, 0); s.deleteAttribute('uv'); b.add(s, c);
  };
  /** Plain walls of a closed volume; `front` leaves an edge to a detailed Front. */
  const shell = (ring: P2[], y0: number, y1: number, c: Col, skip: number[] = []) => {
    ring.forEach((p, i) => { if (!skip.includes(i)) { const f = new Front(b, p, ring[(i + 1) % ring.length]); f.face(rect(0, f.len, y0, y1), [], 0, c); } });
  };
  /** Thin metal edge along a roof. */
  const coping = (f: Front, y: number, c: Col = 'concrete') => { f.box(0, f.len, y - 0.1, y + 0.1, -0.3, 0.08, c); f.quad([f.len, y - 0.1, -0.3], [0, y - 0.1, -0.3], [0, y + 0.1, -0.3], [f.len, y + 0.1, -0.3], c); };
  const window = (f: Front, h: Hole, lights: number, transom?: number, glass: Col = 'glass') => f.glaze(h, {frame: 'dark', glass, depth: 0.45, lights, transoms: transom === undefined ? [] : [transom], bar: 0.09});

  // --- Rietveld: the wing along Van Baerlestraat ------------------------------------------------------------------------------------------
  const A: P2 = [-32.6, -12.7], B: P2 = [-18.3, 20], C: P2 = [-14.1, 18.1], D: P2 = [-9.6, -11.5], E: P2 = [-13.8, -21.1];
  const sw = new Front(b, A, B), nw = new Front(b, E, A), recess = new Front(b, D, E), south = new Front(b, B, C);
  {
    // five shop windows in a white frame, over a louvred base
    const bays: Hole[] = [0, 1, 2, 3, 4].map(k => ({t: 13.6 + k * 4.86, w: 4.4, y0: 1.45, y1: 5.85})), vents: Hole[] = bays.map(h => ({t: h.t, w: h.w, y0: 0.15, y1: 1.05}));
    sw.wall(rect(0, sw.len, 0, WING), [...bays, ...vents], 'brick', 0, 0.45);
    bays.forEach(h => window(sw, h, 2, 4.0));
    for (const h of vents) { sw.face(outline(h), [], -0.45, 'greyBrick'); for (let k = 0; k < 5; k++) sw.box(h.t - 2.2, h.t + 2.2, 0.2 + k * 0.17, 0.28 + k * 0.17, -0.4, -0.12, 'dark'); }
    sw.band(11.15, 35.45, 5.85, 6.15, 0.12, 'white'); sw.band(11.15, 35.45, 1.05, 1.45, 0.12, 'white');
    for (let k = 0; k <= 5; k++) { const t = 11.17 + k * 4.86; sw.box(t - 0.23, t + 0.23, 0, 1.05, 0, 0.12, 'white'); sw.box(t - 0.23, t + 0.23, 1.45, 5.85, 0, 0.12, 'white'); }
    // a poster in one window, as the shop has
    sw.box(22.2, 24.4, 1.75, 3.6, -0.42, -0.34, 'ochre'); sw.box(22.4, 24.2, 1.9, 2.7, -0.34, -0.3, 'blue');
    board(b, sw, 33.4, 9.4, 2.4);
    coping(sw, WING);
  }
  {
    // front on Paulus Potterstraat: blank brick, and the glazed stair at the corner
    const stair: Hole = {t: 18.05, w: 4.3, y0: 0.15, y1: 12.2};
    nw.wall(rect(0, nw.len, 0, WING), [stair], 'brick', 0, 0.35);
    nw.glaze(stair, {frame: 'dark', glass: 'glass', depth: 0.35, lights: 2, transoms: [2.6, 7.2, 9.7], bar: 0.12});
    nw.box(15.9, 20.2, 4.75, 5.15, -0.3, 0.06, 'white');
    board(b, nw, 1.5, 9.6, 2.5); board(b, recess, recess.len - 1.4, 9.6, 2.5);
    recess.face(rect(0, recess.len, 0, WING), [], 0, 'brick'); south.face(rect(0, south.len, 0, WING), [], 0, 'brick');
    shell([C, [-9.4, 14.8], [-9.6, 3.9], [-14.4, -9.7], D], 0, WING, 'brick', [4]);
    plan([A, B, C, [-9.4, 14.8], [-9.6, 3.9], [-14.4, -9.7], D, E], WING - 0.02);
    for (const f of [nw, recess, south]) coping(f, WING);
  }
  // --- the entrance recess: terrace, steps, canopy on one white post ----------------------------------------------------------------------
  const N0: P2 = [-3.2, -20.3], N1: P2 = [-1, -15.3], N2: P2 = [13.4, -27.6];
  {
    const line = new Front(b, [-3.4, -25.72], E), L = line.len; // the wing's front line drawn on across the recess
    const back = new Front(b, N1, D);
    back.wall(rect(0, back.len, 0, PODIUM + 0.4), [{t: back.len / 2, w: 7.6, y0: 1.9, y1: 5.6}], 'brick', 0, 0.3);
    back.glaze({t: back.len / 2, w: 7.6, y0: 1.9, y1: 5.6}, {frame: 'dark', glass: 'glass', depth: 0.3, lights: 5, transoms: [4.3], bar: 0.1});
    // terrace floor and its brick parapet; the steps climb beside it
    line.box(4.2, L + 0.05, 0, 1.75, -7.4, -0.3, 'pink'); line.box(4.2, L + 0.02, 0, 2.85, -0.3, 0, 'brick'); line.box(4.2, L + 0.02, 2.85, 2.95, -0.34, 0.04, 'white');
    for (let i = 0; i < 10; i++) line.box(0.6, 4.2, i * 0.175, (i + 1) * 0.175, -7.4, -0.5 - i * 0.32, 'pink');
    for (const t of [0.75, 4.05]) { line.box(t - 0.03, t + 0.03, 2.65, 2.72, -7, -3.7, 'greyBrick'); for (let k = 0; k < 4; k++) line.box(t - 0.03, t + 0.03, 1.75, 2.65, -7 + k * 1.05, -6.95 + k * 1.05, 'greyBrick'); }
    // canopy: over the recess and on round the corner of the wing
    line.box(-1.2, L, 5.95, 6.5, -9.3, 1.7, 'white'); line.quad([L, 5.95, -9.3], [-1.2, 5.95, -9.3], [-1.2, 6.5, -9.3], [L, 6.5, -9.3], 'white'); line.box(L, L + 5.2, 5.95, 6.5, 0.01, 1.7, 'white');
    line.box(2.0, 2.45, 1.75, 5.95, -0.75, -0.3, 'white');
    for (let k = 0; k < 6; k++) for (const o of [-6, -3.4]) line.box(1 + k * 1.7, 1.25 + k * 1.7, 5.88, 5.95, o, o + 0.25, 'ochre');
  }
  // --- the low podium round the galleries -------------------------------------------------------------------------------------------------
  const S0: P2 = [3.5, 32.2], S1: P2 = [32.9, 10.7], S2: P2 = [29.9, 4], S3: P2 = [32.4, 2.3], S4: P2 = [23.7, -9.7], S5: P2 = [17.6, -18];
  {
    const n = new Front(b, N2, N0), strip: Hole = {t: 8.7, w: 15.4, y0: 0.6, y1: 2.85};
    n.wall(rect(0, n.len, 0, PODIUM), [strip], 'brick', 0, 0.4); n.glaze(strip, {frame: 'dark', depth: 0.4, lights: 8, bar: 0.08});
    n.box(0.9, 16.5, 2.85, 2.97, 0, 0.08, 'white'); n.box(0.9, 16.5, 0.48, 0.6, 0, 0.12, 'white'); coping(n, PODIUM);
    const w = new Front(b, N0, N1); w.face(rect(0, w.len, 0, PODIUM), [], 0, 'brick'); coping(w, PODIUM);

    // seven big windows between white posts along the square
    const s = new Front(b, S0, S1), wins: Hole[] = [0, 1, 2, 3, 4, 5, 6].map(k => ({t: 3.55 + k * 5.0, w: 4.35, y0: 2.2, y1: 6.0}));
    s.wall(rect(0, s.len, 0, PODIUM), wins, 'brick', 0, 0.55); wins.forEach((h, k) => {
      window(s, h, 2, undefined);
      if (k !== 1 && k !== 4) s.box(h.t - 2.08, h.t + 2.08, k % 2 ? 4.4 : 5.0, 5.9, -0.42, -0.36, 'copper'); // sun blinds
    });
    s.band(0.9, 36.1, 6.0, 6.18, 0.07, 'white'); s.band(0.9, 36.1, 2.0, 2.2, 0.1, 'concrete');
    for (let k = 0; k <= 7; k++) { const t = 1.05 + k * 5; s.box(t - 0.32, t + 0.32, 2.2, 6.0, 0, 0.07, 'white'); }
    coping(s, PODIUM);
    // the open brick frame that carries the front on to the corner
    s.box(s.len, 40.4, 6.1, PODIUM, -1.3, 0, 'brick'); s.box(39.1, 40.4, 0, 6.1, -1.3, 0, 'brick'); s.box(s.len, 40.44, PODIUM, PODIUM + 0.1, -1.34, 0.04, 'concrete');
    s.box(s.len, 39.1, 0, 0.9, -0.3, 0, 'brick');
    for (let k = 0; k < 9; k++) s.box(36.65 + k * 0.27, 36.69 + k * 0.27, 0.9, 1.9, -0.18, -0.14, 'dark'); s.box(s.len, 39.1, 1.9, 1.96, -0.2, -0.12, 'dark');
    // behind it a planted terrace under a white slab
    const K = s.at(40.4), e = new Front(b, K, S3);
    { const c: P2[] = [e.at(1.3), S1, S2, S3], g = new Front(b, c[0], c[3]); g.box(0, g.len, 6.15, PODIUM + 0.04, -0.3, 0, 'copper'); plan(c, PODIUM + 0.04, 'copper'); plan(c, 6.2, 'copper'); }; e.box(1.3, e.len - 0.05, 0, 2.3, -1.1, 0, 'brick');
    for (let k = 0; k < 6; k++) { const t = 1.9 + k * (e.len - 2.4) / 5; e.box(t - 0.5, t + 0.45, 2.3, 2.85 + (k % 3) * 0.18, -0.95, -0.12 + (k % 2) * 0.08, 'bronze'); }
    { const f = new Front(b, S1, S2), h: Hole = {t: f.len / 2, w: 5.4, y0: 2.3, y1: 6}; f.wall(rect(0, f.len, 0, PODIUM), [h], 'brick', 0, 0.2); f.glaze(h, {frame: 'dark', depth: 0.2, lights: 3, bar: 0.08}); }
    const ring: P2[] = [N0, N1, [6.8, 14.3], [2.6, 30.2], S0, S1, S2, S3, S4, S5, N2];
    shell([S1, S2, S3, S4, S5, N2], 0, PODIUM, 'brick', [0, 5]);
    for (const [p, q] of [[S1, S2], [S2, S3], [S3, S4], [S4, S5], [S5, N2]] as const) coping(new Front(b, p, q), PODIUM);
    // hidden inner edge, closing the volume
    for (const [p, q] of [[N1, [6.8, 14.3]], [[6.8, 14.3], [2.6, 30.2]], [[2.6, 30.2], S0]] as [P2, P2][]) { const f = new Front(b, p, q); f.face(rect(0, f.len, 0, PODIUM), [], 0, 'brick'); }
    plan(ring, PODIUM - 0.02);
    shell([[26.3, -12.9], [23.8, -16.2], [20.4, -13.4], [22.8, -10]], 0, 2.1, 'brick'); plan([[26.3, -12.9], [23.8, -16.2], [20.4, -13.4], [22.8, -10]], 2.1);
  }
  // --- the tall gallery block ---------------------------------------------------------------------------------------------------------------
  const M1: P2 = D, M2: P2 = [11.1, -20.6], M3: P2 = [23.2, 6.9], M4: P2 = [6.8, 14.3];
  {
    const n = new Front(b, M2, M1), e = new Front(b, M3, M2), s = new Front(b, M4, M3);
    const strips: Hole[] = [{t: 5.2, w: 9.4, y0: 7.75, y1: 11.1}, {t: 16.1, w: 11.4, y0: 7.75, y1: 11.1}];
    const rc = n.len - 9.42; // the recess below has its own back wall
    n.wall([[0, 0], [rc, 0], [rc, PODIUM + 0.4], [n.len, PODIUM + 0.4], [n.len, MAIN], [0, MAIN]], strips, 'brick', 0, 0.4); strips.forEach((h, i) => n.glaze(h, {frame: 'dark', depth: 0.4, lights: i ? 7 : 5, bar: 0.08}));
    n.band(0.2, n.len - 0.4, 11.1, 11.4, 0.1, 'white'); n.band(0.2, n.len - 0.4, 7.45, 7.75, 0.1, 'white'); for (const t of [0.35, 10.15, 21.95]) n.box(t - 0.15, t + 0.15, 7.75, 11.1, 0, 0.1, 'white');
    e.face(rect(0, e.len, 0, MAIN), [], 0, 'brick'); s.face(rect(0, s.len, 0, MAIN), [], 0, 'brick');
    // louvres under the overhang, between white bands
    for (const [f, t0, t1] of [[s, 0.1, s.len], [e, 0, 7.5]] as const) {
      f.box(t0, t1, 7.35, 8.75, 0, 0.05, 'greyBrick'); for (let k = 0; k < 7; k++) f.box(t0, t1, 7.42 + k * 0.19, 7.5 + k * 0.19, 0.05, 0.14, 'concrete');
      f.box(t0, t1, 8.75, 9.05, 0, 0.16, 'white'); for (let t = t0 + 0.1; t < t1; t += 4.2) f.box(t, t + 0.22, 7.3, 8.75, 0, 0.18, 'white');
    }
    for (const t of [8, 16.2, 24]) e.box(t, t + 0.12, 9.1, MAIN, 0, 0.12, 'greyBrick'); // rain pipes
    board(b, s, s.len - 1.95, 16.6, 3.6, 0.01); board(b, e, 1.95, 16.6, 3.6, 0.01);
    shell([M1, [-14.4, -9.7], [-12.6, -2.7], [-10.4, -0.6], [-9.6, 3.9], [-5.4, 10], M4], 0, MAIN, 'brick', [6]);
    plan([M1, [-14.4, -9.7], [-12.6, -2.7], [-10.4, -0.6], [-9.6, 3.9], [-5.4, 10], M4, M3, M2], MAIN - 0.02);
    for (const f of [n, e, s, new Front(b, M1, [-14.4, -9.7]), new Front(b, [-14.4, -9.7], [-12.6, -2.7]), new Front(b, [-12.6, -2.7], [-10.4, -0.6])]) coping(f, MAIN);
    const flue: P2[] = [[-13.7, -2.2], [-12.9, 0.1], [-10.5, -0.6], [-11.5, -3.1]]; shell(flue, WING - 0.1, 26.5, 'brick'); plan(flue, 26.5);
    const duct: P2[] = [[13.2, -16.0], [19.3, -2.2], [21.3, -3], [14.9, -17]]; shell(duct, PODIUM - 0.05, 12, 'brick'); plan(duct, 12);
  }
  // --- the glass office block and the white-framed lantern ----------------------------------------------------------------------------------
  /** Curtain wall: a sheet of glass behind a square grid of bars. */
  const grid = (p: P2, q: P2, y0: number, y1: number, pitch: number, bar: number, out: number, glass: Col, metal: Col, foot = y0) => {
    const f = new Front(b, p, q); f.face(rect(0, f.len, foot, y1), [], 0, glass);
    const n = Math.max(1, Math.round(f.len / pitch)), m = Math.max(1, Math.round((y1 - y0) / pitch));
    for (let i = 0; i <= n; i++) { const t = bar / 2 + (f.len - bar) * i / n; f.box(t - bar / 2, t + bar / 2, y0, y1, 0, out, metal); }
    for (let k = 0; k <= m; k++) { const y = y0 + bar / 2 + (y1 - y0 - bar) * k / m; f.box(0, f.len, y - bar / 2, y + bar / 2, 0, out - 0.03, metal); }
    return f;
  };
  {
    const a: P2 = [-14.4, 17.1], c: P2 = [-6.8, 34.4], d: P2 = [3.2, 29.8], e: P2 = [0.6, 25], g: P2 = [-1, 23.1], h: P2 = [-4.9, 12.7];
    const w = grid(a, c, 0, GLASS, 1.26, 0.1, 0.12, 'green', 'stone'); grid(c, d, 0, GLASS, 1.26, 0.1, 0.12, 'green', 'stone');
    grid(d, e, PODIUM, GLASS, 1.26, 0.1, 0.12, 'green', 'stone', 0); grid(e, g, PODIUM, GLASS, 1.26, 0.1, 0.12, 'green', 'stone', 0);
    const hid = new Front(b, g, h); hid.face(rect(0, hid.len, 0, GLASS), [], 0, 'green'); grid(h, a, WING, GLASS, 1.26, 0.1, 0.12, 'green', 'stone', 0);
    plan([a, c, d, e, g, h], GLASS - 0.02);
    // staff entrance under a glass canopy
    w.box(9.6, 13.4, 0, 3.7, 0.12, 0.2, 'dark'); w.box(8.8, 14.2, 3.8, 3.9, 0.12, 2.1, 'concrete'); w.box(10.4, 12.6, 0.1, 2.9, 0.2, 0.24, 'glass');
    const L: P2[] = [[-8.6, 3.8], [-6, 9.8], [-4.7, 12.6], [-0.3, 22.8], [2.5, 24.1], [4.4, 22.3], [3.6, 20.9], [8.5, 18.4], [13.7, 13.2], [11.4, 12.3], [6.8, 14.3], [2.8, 5.2], [-1.3, 6.1], [-4.3, 2.7]]; // roof outline from 3DBAG
    const from = [19, 19, GLASS, GLASS, PODIUM, PODIUM, PODIUM, PODIUM, PODIUM, MAIN, MAIN, MAIN, MAIN, MAIN];
    L.forEach((p, i) => grid(p, L[(i + 1) % L.length], from[i] - 0.05, LANTERN, 2.4, 0.26, 0.2, 'glass', 'copper', from[i] >= MAIN ? MAIN - 0.3 : 0));
    plan(L, LANTERN - 0.02, 'glass');
  }

  oval(b);
}

/** Kurokawa's wing and the glass hall: two halves of one ellipse (fitted to the BAG outline within 0.1 m), cut along a chord. */
function oval(b: BuildingTools) {
  const CX = 21.35, CZ = 50.26, RA = 27.94, RB = 18.04, U: P2 = [0.8075, -0.5899], V: P2 = [0.5899, 0.8075];
  const at = (f: number, inset: number): P2 => { const c = (RA - inset) * Math.cos(f), s = (RB - inset) * Math.sin(f); return [CX + c * U[0] + s * V[0], CZ + c * U[1] + s * V[1]]; };
  // chord axes: s along it (east-north-east), w away from it into the wing
  const Q: P2 = [20.9, 46.24], CD: P2 = [0.9257, -0.3782], CN: P2 = [0.3782, 0.9257];
  const S = (p: P2) => (p[0] - Q[0]) * CD[0] + (p[1] - Q[1]) * CD[1], W = (p: P2) => (p[0] - Q[0]) * CN[0] + (p[1] - Q[1]) * CN[1];
  const P = (s: number, w: number): P2 => [Q[0] + s * CD[0] + w * CN[0], Q[1] + s * CD[1] + w * CN[1]];
  const tris = (v: P3[], c: Col, smooth = false) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); void smooth; b.add(g, c); };
  const quad = (p: P3, q: P3, r: P3, t: P3, c: Col) => tris([p, q, r, p, r, t], c);
  const up = (p: P2, y: number): P3 => [p[0], y, p[1]];
  /** Angles where the ring at `inset` crosses w = `at`; the wing lies between them through the south. */
  const cut = (inset: number, w: number): [number, number] => {
    const f = (a: number) => W(at(a, inset)) - w, root = (lo: number, hi: number) => { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if ((f(lo) < 0) === (f(m) < 0)) lo = m; else hi = m; } return (lo + hi) / 2; };
    return [root(-Math.PI / 2, Math.PI / 2), root(Math.PI / 2, 3 * Math.PI / 2)];
  };
  const crown = (s: number, w: number) => { const q = Math.min(1.03, Math.abs(s + 1) / 27); return 14.9 - 2.1 * q * q - 2.1 * q ** 8 - 0.07 * w; };
  const lean = (y: number) => 1.7 * (1 - y / 12);

  // --- the granite drum: slabs with open joints before a dark backing --------------------------------------------------------------------
  const TOP = 9.55, ROWS = 8, COLS = 40, tones: Col[] = ['stone', 'stone', 'pink', 'copper'];
  const onWall = (u: number, y: number, inset: number): P3 => { const [a0, a1] = cut(inset, lean(y)); return up(at(a0 + (a1 - a0) * u, inset), y); };
  for (let i = 0; i < COLS; i++) {
    const u0 = i / COLS, u1 = (i + 1) / COLS;
    quad(onWall(u1, 0, 0.62), onWall(u0, 0, 0.62), onWall(u0, TOP, 0.62), onWall(u1, TOP, 0.62), 'greyBrick');
    for (let k = 0; k < ROWS; k++) {
      const y0 = TOP * k / ROWS + 0.02, y1 = TOP * (k + 1) / ROWS - 0.02, g = 0.013 / COLS * 1.0, c = tones[(i * 7 + k * 11 + ((i * k) % 5)) % 4];
      quad(onWall(u1 - g, y0, 0.55), onWall(u0 + g, y0, 0.55), onWall(u0 + g, y1, 0.55), onWall(u1 - g, y1, 0.55), c);
    }
    // the ledge on top, the glass slot behind it, the soffit and the rim of the roof
    const ring = (u: number, inset: number, y: (p: P2) => number): P3 => { const [a0, a1] = cut(inset, 0.02); const p = at(a0 + (a1 - a0) * u, inset); return up(p, y(p)); };
    const rim = (p: P2) => crown(S(p), Math.max(0, W(p))), out = -0.12, inn = 2.1;
    const slot = (p: P2) => Math.max(TOP + 0.05, rim(p) - 1.55);
    quad(onWall(u1, TOP, 0.55), onWall(u0, TOP, 0.55), ring(u0, inn, () => TOP), ring(u1, inn, () => TOP), 'stone');
    quad(ring(u1, inn, () => TOP), ring(u0, inn, () => TOP), ring(u0, inn, slot), ring(u1, inn, slot), 'glass');
    quad(ring(u1, inn, slot), ring(u0, inn, slot), ring(u0, out, p => rim(p) - 0.42), ring(u1, out, p => rim(p) - 0.42), 'red');
    quad(ring(u1, out, p => rim(p) - 0.42), ring(u0, out, p => rim(p) - 0.42), ring(u0, out, rim), ring(u1, out, rim), 'concrete');
    // roof: five sheets from the rim up to the chord
    const p0 = ring(u0, out, rim), p1 = ring(u1, out, rim), half = (p: P3): P2 => P(S([p[0], p[2]]), 0);
    for (let k = 0; k < 4; k++) {
      const m = (p: P3, r: number): P3 => { const h = half(p), q: P2 = [p[0] + (h[0] - p[0]) * r, p[2] + (h[1] - p[2]) * r]; return up(q, crown(S(q), Math.max(0, W(q)))); };
      quad(m(p1, k / 4), m(p0, k / 4), m(p0, (k + 1) / 4), m(p1, (k + 1) / 4), 'concrete');
    }
  }
  // the leaning cut face over the hall, in metal panels, with the print room's box standing out of it
  {
    // its top edge takes the roof's own chord points, so the two sheets meet
    const [a0, a1] = cut(-0.12, 0.02), [g0, g1] = cut(0.55, lean(0)).map(a => S(at(a, 0.55)));
    for (let i = 0; i < COLS; i++) {
      const t = (u: number) => { const p = at(a0 + (a1 - a0) * u, -0.12), q = P(S(p), 0); return up(q, crown(S(q), 0)); }, g = (u: number) => { const s0 = S([t(0)[0], t(0)[2]]), s1 = S([t(1)[0], t(1)[2]]), s = S([t(u)[0], t(u)[2]]); return up(P(g0 + (g1 - g0) * (s - s0) / (s1 - s0), lean(0)), 0); };
      quad(g((i + 1) / COLS), g(i / COLS), t(i / COLS), t((i + 1) / COLS), i % 5 ? 'concrete' : 'red');
    }
    const box: P2[] = [P(-10.6, 0.6), P(4.6, 0.6), P(3.7, -3.9)];
    box.forEach((p, i) => { const q = box[(i + 1) % 3]; quad(up(p, 4.2), up(q, 4.2), up(q, 11.3), up(p, 11.3), 'concrete'); }); roof(b, box.map(p => up(p, 11.3)), 'concrete'); roof(b, box.map(p => up(p, 4.2)), 'concrete');
  }
  // the board beside the hall's east end
  { const [a0] = cut(0.55, lean(7)), m = a0 + 0.17, p = at(m - 0.06, 0.45), q = at(m + 0.06, 0.45), f = new Front(b, q, p); board(b, f, f.len / 2, 5.5, 3.0, 0.03); }

  // --- the glass hall ----------------------------------------------------------------------------------------------------------------------
  const GAP = -1.3, LOW = 4.3, SEG = 18, LEVELS = [2.6, 4.9, 7.0];
  const [e0, e1] = cut(0.1, GAP), arc = (r: number, inset = 0.1): P2 => at(e0 - (e0 - (e1 - 2 * Math.PI)) * r, inset); // east end, round by the north, to the west end
  const eave = (p: P2) => 8.35 + 1.8 * Math.min(1, Math.abs(S(p) + 1) / 26) ** 2;
  const s0 = S(arc(0)), s1 = S(arc(1)), low = (r: number): P3 => up(P(s0 - 1.1 + (s1 + 1.1 - (s0 - 1.1)) * r, GAP), LOW);
  const bar = (p: P3, q: P3, w: number, c: Col) => {
    const a = new T.Vector3(...p), d = new T.Vector3(...q).sub(a), len = d.length(), g = new T.BoxGeometry(w, len, w).toNonIndexed(); g.deleteAttribute('uv');
    g.translate(0, len / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); b.add(g, c);
  };
  for (let i = 0; i <= SEG; i++) {
    const r = i / SEG, p = arc(r), y = eave(p), end = i === 0 || i === SEG;
    bar(up(p, 0), up(p, y), end ? 0.13 : 0.08, 'gold'); bar(up(p, y), low(r), end ? 0.13 : 0.08, 'gold');
    if (i === SEG) break;
    const n = (i + 1) / SEG, q = arc(n), z = eave(q);
    quad(up(p, 0), up(q, 0), up(q, z), up(p, y), 'canopyGlass'); quad(up(p, y), up(q, z), low(n), low(r), 'canopyGlass');
    bar(up(p, y), up(q, z), 0.12, 'gold'); bar(up(p, 0.12), up(q, 0.12), 0.24, 'concrete'); for (const l of LEVELS) bar(up(p, l), up(q, l), 0.07, 'gold');
    for (const k of [0.36, 0.7]) { const on = (a: P3, c: P3): P3 => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k]; bar(on(up(p, y), low(r)), on(up(q, z), low(n)), 0.07, 'gold'); }
    // yellow sun blinds and the doors beneath them, at the west end; the painted wall at the east end
    const inside = (a: P2): P2 => { const c: P2 = [CX, CZ], d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [a[0] + (c[0] - a[0]) * 0.07 / d, a[1] + (c[1] - a[1]) * 0.07 / d]; }, ip = inside(p), iq = inside(q);
    if (i >= SEG - 5 && i < SEG - 1) {
      quad(up(ip, 3.0), up(iq, 3.0), up(iq, z - 0.5), up(ip, y - 0.5), 'ochre');
      { const m: P2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; bar(up(m, 0.35), up(m, 2.7), 0.1, 'gold'); }
      if (i === SEG - 4 || i === SEG - 2) quad(up(ip, 1.5), up(iq, 1.5), up(iq, 2.5), up(ip, 2.5), 'copper');
    }
    if (i === 1 || i === 2) { // the painted wheat field, in bands
      const bands: [number, Col][] = [[0.6, 'ochre'], [1.3, 'bronze'], [1.7, 'ochre'], [2.5, 'copper'], [2.9, 'ochre'], [3.3, 'blue'], [3.8, 'stone'], [4.7, 'stone']];
      bands.slice(0, -1).forEach(([y0, c], k) => quad(up(ip, y0), up(iq, y0), up(iq, bands[k + 1][0]), up(ip, bands[k + 1][0]), c));
    }
    if (i % 3 === 1 && i > 2 && i < SEG - 5) { const m = low(r), f = arc(r, 1.6); bar(up([f[0] + (m[0] - f[0]) * 0.1, f[1] + (m[2] - f[1]) * 0.1], 0), up(f, y - 0.9), 0.3, 'concrete'); }
  }
  // the low glazed link between hall and wing, and its two ends
  const we = lean(LOW) + 0.05, l0 = low(0), l1 = low(1);
  const j0 = up(P(s0 - 0.6, we), LOW), j1 = up(P(s1 + 0.6, we), LOW);
  quad(l0, l1, j1, j0, 'greyBrick'); quad([l0[0], 0, l0[2]], [l1[0], 0, l1[2]], l1, l0, 'canopyGlass'); quad([j1[0], 0, j1[2]], [j0[0], 0, j0[2]], j0, j1, 'red');
  for (const [p, j, r] of [[l0, j0, 0], [l1, j1, 1]] as const) {
    const foot: P3 = [p[0], 0, p[2]], jf: P3 = [j[0], 0, j[2]]; quad(foot, jf, j, p, 'glass'); bar(foot, p, 0.14, 'gold'); bar(jf, j, 0.14, 'gold'); bar(p, j, 0.14, 'gold');
    const a = arc(r); tris([up(a, 0), foot, p, up(a, 0), p, up(a, eave(a))], 'canopyGlass');
  }
}
