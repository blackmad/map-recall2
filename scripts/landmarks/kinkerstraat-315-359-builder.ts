import type {BuildingTools} from './cultural-builders';
import {Bow, Front, outline, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import {brickHead, coping, drawCells, flat, ledge, mansard, pui, rowPlan, sash, sweep, type Cell, type Door} from './shop-row-kit';

/**
 * Kinkerstraat 315-359 (odd side, 19 BAG panden, 118 m), from the Jan Pieter Heijestraat westward to the Lootsstraat.
 *
 * Read off Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the front: recording_2025-07-31_08-29-06_00090 to _00069 and the
 * leafless b_20241211_0838_Track44_Sphere_00119 to _00140; the side streets from recording_2025-06-30_05-16-46_00324 and _00069; the rear
 * from recording_2025-07-31_08-29-06_00108. Heights are above the pavement, which the model keeps level (the street climbs 1 m).
 *  - 315-319: the 1985 olive-grey brick corner block: shops under a concrete gallery with balusters, a round glazed bay on the corner,
 *    balcony recesses with bowed white railings, yellow and black panels between the second and third floors.
 *  - 321-359: eighteen houses of 1902 in red-brown brick: a French window with a flat iron railing between two windows, arched heads with
 *    yellow mosaic up to 341 and flat ones from 343, a toothed frieze under a cream gutter, zinc hoist dormers, pointed gables on 323 and
 *    353 and broad double ones on 331/333 and 343/345. The cornice steps down 0.4 m after 345.
 *  - behind: white walls with long balconies on every floor between white stair towers; the block's own rear is clad in weathered boards.
 * Outline: BAG. Roof heights: 3DBAG.
 */
const C = {
  brick: 'brick', block: 'greyBrick', head: 'bronze', mosaic: 'copper', stone: 'stone', frame: 'frame', black: 'paintBlack', conc: 'concrete',
  roof: 'slate', wood: 'red', lead: 'green', zinc: 'blue', boards: 'ochre', step: 'gold',
} as const satisfies Record<string, Col>;
const P = rowPlan([61.364, -31.928], [-48.353, 9.866]), BLOCK = 21.0, STEP = 82.05, END = 118.5, WEST = 14;

export function buildKinkerstraat315_359(_w: number, _d: number, b: BuildingTools) {
  const F = new Front(b, P(0), P(END)), E = new Front(b, P(0.2, -19.1), P(0)), W = new Front(b, P(END), P(END, -WEST));
  roofs(b); block(b, F, E); gallery(b, F, E); row(b, F, W); shops(b, F); lootsstraat(W); rear(b);
}

// ---- roofs ------------------------------------------------------------------------------------------------------------------------------------------
const box = (a: number, e: number, o0: number, o1: number): P2[] => [P(a, o0), P(e, o0), P(e, o1), P(a, o1)];
/** A slope over a rectangle of the row, linear from y0 on one edge to y1 on the opposite one. */
function slope(ring: P2[], p: P2, q: P2, y0: number, y1: number, roofCol: Col, wall: Col): Cell {
  const L2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; return {ring, h: v => y0 + (y1 - y0) * ((v[0] - p[0]) * (q[0] - p[0]) + (v[1] - p[1]) * (q[1] - p[1])) / L2, roof: roofCol, wall, plain: true};
}
/** A closed block over a plan ring (row order: from the viewer's left along the front, then back). */
function solid(b: BuildingTools, ring: P2[], y0: number, y1: number, c: Col) {
  roof(b, ring.map(p => [p[0], y1, p[1]]), c); ring.forEach((e, i) => { const a = ring[(i + 1) % ring.length], f = new Front(b, e, a); f.patch(0, f.len, y0, y1, 0, c); });
}
const TOP = 15.7, NOOKS = {front: [10.95, 13.4] as P2, east: [7.45, 9.9] as P2, deep: 1.4};
const R = 1.8, MID: P2 = [1.4, -1.4], N = 5, FROM = Math.acos(1.13 / R);
/** Corner points of the round bay, from the east side round to the front. */
const BAY: P2[] = Array.from({length: N + 1}, (_, k): P2 => { const g = FROM + (1.5 * Math.PI - 2 * FROM) * (N - k) / N; return P(MID[0] + R * Math.cos(g), MID[1] + R * Math.sin(g)); });
const GABLES: [number, number][] = [[26.95, 31.05], [45.75, 54.15], [73.85, STEP], [96.8, 101.05]], PARTY = [BLOCK, 26.95, 31.05, 36.0, 40.9, 45.75, 54.15, 59.0, 63.95, 68.9, 73.85, STEP, 87.0, 91.9, 96.8, 101.05, 106.7, 112.5];
const TOWERS: P2[] = [[27.2, 29.3], [50.0, 52.3], [75.8, 80.2], [96.9, 99.2]], YARDS: [number, number, number, number][] = [[BLOCK, 27.2, -17, 3.9], [36, 50, -22.5, 3.4], [55.5, 59.1, -15.1, 3.4], [64, 68.9, -20, 3.5], [82.2, 87.1, -20.6, 3.9]];
function roofs(b: BuildingTools) {
  const c: Cell[] = [], [f0, f1] = NOOKS.front, [e0, e1] = NOOKS.east.map(t => t - 19.1), d = NOOKS.deep, w = (o: number) => 0.2 * -o / 19.1;
  // the block: its street wing, notched for the balcony recesses, the boarded wing behind, a stair head and the low terraces
  c.push(flat([...BAY, P(f0), P(f0, -d), P(f1, -d), P(f1), P(BLOCK), P(BLOCK, -9), P(w(-9), -9)], TOP, C.conc, C.block, true));
  c.push(flat([P(w(-9), -9), P(7.5, -9), P(8.6, -9), P(8.6, -19.2), P(w(-19.1), -19.1), P(w(e0), e0), P(w(e0) + d, e0), P(w(e1) + d, e1), P(w(e1), e1)], TOP, C.conc, C.boards, true));
  c.push(flat(box(8.6, 12.9, -9, -19.2), 12.7, C.conc, C.block), flat(box(15, BLOCK, -9, -14), 12.9, C.conc, C.block), flat(box(12.9, 15, -9, -14), 4.1, C.conc, C.block, true), flat(box(12.9, BLOCK, -14, -19.2), 4.1, C.conc, C.block, true));
  // the houses: a steep dark slope behind the gutter, a flat deck, a second slope to the rear gutter
  PARTY.slice(0, -1).forEach((a, i) => {
    const e = PARTY[i + 1], gable = GABLES.some(g => g[0] === a), low = a >= STEP ? 0.4 : 0, back = a > 101 ? -8.9 : -10.5, eave = a > 101 ? -10.5 : -12;
    c.push(...mansard([P(a), P(e)], [P(e, back), P(a, back)], gable ? 12.3 : 13.2 - low, TOP, gable ? 1.95 : 1.25, {tile: C.roof, deck: C.conc, wall: C.brick}));
    c.push(slope(box(a, e, back, eave), P(a, back), P(a, eave), TOP, 13.1, C.roof, C.stone));
  });
  c.push(...mansard([P(112.5), P(END), P(END, -10)], [P(112.5, -10)], 12.8, TOP, 1.25, {tile: C.roof, deck: C.conc, wall: C.brick}), flat(box(112.5, END, -10, -WEST), 13.2, C.conc, C.brick));
  for (const [a, e] of TOWERS) c.push(flat(box(a, e, -12, -14.6), 13.1, C.conc, C.stone, true));
  for (const [a, e, o, y] of YARDS) c.push(flat(box(a, e, -12, o), y, C.conc, C.stone, true)); c.push(flat(box(107.1, 112.5, -10.5, -WEST), 4.0, C.conc, C.stone, true));
  const own: [P2, P2][] = [[P(0), P(END)], [P(0.2, -19.1), P(0)], [P(END), P(END, -WEST)], [P(BLOCK, -12), P(101.05, -12)], [P(101.05, -10.5), P(112.5, -10.5)], [P(15, -14), P(BLOCK, -14)], ...TOWERS.map(([a, e]): [P2, P2] => [P(a, -14.6), P(e, -14.6)])];
  own.push([P(f0), P(f0, -d)], [P(f0, -d), P(f1, -d)], [P(f1, -d), P(f1)], [P(w(e0), e0), P(w(e0) + d, e0)], [P(w(e0) + d, e0), P(w(e1) + d, e1)], [P(w(e1) + d, e1), P(w(e1), e1)]); for (let k = 0; k < N; k++) own.push([BAY[k], BAY[k + 1]]);
  drawCells(b, c, own, {rows: [[1.0, 2.6], [4.9, 6.5], [7.9, 9.5], [10.7, 12.2]], frame: C.frame, w: 1.5, pitch: 2.1});
  // chimneys on the party walls, over the rear slope
  for (const s of [36, 45.6, 59, 68.9, 87, 96.7, 106.7]) solid(b, box(s - 0.55, s + 0.55, -9.2 + (s > 101 ? 1.6 : 0), -9.8 + (s > 101 ? 1.6 : 0)), TOP - 0.05, 16.7, C.head);
  solid(b, box(8.0, 12.6, -9.3, -12.3), 12.6, 17.6, C.stone);
}

// ---- small parts ------------------------------------------------------------------------------------------------------------------------------------
const H = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
const sillAt = (F: Front, h: Hole, c: Col) => F.box(h.t - h.w / 2 - 0.07, h.t + h.w / 2 + 0.07, h.y0 - 0.09, h.y0, 0, 0.1, c);
const bar = (F: Front, h: Hole, y: number) => F.patch(h.t - h.w / 2 + 0.02, h.t + h.w / 2 - 0.02, h.y0 + y, h.y0 + y + 0.045, 0.03, C.conc);
/** Hoist beam under a gable's top. */
const beam = (F: Front, t: number, y: number, o = 0) => F.prism(rect(t - 0.07, t + 0.07, y - 0.1, y + 0.1), o, o + 1.15, C.black);
const railing = (F: Front, a: number, e: number, y: number, o: number, c: Col, pitch: number, h = 1.0) => { F.box(a, e, y + h - 0.05, y + h, o - 0.05, o, c); F.box(a, e, y + 0.08, y + 0.12, o - 0.045, o - 0.005, c); const n = Math.max(1, Math.round((e - a) / pitch)); for (let k = 0; k <= n; k++) { const t = a + 0.02 + (e - a - 0.04) * k / n; F.patch(t - 0.018, t + 0.018, y, y + h - 0.05, o - 0.01, c); } };

// ---- 315-319 ----------------------------------------------------------------------------------------------------------------------------------------
const FLOORS: P2[] = [[4.95, 6.3], [7.65, 9.15], [10.4, 11.85], [13.15, 14.6]], DECKS = [6.75, 9.75, 12.75];
function block(b: BuildingTools, F: Front, E: Front) {
  const L = E.len, w = 1.32;
  for (const [f, a, e, at, nook, doors] of [[F, BAY_FRONT, BLOCK, [5.75, 7.7, 9.6, 15.3, 17.2, 19.15], NOOKS.front, [17.2]], [E, 0, L - BAY_FRONT, [1.75, 3.75, 5.6, 12.2, 14.05], NOOKS.east, [3.75, 14.05]]] as [Front, number, number, number[], P2, number[]][]) {
    const holes = FLOORS.flatMap(([y0, y1]) => at.map(t => H(t, w, y0 < 5 && doors.includes(t) ? 4.25 : y0, y1)));
    for (const [p, q] of [[a, nook[0]], [nook[1], e]]) f.wall(rect(p, q, 3.3, TOP), holes.filter(h => h.t > p && h.t < q), C.block, 0, 0.18);
    for (const h of holes) { sash(f, h, {split: 0, bars: [1, 0], edge: 0.08}); if (h.y0 > 4.9) f.box(h.t - w / 2, h.t + w / 2, h.y0 - 0.06, h.y0, 0, 0.05, C.conc); }
    for (const t of at) { f.box(t - w / 2, t + w / 2, 9.3, 10.24, 0, 0.05, C.mosaic); for (let k = 0; k < 6; k++) f.box(t - w / 2, t + w / 2, 9.33 + k * 0.155, 9.39 + k * 0.155, 0.04, 0.1, C.black); }
    recess(b, f, nook); for (const t of f === F ? [7.9, 17.2] : [3.6, 14.1]) beam(f, t, 15.35);
    for (const [p, q] of [[a, nook[0]], [nook[1], e]]) f.box(p, q, TOP - 0.05, TOP + 0.08, -0.3, 0.05, C.conc);
  }
  F.box(4.2, 4.3, 4.3, 15.5, 0, 0.09, C.stone);
  // the round bay: white panels and glass between concrete rings, a low concrete dome
  for (let k = 0; k < N; k++) {
    const f = new Front(b, BAY[k], BAY[k + 1]), m = f.len / 2, lights = [[4.75, 6.5], [7.95, 9.5], [10.95, 12.45], [13.95, 15.2]].map(([y0, y1]) => H(m, f.len - 0.1, y0, y1));
    f.wall(rect(0, f.len, 4.1, 15.3), lights, C.stone, 0, 0.14); for (const h of lights) sash(f, h, {split: k % 2 ? 0 : 0.84, edge: 0.05});
  }
  const ring = [...BAY]; for (const [y0, y1, o] of [[6.62, 7.0, 0.16], [9.62, 9.98, 0.16], [12.6, 12.96, 0.16], [15.3, 16.1, 0.12]]) sweep(b, ring, [[0, y0], [o, y0], [o, y1], [0, y1]], C.conc);
  const mid = P(...MID), out = (p: P2, k: number): P2 => [mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k]; const all = [...ring, out(ring[0], -1), out(ring[3], -1)];
  for (let i = 0; i < all.length; i++) { const p = all[i], q = all[(i + 1) % all.length]; roof(b, [[p[0], 16.08, p[1]], [q[0], 16.08, q[1]], [mid[0], 16.6, mid[1]]], C.conc); }
  for (let i = N; i < all.length; i++) { const f = new Front(b, all[i], all[(i + 1) % all.length]); f.patch(0, f.len, TOP - 0.05, 16.08, 0, C.conc); }
}
const BAY_FRONT = MID[0] + 1.13;
/** A stack of balconies cut into the wall: concrete sides, glazed doors at the back, bowed slabs with white railings. */
function recess(b: BuildingTools, f: Front, [a, e]: P2) {
  const d = NOOKS.deep, back = new Front(b, f.at(a, -d), f.at(e, -d)), w = e - a, y0 = 4.1, D = [y0 + 0.15, ...DECKS].flatMap(y => [H(0.78, 0.86, y + 0.08, y + 2.15), H(1.78, 0.8, y + 0.85, y + 2.15)]);
  back.wall(rect(0, w, y0, TOP), D, C.conc, 0, 0.14); for (const h of D) sash(back, h, {split: 0, edge: 0.08});
  for (const [p, q] of [[f.at(a), f.at(a, -d)], [f.at(e, -d), f.at(e)]]) new Front(b, p, q).patch(0, d, y0, TOP, 0, C.conc);
  for (const y of DECKS) {
    const B = new Bow(f, a - 0.05, e + 0.05, 0.62); f.box(a, e, y - 0.26, y, -d, 0, C.conc); B.plate(y, 0, true, C.conc); B.plate(y - 0.26, 0, false, C.conc); B.sheet(0, B.len, y - 0.26, y, 0, C.conc);
    B.box(0, B.len, y + 0.95, y + 1.0, -0.06, -0.01, C.stone); B.box(0, B.len, y + 0.08, y + 0.12, -0.06, -0.01, C.stone); const n = 18; for (let k = 0; k <= n; k++) { const s = 0.02 + (B.len - 0.04) * k / n; B.sheet(s - 0.016, s + 0.016, y, y + 0.95, -0.02, C.stone); }
  }
}

/** The concrete gallery over the shops, its balusters and boards, and the shops under it. */
function gallery(b: BuildingTools, F: Front, E: Front) {
  const o = 1.1, y0 = 3.85, y1 = 4.18, line: P2[] = [P(0.2 - o, -19.1), P(-o, -0.5), P(-0.72, 0.42), P(0.5, o), P(BLOCK + 0.1, o)];
  const all = [...line, P(BLOCK + 0.1, 0.02), P(0.02, 0.02), P(0.2, -19.1)];
  for (const [y, up] of [[y1, true], [y0, false]] as const) for (const q of [[0, 1, 6, 7], [1, 2, 6], [2, 3, 6], [3, 4, 5, 6]]) { const r = q.map(i => all[i]); if (up) roof(b, r.map(p => [p[0], y, p[1]]), C.conc); else under(b, r, y); }
  line.slice(1).forEach((q, i) => {
    const p = line[i], f = new Front(b, p, q); f.patch(0, f.len, y0, y1, 0, C.conc); const n = Math.max(3, Math.round(f.len / 0.3));
    for (let k = 0; k < n; k++) { const t = f.len * (k + 0.5) / n; f.patch(t - 0.065, t + 0.065, y1, 5.12, -0.04, C.conc); for (const k2 of [-1, 1]) f.rim([[t + k2 * 0.065, y1], [t + k2 * 0.065, 5.12]], -0.2, -0.04, C.conc, k2 > 0, (a, e) => (a[1] < e[1]) === k2 < 0); }
    f.prism(rect(0, f.len, 5.12, 5.36), -0.24, 0, C.conc); f.prism(rect(0, f.len, 5.48, 5.54), -0.15, -0.09, C.stone); for (let k = 0; k <= Math.ceil(f.len / 3); k++) { const t = Math.min(f.len - 0.05, Math.max(0.05, 3 * k)); f.box(t - 0.03, t + 0.03, 5.36, 5.48, -0.14, -0.1, C.stone); }
  });
  for (const [p, q] of [[line[0], P(0.2, -19.1)], [P(BLOCK + 0.1), line[4]]] as [P2, P2][]) { const f = new Front(b, q, p), L = f.len; f.patch(0, L, y0, y1, 0, C.conc); railing(f, 0, L, y1, 0, C.conc, 0.2, 1.15); }
  // boards between concrete brackets
  const boards = (f: Front, list: [number, number, Col][], posts: number[]) => { for (const [a, e, c] of list) f.box(a, e, 3.12, 3.8, 0, 0.3, c); for (const t of posts) f.box(t - 0.13, t + 0.13, 3.0, y0, 0, 0.62, C.conc); };
  boards(F, [[0.05, 2.97, C.stone], [3.23, 6.92, C.stone], [7.18, 10.12, C.conc], [10.38, 14.22, C.conc], [14.48, 17.32, C.black], [17.58, 20.8, C.black]], [3.1, 7.05, 10.25, 14.35, 17.45, 20.93]);
  boards(E, [[3.23, 6.92, C.stone], [7.18, 9.92, C.stone], [10.18, 13.42, C.stone], [13.68, 16.0, C.stone], [16.26, 19.05, C.stone]], [0.15, 3.1, 7.05, 10.05, 13.55, 16.13]);
  strokeLetters(F, 'BESTSELLER', 1.52, 3.46, 0.35, 0.36, C.black, 2.6); strokeLetters(E, 'MAGAZINES', 5.07, 3.46, 0.35, 0.3, C.black, 2.6); strokeLetters(E, 'TOBACCO', 8.55, 3.46, 0.35, 0.3, C.black, 2.1); strokeLetters(E, 'BOOKS', 11.8, 3.46, 0.35, 0.3, C.black, 1.5); strokeLetters(E, 'BESTSELLER', 17.65, 3.46, 0.35, 0.36, C.black, 2.5);
  // shops; the corner itself is open under the block, its glazed front on the diagonal behind a round column
  const base = {top: 3.35, trim: false, board: false, plinth: false} as const, black = (t: number, w: number, glass = true): Door => ({t, w, y: 2.2, top: 2.95, c: C.black, frame: C.black, glass});
  pui(F, {...base, t0: 3.0, t1: BLOCK, c: C.conc, head: 2.95, bays: [[3.4, 6.75], [7.25, 10.0], [10.55, 14.1], [14.65, 17.2]], doors: [black(18.0, 0.95), black(19.2, 0.95)], piers: [3.12, 7.0, 10.28, 14.38, 17.36, 20.8], pierW: 0.22});
  pui(E, {...base, t0: 0, t1: 16.2, c: C.conc, head: 2.95, frame: 'dark', doors: [black(1.35, 0.9), black(2.3, 0.9)], lights: [[4.35, 6.85], [7.25, 9.85], [10.25, 13.35], [13.75, 15.85]].flatMap(([a, e]) => [0, 1].map(k => H(a + (e - a) * (0.25 + k / 2), (e - a) / 2 - 0.1, 1.0, 2.9))), piers: [3.3, 7.05, 10.05, 13.55, 16.05], pierW: 0.22});
  for (const [a, e] of [[4.35, 6.85], [7.25, 9.85], [10.25, 13.35], [13.75, 15.85]]) E.box(a, e, 0.3, 0.9, 0, 0.05, C.zinc);
  const G = new Front(b, E.at(16.2), P(3.0)), m = G.len / 2, open = [-1.35, -0.45, 0.45, 1.35].map(t => H(m + t, 0.78, 0.12, 2.75)); G.wall(rect(0, G.len, 0, 3.12), open, C.black, 0, 0.14); for (const h of open) sash(G, h, {split: 0.8, frame: 'dark', edge: 0.07});
  under(b, [E.at(16.2), E.at(E.len), P(0), P(3.0)], 3.12); const q = Array.from({length: 8}, (_, k): P2 => P(0.3 + 0.17 * Math.cos(-k * Math.PI / 4), -0.3 + 0.17 * Math.sin(-k * Math.PI / 4))); q.forEach((p, k) => { const f = new Front(b, p, q[(k + 1) % 8]); f.patch(0, f.len, 0, 3.12, 0, C.conc); });
}
/** A soffit over a plan ring. */
function under(b: BuildingTools, r: P2[], y: number, c: Col = C.conc) {
  const f = new Front(b, P(0), P(1)), loc = (p: P2): [number, number, number] => { const o = f.at(0), u = f.at(1), t = (p[0] - o[0]) * (u[0] - o[0]) + (p[1] - o[1]) * (u[1] - o[1]); const z = -(p[0] - o[0]) * (u[1] - o[1]) + (p[1] - o[1]) * (u[0] - o[0]); return [t, y, z]; };
  const v = r.map(loc), a = v.reduce((s, p, i) => { const q = v[(i + 1) % v.length]; return s + p[0] * q[2] - q[0] * p[2]; }, 0); for (let i = 1; i + 1 < v.length; i++) f.tris(a > 0 ? [v[0], v[i], v[i + 1]] : [v[0], v[i + 1], v[i]], c);
}

// ---- 321-359 ----------------------------------------------------------------------------------------------------------------------------------------
/** The axes of every house: plain windows and the French window; a zinc dormer, unless the house carries a gable. */
const HOUSES: {t0: number; t1: number; at: number[]; w: number; french?: number; dorm?: number}[] = [
  {t0: 21.0, t1: 26.95, at: [22.15, 25.8], w: 1.0, french: 23.97, dorm: 24.1}, {t0: 26.95, t1: 31.05, at: [27.95, 30.0], w: 1.1}, {t0: 31.05, t1: 36.0, at: [31.95, 35.0], w: 0.86, french: 33.5, dorm: 33.5},
  {t0: 36.0, t1: 40.9, at: [37.0, 39.95], w: 0.86, french: 38.5, dorm: 38.5}, {t0: 40.9, t1: 45.75, at: [41.85, 44.75], w: 0.86, french: 43.3, dorm: 43.35}, {t0: 45.75, t1: 54.15, at: [47.0, 49.05, 51.1, 53.1], w: 1.1},
  {t0: 54.15, t1: 59.0, at: [55.15, 58.05], w: 0.86, french: 56.6, dorm: 56.6}, {t0: 59.0, t1: 63.95, at: [60.0, 62.95], w: 0.86, french: 61.45, dorm: 61.5}, {t0: 63.95, t1: 68.9, at: [64.95, 67.8], w: 0.86, french: 66.35, dorm: 66.35},
  {t0: 68.9, t1: 73.85, at: [69.85, 72.85], w: 0.86, french: 71.3, dorm: 71.25}, {t0: 73.85, t1: STEP, at: [75.0, 76.65, 79.1, 80.8], w: 1.1}, {t0: STEP, t1: 87.0, at: [83.15, 86.15], w: 0.95, french: 84.75, dorm: 84.85},
  {t0: 87.0, t1: 91.9, at: [88.0, 91.0], w: 0.95, french: 89.55, dorm: 89.6}, {t0: 91.9, t1: 96.8, at: [92.9, 95.95], w: 0.95, french: 94.5, dorm: 94.6}, {t0: 96.8, t1: 101.05, at: [98.1, 99.75], w: 1.1},
  {t0: 101.05, t1: 106.7, at: [102.25, 105.8], w: 1.1, french: 103.95, dorm: 104.0}, {t0: 106.7, t1: 112.5, at: [108.05, 111.5], w: 1.1, french: 109.8, dorm: 109.8}, {t0: 112.5, t1: END, at: [113.7], w: 1.0, french: 115.45, dorm: 115.4},
];
const ROWS: P2[] = [[4.5, 6.45], [7.5, 9.4], [10.45, 12.4]];
function row(b: BuildingTools, F: Front, W: Front) {
  for (const {t0, t1, at, w, french, dorm} of HOUSES) {
    const low = t0 >= STEP ? 0.4 : 0, foot = 3.35 - low, arch = t0 < 73, side = ROWS.flatMap(([y0, y1]) => at.map(t => H(t, w, y0 - low, y1 - low))), tall = french ? ROWS.map(([y0, y1]) => H(french, 1.04, y0 - low - 0.62, y1 - low)) : [], holes = [...side, ...tall];
    if (dorm) F.wall(rect(t0, t1, foot, 13.4 - low), holes, C.brick, 0, 0.18); else gable(F, t0, t1, foot, holes, low);
    for (const h of side) { sash(F, h, {split: 0.62}); sillAt(F, h, C.stone); bar(F, h, 0.32); }
    for (const h of tall) { sash(F, h, {split: 0.74, bars: [1, arch ? 0 : 1]}); F.box(h.t - 0.42, h.t + 0.42, h.y0 + 0.1, h.y0 + 0.5, -0.12, -0.02, C.frame); sillAt(F, h, C.stone); flatRail(F, h.t, h.y0); }
    for (const h of holes) if (arch) { const l: Hole = {t: h.t, w: h.w + 0.04, y0: h.y1 + 0.01, y1: h.y1 + 0.27, rise: 0.2, seg: 4}; F.face(outline(l), [], 0.045, C.mosaic); for (const k of [-0.3, 0, 0.3]) F.patch(h.t + k - 0.05, h.t + k + 0.05, h.y1 + 0.05, h.y1 + 0.14, 0.085, C.head); F.hood(l, C.head, 0.2, 0.06); } else brickHead(F, h, C.head, 0.24, 0.045);
    if (dorm) hoist(F, dorm, 13.95 - low, t0 === 36.0 || t0 >= 91 ? 1.75 : 1.45);
  }
  // toothed brick frieze and cream gutter, between the gables and round the Lootsstraat corner; the zinc edge of the deck above
  const y = 12.72, run = (line: P2[], v: number, dents: [Front, number, number][]) => {
    for (const [f, a, e] of dents) { f.box(a, e, y - v, y - v + 0.08, 0, 0.06, C.head); f.dentils(a + 0.05, e - 0.05, y - v + 0.08, y - v + 0.24, 0.48, 0.5, 0.1, C.head); f.box(a, e, y - v + 0.24, y - v + 0.33, 0, 0.13, C.head); f.box(a, e, y - v + 0.33, y - v + 0.45, 0, 0.09, C.brick); f.box(a, e, y - v + 0.45, y - v + 0.7, 0, 0.2, C.brick); }
    sweep(b, line, [[0, 13.4 - v], [0.24, 13.4 - v], [0.26, 13.52 - v], [0.34, 13.6 - v], [0.36, 13.68 - v], [0.5, 13.86 - v], [0.52, 13.95 - v], [-0.12, 13.95 - v], [-0.12, 13.7 - v]], C.stone); ledge(b, line, 13.2 - v, TOP, 1.25, C.zinc);
  };
  for (const [a, e] of [[BLOCK, 26.95], [31.05, 45.75], [54.15, 73.85], [STEP, 96.8]]) run([P(a), P(e)], a === STEP ? 0.4 : 0, [[F, a, e]]); run([P(101.05), P(END), P(END, -10)], 0.4, [[F, 101.05, END], [W, 0, 10]]);
  sweep(b, [P(END, -10), P(END, -WEST)], [[0, 13.0], [0.24, 13.0], [0.5, 13.46], [0.52, 13.55], [-0.12, 13.55], [-0.12, 13.2]], C.stone);
}
/** The flat iron railing across a French window: two rails wider than the opening and thin bars. */
function flatRail(F: Front, t: number, y0: number) {
  const a = t - 0.66, e = t + 0.66; F.box(a, e, y0 + 1.02, y0 + 1.07, 0.1, 0.15, C.conc); F.box(a, e, y0 + 0.14, y0 + 0.18, 0.1, 0.15, C.conc);
  for (let k = 0; k < 8; k++) { const u = t - 0.5 + k / 7; F.patch(u - 0.014, u + 0.014, y0 + 0.18, y0 + 1.02, 0.13, C.conc); } for (const u of [a + 0.03, e - 0.06]) F.box(u, u + 0.03, y0 + 1.03, y0 + 1.06, 0, 0.1, C.conc);
}
/** A square zinc dormer over the gutter: two lights at its foot, a tall blind head and the long hoist beam. */
function hoist(F: Front, t: number, y0: number, h: number) {
  const w = 0.68, o = -0.05, win = H(t, 1.0, y0 + 0.1, y0 + 0.82); F.slab(rect(t - w, t + w, y0 - 0.2, y0 + h), -1.35, o, C.zinc, [outline(win)]); F.face(rect(t - w, t + w, y0, y0 + 0.92), [outline(win)], o + 0.06, C.stone); F.rim(rect(t - w, t + w, y0, y0 + 0.92), o, o + 0.06, C.stone);
  F.patch(win.t - 0.5, win.t + 0.5, win.y0, win.y1, o - 0.08, 'glass'); F.box(t - 0.05, t + 0.05, win.y0, win.y1, o - 0.08, o + 0.03, C.stone); F.box(t - w - 0.06, t + w + 0.06, y0 + h, y0 + h + 0.08, -1.35, o + 0.08, C.zinc); beam(F, t, y0 + h - 0.45, o);
}
/** The gable houses: the whole wall up to its gable, arched attic windows, coping, niches and a tablet between the double ones. */
function gable(F: Front, t0: number, t1: number, foot: number, holes: Hole[], low: number) {
  const m = (t0 + t1) / 2, pair = t1 - t0 > 6, hi = pair && t0 > 70, sh = low ? 13.55 : 13.95, top = pair ? hi ? 16.2 : 15.8 : low ? 16.05 : 16.2, half = pair ? hi ? 2.35 : 2.25 : 0.14, u = hi ? 77.95 : m;
  const line: P2[] = [[t0, sh], [t0 + 0.42, sh], [u - half, top], [u + half, top], [t1 - 0.42, sh], [t1, sh]], y = pair ? hi ? 13.2 : 12.8 : low ? 13.0 : 13.2, attic = (pair ? hi ? [75.85, 80.0] : [48.0, 52.1] : [m]).map((t): Hole => ({t, w: 1.06, y0: y, y1: y + 1.98, rise: 0.53, seg: 10}));
  const niches = pair ? [-0.6, -0.2, 0.2, 0.6].map((d): Hole => ({t: u + d, w: 0.24, y0: y + 0.95, y1: y + 1.75, rise: 0.12, seg: 6})) : [];
  F.wall([[t0, foot], [t1, foot], ...[...line].reverse()], [...holes, ...attic, ...niches], C.brick, 0, 0.18); for (const h of niches) { F.blind(h, C.brick, 0.1); F.box(h.t - 0.06, h.t + 0.06, h.y0 - 0.16, h.y0, 0, 0.09, C.head); }
  const back = [...line]; for (let i = 1; i < back.length - 2; i++) F.tris([[back[i][0], sh, -0.35], [back[i][0], back[i][1], -0.35], [back[i + 1][0], back[i + 1][1], -0.35], [back[i][0], sh, -0.35], [back[i + 1][0], back[i + 1][1], -0.35], [back[i + 1][0], sh, -0.35]], C.brick);
  coping(F, line, C.head, 0.12, 0.09, -0.4); for (const k of [t0, t1 - 0.42]) F.box(k, k + 0.42, sh - 0.3, sh + 0.16, -0.38, 0.16, C.head);
  for (const h of attic) { sash(F, h, {split: 0.56}); sillAt(F, h, C.stone); brickHead(F, h, C.head, 0.2, 0.05); bar(F, h, 0.3); beam(F, h.t, Math.min(top - 0.35, h.y1 + (pair ? 0.5 : 0.62))); }
  if (pair) F.box(u - 0.45, u + 0.45, y + 2.12, y + 2.68, 0, 0.06, C.stone); else F.box(m - 0.17, m + 0.17, top - 0.05, top + 0.32, -0.38, 0.12, C.head);
}

// ---- ground floors ------------------------------------------------------------------------------------------------------------------------------------
/** Per house: colour of the front, the stair or shop door, the open shop bay. 357 is a home: its window stays with the building. */
const FRONTS: {t0: number; t1: number; c: Col; doors: [number, number, Col, boolean?][]; bays: P2[]; board?: Col}[] = [
  {t0: 21.0, t1: 26.95, c: C.step, doors: [[22.35, 0.9, C.black, true]], bays: [[23.2, 26.45]], board: C.black}, {t0: 26.95, t1: 31.05, c: C.black, doors: [[27.85, 0.8, C.wood]], bays: [[28.45, 30.75]]},
  {t0: 31.05, t1: 36.0, c: C.wood, doors: [[32.05, 0.95, C.wood, true]], bays: [[32.95, 35.75]]}, {t0: 36.0, t1: 40.9, c: C.wood, doors: [[36.9, 0.95, C.wood]], bays: [[37.75, 40.55]]}, {t0: 40.9, t1: 45.75, c: C.wood, doors: [[41.95, 0.85, C.lead]], bays: [[42.75, 45.5]]},
  {t0: 45.75, t1: 50.0, c: C.wood, doors: [], bays: [[46.2, 49.4]]}, {t0: 50.0, t1: 54.15, c: C.stone, doors: [[50.85, 0.9, C.wood]], bays: [[51.5, 53.75]]}, {t0: 54.15, t1: 59.0, c: C.wood, doors: [[55.2, 0.95, C.black, true]], bays: [[56.05, 58.75]], board: C.zinc},
  {t0: 59.0, t1: 63.95, c: C.wood, doors: [[60.25, 0.9, C.wood]], bays: [[61.0, 63.65]]}, {t0: 63.95, t1: 68.9, c: C.black, doors: [[64.7, 0.8, C.wood]], bays: [[65.35, 68.55]]}, {t0: 68.9, t1: 73.85, c: C.wood, doors: [[70.2, 0.95, C.black, true]], bays: [[70.95, 73.45]]},
  {t0: 73.85, t1: 78.0, c: C.wood, doors: [[76.9, 0.9, C.black, true]], bays: [[74.2, 76.25]]}, {t0: 78.0, t1: STEP, c: C.wood, doors: [[78.75, 0.85, C.wood]], bays: [[79.4, 81.7]], board: C.stone}, {t0: STEP, t1: 87.0, c: C.wood, doors: [[83.15, 0.95, C.wood]], bays: [[84.0, 86.75]]},
  {t0: 87.0, t1: 91.9, c: C.wood, doors: [[88.05, 0.95, C.wood, true]], bays: [[88.95, 91.55]]}, {t0: 91.9, t1: 96.8, c: C.wood, doors: [[93.05, 0.9, C.black, true]], bays: [[93.8, 96.45]]}, {t0: 96.8, t1: 101.05, c: C.wood, doors: [[97.6, 0.8, C.wood]], bays: [[98.25, 100.6]]},
  {t0: 101.05, t1: 106.7, c: C.wood, doors: [[102.05, 0.9, C.wood, true]], bays: [[102.8, 106.35]]}, {t0: 106.7, t1: 112.5, c: C.wood, doors: [[107.75, 0.9, C.wood]], bays: []}, {t0: 112.5, t1: END, c: C.wood, doors: [[113.25, 0.75, C.wood]], bays: [[114.1, 117.2]]},
];
const LEAD = (v: number): P2[] => [[0, 3.32 - v], [0.36, 3.32 - v], [0.46, 3.36 - v], [0.46, 3.44 - v], [0.36, 3.6 - v], [0.16, 3.74 - v], [0, 3.8 - v]];
function shops(b: BuildingTools, F: Front) {
  for (const {t0, t1, c, doors, bays, board = c} of FRONTS) {
    const low = t0 >= STEP ? 0.4 : 0, top = 3.35 - low, head = 2.85 - low * 0.6, cut = [...bays, ...(t0 === 106.7 ? [[108.7, 112.0] as P2] : []), ...doors.map(([t, w]): P2 => [t - w / 2, t + w / 2])].sort((p, q) => p[0] - q[0]);
    pui(F, {t0, t1, top, c, head, trim: false, board: false, plinth: C.black, bays, frame: C.wood, lights: t0 === 106.7 ? [H(110.35, 3.2, 0.75, head)] : [], doors: doors.map(([t, w, col, glass]): Door => ({t, w, y: 2.1, top: head, c: col, frame: c === C.wood ? C.wood : C.black, glass}))});
    F.box(t0 + 0.05, t1 - 0.05, head + 0.06, top - 0.02, 0, 0.1, board);
    for (const [a, e] of [[t0, cut[0][0]], [cut[cut.length - 1][1], t1]]) if (e - a > 0.2) F.box(a + 0.04, e - 0.04, 0.42, 1.7, 0, 0.05, C.black); // tiled piers
  }
  F.run(LEAD(0), BLOCK + 0.12, STEP, C.lead); sweep(b, [P(STEP), P(END), P(END, -WEST)], LEAD(0.4), C.lead);
}
/** The west wall on the Lootsstraat. */
function lootsstraat(W: Front) {
  const at = [5.7, 7.85, 9.45, 11.4, 12.9], holes = ROWS.flatMap(([y0, y1]) => at.map(t => H(t, 1.0, y0 - 0.4, y1 - 0.4))), wins = [[1.9, 4.4], [5.3, 7.45], [7.9, 9.95], [11.0, 13.4]].flatMap(([a, e]) => [0, 1].map(k => H(a + (e - a) * (0.25 + k / 2), (e - a) / 2 - 0.08, 0.6, 2.6)));
  W.wall(rect(0, WEST, 2.95, 13.0), holes, C.brick, 0, 0.18); for (const h of holes) { sash(W, h, {split: 0.62}); sillAt(W, h, C.stone); bar(W, h, 0.3); brickHead(W, h, C.head, 0.24, 0.045); }
  pui(W, {t0: 0, t1: WEST, top: 2.95, c: C.wood, head: 2.6, trim: false, board: false, plinth: C.black, frame: C.wood, lights: wins}); W.box(0.05, WEST - 0.05, 2.68, 2.92, 0, 0.1, C.wood);
  W.box(0.1, 1.05, 4.35, 5.65, 0, 0.06, C.stone); W.box(0.18, 0.97, 4.43, 5.57, 0.05, 0.11, C.zinc);
}

// ---- behind -----------------------------------------------------------------------------------------------------------------------------------------
function rear(b: BuildingTools) {
  // white walls between the towers, three floors of long balconies
  for (const [a, e, o] of [[BLOCK, 27.2, -12], [29.3, 50.0, -12], [52.3, 75.8, -12], [80.2, 96.9, -12], [99.2, 101.05, -12], [101.05, 112.5, -10.5]]) {
    const f = new Front(b, P(e, o), P(a, o)), L = f.len, n = Math.round(L / 2.45), pitch = L / n; if (L < 2) { f.patch(0, L, 0, 13.1, 0, C.stone); continue; }
    const cols = Array.from({length: n}, (_, k) => pitch * (k + 0.5)), holes = [4.15, 7.15, 10.15].flatMap(y => cols.map((t, k) => H(t, k % 2 ? 0.85 : 1.75, y + 0.1, y + 2.35)));
    f.wall(rect(0, L, 0, 13.1), holes, C.stone, 0, 0.14); for (const h of holes) sash(f, h, {split: 0.74, bars: h.w > 1 ? [1, 0] : [0, 0], edge: 0.08});
    for (const y of [4.15, 7.15, 10.15]) { f.box(0.02, L - 0.02, y - 0.14, y, 0, 1.15, C.conc); railing(f, 0.02, L - 0.02, y, 1.13, C.stone, 0.3, 0.95); }
    for (let k = 1; k < n / 2; k++) f.box(2 * k * pitch - 0.05, 2 * k * pitch + 0.05, 4.15, 13.0, 1.0, 1.07, C.stone); f.box(0, L, 12.95, 13.15, 0, 0.22, C.stone);
  }
  for (const [a, e] of TOWERS) { const f = new Front(b, P(e, -14.6), P(a, -14.6)), h = [4.8, 7.8, 10.8].flatMap(y => (f.len > 3 ? [1.1, 3.3] : [1.05]).map(t => H(t, 0.8, y, y + 1.35))); f.wall(rect(0, f.len, 0, 13.1), h, C.stone, 0, 0.14); for (const v of h) sash(f, v, {split: 0.6, edge: 0.07}); }
  // the block: capped boards, the balcony stack beside them, the railing of the low terrace
  const g = new Front(b, P(8.6, -19.2), P(0.2, -19.1)); g.box(0, g.len, 15.35, TOP + 0.06, -0.3, 0.09, C.stone); for (const t of [0, g.len - 0.2]) g.box(t, t + 0.2, 0, 15.35, 0, 0.09, C.stone); for (let y = 1; y < 15; y += 1) g.box(0.2, g.len - 0.2, y, y + 0.05, 0, 0.05, C.lead);
  const m = new Front(b, P(BLOCK, -14), P(15, -14)), wide = [4.9, 7.9, 10.9].flatMap(y => [H(1.5, 1.9, y - 0.65, y + 1.4), H(4.4, 1.9, y, y + 1.4)]); m.wall(rect(0, m.len, 4.1, 12.9), wide, C.block, 0, 0.14); for (const h of wide) sash(m, h, {split: 0, bars: [1, 0]}); for (const y of [7.15, 10.15]) { m.box(0.1, 2.9, y - 0.2, y, 0, 1.2, C.conc); railing(m, 0.1, 2.9, y, 1.18, C.stone, 0.2); }
  const k = new Front(b, P(12.9, -19.2), P(8.6, -19.2)); for (const y of [4.1, 7.1, 10.1]) { k.box(2.5, 4.25, y - 0.2, y, 0, 1.1, C.conc); railing(k, 2.5, 4.25, y, 1.08, C.stone, 0.15); }
  const t = new Front(b, P(BLOCK, -19.2), P(12.9, -19.2)); railing(t, 0.02, t.len - 0.02, 4.1, -0.08, C.stone, 0.2);
}
