import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, geom, opening, pipe, planFrame, resetFaces, strut, sub, wall, type Col, type Face, type FR, type OpenOpts, type P2} from './modern-front-kit';
import {ledgeStrip, poly, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Wolvenstraat 32: BAG pand 0363100012169023. One office block of 1956 (BAG) behind four canal fronts on the Keizersgracht, and brick and stone
 * fronts on the Wolvenstraat, where the Jumbo has the corner.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the quay (1.3 m NAP).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0): the Keizersgracht from the other quay (29 December 2021), the Wolvenstraat from
 * 9 January and 16 June 2025, laid flat on the BAG outline; roofs from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: the rear, its windows and the low hall in the garden; the roof windows over the Wolvenstraat.
 */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
const DARK: Col = 'greyBrick', BROWN: Col = 'brick', UMBER: Col = 'bronze', RED: Col = 'red', WHITE: Col = 'stone', GREY: Col = 'slate', TILE: Col = 'ochre', SLATE: Col = 'pink', FLAT: Col = 'concrete', GREEN: Col = 'green', STEEL: Col = 'copper', JUMBO: Col = 'gold';
const A0: P2 = [-11.153, 37.811], A1: P2 = [-11.7, 26.4], A2: P2 = [-13.644, 9.004], A3: P2 = [-14.843, -8.303], A4: P2 = [-16.42, -33.28], EAST: P2 = [14.863, -35.202];
const F1 = fr(A0, A1), F2 = fr(A1, A2), F3 = fr(A2, A3), F4 = fr(A3, A4), S = fr(A4, EAST), T1 = 0, T2 = 11.45, T3 = 28.9, T4 = 46.3, GUTTER = 0.5;
type Row = [number, number];

/** A window of one front: its frame, and a stone or brick sill under it. */
function win(b: BuildingTools, F: Face, t: number, y0: number, y1: number, w: number, o: OpenOpts, sill: Col = WHITE) {
  opening(b, F, t, y0, w, y1 - y0, {depth: 0.17, edge: 0.1, frame: WHITE, ...o}); slab(b, F.f, t, y0 - 0.09, w + 0.1, 0.09, 0.07, sill);
}
/** One part of the block as a closed body: walls at the sides and rear, a tiled slope behind the front, a flat top. */
function body(b: BuildingTools, F: FR, front: number, foot: number, ridge: number, run: number, tile: Col, c: Col, DEEP = 28) {
  const L = F.len, P = (t: number, o: number, y: number) => { const q = at(F, t, o); return [q[0], y, -q[1]]; }, quad = (p: number[][], k: Col) => b.add(geom([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]]), k);
  quad([P(0, -GUTTER, foot), P(L, -GUTTER, foot), P(L, -run, ridge), P(0, -run, ridge)], tile); quad([P(0, 0, foot), P(L, 0, foot), P(L, -GUTTER, foot), P(0, -GUTTER, foot)], FLAT); if (foot > front) wall(b, F, front, foot, c);
  for (const s of [0, 1]) { const t = s * L, o = [0, -run, -DEEP], a = [P(t, o[0], 0), P(t, o[0], foot), P(t, -GUTTER, foot), P(t, o[1], ridge), P(t, o[2], ridge), P(t, o[2], 0)]; for (let k = 1; k < 5; k++) b.add(geom(s ? [...a[0], ...a[k + 1], ...a[k]] : [...a[0], ...a[k], ...a[k + 1]]), c); }
  capUp(b, [at(F, 0, -run), at(F, L, -run), at(F, L, -DEEP), at(F, 0, -DEEP)], ridge, FLAT);
  const R = face(fr(at(F, L, -DEEP), at(F, 0, -DEEP)), 0, ridge, c), n = Math.floor(L / 3.4); for (let k = 0; k < n; k++) for (const y of [6.2, 9.4, 12.5]) opening(b, R, L * (k + 0.5) / n, y, 1.5, 2.1, {depth: 0.16, edge: 0.1, frame: WHITE});
}
/** Dormer standing on the slope just behind the front. */
function dormer(b: BuildingTools, F: FR, t: number, y0: number, y1: number, w: number, run: number, head: 'arch' | 'crown' | 'pediment', cols = 1, back = -0.25) {
  const D = sub(F, t - w / 2, w, back), X = face(D, y0, y1, WHITE); opening(b, X, w / 2, y0 + 0.14, w - 0.5, y1 - y0 - 0.36, {depth: 0.14, edge: 0.05, frame: WHITE, cols});
  for (const s of [0, 1]) { const o = s ? at(D, w, 0) : at(D, 0, -run), q = s ? at(D, w, -run) : at(D, 0, 0); wall(b, fr(o, q), y0, y1, SLATE); }
  capUp(b, [at(D, 0, 0), at(D, w, 0), at(D, w, -run), at(D, 0, -run)], y1, FLAT); band(b, D, -0.08, w + 0.08, y1 - 0.1, y1 + 0.02, 0.1, WHITE);
  const pts: [number, number][] = head === 'arch' ? Array.from({length: 9}, (_, k): [number, number] => [(w / 2 + 0.06) * Math.cos(k * Math.PI / 8), 0.34 * Math.sin(k * Math.PI / 8)]) : head === 'crown' ? [[-w / 2, 0], [w / 2, 0], [w / 2 - 0.2, 0.2], [0.25, 0.24], [0, 0.34], [-0.25, 0.24], [-w / 2 + 0.2, 0.2]] : [[-w / 2 - 0.12, 0], [w / 2 + 0.12, 0], [0, 0.36]];
  poly(b, D.f, w / 2, y1 + 0.02, pts, 0.2, WHITE, -0.12);
}
/** Stone stoop before a front door: a landing with flights of steps along the wall, iron rails. */
function stoop(b: BuildingTools, F: FR, t0: number, t1: number, y: number, o: number, flights: (-1 | 1)[], under: Col | null) {
  box(b, F, t0, t1, 0, o, 0, y, GREY); if (under) { slab(b, F.f, (t0 + t1) / 2, 0.02, 1.3, y - 0.35, 0.05, under, o); }
  const n = Math.round(y / 0.19), g = 0.27;
  for (const s of flights) {
    const e = s < 0 ? t0 : t1; for (let k = 0; k < n; k++) { const a = e + s * g * k, c = a + s * g; box(b, F, Math.min(a, c), Math.max(a, c), 0, o - 0.08, 0, y - (k + 0.5) * y / n, GREY); }
    const V = (t: number, h: number): [number, number, number] => { const q = at(F, t, o - 0.13); return [q[0], h, -q[1]]; }, end = e + s * g * n; strut(b, V(e, y + 0.92), V(end, 0.92), 0.025, STEEL, 5); for (let k = 0; k <= 4; k++) { const t = e + (end - e) * k / 4, h = y * (1 - k / 4); strut(b, V(t, Math.max(0, h - 0.3)), V(t, h + 0.92), 0.018, STEEL, 4); }
  }
  ledgeStrip(b, F.f, (t0 + t1) / 2, y + 0.92, t1 - t0, 0.05, 0.05, STEEL, o - 0.12); for (let k = 0; k <= 4; k++) ledgeStrip(b, F.f, t0 + 0.03 + (t1 - t0 - 0.06) * k / 4, y, 0.035, 0.92, 0.035, STEEL, o - 0.12);
}
/** Front door in a stone frame. */
function door(b: BuildingTools, F: Face, t: number, y: number, w: number, h: number, c: Col, wide = 0.28) {
  opening(b, F, t, y, w, h, {depth: 0.3, edge: 0.08, frame: c, cols: w > 1.7 ? 2 : 1, bars: [h - 0.7], bar: 0.09}); for (const s of [-1, 1]) slab(b, F.f, t + s * (w + wide) / 2, y, wide, h + wide, 0.12, GREY); slab(b, F.f, t, y + h, w, wide, 0.12, GREY);
}
const plinth = (b: BuildingTools, F: FR, y: number) => { const X = face(F, 0, y, GREY); band(b, F, 0, F.len, y - 0.18, y, 0.07, GREY); return X; };
const cellar = (b: BuildingTools, X: Face, ts: number[], y0: number, y1: number, w: number) => { for (const t of ts) opening(b, X, t, y0, w, y1 - y0, {depth: 0.16, edge: 0.08, frame: WHITE}); };

/** The youngest front: dark brick piers, tall windows, two gabled roof windows and a star in the slope. */
function first(b: BuildingTools) {
  const X = face(F1, 0, 18.5, DARK), o: OpenOpts = {bars: [0.62], bar: 0.09, edge: 0.09}, ts = [1.32, 3.36, 5.38, 7.4, 10.05];
  for (const t of ts) for (const [y0, y1] of [[6.05, 8.6], [9.2, 11.8], [12.4, 14.9], [15.55, 17.95]] as Row[]) win(b, X, t, y0, y1, 1.66, o, DARK);
  for (const t of ts.slice(0, 4)) { win(b, X, t, 2.85, 5.36, 1.66, o, DARK); slab(b, F1.f, t, 5.4, 1.62, 0.52, 0.06, GREY); }
  opening(b, X, 8.74, 2.9, 0.28, 5.7, {depth: 0.15, edge: 0.03, frame: GREY}); opening(b, X, 8.74, 9.2, 0.28, 8.7, {depth: 0.15, edge: 0.03, frame: GREY});
  opening(b, X, 10.05, 2.25, 1.5, 3.1, {depth: 0.5, edge: 0.09, frame: STEEL, bars: [2.2]}); stoop(b, F1, 8.9, 11.3, 2.2, 1.15, [-1], null);
  opening(b, X, 2.2, 0, 3.5, 1.95, {depth: 0.2, edge: 0.08, frame: STEEL, back: STEEL, cols: 5, bar: 0.05}); cellar(b, X, [5.3], 0.6, 2.1, 1.5);
  // the double gable, flush with the wall
  const p: P2[] = [[4.25, 18.5], [8.6, 18.5]], G = face(sub(F1, p[0][0], p[1][0] - p[0][0]), 18.5, 21.6, DARK); for (const t of [5.38, 7.4]) win(b, G, t - 4.25, 18.68, 21.1, 1.66, o, DARK);
  poly(b, G.f, G.len / 2, 21.6, [[-2.175, 0], [2.175, 0], [2.175, 0.3], [1.09, 0.72], [0, 0.35], [-1.09, 0.72], [-2.175, 0.3]], 0.35, DARK, -0.35); band(b, G, 0, G.len, 21.55, 21.68, 0.05, SLATE);
  for (const s of [0, 1]) wall(b, s ? fr(at(G, G.len, 0), at(G, G.len, -2.6)) : fr(at(G, 0, -2.6), at(G, 0, 0)), 18.5, 21.7, SLATE); capUp(b, [at(G, 0, 0), at(G, G.len, 0), at(G, G.len, -2.6), at(G, 0, -2.6)], 21.72, FLAT);
  const star = (r: number, q: number) => Array.from({length: 12}, (_, i): [number, number] => { const a = i * Math.PI / 6, k = i % 2 ? q : r; return [k * Math.cos(a), k * Math.sin(a)]; }), D = sub(F1, 10.05, 1, -0.32); poly(b, D.f, 0, 19.65, star(0.82, 0.71), 0.5, WHITE, -0.4); poly(b, D.f, 0, 19.65, star(0.6, 0.52), 0.05, STEEL, 0.11);
  body(b, F1, 18.5, 18.5, 21.75, 2.1, SLATE, DARK);
}

/** Brown brick under a white cornice, a red tiled roof with five arched roof windows. */
function second(b: BuildingTools) {
  const g = (t: number) => t - T2, X = face(F2, 2.05, 15.2, BROWN), B = plinth(b, F2, 2.05), o: OpenOpts = {colsAt: [0.36, 1.14], bar: 0.07, edge: 0.07}, ts = [13.7, 15.65, 17.65, 20.4, 23.1, 25.1, 27.05];
  for (const t of ts) { for (const [y0, y1] of [[6.2, 8.45], [9.35, 11.7]] as Row[]) win(b, X, g(t), y0, y1, 1.5, o, GREY); win(b, X, g(t), 12.55, 14.45, 1.5, {...o, bars: [0.95]}, GREY); if (t !== 20.4) { win(b, X, g(t), 2.4, 5.1, 1.5, o, GREY); cellar(b, B, [g(t)], 0.35, 1.6, 1.4); } }
  opening(b, X, g(20.35), 2.05, 2.45, 3, {depth: 0.45, edge: 0.1, frame: STEEL, cols: 2, bars: [2.1]}); opening(b, B, g(20.35), 0.55, 2.45, 1.5, {depth: 0.45, edge: 0, back: STEEL, reveal: GREY}); for (const s of [-1, 1]) slab(b, F2.f, g(20.35) + s * 1.38, 0.55, 0.3, 4.8, 0.14, GREY); slab(b, F2.f, g(20.35), 5.05, 3.06, 0.32, 0.16, GREY);
  for (let k = 0; k < 3; k++) box(b, F2, g(18.7) - k * 0.28, g(22) + k * 0.28, 0, 0.9 + k * 0.28, 0, 0.55 - k * 0.18, GREY); for (const t of [18.45, 22.25]) { slab(b, F2.f, g(t), 3.3, 0.16, 0.34, 0.16, WHITE, 0.05); }
  box(b, F2, 0, F2.len, 0, 0.42, 15.55, 16, WHITE); box(b, F2, 0, F2.len, 0, 0.24, 15.2, 15.55, WHITE); for (const t of [0.35, F2.len - 0.3]) pipe(b, F2, t, 2.1, 15.2, GREY);
  { const q = at(F2, g(20.4), 0.12), r = at(F2, g(20.4), 1.1); strut(b, [q[0], 8.75, -q[1]], [r[0], 14.6, -r[1]], 0.05, WHITE, 6); }
  for (const t of [14.35, 16.85, 23.95, 26.5]) dormer(b, F2, g(t), 15.95, 17.55, 1.45, 1.6, 'arch'); dormer(b, F2, g(20.4), 15.95, 17.9, 2, 1.8, 'arch', 2); body(b, F2, 15.2, 15.95, 21.6, 4.6, TILE, BROWN, 26.6);
}

/** The grandest front: a double stoop, a stone door case with a gilded crest, a deep white cornice. */
function third(b: BuildingTools) {
  const g = (t: number) => t - T3, X = face(F3, 2.35, 14.75, UMBER), B = plinth(b, F3, 2.35), ts = [31.05, 33.35, 35.45, 37.5, 39.65, 41.65, 44];
  for (const t of ts) { const o: OpenOpts = {edge: 0.14}, m: OpenOpts = {edge: 0.13, cols: 2, bar: 0.08}; win(b, X, g(t), 6.3, 8.55, 1.5, o, GREY); win(b, X, g(t), 9.5, 11.7, 1.5, {...m, bars: [1.3]}, GREY); win(b, X, g(t), 12.6, 14.2, 1.5, {...m, bars: [0.8]}, GREY); if (t !== 37.5) { win(b, X, g(t), 2.55, 5.35, 1.5, o, GREY); if (t !== 39.65 && t !== 35.45) cellar(b, B, [g(t)], 0.75, 1.9, 1.2); } }
  door(b, X, g(37.5), 2.38, 1.3, 2.75, GREEN, 0.3); slab(b, F3.f, g(37.5), 5.45, 1.9, 0.75, 0.16, WHITE); for (const s of [-1, 1]) slab(b, F3.f, g(37.5) + s * 0.92, 6.2, 0.2, 2.4, 0.12, WHITE); slab(b, F3.f, g(37.5), 8.6, 2.1, 0.2, 0.2, WHITE); poly(b, F3.f, g(37.5), 8.8, [[-0.55, 0], [0.55, 0], [0.4, 0.22], [0.12, 0.3], [0, 0.42], [-0.12, 0.3], [-0.4, 0.22]], 0.12, JUMBO, 0.02);
  stoop(b, F3, g(36.35), g(38.65), 2.35, 1.25, [-1, 1], GREEN); for (const t of [36.3, 38.7]) slab(b, F3.f, g(t), 4.7, 0.16, 0.34, 0.16, WHITE, 0.03);
  box(b, F3, 0, F3.len, 0, 0.2, 14.75, 15.2, WHITE); box(b, F3, 0, F3.len, 0, 0.32, 15.2, 15.62, WHITE); box(b, F3, 0, F3.len, 0, 0.52, 15.62, 16.05, WHITE);
  for (const t of [31.1, 37.55, 44]) dormer(b, F3, g(t), 16, 17.75, 1.75, 1.7, 'crown', 2); for (const t of [33.3, 35.35, 39.65, 41.7]) box(b, F3, g(t) - 0.6, g(t) + 0.6, -0.75, -0.25, 16, 16.72, WHITE);
  const oval = (r: number) => Array.from({length: 12}, (_, i): [number, number] => [r * 0.72 * Math.cos(i * Math.PI / 6), r * Math.sin(i * Math.PI / 6)]); for (const t of [33.1, 35.5, 39.85, 41.9]) { const D = sub(F3, g(t), 1, -1.35); poly(b, D.f, 0, 18.75, oval(0.52), 1, GREY, -0.98); poly(b, D.f, 0, 18.75, oval(0.36), 0.05, 'glass', 0.03); }
  body(b, F3, 14.75, 16.05, 22.2, 4.5, SLATE, UMBER);
}

const LINE: Row[] = [[2.35, 4.95], [6.2, 8.2], [9.3, 11.4], [12.45, 14.55]], SIDE: OpenOpts = {colsAt: [0.27, 1.13], bar: 0.09, edge: 0.09}, EAVE = 15.35, TOP = 19, CUT = 13.3, IN = 3.3;
/** Red brick round the corner of the Wolvenstraat, a hipped slate roof. */
function fourth(b: BuildingTools) {
  const g = (t: number) => t - T4, X = face(F4, 2.1, EAVE, RED), B = plinth(b, F4, 2.1);
  for (const t of [48.2, 50.2, 52.15, 59.1, 61.05, 63, 65.45, 67.55, 69.4]) { for (const [y0, y1] of LINE) win(b, X, g(t), y0, y1, 1.4, SIDE, GREY); if (t !== 52.15) cellar(b, B, [g(t)], 0.45, 1.65, 1.25); }
  for (const [y0, y1] of [[6.3, 7.85], [9.45, 11.1], [12.55, 14.2]] as Row[]) win(b, X, g(55.55), y0, y1, 1.02, {edge: 0.12}, GREY);
  door(b, X, g(55.55), 2.12, 1.35, 2.5, GREEN); slab(b, F4.f, g(55.55), 5.08, 1.35, 0.6, 0.08, WHITE); for (const s of [-0.34, 0.34]) slab(b, F4.f, g(55.55) + s, 5.2, 0.4, 0.36, 0.05, GREY, 0.08); for (const t of [54.45, 56.65]) slab(b, F4.f, g(t), 4.85, 0.16, 0.3, 0.16, WHITE, 0.03);
  stoop(b, F4, g(54.05), g(57.05), 2.1, 1.25, [-1, 1], GREEN); pipe(b, F4, 0.2, 2.15, EAVE, GREY); { const q = at(F4, g(55.55), 0.1), r = at(F4, g(55.55), 1); strut(b, [q[0], 11.5, -q[1]], [r[0], 15.8, -r[1]], 0.05, WHITE, 6); }
  // the corner on the Wolvenstraat: Jumbo behind steel frames
  const HEAD = 4.72, Y = face(sub(S, 0, CUT), HEAD, EAVE, RED), shops: Row[] = [[0.95, 4.8], [7.5, 11.35]]; for (const t of [1.85, 3.98, 8.4, 10.5]) for (const [y0, y1] of LINE.slice(1)) win(b, Y, t, y0, y1, 1.42, SIDE, GREY);
  for (const [p, q] of [[0, shops[0][0]], [shops[0][1], shops[1][0]], [shops[1][1], CUT]]) { plinth(b, sub(S, p, q - p), 2.1); face(sub(S, p, q - p), 2.1, HEAD, RED); }
  for (const [i, [t0, t1]] of shops.entries()) { const w = t1 - t0, Z = face(sub(S, t0, w), 0, HEAD, STEEL); faceRetailBay(b, Z, 0.12, w - 0.12, [0.06, 2.85], {front: 'jumbo', paint: '#3d4245', signs: {}, ...(i ? {door: false} : {})}); opening(b, Z, w / 2, 2.98, w - 0.24, 1.55, {depth: 0.2, edge: 0.06, frame: STEEL, cols: 2, bar: 0.1}); for (const y of [2.86, HEAD - 0.16]) slab(b, Z.f, w / 2, y, w, 0.12, 0.09, STEEL); for (const s of [0.06, w - 0.06]) slab(b, Z.f, s, 0, 0.12, HEAD - 0.2, 0.09, STEEL); }
  storeSign(decalOf!, 'jumbo', '#f6c71a', S.f, 2.88, 3.72, 2.5, 0.02, 0.12);
  // hipped roof
  const V = (p: P2, y: number) => [p[0], y, -p[1]], quad = (p: number[][], c: Col) => b.add(geom([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]]), c), i0 = at(F4, 0, -IN), i1 = at(F4, F4.len - IN, -IN), i2 = at(S, CUT, -IN), e = at(S, CUT, 0), y0 = EAVE + 0.35;
  const g0 = at(F4, 0, -GUTTER), g1 = at(F4, F4.len - GUTTER, -GUTTER), g2 = at(S, CUT, -GUTTER), r = at(S, CUT, -25.6);
  quad([V(g0, y0), V(g1, y0), V(i1, TOP), V(i0, TOP)], SLATE); quad([V(g1, y0), V(g2, y0), V(i2, TOP), V(i1, TOP)], SLATE); quad([V(A3, y0), V(A4, y0), V(g1, y0), V(g0, y0)], FLAT); quad([V(A4, y0), V(e, y0), V(g2, y0), V(g1, y0)], FLAT); capUp(b, [i0, i1, i2, r], TOP, FLAT);
  box(b, F4, 0, F4.len + 0.3, 0, 0.3, EAVE, y0, GREY); box(b, S, -0.3, CUT, 0, 0.3, EAVE, y0, GREY); b.add(geom([...V(e, 0), ...V(r, 0), ...V(r, TOP), ...V(e, 0), ...V(r, TOP), ...V(i2, TOP), ...V(e, 0), ...V(i2, TOP), ...V(g2, y0), ...V(e, 0), ...V(g2, y0), ...V(e, y0)]), RED);
  const side = [V(A3, 0), V(A3, y0), V(g0, y0), V(i0, TOP), V(r, TOP), V(r, 0)]; for (let k = 1; k < 5; k++) b.add(geom([...side[0], ...side[k], ...side[k + 1]]), RED);
  for (const t of [50.2, 61.05, 64.1, 67.4]) dormer(b, F4, g(t), y0 - 0.05, 17.2, 1.55, 1.4, 'pediment', 1, -0.1); for (const t of [2.9, 9.45]) dormer(b, S, t, y0 - 0.05, 17.2, 1.55, 1.4, 'pediment', 1, -0.1);
  // the yellow box on the corner
  box(b, F4, F4.len - 0.42, F4.len - 0.28, 0.12, 1.02, 2.75, 3.65, JUMBO); for (const s of [0, 1]) { const D = s ? fr(at(F4, F4.len - 0.28, 1.02), at(F4, F4.len - 0.28, 0.12)) : fr(at(F4, F4.len - 0.42, 0.12), at(F4, F4.len - 0.42, 1.02)); storeSign(decalOf!, 'jumbo', '#26282b', D.f, 0.45, 3.2, 0.74, 0.002, 0.03); }
}

/** The rest of the Wolvenstraat: strips of grey stone between two low brick fronts with a roof window each. */
function lane(b: BuildingTools) {
  const E = S.len, LOWS = 11.8, stone: Row[] = [[CUT, 16.7], [28.3, E]], bricks: Row[] = [[16.7, 22.4], [22.4, 28.3]];
  for (const [p, q] of stone) { const F = sub(S, p, q - p, -0.06), X = face(F, 0, 12.1, GREY), m = p === CUT ? 14.95 - p : 29.7 - p; for (const [y0, y1] of [[2.7, 4.35], [5.9, 7.3], [9.2, 10.5]] as Row[]) opening(b, X, m, y0, 1.02, y1 - y0, {depth: 0.2, edge: 0.1, frame: WHITE}); for (let k = 0; k < 5; k++) opening(b, X, (q - p) * (k + 0.5) / 5, 11.2, 0.26, 0.5, {depth: 0.15, edge: 0, back: STEEL}); if (p > 20) opening(b, X, m, 0, 1.6, 1.85, {depth: 0.25, edge: 0.08, frame: GREEN, back: GREEN, cols: 2}); band(b, F, 0, F.len, 12, 12.14, 0.05, GREY); }
  for (const [p, q] of bricks) {
    const F = sub(S, p, q - p), X = face(F, 2, LOWS, RED), B = plinth(b, F, 2), c = p < 20 ? [18.5, 20.6] : [24.35, 26.35]; for (const t of c) { win(b, X, t - p, 2.12, 4.5, 1.42, {...SIDE, barCol: GREEN}, GREY); win(b, X, t - p, 5.7, 7.6, 1.42, SIDE, GREY); win(b, X, t - p, 8.8, 10.7, 1.42, SIDE, GREY); cellar(b, B, [t - p], 0.5, 1.6, 1.3); }
    const m = (c[0] + c[1]) / 2; box(b, S, p, q, 0, 0.22, LOWS, LOWS + 0.22, GREY); dormer(b, S, m, LOWS + 0.15, 14, 1.9, 1.9, 'pediment', 2, -0.15); for (const t of p < 20 ? [22.15] : []) slab(b, S.f, t, 3.25, 1.05, 0.34, 0.08, WHITE);
  }
  slab(b, S.f, 12.35, 3.3, 1, 0.34, 0.08, WHITE);
  const K = (p: P2, y: number) => [p[0], y, -p[1]], y1 = 15.2, a = at(S, CUT, -0.06), c = at(S, E, -0.06), a3 = at(S, CUT, -3), c3 = at(S, E, -3), a9 = at(S, CUT, -9), c9 = at(S, E, -9), z = LOWS + 0.2, ag = at(S, CUT, -GUTTER), cg = at(S, E, -GUTTER); b.add(geom([...K(ag, z), ...K(cg, z), ...K(c3, y1), ...K(ag, z), ...K(c3, y1), ...K(a3, y1)]), SLATE); capUp(b, [a, c, cg, ag], z, FLAT); capUp(b, [a3, c3, c9, a9], y1, FLAT);
  b.add(geom([...K(c, 0), ...K(c9, 0), ...K(c9, y1), ...K(c, 0), ...K(c9, y1), ...K(c3, y1), ...K(c, 0), ...K(c3, y1), ...K(cg, z), ...K(c, 0), ...K(cg, z), ...K(c, z)]), RED);
  // the middle of the block behind it, and the low hall in the garden
  const h: P2[] = [a9, at(S, 26.5, -9), at(S, 26.5, -25.6), at(S, CUT, -25.6)]; h.forEach((p, i) => { const q = h[(i + 1) % 4]; if (i === 1) { const R = face(fr(p, q), 0, TOP, RED); for (let k = 0; k < 4; k++) for (const y of [6.2, 9.3, 12.45, 15.9]) opening(b, R, R.len * (k + 0.5) / 4, y, 1.5, 2, {depth: 0.16, edge: 0.1, frame: WHITE}); } else wall(b, fr(p, q), i === 0 ? 0 : 0, TOP, RED); }); capUp(b, h, TOP, FLAT); wall(b, fr(c9, a9), 0, y1, RED);
  const hall: P2[] = [[16.995, -9.435], [33.911, -10.554], [35.021, 6.238], [18.105, 7.356]]; hall.forEach((p, i) => wall(b, fr(p, hall[(i + 1) % 4]), 0, 2.3, GREY)); capUp(b, hall, 2.3, FLAT);
  const link: P2[] = [[10.5, -4], [17.4, -3.965], [17.6, 0], [10.5, 0]]; link.forEach((p, i) => wall(b, fr(p, link[(i + 1) % 4]), 0, 2.9, GREY)); capUp(b, link, 2.9, FLAT);
}

let decalOf: Decal | null = null;
export function buildWolvenstraat32(b: BuildingTools, decal: Decal) { resetFaces(); decalOf = decal; void T1; first(b); second(b); third(b); fourth(b); lane(b); flushFaces(b); }
