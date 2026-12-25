import type {BuildingTools} from './cultural-builders';
import {band, fabricAwning, face, flushFaces, geom, opening, pipe, planFrame, resetFaces, strut, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Haarlemmerdijk 1: BAG pand 0363100012165204 (1967). Brown brick flats over the Albert Heijn and Kaasland, on the corner of the dike, with a
 * grey concrete and glass floor along the Korte Prinsengracht and a white frame of balconies at the back street.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement of the Haarlemmerdijk
 * (1.0 m NAP); the side street falls about 1.4 m to the back.
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0): the dike on 11 December 2024 and 3 July 2025, the side street on 21 November 2024 and
 * 3 July 2025, the back street on 3 July 2025, laid flat on the BAG outline; roofs from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: the walls and windows round the inner court, the upper floor set back behind the white frame.
 */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
const BRICK: Col = 'brick', WHITE: Col = 'stone', TEAL: Col = 'green', GREY: Col = 'slate', DARK: Col = 'copper', PALE: Col = 'pink', RED: Col = 'red', ORANGE: Col = 'ochre', SHOP: Col = 'blue', YELLOW: Col = 'gold', FLAT: Col = 'concrete';
const E0: P2 = [17.601, 4.328], N1: P2 = [-1.876, 22.335], S0: P2 = [-27.429, -5.121], S1: P2 = [-1.429, -28.742];
const N = fr(E0, N1), E = fr(S1, E0), S = fr(S0, S1), LOW = -1.65, EDGE = 4.4, TOP = 14.95, SPLIT = 23.72, LOWTOP = 11.95;
const SILL = [5.3, 8.52, 11.74];

/** A two-light window, a low light under it: white outer frame, sea-green sashes. */
const twin = (b: BuildingTools, X: Face, t: number, y: number, w = 1.52) => { opening(b, X, t, y, w, 2.05, {depth: 0.17, edge: 0.09, frame: WHITE, colsAt: [w / 2], bars: [0.46], bar: 0.08, barCol: TEAL}); ledge(b, X, t, y, w); };
/** One big pane over a low one. */
const single = (b: BuildingTools, X: Face, t: number, y: number, w = 1.62) => { opening(b, X, t, y, w, 2.05, {depth: 0.17, edge: 0.09, frame: WHITE, bars: [0.62], bar: 0.16, barCol: WHITE}); ledge(b, X, t, y, w); };
const ledge = (b: BuildingTools, X: Face, t: number, y: number, w: number) => slab(b, X.f, t, y - 0.12, w + 0.12, 0.12, 0.09, DARK);
/** White balustrade before a window door. */
function rail(b: BuildingTools, F: FR, t: number, y: number, w: number, h: number, c: Col, out = 0.02, step = 0.17) { for (const q of [0, h - 0.04]) ledgeStrip(b, F.f, t, y + q, w, 0.045, 0.05, c, out); const n = Math.round(w / step); for (let k = 0; k <= n; k++) ledgeStrip(b, F.f, t - w / 2 + 0.02 + (w - 0.04) * k / n, y + 0.04, 0.03, h - 0.08, 0.03, c, out); }
/** Double window doors behind a balustrade; `open`: the deep balcony of the corner flat. */
function doors(b: BuildingTools, X: Face, t: number, y: number, open = false, w = 1.5) {
  const y0 = y - 0.36; opening(b, X, t, y0, w, 2.42, open ? {depth: 1.3, edge: 0, reveal: WHITE, back: 'glass'} : {depth: 0.17, edge: 0.09, frame: WHITE, cols: 2, bars: [2.0], bar: 0.14, barCol: TEAL}); ledge(b, X, t, y0, w); rail(b, X, t, y0 + 0.05, w - 0.04, 1, WHITE, -0.07);
}
/** Roof edge: dark coping and a white balustrade. */
function edge(b: BuildingTools, F: FR, t0: number, t1: number, y: number) { band(b, F, t0, t1, y - 0.1, y + 0.02, 0.06, DARK); rail(b, sub(F, t0, t1 - t0, -0.25), (t1 - t0) / 2, y, t1 - t0 - 0.1, 0.72, WHITE, 0, 0.42); }
/** Flagpole leaning out over the roof edge. */
function pole(b: BuildingTools, F: FR, t: number) { const p = at(F, t, 0.05), q = at(F, t, 0.95); strut(b, [p[0], 14.15, -p[1]], [q[0], 16.9, -q[1]], 0.05, WHITE, 6); }
/** Grey concrete pier through the ground floor. */
const pier = (b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1 = EDGE - 0.28) => box(b, F, t0, t1, 0, 0.14, y0, y1, GREY);

function dike(b: BuildingTools, decal: Decal) {
  const L = N.len, X = face(N, EDGE, TOP, BRICK);
  for (const t of [6.2, 8.25, 10.65, 14.7, 16.75, 19.1, 23.1, 25.15]) for (const y of SILL) twin(b, X, t, y); for (const t of [4.18, 12.65, 21.15]) for (const [k, y] of SILL.entries()) doors(b, X, t, y, t < 5 && k < 2);
  slab(b, N.f, 1.38, 5.25, 1.02, 0.52, 0.05, WHITE); slab(b, N.f, 1.38, 5.32, 0.88, 0.38, 0.03, PALE, 0.05); slab(b, N.f, 0.72, 4.56, 0.62, 0.24, 0.04, DARK); slab(b, N.f, 1.42, 4.6, 0.72, 0.13, 0.04, DARK); for (const t of [4.1, 12.6, 21.1]) pole(b, N, t); edge(b, N, 0, L, TOP); pipe(b, N, 9.48, EDGE, 10.4, WHITE);
  const G = face(N, 0, EDGE, GREY); box(b, N, -0.1, L, 0, 0.2, EDGE - 0.28, EDGE, GREY); for (const [p, q] of [[0, 0.72], [9.18, 9.76], [17.6, 18.28], [26.05, L]]) pier(b, N, p, q, 0);
  // Kaasland: cream fascia, yellow awning with a green valance, green shopfront
  slab(b, N.f, 4.95, 3.22, 8.46, 0.9, 0.05, 'sandstone'); storeSign(decal, 'kaasland', '#1d7a4b', N.f, 5.1, 3.55, 2.1, 0.05, 0.06);
  faceRetailBay(b, G, 0.82, 9.08, [0.45, 3.1], {front: 'cheese', paint: '#1f6b46', signs: {}}); slab(b, N.f, 4.95, 2.42, 8.3, 0.1, 0.05, SHOP); for (const t of [0.8, 3.05, 5.55, 7.0, 9.1]) slab(b, N.f, t, 0.02, 0.11, 3.1, 0.06, SHOP); slab(b, N.f, 4.95, 0.02, 8.3, 0.4, 0.04, SHOP);
  awning(b, N, 0.78, 8.35); words(decal, N, [['fromage', 1.75, 1.35], ['cheese', 3.9, 1.15], ['belegde-broodjes', 6.05, 2.3], ['kase', 8.2, 0.8]]);
  // Albert Heijn: a long window, then the entrance beside the window with the logo
  slab(b, N.f, 13.68, 3.1, 7.8, 1.02, 0.05, WHITE); slab(b, N.f, 22.16, 3.14, 7.7, 0.98, 0.05, WHITE); storeSign(decal, 'albert-heijn', '#9aa3ab', N.f, 20.3, 3.42, 2.75, 0.05, 0.12);
  faceRetailBay(b, G, 9.86, 17.5, [0.45, 3.05], {front: 'ah', paint: '#3b3f42', signs: {}, door: false}); faceRetailBay(b, G, 18.38, 23.95, [0.06, 3.05], {front: 'ah', paint: '#3b3f42', signs: {}}); slab(b, N.f, 13.68, 0, 7.7, 0.43, 0.04, DARK); for (const t of [9.84, 11.35, 12.9, 14.45, 16, 17.52]) slab(b, N.f, t, 0.43, 0.07, 2.65, 0.05, DARK); slab(b, N.f, 20.88, 0.02, 0.1, 3.05, 0.06, DARK);
  slab(b, N.f, 22.95, 1.25, 0.9, 0.85, 0.03, 'canopyGlass', 0.11); storeSign(decal, 'ah', '#ffffff', N.f, 22.95, 1.44, 0.55, 0.145, 0.02);
  opening(b, G, 25.05, 0.04, 1.6, 2.3, {depth: 0.3, edge: 0.08, frame: WHITE, back: RED, cols: 2, bar: 0.1}); opening(b, G, 25.05, 2.42, 1.6, 0.6, {depth: 0.3, edge: 0.08, frame: DARK});
}
function awning(b: BuildingTools, F: FR, t0: number, w: number) { fabricAwning(b, F, t0, w, 3.2, 1.35, 0.42, YELLOW, WHITE); const V = sub(F, t0, w, 1.36); slab(b, V.f, w / 2, 2.45, w, 0.33, 0.03, SHOP); }
/** White words on the green valance. */
const words = (decal: Decal, F: FR, list: [Parameters<typeof storeSign>[1], number, number][]) => { for (const [k, t, w] of list) storeSign(decal, k, '#f6f3df', F.f, t, 2.52, w, 1.4, 0.012); };

/** One bay of the glazed floor over the garages: two panes, a white rail, two dark panels. */
function clear(b: BuildingTools, X: Face, F: FR, t0: number, t1: number, y = 2.72) {
  const m = (t0 + t1) / 2, w = t1 - t0, h = w / 2; for (const s of [-1, 1]) { opening(b, X, m + s * h / 2, y, h - 0.06, 1.4, {depth: 0.15, edge: 0.06, frame: s > 0 ? RED : WHITE}); slab(b, F.f, m + s * h / 2, y - 0.86, h - 0.12, 0.62, 0.04, DARK); }
  slab(b, F.f, m, y - 0.19, w, 0.13, 0.08, WHITE); slab(b, F.f, m, y - 0.93, w, 0.07, 0.08, WHITE); slab(b, F.f, m, y - 0.86, 0.09, 2.3, 0.06, WHITE);
}

function side(b: BuildingTools, decal: Decal) {
  const L = E.len, X = face(E, EDGE, TOP, BRICK), G = face(E, LOW, EDGE, GREY), g = (t: number) => -1.4 * (1 - t / L);
  for (const y of SILL) { for (const t of [1.32, 3.38, 5.42, 7.46]) single(b, X, t, y); for (const t of [9.5, 11.55, 16.0, 24.45, 32.9]) doors(b, X, t, y); for (const t of [13.95, 18.0, 19.98, 22.5, 26.5, 28.42, 30.88, 34.88, 36.92]) twin(b, X, t, y, 1.46); }
  box(b, E, 0, L, 0, 0.2, EDGE - 0.28, EDGE, GREY); for (const t of [0.17, 4.4, 8.5, 12.7, 16.9, 21.2, 25.5, 29.75, 33.92, L - 0.17]) { pier(b, E, t - 0.17, t + 0.17, LOW); if (t > 1 && t < 26) slab(b, E.f, t, 3.0, 0.07, 1.1, 0.05, WHITE, 0.14); }
  for (const [t0, t1] of [[0.4, 4.18], [4.62, 8.28], [8.72, 12.48], [12.92, 16.68], [17.12, 20.98], [21.42, 25.28]]) { clear(b, G, E, t0, t1); slab(b, E.f, (t0 + t1) / 2, 1.42, t1 - t0, 0.2, 0.06, GREY); }
  // the garage floor: white panels, the flats' red doors, a roller door
  for (const [t0, t1] of [[0.45, 4.15], [4.66, 8.25], [17.2, 20.9]]) { opening(b, G, (t0 + t1) / 2, 0.55, t1 - t0, 0.75, {depth: 0.15, edge: 0.07, frame: WHITE, cols: 2}); slab(b, E.f, (t0 + t1) / 2, g(t1), t1 - t0, 0.45 - g(t1), 0.05, WHITE); }
  opening(b, G, 9.5, g(8.7) + 0.05, 1.5, 2.3, {depth: 0.2, edge: 0.07, frame: WHITE, back: 'glass'}); for (const [t, w] of [[11.45, 1.95], [22.45, 1.65]]) opening(b, G, t, g(t) + 0.12, w, 2.05, {depth: 0.2, edge: 0.07, frame: WHITE, back: RED, cols: 2, bar: 0.1});
  opening(b, G, 13.95, g(13.9) + 0.1, 1.6, 1.95, {depth: 0.25, edge: 0.08, frame: WHITE, back: GREY, rows: 6, bar: 0.03}); slab(b, E.f, 15.8, g(15.8) + 0.6, 0.55, 0.65, 0.2, GREY); opening(b, G, 24.4, 0.1, 1.55, 1.1, {depth: 0.15, edge: 0.07, frame: WHITE});
  slab(b, E.f, 16.72, 2.1, 0.12, 0.72, 0.5, 'canopyGlass', 0.16);
  // the office with its steps
  opening(b, G, 26.72, 2.02, 1.75, 1.95, {depth: 0.15, edge: 0.08, frame: WHITE}); slab(b, E.f, 26.72, 1.05, 1.75, 0.8, 0.04, DARK); opening(b, G, 28.4, 1.52, 1.1, 2.4, {depth: 0.2, edge: 0.08, frame: WHITE, back: RED, bars: [1.95]}); storeSign(decal, 'lemon-scented-tea', '#f3f3ee', E.f, 26.72, 3.3, 1.45, -0.03, 0.02);
  { const top = 1.48, d = 1.15; box(b, E, 27.65, 29.5, 0.14, d, g(28), top, FLAT); for (let k = 0; k < 9; k++) box(b, E, 27.65 - 0.26 * (k + 1), 27.65 - 0.26 * k, 0.14, d, LOW, top - 0.2 * (k + 1), FLAT); const V = (t: number, y: number): [number, number, number] => { const q = at(E, t, d - 0.05); return [q[0], y, -q[1]]; }; for (const h of [0.5, 0.95]) { strut(b, V(27.65, top + h), V(25.3, g(25) + h), 0.022, DARK, 5); strut(b, V(27.65, top + h), V(29.48, top + h), 0.022, DARK, 5); } for (const [t, y] of [[25.3, g(25)], [26.5, 0.55], [27.65, top], [29.48, top]]) strut(b, V(t, y), V(t, y + 0.95), 0.022, DARK, 5); }
  opening(b, G, 30.75, 2.05, 1.5, 1.2, {depth: 0.15, edge: 0.07, frame: WHITE}); opening(b, G, 30.95, g(31) + 0.08, 1.55, 1.95, {depth: 0.2, edge: 0.07, frame: WHITE, back: RED, cols: 2, bar: 0.1}); opening(b, G, 32.85, 0.1, 1.7, 2.75, {depth: 0.15, edge: 0.1, frame: SHOP, back: 'glass', bars: [2.25], bar: 0.1}); for (const [t, y] of [[2.2, 1.72], [36.4, 4.6]]) slab(b, E.f, t, y, 0.95, 0.18, 0.05, DARK, y > 4 ? 0 : 0.06);
  // Kaasland round the corner
  slab(b, E.f, 36.02, 3.22, 3.7, 0.9, 0.05, 'sandstone'); faceRetailBay(b, G, 34.18, L - 0.36, [0.5, 3.1], {front: 'cheese', paint: '#1f6b46', signs: {}, door: false, depth: 0.7}); slab(b, E.f, 36, 0, 3.6, 0.48, 0.05, SHOP); for (const t of [34.15, 36.05, L - 0.36]) slab(b, E.f, t, 0.48, 0.1, 2.64, 0.06, SHOP); awning(b, E, 34.1, 3.75); words(decal, E, [['kaasland', 36, 1.35]]);
  for (const [p, q] of [[0, 12.72], [17.16, 21.3], [25.92, 29.7], [34.12, L]]) edge(b, E, p, q, TOP); attic(b);
}

/** The set back roof flats, and the three framed windows that come forward to the wall. */
function attic(b: BuildingTools) {
  const H = 17.85, Z = 18.55; const A = sub(E, 12.8, 21.35, -2.9), X = face(A, TOP, H, WHITE); for (const t of [6.4, 15]) opening(b, X, t, TOP + 0.35, 3, 2, {depth: 0.17, edge: 0.09, frame: WHITE, cols: 3, barCol: TEAL});
  const r = [at(A, 0, 0), at(A, A.len, 0), at(A, A.len, -6.1), at(A, 0, -6.1)]; for (const i of [1, 2, 3]) wall(b, fr(r[i], r[(i + 1) % 4]), TOP, H, BRICK); capUp(b, r, H, FLAT);
  for (const [t0, t1] of [[12.74, 17.14], [21.32, 25.9], [29.72, 34.1]]) {
    const F = sub(E, t0, t1 - t0), W = F.len, D = -3.6; for (const [p, q] of [[0, 0.36], [W - 0.36, W]]) { box(b, F, p, q, D, 0, TOP, Z, BRICK); } box(b, F, 0.36, W - 0.36, D, 0.12, Z - 0.42, Z, WHITE);
    const Y = face(sub(F, 0.05, W - 0.1, -0.3), TOP, Z - 0.05, WHITE), w = W - 0.72, d = 0.31; opening(b, Y, d + w * 0.29, TOP + 0.55, w * 0.48, 2.25, {depth: 0.15, edge: 0.07, frame: WHITE, barCol: TEAL}); opening(b, Y, d + w * 0.79, TOP + 0.12, w * 0.36, 2.83, {depth: 0.15, edge: 0.07, frame: WHITE, cols: 2, bars: [2.1], barCol: TEAL}); rail(b, F, 0.36 + w * 0.79, TOP + 0.05, w * 0.38, 0.95, WHITE, -0.12); slab(b, F.f, W / 2, TOP - 0.02, W - 0.72, 0.1, 0.06, DARK, -0.05); pole(b, sub(F, 0, W), W * 0.72);
  }
}

function back(b: BuildingTools) {
  // brick end with four windows a floor over the grey floor
  const R = sub(S, SPLIT, S.len - SPLIT), X = face(R, EDGE, TOP, BRICK), G = face(R, LOW, EDGE, GREY); for (const t of [24.88, 26.78, 28.58, 30.45]) for (const y of SILL) single(b, X, t - SPLIT, y, 1.42); edge(b, R, 0, R.len, TOP); box(b, R, 0, R.len, 0, 0.2, EDGE - 0.28, EDGE, GREY);
  for (const [t0, t1] of [[24.05, 27.7], [28.05, 31.4], [31.8, 34.85]]) clear(b, G, R, t0 - SPLIT, t1 - SPLIT, 2.72); for (const t of [23.9, 27.88, 31.6, 35]) pier(b, R, t - SPLIT - 0.15, Math.min(R.len, t - SPLIT + 0.15), LOW);
  for (const [t, w, c] of [[24.95, 1.6, DARK], [26.8, 1.6, GREY], [29.7, 3.1, DARK]] as [number, number, Col][]) opening(b, G, t - SPLIT, -1.45, w, 2.5, {depth: 0.15, edge: 0.07, frame: GREY, back: c, rows: c === DARK ? 9 : 1, bar: 0.04}); opening(b, G, 33.3 - SPLIT, 0.35, 2.9, 0.75, {depth: 0.15, edge: 0.07, frame: WHITE, cols: 2}); slab(b, R.f, 33.3 - SPLIT, LOW, 2.9, 1.9, 0.05, WHITE);
  // the white frame: two glass stairs' bays and four stacks of balconies
  const posts = [0.21, 4.32, 8.2, 12.1, 16, 19.95, 23.58], F = sub(S, 0, SPLIT); for (const t of posts) box(b, F, t - 0.15, t + 0.13, -1.75, 0.14, LOW, LOWTOP, PALE); box(b, F, 0.07, F.len, -1.75, 0, LOWTOP - 0.18, LOWTOP, PALE);
  posts.slice(0, 6).forEach((p, i) => {
    const t0 = p + 0.13, t1 = posts[i + 1] - 0.15, w = t1 - t0, m = w / 2, B = sub(S, t0, w, -0.1);
    if (i === 0 || i === 3) { const Y = face(B, 1.3, LOWTOP - 0.18, WHITE), rows = [1.36, 2.25, 3.1, 3.95, 4.85, 5.75, 6.6, 7.5, 8.4, 9.3, 10.2, 11.05]; for (const [k, y] of rows.entries()) { const h = (rows[k + 1] ?? LOWTOP - 0.2) - y - 0.08; if (k === 6 || k === 9) for (const s of [0, 1]) opening(b, Y, m + (s ? 1 : -1) * w / 4, y, w / 2 - 0.12, h, {depth: 0.14, edge: 0.05, frame: WHITE}); else opening(b, Y, m, y, w - 0.12, h, {depth: 0.14, edge: 0, back: k % 3 === 2 ? GREY : 'glass'}); } const D = face(B, LOW, 1.3, DARK); if (i) opening(b, D, m, -1.45, 2.9, 2.35, {depth: 0.3, edge: 0.08, frame: GREY, back: DARK, cols: 2}); else louvre(b, B, w, LOW, 1.2); return; }
    for (const [y0, y1] of [[5.2, 7.42], [8.42, 11.77]]) { // balcony: floor edge, back wall with doors, balustrade
      const K = sub(S, t0, w, -1.65), Y = face(K, y0, y1, WHITE); opening(b, Y, m, y0 + 0.06, w - 0.3, 2.1, {depth: 0.14, edge: 0.06, frame: ORANGE, cols: 4, bar: 0.12, barCol: WHITE}); if (y1 - y0 > 3) opening(b, Y, m, y0 + 2.3, w - 0.3, 0.75, {depth: 0.14, edge: 0.06, frame: ORANGE, cols: 2}); const q = [at(B, 0, 0.08), at(B, w, 0.08), at(B, w, -1.6), at(B, 0, -1.6)]; capUp(b, q, y0, FLAT); rail(b, B, m, y0 + 0.02, w, 1, DARK, 0, 0.2);
      b.add(geom([0, 3, 2, 0, 2, 1].flatMap(j => [q[j][0], y1, -q[j][1]])), PALE);
    }
    wall(b, B, 4.72, 5.2, PALE); wall(b, B, 7.42, 8.42, PALE); wall(b, B, 1.0, 1.42, PALE); if (i < 3) { wall(b, B, 1.42, 4.72, DARK); louvre(b, B, w, 1.42, 4.72); } else { const Y = face(B, 1.42, 4.72, GREY); opening(b, Y, m, 2.05, w - 0.12, 2.62, {depth: 0.14, edge: 0.11, frame: ORANGE}); } wall(b, B, LOW, 1.0, DARK); if (i === 5) { slab(b, B.f, w - 0.9, LOW, 1.1, 2.1, 0.05, GREY); louvre(b, sub(B, 0, 1.7), 1.7, LOW, 1); } else louvre(b, B, w, LOW, 1);
  });
}
/** Slats of a metal louvre. */
function louvre(b: BuildingTools, F: FR, w: number, y0: number, y1: number) { const n = Math.round((y1 - y0) / 0.28); for (let k = 0; k < n; k++) ledgeStrip(b, F.f, w / 2, y0 + 0.06 + (y1 - y0) * k / n, w - 0.04, 0.06, 0.05, GREY); }

function rest(b: BuildingTools) {
  const c0: P2 = [-9.92, 13.7], c1: P2 = [3.06, 1.63], c2: P2 = [-4.48, -12.14], c3: P2 = [-20.4, 2.37], s0 = at(S, 0, -2.3), s1 = at(S, SPLIT, -2.3), sp = at(S, SPLIT, 0), D = 5;
  for (const p of [[E0, N1, c0, c1], [S1, E0, c1, c2], [s0, s1, c2, c3], [sp, S1, c2, s1]] as P2[][]) capUp(b, p, TOP - 0.02, FLAT); capUp(b, [at(S, 0.02, -0.02), at(S, SPLIT - 0.03, -0.02), at(S, SPLIT - 0.03, -2.3), at(S, 0.02, -2.3)], LOWTOP - 0.1, FLAT); capUp(b, [c0, c3, c2, c1], D, FLAT);
  const U = face(fr(s0, s1), LOWTOP - 0.2, TOP, WHITE); for (let k = 0; k < 6; k++) opening(b, U, U.len * (k + 0.5) / 6, LOWTOP + 0.4, 3, 1.95, {depth: 0.16, edge: 0.08, frame: WHITE, cols: 4, barCol: TEAL}); wall(b, fr(s1, sp), LOWTOP - 0.25, TOP, BRICK);
  for (const [p, q] of [[c1, c0], [c2, c1], [c3, c2]] as [P2, P2][]) { const X = face(fr(p, q), D, TOP, BRICK), n = Math.round(X.len / 2.6); for (let k = 0; k < n; k++) for (const y of [5.7, 8.7, 11.9]) opening(b, X, X.len * (k + 0.5) / n, y, 1.5, 1.8, {depth: 0.16, edge: 0.08, frame: WHITE, cols: 2}); }
  wall(b, fr(N1, c0), LOW, TOP, BRICK); wall(b, fr(c0, c3), LOW, D, BRICK); wall(b, fr(c3, s0), LOW, TOP, BRICK); wall(b, fr(s0, S0), LOW, LOWTOP, BRICK);
}

export function buildHaarlemmerdijk1(b: BuildingTools, decal: Decal) { resetFaces(); dike(b, decal); side(b, decal); back(b); rest(b); flushFaces(b); }
