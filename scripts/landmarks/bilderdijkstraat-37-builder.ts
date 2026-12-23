import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, geom, opening, planFrame, resetFaces, strut, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, poly, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {archedWindow, at, box, ironBalcony} from './old-row-kit';
import {storeSign, type Decal, type StoreSign} from './store-sign-kit';

/**
 * Bilderdijkstraat 37 and on, corner of De Clercqstraat: BAG pand 0363100012236605, 1902. Twelve old houses that became one block: red-brown
 * brick, iron balconies, hoisting gables with round windows, slate mansards behind white cornices, and one grey metal fascia over the shops of
 * the whole length: Albert Heijn round the corner, Etos, and Decathlon at number 49.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement (0.5 m NAP).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 31 July 2025, 3 July 2025 and 10 January 2023, each stretch laid flat on the BAG
 * outline. Roofs from 3DBAG LoD2.2 (CC BY 4.0). INFERRED: the courtyard side; Decathlon's sign, put where Casa's letters hung until 2025.
 */
const {fr, capUp, capDown} = planFrame([0, 0], [1, 0], [0, -1]);
const N0: P2 = [-0.737, 37.692], N1: P2 = [-11.445, 33.788], W0: P2 = [-12.925, 32.058], W1: P2 = [-14.907, 13.667], W2: P2 = [-15.776, -2.043], W3: P2 = [-15.74, -27.825];
const CLERCQ = fr(N0, N1), CORNER = fr(N1, W0), A = fr(W0, W1), B = fr(W1, W2), C = fr(W2, W3), LINE = [N0, N1, W0, W1, W2, W3];
const WHITE: Col = 'stone', IRON: Col = 'slate', PIER: Col = 'copper', pane = {depth: 0.17, edge: 0.09, frame: WHITE};
const FOOT = 4.4, WALL = 13.55, EAVE = 14.1, TOP = 16.5, BACK = 1.2, FLOOR = [4.55, 7.45, 10.4], H = 1.95;

type Head = 'flat' | 'arch' | 'stones';
/** A tall window with a top light and a low rail; its head: flat, a brick arch, or three white stones. */
function tall(b: BuildingTools, F: Face, t: number, y: number, head: Head, w = 1.2) {
  opening(b, F, t, y, w, H, {...pane, bars: [0.42, 1.38], bar: 0.07}); slab(b, F.f, t, y - 0.09, w + 0.12, 0.09, 0.08, IRON);
  if (head === 'arch') poly(b, F.f, t, y + H + 0.03, [[-w / 2, 0], [w / 2, 0], [w * 0.36, 0.2], [w * 0.14, 0.29], [-w * 0.14, 0.29], [-w * 0.36, 0.2]], 0.06, 'brick');
  if (head === 'stones') for (const s of [-1, 0, 1]) slab(b, F.f, t + s * (w / 2 - 0.03), y + H + (s ? 0.02 : 0.07), 0.14, s ? 0.22 : 0.3, 0.06, WHITE);
}
/** White balcony doors under a top light, with their iron balcony. */
function doors(b: BuildingTools, F: Face, t: number, y: number, w = 1.15) { opening(b, F, t, y - 0.33, w, H + 0.36, {...pane, cols: 2, bar: 0.13, bars: [1.55]}); ironBalcony(b, F, t, y - 0.36, 1.85, true); }
type House = {
  /** stretch along the wall; window places, the middle one with balconies */ s: [number, number]; at: number[]; mid: number;
  /** how far its floors lie below the others */ low?: number; heads?: Head; /** width of the windows at the sides */ w?: number;
  /** what stands on the roof over `mid`: a brick gable with a round or a square window, or a white dormer */ top?: 'round' | 'square' | 'dormer'; gable?: [number, number];
  /** brick to the eave, no cornice */ plain?: true; /** yellow brick panels in the frieze */ panels?: true;
};
function house(b: BuildingTools, F: FR, h: House) {
  const [s0, s1] = h.s, w = s1 - s0, X = sub(F, s0, w), d = h.low ?? 0, W = face(X, FOOT, WALL - d, 'brick'), heads = h.heads ?? 'flat';
  FLOOR.forEach((y0, k) => {
    const y = y0 - d;
    for (const t of h.at) if (t !== h.mid) tall(b, W, t - s0, y, heads === 'arch' && k === 2 && !h.plain ? 'flat' : heads, h.w); 
    if (h.at.includes(h.mid)) { if (k) doors(b, W, h.mid - s0, y); else tall(b, W, h.mid - s0, y, 'flat', 1.15); if (k === 2 && h.top !== 'dormer') poly(b, X.f, h.mid - s0, y + H + 0.06, [[-0.57, 0], [0.57, 0], [0.4, 0.22], [0.16, 0.32], [-0.16, 0.32], [-0.4, 0.22]], 0.06, h.panels ? 'gold' : 'brick'); }
  });
  if (h.plain) for (const [a, c] of h.gable ? [[0, h.gable[0] - s0], [h.gable[1] - s0, w]] : [[0, w]]) { wall(b, sub(X, a, c - a), WALL, 14.7, 'brick'); band(b, X, a, c, 14.62, 14.74, 0.06, IRON); }
  else {
    band(b, X, 0, w, WALL - d - 0.1, WALL - d + 0.28, 0.16, WHITE); band(b, X, 0, w, WALL - d + 0.28, EAVE - d, 0.4, WHITE); wall(b, X, WALL - d, EAVE - d, WHITE);
    band(b, X, 0, w, WALL - d - 0.78, WALL - d - 0.68, 0.07, 'brick'); const n = Math.floor(w / 0.3); for (let k = 0; k < n; k++) slab(b, X.f, w * (k + 0.5) / n, WALL - d - 0.9, 0.12, 0.12, 0.06, 'brick');
    if (h.panels) for (const t of h.at) if (t !== h.mid || h.top === 'dormer') slab(b, X.f, t - s0, WALL - d - 0.58, 1, 0.3, 0.04, 'gold');
  }
  // the mansard, a white gutter on its top edge
  const y0 = h.plain ? EAVE : EAVE - d, p = [at(X, 0, 0), at(X, w, 0), at(X, w, -BACK), at(X, 0, -BACK)], V = (q: P2, y: number) => [q[0], y, -q[1]];
  b.add(geom([...V(p[0], y0), ...V(p[1], y0), ...V(p[2], TOP), ...V(p[0], y0), ...V(p[2], TOP), ...V(p[3], TOP)]), 'greyBrick'); box(b, X, 0, w, -BACK - 0.1, -BACK + 0.2, TOP - 0.06, TOP + 0.12, WHITE);
  if (!h.top || !h.at.includes(h.mid)) return;
  const g = h.gable ?? [h.mid - 1.18, h.mid + 1.18], m = h.mid - g[0], gw = g[1] - g[0];
  if (h.top === 'dormer') {
    const D = sub(F, h.mid - 0.8, 1.6, -0.12), Y = face(D, EAVE, 15.75, WHITE); opening(b, Y, 0.8, EAVE + 0.12, 1.08, 1.2, {...pane, cols: 2}); band(b, D, -0.08, 1.68, 15.68, 15.8, 0.12, WHITE); crate(b, D, 1.6, EAVE, 15.75, 1.5, WHITE);
  } else {
    const y = h.plain ? WALL : WALL - d - 0.4, top = (h.plain ? 16.35 : h.top === 'square' ? 15.75 : 15.9) - (h.top === 'square' ? d : 0), G = sub(F, g[0], gw, h.plain ? 0 : 0.45), Y = face(G, y, top, 'brick');
    if (h.top === 'round') archedWindow(b, Y, m, y + (h.plain ? 0.1 : 0.28), 1.14, 1.75, 'brick'); else opening(b, Y, m, y + 0.35, 1.2, 1.4, {...pane, cols: 2, bars: [0.95]});
    if (h.plain) for (const s of [-1, 1]) slab(b, G.f, m + s * 1.12, 14.05, 0.14, 1.3, 0.06, 'brick');
    band(b, G, 0, gw, top - 0.05, top + 0.08, 0.08, IRON); crate(b, G, gw, y, top, 1.9, 'brick'); capDown(b, [at(G, 0, 0), at(G, gw, 0), at(G, gw, -0.45), at(G, 0, -0.45)], y, 'brick');
  }
  const o = h.top === 'dormer' ? -0.1 : 0.45, P = (y: number, e: number): [number, number, number] => { const q = at(F, h.mid, e); return [q[0], y, -q[1]]; }, hy = h.top === 'dormer' ? 15.85 : 15.75 + (h.plain ? 0.4 : 0); strut(b, P(hy, o), P(hy + 0.35, o + 1), 0.06, h.top === 'dormer' ? WHITE : IRON, 6);
}
/** The two sides, back and top of a box behind frame F. */
function crate(b: BuildingTools, F: FR, w: number, y0: number, y1: number, d: number, c: Col) { const p = [at(F, 0, 0), at(F, w, 0), at(F, w, -d), at(F, 0, -d)]; for (let i = 1; i < 4; i++) wall(b, fr(p[i], p[(i + 1) % 4]), y0, y1, c); capUp(b, p, y1, IRON); }

function upper(b: BuildingTools) {
  // De Clercqstraat, from the left
  house(b, CLERCQ, {s: [0, 6.6], at: [2.05, 3.85, 5.65], mid: 3.85, low: 0.42, heads: 'arch', top: 'round', panels: true}); house(b, CLERCQ, {s: [6.6, CLERCQ.len], at: [7.85, 9.3, 10.72], mid: -1, heads: 'stones', w: 1});
  const D = sub(CLERCQ, 8.6, 1.5, -0.15), Y = face(D, EAVE, 15.4, WHITE); opening(b, Y, 0.75, EAVE + 0.12, 0.95, 0.95, {...pane}); crate(b, D, 1.5, EAVE, 15.4, 1.4, WHITE); poly(b, D.f, 0.75, 15.4, [[-0.95, 0], [0.95, 0], [0, 0.72]], 0.5, WHITE, -0.38);
  // the cut corner, a gable over its whole width
  const K = face(CORNER, FOOT, 16.55, 'brick'), m = CORNER.len / 2; tall(b, K, m, FLOOR[0], 'flat', 1.15); for (const y of FLOOR.slice(1)) doors(b, K, m, y); archedWindow(b, K, m, 13.75, 1.14, 1.75, 'brick'); band(b, CORNER, 0, CORNER.len, 16.5, 16.63, 0.08, IRON);
  const back: P2[] = [W0, at(CORNER, CORNER.len, -1.6), at(CORNER, 0, -1.6), N1]; for (let i = 0; i < 3; i++) wall(b, fr(back[i], back[i + 1]), WALL - 0.2, 16.55, 'brick'); capUp(b, [N1, W0, back[1], back[2]], 16.55, IRON);
  // Bilderdijkstraat
  house(b, A, {s: [0, 6.3], at: [4, 5.36], mid: -1, heads: 'stones', w: 0.98}); house(b, A, {s: [6.3, 12.1], at: [7.24, 8.98, 10.83], mid: 8.98, top: 'round'});
  house(b, A, {s: [12.1, 17.95], at: [13.17, 14.93, 16.76], mid: 14.93, low: 0.45, heads: 'arch', top: 'square', panels: true}); house(b, A, {s: [17.95, A.len], at: [], mid: -1, plain: true});
  house(b, B, {s: [0, 5.45], at: [0.72, 2.42, 4.26], mid: 2.42, heads: 'arch', plain: true, top: 'round', gable: [0.72, 4.12]}); house(b, B, {s: [5.45, 11.45], at: [6.65, 8.45, 10.26], mid: 8.45, top: 'dormer', panels: true});
  house(b, B, {s: [11.45, B.len], at: [12.63, 14.45], mid: 14.45, heads: 'arch', top: 'round', gable: [13.27, 15.63]}); house(b, C, {s: [0, 1.75], at: [0.72], mid: -1, heads: 'arch', panels: true});
  house(b, C, {s: [1.75, 7.75], at: [2.95, 4.75, 6.5], mid: 4.75, top: 'dormer', panels: true}); house(b, C, {s: [7.75, 13.75], at: [8.92, 10.7, 12.5], mid: 10.7, heads: 'arch', top: 'round', panels: true});
  house(b, C, {s: [13.75, 19.62], at: [14.92, 16.72, 18.5], mid: 16.72, heads: 'arch', top: 'round', panels: true}); house(b, C, {s: [19.62, C.len], at: [20.87, 22.68, 24.52], mid: 22.68, top: 'dormer', panels: true});
  // brick piers between the roofs, rain pipes
  for (const [F, t, d] of [[CLERCQ, 6.6, 0], [A, 12.1, 0], [A, 17.95, 0], [B, 5.45, 0], [B, 11.45, 0], [C, 1.75, 0], [C, 7.75, 0], [C, 13.75, 0], [C, 19.62, 0]] as [FR, number, number][]) box(b, F, t - 0.14, t + 0.14, -BACK, 0.46, WALL - 0.7 + d, 14.95, 'brick', IRON);
  for (const [F, t] of [[A, 11.9], [B, 11.3], [C, 7.6], [C, 19.45], [CLERCQ, 6.35]] as [FR, number][]) slab(b, F.f, t, FOOT, 0.1, 8.3, 0.1, 'concrete', 0.07);
}

function ground(b: BuildingTools, decal: Decal) {
  // the fascia: three folds of grey sheet under a dark ledge
  const offs = (o: number) => LINE.map((q, i): P2 => { const n = (k: number): P2 => { const [p, r] = [LINE[k], LINE[k + 1]], l = Math.hypot(r[0] - p[0], r[1] - p[1]); return [(r[1] - p[1]) / l, -(r[0] - p[0]) / l]; }, a = n(Math.max(0, i - 1)), c = n(Math.min(LINE.length - 2, i)), k = o / (1 + a[0] * c[0] + a[1] * c[1]); return [q[0] - (a[0] + c[0]) * -k, q[1] - (a[1] + c[1]) * -k]; });
  const ring = (o: number, y0: number, y1: number, c: Col) => { const p = offs(o); for (let i = 0; i + 1 < p.length; i++) { wall(b, fr(p[i], p[i + 1]), y0, y1, c); capUp(b, [p[i], p[i + 1], LINE[i + 1], LINE[i]], y1, c); capDown(b, [p[i], p[i + 1], LINE[i + 1], LINE[i]], y0, c); } wall(b, fr(N0, p[0]), y0, y1, c); wall(b, fr(p[p.length - 1], W3), y0, y1, c); };
  ring(0.24, 3.02, 4.32, 'greyBrick'); ring(0.32, 4.32, 4.47, IRON); for (const y of [3.36, 3.76, 4.1]) ring(0.285, y, y + 0.03, IRON);
  const on = (F: FR) => face(F, -0.3, FOOT, PIER), ah = {front: 'ah', paint: '#59626a', signs: {}}, G = {CLERCQ: on(CLERCQ), CORNER: on(CORNER), A: on(A), B: on(B), C: on(C)};
  const shop = (F: Face, a: number, c: number, o: {paint: string; front: string; signs: object}, door = false) => faceRetailBay(b, F, a, c, [door ? 0.06 : 0.55, 2.95], {...o, ...(door ? {} : {door: false})});
  /** A flat's front door: grey, letterboxes, a light over it, a white frame on one side. */
  const door = (F: Face, a: number, c: number) => { const t = (a + c) / 2, w = c - a; opening(b, F, t, 0.08, w, 2.9, {depth: 0.3, edge: 0.08, frame: WHITE, back: 'greyBrick', bars: [2.15]}); slab(b, F.f, t, 2.32, w - 0.18, 0.54, 0.03, 'glass', -0.26); for (let k = 0; k < 3; k++) slab(b, F.f, t, 0.75 + k * 0.28, 0.32, 0.16, 0.04, IRON, -0.28); };
  // Albert Heijn on both streets and across the corner
  shop(G.CLERCQ, 1.15, 5.2, ah); shop(G.CLERCQ, 8.15, 11.05, ah); shop(G.CORNER, 0.3, CORNER.len - 0.3, ah); shop(G.A, 0.98, 5.85, ah, true); shop(G.A, 6.5, 10.55, ah);
  door(G.CLERCQ, 5.5, 6.4); door(G.CLERCQ, 7.15, 8); door(G.A, 10.7, 11.6); door(G.A, 12.35, 13.3); door(G.A, 16.7, 17.6); door(G.B, 0.06, 0.6); door(G.B, 10.15, 11.05); door(G.B, 11.75, 12.62);
  // its closed windows: a blue wall with a cash machine, wooden slats, frosted glass
  slab(b, A.f, 15, 0.5, 3.1, 2.5, 0.05, 'blue'); slab(b, A.f, 14.25, 1.45, 0.56, 0.74, 0.1, 'concrete'); slab(b, A.f, 14.25, 1.75, 0.34, 0.26, 0.13, IRON);
  opening(b, G.B, 1.8, 0.1, 1.75, 2.85, {depth: 0.2, edge: 0.09, frame: 'greyBrick', cols: 2, bars: [2.2]}); slab(b, B.f, 3.9, 0.5, 2.3, 2.5, 0.05, 'ochre'); for (let k = 0; k < 14; k++) ledgeStrip(b, B.f, 2.84 + k * 0.163, 0.5, 0.07, 2.5, 0.05, 'ochre', 0.05);
  slab(b, B.f, 7.9, 0.5, 4.3, 2.5, 0.05, 'concrete'); slab(b, B.f, 7.9, 0.62, 4.06, 2.26, 0.05, 'pink', 0.045);
  // Etos, Decathlon
  const etos = {front: 'etos', paint: '#6f7775', signs: {}}, sport = {front: 'decathlon', paint: '#4c5359', signs: {}};
  shop(G.B, 12.85, B.len - 0.05, etos); shop(G.C, 0.05, 1.38, etos); shop(G.C, 2.12, 6.4, etos, true); door(G.C, 6.5, 7.3); door(G.C, 8.1, 8.95);
  shop(G.C, 9.08, 13.25, sport); shop(G.C, 14.08, 18.32, sport, true); shop(G.C, 21.08, 25.5, sport); door(G.C, 18.45, 19.32); door(G.C, 20.02, 20.92);
  for (const t of [13.66, 19.67]) slab(b, C.f, t, -0.1, 0.62, 3.1, 0.04, IRON);
  const plinth = (F: FR, a: number, c: number) => band(b, F, a, c, -0.1, 0.42, 0.05, IRON); for (const [F, s] of [[CLERCQ, [[0, 5.4], [8.1, 11.4]]], [CORNER, [[0, CORNER.len]]], [A, [[0, 0.9], [5.9, 10.6], [11.68, 12.28], [13.4, 16.6], [17.7, A.len]]], [B, [[0.66, 0.9], [2.72, 10.05], [11.12, 11.68], [12.7, B.len]]], [C, [[0, 2.05], [7.38, 8.02], [9.02, 14], [21, C.len]]]] as [FR, [number, number][]][]) for (const [a, c] of s) plinth(F, a, c);
  const sign = (k: StoreSign, hex: string, F: FR, t: number, y: number, w: number, out: number) => storeSign(decal, k, hex, F.f, t, y, w, out, 0.08);
  sign('albert-heijn', '#22a3e6', A, 3.45, 3.42, 4.1, 0.29); sign('etos', '#f2f2ee', C, 4.25, 2.52, 0.85, 0.06); sign('decathlon', '#f2f3f4', C, 16.7, 3.42, 3.5, 0.29);
  for (const [F, t] of [[CLERCQ, 1.1], [CLERCQ, 7.9], [A, 10.45], [B, 9.85]] as [FR, number][]) { slab(b, F.f, t, 3.3, 0.1, 0.62, 0.55, 'concrete', 0.3); for (const s of [-1, 1]) slab(b, F.f, t + s * 0.08, 3.36, 0.04, 0.5, 0.45, 'blue', 0.35); }
}

/** Flat roofs, the courtyard side and the shops' low hall. */
function rear(b: BuildingTools) {
  const s: P2 = [-2.9, -27.3], line: P2[] = [s, [-2.2, 6.9], [-0.4, 7], [-0.4, 23.9], [3.9, 24.9]];
  const inner = [at(CLERCQ, 0, -BACK), at(CLERCQ, CLERCQ.len, -BACK), at(CORNER, CORNER.len, -BACK), at(B, 0, -BACK), at(C, 0, -BACK), at(C, C.len, -BACK)]; capUp(b, [...inner, ...line], TOP, 'pink');
  for (let i = 0; i + 1 < line.length; i++) { const F = face(fr(line[i], line[i + 1]), 4.9, TOP, 'brick'), n = Math.floor(F.len / 2.9); for (let j = 0; j < n; j++) for (const y of [5.6, 8.5, 11.4, 14]) opening(b, F, F.len / n * (j + 0.5), y, j % 2 ? 0.95 : 1.3, 1.7, {...pane, cols: 2}); }
  wall(b, fr(W3, s), -0.3, TOP, 'brick'); wall(b, fr(line[4], N0), -0.3, TOP, 'brick');
  const hall: P2[] = [s, [0.74, -27.133], [13.356, -26.256], [13.258, -24.85], [17.003, -24.642], [26.356, -24.123], [26.529, -4.699], [18.014, -4.44], [18.199, 1.582], [15.7, 1.658], [16.144, 16.117], [16.225, 18.754], [12.088, 19.228], [5.724, 19.958], [3.9, 24.9]];
  for (let i = 0; i + 1 < hall.length; i++) wall(b, fr(hall[i], hall[i + 1]), -0.3, 4.9, 'brick'); capUp(b, [...hall, ...line.slice(1, 4).reverse()], 4.9, 'pink');
}

export function buildBilderdijkstraat37(b: BuildingTools, decal: Decal) { resetFaces(); upper(b); ground(b, decal); rear(b); flushFaces(b); }
