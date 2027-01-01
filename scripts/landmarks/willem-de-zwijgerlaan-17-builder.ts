import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, geom, opening, planFrame, resetFaces, strut, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, poly, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import {eave} from './eave-kit';
import {storeSign, type Decal} from './store-sign-kit';
import {buildTerrace} from './willem-de-zwijgerlaan-17-terrace';

/**
 * Willem de Zwijgerlaan 17 and the corner of the Admiraal de Ruijterweg: BAG pand 0363100012104696, 1926. Amsterdam School flats over shops:
 * a purple front with a round oriel behind a terrace, a concrete fin, the yellow corner house of cafe Treffers with its white corner windows,
 * and a long brown front on the Admiraal de Ruijterweg with stair porches. Deep eaves over all of it.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement (0.9 m NAP).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 31 July, 3 July and 18 June 2025, 25 January 2022 and 24 March 2021, laid flat on the
 * BAG outline. Roofs from 3DBAG LoD2.2 (CC BY 4.0). INFERRED: the courtyard side; two small top windows on the long front behind a tree.
 */
const {fr, capUp, capDown} = planFrame([0, 0], [1, 0], [0, -1]);
const YELLOW: Col = 'brick', PURPLE: Col = 'red', BROWN: Col = 'gold', WHITE: Col = 'stone', CONCRETE: Col = 'concrete', BLACK: Col = 'slate', GREEN: Col = 'copper', BLUE: Col = 'blue', ROOF: Col = 'pink';
const FRONT = fr([-9.854, -11.435], [3.473, -15.72]), F = FRONT, S: P2 = [3.473, -15.72], T: P2 = [6.6, -6.02], EAST = fr(S, T), LONG = fr([7.55, -5.23], [6.878, 24.624]);
const BACK = -1.1, FIN = 5.95, BASE = 3.15, TOP = 15.5, HIGH = 16.8, pane = {depth: 0.17, edge: 0.08, frame: WHITE};

/** A window with side lights and one bar below its top lights. */
const wide = (b: BuildingTools, X: Face, t: number, y: number, w: number, h: number) => { opening(b, X, t, y, w, h, {...pane, colsAt: [w * 0.2, w * 0.8], bars: [h * 0.62], bar: 0.09}); slab(b, X.f, t, y - 0.08, w + 0.12, 0.08, 0.07, WHITE); };
const sash = (b: BuildingTools, X: Face, t: number, y: number, w: number, h: number, bar = 0.62, cols = 1) => { opening(b, X, t, y, w, h, {...pane, cols, ...(bar ? {bars: [h * bar]} : {}), bar: 0.08}); slab(b, X.f, t, y - 0.08, w + 0.1, 0.08, 0.07, WHITE); };
/** A hole with a low arch for a head: brick corners over a square one. */
function arched(b: BuildingTools, X: Face, t: number, y: number, w: number, h: number, c: Col, o: object = {}, rise = 0.24) {
  opening(b, X, t, y, w, h, {...pane, ...o}); const n = 6, arc = Array.from({length: n + 1}, (_, i): [number, number] => [w / 2 * (1 - i / n), h - rise * (1 - i / n) ** 2]);
  for (const s of [-1, 1]) poly(b, X.f, t, y, ([...arc, [w / 2, h + 0.02]] as [number, number][]).map(p => [p[0] * s, p[1]]), 0.1, c, -0.1);
}
type Row = [number, number];

function purple(b: BuildingTools) {
  const P = face(sub(F, 0, FIN, BACK), 3.5, 15.9, PURPLE); wall(b, F, 2.9, 3.5, PURPLE, 0, FIN);
  for (const t of [0.97, 2.62]) { const w = t < 2 ? 1.16 : 1.24; sash(b, P, t, 7.28, w, 2.02, 0.5); sash(b, P, t, 10.38, w, 2.04, 0.5); opening(b, P, t, 3.62, w, 2.58, {...pane, bars: [1.55], bar: 0.09}); }
  opening(b, P, 1.45, 14.22, 1.85, 0.72, {...pane, cols: 3}); band(b, sub(F, 0, FIN, BACK), 0, FIN, 15.85, 16, 0.08, CONCRETE); wall(b, fr(at(F, FIN, BACK - 0.3), at(F, 0, BACK - 0.3)), TOP, 16, PURPLE); capUp(b, [at(F, 0, BACK), at(F, FIN, BACK), at(F, FIN, BACK - 0.3), at(F, 0, BACK - 0.3)], 16, CONCRETE); wall(b, fr(at(F, 0, BACK - 0.3), at(F, 0, BACK)), TOP, 16, PURPLE);
  // the terrace over the shop
  const e = [at(F, 0, 0), at(F, FIN, 0), at(F, FIN, BACK), at(F, 0, BACK)]; capUp(b, e, 3.5, CONCRETE); wall(b, fr(e[3], e[0]), 2.9, 3.5, PURPLE); band(b, F, 0, FIN, 3.44, 3.56, 0.05, CONCRETE);
  for (const y of [3.66, 4.42]) ledgeStrip(b, F.f, 2.2, y, 4.3, 0.05, 0.05, BLACK, -0.12); for (let k = 0; k <= 30; k++) ledgeStrip(b, F.f, 0.07 + k * 0.142, 3.56, 0.03, 0.88, 0.03, BLACK, -0.11);
  // the round oriel, three storeys, on a concrete foot
  const pts = ([[3.72, BACK], [4.05, -0.72], [5.12, -0.12], [FIN - 0.14, 0.03]] as [number, number][]).map(q => at(F, ...q)), Y: Row[] = [[4.18, 6.02], [7.2, 9.1], [10.3, 12.2]];
  pts.slice(1).forEach((q, i) => { const X = face(fr(pts[i], q), 3.95, 13.05, PURPLE); if (i) for (const [y0, y1] of Y) opening(b, X, X.len / 2, y0, X.len - (i === 1 ? 0.12 : 0.1), y1 - y0, {depth: 0.13, edge: 0.09, frame: WHITE, cols: i === 1 ? 2 : 1, bar: 0.1}); band(b, X, 0, X.len, 12.98, 13.16, 0.06, CONCRETE); });
  const ring = [...pts, at(F, FIN - 0.14, BACK)]; capUp(b, ring, 13.05, CONCRETE); capDown(b, ring, 3.95, CONCRETE); box(b, F, 4.9, FIN - 0.1, BACK + 0.02, 0.12, 3.6, 3.93, CONCRETE);
  // the fin between the two houses
  box(b, F, FIN - 0.13, FIN + 0.13, BACK, 0.22, 3.3, 13.2, CONCRETE); box(b, F, FIN + 0.13, FIN + 0.95, 0, 0.3, 3.55, 3.88, CONCRETE);
}

function corner(b: BuildingTools) {
  const X = face(sub(F, FIN, F.len - FIN), BASE, TOP, YELLOW), E = face(EAST, BASE, TOP, YELLOW), t = (v: number) => v - FIN, rows: Row[] = [[4.15, 6], [7.2, 9.05], [10.4, 12.2]];
  for (const [y0, y1] of rows) { wide(b, X, t(8.17), y0, 1.95, y1 - y0); sash(b, X, t(10.36), y0, 1.17, y1 - y0, 0.6); }
  opening(b, X, t(8.17), 13.4, 1.35, 1.42, {...pane, cols: 2}); for (const v of [9.8, 11.15, 12.48]) sash(b, X, t(v), 13.95, 0.92, 0.88, 0);
  wall(b, fr(at(F, FIN, BACK), at(F, FIN, 0)), BASE, TOP, YELLOW);
  // the corner bay stands a little before both walls, brick between its white windows
  const o = 0.29, A = sub(F, 12.25, F.len - 12.25 + o, o), n = A.len, C = at(A, n, 0), D = at(EAST, 2.1, o), G = fr(C, D), y9 = 12.42, r = [at(F, 12, 0), at(A, 0, 0), C, D, at(EAST, 2.1, 0), S];
  const Q = [face(A, BASE, y9, YELLOW), face(G, BASE, y9, YELLOW)]; wall(b, fr(r[0], r[1]), BASE, y9, YELLOW); wall(b, fr(D, r[4]), BASE, y9, YELLOW); capDown(b, r, BASE, YELLOW);
  for (const [y0, y1] of [[4.2, 6.1], [7.35, 9.25], [10.5, 12.35]] as Row[]) for (const [k, K] of Q.entries()) opening(b, K, k ? K.len / 2 - 0.05 : n / 2 + 0.05, y0, K.len - 0.16, y1 - y0, {depth: 0.13, edge: 0.12, frame: WHITE, cols: 2, bars: [1.15], bar: 0.09});
  { const q = [at(F, 11.6, 0), at(F, 12, 0.6), at(F, F.len + 0.6, 0.6), at(EAST, 2.15, 0.6), at(EAST, 2.55, 0)]; for (let k = 0; k < 4; k++) wall(b, fr(q[k], q[k + 1]), y9, y9 + 0.3, WHITE); const z = [...q, S]; capUp(b, z, y9 + 0.3, WHITE); capDown(b, z, y9, WHITE); }
  // three balconies on the side of the park, the middle one behind boards
  for (const [i, y] of [3.3, 6.5, 9.7].entries()) {
    box(b, EAST, 2.8, EAST.len, 0, 1.15, y - 0.24, y, CONCRETE); const R = sub(EAST, 2.8, EAST.len - 2.8, 1.08), m = R.len;
    if (i === 1) { slab(b, R.f, m / 2, y + 0.06, m, 0.86, 0.04, 'ochre'); for (let k = 0; k < 24; k++) ledgeStrip(b, R.f, m * (k + 0.5) / 24, y + 0.06, m / 34, 0.86, 0.045, 'ochre', 0.045); }
    else for (let k = 0; k <= 44; k++) ledgeStrip(b, R.f, 0.03 + (m - 0.06) * k / 44, y, 0.025, 0.96, 0.025, BLACK);
    ledgeStrip(b, R.f, m / 2, y + 0.96, m, 0.045, 0.05, BLACK); for (const s of [0.05, 0.95]) slab(b, EAST.f, 2.83, y + s, 0.04, 0.04, 1.08, BLACK); for (let k = 0; k < 8; k++) slab(b, EAST.f, 2.83, y, 0.03, 0.95, 0.03, BLACK, 0.13 * k + 0.05);
    for (const v of [4.77, 6.68, 8.6]) opening(b, E, v, y + 0.03, 1.22, 2.3, {...pane, cols: 2, bars: [1.65], bar: 0.09});
  }
  for (const v of [2.85, 4.77, 6.65, 8.6]) sash(b, E, v, 13.85, 1.3, 0.78, 0, 2);
  eave(b, [at(F, FIN - 0.2, 0), S, T], {o: 0.85, soffit: [TOP - 0.38, TOP - 0.16], top: [TOP + 0.22, TOP + 0.22], ends: [0.55, 0]});
}

/** The Admiraal de Ruijterweg: stone up to the shop heads, brown brick over it. */
function long(b: BuildingTools) {
  const X = face(LONG, 2.75, HIGH, BROWN), G = face(LONG, -0.3, 2.75, WHITE), shops = [2.5, 6.37, 15.37, 19.35, 28.05], doors = [9.08, 12.62, 21.98, 25.4], stairs = [10.8, 23.7];
  for (const t of shops) {
    const w = t > 28 ? 3.3 : 3.36; opening(b, G, t, 0.45, w, 2.24, {depth: 0.2, edge: 0.08, frame: WHITE}); opening(b, X, t, 2.92, w, 1.28, {depth: 0.17, edge: 0.09, frame: GREEN, cols: 5, bar: 0.09}); if (t !== 28.05 && t !== 19.35) slab(b, LONG.f, t, 0.55, w - 0.2, t < 8 ? 0.5 : 0.95, 0.03, 'canopyGlass', -0.15);
    for (const [y, h, w0] of [[5.92, 1.87, 3.36], [8.97, 1.86, 3.36], [11.95, 1.85, 3.36]]) wide(b, X, t > 28 ? 28.1 : t, y, w0, h);
  }
  for (const t of doors) {
    arched(b, G, t, 0.03, 0.94, 2.66, WHITE, {depth: 0.24, back: GREEN, bars: [2.05]}, 0.18); slab(b, LONG.f, t, 0.95, 0.5, 1, 0.03, 'glass', -0.235); slab(b, LONG.f, t, 2.16, 0.74, 0.28, 0.03, 'glass', -0.235);
    poly(b, LONG.f, t, 2.95, [[-0.52, 0], [0.52, 0], [0.52, 0.34], [0.3, 0.52], [0, 0.58], [-0.3, 0.52], [-0.52, 0.34]], 0.05, WHITE);
    for (const y of [5.92, 8.97, 11.95]) { arched(b, X, t, y, 1.02, 1.7, BROWN, {bars: [1.02], bar: 0.08}); slab(b, LONG.f, t, y - 0.08, 1.12, 0.08, 0.07, WHITE); for (const s of [-1, 1]) slab(b, LONG.f, t + s * 0.62, y + 1.32, 0.2, 0.16, 0.05, 'ochre'); }
  }
  for (const t of stairs) {
    // the porch: a dark arch through stone and brick, the stair going up in it
    opening(b, G, t, 0, 1.16, 2.75, {depth: 1.4, edge: 0, back: BLACK, reveal: BLACK}); arched(b, X, t, 2.75, 1.16, 1.72, BROWN, {depth: 1.4, edge: 0, back: BLACK, reveal: BLACK}, 0.3); for (let k = 0; k < 7; k++) slab(b, LONG.f, t, 0, 1.1, 0.19 * (k + 1), 0.19, CONCRETE, -0.2 - 0.19 * k - 0.01);
    arched(b, X, t, 5.92, 1.14, 1.68, BROWN, {frame: GREEN, back: GREEN, bars: [0.55, 1.1], cols: 2, bar: 0.04}, 0.26);
  }
  for (const [t0, t1, tall] of [[0.75, 1.56], [1.87, 3.19, 1], [3.45, 4.28], [4.6, 5.42], [5.72, 7.02, 1], [7.37, 8.2], [8.59, 9.43], [9.8, 10.62], [10.98, 11.83], [12.2, 13.1], [13.5, 14.4], [14.75, 16, 1], [16.4, 17.15], [17.5, 18.4], [18.72, 20.02, 1], [20.3, 21.1], [21.47, 22.3], [22.65, 23.5], [23.85, 24.7], [25.07, 25.9], [26.25, 27.1], [27.47, 28.77, 1], [29, 29.7]] as [number, number, number?][])
    opening(b, X, (t0 + t1) / 2, tall ? 15.02 : 15.55, t1 - t0, tall ? 1.42 : 0.89, {...pane, cols: 2});
  band(b, LONG, 0, LONG.len, 14.86, 14.96, 0.07, BLACK); eave(b, [at(LONG, 0, 0), at(LONG, LONG.len, 0)], {o: 0.85, soffit: [HIGH - 0.42, HIGH - 0.3], top: [HIGH + 0.12, HIGH + 0.12], ends: [0.5, 0]});
}

function ground(b: BuildingTools, decal: Decal) {
  const Q1: P2 = [1.602, -15.118], q: P2[] = [Q1, [1.802, -14.498], [3.304, -13.728], [3.921, -13.929], at(EAST, 2.66, 0)], G = face(fr(at(F, 0, 0), Q1), -0.3, BASE - 0.25, CONCRETE);
  // concrete beam over all shop fronts
  band(b, F, 0, F.len, BASE - 0.25, BASE, 0.06, CONCRETE, [true, true]); wall(b, F, BASE - 0.25, BASE, CONCRETE);
  // the supermarket under its blue awning
  faceRetailBay(b, G, 0.45, 4.85, [0.12, 2.62], {front: 'himalaya', paint: '#8a8a86', signs: {}});
  const aw = (t0: number, t1: number, y1: number, y0: number, o: number, c: Col, drop: number) => { const p = [at(F, t0, 0.07), at(F, t1, 0.07), at(F, t1, o), at(F, t0, o)], V = (k: number, y: number) => [p[k][0], y, -p[k][1]], d = 0.05; for (const s of [0, 1]) { const u = y1 - s * d, l = y0 - s * d, a = [...V(3, l), ...V(2, l), ...V(1, u)], c2 = [...V(3, l), ...V(1, u), ...V(0, u)]; b.add(geom(s ? [...a.slice(3, 6), ...a.slice(0, 3), ...a.slice(6), ...c2.slice(3, 6), ...c2.slice(0, 3), ...c2.slice(6)] : [...a, ...c2]), c); } slab(b, sub(F, t0, t1 - t0, o).f, (t1 - t0) / 2, y0 - drop, t1 - t0, drop, 0.05, c); };
  aw(0.3, 5.35, 2.98, 2.42, 1.35, BLUE, 0.28); slab(b, F.f, 2.82, 2.98, 5.1, 0.1, 0.16, WHITE, 0.07); strut(b, [at(F, 0.25, 1.4)[0], 2.45, -at(F, 0.25, 1.4)[1]], [at(F, 5.4, 1.4)[0], 2.45, -at(F, 5.4, 1.4)[1]], 0.06, WHITE, 6);
  // crates of fruit before it
  for (let k = 0; k < 4; k++) for (const [j, c] of (['ochre', 'copper', 'red'] as Col[]).entries()) { slab(b, F.f, 2.1 + k * 0.62, 0.3 + j * 0.36, 0.56, 0.18, 0.3, BLUE, 0.62 - j * 0.24); slab(b, F.f, 2.1 + k * 0.62, 0.48 + j * 0.36, 0.48, 0.07, 0.22, (['ochre', 'copper', 'red'] as Col[])[(j + k) % 3] ?? c, 0.66 - j * 0.24); }
  // the porch between two columns, a stair in it
  opening(b, G, 6.75, 0, 1.45, 2.8, {depth: 1.5, edge: 0, back: BLACK, reveal: CONCRETE}); for (let k = 0; k < 7; k++) slab(b, F.f, 6.52, 0, 0.95, 0.19 * (k + 1), 0.19, 'greyBrick', -0.2 - 0.19 * k);
  const col = (t: number, r: number, c: Col, o = 0) => { const p = at(F, t, o); strut(b, [p[0], -0.1, -p[1]], [p[0], BASE - 0.22, -p[1]], r, c, 10); }; col(5.55, 0.3, CONCRETE); col(7.78, 0.31, BLACK); col(11.85, 0.31, BLACK);
  // cafe Treffers: black front, green boards
  slab(b, F.f, 9.8, 2.24, 3.5, 0.64, 0.05, BLACK); slab(b, F.f, 9.8, -0.1, 3.5, 0.47, 0.06, BLACK); slab(b, F.f, 9.8, 2.72, 3.4, 0.16, 0.14, WHITE, 0.06); faceRetailBay(b, G, 8.12, 11.48, [0.38, 2.22], {front: 'treffers', paint: '#2c2f33', signs: {}, door: false}); slab(b, F.f, 9.8, 1.12, 3.2, 0.05, 0.22, 'ochre', -0.05);
  for (const s of [-0.62, 0.62]) slab(b, F.f, 9.6 + s, 0, 0.07, 0.42, 0.42, 'ochre', 0.5); for (let k = 0; k < 3; k++) { slab(b, F.f, 9.6, 0.62 + k * 0.13, 1.5, 0.08, 0.05, 'ochre', 0.44); slab(b, F.f, 9.6, 0.42, 1.5, 0.05, 0.12, 'ochre', 0.5 + k * 0.15); }
  q.slice(1).forEach((p, i) => { const Z = face(fr(q[i], p), -0.3, BASE, BLACK); if (i === 1) opening(b, Z, 0.85, 0.02, 0.98, 2.25, {depth: 0.2, edge: 0.09, frame: GREEN, bars: [0.8]}); });
  capDown(b, [Q1, at(F, F.len, 0), at(EAST, 2.66, 0), ...q.slice(1, 4).reverse()], BASE, BLACK);
  const board = (X: FR, t: number, w: number, o: number) => { slab(b, X.f, t, 2.8, w, 0.42, 0.1, GREEN, o); storeSign(decal, 'treffers', '#f4f1e6', X.f, t, 3.01, w * 0.52, o + 0.1, 0.03); };
  board(F, 13.2, 2.1, 0.3); board(EAST, 0.95, 2.1, 0.3); slab(b, F.f, 13.5, 3.5, 0.75, 0.36, 0.04, BLUE, 0.29);
  { const f = sub(F, 7.72, 1).f; slab(b, f, 0, 3.72, 0.05, 0.06, 0.8, BLACK); for (const s of [0, 1]) { const X = s ? fr(at(F, 7.75, 0.05), at(F, 7.75, 0.95)) : fr(at(F, 7.69, 0.95), at(F, 7.69, 0.05)); poly(b, X.f, 0.45, 3.72, Array.from({length: 14}, (_, i): [number, number] => [0.36 * Math.cos(i / 14 * Math.PI * 2), 0.46 * Math.sin(i / 14 * Math.PI * 2)]), 0.05, GREEN); } }
  // the glass room of the cafe in the park corner
  const g: P2[] = [[4.169, -13.163], [7.511, -14.252], [9.826, -7.085], [6.47, -6.001]];
  g.slice(0, 3).forEach((p, i) => { const Z = face(fr(p, g[i + 1]), -0.3, 2.35, BLACK), n = Math.max(2, Math.round(Z.len / 1.2)); for (let k = 0; k < n; k++) opening(b, Z, 0.25 + (Z.len - 0.5) * (k + 0.5) / n, 0.85, (Z.len - 0.5) / n - 0.12, 1.35, {depth: 0.14, edge: 0.05, frame: BLACK}); band(b, Z, 0, Z.len, 2.3, 2.42, 0.12, BLACK); });
  const V = (p: P2, y: number) => [p[0], y, -p[1]], hi = [at(EAST, 2.66, 0), T]; b.add(geom([...V(g[1], 2.4), ...V(g[2], 2.4), ...V(hi[1], 2.95), ...V(g[1], 2.4), ...V(hi[1], 2.95), ...V(hi[0], 2.95)]), 'greyBrick'); b.add(geom([...V(g[0], 2.4), ...V(g[1], 2.4), ...V(hi[0], 2.95)]), BLACK); b.add(geom([...V(g[2], 2.4), ...V(g[3], 2.4), ...V(hi[1], 2.95)]), BLACK);
  wall(b, sub(EAST, 2.66, EAST.len - 2.66), -0.3, BASE, BLACK);
}

/** Flat roofs, the courtyard side and the walls to the neighbours. */
function rear(b: BuildingTools) {
  const a: P2 = at(F, 0, BACK), m1: P2 = [-0.336, -1.863], m2: P2 = [6.348, -5.703], low = 12.9, j: P2[] = [[0.117, -0.965], [0.243, 0.728], [-2.535, 0.738]];
  const west: P2[] = [[-4.618, 24.333], [-4.46, 17.935], [-4.306, 11.658], [-3.794, 11.17], [-3.651, 5.528], [-3.02, 4.93], [-2.639, 4.937], [-2.583, 2.648], j[2]], N0: P2 = [6.878, 24.624], L0: P2 = [7.55, -5.23], c3: P2 = [6.701, -5.279];
  capUp(b, [L0, N0, ...west, j[1], j[0], m1, m2, c3], HIGH, ROOF); capUp(b, [a, at(F, FIN, BACK), at(F, FIN, 0), S, T, m2, m1, [-2.691, -6.525], [-7.949, -5.515]], TOP, ROOF);
  const l: P2[] = [[-2.494, -0.963], [-4.347, -0.367], [-4.041, 0.585], [-5.808, 1.153], [-7.949, -5.515], [-2.691, -6.525], m1, ...j]; capUp(b, l, low, ROOF);
  const line = (p: P2[], y0: number, y1: number, c: Col, w: boolean) => p.slice(1).forEach((q, i) => { const X = face(fr(p[i], q), y0, y1, c), n = w ? Math.floor(X.len / 2.6) : 0; for (let k = 0; k < n; k++) for (const y of [1, 4, 7, 10, 13]) if (y + 1.8 < y1) opening(b, X, X.len * (k + 0.5) / n, y, k % 2 ? 1 : 1.5, 1.7, {...pane, cols: 2}); });
  line([N0, west[0]], -0.3, HIGH, BROWN, false); line(west, -0.3, HIGH, BROWN, true); line([west[8], l[0], l[1], l[2], l[3]], -0.3, low, BROWN, true); line([[-5.808, 1.153], [-7.949, -5.515]], -0.3, low, BROWN, false); line([[-7.949, -5.515], a].slice(0, 2) as P2[], -0.3, TOP, PURPLE, false); line([a, at(F, 0, 0)], -0.3, 2.9, PURPLE, false);
  line([[-7.949, -5.515], [-2.691, -6.525], m1].reverse() as P2[], low, TOP, BROWN, false); line([m1, j[0], j[1], j[2]].reverse() as P2[], low, HIGH, BROWN, false); line([m1, m2].reverse() as P2[], TOP, HIGH, BROWN, false); line([m2, c3, L0].reverse() as P2[], TOP, HIGH, BROWN, false); line([T, m2, c3, L0], -0.3, TOP, BROWN, false);
}

export function buildWillemDeZwijgerlaan17(b: BuildingTools, decal: Decal) { resetFaces(); purple(b); buildTerrace(b, FRONT); corner(b); long(b); ground(b, decal); rear(b); flushFaces(b); }
