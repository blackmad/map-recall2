import type {BuildingTools} from './cultural-builders';
import {face, flushFaces, geom, opening, pipe, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {archBand, disc, ledgeStrip, poly, segBand, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import {boardSign, storeSign, type Decal} from './store-sign-kit';

/**
 * Bilderdijkstraat 87-97 and Da Costakade 106-110, once the depot of the Zuidhollandsche Bierbrouwerij: BAG pand 0363100012233514 (1900).
 * Two ranges of red and cream fronts back to back with a low hall between them; Coolblue has the shop on the Bilderdijkstraat.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement.
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) laid flat on the BAG outline: the Bilderdijkstraat on 29 November 2024 and
 * 31 July 2025, the Da Costakade on 31 July 2025 and from the other quay on 10 January 2023; roofs from 3DBAG LoD2.2 (CC BY 4.0).
 * The register gives this pand a strip of 2.8 m of the cream building next door; it is drawn as that building looks.
 * INFERRED: the walls and windows on the court, the roof of the hall.
 */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
const BRICK: Col = 'brick', CREAM: Col = 'sandstone', WHITE: Col = 'stone', GREY: Col = 'slate', BLACK: Col = 'greyBrick', RED: Col = 'red', BLUE: Col = 'blue', ORANGE: Col = 'ochre', TILE: Col = 'pink', GREEN: Col = 'green', DARK: Col = 'copper', FLAT: Col = 'concrete', PALE: Col = 'bronze', GOLD: Col = 'gold';
const W = fr([-42.933, -2.081], [-31.654, -32.949]), E = fr([20.403, -0.507], [13.709, 16.471]), PARTY = 2.8, GUTTER = 0.5;
type Row = [number, number];
/** Heights of one front, over its own pavement. */
type Levels = {base: number; brick: number; rows: [Row, Row, Row]; bands: number[]; cream: number; top: number; eave: number; ridge: number; oriel: number[]};
const WEST: Levels = {base: 5, brick: 7.35, rows: [[5.12, 7.25], [8.55, 10.6], [11.95, 13.85]], bands: [8.4, 10.76, 11.77], cream: 14.1, top: 15.3, eave: 15.75, ridge: 18.7, oriel: [4.9, 5.25, 7.5, 7.95, 8.85, 11.05, 12.1, 12.4, 14.25, 14.5, 15.6, 16]};
const EAST: Levels = {base: 4.5, brick: 6.75, rows: [[4.63, 6.65], [7.8, 9.68], [10.78, 12.6]], bands: [7.64, 9.82, 10.62], cream: 12.85, top: 14, eave: 14.45, ridge: 18.35, oriel: [4.45, 4.72, 6.85, 7.25, 7.95, 9.95, 10.9, 11.15, 12.95, 13.2, 14.1, 14.45]};
const V = (F: FR, t: number, o: number, y: number) => { const q = at(F, t, o); return [q[0], y, -q[1]]; };
const fan = (b: BuildingTools, c: Col, ...p: number[][]) => { for (let k = 1; k < p.length - 1; k++) b.add(geom([...p[0], ...p[k], ...p[k + 1]]), c); };

/** Sash window with one pane divided in two under a row of three small ones. */
function sash(b: BuildingTools, X: Face, t: number, [y0, y1]: Row, w: number, panes = 3) {
  const h = y1 - y0, m = h * 0.64; opening(b, X, t, y0, w, h, {depth: 0.17, edge: 0.09, frame: WHITE, bars: [m], bar: 0.09});
  if (w > 0.8) ledgeStrip(b, X.f, t, y0 + 0.1, 0.06, m - 0.14, 0.09, WHITE, -0.17); for (let k = 1; k < panes; k++) ledgeStrip(b, X.f, t - w / 2 + w * k / panes, y0 + m + 0.05, 0.045, h - m - 0.14, 0.09, WHITE, -0.17);
  slab(b, X.f, t, y0 - 0.1, w + 0.12, 0.1, 0.08, DARK);
}
/** Wall-coloured corners that turn the square head of an opening into an arch. */
function arched(b: BuildingTools, X: Face, t: number, w: number, spring: number, top: number, c: Col) {
  for (const s of [-1, 1]) poly(b, X.f, t, spring, [[s * w / 2, 0], ...Array.from({length: 7}, (_, k): [number, number] => [s * (w / 2) * Math.cos(k * Math.PI / 12), (top - spring) * Math.sin(k * Math.PI / 12)]), [0, top - spring + 0.02], [s * w / 2, top - spring + 0.02]], 0.12, c, -0.13);
}
/** Front door under a round-headed light. */
function door(b: BuildingTools, X: Face, t: number, y1: number, top: number, w: number, c: Col) {
  opening(b, X, t, 0, w, y1, {depth: 0.22, edge: 0.07, frame: DARK, back: DARK, bars: [y1 * 0.45]}); opening(b, X, t, y1 + 0.08, w, top - y1 - 0.08, {depth: 0.22, edge: 0.07, frame: WHITE}); arched(b, X, t, w, top - w / 2, top, c); archBand(b, X.f, t, y1, w + 0.3, top - y1 + 0.15, 0.13, 0.06, c === WHITE ? WHITE : BRICK);
}
/** Wrought wall anchor shaped as a lily. */
const lily = (b: BuildingTools, F: FR, t: number, y: number) => poly(b, F.f, t, y, [[-0.04, -0.36], [0.04, -0.36], [0.05, -0.1], [0.17, -0.18], [0.06, 0], [0.2, 0.1], [0.12, 0.26], [0.05, 0.12], [0, 0.38], [-0.05, 0.12], [-0.12, 0.26], [-0.2, 0.1], [-0.06, 0], [-0.17, -0.18], [-0.05, -0.1]], 0.06, DARK);
/** Stone finial on a gable. */
const knob = (b: BuildingTools, F: FR, t: number, y: number, o: number, k = 1) => poly(b, F.f, t, y, ([[-0.26, 0], [0.26, 0], [0.24, 0.45], [0.34, 0.75], [0.22, 1.02], [0, 1.12], [-0.22, 1.02], [-0.34, 0.75], [-0.24, 0.45]] as Row[]).map(p => [p[0] * k, p[1] * k] as Row), 0.42, GREY, o);

/** The three upper floors between t0 and t1: brick with round arches, two cream floors, a brick frieze. */
function floors(b: BuildingTools, F: FR, L: Levels, t0: number, t1: number, ts: number[], top = L.top) {
  const S = sub(F, t0, t1 - t0), A = face(S, L.base, L.brick, BRICK), B = face(S, L.brick, L.cream, CREAM); face(S, L.cream, top, BRICK);
  for (const T of ts) {
    const t = T - t0; sash(b, A, t, L.rows[0], 1.1); sash(b, B, t, L.rows[1], 1.06); sash(b, B, t, L.rows[2], 1.06);
    archBand(b, S.f, t, L.brick, 1.6, 0.8, 0.26, 0.09, BRICK); poly(b, S.f, t, L.brick, Array.from({length: 9}, (_, k): Row => [0.56 * Math.cos(k * Math.PI / 8), 0.56 * Math.sin(k * Math.PI / 8)]), 0.045, BRICK);
    segBand(b, S.f, t, L.rows[1][1] + 0.12, 1.36, 0.24, 0.2, 0.08, BRICK);
  }
  for (const y of L.bands) slab(b, S.f, S.len / 2, y, S.len, 0.1, 0.05, BRICK); slab(b, S.f, S.len / 2, L.base - 0.06, S.len, 0.13, 0.12, GREY); for (const T of ts) segBand(b, S.f, T - t0, L.cream - 0.02, 1.3, 0.05, 0.16, 0.05, BRICK);
}
/** White cornice on small brackets. */
function cornice(b: BuildingTools, F: FR, t0: number, t1: number, L: Levels) {
  box(b, F, t0, t1, 0, 0.42, L.eave - 0.24, L.eave, WHITE); box(b, F, t0, t1, 0, 0.24, L.top, L.eave - 0.24, WHITE); const n = Math.round((t1 - t0) / 0.85); for (let k = 0; k < n; k++) slab(b, F.f, t0 + (t1 - t0) * (k + 0.5) / n, L.eave - 0.42, 0.13, 0.18, 0.38, WHITE);
}
/** Brick gable with a small window that stands on the wall head, a saddle roof behind it. */
function gable(b: BuildingTools, F: FR, t: number, w: number, y0: number, y1: number, apex: number, win: Row | null, back = -2.2, out = -0.05) {
  const D = sub(F, t - w / 2, w, out), X = face(D, y0, y1, BRICK), m = w / 2; if (win) { sash(b, X, m, win, 0.98, 2); segBand(b, D.f, m, win[1] + 0.08, 1.3, 0.2, 0.18, 0.06, BRICK); }
  poly(b, D.f, m, y1, [[-m, 0], [m, 0], [m, 0.22], [m - 0.28, 0.26], [0.2, apex - y1], [-0.2, apex - y1], [-m + 0.28, 0.26], [-m, 0.22]], 0.3, BRICK, -0.3);
  for (const s of [0, 1]) wall(b, s ? fr(at(D, w, 0), at(D, w, back)) : fr(at(D, 0, back), at(D, 0, 0)), y0, y1, BRICK);
  for (const s of [-1, 1]) { const q = [V(D, m + s * m, -0.3, y1), V(D, m, -0.3, apex - 0.12), V(D, m, back, apex - 0.12), V(D, m + s * m, back, y1)]; fan(b, TILE, ...(s > 0 ? q : q.reverse())); poly(b, D.f, m, y1, [[s * (m + 0.08), 0.2], [s * (m - 0.26), 0.24], [s * 0.2, apex - y1], [s * 0.2, apex - y1 + 0.14], [s * (m - 0.2), 0.4], [s * (m + 0.08), 0.34]], 0.36, GREY, -0.3); }
  fan(b, BRICK, V(D, w, back, y1), V(D, 0, back, y1), V(D, m, back, apex - 0.12)); knob(b, D, m, apex, -0.36);
}
/** Low brick parapet with a stone cap, left open where a gable stands. */
const parapet = (b: BuildingTools, F: FR, y0: number, y1: number, runs: Row[]) => { for (const [t0, t1] of runs) { box(b, F, t0, t1, -0.4, -0.06, y0, y1, BRICK); box(b, F, t0, t1, -0.46, 0, y1, y1 + 0.13, GREY); } };
/** White wooden dormer in the slope. */
function dormer(b: BuildingTools, F: FR, t: number, y0: number, y1: number, w: number) {
  const D = sub(F, t - w / 2, w, -0.6), X = face(D, y0, y1, WHITE); opening(b, X, w / 2, y0 + 0.22, w - 0.4, y1 - y0 - 0.5, {depth: 0.14, edge: 0.05, frame: WHITE, cols: 2});
  for (const s of [0, 1]) wall(b, s ? fr(at(D, w, 0), at(D, w, -1.9)) : fr(at(D, 0, -1.9), at(D, 0, 0)), y0, y1, WHITE); box(b, D, -0.1, w + 0.1, -1.9, 0.12, y1, y1 + 0.12, GREY);
}
/** Bay window over the entrance: a square box of two floors on a brick corbel, an angled floor on top of it. */
function oriel(b: BuildingTools, F: FR, t: number, L: Levels, rails: boolean) {
  const y = L.oriel, w = 3.1, p = 0.6, S = sub(F, t - w / 2, w, p), A = face(S, y[0], y[3], BRICK), B = face(S, y[3], y[6], CREAM), a = (u: number, o: number): P2 => at(S, u, o);
  for (const u of [-0.98, 0, 0.98]) { sash(b, A, w / 2 + u, [y[1], y[2]], 0.64, 2); sash(b, B, w / 2 + u, [y[4], y[5]], 0.64, 2); segBand(b, S.f, w / 2 + u, y[2] + 0.1, 0.82, 0.24, 0.18, 0.07, BRICK); segBand(b, S.f, w / 2 + u, y[5] + 0.1, 0.82, 0.2, 0.18, 0.07, BRICK); }
  for (const s of [0, 1]) { const Z = s ? fr(a(w, 0), a(w, -p)) : fr(a(0, -p), a(0, 0)); wall(b, Z, y[0], y[3], BRICK); wall(b, Z, y[3], y[6], CREAM); }
  box(b, S, -0.08, w + 0.08, -p, 0.08, y[6], y[6] + 0.12, GREY); box(b, S, -0.05, w + 0.05, -p, 0.05, y[3] + 0.42, y[3] + 0.52, BRICK); box(b, S, -0.1, w + 0.1, -p, 0.1, y[0] - 0.12, y[0] + 0.02, GREY);
  // corbel: a shallow brick arch between two stone brackets
  poly(b, S.f, w / 2, y[0] - 0.12, [[-w / 2, 0], [-w / 2, -0.62], ...Array.from({length: 9}, (_, k): Row => { const u = -1 + k / 4; return [u * (w / 2 - 0.25), -0.62 + 0.36 * (1 - u * u)]; }), [w / 2, -0.62], [w / 2, 0]], p - 0.05, BRICK, -p); for (const s of [0.14, w - 0.14]) for (let k = 0; k < 3; k++) box(b, S, s - 0.12, s + 0.12, -p, -0.02 - k * 0.17, y[0] - 1.02 - k * 0.2, y[0] - 0.74 - k * 0.2, GREY);
  // the angled floor
  const C: P2[] = [at(F, t - 1.5, 0), at(F, t - 0.64, 0.88), at(F, t + 0.64, 0.88), at(F, t + 1.5, 0)], grow = (k: number): P2[] => [at(F, t - 1.5 - k * 1.4, 0), at(F, t - 0.64 - k * 0.5, 0.88 + k), at(F, t + 0.64 + k * 0.5, 0.88 + k), at(F, t + 1.5 + k * 1.4, 0)], y0 = y[6] + 0.12;
  const ring = (q: P2[], a0: number, a1: number, c: Col) => { for (let k = 0; k < 3; k++) wall(b, fr(q[k], q[k + 1]), a0, a1, c); capUp(b, q, a1, c); const d = q.map(v => [v[0], a0, -v[1]]); b.add(geom([...d[0], ...d[2], ...d[1], ...d[0], ...d[3], ...d[2]]), c); };
  for (let k = 0; k < 3; k++) { const G = face(fr(C[k], C[k + 1]), y0, y[9], CREAM), g = k === 1 ? 0.76 : 0.62, o = y[8] - y[7]; opening(b, G, G.len / 2, y[7], g, o, {depth: 0.15, edge: 0.07, frame: WHITE, bars: [o * 0.64]}); slab(b, G.f, G.len / 2, y[7] - 0.09, g + 0.1, 0.09, 0.07, DARK); wall(b, fr(C[k], C[k + 1]), y[9], y[10], BRICK); }
  ring(grow(0.1), y[9] + 0.52, y[9] + 0.62, BRICK); ring(grow(0.2), y[10], y[10] + 0.18, WHITE); ring(grow(0.34), y[10] + 0.18, y[11], WHITE);
  { const q = grow(0.3), pk = at(F, t, 0.05); for (let k = 0; k < 3; k++) b.add(geom([q[k][0], y[11], -q[k][1], q[k + 1][0], y[11], -q[k + 1][1], pk[0], y[11] + (rails ? 1.5 : 0.7), -pk[1]]), TILE); }
  if (rails) for (const s of [0, 1]) { const u0 = s ? w - 0.95 : 0.05, r = sub(S, u0, 0.9, -0.03); for (const h of [0.2, 0.78]) slab(b, r.f, 0.45, y[6] + h, 0.9, 0.05, 0.05, DARK); for (let k = 0; k <= 6; k++) slab(b, r.f, 0.03 + k * 0.14, y[6] + 0.12, 0.035, 0.7, 0.035, DARK); }
}
/** A range as a closed body: a tiled slope at both sides, a flat top, side walls, the court wall. */
function range(b: BuildingTools, F: FR, t0: number, L: Levels, depth: number) {
  const t1 = F.len, T = L.ridge, back = 14.3, q = (o: number, y: number, t: number) => V(F, t, o, y), quad = (o0: number, y0: number, o1: number, y1: number, c: Col) => fan(b, c, q(o0, y0, t0), q(o0, y0, t1), q(o1, y1, t1), q(o1, y1, t0));
  quad(0, L.eave, -GUTTER, L.eave, FLAT); quad(-GUTTER, L.eave, -2.3, T, TILE); quad(-2.3, T, -depth + 2.1, T, FLAT); quad(-depth + 2.1, T, -depth, back, TILE);
  for (const s of [0, 1]) { const t = s ? t1 : t0, p = [q(0, 0, t), q(0, L.eave, t), q(-GUTTER, L.eave, t), q(-2.3, T, t), q(-depth + 2.1, T, t), q(-depth, back, t), q(-depth, 0, t)]; fan(b, BRICK, ...(s ? p.slice().reverse() : p)); }
  const R = face(fr(at(F, t1, -depth), at(F, t0, -depth)), 4.85, back, BRICK), n = Math.floor(R.len / 3); for (let k = 0; k < n; k++) for (const y of [5.6, 8.6, 11.6]) opening(b, R, R.len * (k + 0.5) / n, y, 1.1, 1.9, {depth: 0.16, edge: 0.09, frame: WHITE, bars: [1.2]});
}

/** The shops' glass: slim uprights, down to the pavement. */
const GLASS = {paneM: 1.2, headM: 2.54, riserM: 0.08, frame: '#e8e6de'};
/** The two words of the round Coolblue sign, `w` wide and centred on height `y`. */
const logo = (decal: Decal, F: FR, t: number, y: number, w: number, out: number) => { storeSign(decal, 'cool', '#ffffff', F.f, t, y + 0.03 * w, w, out, 0.015); storeSign(decal, 'blue', '#ffffff', F.f, t, y - 0.39 * w, w, out, 0.015); };
/** A cream flag on a slanting pole, square to the wall. */
function flag(b: BuildingTools, F: FR, t: number) {
  const p = (o: number, y: number, s = 0) => V(F, t + s, o, y), cloth = [p(0.42, 3.5), p(0.92, 4.2), p(0.92, 3.35), p(0.42, 2.7)]; fan(b, CREAM, ...cloth); fan(b, CREAM, ...cloth.slice().reverse());
  for (const s of [-1, 1]) { const q = [p(0.02, 2.94, s * 0.02), p(0.98, 4.26, s * 0.02), p(1.01, 4.24, s * 0.02), p(0.05, 2.9, s * 0.02)]; fan(b, DARK, ...(s > 0 ? q : q.reverse())); } fan(b, DARK, p(0.05, 2.9, -0.02), p(0.05, 2.9, 0.02), p(1.01, 4.24, 0.02), p(1.01, 4.24, -0.02));
}

function west(b: BuildingTools, decal: Decal) {
  const L = WEST, c = (T: number) => T - 0.4, len = W.len, G0 = PARTY, X = face(sub(W, G0, len - G0), 0, L.base, WHITE), g = (T: number) => T - 0.4 - G0, ends = 26.9;
  floors(b, W, L, G0, ends, [4.45, 6.6, 8.2, 10.5, 12.7, 14.25, 16.35, 17.95, 20.05, 22.4, 24, 26].map(c)); floors(b, W, L, ends, len, [32.2].map(c), 16.3);
  // tiled ground floor: doors, the liquor shop, Coolblue's entrance and its two windows
  const gaps: Row[] = [[0, 0.8]], cut = (T: number, w: number) => { const last = gaps[gaps.length - 1]; last[1] = g(T) - w / 2 - 0.02; gaps.push([g(T) + w / 2 + 0.02, X.len]); }; gaps[0] = [0, 0];
  for (const [T, w] of [[4.1, 0.8], [7.35, 3.1], [10.05, 0.8], [15.4, 4.6], [20.45, 0.8], [21.85, 0.8], [25.05, 3.1], [29.3, 2.4], [32.4, 0.8]]) cut(T, w);
  for (const T of [4.1, 10.05, 20.45, 21.85, 32.4]) door(b, X, g(T), 2.7, 3.7, 0.78, WHITE);
  for (const [u0, u1] of gaps) if (u1 - u0 > 0.05) { const w = u1 - u0, m = (u0 + u1) / 2;
    // the tile courses from the foot up: grey stone, two black, grey, a black line, the red lines above and below Coolblue's strip, grey
    for (const [y0, y1, d, k] of [[0, 0.38, 0.07, GREY], [0.44, 0.72, 0.03, BLACK], [0.8, 1.2, 0.03, BLACK], [1.42, 2.16, 0.03, GREY], [2.2, 2.33, 0.03, BLACK], [2.5, 2.55, 0.03, RED], [2.94, 2.99, 0.03, RED], [3.04, 3.34, 0.03, GREY]] as [number, number, number, Col][]) slab(b, X.f, m, y0, w, y1 - y0, d, k); }
  for (const [y0, y1] of [[4.2, 4.36], [4.52, 4.62]]) slab(b, X.f, X.len / 2, y0, X.len, y1 - y0, 0.04, GREY);
  for (const [u0, u1] of [[g(11), g(13.08)], [g(17.72), X.len]]) { const w = u1 - u0, m = (u0 + u1) / 2; slab(b, X.f, m, 2.68, w, 0.2, 0.12, BLUE); slab(b, X.f, m, 2.73, w, 0.04, 0.14, ORANGE); }
  // the round sign at the strip's end, read from both sides along the street
  const S = sub(W, G0, len - G0), dot = g(11.2), ring = Array.from({length: 24}, (_, k): Row => [0.34 * Math.cos(k * Math.PI / 12), 0.34 * Math.sin(k * Math.PI / 12)]);
  for (const s of [-1, 1]) { const D = s > 0 ? fr(at(S, dot, 0.95), at(S, dot, 0.05)) : fr(at(S, dot, 0.05), at(S, dot, 0.95)); poly(b, D.f, 0.45, 2.78, ring, 0.07, ORANGE); logo(decal, D, 0.45, 2.78, 0.42, 0.07); }
  faceRetailBay(b, X, g(5.85), g(8.85), [0.04, 2.7], {front: 'wineShop', paint: '#e8e6de', signs: {}, glass: GLASS}); // its name in gold on the dark glass of the arch, a flag on both sides
  opening(b, X, g(7.35), 2.8, 3, 0.9, {depth: 0.18, edge: 0.07, frame: WHITE, back: DARK}); arched(b, X, g(7.35), 3, 3.02, 3.7, WHITE); storeSign(decal, 'cane-and-grain', '#e3c069', X.f, g(7.35), 3.18, 1.85, -0.17, 0.03); storeSign(decal, 'liquor-store', '#e3c069', X.f, g(7.35), 3.0, 0.92, -0.17, 0.03);
  for (const T of [5.45, 9.3]) flag(b, S, g(T));
  faceRetailBay(b, X, g(13.2), g(17.6), [0.04, 2.66], {front: 'appliance', paint: '#e8e6de', signs: {}, glass: GLASS}); box(b, X, g(13.1), g(17.7), 0, 0.16, 2.68, 4.04, BLUE);
  disc(b, X.f, g(13.98), 3.36, 0.38, 0.09, ORANGE, 0.16); logo(decal, S, g(13.98), 3.36, 0.47, 0.25); boardSign(decal, 'coolblue', '#ffffff', X.f, g(15.9), [2.68, 4.04], 2.55, 0.16, 0.07); disc(b, X.f, g(17.27), 3.21, 0.035, 0.07, ORANGE, 0.16);
  for (const [T, w, top] of [[25.05, 3, 3.75], [29.3, 2.3, 3.55]]) { faceRetailBay(b, X, g(T) - w / 2, g(T) + w / 2, [0.1, 2.66], {front: 'appliance', paint: '#e8e6de', signs: {}, door: false, glass: GLASS}); opening(b, X, g(T), 2.96, w, top - 2.96, {depth: 0.18, edge: 0.06, frame: WHITE, cols: Math.ceil(w / 1.2)}); arched(b, X, g(T), w, 2.98, top, WHITE); }
  for (const T of [3.4, 9.45, 21.2]) pipe(b, W, c(T), 0.4, L.top, GREY); for (const T of [5.5, 11.55, 15.3, 19, 25.05]) for (const y of [7.95, 11.3]) lily(b, W, c(T), y);
  storeSign(decal, 'depot-der', '#ece8d8', W.f, c(5.85), 14.68, 4.1, 0.0, 0.07); storeSign(decal, 'zuidhollandsche-bierbrouwerij', '#ece8d8', W.f, c(14.7), 14.68, 12.6, 0.0, 0.07); storeSign(decal, 'den-haag', '#ece8d8', W.f, c(24), 14.68, 4.5, 0.0, 0.07);
  cornice(b, W, G0, ends, L); parapet(b, W, L.eave, 16.55, [[c(9.4), c(11.55)], [c(13.85), c(16.8)], [c(19.1), c(21.2)]]); for (const T of [10.8, 15.3, 19.9]) segBand(b, sub(W, 0, len, -0.06).f, c(T), 15.95, 1, 0.3, 0.14, 0.06, BRICK);
  for (const T of [9.4, 21.2]) { box(b, W, c(T) - 0.3, c(T) + 0.3, -0.5, 0.06, L.eave, 17.1, BRICK); knob(b, W, c(T), 17.1, -0.44, 0.45); }
  for (const T of [12.7, 17.95]) gable(b, W, c(T), 2.3, L.eave, 17.3, 18.55, [15.95, 17.05], -2.2, 0); dormer(b, W, c(6.95), 15.9, 17.6, 1.25); dormer(b, W, c(24.4), 15.9, 17.3, 1.2);
  oriel(b, W, c(29.35), L, false); box(b, W, ends, len, -0.4, 0.1, 16.3, 16.42, GREY); box(b, W, ends, len, -0.4, -0.05, L.eave, 16.3, BRICK); gable(b, W, c(29.35), 4, 16.42, 16.5, 17.9, null, -2.2, 0);
  range(b, W, G0, L, 12.4);
}
/** The strip of the cream building next door that the register counts to this pand. */
function neighbour(b: BuildingTools) {
  const S = sub(W, 0, PARTY), A = face(S, 0, 3.75, DARK), B = face(S, 3.75, 6.75, PALE), C = face(S, 6.75, 16.6, CREAM); opening(b, A, 1.05, 0.5, 1.9, 2.5, {depth: 0.16, edge: 0.07, frame: DARK}); opening(b, B, 0.62, 4.1, 1, 2.1, {depth: 0.16, edge: 0.09, frame: WHITE}); for (const [y0, y1] of [[7.1, 9.4], [10.75, 12.65], [13.65, 15.4]]) { opening(b, C, 1, y0, 1.7, y1 - y0, {depth: 0.17, edge: 0.08, frame: WHITE, cols: 2, rows: 2}); slab(b, S.f, 1, y0 - 0.14, 1.9, 0.12, 0.1, WHITE); }
  slab(b, S.f, PARTY / 2, 6.68, PARTY, 0.14, 0.12, GREY); box(b, W, 0, PARTY, 0, 1, 16.6, 16.95, WHITE); const D = 12.4, a = [at(W, 0, 0), at(W, PARTY, 0), at(W, PARTY, -D), at(W, 0, -D)] as P2[]; capUp(b, a, 16.95, FLAT); wall(b, S, 16.6, 16.95, WHITE); wall(b, fr(a[1], a[2]), 0, 16.95, CREAM); wall(b, fr(a[2], a[3]), 4.85, 16.95, CREAM); wall(b, fr(a[3], a[0]), 0, 16.95, CREAM);
}

function east(b: BuildingTools, decal: Decal) {
  const L = EAST, c = (T: number) => T - 1.1, len = E.len, X = face(E, 0, L.base, BRICK), split = 11.95;
  floors(b, E, L, 0, split, [2.6, 4.5, 6.25, 8.4, 9.95, 12.15].map(c)); floors(b, E, L, split, len, [18.2].map(c), 15.2);
  for (const T of [2.2, 12.15, 18.35]) door(b, X, c(T), 2.35, 3.3, 0.78, BRICK);
  for (const T of [3.4, 9.95]) { opening(b, X, c(T), 1.35, 0.64, 1.5, {depth: 0.16, edge: 0.05, frame: DARK, back: DARK, cols: 4, bar: 0.03}); slab(b, E.f, c(T), 1.25, 0.8, 0.1, 0.08, GREY); }
  // the wide arch of the old cart entrance, closed with a grey shutter
  const m = c(6.75), w = 4.6; opening(b, X, m, 0, w, 3.42, {depth: 0.3, edge: 0.08, frame: GREY, back: GREY, bars: [2.2], bar: 0.14}); arched(b, X, m, w, 2.8, 3.42, BRICK); for (let k = 1; k < 9; k++) ledgeStrip(b, E.f, m + 0.62, k * 0.235, 3.2, 0.05, 0.07, WHITE, -0.3); slab(b, E.f, m - 1.72, 0.02, 0.85, 2.1, 0.08, DARK, -0.3); segBand(b, E.f, m, 2.95, w + 0.5, 0.68, 0.26, 0.09, BRICK); for (const s of [-1, 1]) slab(b, E.f, m + s * (w / 2 + 0.12), 2.75, 0.34, 0.42, 0.1, GREY);
  // the green tile picture with the brewery's name
  const arc = Array.from({length: 9}, (_, k): Row => { const u = -1 + k / 4; return [m + u * 2.55, 3.14 + 0.58 * (1 - u * u)]; }); poly(b, E.f, 0, 0, [[0.62, 3.52], [1.68, 3.52], [1.68, 2.98], [m - 2.6, 2.98], ...arc, [m + 2.6, 2.98], [c(11.55), 2.98], [c(11.55), 3.52], [11.75, 3.52], [11.75, 4.42], [0.62, 4.42]], 0.04, GREEN);
  storeSign(decal, 'depot-der', '#d2b45c', E.f, 1.42, 4.1, 1.05, 0.04, 0.03); storeSign(decal, 'zuidhollandsche-bierbrouwerij', '#d2b45c', E.f, 6.05, 4.1, 7.9, 0.04, 0.03); storeSign(decal, 'den-haag', '#d2b45c', E.f, 10.88, 4.1, 1.2, 0.04, 0.03);
  for (const t of [2.35, 8.95]) for (const s of [-1, 1]) poly(b, E.f, t, 3.42, [[0, -0.14], [s * 0.3, 0.02], [s * 0.62, 0.1], [s * 0.34, 0.2], [s * 0.08, 0.12]], 0.03, GOLD, 0.04);
  const gate = c(15.4); opening(b, X, gate, 0, 2.4, 2.75, {depth: 0.32, edge: 0.08, frame: DARK, back: DARK, cols: 2}); arched(b, X, gate, 2.4, 2, 2.75, BRICK); segBand(b, E.f, gate, 2.1, 2.8, 0.86, 0.22, 0.07, BRICK);
  for (const T of [1.35, 13.05, 19.1]) pipe(b, E, c(T), 0.3, L.top, GREY); for (const T of [3.55, 11.1]) for (const y of [7.1, 10.1, 13.35]) lily(b, E, c(T), y);
  cornice(b, E, 0, split, L); parapet(b, E, L.eave, 15.1, [[0, c(3.25)], [c(5.85), c(7.3)]]); for (const T of [1.45, 7.3]) { box(b, E, c(T) - 0.27, c(T) + 0.27, -0.5, 0.06, L.eave, 15.55, BRICK); knob(b, E, c(T), 15.55, -0.44, 0.4); }
  gable(b, E, c(4.55), 2.6, L.eave, 16, 17.2, [14.65, 15.75], -2.2, 0); dormer(b, E, c(10), 14.65, 16.3, 1.4); dormer(b, E, c(18), 15.35, 16.9, 1.2);
  oriel(b, E, gate, L, true); box(b, E, split, len, -0.4, 0.1, 15.2, 15.32, GREY); box(b, E, split, len, -0.4, -0.05, L.eave, 15.2, BRICK); gable(b, E, gate, 3.8, 15.32, 15.4, 17.5, null, -2.2, 0);
  for (const T of [7.6, 13.2]) box(b, E, c(T) - 0.35, c(T) + 0.35, -3.6, -3, L.ridge - 0.1, 19.6, BRICK); range(b, E, 0, L, 11.6);
}

export function buildBilderdijkstraat91(b: BuildingTools, decal: Decal) {
  resetFaces(); west(b, decal); neighbour(b); east(b, decal);
  const hall: P2[] = [[-21.4, -28.9], [-6.693, -23.117], [1.306, -19.966], [-2.764, -9.633], [9.5, -4.9], [2.9, 12.8], [-19.318, 5.653], [-31.4, 1.7]]; for (let i = 0; i < 8; i++) wall(b, fr(hall[i], hall[(i + 1) % 8]), 0, 4.85, BRICK); capUp(b, hall, 4.85, FLAT); flushFaces(b);
}
