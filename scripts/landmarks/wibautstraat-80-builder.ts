import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, opening, planFrame, resetFaces, sub, wall, type Col, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, poly, ringSlab, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {box} from './old-row-kit';
import {boardSign, type Decal} from './store-sign-kit';
import {solidWord} from './solid-word-kit';

/**
 * Wibautstraat 62-84 and Eerste Oosterparkstraat 50: BAG pand 0363100012129127, 1966, an office block rebuilt as homes ("FLOOR"). Two wings in an L:
 * five floors of white brick bands and dark ribbon windows, an open dark floor, and over it a crown of two floors in a grid of taupe posts that stands
 * half a metre out. Shops under it: Gall & Gall, Albert Heijn between two V-shaped columns, Etos behind the open corner. A low hall fills the yard.
 *
 * Plan frame: (east, north) metres from the vertex average of the pand, so (u, v) = (native x, -native z). y = 0 is the pavement, 0.75 m NAP (AHN).
 * Walls laid flat from Gemeente Amsterdam panoramas (CC BY 4.0) of 20 June 2025, 2 October 2024, 2 January 2023 and 12 December 2018; their heights are
 * fitted to the roof of 3DBAG LoD2.2 (CC BY 4.0). Roofs from the PDOK aerial photo (CC BY 4.0).
 * INFERRED: the walls of the crown and the open floor behind the yard's frame, the yard side of the short wing (seen only at an angle).
 */
const {fr, capUp, capDown} = planFrame([0, 0], [1, 0], [0, -1]);
const BRICK: Col = 'brick', DARK: Col = 'slate', PIER: Col = 'blue', POST: Col = 'sandstone', PANEL: Col = 'ochre', CONC: Col = 'stone', HALL: Col = 'concrete', MESH: Col = 'greyBrick', ROOF: Col = 'copper', WHITE: Col = 'white';
/** Corners of the L above the street: south end, the crossing, west end. */
const S0: P2 = [22.83, -20.24], A: P2 = [-3.121, 52.197], W0: P2 = [-41.888, 38.102];
const E = fr(S0, A), N = fr(A, W0), DEEP = 16.9, OUT = 20.2, LOW = -0.35, FOOT = 4.22, BAND = 21.84, SOFFIT = 23.9, MID = 26.95, TOP = 30.25, YARD = 4.55;
/** The point `s` metres in from the east front and `r` metres in from the north front. */
const e: P2 = [(A[0] - S0[0]) / E.len, (A[1] - S0[1]) / E.len], w: P2 = [(W0[0] - A[0]) / N.len, (W0[1] - A[1]) / N.len];
const inL = (s: number, r: number): P2 => [A[0] + w[0] * s - e[0] * r, A[1] + w[1] * s - e[1] * r];
const EL = E.len, NL = N.len, STOREY = 3.17, sill = (k: number) => 5.57 + STOREY * k, deck = (k: number) => 4.72 + STOREY * k;
const WEST = fr(inL(NL, 0), inL(NL, OUT)), SOUTH = fr(inL(OUT, EL), inL(0, EL)), glassy = {depth: 0.13, edge: 0.07, frame: DARK, bar: 0.07};

/** A street front: bands of white brick over a dark ribbon, four panes to a bay between grey piers. */
function front(b: BuildingTools, F: FR, first: number, bay: number) {
  const R0 = sub(F, 0, F.len, -0.12), R = face(R0, FOOT, BAND, DARK);
  for (let k = 0; k < 6; k++) { const y0 = k ? sill(k - 1) + 1.8 : FOOT, y1 = k < 5 ? sill(k) : BAND; band(b, R0, 0, F.len, y0, y1, 0.12, BRICK); }
  const cuts = [0.1]; for (let t = first; t < F.len - 1.2; t += bay) cuts.push(t); cuts.push(F.len - 0.1);
  for (let k = 0; k < 5; k++) for (let i = 0; i + 1 < cuts.length; i++) {
    const p = cuts[i] + 0.24, q = cuts[i + 1] - 0.24; if (q - p < 0.8) continue;
    opening(b, R, (p + q) / 2, sill(k) + 0.1, q - p, 1.6, {...glassy, cols: Math.max(1, Math.round((q - p) / 1.12))}); ledgeStrip(b, R.f, (p + q) / 2, sill(k) + 0.42, q - p, 0.05, 0.05, DARK, -0.04);
    if (i) slab(b, R.f, cuts[i], sill(k), 0.44, 1.8, 0.08, PIER);
  }
}
/** The two ends: white brick, a window round the corner and one in the middle, and a slit where the wall runs on past the balconies. `at` counts from the street corner. */
function end(b: BuildingTools, F: FR, at: (t: number) => number) {
  const span = (p: number, q: number): [number, number] => { const s = [at(p), at(q)].sort((x, y) => x - y); return [s[0], s[1]]; }, [a, c] = span(0, DEEP), B = face(sub(F, a, c - a), FOOT, BAND, BRICK);
  for (let k = 0; k < 5; k++) for (const [p, q, x, y] of [[0.14, 3.15, 1.15, 1.9], [10.6, 13.3, 11.35, 12.15]]) {
    const [s0, s1] = span(p, q), [m0, m1] = span(x, y); opening(b, B, (s0 + s1) / 2 - a, sill(k), s1 - s0, 1.8, {...glassy, colsAt: [m0 - s0, m1 - s0]}); slab(b, F.f, (m0 + m1) / 2, sill(k) + 0.1, m1 - m0, 1.63, 0.05, PIER, -0.13);
  }
  const [s0, s1] = span(17.5, 18.2), [z0, z1] = span(DEEP, OUT), piece = (p: number, q: number, y0: number, y1: number) => box(b, F, p, q, -0.3, 0, y0, y1, BRICK);
  piece(z0, s0, FOOT, BAND); piece(s1, z1, FOOT, BAND); for (let k = 0; k < 6; k++) piece(s0, s1, k ? sill(k - 1) + 1.8 : FOOT, k < 5 ? sill(k) : BAND);
}

/** Cells of the crown from the viewer's left: W a pair of panes, N a narrow one, D a dark panel. The two rows are staggered (photos of 2023 and 2018). */
const CROWN = {
  east: ['NWWWWWNNWWNWWNWNWWNWWWNWWWWNNWNWWWWNWNWWWNNWWW', 'WWNWNWWNWNWWNWWWWNNWWWWNWWNWNWNWWWWNNWWWNWWWNW'],
  north: ['WNWWWDWDWNWWWWNWWNWWNNWW', 'WWNWWDWDWWWNNWWWWNWWNWNW'],
};
const rowY = [[SOFFIT + 0.24, MID - 0.12], [MID + 0.12, TOP - 0.4]];
function grid(b: BuildingTools, F: FR, row: number, cells: string, t0: number, t1: number, back: number, cell: (t: number, w: number, k: string) => void) {
  const n = [...cells].reduce((s, c) => s + (c === 'W' || c === 'P' || c === 'G' ? 2 : 1), 0), m = (t1 - t0) / n, [y0, y1] = rowY[row]; let t = t0;
  slab(b, F.f, t0 + 0.13, y0, 0.26, y1 - y0, back, POST, -back);
  for (const c of cells) { const s = m * (c === 'W' || c === 'P' || c === 'G' ? 2 : 1); cell(t + s / 2, s - 0.24, c); t += s; slab(b, F.f, t < t1 - 0.2 ? t : t1 - 0.13, y0, t < t1 - 0.2 ? 0.22 : 0.26, y1 - y0, back, POST, -back); }
}
function rails(b: BuildingTools, F: FR, t0: number, t1: number, back: number) {
  box(b, F, t0, t1, -back, 0, SOFFIT, rowY[0][0], POST); box(b, F, t0, t1, -back, 0, rowY[0][1], rowY[1][0], POST); box(b, F, t0, t1, -back, 0, rowY[1][1], TOP, POST);
}
function crown(b: BuildingTools) {
  const o = 0.5, back = 0.38, C = {E: fr(inL(-o, EL + o), inL(-o, -o)), N: fr(inL(-o, -o), inL(NL + o, -o)), W: fr(inL(NL + o, -o), inL(NL + o, OUT + o)), S: fr(inL(OUT + o, EL + o), inL(-o, EL + o))};
  const open = C.N.len * 25 / 40, floor = SOFFIT + 0.02;
  for (const [k, F] of [['east', C.E], ['north', C.N]] as const) {
    rails(b, F, 0, F.len, back);
    CROWN[k].forEach((cells, row) => {
      const cut = k === 'north' && row === 1, X = face(sub(F, 0, cut ? open : F.len, -back), row ? MID : floor, row ? TOP - 0.3 : MID, DARK), [y0, y1] = rowY[row];
      grid(b, F, row, cells, 0, F.len, back, (t, wd, c) => { if (c !== 'D' && !(cut && t > open)) opening(b, X, t, y0 + 0.06, wd - 0.1, y1 - y0 - 0.4, {...glassy, depth: 0.1, cols: c === 'W' ? 2 : 1, bars: [0.8]}); });
    });
  }
  // the terrace at the west end of the short wing: the grid runs on, the top floor stands back behind it
  const T0 = NL + o - (C.N.len - open), back2 = 2.4, G = face(fr(inL(T0, back2), inL(NL + 0.12, back2)), MID, TOP - 0.3, DARK), gl = C.N.len - open - 0.4;
  for (let t = 1.4; t < gl - 1; t += 3.1) opening(b, G, t, MID + 0.1, 2.1, 2.2, {...glassy, cols: 2});
  wall(b, fr(inL(T0, -o + back), inL(T0, back2)), MID, TOP - 0.3, DARK);
  capUp(b, [inL(T0, -o), inL(NL + o, -o), inL(NL + o, back2), inL(T0, back2)], MID + 0.02, ROOF);
  // the ends: pale panels between the posts, a few windows (G), and the open frame past the wall
  const W = ['PGPGPP', 'PPGPGP'], len = DEEP + 2 * o - 0.4;
  for (const [F, flip] of [[C.W, false], [C.S, true]] as [FR, boolean][]) {
    const t0 = flip ? F.len - len : 0, t1 = flip ? F.len : len; rails(b, F, 0, F.len, back);
    W.forEach((cells, row) => {
      const cutT = !flip && row === 1 ? back2 + o : 0, X = face(sub(F, t0 + cutT, len - cutT, -back), row ? MID : floor, row ? TOP - 0.3 : MID, PANEL), [y0, y1] = rowY[row];
      grid(b, F, row, flip ? [...cells].reverse().join('') : cells, t0, t1, back, (t, wd, c) => { if (c === 'G' && t - wd / 2 > cutT) opening(b, X, t - t0 - cutT + wd * 0.18, y0 + 0.06, wd * 0.62, y1 - y0 - 0.3, {...glassy, depth: 0.1, bars: [0.8]}); else slab(b, X.f, t - t0 - cutT, y0, 0.05, y1 - y0, 0.03, POST); });
      grid(b, F, row, 'NW', flip ? 0 : len, flip ? t0 : F.len, back, () => {});
    });
  }
  // the yard side: an open frame of the same posts over the balconies, tied back to the wall
  const Y = [fr(inL(OUT + o, OUT + o), inL(OUT + o, EL + o)), fr(inL(NL + o, OUT + o), inL(OUT + o, OUT + o))];
  for (const F of Y) { rails(b, F, 0, F.len, 0.26); for (const row of [0, 1]) grid(b, F, row, 'WNWWNWNWWWNWNWWNWWNWN'.repeat(3).slice(0, Math.round(F.len / 1.7)), 0, F.len, 0.26, () => {}); for (let t = 5; t < F.len - 3; t += 5) for (const y of [SOFFIT, rowY[0][1], rowY[1][1]]) box(b, F, t - 0.11, t + 0.11, -OUT - o + DEEP, -0.26, y, y + 0.22, POST); }
  // soffit under the overhang, the roof with its hatches
  const L = (s: number, r: number, s1: number, r1: number): P2[] => [inL(-o, r1), inL(-o, -o), inL(s1, -o), inL(s1, r), inL(s, r), inL(s, r1)];
  capDown(b, L(DEEP, DEEP, NL + o, EL + o), SOFFIT, PANEL);
  capUp(b, [inL(-o, EL + o), inL(-o, -o), inL(T0, -o), inL(T0, back2), inL(NL + o, back2), inL(NL + o, DEEP), inL(DEEP, DEEP), inL(DEEP, EL + o)], TOP - 0.3, ROOF);
  for (let r = 9; r < EL - 4; r += 8.6) { const F = fr(inL(6, r + 1.2), inL(6, r - 1.2)); box(b, F, 0, 2.4, 0, 1.5, TOP - 0.3, TOP + 0.55, PANEL); }
  for (const s of [12, 20.5, 27, 35.5]) { const F = fr(inL(s, 6.5), inL(s + 2.4, 6.5)); box(b, F, 0, 2.4, 0, 1.5, TOP - 0.3, TOP + 0.55, PANEL); }
  const H = fr(inL(13, 12.4), inL(19.5, 12.4)); box(b, H, 0, 6.5, -2.4, 0, TOP - 0.3, TOP + 1.9, HALL);
}
/** The open floor under the crown: set back 1.6 m on the streets, pale panels flush with the brick at the ends. */
function openFloor(b: BuildingTools) {
  const d = 1.6, Ef = fr(inL(d, EL - 0.05), inL(d, d)), Nf = fr(inL(d, d), inL(NL - 0.05, d));
  capUp(b, [inL(0, EL), inL(0, 0), inL(NL, 0), inL(NL, DEEP), inL(DEEP, DEEP), inL(DEEP, EL)], BAND - 0.06, ROOF);
  for (const F of [Ef, Nf]) { const X = face(F, BAND, SOFFIT, DARK); for (let t = 2.6; t < F.len - 2; t += 5) opening(b, X, t, BAND + 0.1, 3.6, 1.8, {...glassy, cols: 3}); }
  for (const F of [E, N]) { ledgeStrip(b, F.f, F.len / 2, BAND + 0.42, F.len - 0.2, 0.05, 0.05, DARK, -0.2); for (let t = 5; t < F.len - 2; t += 5) slab(b, F.f, t, BAND, 0.1, SOFFIT - BAND, 0.1, DARK, -0.4); }
  for (const [F, at] of [[WEST, (t: number) => t], [SOUTH, (t: number) => OUT - t]] as [FR, (t: number) => number][]) {
    const [p, q] = [at(d), at(DEEP)].sort((x, y) => x - y), X = face(sub(F, p, q - p, -0.05), BAND, SOFFIT, PANEL);
    for (const [m, wd] of [[2.6, 1.1], [11.1, 0.85], [12.7, 1.1]]) opening(b, X, at(m) - p, BAND + 0.12, wd, 1.75, glassy);
  }
}
/** The yard side: a balcony on every floor behind boxes of white brick, dark rails and posts between them. */
function yard(b: BuildingTools) {
  const D = OUT - DEEP;
  for (const [F, from] of [[fr(inL(DEEP, DEEP), inL(DEEP, EL - 0.3)), D], [fr(inL(NL - 0.3, DEEP), inL(DEEP, DEEP)), 0]] as [FR, number][]) {
    const X = face(F, YARD, BAND, DARK), U = face(F, BAND, TOP - 0.3, DARK), n = Math.round((F.len - from) / 4.97), m = (F.len - from) / n;
    for (let k = 0; k < 5; k++) {
      if (k) box(b, F, from, F.len, 0, D, deck(k) - 0.2, deck(k), HALL);
      for (let i = 0; i < n; i++) {
        const c = from + m * (i + 0.5); opening(b, X, c, deck(k) + 0.1, m - 0.9, 2.35, {...glassy, cols: 4});
        if (!k) continue; box(b, F, c - 1.95, c + 1.35, D - 0.12, D + 0.12, deck(k) - 0.28, deck(k) + 0.92, BRICK); for (const y of [0.35, 0.9]) ledgeStrip(b, F.f, c + m / 2 - 0.55, deck(k) + y, m - 3.3, 0.05, 0.05, DARK, D - 0.06);
      }
    }
    for (let i = 1; i < n; i++) slab(b, F.f, from + m * i, YARD, 0.16, BAND - YARD - 1.2, 0.16, DARK, D - 0.3);
    box(b, F, from, F.len, 0, D, deck(5) - 0.02 + 0.2, deck(5) + 0.4, HALL); box(b, F, from, F.len, D - 0.12, D + 0.12, deck(5) + 0.05, BAND, BRICK);
    for (let i = 0; i < n; i++) for (const y of [BAND + 0.05, SOFFIT + 0.3, MID + 0.2]) opening(b, U, from + m * (i + 0.5), y, m - 1.1, y < SOFFIT ? 1.85 : 2.3, {...glassy, cols: 3});
  }
}

/** Panels of expanded metal between concrete posts under a concrete beam: the hall and the walls of the yard. `gaps` are left to the caller. */
function mesh(b: BuildingTools, F: FR, top: number, gaps: [number, number][] = []) {
  const X = face(F, LOW, top, HALL), n = Math.max(1, Math.round(F.len / 2.47)), m = F.len / n, beam = top > 4 ? 0.8 : 0.22;
  for (let i = 0; i < n; i++) { const p = m * i, q = p + m; if (gaps.some(([g, h]) => q > g + 0.2 && p < h - 0.2)) continue; opening(b, X, (p + q) / 2, 0.12, m - 0.3, top - beam - 0.12, {depth: 0.09, edge: 0, back: MESH}); slab(b, X.f, (p + q) / 2, 0.12, 0.05, top - beam - 0.12, 0.04, HALL, -0.09); }
  return X;
}
function hall(b: BuildingTools) {
  const H0 = inL(NL, OUT), H1: P2 = [-14.961, -36.435], H2: P2 = [5.918, -28.874], Si = inL(DEEP, EL), Ci = inL(DEEP, DEEP), Wi = inL(NL, DEEP), F = fr(H0, H1), door = [[4.4, 6.35], [29.8, 31.7]], box1: [number, number] = [33.4, 43];
  const X = mesh(b, F, YARD, [...door, box1] as [number, number][]);
  for (const [p, q] of door) opening(b, X, (p + q) / 2, 0.1, q - p, 3.6, {...glassy, cols: 2, bars: [2.3]});
  for (const [p, q, y0, y1] of [[0, 0.1, 0.05, 3.95], [9.5, 9.6, 0.05, 3.95], [0.1, 9.5, 0.05, 0.15], [0.1, 9.5, 3.85, 3.95]]) box(b, F, box1[0] + p, box1[0] + q, 0, 0.23, y0, y1, DARK); const G = face(sub(F, box1[0], box1[1] - box1[0], 0.24), 0.05, 3.95, DARK); opening(b, G, (box1[1] - box1[0]) / 2, 1.25, 9, 2.35, {...glassy, cols: 5});
  mesh(b, fr(H1, H2), YARD); wall(b, fr(H2, Si), LOW, YARD, HALL); mesh(b, fr(Wi, H0), YARD);
  capUp(b, [H0, H1, H2, Si, Ci, Wi], YARD, ROOF); for (const Q of [F, fr(H1, H2)]) box(b, Q, 0, Q.len, -0.3, 0.06, YARD, YARD + 0.14, HALL);
  const U = fr([-9.6, -31.6], [-5.2, -30]); box(b, U, 0, U.len, -2.2, 0, YARD, YARD + 1.5, WHITE);
  // the yard before the south end
  const Y: P2[] = [[6.674, -30.874], [20.444, -25.888], [18.95, -21.72], [5.2, -26.7]]; const yard = fr(Y[0], Y[1]); mesh(b, yard, 3.15); box(b, yard, 10.1, 11.15, -0.02, 0.05, 0.35, 2.45, 'bronze'); box(b, yard, 9.9, 11.35, 0, 0.9, LOW, 0.33, HALL); mesh(b, fr(Y[1], Y[2]), 3.15); wall(b, fr(Y[3], Y[0]), LOW, 3.15, HALL); capUp(b, Y, 3.15, ROOF);
}

const pillar = (b: BuildingTools, F: FR, t: number, y0 = LOW, wd = 0.36) => slab(b, F.f, t, y0, wd, FOOT - y0, 0.4, CONC, -0.42);
/** A concrete column that widens upwards, flush with the front. */
function fork(b: BuildingTools, F: FR, t: number) {
  poly(b, F.f, t, LOW, [[-0.5, 0], [0.5, 0], [0.5, 0.75], [1.45, FOOT - LOW], [-1.45, FOOT - LOW], [-0.5, 0.75]], 0.44, CONC, -0.46);
}
/** The building's name in thin round letters, a metre high, over the letter boxes. */
function floorName(b: BuildingTools, F: FR, t0: number, y: number) {
  const bar = (t: number, dy: number, wd: number, h: number) => slab(b, F.f, t, y + dy, wd, h, 0.06, POST), ring = (t: number) => ringSlab(b, F.f, t, y + 0.5, 0.42, 0.5, 0.06, POST);
  bar(t0 + 0.04, 0, 0.08, 1); bar(t0 + 0.36, 0.92, 0.55, 0.08); bar(t0 + 0.3, 0.5, 0.42, 0.08); bar(t0 + 0.9, 0, 0.08, 1); bar(t0 + 1.2, 0, 0.52, 0.08); ring(t0 + 1.98); ring(t0 + 2.92);
  bar(t0 + 3.6, 0, 0.08, 1); bar(t0 + 3.86, 0.92, 0.44, 0.08); bar(t0 + 3.86, 0.46, 0.44, 0.08); bar(t0 + 4.12, 0, 0.08, 1);
}
function shops(b: BuildingTools, decal: Decal) {
  const BACK = -0.5, panes = (headM: number) => ({paneM: 2.15, headM, riserM: 0.08, lights: '#343a3e'}), ah = {front: 'ah', paint: '#33373b', signs: {}, glass: panes(3.08)}, G = face(sub(E, 0, 55.8, BACK), LOW, FOOT, DARK);
  capDown(b, [inL(0, EL), inL(0, 0), inL(NL, 0), inL(NL, 1.5), inL(5, 1.5), inL(5, 21), inL(-BACK, 21.1), inL(-BACK, EL)], FOOT, HALL);
  // Gall & Gall and Albert Heijn in two dark boxes that stand out of the front
  for (const [p, q] of [[4.55, 22], [38.2, 55.8]]) {
    const X = face(sub(E, p, q - p, 0.7), LOW, 3.92, DARK); capUp(b, [inL(-0.7, EL - p), inL(-0.7, EL - q), inL(-BACK, EL - q), inL(-BACK, EL - p)], 3.92, DARK);
    for (const [t, side] of [[p, 1], [q, 0]]) { const a = inL(side ? -BACK : -0.7, EL - t), c = inL(side ? -0.7 : -BACK, EL - t); wall(b, fr(a, c), LOW, 3.92, DARK); }
    if (p < 10) { faceRetailBay(b, X, 0.3, 7.9, [0.12, 3.2], {front: 'gallgall', paint: '#26282b', signs: {}, glass: panes(3.08), depth: 2.6}); faceRetailBay(b, X, 8.3, 17.2, [0.52, 3.2], {...ah, door: false, depth: 2.6}); solidWord(decal, X.f, 'Gall & Gall', 3.3, 3.42, 0.3, 1.75, 0.03, 0.035, '#e9e7e1'); }
    else { faceRetailBay(b, X, 0.3, 8.6, [0.52, 3.2], {...ah, door: false, depth: 2.6}); faceRetailBay(b, X, 9, 17.3, [0.52, 3.2], {...ah, door: false, depth: 2.6}); }
    for (const t of [0.09, q - p - 0.09, ...(p < 10 ? [8.1] : [8.8])]) slab(b, X.f, t, 3.26, 0.1, 0.62, 0.12, 'red');
  }
  // the entrance between the forked columns, under a grey canopy
  faceRetailBay(b, G, 27.4, 34, [0.06, 2.95], {...ah, glass: panes(2.4), depth: 3.4}); box(b, E, 27.1, 34.3, BACK, 0.75, 3.02, 3.42, CONC); for (const t of [25.45, 35.85]) fork(b, E, t);
  for (const [p, q] of [[22.15, 24.2], [36.9, 38.1]]) opening(b, G, (p + q) / 2, 0.5, q - p, 2.7, {...glassy, cols: 2, bars: [2.1]});
  boardSign(decal, 'albert-heijn', '#2f9ad6', E.f, 30.7, [3.46, 4.06], 3.3, 0.55, 0.05); for (const t of [29.4, 32]) slab(b, E.f, t, 3.42, 0.05, 0.2, 0.05, DARK, 0.5);
  // the south corner: a window over steps
  opening(b, G, 2.6, 1.05, 3.5, 2.2, {...glassy, cols: 3, bars: [0.7]}); pillar(b, E, 0.28); box(b, E, 0, 4.5, BACK, 0, LOW, 0.55, HALL); box(b, E, 0.1, 4.5, 0, 0.35, LOW, 0.37, HALL); box(b, E, 0.1, 4.5, 0.35, 0.7, LOW, 0.18, HALL); wall(b, fr(inL(0.5, EL), inL(0, EL)), LOW, 0.55, HALL);
  // the way in to the homes, set back, with the letter boxes and the building's name
  const HOME = fr(inL(2.5, EL - 55.8), inL(2.5, EL - 65.1)), h = face(HOME, 0.45, FOOT, DARK); wall(b, fr(inL(-BACK, EL - 55.8), inL(2.5, EL - 55.8)), 0.45, FOOT, DARK); wall(b, fr(inL(2.5, EL - 65.1), inL(5, EL - 65.1)), 0.45, FOOT, DARK);
  opening(b, h, 2.1, 0.55, 3.4, 3.4, {...glassy, cols: 3, bars: [2.3]}); for (let i = 0; i < 6; i++) for (const y of [0.75, 1.3, 1.85, 2.4]) slab(b, HOME.f, 4.75 + i * 0.75, y, 0.68, 0.48, 0.05, HALL); floorName(b, HOME, 4.5, 3.06);
  // Etos behind the open corner
  const EO = fr(inL(5, EL - 65.1), inL(5, 1.5)), X = face(EO, 0.45, FOOT, DARK), etos = {front: 'etos', paint: '#2c2e30', signs: {}, glass: panes(2.63), pavementM: 0.45};
  faceRetailBay(b, X, 0.3, 5.5, [0.52, 3.2], {...etos, setbackM: 5}); opening(b, X, 7.9, 0.62, 4.2, 2.58, {...glassy, cols: 3}); boardSign(decal, 'etos', '#e6e4de', EO.f, 7.9, [3.24, 4.14], 1.05, 0.04, 0.04);
  const NO = fr(inL(5, 1.5), inL(NL - 0.4, 1.5)), Y = face(NO, 0.1, FOOT, DARK);
  for (const [p, q] of [[1.7, 8.9], [9.2, 16.8]]) faceRetailBay(b, Y, p, q, [0.52, 3.05], {...etos, glass: panes(2.83), pavementM: 0.1, setbackM: 1.5, door: false, depth: 2.8}); boardSign(decal, 'etos', '#c9cdcb', NO.f, 13.9, [1.9, 3], 1.3, 0.02, 0.03);
  opening(b, Y, 0.85, 0.52, 1.3, 2.53, glassy); opening(b, Y, 18.2, 0.15, 2.1, 2.9, {...glassy, frame: WHITE, cols: 2}); for (const [x, y] of [['rapidd', 2.32], ['studioo', 1.96]] as [string, number][]) solidWord(decal, NO.f, x, 30.25, y, 0.32, 1.1, -0.07, 0.03, '#d9d8d2');
  for (const [p, q] of [[19.6, 24.1], [24.4, 27.6], [28.9, 31.6], [31.9, 35.4]]) opening(b, Y, (p + q) / 2, 0.55, q - p, 2.5, {...glassy, cols: Math.round((q - p) / 1.5)}); opening(b, Y, 28.25, 0.15, 0.95, 2.9, {...glassy, back: 'bronze'});
  box(b, NO, 0, NO.len, 0, 0.16, 3.12, 3.22, DARK);
  // the platform under the open corner and its columns
  capUp(b, [inL(0, 21.1), inL(0, 0), inL(NL, 0), inL(NL, 1.5), inL(5, 1.5), inL(5, 21.1)].map((p, i) => i === 2 || i === 3 ? (i === 2 ? inL(5, 0) : inL(5, 1.5)) : p), 0.45, HALL); wall(b, sub(E, 55.8, 21.15), LOW, 0.45, HALL); wall(b, sub(N, 0, 5), LOW, 0.45, HALL); wall(b, fr(inL(5, 0), inL(5, 1.5)), 0.1, 0.45, HALL);
  capUp(b, [inL(5, 0), inL(NL, 0), inL(NL, 1.5), inL(5, 1.5)], 0.1, HALL); wall(b, sub(N, 5, NL - 5), LOW, 0.1, HALL);
  for (const t of [60.1, 65.1, 70.1, 75.1]) pillar(b, E, t, 0.45); pillar(b, N, 3.2, 0.45); pillar(b, N, NL - 0.24, 0.1);
  // the west end: three wide windows between concrete columns
  const V = face(sub(WEST, 1.5, OUT - 1.5, -0.12), LOW, FOOT, DARK); for (const [p, q] of [[2.1, 6.4], [7, 11.4], [12, 16]]) opening(b, V, (p + q) / 2 - 1.5, 0.75, q - p, 2.2, {...glassy, cols: 4, bars: [0.75]});
  for (const t of [1.78, 6.7, 11.7, 16.3]) slab(b, WEST.f, t, LOW, 0.55, FOOT - LOW, 0.16, CONC, -0.14); for (const t of [17.55, 19.1]) { slab(b, WEST.f, t, 0.1, 1.2, FOOT - 0.2, 0.05, MESH, -0.12); slab(b, WEST.f, t + 0.76, LOW, 0.22, FOOT - LOW, 0.12, HALL, -0.12); }
  // the south end over the yard wall, a door and a window beside the corner
  const Z = face(sub(SOUTH, 0, OUT - 0.02, -0.04), LOW, FOOT, HALL); opening(b, Z, 17.6, 0.55, 1.2, 3.1, {...glassy, bars: [2.2]}); opening(b, Z, 19, 0.55, 1.1, 3.1, {...glassy, bars: [2.2]});
}
export function buildWibautstraat80(b: BuildingTools, decal: Decal) {
  resetFaces(); front(b, E, 5.3, 4.985); front(b, N, 5.3, 5.13); end(b, WEST, t => t); end(b, SOUTH, t => OUT - t); openFloor(b); crown(b); yard(b); hall(b); shops(b, decal); flushFaces(b);
}
