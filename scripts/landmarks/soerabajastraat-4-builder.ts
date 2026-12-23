import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addPolys, balcony, face, flushFaces, geom, opening, pipe, planFrame, resetFaces, strut, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import type {Decal} from './store-sign-kit';
import {fruitPrint, lidlMark} from './lidl-signs';

/**
 * Lidl, Soerabajastraat 4, with the homes above it: BAG pand 0363100012108575 (1984), between Molukkenstraat, Insulindeweg and Soerabajastraat.
 * One shop floor of dark steel, a white concrete gallery 1.45 m out all the way round with a gap in its rail every few metres, four floors of
 * grey-brown brick with splayed bay windows and balconies.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement (0.45 m NAP, AHN).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 26 September 2025, laid flat on the BAG outline; the gallery's depth from two rows of
 * panoramas at 7.7 and 14 m. Roof heights from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: windows behind the plane trees on the Insulindeweg (they follow the rows beside them), everything round the court.
 */
const {fr, capUp, capDown} = planFrame([0, 0], [1, 0], [0, -1]);
const BRICK: Col = 'brick', BUFF: Col = 'ochre', WHITE: Col = 'stone', SHOP: Col = 'slate', FILM: Col = 'copper', NAVY: Col = 'blue', GREY: Col = 'greyBrick', LID: Col = 'bronze', ROOFING: Col = 'concrete';
const NE: P2 = [16.142, 42.838], NW: P2 = [-29.661, 32.504], SW: P2 = [-19.083, -15.508];
const E = fr([25.708, -0.478], NE), N1 = fr(NE, [-3.912, 38.6]), N2 = fr([-3.779, 37.974], NW), W = fr(NW, SW);
const DECK = 3.95, ROOF = 15.25, WING = 12.45, STEP = 24.4, SILL = [4.65, 7.42, 10.2, 12.98], H = 1.6, OUT = 1.45;

/** Window with a pale lintel and a dark sill on the floors named (0 is the first floor above the shop). */
function win(b: BuildingTools, F: Face, t0: number, t1: number, floors: number[]) {
  const w = t1 - t0, t = (t0 + t1) / 2;
  for (const k of floors) { opening(b, F, t, SILL[k], w, H, {depth: 0.12, edge: 0.08, cols: w > 1 ? 2 : 1}); ledgeStrip(b, F.f, t, SILL[k] + H + 0.02, w + 0.08, 0.1, 0.04, GREY); }
}
/** The square windows of the stairs, halfway between two floors. */
function stairs(b: BuildingTools, F: Face, t0: number, t1: number, n: number) { for (let k = 0; k < n; k++) opening(b, F, (t0 + t1) / 2, 6.1 + k * 2.78, t1 - t0, 1.08, {depth: 0.1, edge: 0.07, cols: 2, rows: 2}); }

/** Splayed bay window over the floors named, standing 0.8 m out, up to `top`; a glazed door below it. */
function bay(b: BuildingTools, F: Face, t0: number, t1: number, floors: number[], top: number, beam = true) {
  const o = 0.8, s = 0.6, p = [at(F, t0, 0), at(F, t0 + s, o), at(F, t1 - s, o), at(F, t1, 0)], y0 = 6.15;
  for (let i = 0; i < 3; i++) {
    const X = face(fr(p[i], p[i + 1]), y0, top, BRICK);
    for (const k of floors) { opening(b, X, X.len / 2, SILL[k], X.len - (i === 1 ? 0.08 : 0.2), H - 0.05, {depth: 0.1, edge: 0.08, cols: i === 1 ? 2 : 1}); ledgeStrip(b, X.f, X.len / 2, SILL[k] + H - 0.03, X.len, 0.12, 0.05, GREY); }
    ledgeStrip(b, X.f, X.len / 2, y0, X.len, 0.14, 0.04, GREY); ledgeStrip(b, X.f, X.len / 2, top - 0.12, X.len, 0.14, 0.05, LID);
  }
  capUp(b, p, top, ROOFING); capDown(b, p, y0, GREY); opening(b, F, (t0 + t1) / 2, DECK + 0.05, 1.55, 2, {depth: 0.12, edge: 0.08, cols: 3});
  if (beam) box(b, F, (t0 + t1) / 2 - 0.06, (t0 + t1) / 2 + 0.06, -0.3, 1.5, top + 0.02, top + 0.22, FILM);
}
/** Loggia: a white recess over `floors`, splayed balconies with upright white bars. */
function loggia(b: BuildingTools, F: Face, t0: number, t1: number, y1: number, slabs: number[], rail: Col = 'pink') {
  const w = t1 - t0, d = 1.1; F.holes.push({t0, t1, y0: DECK + 0.05, y1, depth: d, back: null});
  const B = face(sub(F, t0, w, -d), DECK + 0.05, y1, WHITE);
  for (let k = 0; k < 4 && SILL[k] + H < y1; k++) { const y = 4.05 + k * 2.78; opening(b, B, w * 0.27, y + (k ? 0.1 : 0.05), 0.85, 2.1, {depth: 0.1, edge: 0.08, bars: [1]}); opening(b, B, w * 0.7, y + 0.95, w * 0.42, 1.2, {depth: 0.1, edge: 0.08}); if (k) ledgeStrip(b, B.f, w / 2, y - 0.2, w, 0.2, 0.05, GREY); }
  for (const k of slabs) balcony(b, F, t0 + 0.06, w - 0.12, d + 0.75, 4.05 + k * 2.78, {o0: -d, rLeft: 0.7, rRight: 0.7, steps: 1, slabT: 0.28, railH: 0.95, slab: GREY, rail, barSpacing: 0.13});
}

/** The path of the gallery's face, 1.45 m off the walls, its two street corners rounded. */
function galleryPath(): P2[] {
  const ne = at(N1, -OUT, OUT), nw = at(W, -OUT, OUT), way: P2[] = [at(E, 0.72, OUT), ne, at(N1, 19, OUT), at(N2, 2.2, OUT), nw, at(W, W.len, OUT)], out: P2[] = [];
  way.forEach((p, i) => {
    if (p !== ne && p !== nw) { out.push(p); return; }
    const to = (q: P2): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * 2.9 / l, p[1] + (q[1] - p[1]) * 2.9 / l]; }, a = to(way[i - 1]), c = to(way[i + 1]);
    for (let k = 0; k <= 7; k++) { const u = k / 7, v = 1 - u; out.push([v * v * a[0] + 2 * u * v * p[0] + u * u * c[0], v * v * a[1] + 2 * u * v * p[1] + u * u * c[1]]); }
  });
  return out;
}
/** The stretch of a path between two distances along it. */
function stretch(p: P2[], s0: number, s1: number): P2[] {
  const out: P2[] = []; let s = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), q = (d: number): P2 => [p[i][0] + (p[i + 1][0] - p[i][0]) * d / l, p[i][1] + (p[i + 1][1] - p[i][1]) * d / l];
    if (s + l > s0 && s < s1) { if (!out.length) out.push(q(Math.max(0, s0 - s))); out.push(q(Math.min(l, s1 - s))); } s += l;
  }
  return out;
}
/** A closed section (offset out of the path, height), counter-clockwise seen from the path's start, carried along it with mitred corners. */
function sweep(b: BuildingTools, path: P2[], section: [number, number][], c: Col) {
  const nrm = path.slice(1).map((q, i): P2 => { const F = fr(path[i], q); return [F.f.n[0], -F.f.n[1]]; });
  const rows = path.map((p, i) => { const a = nrm[Math.max(0, i - 1)], z = nrm[Math.min(nrm.length - 1, i)], m = 1 + a[0] * z[0] + a[1] * z[1], n: P2 = [(a[0] + z[0]) / m, (a[1] + z[1]) / m]; return section.map(([o, y]): [number, number, number] => [p[0] + n[0] * o, y, -(p[1] + n[1] * o)]); });
  const pos: number[] = [], tri = (...v: [number, number, number][]) => { for (const q of v) pos.push(...q); }, m = section.length;
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < m; k++) { const a = rows[i][k], d = rows[i][(k + 1) % m], e = rows[i + 1][k], g = rows[i + 1][(k + 1) % m]; tri(a, e, g); tri(a, g, d); }
  const first = rows[0], last = rows.at(-1)!; for (const t of T.ShapeUtils.triangulateShape(section.map(p => new T.Vector2(p[0], p[1])), [])) { tri(first[t[0]], first[t[2]], first[t[1]]); tri(last[t[0]], last[t[1]], last[t[2]]); }
  b.add(geom(pos), c);
}
function gallery(b: BuildingTools) {
  const p = galleryPath(), len = p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  sweep(b, p, [[-2.05, 3], [-0.03, 3], [0, 3.14], [0.02, 3.9], [-0.1, DECK + 0.12], [-0.3, DECK + 0.12], [-0.3, DECK], [-2.05, DECK]], WHITE); sweep(b, p, [[-0.1, 3.02], [0.03, 3.02], [0.03, 3.1], [-0.1, 3.1]], FILM);
  // gaps in the parapet: on the Soerabajastraat, the Insulindeweg and the Molukkenstraat
  const gaps = [6.3, 11.8, 17.2, 22.7, 25, 30.4, 38.6, 47.6, 56.2, 61.9, 67.7, 73.5, 79.2, 84.6, 90, 95.4, 101.4, 104.2, 109.8, 117.4, 122.8, 126, 131.3, 136.9].filter(s => s < len - 1), cuts = [0, ...gaps, len];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const s0 = i ? cuts[i] + 0.18 : 0, s1 = i + 2 < cuts.length ? cuts[i + 1] - 0.18 : len, q = stretch(p, s0, s1); sweep(b, q, [[-0.28, DECK + 0.1], [-0.1, DECK + 0.1], [-0.08, 4.56], [-0.28, 4.56]], WHITE);
    sweep(b, stretch(p, s0 - (i ? 0.1 : 0), s1 + (s1 < len ? 0.1 : 0)), [[-0.21, 4.68], [-0.15, 4.68], [-0.15, 4.74], [-0.21, 4.74]], NAVY);
    for (const s of [s0 - 0.08, s1 + 0.08]) if (s > 0 && s < len) { const [a, c] = stretch(p, s - 0.03, s + 0.03), F = fr(a, c); box(b, F, 0, F.len, -0.21, -0.15, DECK, 4.7, NAVY); }
  }
}

function board(b: BuildingTools, decal: Decal, F: FR, t: number, y: number, w: number) { slab(b, F.f, t, y - w / 2, w, w, 0.16, NAVY, OUT); lidlMark(decal, F, t, y, w, OUT + 0.16); }
/** The same board hung square to the wall, lettered on both sides. */
function flag(b: BuildingTools, decal: Decal, F: FR, t: number, y: number, w: number) {
  box(b, F, t - 0.1, t + 0.1, OUT + 0.05, OUT + 0.05 + w, y - w / 2, y + w / 2, NAVY);
  for (const s of [-1, 1]) { const p = at(F, t + s * 0.1, OUT + 0.05), q = at(F, t + s * 0.1, OUT + 0.05 + w); lidlMark(decal, s < 0 ? fr(p, q) : fr(q, p), w / 2, y, w, 0); }
}

/** Windows covered with dark film. */
function film(b: BuildingTools, F: Face, t0: number, t1: number, cols: number) { opening(b, F, (t0 + t1) / 2, 0.55, t1 - t0, 2.25, {depth: 0.1, edge: 0.05, frame: FILM, back: SHOP, cols}); }
/** Windows covered with a print of fruit: discs of colour on white. */
function fruit(b: BuildingTools, decal: Decal, F: Face, t0: number, t1: number, cols: number) {
  opening(b, F, (t0 + t1) / 2, 0.58, t1 - t0, 2.24, {depth: 0.12, edge: 0.05, frame: FILM, back: WHITE, cols});
  fruitPrint(decal, F, t0, t1, 0.58, 2.77, -0.085);
}
const live = (b: BuildingTools, F: Face, t0: number, t1: number, o: {door?: false; depth?: number} = {door: false}, y0 = 0.58) => faceRetailBay(b, F, t0, t1, [y0, 2.82], {front: 'supermarket', paint: '#3c4449', signs: {}, ...o});
/** Dark steel posts between the panes and a base under them. */
function post(b: BuildingTools, F: FR, ts: number[], c: Col = GREY) { for (const t of ts) slab(b, F.f, t, 0, 0.16, 3, 0.1, c, 0.04); }
/** White pillar with a dark band at a metre. */
function pillar(b: BuildingTools, F: FR, ts: number[], w = 0.42) { for (const t of ts) for (const [y, h, c] of [[0, 0.3, FILM], [0.3, 0.56, WHITE], [0.86, 0.2, FILM], [1.06, 1.94, WHITE]] as [number, number, Col][]) slab(b, F.f, t, y, w, h, 0.12, c); }

function east(b: BuildingTools, decal: Decal) {
  const S = face(sub(E, 0, 44.36), 0, 3.05, SHOP), LOW = face(sub(E, 0.7, STEP - 0.7), 3.05, WING, BRICK), HI = face(sub(E, STEP, E.len - STEP), 3.05, ROOF, BRICK), l = (t: number) => t - 0.7, h = (t: number) => t - STEP;
  wall(b, sub(E, 0, 0.7), 3.05, DECK, WHITE);
  // homes
  for (const [p, q] of [[1.1, 1.7], [4.35, 4.95], [11.8, 12.4], [15.05, 15.65], [17.1, 17.7], [20.45, 21.05]]) win(b, LOW, l(p), l(q), [0, 1, 2]); win(b, LOW, l(6.4), l(7.6), [0, 1, 2]);
  for (const [p, q] of [[9.25, 10.3], [22.5, 23.7]]) stairs(b, LOW, l(p), l(q), 2); for (const [p, q] of [[1.85, 4.1], [12.7, 14.95], [18, 20.3]]) bay(b, LOW, l(p), l(q), [1, 2], WING + 0.35);
  for (const t of [5.7, 11.1, 21.85]) pipe(b, E, t, DECK, WING, GREY);
  for (const [p, q] of [[25.3, 25.9], [28.5, 29.1], [43.3, 43.95]]) win(b, HI, h(p), h(q), [0, 1, 2]); for (const [p, q] of [[30.8, 32], [33.7, 34.9]]) win(b, HI, h(p), h(q), [0, 1, 2]);
  for (const p of [25.3, 27.9, 30.8, 33.7, 36.4, 39.25]) win(b, HI, h(p), h(p + 1.2), [3]); loggia(b, HI, h(26.15), h(28.25), 12.05, [2]); loggia(b, HI, h(37.6), h(40.6), 12.05, [1, 2]); for (const t of [32.5, 40.85]) pipe(b, E, t, DECK, ROOF, GREY);
  ledgeStrip(b, E.f, 34.2, 12.38, 19.6, 0.03, 0.035, GREY);
  // the shop: stock rooms behind film, the sales floor, the entrance
  film(b, S, 1.1, 5.95, 5); film(b, S, 6.45, 7.4, 1); opening(b, S, 8, 0.05, 1, 2.75, {depth: 0.1, edge: 0.05, frame: FILM, back: SHOP}); film(b, S, 9.15, 11.35, 2); film(b, S, 11.85, 17, 4);
  live(b, S, 17.45, 22); live(b, S, 22.5, 24.8); live(b, S, 25.35, 30.25); live(b, S, 30.75, 33.2); fruit(b, decal, S, 33.85, 38.7, 4); live(b, S, 39.35, 43.5, {depth: 3}, 0.05);
  pillar(b, E, [0.75, 6.2, 8.85, 11.6, 17.22, 22.25, 25.08, 30.5, 33.52, 39.02, 44.05]); flag(b, decal, E, 32.6, 3.85, 1.15); board(b, decal, E, 42, 3.75, 1.2);
}
function north(b: BuildingTools) {
  const S = face(N1, 0, 3.05, SHOP), U = face(N1, 3.05, ROOF, BRICK);
  for (const [p, q, f] of [[0.3, 0.95, [0, 1, 2]], [1.75, 2.4, [3]], [5.05, 5.7, [0, 1, 2, 3]], [7.1, 8.9, [0, 1, 2, 3]], [10.4, 11, [0, 1, 2, 3]], [13.75, 14.35, [0, 1, 2, 3]], [16.1, 16.7, [0, 1, 2, 3]], [19.4, 20, [0, 1, 2, 3]]] as [number, number, number[]][]) win(b, U, p, q, f);
  bay(b, U, 2.75, 4.95, [1, 2, 3], ROOF + 0.35); bay(b, U, 11.3, 13.5, [1, 2, 3], ROOF + 0.35); bay(b, U, 17, 19.2, [1, 2, 3], ROOF + 0.35); pipe(b, N1, 11.1, DECK, ROOF, GREY);
  opening(b, S, 1.95, 0.58, 1.9, 2.24, {depth: 0.1, edge: 0.05, frame: FILM}); live(b, S, 3.75, 6.45); live(b, S, 7, 9.35); live(b, S, 9.8, 14.9); live(b, S, 15.4, 20.3); pillar(b, N1, [0.45, 6.72, 9.58, 15.15]);
  wall(b, fr(at(N1, N1.len, 0), at(N2, 0, 0)), 0, ROOF, BRICK);
  const R = face(N2, 3.05, ROOF, BRICK), G = face(sub(N2, 0, 22.7), 0, 3.05, SHOP);
  for (const [p, q, f] of [[1.5, 2.8, [0, 1, 2, 3]], [7.25, 7.85, [0, 1, 2, 3]], [10.5, 11.1, [0, 1, 2, 3]], [12.9, 13.5, [0, 1, 2, 3]], [16.25, 16.85, [0, 1, 2, 3]], [18.2, 20, [0, 1, 2, 3]], [21.45, 22.05, [0, 1, 2, 3]], [24.75, 25.35, [3]], [25.85, 26.4, [0, 1, 2]]] as [number, number, number[]][]) win(b, R, p, q, f);
  stairs(b, R, 4.5, 5.5, 3); bay(b, R, 8.1, 10.35, [1, 2, 3], ROOF + 0.35); bay(b, R, 13.8, 16.1, [1, 2], 13.1, false); opening(b, R, 14.95, 13.15, 1.6, 1.75, {depth: 0.14, edge: 0.08, cols: 3}); bay(b, R, 22.35, 24.55, [1, 2, 3], ROOF + 0.35); pipe(b, N2, 16.95, DECK, ROOF, GREY);
  live(b, G, 1.6, 3.4); live(b, G, 3.95, 6.15); film(b, G, 6.6, 11.75, 3); film(b, G, 12.25, 17.4, 3); film(b, G, 17.9, 22.4, 3); pillar(b, N2, [0.6, 3.68, 11.98]); post(b, N2, [6.4, 17.65, 22.58]);
}
function west(b: BuildingTools, decal: Decal) {
  // t counts from the corner of the Insulindeweg; the photo's metre 0 lies 5.23 m further on
  const g = (t: number) => t + 5.23, U = face(W, 3.05, ROOF, BRICK), S = face(sub(W, 3.5, g(40.95) - 3.5), 0, 3.05, SHOP), s = (t: number) => g(t) - 3.5, all = [0, 1, 2, 3], X = [0.5, 9.65, 12.9, 17.65, 20.9, 23.1, 26.4, 31.2, 34.35, 36.65, 40, 42.02];
  win(b, U, 0.08, 0.75, [0, 1, 2]); for (const p of X.slice(1)) win(b, U, g(p), g(p + 0.6), all); for (const [p, q, f] of [[-1.7, -0.45, [3]], [1.05, 2.3, [3]], [3.8, 5.1, all], [6.6, 7.85, [0, 1, 2]], [28.5, 29.75, all]] as [number, number, number[]][]) win(b, U, g(p), g(q), f);
  opening(b, U, g(7.2), SILL[3], 1.25, H, {depth: 0.6, edge: 0, back: FILM}); // open to the roof terrace
  stairs(b, U, g(15.1), g(16.15), 3); for (const [p, q] of [[18.6, 20.8], [24, 26.35]]) bay(b, U, g(p), g(q), [1, 2, 3], ROOF + 0.35);
  loggia(b, U, g(-1.7), g(1), 12.05, [1, 2]); loggia(b, U, g(10.6), g(12.7), 14.8, [2]); loggia(b, U, g(32), g(34.15), 14.8, [1, 2, 3]); loggia(b, U, g(37.6), g(39.75), 14.8, [1, 2, 3]);
  for (const t of [-2, 6.25, 14.3, 22.3, 31.95, 39.95]) pipe(b, W, g(t), DECK, ROOF, GREY); for (const t of [8.8, 30.4, 35.8]) ledgeStrip(b, W.f, g(t), DECK, 0.03, ROOF - DECK, 0.035, FILM);
  live(b, S, s(0.55), s(5.4)); live(b, S, s(5.95), s(8.4)); live(b, S, s(9.1), s(14)); live(b, S, s(14.55), s(16.6)); opening(b, S, s(17.65), 0.05, 0.9, 2.75, {depth: 0.12, edge: 0.06, frame: FILM});
  for (const [p, q, n] of [[18.2, 21.95, 3], [22.65, 27.4, 4], [28, 30.1, 2], [30.7, 35.45, 3], [36, 40.6, 4]]) fruit(b, decal, S, s(p), s(q), n); post(b, W, [5.68, 14.28, 22.3, 30.4, 35.72].map(g)); wall(b, sub(W, g(40.95), W.len - g(40.95)), 0, 3.05, BUFF);
  // the glazed corner under the gallery and its round column
  const a = at(N2, 22.7, 0), c = at(W, 3.5, 0), K = face(fr(a, c), 0, 3.05, SHOP); live(b, K, 0.12, K.len - 0.12, {door: false, depth: 3}); capDown(b, [a, NW, c], 3.05, WHITE);
  const o = at(N2, N2.len - 0.1, -0.1); strut(b, [o[0], 0, -o[1]], [o[0], 3.06, -o[1]], 0.2, WHITE, 12);
}

/** The low part on the south side and the walls round the court. */
function south(b: BuildingTools) {
  const R: P2[] = [SW, [-15.636, -17.652], [-6.743, -15.644], [-4.226, -15.075], [-4.855, -12.296], [-2.719, -11.814], [-2.65, -12.127], [-0.814, -11.723], [-1.227, -9.913], [-0.662, -9.793], [8.143, -7.859], [8.364, -7.81], [8.761, -9.617], [10.298, -9.279], [26.822, -5.52], [25.708, -0.478]];
  for (let i = 0; i < 3; i++) wall(b, fr(R[i], R[i + 1]), 0, ROOF, i ? BRICK : BUFF);
  for (let i = 3; i < 13; i++) wall(b, fr(R[i], R[i + 1]), 0, DECK, BUFF);
  const A = face(fr(R[13], R[14]), 0, DECK, BUFF), B = face(fr(R[14], R[15]), 0, DECK, BUFF);
  opening(b, B, 2.45, 0.05, 2.1, 2.75, {depth: 0.1, edge: 0.05, frame: FILM, back: SHOP, cols: 2}); for (const t of [3, 6.4]) opening(b, A, A.len - t, 0.05, 1, 2.4, {depth: 0.1, edge: 0.05, frame: FILM, back: SHOP});
  for (const F of [A, B]) { slab(b, F.f, F.len / 2, 2.98, F.len, 0.95, 0.08, WHITE); pillar(b, F, [F === A ? F.len - 0.25 : 0.25], 0.5); } ledgeStrip(b, A.f, A.len / 2 - 0.3, 0, A.len - 0.6, 0.3, 0.05, FILM);
  const p0 = at(E, 0.7, 0), p1: P2 = [13.9, -2.6], p2: P2 = [8.4, 20.7], p3: P2 = [7, 29.3], step = at(E, STEP, 0), c: P2[] = [p3, [-18.1, 23.8], [-16.4, 16], [-13.9, 16.5], [-8.5, -8.1], [-3.5, -7], [-4.855, -12.296], [-4.226, -15.075]];
  const gable = face(fr(p1, p0), DECK, WING, BRICK); slab(b, gable.f, 7, DECK, 0.45, WING - DECK + 0.3, 0.3, GREY); loggia2(b, gable);
  const inner = face(fr(p2, p1), DECK, WING, BRICK); for (let t = 2; t < 23; t += 3.4) win(b, inner, t, t + 1.2, [0, 1, 2]); wall(b, fr(p3, p2), DECK, ROOF, BRICK);
  for (let i = 0; i + 1 < c.length; i++) { const F = face(fr(c[i + 1], c[i]), DECK, ROOF, BRICK); for (let t = 1.6; t + 2 < F.len; t += 3.4) win(b, F, t, t + 1.2, [0, 1, 2, 3]); }
  wall(b, fr(p2, step), WING, ROOF, BRICK); capUp(b, [p0, step, p2, p1], WING, ROOFING);
  capUp(b, [step, NE, at(N1, N1.len, 0), at(N2, 0, 0), NW, SW, R[1], R[2], ...c.slice().reverse(), p2], ROOF, ROOFING); capUp(b, [R[3], ...R.slice(4), p0, p1, p2, ...c.slice(0, -1)], DECK, ROOFING);
  for (const [F, t0, t1, y] of [[E, STEP, E.len - 0.31, ROOF], [E, 0.7, STEP, WING], [N1, 0, N1.len, ROOF], [N2, 0, N2.len, ROOF], [W, 0.31, W.len, ROOF]] as [FR, number, number, number][]) box(b, F, t0, t1, -0.3, 0.07, y - 0.12, y + 0.12, LID);
}
/** Two balconies on the back edge of the south gable. */
function loggia2(b: BuildingTools, F: Face) { for (const k of [1, 2]) { opening(b, F, 1.7, 4.15 + k * 2.78, 0.9, 2.1, {depth: 0.1, edge: 0.08}); balcony(b, F, 0.6, 2.2, 1.1, 4.05 + k * 2.78, {steps: 1, rLeft: 0.4, rRight: 0.4, slab: GREY, slabT: 0.22, railH: 0.95, barSpacing: 0.16}); } }

export function buildSoerabajastraat4(b: BuildingTools, decal: Decal) {
  resetFaces(); east(b, decal); north(b); west(b, decal); south(b); gallery(b); flag(b, decal, N1, 8.4, 3.85, 1.15); flushFaces(b);
}
