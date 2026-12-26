import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {cells, faceWindow, front, windowKinds} from './canal-monument-row-kit';
import {archBand, at, entablature, quayRow, type RowSource} from './quay-row-kit';
import {hipBoxes, lump, raiseBoxes, sides, type HipBox} from './hip-block-kit';
import source from './sarphatistraat-410-footprints.json';

/**
 * Sarphatistraat 410, two brick pavilions either side of a courtyard: paired windows under round, segmental and flat heads, a brick frieze
 * below a wooden cornice, and a gable with scrolls in the middle of each front. Lower ranges close the court and a plain hall stands behind.
 * The fronts are measured on straightened municipal panoramas; plan and roof decks come from the national height scan. The court is only
 * seen through its gate, and the hall behind takes a plain window grid.
 */
const C = {brick: 'brick', stone: 'sandstone', cornice: 'ochre', white: 'stone', roof: 'slate', frame: 'frame', dark: 'dark'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
type Line = ReturnType<typeof sides>[number];
const EAVES = 13, DECK = 16.4, W = 1.18;
const GROUND: V2 = [0.45, 3.4], FIRST: V2 = [4.65, 6.85], SECOND: V2 = [8.35, 10.6];

const column = (s: number): Win[] => [
  at(s, W, GROUND, SASH(2, 1, {bars: [2.3]}), {head: {spring: GROUND[1] - W / 2}} as Partial<Win>), at(s, W, FIRST, SASH(1, 1, {bars: [1.35]})), at(s, W, SECOND, SASH(1, 1, {bars: [1.5]})),
];
/** Heads, sills, courses, the brick frieze and the cornice round every pavilion. */
function dress(t: BuildingTools, F: FR, cols: number[]) {
  longBand(t, F, 0, F.len, 0, 0.32, 0.08, C.stone); longBand(t, F, 0, F.len, 3.95, 4.2, 0.08, C.brick); longBand(t, F, 0, F.len, 4.2, 4.42, 0.12, C.stone); longBand(t, F, 0, F.len, 4.42, 4.6, 0.26, C.stone);
  longBand(t, F, 0, F.len, 8.05, 8.25, 0.16, C.stone); longBand(t, F, 0, F.len, 10.95, 11.1, 0.07, C.stone); longBand(t, F, 0, F.len, 11.6, 11.72, 0.09, C.stone);
  const n = Math.round(F.len / 0.36); for (let k = 0; k < n; k++) slab(t, F.f, (k + 0.5) * F.len / n, 11.22, 0.17, 0.26, 0.07, C.stone, 0);
  for (const s of cols) {
    archBand(t, F, s, GROUND[1] - W / 2, W + 0.14, W / 2 + 0.07, C.stone, 0.2, 0.06); slab(t, F.f, s, 3.42, 0.22, 0.42, 0.12, C.stone, 0);
    archBand(t, F, s, FIRST[1] + 0.04, W + 0.24, 0.3, C.brick, 0.26, 0.09); slab(t, F.f, s, FIRST[1] + 0.3, 0.18, 0.46, 0.14, C.stone, 0); slab(t, F.f, s, SECOND[1], W + 0.3, 0.3, 0.06, C.stone, 0);
  }
  entablature(t, F, [11.8, 12.35, EAVES], C.cornice, {proj: 0.62, dentils: 0.46, t0: -0.6, t1: F.len + 0.6});
}
/** The gable over the middle: scrolled shoulders, a window and a heavy block on its neck. */
function gable(t: BuildingTools, F: FR, c: number) {
  const half: V2[] = [[2.25, 0], [2.2, 0.35], [1.75, 0.5], [1.5, 0.8], [1.42, 1.45], [1.6, 1.75], [1.58, 2.1], [1.2, 2.2], [0.86, 2.75], [0.84, 3.15]], out = half.map(([x, y]): V2 => [x, y]), back = half.slice().reverse().map(([x, y]): V2 => [-x, y]);
  poly(t, F.f, c, EAVES, [...out, ...back], 0.5, C.brick, -0.36); poly(t, F.f, c, EAVES + 3.1, [[-0.94, 0], [0.94, 0], [1.0, 0.15], [0.98, 0.75], [0.6, 0.95], [-0.6, 0.95], [-0.98, 0.75], [-1.0, 0.15]], 0.66, C.stone, -0.42);
  for (const g of [-1, 1]) { lump(t, F, c + g * 1.52, EAVES + 1.95, 0.22, 0.34, 0.6, C.stone, -0.4); slab(t, F.f, c + g * 2.0, EAVES, 0.6, 0.2, 0.62, C.stone, -0.4); }
  faceWindow(t, F, c, EAVES + 0.05, 1.12, 1.22, 0.14, {frame: C.frame, dark: C.dark}); slab(t, F.f, c, EAVES + 1.44, 1.6, 0.16, 0.12, C.stone, 0.14);
}
const street = (tag: string, L: Line): Front => { const c = L.L / 2, cols = [-5.5, -3.85, -0.82, 0.82, 3.85, 5.5].map(x => c + x); return front(tag, L, [[99, C.brick]], cols.flatMap(column), (t, F) => { dress(t, F, cols); for (const s of [c - 2.42, c + 2.42]) slab(t, F.f, s, 0.32, 0.34, 11.4, 0.05, C.brick, 0); gable(t, F, c); }); };
const flank = (tag: string, L: Line, cols: number[]): Front => front(tag, L, [[99, C.brick]], cols.flatMap(column), (t, F) => dress(t, F, cols));
/** The lower ranges round the court: two floors and lights in the steep roof. */
function range(tag: string, L: Line): Front {
  const n = Math.max(2, Math.floor((L.L - 1) / 3.3)), cols = Array.from({length: n}, (_, k) => L.L / 2 + (k - (n - 1) / 2) * 3.3);
  return front(tag, L, [[99, C.brick]], cells(cols, 1.25, [[0.7, 2.9], [4.75, 6.95]], SASH(2, 2)), (t, F) => {
    longBand(t, F, 0, F.len, 3.95, 4.2, 0.09, C.stone); longBand(t, F, 0, F.len, 7.9, 8.05, 0.07, C.stone); entablature(t, F, [9.1, 9.5, 10], C.cornice, {proj: 0.4});
    for (const s of cols) for (const y of [2.94, 6.99]) archBand(t, F, s, y, 1.45, 0.2, C.stone, 0.2, 0.05);
  });
}

export function buildSarphatistraat410(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c);
  const hip = (y: number, top: number, inset: [number, number, number, number]): HipBox['levels'] => [{y, in: [0, 0, 0, 0]}, {y: top, in: inset}], flat = (y: number): HipBox['levels'] => [{y, in: [0, 0, 0, 0]}];
  const boxes: HipBox[] = [
    {s: [0, 14.42], d: [0.25, -13.55], levels: hip(EAVES, DECK, [1.6, 1.6, 1.6, 1.6])}, {s: [30.4, 44.82], d: [0.95, -12.85], levels: hip(EAVES, DECK, [1.6, 1.6, 1.6, 1.6])},
    {s: [0.75, 14.85], d: [-13.57, -29.9], levels: hip(10, 12.95, [0, 1.2, 0, 1.2])}, {s: [30.85, 45.2], d: [-12.87, -29.9], levels: hip(10, 12.95, [0, 1.2, 0, 1.2])},
    {s: [0.78, 45.4], d: [-28.55, -40.95], levels: hip(10, 13, [1.2, 1.2, 1.2, 1.2])},
    {s: [14.44, 17.12], d: [0.1, -5.1], levels: flat(4.55)}, {s: [27.65, 30.38], d: [0.1, -4.72], levels: flat(4.55)},
    {s: [16.7, 28.15], d: [-40.97, -46.98], levels: flat(9.2)}, {s: [4.95, 28.3], d: [-47, -59.2], levels: flat(9.2)}, {s: [-0.6, 4.93], d: [-55.3, -63.6], levels: flat(9.2)}, {s: [-0.45, 5.15], d: [-63.62, -69.9], levels: flat(4.75)},
  ];
  const [E, W0, , , X, LE, LW] = boxes.map(v => sides(P, v)), side = [3.0, 6.75, 10.5], outer = [2.4, 4.05, 7.5, 10.9], turn = (v: number[], L: Line) => v.map(s => L.L - s);
  const gate = (tag: string, L: Line, open = true) => front(tag, L, [[99, C.brick]], !open ? [] : [at(L.L / 2, 1.5, [0.4, 3.4], SASH(2, 1, {bars: [2.2]}), {head: {spring: 2.65}} as Partial<Win>)], (t, F) => { if (open) archBand(t, F, F.len / 2, 2.65, 1.64, 0.82, C.stone, 0.24, 0.06); longBand(t, F, 0, F.len, 4.0, 4.3, 0.1, C.stone); longBand(t, F, 0, F.len, 4.3, 4.6, 0.26, C.stone); });
  // a range's court wall stops where the next one starts
  const court = sides(P, {s: [14.87, 30.83], d: [-28.55, -40.95], levels: []}), stop = (v: V2, d: V2) => sides(P, {s: v, d, levels: []});
  const fronts: Front[] = [
    street('sar4e', E[0]), street('sar4w', W0[0]), flank('sar4ec', E[1], side), flank('sar4eo', E[3], turn(outer, E[3])), flank('sar4wc', W0[3], side), flank('sar4wo', W0[1], outer),
    range('sar4r1', stop([0.75, 14.85], [-13.57, -28.5])[1]), range('sar4r2', stop([0.75, 14.85], [-13.57, -28.5])[3]), range('sar4r3', stop([30.85, 45.2], [-12.87, -28.5])[3]), range('sar4r4', stop([30.85, 45.2], [-12.87, -28.5])[1]),
    range('sar4x', court[0]), range('sar4xr', X[2]), range('sar4xe', X[3]), range('sar4xw', X[1]), gate('sar4le', LE[0]), gate('sar4lw', LW[0]),
    ...[LE[1], LW[3]].map((L, k) => gate(`sar4l${k}`, L, false)),
  ];
  const S = P(0, -46), N = sides(P, boxes[0])[0].N, behind = (w: {cx: number; cz: number}) => (w.cx - S[0]) * N[0] + (w.cz - S[1]) * N[1] < 0;
  raiseBoxes(b, raw, hipBoxes(P, boxes), fronts, {wall: C.brick, roof: C.roof, ledge: C.stone, frame: C.frame}, w => !behind(w));
}
