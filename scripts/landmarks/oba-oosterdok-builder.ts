import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {offset, rect, slabOf} from './glass-storey-kit';
import {strut, type Col, type FR} from './modern-front-kit';
import {cutWall, disc, hole, poly, ringSlab, skin, slab, type Pt} from './monument-front-kit';
import type {Frame} from './nearbar-kit';

/**
 * OBA OOSTERDOK, the central library (Jo Coenen, 2007). Metres east (x) and south (z) of the anchor, y above the square.
 * Outlines: the twelve building parts of OpenStreetMap, corrected with the national height survey (AHN, 0.5 m): the canopy lies at 35.4 m, the
 * front block at 41, the rear one at 44.6 and the plant rooms at 46; the curved glass on the west side reaches 24.2 and the low wing before
 * it 8.3. Fronts: street panoramas of 17 June 2025 (recording_2025-06-17_09-10-34_00653, 00655, 00657, 00661, 00601) and, for the west side,
 * the water panoramas of 26 January 2021 (TMX7316010203-001982, 81 to 87), laid flat on the walls with a metre grid.
 * Guessed: the closed yard on the north side, which no panorama sees.
 */
const STONE: Col = 'stone', CEDAR: Col = 'red', JOINT: Col = 'slate', MESH: Col = 'white', METAL: Col = 'concrete', GLASS: Col = 'glass', STEEL: Col = 'greyBrick', SIGN: Col = 'pink', GOLD: Col = 'ochre';
const FLOOR = 1.6, SOFFIT = 12, STOREY = 3.9, ROOF = 32.2;
/** The upper box behind the wooden window frames, the south front first. */
const BOX: Pt[] = [[-7, 27.27], [13.8, 30.9], [14.3, 23.3], [15.2, 8.3], [15.8, 3.1], [16.4, -3.9], [16.7, -11.2], [16.7, -18.5], [16.1, -26], [14.5, -34], [-23, -26.1], [-19.6, -10.8], [-18.2, -1.6], [-16.2, 19.4], [-16, 24.9], [-7, 24.9]];
const CURVE: Pt[] = [[-28.6, -25], [-26.9, -19], [-25, -13], [-23.7, -7], [-22.5, -1], [-21.4, 5], [-20.6, 11], [-20.3, 17], [-20.8, 23.8]];
const LOW: Pt[] = [[-34.4, -26], [-33.3, -19], [-31.8, -13], [-30.6, -7], [-29.3, -1], [-27.7, 5], [-26.3, 11], [-25.05, 17], [-24.3, 24.6]];

/** One wooden frame per window: a pane beside a perforated screen that slides in front of it, left or right. */
function cells(b: BuildingTools, a: Pt, c: Pt, n: number, rows: number[], screens: (col: number, row: number) => 'L' | 'R', c0 = false, c1 = false) {
  const F = skin(a, c, c0, c1), w = F.len / n, holes = rows.flatMap(r => Array.from({length: n}, (_, i) => hole(w * (i + 0.5), SOFFIT + STOREY * r + 0.62, w - 1.05, 2.66, {depth: 0.3})));
  const y0 = SOFFIT + STOREY * rows[0], y1 = SOFFIT + STOREY * (rows[rows.length - 1] + 1);
  cutWall(b, F, [[0, y0], [F.len, y0], [F.len, y1], [0, y1]], holes, CEDAR);
  for (const r of rows) for (let i = 0; i < n; i++) {
    const s = screens(i, r) === 'L' ? -1 : 1, W = w - 1.05, ws = W * (0.32 + 0.1 * ((i * 3 + r * 5) % 3)), t = w * (i + 0.5), y = SOFFIT + STOREY * r + 0.62;
    slab(b, F.f, t + s * (W - ws) / 2, y, ws, 2.66, 0.06, MESH, -0.18, true); slab(b, F.f, t + s * (W / 2 - ws - 0.05), y, 0.1, 2.66, 0.1, METAL, -0.18, 'post');
  }
  for (let i = 0; i <= n; i++) slab(b, F.f, Math.min(F.len - 0.09, Math.max(0.09, w * i)), y0, 0.18, y1 - y0, 0.05, JOINT, 0, 'post');
  for (const r of rows) slab(b, F.f, F.len / 2, SOFFIT + STOREY * r - 0.04, F.len, 0.26, 0.09, JOINT);
}

/** A curtain wall between two points: glass, uprights and rails. */
function curtain(b: BuildingTools, a: Pt, c: Pt, y0: number, y1: number, n: number, rails: number[], bar: Col = STEEL, out = 0.02) {
  const F = side(a, c); slab(b, F.f, F.len / 2, y0 + 0.01, F.len - 0.12, y1 - y0 - 0.02, 0.22, GLASS, out - 0.12);
  for (let i = 0; i <= n; i++) slab(b, F.f, Math.min(F.len - 0.05, Math.max(0.05, F.len * i / n)), y0, 0.1, y1 - y0, 0.2, bar, out - 0.03, 'post');
  for (const y of rails) slab(b, F.f, F.len / 2, y, F.len, 0.12, 0.16, bar, out);
}
/** The frame on a wall line, left to right as seen from outside. */
function side(a: Pt, c: Pt): FR {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: Pt = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  return {f: {origin: a, tangent: t, n: [-t[1], t[0]]}, len: l};
}
const column = (b: BuildingTools, x: number, z: number, y0: number, y1: number, r = 0.43) => b.add(new T.CylinderGeometry(r, r, y1 - y0, 14, 1, true), METAL, x, (y0 + y1) / 2, z);

function stone(b: BuildingTools) {
  // the west pier, the canopy and the louvred opening behind it
  slabOf(b, [[-15.6, 30.4], [-15.2, 35.3], [-14.1, 35.4], [-6.2, 33.7], [-7.1, 29.6]], 0, 34.8, STONE);
  slabOf(b, [[-15.4, 28.1], [-15.6, 30.4], [-15.2, 35.3], [-14.1, 35.4], [6, 37.1], [23.9, 38.5], [23.1, 28.1]], 34.75, 35.4, STONE);
  slabOf(b, [[-15.3, 28.2], [-15.5, 30.4], [-15.3, 32], [23.3, 32], [23, 28.2]], 35.36, 36.1, STONE);
  slabOf(b, [[-15.3, 22.6], [-15.4, 28.2], [-7.6, 28.2], [-7.6, 22.6]], 34.75, 36.05, STONE);
  slabOf(b, rect(18.4, 23, 22.6, 28.2), 34.75, 36.05, STONE);
  for (let z = 23.4; z < 28; z += 0.75) b.box(5.4, 34.95, z, 26, 0.42, 0.12, METAL);
  for (const x of [-7.4, -1, 5.4, 11.8, 18.2]) b.box(x, 34.8, 25.4, 0.2, 0.9, 5.6, METAL);
  // the front block over the window frames, the rear block, the plant rooms and the north core
  slabOf(b, [[18.2, 8.1], [19.5, 22.9], [23, 22.9], [21.8, 7.9]], 0, 40.95, STONE);
  slabOf(b, [[-16.6, -1.7], [-15.2, 22.9], [23.2, 22.9], [21.3, 0]], ROOF, 41, STONE);
  slabOf(b, [[-18.5, -1.7], [-16.4, 21.4], [-15.1, 21.4], [-16.5, -1.7]], ROOF, 36, STONE);
  slabOf(b, [[-23.2, -26.4], [-18.4, -1.4], [20.7, -1.2], [17.6, -35], [6.4, -32.6], [-3.4, -30.6]], ROOF, 44.6, STONE);
  slabOf(b, [[-17.8, -23.5], [-16.6, -5], [16.2, -5], [14.6, -26.5]], 44.56, 46.1, METAL);
  slabOf(b, [[-4.2, -47.1], [-2.6, -27], [7.1, -28], [5.5, -47.8]], 0, 45.8, STONE);
  slots(b);
}

/** Narrow slits cut high in the stone, in the loose rhythm of the photographs. */
function slots(b: BuildingTools) {
  const row = (a: Pt, c: Pt, y: number, step: number, h: number, y1: number, y0 = ROOF) => {
    const F = skin(a, c), at: number[] = []; for (let t = 1.2, i = 0; t < F.len - 0.8; t += step * [0.6, 1.3, 0.8, 1.6][i % 4], i++) at.push(t);
    cutWall(b, F, [[0, y0], [F.len, y0], [F.len, y1], [0, y1]], at.map((t, i) => hole(t, y + 0.7 * (i % 3), 0.32, h, {depth: 0.3})), STONE);
  };
  row([21.98, 7.9], [21.32, 0.1], 36.6, 1.7, 1.7, 41); row([23.22, 22.9], [21.98, 8], 37, 1.7, 1.7, 41, 36.2);
  row([20.72, -1.3], [17.64, -34.8], 35.2, 1.9, 1.9, 44.6);
  row([-18.52, -1.6], [-16.42, 21.3], 32.9, 1.9, 1.5, 36); row([-23.2, -26.2], [-18.45, -1.6], 35, 1.9, 1.9, 44.6);
  row([17.66, -35.02], [6.45, -32.62], 35.2, 1.9, 1.9, 44.6); row([-3.4, -30.62], [-23.2, -26.42], 35.2, 1.9, 1.9, 44.6);
  // stair windows on both sides of the north core
  for (const [a, c] of [[[7.15, -28], [5.6, -47.8]], [[-4.3, -47.1], [-2.8, -29]]] as [Pt, Pt][]) {
    const F = skin(a, c); cutWall(b, F, [[0, 0], [F.len, 0], [F.len, 45.8], [0, 45.8]], [3, 8.4, 13.8].map(t => hole(t, 1.4, 2.2, 6.2, {depth: 0.3})).concat(Array.from({length: 24}, (_, i) => hole(4 + 5.4 * (i % 3), 13.2 + STOREY * (i / 3 | 0), 1.6, 2.2, {depth: 0.3}))), STONE);
  }
}

function windows(b: BuildingTools) {
  slabOf(b, BOX, SOFFIT, ROOF + 0.02, JOINT); slabOf(b, offset(BOX, 0.36), SOFFIT - 0.3, SOFFIT + 0.02, METAL);
  const all = [0, 1, 2, 3, 4], front = ['RRLRR', 'RRLRL', 'RLRLL', 'LRLRL', 'RLRLL'], mix = (i: number, r: number) => (i * 5 + r * 3) % 4 < 2 ? 'L' : 'R';
  cells(b, BOX[0], BOX[1], 5, all, (i, r) => front[r][i] as 'L' | 'R', true, true);
  cells(b, BOX[1], BOX[2], 2, all, mix, true);
  for (let i = 3; i < 9; i++) { const l = Math.hypot(BOX[i + 1][0] - BOX[i][0], BOX[i + 1][1] - BOX[i][1]); cells(b, BOX[i], BOX[i + 1], Math.max(1, Math.round(l / 4)), all, mix); }
  const yard = (t: number): Pt => [14.5 - 37.5 * t, -34 + 7.9 * t]; cells(b, yard(0), yard(0.19), 2, all, mix); cells(b, yard(0.5), yard(1), 5, all, mix);
  cells(b, BOX[13], BOX[14], 1, all, () => 'R');
  // the west side over the curved glass: wooden panels with four windows, wherever the photographs show them
  for (const [p, q, at] of [[BOX[12], BOX[13], [1.4, 7.8, 13.2, 16.8]], [BOX[11], BOX[12], [4.5]], [BOX[10], BOX[11], [3.5, 10.5]]] as [Pt, Pt, number[]][]) {
    const F = skin(p, q); cutWall(b, F, [[0, 23.9], [F.len, 23.9], [F.len, ROOF], [0, ROOF]], at.map(t => hole(t, 28.3, 2.3, 2.7, {depth: 0.3})), CEDAR);
    for (let t = 2.1; t < F.len; t += 2.6) slab(b, F.f, t, 23.9, 0.1, 4.2, 0.05, JOINT, 0, 'post'); slab(b, F.f, F.len / 2, 27.95, F.len, 0.2, 0.06, JOINT);
  }
  // open terraces between the window box and the east pier
  for (let k = 0; k < 6; k++) { const y = SOFFIT - 0.3 + STOREY * k; slabOf(b, [[14, 23], [15, 8.4], [18.3, 8.3], [19.5, 22.6]], y, y + 0.32, METAL); b.box(16.8, y + 0.32, 22.7, 5.2, 0.95, 0.08, JOINT); }
  // and the narrow ones behind the west pier
  for (let k = 0; k < 6; k++) { const y = SOFFIT - 0.3 + STOREY * k; slabOf(b, [[-14.5, 25], [-14.5, 29.6], [-7.2, 29.6], [-7.2, 25]], y, y + 0.32, METAL); }
}

/** The glass that swings along the side street, with its sunshades, the grey frame that ends it and the low wing at its foot. */
function west(b: BuildingTools) {
  const T0 = 24.2, back: Pt[] = [[-16.6, 23.2], [-18.4, -1.6], [-19.8, -10.8], [-23.2, -26]];
  slabOf(b, [...CURVE, ...back], 8.2, T0, JOINT); slabOf(b, offset([...CURVE, ...back], 0.12), T0 - 0.06, T0 + 0.25, STEEL);
  for (let i = 0; i + 1 < CURVE.length; i++) {
    curtain(b, CURVE[i], CURVE[i + 1], 8.3, T0, 2, [10.6, 12.9, 15.2, 17.5, 19.8, 22.1]);
    const F = side(CURVE[i], CURVE[i + 1]); for (let y = 10; y < T0; y += 2.3) slab(b, F.f, F.len / 2, y, F.len + 0.1, 0.16, 0.16, STEEL, 0.75);
    for (const t of [0.05, F.len / 2]) slab(b, F.f, t, 8.4, 0.12, T0 - 8.5, 0.12, STEEL, 0.62, 'post');
  }
  curtain(b, [-23.2, -26.05], CURVE[0], 8.3, T0, 3, [10.6, 12.9, 15.2, 17.5, 19.8, 22.1]);
  // the frame: up beside the curve, over the tall window, and round the terrace of the low wing
  const S = side([-24.5, 24.6], [-15.9, 25.5]), put = (t0: number, t1: number, y0: number, y1: number, d = 2.4) => slab(b, S.f, (t0 + t1) / 2, y0, t1 - t0, y1 - y0, d, METAL, -d + 0.5);
  put(2.9, 3.8, 7.3, 25); put(3.8, 8.5, 24.1, 25); put(0, 0.85, 4.5, 8.4); put(0.85, 2.9, 7.3, 8.4); put(0, 8.5, 4.4, 5.3);
  slabOf(b, [[-20.6, 22.2], [-20.6, 23], [-16.2, 23.4], [-16.2, 22.6]], 5.2, 24.3, JOINT);
  const G = (t: number, o: number): Pt => [S.f.origin[0] + S.f.tangent[0] * t + S.f.n[0] * o, S.f.origin[1] + S.f.tangent[1] * t + S.f.n[1] * o];
  curtain(b, G(0.85, -1.7), G(8.4, -1.7), 5.3, 24.1, 5, [8.2, 13.6, 14.3, 19]);
  const rail = side(G(0.85, 0.3), G(8.5, 0.3)); for (const y of [6.3]) slab(b, rail.f, rail.len / 2, y, rail.len, 0.07, 0.07, STEEL); for (let t = 0.1; t < rail.len; t += 1.4) slab(b, rail.f, t, 5.3, 0.05, 1, 0.05, STEEL);
  column(b, -16, 23.9, 5.3, SOFFIT - 0.3);
  // the low wing: shop glass under a tall band of metal sheets
  const low: Pt[] = [...LOW, [-15.9, 25.3], [-18.4, -1.6], [-23.2, -26]]; slabOf(b, offset(low, -0.5), 0, 4.55, METAL); slabOf(b, [...LOW.slice(0, -1), [-24.6, 22.6], [-16.1, 23.4], [-18.4, -1.6], [-23.2, -26]], 4.5, 8.3, METAL);
  for (let i = 0; i + 1 < LOW.length; i++) {
    const F = side(LOW[i], LOW[i + 1]), p = [F.f.origin[0] - F.f.n[0] * 0.4, F.f.origin[1] - F.f.n[1] * 0.4] as Pt, q = [p[0] + F.f.tangent[0] * F.len, p[1] + F.f.tangent[1] * F.len] as Pt;
    curtain(b, p, q, 0.2, 4.3, 4, []); for (const t of [0.05, F.len / 2]) slab(b, F.f, t, 4.5, 0.05, 3.8, 0.02, STEEL, 0, 'post');
  }
  curtain(b, [-23.3, -25.6], [LOW[0][0] + 0.5, LOW[0][1] + 0.4], 0.2, 4.4, 6, [2.6]);
  curtain(b, G(0.3, 0.1), G(8.5, 0.1), 0.2, 4.45, 5, []);
}

function base(b: BuildingTools) {
  // the glass foot, set back under the window box
  const foot: Pt[] = [[-7.4, 23.4], [13.3, 26.6], [13.9, 23], [14.8, 8.3], [15.4, 3], [16, -3.9], [16.3, -11.2], [16.3, -18.5], [15.7, -26], [14, -33.4], [-22.6, -25.7], [-19.2, -10.8], [-17.8, -1.6], [-16, 23]];
  slabOf(b, foot, 0, SOFFIT - 0.28, JOINT); curtain(b, foot[0], foot[1], FLOOR, SOFFIT - 0.3, 12, [4.5]);
  for (let i = 2; i < 9; i++) { const l = Math.hypot(foot[i + 1][0] - foot[i][0], foot[i + 1][1] - foot[i][1]); curtain(b, foot[i], foot[i + 1], 0.25, SOFFIT - 0.3, Math.round(l / 1.7), [4.4, 8.3]); }
  const N = side(foot[9], foot[10]); curtain(b, foot[9], foot[10], 4.6, SOFFIT - 0.4, 14, [8.2]); slab(b, N.f, N.len / 2, 0, N.len, 4.5, 0.2, STONE); slab(b, N.f, N.len / 2, 4.4, N.len, 0.3, 0.5, METAL);
  slab(b, N.f, 22, 0, 10.5, 4.1, 0.06, JOINT, 0.2); column(b, N.f.origin[0] + N.f.tangent[0] * 26.6 + N.f.n[0] * 0.7, N.f.origin[1] + N.f.tangent[1] * 26.6 + N.f.n[1] * 0.7, 0, 4.4); for (const t of [3, 11, 33]) { slab(b, N.f, t, 0, 2.6, 3, 0.06, JOINT, 0.2); }
  // the gallery along the entrance, on white columns
  const F = side([-7.2, 26.2], [13.4, 29.75]); slab(b, F.f, F.len / 2, 7.55, F.len, 0.75, 3, METAL, -2.6); for (const [x, z] of [[-6.5, 24.9], [1.95, 26.4], [10.3, 27.85]]) { column(b, x, z, FLOOR, 7.6); column(b, x, z, 8.2, SOFFIT - 0.25); }
  oba(b, F.f, 12.4, 8.45, 0.42); oba(b, N.f, 16.4, 4.9, 0.55);
  // the low glass room left of the doors, with a terrace on it, and the revolving door
  const room = rect(-7.2, 0.3, 24.6, 28.2); slabOf(b, offset(room, -0.15), FLOOR, 4.4, JOINT); slabOf(b, offset(room, 0.2), 4.4, 5, METAL); curtain(b, [-7.2, 28.2], [0.3, 28.2], FLOOR, 4.4, 5, []); curtain(b, [0.3, 28.2], [0.3, 25], FLOOR, 4.4, 2, []);
  for (const y of [5.9]) { b.box(-3.4, y, 28.3, 7.6, 0.07, 0.07, STEEL); b.box(0.4, y, 26.6, 0.07, 0.07, 3.4, STEEL); } for (let x = -7; x < 0.6; x += 1.45) b.box(x, 5, 28.3, 0.05, 0.95, 0.05, STEEL);
  b.add(new T.CylinderGeometry(1.7, 1.7, 0.45, 18), STEEL, 5.8, 4.2, 26.3); b.add(new T.CylinderGeometry(1.55, 1.55, 2.4, 18, 1, true), JOINT, 5.8, 2.8, 26.3); for (const a of [0.5, 1.1, 2, 2.6]) b.box(5.8 + 1.6 * Math.cos(a), FLOOR, 26.3 + 1.6 * Math.sin(a), 0.1, 2.4, 0.1, STEEL);
  // the glass hall under the east pier
  const hall: Pt[] = [[13.6, 23], [13.6, 29.4], [23.4, 30.6], [23.4, 23]]; slabOf(b, offset(hall, -0.12), 0, 8.3, JOINT); slabOf(b, offset(hall, 0.12), 8.3, 8.65, METAL);
  curtain(b, hall[1], hall[2], 0.9, 8.3, 6, [4.6]); curtain(b, hall[2], hall[3], 0.4, 8.3, 4, [4.6]); curtain(b, hall[0], hall[1], FLOOR, 8.3, 4, [4.6]);
  // eight steps up from the square
  slabOf(b, [[-7.2, 23.5], [-6.3, 33.2], [13.6, 33.2], [13.6, 26]], 0, FLOOR, STONE);
  for (let i = 1; i < 8; i++) b.box(3.7, 0, 33.2 + 0.36 * i - 0.18, 20, FLOOR - 0.2 * i, 0.36, STONE);
  for (const x of [0.5, 8.5]) { strut(b, [x, 2.6, 33], [x, 1.1, 35.9], 0.04, STEEL, 6); for (const [z, y] of [[33, 1.6], [35.9, 0.2]]) b.box(x, y, z, 0.07, 1, 0.07, STEEL); }
}

/** The red name: o, b and an a stood on its head. */
function oba(b: BuildingTools, f: Frame, t: number, y: number, out: number) {
  const d = 0.32; ringSlab(b, f, t + 0.75, y + 0.78, 0.36, 0.75, d, SIGN, out, 18);
  slab(b, f, t + 1.95, y, 0.42, 2.5, d, SIGN, out); ringSlab(b, f, t + 2.68, y + 0.82, 0.4, 0.82, d, SIGN, out, 18);
  ringSlab(b, f, t + 4.45, y + 0.78, 0.4, 0.75, d, SIGN, out, 18); slab(b, f, t + 4.4, y + 0.62, 1.1, 0.3, d, SIGN, out); disc(b, f, t + 3.85, y + 0.3, 0.24, d, SIGN, out + 0.02);
}

/** `bibliotheek` in gold letters down the west side of the pier, read from top to bottom. */
function name(b: BuildingTools) {
  const F = side([-15.62, 30.2], [-15.2, 35.3]), h = 1.5, k = 0.27, o = 0.05, d = 0.12; let y = 32.2;
  // (u, v) runs along the word and up its letters: down the wall and to the right of it
  const bar = (u: number, v: number, w: number, tall: number) => slab(b, F.f, 1.4 + v + tall / 2, y - u - w, tall, w, d, GOLD, o), O = (u: number) => ringSlab(b, F.f, 1.4 + h / 2 - 0.15, y - u, 0.33, 0.6, d, GOLD, o, 14);
  for (const c of 'bibliotheek') {
    let w = 1.75;
    if (c === 'b') { bar(0, 0, k, 2); O(0.72); } else if (c === 'l') { bar(0, 0, k, 2); w = 0.75; } else if (c === 'i') { bar(0, 0, k, 1.2); bar(0, 1.5, k, 0.3); w = 0.75; }
    else if (c === 'o') { O(0.62); } else if (c === 't') { bar(0.2, 0, k, 1.7); bar(0, 0.95, 0.75, k); w = 1.15; }
    else if (c === 'h') { bar(0, 0, k, 2); bar(0.2, 0.93, 0.8, k); bar(0.85, 0, k, 1.05); w = 1.6; }
    else if (c === 'e') { O(0.62); bar(0.2, 0.47, 0.85, 0.24); } else { bar(0, 0, k, 2); for (const s of [1, -1]) poly(b, F.f, 1.4 + 0.6, y, ([[0.2, 0], [0.45, 0], [1.1, 0.6], [0.75, 0.6]] as Pt[]).map(([u, v]): Pt => [s * v, -u]), d, GOLD, o); }
    y -= w * 0.93;
  }
}

export function buildObaOosterdok(_width: number, _depth: number, b: BuildingTools) { stone(b); windows(b); west(b); base(b); name(b); }
