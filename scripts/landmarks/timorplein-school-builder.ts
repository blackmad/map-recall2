import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, longBand, type Front, type P2, type Seg, type Src, type Win} from './hand-block-kit';
import {slab, ledgeStrip, letters, facePanel, poly, type Frame} from './nearbar-kit';
import {gableWall, type GableOpening, type V2} from './shell-gable-fit';
import type {Col, OpenOpts} from './modern-front-kit';

/**
 * The former technical school on the Timorplein (Studio/K, Stayokay hostel and IIRE; BAG pand 0363100012237325, 1910).
 *
 * Laid out on metre grids of the 2025-09-26 panoramas (recording_2025-09-26_08-46-58_00075 for the hostel front, _00171 and _00176
 * for the Studio/K front, _00250 and _00244 for the back street, recording_2025-09-26_07-29-39_00097 and _00102 for the east side
 * and its yard); roof heights from 3DBAG (eaves 18.45 under the 1960s attic, 15.0 along the back street and the east side, 11.75 on
 * the low corner house, gables 21.7, tower 28.4). Native axes: x east, z south; the BAG outline, straightened within 0.3 m.
 *  - Hostel front (west): two gabled wings of brown brick with windows in threes, the entrance arch between them, the grey concrete
 *    attic with its overhanging roof, the clock tower set back on the corner;
 *  - Studio/K front (south): arched doors, two storeys of white windows, the concrete attic over the whole length;
 *  - back street and east side: three storeys over arched windows, a plain cornice; the corner house with its iron balcony.
 * INFERRED: the walls round the courtyard and the yard side of the wings. Not drawn: shop lettering other than the two names,
 * solar panels, the vines on the north-west corner.
 */
const C = {brick: 'brick', attic: 'stone', frame: 'white', sill: 'gold', dark: 'dark', roof: 'slate', door: 'bronze', copper: 'green', clock: 'blue'} as const satisfies Record<string, Col>;
type Ring = [number, number][];
type Surf = {type: string; rings: number[][][]};

const EAVE = 18.45, BACK = 15.0, LOW = 11.75, INNER = 17.5, TOWER = 26.8;
const surfaces: Surf[] = [];
const roof = (...rings: [number, number, number][][]) => surfaces.push({type: 'RoofSurface', rings});
const flat = (y: number, outer: Ring, ...holes: Ring[]) => roof(...[outer, ...holes].map(r => r.map(([x, z]): [number, number, number] => [x, y, z])));
const wall = (a: P2, b: P2, y0: number, y1: number) =>
  surfaces.push({type: 'WallSurface', rings: [[[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]]]});
/** Walls along a path of corners. */
const walls = (y0: number, y1: number, ...p: P2[]) => { for (let i = 1; i < p.length; i++) wall(p[i - 1], p[i], y0, y1); };

const COURT: Ring = [[-10.5, 2.9], [-15.9, 2.9], [-15.9, -3.9], [-18.1, -3.9], [-18.1, -12.1], [-15.8, -12.1], [-15.8, -13.3], [-5.3, -13.3], [-5.3, -11], [0.7, -11], [0.7, -7.4], [7.7, -7.4], [7.7, -13.3], [13.3, -13.3], [13.3, -2.5], [-10.5, -2.5]];
/** The two gabled wings of the hostel front: `z0`..`z1` with the apex over their middle. */
const WINGS = [{z0: -16.6, z1: -6.9}, {z0: 6.3, z1: 16.1}] as const;
const RIDGE = 21.55, BACK_X = -28.1, WING_OUT = 0.17;

// north-west block, hostel middle, Studio/K wing: flat roofs under the concrete attic
walls(0, EAVE, [-23.8, -25.4], [-36.8, -25.4], [-36.8, -16.6]);
wall([-23.8, -16.6], [-23.8, -25.4], BACK, EAVE);
wall([-28.1, -16.6], [-23.8, -16.6], INNER, EAVE);
flat(EAVE, [[-36.8, -25.4], [-23.8, -25.4], [-23.8, -16.6], [-36.8, -16.6]]);
wall([-37.1, -6.9], [-37.1, 6.3], 0, EAVE);
wall([BACK_X, 6.3], [BACK_X, -6.9], INNER, EAVE);
flat(EAVE, [[-37.1, -6.9], [BACK_X, -6.9], [BACK_X, 6.3], [-37.1, 6.3]]);
walls(0, EAVE, [-28.6, 22.1], [-28.6, 25.4], [30.7, 25.4], [30.7, 15.6]);
wall([25.3, 15.6], [30.7, 15.6], 0, EAVE);
wall([-28.1, 15.6], [25.3, 15.6], INNER, EAVE);
flat(EAVE, [[-28.6, 15.6], [30.7, 15.6], [30.7, 25.4], [-28.6, 25.4]]);
for (const {z0, z1} of WINGS) {
  const m = (z0 + z1) / 2;
  wall([-37.3, z0], [-37.3, z1], 0, EAVE);
  roof([[-37.1, EAVE, z0], [BACK_X, EAVE, z0], [BACK_X, RIDGE, m], [-37.1, RIDGE, m]]);
  roof([[-37.1, RIDGE, m], [BACK_X, RIDGE, m], [BACK_X, EAVE, z1], [-37.1, EAVE, z1]]);
  surfaces.push({type: 'WallSurface', rings: [[[BACK_X, EAVE, z0], [BACK_X, EAVE, z1], [BACK_X, RIDGE, m]]]});
  wall([BACK_X, z0], [BACK_X, z1], INNER, EAVE);
}
wall([-37.3, -16.6], [-36.8, -16.6], 0, EAVE);
wall([-37.1, -6.9], [-37.3, -6.9], 0, EAVE);
wall([-37.3, 6.3], [-37.1, 6.3], 0, EAVE);
wall([-37.3, 16.1], [-34.7, 16.1], 0, EAVE);
// the clock tower on the corner
wall([-34.7, 16.1], [-34.7, 22.1], 0, TOWER);
wall([-34.7, 22.1], [-28.6, 22.1], 0, TOWER);
wall([-28.6, 16.1], [-34.7, 16.1], EAVE, TOWER);
wall([-28.6, 22.1], [-28.6, 16.1], EAVE, TOWER);
flat(TOWER, [[-34.7, 16.1], [-28.6, 16.1], [-28.6, 22.1], [-34.7, 22.1]]);
// the back street and the east side: eaves at 15 with a roof slope to the inner flat, 2.5 m in
walls(0, BACK, [-23.8, -25.4], [37.3, -25.4], [37.3, -3]);
roof([[-23.8, BACK, -25.4], [37.3, BACK, -25.4], [34.8, INNER, -22.9], [-23.8, INNER, -22.9]]);
roof([[37.3, BACK, -25.4], [37.3, BACK, -3], [34.8, INNER, -3], [34.8, INNER, -22.9]]);
wall([37.3, -3], [24.4, -3], LOW, BACK);
surfaces.push({type: 'WallSurface', rings: [[[24.4, BACK, -3], [37.3, BACK, -3], [34.8, INNER, -3], [24.4, INNER, -3]]]});
walls(0, INNER, [24.4, 2.9], [24.4, 6], [22.8, 6], [22.8, 12.6], [25.3, 12.6], [25.3, 15.6]);
wall([24.4, -3], [24.4, 2.9], LOW, INNER);
flat(INNER, [[-23.8, -22.9], [34.8, -22.9], [34.8, -3], [24.4, -3], [24.4, 6], [22.8, 6], [22.8, 12.6], [25.3, 12.6], [25.3, 15.6], [BACK_X, 15.6], [BACK_X, -16.6], [-23.8, -16.6]], COURT);
COURT.forEach((p, i) => wall(p, COURT[(i + 1) % COURT.length], 0, INNER));
// the low corner house
walls(0, LOW, [37.3, -3], [37.3, 2.9], [24.4, 2.9]);
flat(LOW, [[24.4, -3], [37.3, -3], [37.3, 2.9], [24.4, 2.9]]);

const nativeRing: number[][] = [[24.4, 2.9], [37.3, 2.9], [37.3, -25.4], [-36.8, -25.4], [-36.8, -16.6], [-37.3, -16.6], [-37.3, 16.1], [-34.7, 16.1], [-34.7, 22.1], [-28.6, 22.1], [-28.6, 25.4], [30.7, 25.4], [30.7, 15.6], [25.3, 15.6], [25.3, 12.6], [22.8, 12.6], [22.8, 6], [24.4, 6]];

const glass = (cols: number, bars: number[] = []): OpenOpts => ({depth: 0.24, edge: 0.09, bar: 0.05, frame: C.frame, cols, bars, sill: C.sill});
const ATTIC: OpenOpts = {depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols: 4};
const row = (ss: readonly number[], w: number, y: [number, number], o: OpenOpts): Win[] => ss.map(s => ({s, w, y, o}));
const arch = (ss: readonly number[], w: number, y: [number, number], o: OpenOpts, rise = w * 0.46): Win[] =>
  ss.map(s => ({s, w, y, o, head: {spring: y[1] - rise, segmental: true}}));
const F1: [number, number] = [5.75, 8.7], F2: [number, number] = [10.2, 13.15];
const TALL = (cols: number) => glass(cols, [1.95]);
const seg = (s0: number, s1: number, top: Col, wins: Win[]): Seg => ({s: [s0, s1], bands: [[14.5, C.brick], [99, top]], wins});

// ---- the hostel front: s = z + 25.4
const w = (z: number) => z + 25.4;
/** Lights in threes between brick piers, the two groups of a gabled wing or the three of the middle. */
const THREES = [[-14.73, -13.67, -12.57], [-10.83, -9.73, -8.63], [-5.5, -4.4, -3.3], [-1.27, -0.15, 0.97], [2.9, 4, 5.1], [8.1, 9.2, 10.32], [12.03, 13.13, 14.25]];
const thirds = (k: number[], ys: [number, number][]): Win[] => k.flatMap(i => ys.flatMap(y => row(THREES[i].map(w), 0.84, y, {...TALL(2), cols: 2})));
const F3: [number, number] = [14.55, 17.0];
const wing = (z0: number, z1: number, k: number[], arches: number[]): Seg => ({s: [w(z0), w(z1)], bands: [[99, C.brick]], wins: [
  ...thirds(k, [F1, F2, F3]), ...arch(arches.map(w), 2.75, [1.45, 4.35], glass(4, [1.0]), 1.3)]});
const west: Front = {
  tag: 'hostel', a: [-37.2, -25.4], b: [-37.2, 16.1], n: [-1, 0], ownEdge: true,
  segs: [
    seg(0, w(-16.6), C.attic, [
      ...row([-22, -18.8].map(w), 2.0, F1, TALL(3)), ...row([-22, -18.8].map(w), 2.0, F2, TALL(3)),
      ...arch([-22, -18.8].map(w), 2.0, [1.45, 4.35], glass(3, [1.0])), ...row([-21.8, -18.4].map(w), 2.5, [14.7, 16.7], ATTIC)]),
    wing(-16.6, -6.9, [0, 1], [-13.7, -9.7]),
    seg(w(-6.9), w(6.3), C.attic, [
      ...thirds([2, 3, 4], [F1, F2]), ...row([-4.35, -0.15, 4.05].map(w), 3.7, [14.75, 16.95], {...ATTIC, cols: 5}),
      ...row([-5.5, -4.3, 3.9, 5.1].map(w), 0.84, [1.4, 4.3], TALL(2)),
      {s: w(-0.1), w: 3.0, y: [0.05, 4.3], o: {depth: 1.5, edge: 0, back: C.dark}, head: {spring: 2.9, segmental: true}}]),
    wing(6.3, 16.1, [5, 6], [9.2, 13.2]),
  ],
  extra: (b, F) => {
    // the walls of this front stand on three planes; `extra` gets their mean, the wings 0.17 m before it
    for (const {z0, z1} of WINGS) gable(b, {...F.f, origin: [F.f.origin[0] - WING_OUT, F.f.origin[1]]}, w(z0), w(z1));
    attic(b, F, 0.3, w(-16.6) - 0.1); attic(b, F, w(-6.9) + 0.1, w(6.3) - 0.1);
    // the pale blocks at the heads of the piers between the lights
    for (const g of THREES) for (const y of [F1[1], F2[1], ...(g[0] < -8 || g[0] > 8 ? [F3[1]] : [])])
      for (const z of [g[0] - 0.55, (g[0] + g[1]) / 2, (g[1] + g[2]) / 2, g[2] + 0.55]) slab(b, F.f, w(z), y - 0.12, 0.22, 0.42, 0.04, C.attic, g[0] < -8 || g[0] > 8 ? WING_OUT : 0);
    // the entrance: glazed doors at the back of the arch, the name over it
    slab(b, F.f, w(-0.1), 0.05, 1.7, 2.5, 0.06, C.door, -1.45);
    for (const d of [-0.45, 0.45]) slab(b, F.f, w(-0.1) + d, 0.25, 0.65, 2.1, 0.03, 'glass', -1.38);
    letters(b, F.f, 'STAYOKAY', w(-0.1), 5.0, 0.03, 0.065, 0.05, C.frame);
  },
};

// ---- the Studio/K front: s = x + 28.6
const x = (v: number) => v + 28.6;
const LEFT = [-26.4, -23.3, -20.25, -17.2, -14.1], MID = [-5.55, -2.45, 0.65, 3.75, 6.85], RIGHT = [15.6, 18.7, 21.8, 24.9, 28.0];
const STAIR = [-10.8, -8.8, 9.9, 11.9];
const south: Front = {
  tag: 'studio-k', a: [-28.6, 25.4], b: [30.7, 25.4], n: [0, 1], ownEdge: true,
  segs: [seg(0, 59.3, C.attic, [
    ...[F1, F2].flatMap(y => [...row([...LEFT, ...MID, ...RIGHT].map(x), 2.0, y, TALL(3)), ...row(STAIR.map(x), 1.0, y, {...glass(2), rows: 2})]),
    ...arch([...LEFT, ...RIGHT].map(x), 2.0, [0.3, 4.25], {...glass(3, [2.45]), sill: false}),
    ...arch(MID.map(x), 2.0, [0.1, 4.25], {depth: 0.9, edge: 0.09, frame: C.dark, back: 'glass', cols: 2, bars: [2.5]}),
    ...row(STAIR.map(x), 1.0, [0.1, 4.3], {depth: 0.35, edge: 0.08, frame: C.dark, cols: 1, bars: [2.4]}),
    ...row([-25.9, 27.6].map(x), 1.75, [14.7, 16.8], {...ATTIC, cols: 3}),
    ...row([-23.3, -20.25, -17.2, -14.1, ...MID, ...RIGHT.slice(0, 4)].map(x), 2.65, [14.7, 16.8], ATTIC),
    ...row([-9.9, 10.9].map(x), 2.8, [14.7, 16.8], ATTIC)])],
  extra: (b, F) => {
    attic(b, F, 0, 59.3);
    // the pale stone feet between the cinema's doors, the rain pipes, the name
    for (const v of [...MID.map(m => m - 1.55), 8.4]) slab(b, F.f, x(v), 0, 0.85, 0.95, 0.06, C.attic);
    for (const v of [-12.5, -7.4, 8.6, 13.5]) slab(b, F.f, x(v), 0.3, 0.1, 17.6, 0.1, 'concrete');
    letters(b, F.f, 'STUDIO/K', x(0.6), 4.85, 0.03, 0.075, 0.05, C.frame);
  },
};

// ---- the back street: s = 37.3 - x
const n = (v: number) => 37.3 - v;
const PAIR = [-34.3, -30.2, -26.2], WIDE = [-18.1, -15.3, -12.5, -9.7, 8.9, 11.8, 14.6, 17.5, 20.3], MIDDLE = [-6.2, -3, 0.3, 3.1];
const north: Front = {
  tag: 'back street', a: [37.3, -25.4], b: [-36.8, -25.4], n: [0, -1], ownEdge: true,
  segs: [seg(0, 74.1, C.attic, [
    ...[F1, F2].flatMap(y => [
      ...row(WIDE.map(n), 2.0, y, TALL(3)), ...row([...PAIR, ...MIDDLE].map(n), 1.75, y, TALL(3)), ...row([33.7, 31].map(n), 1.5, y, TALL(3)),
      ...row([26.8].map(n), 1.3, y, TALL(2)), ...row([6.1].map(n), 0.8, y, {...glass(1), rows: 2})]),
    ...row([n(-22)], 1.9, F2, TALL(4)), ...arch([n(-22)], 1.9, F1, glass(2, [1.5])), ...row([n(-22)], 1.9, [1.3, 4.1], {...glass(2), rows: 2}),
    ...arch(WIDE.map(n), 2.0, [1.3, 4.2], glass(3, [1.0, 1.9])), ...arch([...PAIR, ...MIDDLE].map(n), 1.75, [1.3, 4.2], glass(3, [1.0, 1.9])),
    ...arch([n(26.8)], 1.3, [1.3, 4.2], glass(2, [1.0, 1.9])), ...row([n(6.1)], 0.8, [1.6, 4.2], {...glass(1), rows: 2}),
    ...[[3.3, 5.4], [7.65, 9.75]].flatMap(y => row([23.1, 24.2].map(n), 0.75, y as [number, number], {...glass(1), rows: 2})),
    {s: n(32.6), w: 5.4, y: [0.05, 4.0], o: {depth: 0.3, edge: 0.35, frame: 'concrete', back: C.dark, cols: 2, bar: 0.35, bars: [2.8]}},
    ...row([n(-33.4)], 2.2, [14.75, 16.6], ATTIC), ...row([n(-30)], 3.1, [14.75, 16.6], ATTIC), ...row([n(-26.4)], 2.4, [14.75, 16.6], ATTIC)])],
  extra: (b, F) => {
    longBand(b, F, 0, n(-23.8), BACK - 0.3, BACK + 0.05, 0.4, C.attic);
    attic(b, F, n(-23.8), 74.1);
    for (const v of [-24, -7.4, 6.9, 25.8]) slab(b, F.f, n(v), 0.3, 0.1, 14.3, 0.1, 'concrete');
  },
};

// ---- the east side: s = 2.9 - z; the low corner house first
const e = (z: number) => 2.9 - z;
const SIX = [-23.35, -19.3, -15.3, -11.4, -8.1, -4.9];
const east: Front = {
  tag: 'east side', a: [37.3, 2.9], b: [37.3, -25.4], n: [1, 0], ownEdge: true,
  segs: [
    {s: [0, 5.9], bands: [[99, C.brick]], wins: [
      ...[[5.5, 7.5], [8.6, 10.6]].flatMap(y => row([-2.1, -0.75, 1.45].map(e), 0.88, y as [number, number], TALL(1))),
      ...arch([-2.05, -0.85].map(e), 0.95, [1.7, 4.0], glass(2, [1.0]), 0.35),
      ...arch([e(1.4)], 0.9, [0.1, 4.0], {depth: 0.35, edge: 0.07, frame: C.frame, back: C.door, bars: [2.6]}, 0.4)]},
    {s: [5.9, 28.3], bands: [[99, C.brick]], wins: [
      ...[F1, F2].flatMap(y => row(SIX.map(e), 2.0, y, TALL(3))),
      ...arch(SIX.filter(z => z !== -11.4).map(e), 2.0, [1.6, 4.2], glass(3, [1.0])),
      ...arch([e(-11.4)], 2.0, [0.1, 4.2], {depth: 0.35, edge: 0.09, frame: C.frame, back: C.door, bars: [2.8], cols: 1})]},
  ],
  extra: (b, F) => {
    longBand(b, F, 0, 5.9, LOW - 0.25, LOW + 0.05, 0.12, C.attic);
    longBand(b, F, 5.9, 28.3, BACK - 0.3, BACK + 0.05, 0.4, C.attic);
    for (const z of [-21.6, -9.8]) slab(b, F.f, e(z), 0.3, 0.1, 14.3, 0.1, 'concrete');
    // the iron balcony on its stone brackets
    slab(b, F.f, e(-0.9), 4.95, 3.3, 0.2, 0.9, C.attic);
    for (const d of [-1.2, 0, 1.2]) slab(b, F.f, e(-0.9) + d, 4.55, 0.25, 0.4, 0.6, C.attic);
    slab(b, F.f, e(-0.9), 6.05, 3.3, 0.06, 0.06, C.dark, 0.82);
    for (let k = 0; k <= 14; k++) slab(b, F.f, e(-0.9) - 1.62 + k * 3.24 / 14, 5.15, 0.035, 0.9, 0.035, C.dark, 0.83);
  },
};

// ---- the ends towards the yard: the Studio/K wing (s = 25.4 - z) and the corner house (s = x - 24.4)
const wingEnd: Front = {
  tag: 'wing end', a: [30.7, 25.4], b: [30.7, 15.6], n: [1, 0], ownEdge: true,
  segs: [seg(0, 9.8, C.attic, [...[F1, F2].flatMap(y => row([22.2, 18.6].map(z => 25.4 - z), 2.0, y, TALL(3))),
    ...row([22.55, 20.25, 18.05].map(z => 25.4 - z), 1.75, [14.7, 16.7], {...ATTIC, cols: 3})])],
  extra: (b, F) => attic(b, F, 0, 9.8),
};
const yard: Front = {
  tag: 'yard side', a: [24.4, 2.9], b: [37.3, 2.9], n: [0, 1], ownEdge: true,
  segs: [{s: [0, 12.9], bands: [[99, C.brick]], wins: ([
    [28.6, 0.7, 5.8, 7.6], [29.8, 0.7, 5.8, 7.6], [29.8, 0.7, 8.7, 10.75], [31, 0.45, 8.9, 10], [31, 0.45, 5.5, 6.6], [32.2, 0.45, 8, 9.2],
    [32.2, 0.45, 4.65, 5.8], [34.1, 0.45, 6.2, 7.7], [36.35, 0.75, 5.6, 7.7]] as const).map(([v, wd, y0, y1]): Win => ({s: v - 24.4, w: wd, y: [y0, y1], o: glass(1, y1 - y0 > 1.7 ? [1.2] : [])}))}],
  extra: (b, F) => longBand(b, F, 0, 12.9, LOW - 0.25, LOW + 0.05, 0.12, C.attic),
};

// ---- the clock tower: the hostel side (s = z - 16.1) and the side to the Studio/K corner (s = x + 34.7)
const NARROW: [number, number][] = [[1.7, 3.6], [6.0, 8.0], [10.6, 12.5], [14.5, 15.9]];
const towerFace = (tag: string, a: P2, b: P2, nn: P2, L: number): Front => ({
  tag, a, b, n: nn, ownEdge: true,
  segs: [{s: [0, L], bands: [[99, C.brick]], wins: [
    ...NARROW.flatMap(y => row([L / 2 - 1.15, L / 2 + 1.15], 0.6, y, glass(1, [y[1] - y[0] > 1.7 ? 1.3 : 0.9]))),
    ...arch([L / 2], 2.8, [17.9, 20.35], {...glass(5, [0.9]), sill: false}, 1.3), ...row([L / 2 - 1.6, L / 2 + 1.6], 0.42, [24.5, 25.8], glass(1))]}],
  extra: (t, F) => {
    longBand(t, F, 0, L, 17.35, 17.6, 0.1, C.attic);
    longBand(t, F, 0, L, TOWER - 0.35, TOWER + 0.05, 0.18, C.attic);
    // the small balcony under the arched window
    slab(t, F.f, L / 2, 17.55, 3.0, 0.2, 0.7, C.attic);
    for (let k = 0; k <= 8; k++) slab(t, F.f, L / 2 - 1.4 + k * 0.35, 17.75, 0.12, 0.55, 0.12, C.attic, 0.52);
    slab(t, F.f, L / 2, 18.3, 3.0, 0.12, 0.2, C.attic, 0.48);
    for (const d of [-0.9, 0.9]) slab(t, F.f, L / 2 + d, 17.0, 0.3, 0.55, 0.45, C.attic);
    // the clock in its stone surround, two hanging stones below it
    slab(t, F.f, L / 2, 24.6, 2.0, 2.45, 0.22, C.attic);
    slab(t, F.f, L / 2, 25.0, 1.55, 1.55, 0.05, C.clock, 0.2);
    for (let h = 0; h < 12; h++) { const g = h * Math.PI / 6; slab(t, F.f, L / 2 + Math.sin(g) * 0.6, 25.735 + Math.cos(g) * 0.6, 0.08, 0.08, 0.03, C.sill, 0.24); }
    slab(t, F.f, L / 2, 25.76, 0.07, 0.5, 0.03, C.sill, 0.25);
    slab(t, F.f, L / 2 - 0.2, 25.74, 0.42, 0.07, 0.03, C.sill, 0.26);
    for (const d of [-0.95, 0.95]) { slab(t, F.f, L / 2 + d, 21.8, 0.2, 3.0, 0.12, C.attic); slab(t, F.f, L / 2 + d, 21.5, 0.32, 0.4, 0.2, C.attic); }
  },
});
const TOWER_FACES = [towerFace('tower west', [-34.7, 16.1], [-34.7, 22.1], [-1, 0], 6), towerFace('tower south', [-34.7, 22.1], [-28.6, 22.1], [0, 1], 6.1)];

/** The concrete attic's ledge at its foot and its roof standing a metre out. */
function attic(b: BuildingTools, F: {f: Frame; len: number}, s0: number, s1: number) {
  longBand(b, F as never, s0, s1, 14.25, 14.5, 0.22, C.attic);
  longBand(b, F as never, s0, s1, EAVE - 0.35, EAVE + 0.05, 0.95, C.attic);
}

/** A wing's gable: flat shoulders, the slopes to the apex, a stone coping and three narrow lights set in. */
function gable(b: BuildingTools, f: Frame, s0: number, s1: number) {
  const m = (s0 + s1) / 2, foot = EAVE - 0.02, sh = 18.75, top = 21.8;
  const outline: V2[] = [[s0, foot], [s1, foot], [s1, sh], [s1 - 0.95, sh], [m, top], [s0 + 0.95, sh], [s0, sh]];
  const lights: GableOpening[] = [-0.78, 0, 0.78].map(d => ({s: m + d, w: 0.46, y: [18.6, 19.8]}));
  gableWall(b, f, outline, 0.35, C.brick, 0, lights);
  for (const l of lights) {
    facePanel(b, f, l.s, l.y[0], l.w, l.y[1] - l.y[0], 'glass', -0.2);
    for (const d of [-0.2, 0.2]) ledgeStrip(b, f, l.s + d, l.y[0], 0.06, 1.2, 0.06, C.frame, -0.19);
    for (const y of [18.6, 19.74]) ledgeStrip(b, f, l.s, y, 0.46, 0.06, 0.06, C.frame, -0.19);
  }
  slab(b, f, m, 18.5, 2.3, 0.09, 0.1, C.sill);
  const t = 0.2, coping = (d: 1 | -1): [number, number][] => [[d * (m - s0), 0], [d * (m - s0), t], [d * (m - s0 - 0.95), t], [0, top - sh + t], [0, top - sh], [d * (m - s0 - 0.95), 0]];
  for (const d of [-1, 1] as const) poly(b, f, m, sh, coping(d), 0.45, C.attic, -0.38);
  slab(b, f, m, 20.35, 0.9, 0.75, 0.06, C.attic);
}

export function buildTimorpleinSchool(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src: {surfaces, nativeRing} as Src, fronts: [west, south, north, east, wingEnd, yard, ...TOWER_FACES],
    wall: C.brick, roof: C.roof, ledge: C.attic, setbackAbove: 99, storey: 4.4, firstSill: 5.75, gridWin: 2.0,
    defaults: {edge: 0.09}, gridDefaults: {edge: 0.09, cols: 3, frame: C.frame},
    plain: g => g.yb > 10 || g.len < 3.4,
  });
  // the tower's copper roof and its finial
  b.hip(-31.65, TOWER + 0.05, 19.1, 5.7, 5.7, 1.6, C.copper);
  b.box(-31.65, TOWER + 1.5, 19.1, 0.35, 0.75, 0.35, C.copper);
}
