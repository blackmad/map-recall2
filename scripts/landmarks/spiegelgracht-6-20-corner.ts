/**
 * The corner house at the south end of Spiegelgracht 6-20 (BAG 0363100012177134): three bays over a shop on the canal, and a long brick side
 * wall on the alley with paired sash windows, two round lights, a shuttered hatch, a white gutter and a curved parapet at the corner.
 *
 * Side wall read on a metre grid flattened from four Gemeente Amsterdam panoramas (CC BY 4.0) recording_2025-07-14_05-25-22_01292, _01293,
 * _00413 and _00414, which agree to 0.1 m. The outline's 1 m step out along that wall is a low shed, not the house (its roof is at 1.1 to 1.6 m
 * in 3DBAG). Roof: 3DBAG, eaves 9.5, ridge 12.7 to 13.4, running back from the canal. Canal front: spiegelgracht-6-20-builder.ts.
 * INFERRED: the flat roof over the front room.
 */
import type {BuildingTools} from './cultural-builders';
import {deck, Front, opening, openShop, outline, rect, roof, solidBox, type Col, type Hole, type P2} from './masonry-front-kit';

export const CORNER_PAND = 6;
const BRICK: Col = 'brick', WHITE: Col = 'stone', FRAME: Col = 'frame', LEAD: Col = 'concrete';
/** Outline without the shed: canal corner, party wall at the canal, party wall at the back, back corner on the alley. */
const A: P2 = [-3.42, 18.27], B: P2 = [-1.38, 14.71], C: P2 = [-6.4, 10.7], D: P2 = [-8.7, 12.8];
const EAVE = 9.5, RIDGE = 12.9, TOP = 12.3, PARAPET = 5.65, DECK = 11.0;

/** Windows of the alley wall, from its far end towards the canal. */
export const SIDE_LIGHTS: {t: [number, number]; y: [number, number]; lights: number; transom: number}[] = [
  ...([[1.7, 3.66], [4.15, 6], [6.65, 8.55]] as [number, number][]).map(y => ({t: [0.74, 2.66] as [number, number], y, lights: 4, transom: y[0] + (y[1] - y[0]) * 0.55})),
  ...([[4.35, 6.05], [6.65, 8.55]] as [number, number][]).map(y => ({t: [6.3, 7.2] as [number, number], y, lights: 2, transom: y[0] + (y[1] - y[0]) * 0.55})),
];
export const ROUND_LIGHTS: P2[] = [[3.44, 5.7], [3.44, 8.2]];
const circle = ([t, y]: P2, r: number): P2[] => Array.from({length: 16}, (_, k) => [t + r * Math.cos(k * Math.PI / 8), y + r * Math.sin(k * Math.PI / 8)]);

function alleyWall(b: BuildingTools) {
  const F = new Front(b, D, A), L = F.len;
  const holes = SIDE_LIGHTS.map(w => opening(w.t[0], w.t[1], w.y[0], w.y[1])), hatch = opening(3.27, 3.93, 1.96, 3.68), shop = opening(6.45, 7.3, 0.75, 3.7);
  // the parapet: level, then swinging up to the corner
  const crown: P2[] = [[L, 12.12], [7.4, 12.2], [7.15, 12.12], [6.85, 11.75], [6.55, 11.35], [6.25, 11.12], [PARAPET, 11.05]];
  const brick: P2[] = [[0, 0], [6.06, 0], [6.06, 4.1], [L, 4.1], ...crown, [PARAPET, EAVE], [0, EAVE]];
  const cut = [...[...holes, hatch].map(h => outline(h)), ...ROUND_LIGHTS.map(c => circle(c, 0.4))];
  F.face(brick, cut, 0, BRICK); for (const c of cut) F.rim(c, -0.2, 0, BRICK, true);
  F.wall(rect(6.06, L, 0, 4.1), [shop], WHITE, 0, 0.2);
  // back of the parapet, its lead cheek and coping
  const ring: P2[] = [[PARAPET, EAVE], [L, EAVE], ...crown];
  F.rim(ring, -0.3, 0, LEAD); F.tris([...crown].slice(1).flatMap((q, i) => { const p = crown[i]; return [[p[0], EAVE, -0.3], [q[0], EAVE, -0.3], [q[0], q[1], -0.3], [p[0], EAVE, -0.3], [q[0], q[1], -0.3], [p[0], p[1], -0.3]] as [number, number, number][]; }), BRICK);
  crown.slice(1).forEach((q, i) => { const p = crown[i]; F.slab([[q[0], q[1] - 0.09], [p[0], p[1] - 0.09], [p[0], p[1] + 0.02], [q[0], q[1] + 0.02]], 0, 0.06, BRICK); });
  // paired sashes with a white post between them, flat brick heads, white sills
  SIDE_LIGHTS.forEach((w, i) => {
    const h = holes[i], [t0, t1] = w.t, pair = w.lights === 4;
    F.glaze(h, {frame: FRAME, glass: 'glass', depth: 0.2, lights: w.lights, transoms: [w.transom], bar: 0.07}, 0);
    if (pair) solidBox(F, h.t - 0.09, h.t + 0.09, w.y[0], w.y[1], -0.19, -0.05, WHITE);
    F.box(t0 - 0.05, t1 + 0.05, w.y[0] - 0.09, w.y[0], 0, 0.08, WHITE);
    F.box(t0 - 0.12, t1 + 0.12, w.y[1], w.y[1] + 0.22, 0, 0.035, 'red');
  });
  for (const c of ROUND_LIGHTS) {
    F.face(circle(c, 0.4), [], -0.2, 'glass'); F.face(circle(c, 0.4), [circle(c, 0.32)], -0.12, WHITE); F.rim(circle(c, 0.32), -0.2, -0.12, WHITE, true);
    F.patch(c[0] - 0.02, c[0] + 0.02, c[1] - 0.33, c[1] + 0.33, -0.15, FRAME);
  }
  // shuttered hatch
  F.patch(3.27, 3.93, 1.96, 3.68, -0.12, 'dark'); F.box(3.22, 3.98, 1.88, 1.96, 0, 0.07, WHITE);
  // the shop turns the corner: its side window, corner posts and entablature
  F.glaze(shop, {frame: FRAME, glass: 'glass', depth: 0.2, lights: 2, transoms: [1.7, 2.7], bar: 0.07}, 0);
  F.box(6.0, L + 0.12, 3.85, 4.1, 0, 0.14, WHITE); F.box(6.0, L + 0.06, 4.1, 4.22, 0, 0.08, WHITE); F.box(6.06, 6.36, 0, 3.85, 0, 0.05, WHITE); F.box(L - 0.24, L, 0, 3.85, 0, 0.05, WHITE);
  // white gutter on a deep board, wall ties, the drainpipe at the far end
  F.box(0, PARAPET, 9.0, 9.45, 0, 0.12, WHITE); F.run([[0, 9.4], [0.2, 9.4], [0.38, 9.62], [0.38, 9.8], [0, 9.8]], 0, PARAPET + 0.05, WHITE);
  for (const [t, y] of [[0.35, 8.6], [2.8, 8.6], [4.0, 8.6], [5.0, 8.6], [0.35, 6.05], [2.8, 6.05], [4.7, 6.05], [2.8, 3.6], [4.7, 3.6], [5.4, 3.6], [6.2, 10.6], [7.2, 10.6]]) F.box(t - 0.03, t + 0.03, y - 0.25, y + 0.25, 0, 0.045, 'dark');
  F.column(0.12, 0.08, 0, 9.4, 0.06, LEAD);
}

/** The grey shed and cellar stair along the foot of the alley wall. */
function shed(b: BuildingTools) {
  const F = new Front(b, D, A), out = 1.02;
  const win = [opening(0.25, 0.95, 0.35, 0.95), opening(1.2, 1.9, 0.35, 0.95)], G = new Front(b, F.at(0, out), F.at(2.4, out));
  G.wall(rect(0, 2.4, 0, 1.15), win, LEAD, 0, 0.12); for (const h of win) G.glaze(h, {frame: WHITE, glass: 'glass', depth: 0.12, lights: 2, bar: 0.06}, 0);
  F.quad([-0.08, 1.12, out + 0.12], [2.4, 1.12, out + 0.12], [2.4, 1.6, 0], [-0.08, 1.6, 0], LEAD);
  F.tris([[0, 0, 0], [0, 0, out], [0, 1.14, out], [0, 0, 0], [0, 1.14, out], [0, 1.6, 0]], LEAD);
  F.slab([[2.4, 0], [5.1, 0], [5.1, 0.35], [3.9, 1.62], [2.4, 1.62]], 0, out, LEAD);
  F.tris([[2.4, 0, 0], [2.4, 0, out], [2.4, 1.62, out], [2.4, 0, 0], [2.4, 1.62, out], [2.4, 1.62, 0]], LEAD);
  F.patch(2.95, 3.35, 0.65, 1.2, out + 0.015, 'dark');
  for (let k = 0; k < 9; k++) F.box(2.5 + k * 0.17, 2.53 + k * 0.17, 1.62, 1.8, out - 0.08, out - 0.05, 'dark');
}

function canalFront(b: BuildingTools) {
  const F = new Front(b, A, B), L = F.len, bay: Hole = opening(2.15, 3.95, 0.1, 3.7), door = opening(0.8, 1.7, 0.25, 3.7);
  const ups = ([[4.2, 5.85], [6.6, 8.3], [9.25, 10.4]] as P2[]).flatMap(y => [1.06, 2.28, 3.5].map(s => opening(s - 0.4, s + 0.4, y[0], y[1])));
  F.wall(rect(0, L, 0, 4.1), [door, bay], WHITE, 0, 0.24); F.wall(rect(0, L, 4.1, TOP), ups, BRICK, 0, 0.17);
  openShop(F, 2.15, 3.95, [0.1, 3.7], WHITE);
  F.glaze(door, {frame: FRAME, glass: 'dark', depth: 0.24, lights: 1, transoms: [2.7], bar: 0.08}, 0);
  for (const h of ups) { F.glaze(h, {frame: FRAME, glass: 'glass', depth: 0.17, lights: 2, transoms: [(h.y0 + h.y1) / 2], bar: 0.07}, 0); F.box(h.t - 0.5, h.t + 0.5, h.y0 - 0.08, h.y0, 0, 0.07, WHITE); }
  // back of the wall above the roof
  const M = new Front(b, F.at(L, -0.3), F.at(0, -0.3)); M.patch(0, L, DECK, TOP, 0, BRICK); F.quad([0, TOP, 0], [L, TOP, 0], [L, TOP, -0.3], [0, TOP, -0.3], LEAD);
}

export function cornerHouse(b: BuildingTools) {
  alleyWall(b); shed(b); canalFront(b);
  const mid = (p: P2, q: P2, k = 0.5): P2 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], back = mid(C, D);
  // the front room, two metres deep, stands to the parapets under a flat lead roof; the tiled saddle runs from it to the back
  const W = new Front(b, D, A), a1 = W.at(PARAPET), k = 1 - PARAPET / W.len, b1 = mid(B, C, k), m1 = mid(a1, b1), S = new Front(b, b1, a1);
  // party wall to the next house and the back gable
  const P = new Front(b, B, C); P.patch(0, P.len * k, 0, DECK, 0, BRICK); P.patch(P.len * k, P.len, 0, EAVE, 0, BRICK);
  S.face([[0, EAVE], [S.len, EAVE], [S.len, DECK], [0, DECK]], [], 0, LEAD); deck(b, [A, B, b1, a1], DECK, LEAD); S.face([[S.len * 0.25, DECK], [S.len * 0.75, DECK], [S.len / 2, RIDGE]], [], 0, LEAD); new Front(b, a1, b1).face([[S.len * 0.25, DECK], [S.len * 0.75, DECK], [S.len / 2, RIDGE]], [], 0, LEAD);
  const G = new Front(b, C, D); G.face([[0, 0], [G.len, 0], [G.len, EAVE], [G.len / 2, RIDGE], [0, EAVE]], [], 0, BRICK);
  const v = (p: P2, y: number): [number, number, number] => [p[0], y, p[1]];
  roof(b, [v(D, EAVE), v(a1, EAVE), v(m1, RIDGE), v(back, RIDGE)], 'ochre'); roof(b, [v(b1, EAVE), v(C, EAVE), v(back, RIDGE), v(m1, RIDGE)], 'ochre');
  // the small white dormer over the alley and the chimney
  const F = W;
  F.box(1.25, 2.15, 9.75, 10.75, -1.6, -0.45, WHITE); F.box(1.15, 2.25, 10.75, 10.85, -1.7, -0.32, LEAD); F.box(1.4, 2.0, 9.95, 10.6, -0.45, -0.42, FRAME);
  F.box(2.2, 3.1, 11.5, 13.6, -2.0, -1.5, BRICK); F.box(2.15, 3.15, 13.6, 13.7, -2.05, -1.45, LEAD);
}
