import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {bracket, brickHead, coping, cornice, course, dormer, drawCells, flat, frontGable, hipped, ledge, mansard, pui, rays, rowPlan, saddle, sash, sill, slope, sweep, tympanum, type Cell, type Door, type Pui} from './shop-row-kit';

/**
 * Kinkerstraat 49A-63 (9 BAG panden, 1886-1893), from the Da Costastraat to the Bilderdijkstraat.
 *
 * Read off Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto each wall: recording_2025-07-31_10-53-44_00670 (49A),
 * recording_2025-06-30_05-16-46_00480 and _00481 (51), _00478 and _00479 (53-53A), _00477 (55), _00475 (57-59), _00473 (61-63),
 * b_20241129_0829_Track26_Sphere_00040 (49A, side street), recording_2025-07-31_08-46-40_02012 (63, Bilderdijkstraat). Heights are above
 * the pavement, which lies half a metre over the panoramas' zero.
 *  - 49A: stepped gables on both streets, white courses, round tiled arches on the top floor, a chimney shaft climbing the front gable.
 *  - 51: four fronts behind one oxblood shop: a narrow bay, a gable with shoulders, a flat bay and a stepped gable, all with fans of white stone.
 *  - 53-53A: short white courses beside every window, shell lunettes, a toothed cornice left and a pointed gable right.
 *  - 55-63: three-window houses with white keystones under deep white cornices, each with its hoist dormer; 57, 59 and 63 have arched heads
 *    with white springers and courses. 63 turns the corner under a red-tiled mansard, its shop plastered old rose on the side.
 * Outline: BAG. Roof shapes and heights: 3DBAG. The court has no public view: plain windows, inferred.
 */
const C = {
  brick: 'brick', warm: 'ochre', arch: 'pink', stone: 'stone', frame: 'frame', white: 'blue', ink: 'paintBlack', red: 'red', rose: 'green', wood: 'bronze',
  tile: 'copper', slate: 'slate', deck: 'concrete', step: 'gold',
} as const satisfies Record<string, Col>;
const plan = rowPlan([27.533, -20.337], [-26.527, 5.003]);
/** Row plan point: s along the street from the Da Costastraat, o out of the front wall. */
const P = (s: number, o = 0) => plan(s, o - 0.04);
const E1 = plan(0.42, -5.33), END = P(60.32), S2 = plan(60.84, -12.39);
const door = (t: number, w = 0.8, y = 2.3, top = 3.0, c: Col = C.ink, frame: Col = C.white): Door => ({t, w, y, top, c, frame}), pane = (a: number, e: number, y0: number, y1: number): Hole => ({t: (a + e) / 2, w: e - a, y0, y1});

export function buildKinkerstraat49_63(_w: number, _d: number, b: BuildingTools) {
  const F = new Front(b, P(0), END);
  roofs(b); corner49(b, F); rosie(b, F); twins(b, F); ROW.forEach(h => house(b, F, h)); corner63(b);
}

// ---- roofs, court ------------------------------------------------------------------------------------------------------------------------------
function roofs(b: BuildingTools) {
  const cells: Cell[] = [], R = plan;
  // 49A and 51 are one room deep: a ridge along the street
  for (const [a, e, a2, e2] of [[0, 8.8, 0.42, 8.92], [8.8, 22.09, 8.92, 22.25]]) {
    const m = -2.7, am = a + (a2 - a) / 2, em = e + (e2 - e) / 2;
    cells.push(slope([[P(a), 13.3], [P(e), 13.3], [R(em, m), 17.6], [R(am, m), 17.6]], C.slate, C.brick), slope([[R(am, m), 17.6], [R(em, m), 17.6], [R(e2, -5.38), 14.2], [R(a2, -5.38), 14.2]], C.slate, C.brick));
  }
  // 53 and 53A: ridges running back, a low wing behind
  cells.push(...hipped(P(22.09), P(26.15), P(24.1, -3), [R(22.0, -11.2), R(26.42, -11.2), R(24.2, -11.2)], 13.4, 17.7, C.slate, C.brick), ...hipped(P(26.15), P(30.4), P(28.3, -3), [R(26.46, -12.7), R(30.9, -12.7), R(28.6, -12.7)], 13.4, 17.7, C.slate, C.brick));
  cells.push(flat([R(22.0, -11.2), R(26.42, -11.2), R(26.55, -16.39), R(21.97, -16.4)], 2.6, C.deck, C.brick, true), flat([R(26.46, -12.7), R(30.9, -12.7), R(30.98, -16.37), R(26.55, -16.39)], 2.6, C.deck, C.brick, true));
  const rear = [30.9, 36.67, 42.82, 48.73, 54.86], cols = {tile: C.slate, deck: C.deck, wall: C.warm};
  ROW.slice(0, 4).forEach((h, i) => { const street = [P(h.t0), P(h.t1)]; cells.push(...mansard(street, [R(rear[i + 1], -12.8 + 0.05 * i), R(rear[i], -12.8 + 0.05 * i)], h.eave[1] - 0.05, 16.0, 1.0, cols)); ledge(b, street, h.eave[1] - 0.05, 16.0, 1.0, C.stone); });
  const st = [P(54.51), END, S2]; cells.push(...mansard(st, [R(54.86, -12.6)], 14.55, 16.7, 0.85, {...cols, tile: C.tile})); ledge(b, st, 14.55, 16.7, 0.85, C.stone);
  drawCells(b, cells, [[P(0), END], [E1, P(0)], [END, S2]], {rows: [[1.0, 2.8], [4.3, 6.1], [7.3, 9.1], [10.2, 12.0]], frame: C.frame, above: true});
}

// ---- walls ------------------------------------------------------------------------------------------------------------------------------------
const key = (F: Front, t: number, y: number, h = 0.3) => F.slab([[t - 0.08, y], [t + 0.08, y], [t + 0.12, y + h], [t - 0.12, y + h]], 0, 0.1, C.stone);
/** Lily-shaped wall anchors. */
const irons = (F: Front, ts: number[], ys: number[]) => { for (const t of ts) for (const y of ys) { F.box(t - 0.03, t + 0.03, y - 0.16, y + 0.2, 0, 0.055, C.ink); F.box(t - 0.11, t + 0.11, y + 0.06, y + 0.13, 0, 0.065, C.ink); } };
/** White courses across a wall, broken at its openings. */
const bands = (F: Front, t0: number, t1: number, ys: number[], holes: Hole[], th = 0.14, grow = 0) => { for (const y of ys) course(F, t0, t1, {y0: y, y1: y + th, c: C.stone, out: 0.04}, holes, grow); };
/** A window with whatever fills its head: a shell or tile field between the lintel and the crown `up`. */
type Win = [t: number, w: number, y0: number, y1: number, up?: number];
const hole = ([t, w, y0, y1, up]: Win): Hole => ({t, w, y0, y1: up ?? y1, rise: up ? Math.min(w / 2, up - y1 + 0.02) : 0, seg: 8});
function win(F: Front, v: Win, bars: [number, number] = [1, 0]) {
  const h = hole(v), [t, , , y1, up] = v; sash(F, up ? {...h, y1, rise: 0} : h, {split: 0.6, bars, edge: 0.09});
  if (up) { tympanum(F, h, y1, C.stone, C.white); F.hood(h, C.arch, 0.22, 0.075); key(F, t, up + 0.01, 0.26); }
}
/** Steps of a gable, from its foot up: half width and height pairs. */
const stepped = (c: number, steps: P2[], foot: number): P2[] => {
  const right = steps.flatMap(([h, y], i): P2[] => [[c + h, i ? steps[i - 1][1] : foot], [c + h, y]]); return [...right, ...[...right].reverse().map(([t, y]): P2 => [2 * c - t, y])];
};
function steps(F: Front, c: number, st: P2[], foot: number, holes: Hole[]) {
  frontGable(F, stepped(c, st, foot), holes, C.brick, 0.34);
  st.forEach(([h, y], i) => { const n = st[i + 1]?.[0] ?? 0; for (const [a, e] of n ? [[c - h - 0.05, c - n], [c + n, c + h + 0.05]] : [[c - h - 0.05, c + h + 0.05]]) F.box(a, e, y - 0.02, y + 0.12, -0.4, 0.07, C.stone); });
}
const beam = (F: Front, t: number, y: number, c: Col = C.ink) => F.box(t - 0.06, t + 0.06, y, y + 0.16, 0, 1.1, c);

// ---- 49A ----------------------------------------------------------------------------------------------------------------------------------------------
function corner49(b: BuildingTools, F: Front) {
  const S = new Front(b, E1, P(0)), L = S.len, foot = 3.75, ys = [5.35, 6.28, 8.05, 8.95, 10.75, 11.6], t1 = 8.8;
  const wins = (ts: number[], w: number, up: number): Win[] => ts.flatMap((t): Win[] => [[t, w, 4.5, 6.2, 6.32], [t, w, 7.42, 9.12, 9.24], [t, w, 10.25, 12.0, up]]);
  const wall = (G: Front, a: number, e: number, v: Win[], top: number) => {
    const hs = v.map(hole), pt = v.length ? [...new Set(v.map(x => x[0]))] : []; G.wall(rect(a, e, foot, top), hs, C.brick, 0, 0.18);
    hs.forEach((h, i) => { const top3 = i % 3 === 2, up = v[i][4] as number; sash(G, {...h, y1: top3 ? v[i][3] : h.y1, rise: top3 ? 0 : h.rise}, {split: 0.42, bars: [0, 1], edge: 0.09}); if (top3) { G.face(outline({...h, y0: v[i][3]}), [], -0.05, C.stone); G.hood(h, C.arch, 0.3, 0.075); } else G.hood(h, C.arch, 0.22, 0.075); key(G, h.t, up + 0.02, 0.27); });
    bands(G, a, e, ys, hs, 0.15); G.box(a, e, 4.22, 4.42, 0, 0.09, C.stone); G.box(a, e, 7.18, 7.34, 0, 0.09, C.stone); for (const t of pt) { G.box(t - 0.5, t + 0.5, 3.84, 4.16, 0, 0.05, C.stone); for (let k = -2; k < 3; k++) G.box(t + k * 0.18 - 0.05, t + k * 0.18 + 0.05, 3.9, 4.1, 0.05, 0.075, C.arch); G.box(t - 0.55, t + 0.55, 10.13, 10.22, 0, 0.1, C.ink); }
  };
  const right = wins([6.2, 7.75], 1.0, 12.52); wall(F, 0, t1, right, 13.5);
  // the chimney shaft climbs the stepped gable over the blind half of the front
  const c = 1.8, st: P2[] = [[1.68, 14.1], [1.42, 14.55], [1.18, 15.1], [0.94, 15.8], [0.68, 16.5], [0.46, 17.3]];
  steps(F, c, st, 13.0, []); F.box(1.35, 2.25, 4.42, 17.45, 0, 0.13, C.brick); F.box(1.28, 2.32, 17.4, 17.55, -0.2, 0.2, C.stone);
  for (const y of [...ys, 9.75, 12.5, 13.1, 13.95, 14.75, 15.65, 16.45]) F.box(1.3, 2.3, y, y + 0.15, 0, 0.175, C.stone); saddle(F, c + 0.15, 1.2, 16.4, 14.9, 2.6, C.slate);
  bands(F, 0, 5.0, [9.75, 12.05], [], 0.15); F.box(3.48, 5.1, 13.0, 13.5, 0, 0.12, C.stone); F.box(3.48, 5.1, 13.4, 13.5, 0, 0.24, C.stone);
  sweep(b, [P(5.1), P(t1)], [[0, 13.0], [0.08, 13.04], [0.1, 13.2], [0.34, 13.3], [0.38, 13.56], [-0.05, 13.56], [-0.05, 13.44]], C.stone); for (const t of [5.3, 6.0, 6.7, 7.35, 8.0, 8.6]) bracket(F, t, 12.72, 13.3, C.stone, 0.14, 0.3);
  dormer(F, 7.1, 13.5, {w: 1.22, h: 1.35, glass: [0.74, 1.05], crown: 'flat', beam: false, depth: 1.9, o: -0.08, cap: C.slate}); F.box(7.95, 8.65, 13.3, 16.0, -1.4, -0.35, C.brick); F.box(7.9, 8.7, 15.95, 16.1, -1.45, -0.3, C.stone);
  irons(F, [5.35, 6.97, 8.5], [6.75, 9.55, 12.75]);
  // side street
  const m = L / 2, side = wins([1.05, m, L - 1.05], 1.02, 12.55); wall(S, 0, L, side, 13.35); irons(S, [0.28, (1.05 + m) / 2, L - (1.05 + m) / 2, L - 0.28], [6.75, 9.65, 12.95]);
  const attic: Hole = {t: m, w: 1.85, y0: 13.6, y1: 15.15, rise: 0.75, seg: 10}, sg: P2[] = [[L / 2, 13.95], [2.27, 14.5], [1.87, 15.2], [1.47, 15.85], [1.07, 16.6], [0.68, 17.3], [0.3, 18.2]];
  steps(S, m, sg, 13.35, [attic]); const lights = [[m - 0.62, 0.42, 14.2], [m, 0.66, 14.85], [m + 0.62, 0.42, 14.2]].map(([t, w, y1]) => rect(t - w / 2, t + w / 2, 13.7, y1));
  S.face(outline(attic), [], -0.135, 'glass'); S.face(outline(attic), lights, -0.07, C.frame); for (const l of lights) S.box((l[0][0] + l[1][0]) / 2 - 0.025, (l[0][0] + l[1][0]) / 2 + 0.025, 13.7, l[2][1], -0.12, -0.06, C.frame);
  S.hood(attic, C.arch, 0.28, 0.06); key(S, m, 15.18, 0.3); S.box(m - 1.05, m + 1.05, 13.46, 13.58, 0, 0.12, C.ink); bands(S, 0.1, L - 0.1, [13.75], [{...attic, w: 2.5}], 0.14); bands(S, m - 1.9, m + 1.9, [14.62], [{...attic, w: 2.3, y1: 16}], 0.14); bands(S, m - 1.0, m + 1.0, [16.0], [], 0.14); beam(S, m, 15.75);
  // white shop front under a dark fascia on both streets
  const g = {top: foot, c: C.white, trim: false, board: false, plinth: false, frame: C.ink, divide: () => ({split: 0, edge: 0.07})} as const;
  pui(F, {nameOnBoard: true, ...g, t0: 0, t1, head: 2.45, bays: [[0.45, 2.98], [5.82, 8.25]], doors: [{...door(4.2, 0.95, 2.05, 2.45, C.white, C.white), glass: true}], piers: [0.2, 3.4, 5.1, 8.55], pierW: 0.3});
  pui(S, {...g, t0: 0, t1: L, head: 2.45, doors: [door(0.72, 0.8, 2.1, 2.42, C.white, C.white)], lights: [pane(1.75, 3.65, 0.35, 2.4)]});
  F.box(0, t1, 2.6, 3.5, 0, 0.1, C.ink); S.box(0, L, 2.6, 3.5, 0, 0.1, C.ink); sweep(b, [E1, P(0), P(t1)], [[0, 3.5], [0.12, 3.52], [0.24, 3.64], [0.26, 3.78], [0, 3.84]], C.stone);
}

// ---- 51 ------------------------------------------------------------------------------------------------------------------------------------------------
function rosie(b: BuildingTools, F: Front) {
  const [t0, t1, foot] = [8.8, 22.09, 4.55], ts = [10.2, 12.8, 14.52, 16.95, 19.45, 21.08], wd = [1.1, 0.98, 0.98, 1.16, 1.0, 1.0], cut = [11.75, 15.5, 18.35];
  const v: Win[] = ts.flatMap((t, i): Win[] => [[t, wd[i], 4.7, 6.3, 6.85], [t, wd[i], 7.5, 9.15], i ? [t, wd[i], 10.35, 11.95, 12.4] : [t, wd[i], 10.05, 11.75]]), hs = v.map(hole);
  F.wall(rect(t0, t1, foot, 13.4), hs, C.brick, 0, 0.2); v.forEach(x => win(F, x)); hs.forEach((h, i) => { F.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.1, h.y0, 0, 0.09, C.stone); if (i % 3 === 1) rays(F, h, C.stone, {n: 5, th: 0.42, w: 0.13, spread: 0.24}); if (i % 3 === 0) for (const k of [-1, 1]) F.box(h.t + k * (h.w / 2 + 0.2) - 0.13, h.t + k * (h.w / 2 + 0.2) + 0.13, 6.25, 6.55, 0, 0.09, C.stone); });
  bands(F, t0, t1, [5.45, 8.35, 11.2, 11.75], hs); F.box(t0, t1, 7.22, 7.36, 0, 0.08, C.stone); for (const [a, e] of [[t0, cut[0]], [cut[0], cut[1]], [cut[1], cut[2]], [cut[2], t1]]) F.box(a + 0.05, e - 0.05, 10.0, 10.12, 0, 0.08, C.stone);
  // narrow bay: a corbel table and a white cornice below the tiles
  F.corbelArches(t0, cut[0], 12.35, 12.75, 0.95, C.brick, C.stone, 0.1); F.box(t0, cut[0], 12.75, 13.1, 0, 0.16, C.stone); F.box(t0, cut[0], 13.1, 13.45, 0, 0.3, C.stone);
  { // gable with shoulders and a tall concave top
    const c = 13.62, half: P2[] = [[1.87, 13.2], [1.87, 14.3], [1.5, 14.55], [1.32, 15.0], [1.3, 16.35], [1.02, 16.5], [0.8, 16.3], [0.5, 17.1], [0.28, 18.2]], attic: Hole = {t: c, w: 0.86, y0: 13.7, y1: 14.95, rise: 0.43, seg: 8};
    frontGable(F, [...half.map(([h, y]): P2 => [c + h, y]), ...[...half].reverse().map(([h, y]): P2 => [c - h, y])], [attic], C.brick, 0.34); win(F, [c, 0.86, 13.7, 14.5, 14.95]); F.box(c - 0.55, c + 0.55, 13.6, 13.7, 0, 0.1, C.stone);
    for (const k of [-1, 1]) { const line = half.slice(1).map(([h, y]): P2 => [c + k * h, y]); coping(F, k < 0 ? line : line.reverse(), C.stone, 0.1, 0.07); F.box(c + k * 1.6 - 0.2, c + k * 1.6 + 0.2, 13.3, 13.75, 0, 0.14, C.stone); F.box(c + k * 1.1 - 0.17, c + k * 1.1 + 0.17, 14.9, 15.25, 0, 0.12, C.stone); }
    F.box(c - 0.3, c + 0.3, 18.18, 18.32, -0.38, 0.09, C.stone); bands(F, c - 1.85, c + 1.85, [14.1], [{...attic, w: 1.3}]); bands(F, c - 1.28, c + 1.28, [15.55], []); beam(F, c, 15.75); saddle(F, c, 1.75, 17.0, 14.1, 2.7, C.slate); F.box(cut[0], cut[1], 12.95, 13.1, 0, 0.09, C.stone);
  }
  { // flat bay with a white fan in a frame
    const h: Hole = {t: ts[3], w: 1.9, y0: 0, y1: 12.62}; rays(F, h, C.stone, {n: 7, th: 0.45, w: 0.14, spread: 0.3}); for (const y of [12.62, 13.1]) F.box(cut[1] + 0.12, cut[2] - 0.12, y, y + 0.1, 0, 0.06, C.stone); F.box(cut[1], cut[2], 13.4, 13.62, -0.3, 0.12, C.ink); F.box(15.95, 16.55, 13.4, 14.1, -1.2, -0.4, C.brick);
  }
  { // stepped gable over the scalloped white frieze
    const c = 20.22, st: P2[] = [[1.87, 14.15], [1.55, 14.9], [1.24, 15.6], [0.93, 16.35], [0.6, 17.15], [0.25, 18.25]], attic: Hole = {t: c, w: 1.0, y0: 13.75, y1: 14.55};
    steps(F, c, st, 13.2, [attic]); sash(F, attic, {split: 0, bars: [1, 0]}); F.box(c - 0.62, c + 0.62, 14.58, 14.7, 0, 0.16, C.stone); rays(F, {...attic, y1: 14.75}, C.stone, {n: 6, th: 0.6, w: 0.12, spread: 0.24});
    F.box(cut[2], t1, 13.12, 13.62, 0, 0.07, C.stone); for (let k = 0; k < 7; k++) F.disc(cut[2] + 0.27 + k * 0.533, 13.36, 0.17, 0.12, C.arch, 8); bands(F, c - 1.5, c + 1.5, [14.35], [{...attic, w: 1.3}]); bands(F, c - 0.9, c + 0.9, [15.85], []); bands(F, c - 0.55, c + 0.55, [16.75], []); beam(F, c, 15.75); saddle(F, c, 1.6, 17.0, 14.1, 2.7, C.slate);
    for (const t of [ts[4], ts[5]]) for (const k of [-1, 1]) { const x = t + k * 0.62; F.slab(k > 0 ? [[x - 0.1, 12.55], [x + 0.1, 12.55], [x + 0.28, 13.05], [x + 0.06, 13.05]] : [[x - 0.1, 12.55], [x + 0.1, 12.55], [x - 0.06, 13.05], [x - 0.28, 13.05]], 0, 0.07, C.stone); }
  }
  // one oxblood shop front under all four
  pui(F, {nameOnBoard: true, t0, t1, top: foot, c: C.red, head: 3.2, bays: [[10.35, 13.45], [14.3, 16.78], [17.55, 20.5]], doors: [door(9.5, 0.9, 2.35, 2.9, C.ink, C.red), door(21.2, 0.8, 2.35, 2.9, C.ink, C.red)], piers: [10.14, 13.88, 17.16, 20.68], pierW: 0.2, trim: false, board: false, plinth: C.red});
  F.box(t0 + 0.02, t1 - 0.02, 4.38, 4.6, 0, 0.16, C.red); F.box(t0 + 0.1, t1 - 0.1, 3.42, 3.5, 0, 0.1, C.red);
}

// ---- 53, 53A ---------------------------------------------------------------------------------------------------------------------------------------------
function twins(b: BuildingTools, F: Front) {
  const [t0, t1, foot] = [22.09, 30.4, 4.75], mid = 26.15, L = [23.5, 25.15], R = [27.37, 28.95], w = 0.92;
  const v: Win[] = [...L.flatMap((t): Win[] => [[t, w, 4.85, 6.35], [t, w, 7.55, 9.05, 9.52], [t, w, 10.5, 11.75]]), ...R.flatMap((t): Win[] => [[t, w, 4.85, 6.4, 6.6], [t, w, 7.55, 9.05, 9.52], [t, w, 10.5, 11.75, 12.2]])], hs = v.map(hole);
  F.wall(rect(t0, t1, foot, 13.7), hs, C.brick, 0, 0.2); v.forEach(x => win(F, x, [0, 0])); for (const h of hs) if (h.y0 < 5) rays(F, h, C.stone, {n: 5, th: 0.46, y: 0.12, w: 0.12, spread: 0.26});
  // short courses beside every window, long ones at the sills
  for (const t of [...L, ...R]) bands(F, Math.max(t0, t - 0.86), t + 0.8, t < mid ? [5.2, 5.6, 6.0, 7.9, 8.3, 8.7, 9.1, 10.85, 11.25, 11.65] : [5.6, 8.5, 9.35, 11.4], hs, 0.13); bands(F, t0, t1, [6.65], hs, 0.12, 0.3); for (const [y, h] of [[4.72, 0.13], [7.4, 0.15], [10.35, 0.14]]) F.box(t0, t1, y, y + h, 0, 0.1, C.stone);
  // toothed cornice on the left
  F.box(t0, mid, 12.45, 12.62, 0, 0.1, C.stone); for (let k = 0; k < 9; k++) { const t = t0 + 0.24 + k * 0.45; F.run([[0, 12.62], [0.1, 12.66], [0.42, 13.4], [0, 13.4]], t - 0.09, t + 0.09, k % 2 ? C.deck : C.arch); } F.box(t0, mid, 13.38, 13.62, 0, 0.5, C.deck); F.box(t0, mid, 13.62, 13.86, -0.1, 0.38, C.deck);
  dormer(F, 24.2, 13.8, {w: 1.3, h: 0.95, glass: [0.8, 0.7], crown: 'arch', depth: 2.2, o: -0.1, c: C.deck, cap: C.slate, beam: false}); beam(F, 24.2, 15.35);
  // pointed gable on the right, on stepped corbels
  const c = 28.2, half = 2.05, attic: Hole = {t: c, w: 0.8, y0: 13.75, y1: 14.9, rise: 0.4, seg: 8};
  frontGable(F, [[c - half, 13.4], [c + half, 13.4], [c + half, 13.9], [c + 1.78, 13.95], [c + 0.22, 17.5], [c - 0.22, 17.5], [c - 1.78, 13.95], [c - half, 13.9]], [attic], C.brick, 0.34); win(F, [c, 0.8, 13.75, 14.45, 14.9], [0, 0]); F.box(c - 0.55, c + 0.55, 13.62, 13.74, 0, 0.12, C.stone);
  coping(F, [[c - 1.78, 13.95], [c - 0.22, 17.5]], C.ink, 0.1, 0.08); coping(F, [[c + 0.22, 17.5], [c + 1.78, 13.95]], C.ink, 0.1, 0.08); F.box(c - 0.28, c + 0.28, 17.45, 17.6, -0.38, 0.1, C.stone); for (const k of [-1, 1]) F.box(c + k * 1.92 - 0.13, c + k * 1.92 + 0.13, 13.85, 14.15, -0.35, 0.1, C.stone);
  bands(F, c - 2, c + 2, [13.45], []); bands(F, c - 1.25, c + 1.25, [14.55], [{...attic, w: 1.1}]); bands(F, c - 0.6, c + 0.6, [15.95], []); beam(F, c, 15.4); saddle(F, c, 1.75, 17.2, 13.9, 3.2, C.slate);
  for (const t of [26.42, 28.16, 29.92]) { F.run([[0, 11.9], [0.08, 11.95], [0.2, 12.3], [0.22, 12.6], [0, 12.6]], t - 0.22, t + 0.22, C.brick); F.box(t - 0.25, t + 0.25, 12.55, 12.72, 0, 0.26, C.stone); }
  // striped ground floor: porches with their steps at the ends, glazed shop doors between, shells over all four
  const at = [23.4, 25.15, 27.28, 28.95], porch = [0, 3].map((i): Hole => ({t: at[i], w: 1.05, y0: 0.6, y1: 3.25})), glass = pane(24.58, 25.72, 0.1, 3.25), bay = [26.7, 27.86], fan = at.map((t): Hole => ({t, w: 1.28, y0: 4.02, y1: 4.38, rise: 0.34, seg: 8}));
  const cut = [...porch, glass, {t: (bay[0] + bay[1]) / 2, w: bay[1] - bay[0], y0: 0.1, y1: 3.25}];
  pui(F, {nameOnBoard: true, t0, t1, top: foot, c: C.brick, head: 3.25, bays: [[bay[0], bay[1]]], lights: [...porch, glass], trim: false, board: false, plinth: false, frame: C.ink, divide: h => ({split: 0.75, edge: 0.07})});
  for (const h of porch) { for (let k = 0; k < 3; k++) F.box(h.t - 0.52, h.t + 0.52, 0, 0.6 - k * 0.2, 0, 0.1 + k * 0.1, C.step); for (let k = 0; k < 4; k++) F.box(h.t - 0.45 + k * 0.26, h.t - 0.33 + k * 0.26, 3.42, 3.8, 0, 0.03, C.ink); }
  course(F, t0, t1, {y0: 0, y1: 1.65, c: C.ink, out: 0.06}, cut); bands(F, t0, t1, [1.9, 2.55], cut, 0.2); F.box(t0, t1, 3.28, 3.4, 0, 0.09, C.stone); F.box(t0, t1, 3.86, 3.98, 0, 0.1, C.stone);
  for (const h of fan) { F.slab(outline(h), 0, 0.06, C.stone); F.hood(h, C.arch, 0.2, 0.05); }
  for (const t of [at[1], at[2]]) F.prism([[t - 0.66, 3.22], [t + 0.66, 3.22], [t + 0.62, 3.84], [t - 0.62, 3.84]], 0.02, 0.2, C.ink);
}

// ---- 55-63 -----------------------------------------------------------------------------------------------------------------------------------------------
interface House {t0: number; t1: number; at: number[]; rows: P2[]; eave: P2; /** storeys with arched heads, white springers and courses */ arched?: number[]; brackets?: number[]; dorm: number; dormH?: number; bars?: [number, number]; shop: Omit<Pui, 't0' | 't1'>}
const UP: P2[] = [[4.4, 6.25], [7.25, 9.15], [10.08, 11.95]];
const ROW: House[] = [
  {t0: 30.4, t1: 36.22, at: [31.6, 33.3, 35.0], rows: [[4.12, 6.05], [7.0, 8.87], [9.67, 11.5]], eave: [12.3, 13.95], dorm: 33.3, bars: [1, 0],
    shop: {top: 3.9, c: C.white, head: 2.62, bays: [[32.15, 35.7]], doors: [door(31.35, 0.95, 2.1, 2.6)], piers: [30.62, 31.98, 35.92], pierW: 0.24, trim: false, board: false, plinth: C.ink}},
  {t0: 36.22, t1: 42.43, at: [37.58, 39.32, 41.05], rows: UP, eave: [12.5, 14.35], arched: [0, 1], brackets: [36.42, 38.3, 40.1, 42.2], dorm: 39.2, dormH: 1.45,
    shop: {top: 4.22, c: C.ink, head: 2.5, bays: [[36.6, 41.12]], doors: [door(41.75, 0.76, 2.15, 2.5, C.ink, C.ink)], piers: [36.38, 42.28], pierW: 0.18, trim: false}},
  {t0: 42.43, t1: 48.41, at: [43.55, 45.3, 47.05], rows: UP, eave: [12.5, 14.35], arched: [0, 1], brackets: [42.65, 44.45, 46.25, 48.18], dorm: 45.35, dormH: 1.45, bars: [1, 0],
    shop: {top: 4.2, c: C.white, head: 2.42, bays: [[43.6, 47.75]], doors: [door(43.02, 0.78, 2.1, 2.42, C.ink)], piers: [42.52, 48.05], pierW: 0.18, trim: false, board: false, plinth: C.ink}},
  {t0: 48.41, t1: 54.51, at: [49.68, 51.38, 53.1], rows: [[4.28, 6.18], [7.22, 9.12], [9.95, 11.82]], eave: [12.55, 14.15], dorm: 51.3, dormH: 1.35,
    shop: {top: 4.15, c: C.wood, head: 2.4, bays: [[48.95, 52.95]], doors: [door(53.6, 0.76, 2.25, 3.4)], piers: [48.6, 53.1, 54.3], pierW: 0.2}},
  {t0: 54.51, t1: 60.32, at: [55.5, 57.2, 58.95], rows: [[4.72, 6.58], [7.58, 9.45], [10.42, 12.22]], eave: [12.9, 14.6], arched: [0, 1, 2], dorm: 57.25, dormH: 1.35,
    shop: {top: 4.6, c: C.ink, head: 2.9, bays: [[55.95, 59.65]], doors: [door(55.1, 0.76, 2.1, 2.6, C.ink, C.ink)], piers: [54.62, 55.7, 60.05], pierW: 0.18, trim: false}},
];
/** Storeys of 55-63: windows, keystones, springers and courses. `blind` axes are bricked niches. */
function storeys(F: Front, t0: number, t1: number, at: number[], h: Pick<House, 'rows' | 'arched' | 'bars' | 'shop' | 'eave'>, blind: number[] = [], w = 1.14) {
  const all = h.rows.flatMap(([y0, y1], r) => [...blind, ...at].map((t): Hole => { const up = !!h.arched?.includes(r) && r < 2; return {t, w, y0, y1: y1 + (up ? 0.12 : 0), rise: up ? 0.16 : 0, seg: 6}; }));
  F.wall(rect(t0, t1, h.shop.top, h.eave[1] - 0.05), all, C.warm, 0, 0.17);
  all.forEach((o, i) => {
    const n = blind.length + at.length, r = Math.floor(i / n), stones = h.arched?.includes(r); if (i % n < blind.length) F.face(outline(o), [], -0.1, C.warm); else sash(F, o, {split: 0.62, bars: h.bars ?? [0, 0], edge: 0.1}); sill(F, o, C.stone, {over: 0.06, th: 0.1}); brickHead(F, o, C.arch, 0.3, 0.04); key(F, o.t, o.y1 + 0.03, 0.32);
    if (stones) for (const k of [-1, 1]) { const x = o.t + k * (w / 2 + 0.02), y = o.y1 - 0.12; F.slab(k > 0 ? [[x - 0.05, y + 0.06], [x + 0.1, y], [x + 0.25, y + 0.24], [x + 0.08, y + 0.34]] : [[x - 0.1, y], [x + 0.05, y + 0.06], [x - 0.08, y + 0.34], [x - 0.25, y + 0.24]], 0, 0.07, C.stone); }
  });
  for (const [r, [y0, y1]] of h.rows.entries()) if (h.arched?.includes(r) && r < 2) bands(F, t0, t1, [y0 - 0.12, y1 - 0.7, y1 - 0.08], all, 0.13, 0.02);
  const m = (at[1] - at[0]) / 2; irons(F, [t0 + 0.24, ...at.slice(1).map((t, i) => (t + at[i]) / 2).filter(() => m < 1.4), t1 - 0.24], h.rows.map(r => r[1] + 0.45));
}
function house(b: BuildingTools, F: Front, h: House) {
  const {t0, t1, at, eave: [c0, c1], shop, brackets: bs} = h, last = t1 > 60;
  storeys(F, t0, t1, at, h); pui(F, {nameOnBoard: true, ...shop, t0, t1}); if (!last) cornice(b, [P(t0), P(t1)], c0, c1, C.stone, 0.46);
  for (const t of bs ?? (last ? [] : [t0 + 0.14, t1 - 0.14])) bracket(F, t, bs ? c0 + 0.1 : c0 - 0.05, c1 - 0.36, C.stone, bs ? 0.2 : 0.26, bs ? 0.34 : 0.18);
  dormer(F, h.dorm, c1 - 0.05, {w: 1.45, h: h.dormH ?? 1.2, glass: [0.84, 0.88], crown: 'pediment', depth: 2.0, cap: C.slate});
  if (t0 === 30.4) { F.box(t0 + 0.04, t1 - 0.04, 2.75, 3.82, 0, 0.14, C.stone); F.box(t0 + 0.12, t1 - 0.4, 2.82, 2.88, 0.14, 0.17, C.red); }
  if (t0 === 42.43) F.box(t0 + 0.15, t1 - 0.15, 2.56, 3.95, 0, 0.12, C.ink); if (t0 === 48.41) F.box(48.95, 53.1, 2.5, 2.66, 0, 0.16, C.stone);
  if (last) { F.box(t0, t1, 4.5, 4.64, 0, 0.14, C.ink); F.run([[0, 3.5], [0.75, 2.72], [0.78, 2.78], [0, 3.62]], 55.7, 60.2, C.ink); }
}
function corner63(b: BuildingTools) {
  const h = ROW[4], S = new Front(b, END, S2), L = S.len, [c0, c1] = h.eave, ts = [5.1, 7.5, 9.25, 11.0], foot = 4.6;
  cornice(b, [P(54.51), END, S2], c0, c1, C.stone, 0.46); storeys(S, 0, L, ts, h, [1.0, 2.9]); for (const t of [6.25, 8.38, 10.1, 11.95]) bracket(S, t, c0 + 0.1, c1 - 0.36, C.stone, 0.2, 0.34);
  dormer(S, 9.25, c1 - 0.05, {w: 1.5, h: 1.45, glass: [0.84, 1.0], crown: 'pediment', depth: 1.8, cap: C.slate});
  pui(S, {t0: 0, t1: L, top: foot, c: C.rose, head: 2.95, bays: [[1.0, 5.7], [6.95, 9.95]], trim: false, board: false, plinth: C.step});
  S.box(0, L, 4.42, 4.58, 0, 0.12, C.rose); for (const [a, e] of [[1.0, 5.7], [6.95, 9.95]]) { S.box(a - 0.1, e + 0.1, 3.0, 3.2, 0, 0.12, C.ink); for (const t of [a - 0.09, e + 0.09]) S.box(t - 0.07, t + 0.07, 0.4, 3.0, 0, 0.06, C.white); }
  S.box(5.9, 6.76, 0, 2.4, 0, 0.05, C.step); S.box(10.1, L, 0.42, 2.4, 0, 0.05, C.step); for (const y of [1.1, 1.85]) S.disc(11.1, y, 0.24, 0.09, C.rose, 12); // the hard-stone dado
}
