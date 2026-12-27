import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, geom, opening, planFrame, resetFaces, strut, sub, wall, type Col, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import {wordOutlines} from './letter-outlines';
import type {Decal} from './store-sign-kit';

/**
 * Van Vloten, Meeuwenlaan 128: BAG pand 0363100012095789, 1952. A car dealer: a low showroom of glass between white brick piers that bends round the
 * corner under a white and black roof edge, a white tiled box behind it, and a workshop hall of white concrete frames with grey corrugated cladding on top.
 *
 * Plan frame: (east, north) metres from the vertex average of the pand, so (u, v) = (native x, -native z). y = 0 is the pavement, 0.95 m NAP (AHN).
 * Walls laid flat on the BAG outline from Gemeente Amsterdam panoramas (CC BY 4.0) of 4 September and 1 October 2025, 22 October 2024, 11 May 2022,
 * 2 June 2020 and 24 July 2018; roofs from 3DBAG LoD2.2 (CC BY 4.0), the roof surfaces and the lean-to from the PDOK aerial photo (CC BY 4.0).
 * The far end of the hall is seen over the petrol station from 40 m (22 October 2024, 4 September 2025).
 * INFERRED: that end below 5.6 m and the height of its lean-to, the foot of the wall against the neighbours.
 */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
const BRICK: Col = 'brick', WHITE: Col = 'stone', TILE: Col = 'white', DARK: Col = 'slate', CLAD: Col = 'concrete', RIB: Col = 'pink', DOOR: Col = 'bronze', ROOF: Col = 'greyBrick', METAL: Col = 'sandstone', RUST: Col = 'copper', JOINT: Col = 'blue', INFILL: Col = 'ochre';
const S6: P2 = [5.179, -9.501], S9: P2 = [10.849, -0.572], E0: P2 = [10.814, -0.416], E1: P2 = [13.647, 0.222], E2: P2 = [13.025, 3.059], E3: P2 = [10.35, 2.35], E4: P2 = [10.18, 0.01];
const S14: P2 = [13.181, 3.094], S15: P2 = [15.837, 7.272], S16: P2 = [13.319, 18.633], S17: P2 = [4.7, 24.143], S18: P2 = [-6.701, 21.63], S19: P2 = [-16.812, 5.781], S20: P2 = [-17.349, 4.952];
const M0: P2 = [-11.64, 13.89], M1: P2 = [9.25, 0.6], M2: P2 = [3.62, -8.3];
const H0: P2 = [-17.911, 5.299], H2: P2 = [-27.398, -9.516], H4: P2 = [8.758, -32.395], H5: P2 = [18.056, -17.73];
const LOW = -0.35, SHOW = 4.22, EDGE = 4.45, BOX = 6.6, TOP = 6.75, SILL = 8.45, CORNICE = 9.1, EAVE = 12.4, RIDGE = 13.28, PAINT = '#dfe2df';
const pane = {depth: 0.16, edge: 0.09, frame: WHITE};

/** Solid letters on a wall frame, their foot at `y`, centred on `t`. */
function word(decal: Decal, F: FR, text: string, t: number, y: number, h: number, w: number, out: number, d: number, hex: string, up = false) {
  const V = (p: [number, number]) => new T.Vector2(p[0], p[1]);
  const shapes = wordOutlines(text, h, w).parts.map(p => { const s = new T.Shape(p.rings[0].map(V)); s.holes = p.rings.slice(1).map(r => new T.Path(r.map(V))); return s; });
  const g = new T.ExtrudeGeometry(shapes, {depth: d, bevelEnabled: false}), {origin, tangent, n} = F.f;
  if (up) g.rotateZ(Math.PI / 2); g.rotateY(Math.atan2(n[0], n[1])); g.translate(origin[0] + tangent[0] * t + n[0] * out, y, origin[1] + tangent[1] * t + n[1] * out); decal(g, hex);
}
/** The line of walls moved out by `o`, mitred at its corners. */
function offset(line: P2[], o: number): P2[] {
  const N = line.slice(1).map((q, i): P2 => { const p = line[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
  return line.map((p, i) => { const a = N[Math.max(0, i - 1)], c = N[Math.min(N.length - 1, i)], k = o / (1 + a[0] * c[0] + a[1] * c[1]); return [p[0] + (a[0] + c[0]) * k, p[1] + (a[1] + c[1]) * k]; });
}
/** A roof edge along a line of walls: from `o0` to `o1` out, between two heights. */
function edge(b: BuildingTools, line: P2[], o0: number, o1: number, y0: number, y1: number, c: Col) {
  const I = offset(line, o0), O = offset(line, o1), pos: number[] = [], quad = (...q: [P2, number][]) => { for (const k of [0, 1, 2, 0, 2, 3]) pos.push(q[k][0][0], q[k][1], -q[k][0][1]); };
  for (let i = 0; i + 1 < line.length; i++) { quad([O[i], y0], [O[i + 1], y0], [O[i + 1], y1], [O[i], y1]); quad([O[i], y1], [O[i + 1], y1], [I[i + 1], y1], [I[i], y1]); quad([I[i], y0], [I[i + 1], y0], [O[i + 1], y0], [O[i], y0]); quad([I[i + 1], y0], [I[i], y0], [I[i], y1], [I[i + 1], y1]); }
  const e = line.length - 1; quad([I[0], y0], [O[0], y0], [O[0], y1], [I[0], y1]); quad([O[e], y0], [I[e], y0], [I[e], y1], [O[e], y1]);
  b.add(geom(pos), c);
}

/** An upright of a wide window. */
const post = (b: BuildingTools, F: FR, t: number, y0: number, y1: number, w = 0.08) => slab(b, F.f, t, y0, w, y1 - y0, 0.08, WHITE, -0.15);
/** One wall of the showroom: windows of the live shop between brick piers. `spans` hold [from, to, panes, the way in, how deep the room goes]. */
function show(b: BuildingTools, F: FR, spans: [number, number, number?, boolean?, number?][], foot = 0.42, top = 3.16) {
  const X = face(F, LOW, SHOW, BRICK);
  for (const [p, q, n = 1, door, depth = 3] of spans) { const y = door ? 0.1 : foot; faceRetailBay(b, X, p, q, [y, top], {front: 'van-vloten', paint: PAINT, signs: {}, depth, glass: {paneM: (q - p) / n + 0.1, headM: top - 0.12, riserM: 0.1}, ...(door ? {} : {door: false as const})}); if (!door) slab(b, F.f, (p + q) / 2, foot - 0.16, q - p, 0.16, 0.06, WHITE); }
}
function showroom(b: BuildingTools, decal: Decal) {
  const NW = fr(S18, S19), N = fr(S17, S18), NE = fr(S16, S17), E = fr(S15, S16), D = fr(S14, S15), O = fr(S6, S9), NW1 = sub(NW, 0, 9.2);
  show(b, NW1, [[0.65, 4.75, 2], [5.3, 8.95, 2, false, 6]]); show(b, N, [[0.65, 4], [4.45, 7.8, 2, true, 6], [8.2, 11.45]]); show(b, NE, [[0.6, 3.15], [3.65, 6.5, 1, false, 6], [6.97, 9.8]]); show(b, E, [[0.6, 3.75], [4.22, 7.45, 2, true, 6], [8, 11.2]]);
  const DX = face(D, LOW, SHOW, BRICK); opening(b, DX, 2.5, 0.42, 3.9, 2.74, pane); post(b, D, 2.5, 0.52, 3.08); slab(b, D.f, 2.5, 0.26, 3.9, 0.16, 0.06, WHITE);
  // the offices beside the workshop doors: wide windows with pale blinds
  const OX = face(O, LOW, SHOW, BRICK); for (const [p, q] of [[2.1, 5.4], [5.85, 10]]) { opening(b, OX, (p + q) / 2, 0.85, q - p, 2.31, pane); post(b, O, (p + q) / 2, 0.95, 3.08); slab(b, O.f, (p + q) / 2, 2, q - p - 0.2, 1.06, 0.03, TILE, -0.145); }
  const long: P2[] = [S14, S15, S16, S17, S18, M0];
  for (const line of [long, [S6, S9]]) { edge(b, line, 0, 0.3, 3.2, 3.52, DARK); edge(b, line, 0, 0.42, 3.52, 4.2, TILE); edge(b, line, -0.25, 0.46, 4.2, EDGE, DARK); }
  // the joints of the white boards and the small names on them
  for (const F of [D, E, NE, N, NW1, O]) { const n = Math.round(F.len / 1.55); for (let k = 1; k < n; k++) slab(b, F.f, F.len * k / n, 3.54, 0.03, 0.64, 0.04, JOINT, 0.42); }
  for (const [F, t] of [[E, 10.75], [NE, 9.55], [N, 10.95], [O, 9.5]] as [FR, number][]) word(decal, F, 'Van Vloten', t, 3.76, 0.17, 1.15, 0.455, 0.03, '#46597c');
  wall(b, fr(M2, S6), LOW, SHOW, BRICK); capUp(b, [S6, S9, E0, E4, E3, E2, S14, S15, S16, S17, S18, M0, M1, M2], SHOW, ROOF);
}
/** The glass way in: a tall white porch that stands out between the showroom and the offices. */
function porch(b: BuildingTools) {
  const A = fr(E0, E1), B = fr(E1, E2), top = 5.2;
  for (const F of [A, B]) { const X = face(F, LOW, top, WHITE); opening(b, X, F.len / 2, 0.06, F.len - 0.5, 4.3, {...pane, cols: 4, bars: [2.2, 2.95], bar: 0.08}); }
  for (const [p, q] of [[E2, E3], [E3, E4], [E4, E0]]) wall(b, fr(p, q), SHOW, top, WHITE);
  wall(b, fr(E2, S14), LOW, SHOW, BRICK); wall(b, fr(S9, E0), LOW, SHOW, BRICK);
  capUp(b, [E0, E1, E2, E3, E4], top, ROOF);
}

/** Dark joints of white tiles over a stretch of wall. */
function tiles(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, w = 1.25, h = 0.93, out = 0) {
  const n = Math.round((t1 - t0) / w), m = Math.round((y1 - y0) / h);
  for (let k = 1; k < n; k++) slab(b, F.f, t0 + (t1 - t0) * k / n, y0 + 0.03, 0.03, y1 - y0 - 0.06, 0.04, JOINT, out); for (let k = 1; k < m; k++) ledgeStrip(b, F.f, (t0 + t1) / 2, y0 + (y1 - y0) * k / m, t1 - t0 - 0.06, 0.03, 0.04, JOINT, out);
}
/** The tiled box between the showroom and the hall: its own windows on the street, blind boards above. */
function middle(b: BuildingTools) {
  const NW = fr(S18, S19), F = sub(NW, 9.2, NW.len - 9.2), r = (t: number) => t - 9.2, L = F.len;
  show(b, F, [[r(9.75), r(13.7), 2, false, 6], [r(14.2), r(17.1), 1, false, 6]], 0.42, 2.95); face(F, SHOW, TOP, WHITE);
  box(b, F, 0.3, r(17.9), 0, 0.28, 3.02, 6.78, TILE); tiles(b, F, 0.3, r(17.9), 3.02, 6.78, 1.25, 0.94, 0.28);
  for (const [p, q, y] of [[0.3, 1.3, 6.93], [r(14), r(15.9), 6.95]]) { wall(b, F, TOP, y, TILE, p, q); box(b, F, p, q, 0.02, 0.5, 3.02, y, TILE); }
  box(b, F, r(17.95), L, 0, 0.1, 2.95, 6.72, DARK); for (let t = r(18.05); t < L; t += 0.16) slab(b, F.f, t, 2.98, 0.05, 3.7, 0.035, JOINT, 0.1);
  slab(b, F.f, r(18.35), 0, 0.92, 2.95, 0.08, WHITE); slab(b, F.f, r(18.35), 0.05, 0.76, 2.1, 0.035, DOOR, 0.08);
  // over the showroom roof
  const T1 = fr(M1, M0), T2 = fr(M2, M1); wall(b, T1, SHOW, TOP, TILE); tiles(b, T1, 0, T1.len, SHOW + 0.25, TOP, 1.25, 0.75);
  const X = face(T2, SHOW, TOP, TILE); for (const t of [4.6, 5.5, 7.6, 8.7]) opening(b, X, t, 4.62, 0.75, 1.05, pane);
  for (const F2 of [T1, T2, F]) box(b, F2, 0, F2.len, -0.12, 0.06, TOP - 0.06, TOP + 0.05, WHITE);
  capUp(b, [M1, M0, S19, S20, M2], TOP, ROOF); wall(b, fr(S19, S20), LOW, TOP, WHITE); wall(b, fr(S20, M2), LOW, TOP, WHITE);
}

/** A strip of thin-barred factory glass. */
const sheet = (b: BuildingTools, F: ReturnType<typeof face>, p: number, q: number, y0: number, y1: number, cols: number, rows: number, bar = 0.045) => {
  opening(b, F, (p + q) / 2, y0, q - p, y1 - y0, {depth: 0.2, edge: 0.06, frame: WHITE, rows, bar}); for (let k = 1; k < cols; k++) slab(b, F.f, p + (q - p) * k / cols, y0 + 0.1, bar, y1 - y0 - 0.16, 0.1, WHITE, -0.2);
};
/** An overhead door: pale boards, rows of small panes. */
function lift(b: BuildingTools, F: FR, X: ReturnType<typeof face>, p: number, q: number, top: number, panes: [number, number], rows: number) {
  const t = (p + q) / 2, w = q - p; opening(b, X, t, 0.02, w, top - 0.02, {depth: 0.22, edge: 0, back: DOOR});
  const [y0, y1] = panes, h = (y1 - y0) / rows, cw = (w - 0.3) / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < rows; j++) slab(b, F.f, p + 0.15 + cw * (i + 0.5), y0 + h * j + 0.05, cw - 0.12, h - 0.1, 0.035, 'glass', -0.22);
  for (let y = 0.6; y < top; y += 0.62) if (y < y0 - 0.02 || y > y1) ledgeStrip(b, F.f, t, y, w - 0.04, 0.03, 0.04, JOINT, -0.22);
}
/** Corrugated cladding: a grey wall with shadow lines along it. */
function ribs(b: BuildingTools, F: FR, y0: number, y1: (t: number) => number) {
  for (let y = y0 + 0.3; y < RIDGE - 0.1; y += 0.32) { let p = 0.05, q = F.len - 0.05; while (y1(p) < y + 0.1 && p < q) p += 0.25; while (y1(q) < y + 0.1 && q > p) q -= 0.25; if (q - p > 0.6) ledgeStrip(b, F.f, (p + q) / 2, y, q - p, 0.07, 0.035, RIB); }
}
function hall(b: BuildingTools, decal: Decal) {
  const NW = fr(H0, H2), NE = fr(H5, H0), SE = fr(H4, H5), SW = fr(H2, H4), W = NW.len;
  const gable = (F: FR) => (t: number) => EAVE + (RIDGE - EAVE) * (1 - Math.abs(2 * t / F.len - 1)), flat = () => EAVE;
  // the street front: two workshop doors, two windows over white brick, a band of glass on the floor above
  const X = face(NW, LOW, SILL, WHITE), bay: [number, number][] = [[0.45, 4.15], [4.75, 8.45], [9.2, 13], [13.45, 17.15]].map(([p, q]) => [p, Math.min(q, W - 0.25)]);
  bay.forEach(([p, q], k) => {
    sheet(b, X, p, q, 5.55, 8.38, 3, 4);
    if (k < 2) lift(b, NW, X, p, q, 3.98, [1.35, 2.75], 4); else { sheet(b, X, p, q, 1.66, 4, 3, 3, 0.09); band(b, NW, p, q, 0, 1.56, 0.05, BRICK); ledgeStrip(b, NW.f, (p + q) / 2, 1.56, q - p, 0.08, 0.1, WHITE); }
    box(b, NW, p, q, 0, 0.14, 4.42, 5.12, TILE); for (const s of [1, 2]) slab(b, NW.f, p + (q - p) * s / 3, 4.45, 0.03, 0.64, 0.04, JOINT, 0.14);
  });
  word(decal, NW, 'Van Vloten', bay[0][0] + 0.75, 4.7, 0.16, 1.1, 0.175, 0.03, '#46597c');
  word(decal, NW, '50 OCC', (bay[1][0] + bay[1][1]) / 2, 6.1, 1.42, 3.5, -0.09, 0.03, '#eceeec'); word(decal, NW, 'ASIONS', (bay[2][0] + bay[2][1]) / 2, 6.1, 1.42, 3.65, -0.09, 0.03, '#eceeec');
  slab(b, NW.f, 8.82, LOW, 0.5, SILL - LOW, 0.16, WHITE); for (const t of [0.12, W - 0.12]) slab(b, NW.f, t, LOW, 0.24, SILL - LOW, 0.1, WHITE);
  // the side to the yard: a frame every 4.47 m, glass between; below it a window and two overhead doors, then the showroom
  const Y = face(NE, LOW, SILL, WHITE), axis = (k: number) => 0.2 + k * 4.47;
  for (let k = 0; k * 4.47 < NE.len - 2; k++) {
    const p = axis(k) + 0.24, q = Math.min(axis(k + 1) - 0.24, NE.len - 0.3); sheet(b, Y, p, q, 5.45, 8.38, k ? 3 : 4, 4); slab(b, NE.f, axis(k), k < 3 ? LOW : BOX + 0.2, 0.3, SILL - (k < 3 ? LOW : BOX + 0.2), 0.12, WHITE);
    if (k === 0) sheet(b, Y, p, q, 0.95, 4.02, 3, 4, 0.09); else if (k < 3) lift(b, NE, Y, p + 0.05, q - 0.05, 3.98, [1.2, 3.55], 5);
  }
  // two tall flues and a short one
  for (const [t, y, r] of [[31.6, 14.1, 0.14], [32.45, 13.95, 0.11], [30.7, 10.4, 0.11]]) { const p = at(NE, t, 0.32); strut(b, [p[0], BOX, -p[1]], [p[0], y, -p[1]], r, DOOR, 8); strut(b, [p[0], y + 0.06, -p[1]], [p[0], y + 0.2, -p[1]], r + 0.08, DARK, 8); }
  // the far end, seen over the petrol station: two fields of brown brick between white columns on the upper floor; the side against the neighbours is plain
  const mid = SE.len / 2; wall(b, SE, LOW, 5.95, WHITE); wall(b, SE, 5.95, SILL, INFILL); wall(b, SW, LOW, SILL, WHITE);
  for (const [t, w] of [[0.2, 0.4], [mid, 0.4], [SE.len - 0.2, 0.4]]) slab(b, SE.f, t, 5.95, w, SILL - 5.95, 0.1, WHITE); band(b, SE, 0, SE.len, 5.65, 5.95, 0.1, WHITE);
  // the cladding stands 5 cm out over the cornice, the pale metal roof closes it with two shallow slopes
  for (const F of [NW, NE, SE, SW]) { wall(b, F, SILL, CORNICE, WHITE); band(b, F, 0, F.len, SILL + 0.02, CORNICE, 0.12, WHITE); }
  const ring = offset([H5, H0, H2, H4, H5, H0], 0.05).slice(1, 5), [N0, W0, S0, E5] = ring, half = (p: P2, q: P2): P2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], g1 = half(N0, W0), g2 = half(S0, E5), v = (p: P2, y: number) => [p[0], y, -p[1]];
  for (let i = 0; i < 4; i++) {
    const p = ring[i], q = ring[(i + 1) % 4], F = fr(p, q), end = i % 2 === 0, m = half(p, q);
    b.add(geom([...v(p, CORNICE), ...v(q, CORNICE), ...v(q, EAVE), ...v(p, CORNICE), ...v(q, EAVE), ...v(p, EAVE), ...(end ? [...v(p, EAVE), ...v(q, EAVE), ...v(m, RIDGE)] : [])]), CLAD); ribs(b, F, CORNICE, end ? gable(F) : flat);
  }
  const slope = (p: P2, q: P2, r: P2, t: P2) => b.add(geom([...v(p, EAVE), ...v(q, EAVE), ...v(r, RIDGE), ...v(p, EAVE), ...v(r, RIDGE), ...v(t, RIDGE)]), METAL); slope(W0, S0, g2, g1); slope(E5, N0, g1, g2);
  // the rusty lean-to at the far end, over the yard
const P = sub(SE, 1.2, SE.len - 1.6); box(b, P, 0, P.len, 0, 2.3, 2.98, 3.1, RUST); for (const t of [0.15, P.len / 2, P.len - 0.15]) slab(b, P.f, t, LOW, 0.1, 3.02 - LOW, 0.1, DOOR, 2.1);
}

/** Two white flagpoles in the garden before the showroom, each with a tall banner; placed from sight lines of three panoramas. */
function flags(b: BuildingTools, decal: Decal) {
  for (const p of [[12.5, 22], [16, 19.2]] as P2[]) {
    const F = fr(p, [p[0] - 0.842, p[1] + 0.539]), B = fr([p[0] - 0.842, p[1] + 0.539], p);
    strut(b, [p[0], LOW, -p[1]], [p[0], 7.6, -p[1]], 0.05, WHITE, 8); strut(b, [p[0], 7.6, -p[1]], [p[0], 7.72, -p[1]], 0.08, DARK, 8); slab(b, F.f, 0.68, 3.05, 1.2, 4.4, 0.03, TILE, -0.015);
    word(decal, F, 'vanvloten', 0.92, 4.95, 0.42, 3, 0.022, 0.034, '#3f5f9a', true); word(decal, B, 'vanvloten', 0.57, 4.95, 0.42, 3, 0.022, 0.034, '#3f5f9a', true);
  }
}

export function buildMeeuwenlaan128(b: BuildingTools, decal: Decal) { resetFaces(); showroom(b, decal); porch(b); middle(b); hall(b, decal); flags(b, decal); flushFaces(b); }
