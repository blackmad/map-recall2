import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, longBand, type Front, type P2, type Seg, type Src, type Win} from './hand-block-kit';
import {slab, letters, poly, type Frame} from './nearbar-kit';
import {gableWall, type GableOpening, type V2} from './shell-gable-fit';
import type {Col, FR, OpenOpts} from './modern-front-kit';

/**
 * Athenaeum Boekhandel and Nieuwscentrum on the Spui (BAG pand 0363100012175036), five houses under one BAG number.
 *
 * Laid out on metre grids of the city's panoramas: Spuistraat side recording_2025-06-16_04-42-37_01345, Spui south side
 * recording_2025-06-16_04-42-37_01351, Spui east side b_20250109_1300_Track10_Sphere_00056; roof heights from 3DBAG.
 * Native axes: x east, z south; the BAG outline straightened within 0.2 m.
 *  - the corner building (1904): pale brick over cream plaster, a pointed gable to each side, the round corner under its white hood;
 *  - the Nieuwscentrum house beside it: brown brick, white shopfront, tiled roof with a hoist dormer; its Spuistraat end has the deep cornice;
 *  - Spuistraat, 1693: a spout gable with side windows and a raised shop door; then a low house with a straight cornice;
 *  - the brown house on the Spui's east side.
 * INFERRED: everything round the inner yard and the wall against the northern neighbour.
 */
const C = {brick: 'brick', pale: 'stone', plaster: 'concrete', frame: 'white', pillar: 'gold', dark: 'dark', roof: 'slate', door: 'bronze', cloth: 'red'} as const satisfies Record<string, Col>;
type Ring = [number, number][];
type P3 = [number, number, number];
const surfaces: {type: string; rings: number[][][]}[] = [];
const roof = (...ring: P3[]) => surfaces.push({type: 'RoofSurface', rings: [ring]});
const end = (...ring: P3[]) => surfaces.push({type: 'WallSurface', rings: [ring]});
const flat = (y: number, ring: Ring) => roof(...ring.map(([x, z]): P3 => [x, y, z]));
const wall = (a: P2, b: P2, y0: number, y1: number) => end([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]);

const W = -13.3, S = 3.75, E = 6.6, E2 = 6.75, N1 = -11.4, N2 = -5.8, N3 = -0.1, MID = -4.55, EN = -3.05, EE = -7.5;
/** The round corner: centre and radius; four corners of its three facets, south to east. */
const RC: P2 = [E - 1.3, S - 1.3], RR = 1.3;
const ROUND: P2[] = [0, 30, 60, 90].map(d => [RC[0] + RR * Math.sin(d * Math.PI / 180), RC[1] + RR * Math.cos(d * Math.PI / 180)]);
const EAVE = 18.7, TOP = 20.3;

// the low Spuistraat house
wall([W, N1], [W, N2], 0, 10.1);
wall([-2.1, -12.1], [W, N1], 0, 11.4);
wall([-2.1, -7.7], [-2.1, -12.1], 0, 11.4);
flat(11.4, [[W, N1], [-2.1, -12.1], [-2.1, -7.7], [-2.1, N2], [W, N2]]);
// 1693: ridge at 17.8 between eaves at 13
wall([W, N2], [W, N3], 0, 13);
wall([-1.9, N2], [W, N2], 11.4, 13);
wall([-1.9, EN], [-1.9, N2], 11.4, 13);
roof([W, 13, N2], [-1.9, 13, N2], [-1.9, 17.8, -2.95], [W, 17.8, -2.95]);
roof([W, 17.8, -2.95], [-1.9, 17.8, -2.95], [-1.9, 13, N3], [W, 13, N3]);
end([-1.9, 13, N3], [-1.9, 13, N2], [-1.9, 17.8, -2.95]);
// the Nieuwscentrum house: ridge at 18.4, eaves at 12.95, a steep hip to the Spuistraat
wall([W, N3], [W, S], 0, 13.6);
wall([W, S], [MID, S], 0, 12.95);
roof([W, 12.95, S], [MID, 12.95, S], [MID, 18.4, 1.2], [W + 1.5, 18.4, 1.2]);
roof([W + 1.5, 18.4, 1.2], [MID, 18.4, 1.2], [MID, 13, N3], [W, 13, N3]);
roof([W, 13.6, N3], [W, 13.6, S], [W + 1.5, 18.4, 1.2]);
// the corner building: a flat roof behind a short slope
wall([MID, S], ROUND[0], 0, EAVE);
for (let i = 0; i < 3; i++) wall(ROUND[i], ROUND[i + 1], 0, EAVE);
wall(ROUND[3], [E, EN], 0, EAVE);
wall([E, EN], [-1.9, EN], 14.6, EAVE);
wall([-1.9, EN], [MID, N3], 13, EAVE);
wall([MID, N3], [MID, S], 12.95, EAVE);
roof([MID, EAVE, S], [ROUND[0][0], EAVE, S], [RC[0], TOP, S - 0.9], [MID, TOP, S - 0.9]);
roof([E, EAVE, ROUND[3][1]], [E, EAVE, EN], [E - 0.9, TOP, EN], [E - 0.9, TOP, RC[1]]);
flat(TOP, [[MID, S - 0.9], [RC[0], S - 0.9], [E - 0.9, RC[1]], [E - 0.9, EN], [-1.9, EN], [MID, N3]]);
end([MID, EAVE, N3], [MID, EAVE, S], [MID, TOP, S - 0.9], [MID, TOP, N3]);
end([E, EAVE, EN], [-1.9, EAVE, EN], [-1.9, TOP, EN], [E - 0.9, TOP, EN]);
end([-1.9, EAVE, EN], [MID, EAVE, N3], [MID, TOP, N3], [-1.9, TOP, EN]);
// the house on the east side and the low part behind it
wall([E2, EN], [E2, EE], 0, 16.7);
wall([E2, EE], [2.8, EE], 0, 16.7);
wall([2.8, EE], [2.8, EN], 14.6, 16.7);
flat(16.7, [[2.8, EE], [E2, EE], [E2, EN], [2.8, EN]]);
wall([2.8, EE], [-1.9, -7.7], 0, 14.6);
wall([-1.9, -7.7], [-1.9, EN], 11.4, 14.6);
flat(14.6, [[-1.9, -7.7], [2.8, EE], [2.8, EN], [-1.9, EN]]);

const nativeRing: number[][] = [[W, N1], [-2.1, -12.1], [-2.1, -7.7], [E2, EE], [E2, EN], [E, EN], ...[...ROUND].reverse(), [W, S]];

const glass = (cols: number, bars: number[] = []): OpenOpts => ({depth: 0.2, edge: 0.09, bar: 0.05, frame: C.frame, cols, bars, sill: C.plaster});
const pane = (cols: number, bars: number[] = []): OpenOpts => ({...glass(cols, bars), depth: 0.3, frame: C.pillar, sill: false});
const door: OpenOpts = {depth: 0.35, edge: 0.07, bar: 0.05, frame: C.dark, cols: 1, back: C.door, sill: false};
const win = (s: number, w: number, y: [number, number], o: OpenOpts): Win => ({s, w, y, o});
const arch = (s: number, w: number, y: [number, number], o: OpenOpts, rise = w / 2): Win => ({s, w, y, o, head: {spring: y[1] - rise, segmental: true}});
const sash = (h: number) => [h * 0.52];
const SHOP: [number, Col] = [4.6, C.plaster];

// ---- Spuistraat: s = z - N1
const w = (z: number) => z - N1;
const lowWins: Win[] = [
  ...[-10.35, -8.7, -7.1].flatMap(z => [win(w(z), 1.0, [3.35, 5.1], glass(2, [0.9])), win(w(z), 1.0, [5.85, 7.65], glass(2, [0.95])), win(w(z), 1.0, [8.45, 9.75], glass(2, [0.65]))]),
  win(w(-10.35), 0.75, [0.55, 2.4], glass(2, [1.2])), win(w(-9.2), 0.75, [0.55, 2.4], glass(2, [1.2])),
  win(w(-7.75), 0.75, [0, 1.75], {...door, back: undefined, cols: 2, bars: [0.9]}), win(w(-6.75), 0.85, [0.3, 2.4], door)];
const g1693: Win[] = [
  ...([[5.75, 7.65], [8.6, 10.25], [11.4, 12.9]] as const).map(y => win(w(-2.7), 1.45, [...y], glass(4, sash(y[1] - y[0])))),
  ...[-4.6, -0.95].flatMap(z => [win(w(z), 0.72, [5.75, 7.65], glass(2, [0.95])), win(w(z), 0.72, [9.05, 10.25], glass(2, [0.6])), win(w(z), 0.72, [11.85, 12.9], glass(2, [0.55]))]),
  win(w(-4.7), 0.9, [1.75, 3.6], door), win(w(-4.7), 0.85, [3.8, 4.45], glass(1)), win(w(-2.2), 2.4, [2.25, 4.4], glass(5, [0.7, 1.4])), win(w(-1.65), 1.15, [0.75, 1.3], glass(4))];
const endWins: Win[] = [
  ...([[0.73, 0.72], [1.95, 0.86], [3.17, 0.72]] as const).flatMap(([z, wd]) => [win(w(z), wd, [5.3, 7.15], glass(2, [0.95])), win(w(z), wd, [8.2, 9.85], glass(2, [0.85])), win(w(z), wd, [10.8, 12.35], glass(2, [0.8]))]),
  win(w(1.3), 1.65, [1.25, 4.0], glass(1))];
const west: Front = {
  tag: 'spuistraat', a: [W, N1], b: [W, S], n: [-1, 0], ownEdge: true,
  segs: [
    {s: [0, w(N2)], bands: [[2.75, C.plaster], [99, C.brick]], wins: lowWins},
    {s: [w(N2), w(N3)], bands: [[5.0, C.plaster], [99, C.brick]], wins: g1693},
    {s: [w(N3), w(S)], bands: [[0.6, C.roof], SHOP, [99, C.brick]], wins: endWins}],
  extra: (b, F) => {
    const f = F.f;
    longBand(b, F, 0.05, w(N2) - 0.05, 2.75, 2.98, 0.22, C.plaster);
    slab(b, f, w(N2) / 2, 10.05, w(N2) - 0.1, 1.05, 0.22, C.plaster, -0.15);
    slab(b, f, w(N2) / 2, 11.1, w(N2), 0.4, 0.55, C.plaster, -0.15);
    slab(b, f, w(-8.4), 11.5, 0.16, 0.2, 1.3, C.plaster, -0.3);
    longBand(b, F, w(N2) + 0.05, w(N3) - 0.05, 4.85, 5.15, 0.28, C.plaster);
    spoutGable(b, f);
    // the stoop before the raised shop door, with its iron rails
    slab(b, f, w(-4.55), 0, 1.9, 1.68, 1.0, C.pale);
    [1.26, 0.84, 0.42].forEach((h, i) => slab(b, f, w(-3.45) + i * 0.3, 0, 0.3, h, 1.0, C.pale));
    for (const z of [-5.45, -3.65]) slab(b, f, w(z), 1.68, 0.05, 0.95, 0.05, C.dark, 0.92);
    slab(b, f, w(-4.55), 2.58, 1.85, 0.05, 0.05, C.dark, 0.92);
    // the Nieuwscentrum house: shop cornice and the deep cornice on consoles, a small window in it
    longBand(b, F, w(N3) + 0.05, w(S), 4.55, 4.9, 0.32, C.plaster);
    slab(b, f, (w(N3) + w(S)) / 2, 13.55, S - N3 - 0.05, 1.65, 0.2, C.plaster, -0.2);
    slab(b, f, (w(N3) + w(S)) / 2 + 0.1, 15.2, S - N3 + 0.15, 0.55, 1.05, C.plaster, -0.4);
    for (const z of [0.3, 1.3, 2.7, 3.55]) slab(b, f, w(z), 14.0, 0.22, 1.2, 0.45, C.plaster);
    slab(b, f, w(2.0), 13.85, 0.75, 0.6, 0.04, 'glass');
    // hoist dormer over it
    dormer(b, f, w(2.0), 15.7, 1.35, 1.35, 0.1, 1.6);
  },
};
/** The 1693 front above its eaves: shoulders at 15.5, the neck to 19 under a small pediment, the ovals in their stone frames. */
function spoutGable(b: BuildingTools, f: Frame) {
  const s0 = w(N2) + 0.03, s1 = w(N3) - 0.03, m = w(-2.65), hw = 1.45;
  const outline: V2[] = [[s0, 12.98], [s1, 12.98], [s1, 15.5], [m + hw, 15.5], [m + hw, 19.0], [m - hw, 19.0], [m - hw, 15.5], [s0, 15.5]];
  const lights: GableOpening[] = [{s: m, w: 1.45, y: [14.0, 15.35]}];
  gableWall(b, f, outline, 0.4, C.brick, 0, lights);
  slab(b, f, m, 14.0, 1.45, 1.35, 0.03, 'glass', -0.2);
  for (const d of [-0.7, -0.35, 0, 0.35, 0.7]) slab(b, f, m + d, 14.0, 0.06, 1.35, 0.05, C.plaster, -0.18);
  for (const y of [14.0, 14.65, 15.28]) slab(b, f, m, y, 1.45, 0.07, 0.05, C.plaster, -0.18);
  slab(b, f, m, 16.2, 0.95, 1.2, 0.05, C.plaster); // the hoist hatch, painted shut
  for (const [a, c] of [[s0, m - hw], [m + hw, s1]]) slab(b, f, (a + c) / 2, 15.48, c - a + 0.05, 0.16, 0.5, C.plaster, -0.42);
  slab(b, f, m, 18.98, 2 * hw + 0.2, 0.18, 0.55, C.plaster, -0.45);
  poly(b, f, m, 19.15, [[-hw, 0], [hw, 0], [0, 0.75]], 0.45, C.plaster, -0.42);
  for (const z of [-4.75, -0.95]) for (const [ww, h, y] of [[0.42, 1.15, 13.95], [0.66, 0.75, 14.15]]) slab(b, f, w(z), y, ww, h, 0.07, C.plaster);
  for (const z of [-4.75, -0.95]) slab(b, f, w(z), 14.3, 0.24, 0.45, 0.03, 'glass', 0.07);
  for (const z of [-4.7, -1.0]) slab(b, f, w(z), 8.35, 0.9, 0.28, 0.05, C.plaster);
  slab(b, f, m, 17.75, 0.22, 0.24, 1.0, C.plaster, -0.3);
}
/** A white hoist dormer: front at `out` from the wall, `d` deep, rounded head, the beam sticking out. */
function dormer(b: BuildingTools, f: Frame, t: number, y: number, ww: number, h: number, out: number, d: number) {
  slab(b, f, t, y, ww, h, d, C.plaster, out - d);
  slab(b, f, t, y + 0.25, ww * 0.62, h - 0.45, 0.03, 'glass', out);
  slab(b, f, t, y + 0.25 + (h - 0.45) / 2, ww * 0.62, 0.05, 0.03, C.plaster, out + 0.03);
  slab(b, f, t, y + 0.25, 0.05, h - 0.45, 0.03, C.plaster, out + 0.03);
  for (const e of [-1, 1]) poly(b, f, t + e * ww / 2, y, [[0, 0], [e * 0.38, 0], [e * 0.3, 0.35], [e * 0.08, 0.7], [0, h - 0.15]].slice(0, 5) as [number, number][], 0.12, C.plaster, out - 0.14);
  poly(b, f, t, y + h, [[-ww / 2 - 0.12, 0], [ww / 2 + 0.12, 0], [ww * 0.4, 0.28], [ww * 0.2, 0.46], [-ww * 0.2, 0.46], [-ww * 0.4, 0.28]], 0.3, C.plaster, out - 0.22);
  slab(b, f, t, y + h + 0.12, 0.16, 0.18, 0.9, C.plaster, out);
}

// ---- the Spui, south side: s = x - W
const v = (x: number) => x - W;
const GABLE_S: [number, number] = [0.3, 4.75], MS = 2.45;
const news: Win[] = [
  ...[-9.0, -7.27, -5.52].flatMap(x => [win(v(x), 1.2, [5.0, 6.85], glass(3, [0.62, 1.24])), win(v(x), 1.2, [7.85, 9.5], glass(3, [0.55, 1.1])), win(v(x), 1.2, [10.45, 11.95], glass(3, [0.5, 1.0]))]),
  win(v(-11.4), 0.95, [5.0, 6.85], glass(3, [0.62, 1.24])),
  win(v(-12.5), 0.8, [0.95, 3.6], glass(1, [2.0])), win(v(-10.05), 2.9, [0.55, 3.65], {...glass(4, [2.35]), sill: false}), win(v(-6.65), 2.75, [0.85, 3.65], glass(2))];
const corner: Win[] = [
  // the two flat bays and the gabled middle, storey by storey
  win(v(-3.2), 1.45, [5.85, 7.8], glass(2, [1.45])), win(v(-3.2), 1.45, [9.1, 11.2], glass(2, [1.5])),
  ...[-3.65, -2.72].flatMap(x => [arch(v(x), 0.72, [12.35, 14.2], glass(1, [0.8])), arch(v(x), 0.62, [15.55, 17.25], glass(1, [0.8]))]),
  win(v(-1.15), 0.72, [5.55, 7.75], {...door, back: undefined, bars: [1.7]}), arch(v(-0.8), 1.2, [9.35, 11.6], glass(1, [1.5]), 0.18),
  arch(v(-0.8), 1.15, [12.7, 14.8], glass(1, [1.0]), 0.4), arch(v(-0.8), 1.05, [15.85, 17.7], glass(2), 0.4),
  win(v(MS), 2.7, [5.95, 8.05], glass(3, [1.55])), win(v(MS), 2.8, [9.45, 11.4], glass(3, [1.4])), arch(v(MS), 2.8, [12.65, 14.95], glass(3, [1.35]), 0.3),
  ...[-1.05, 0, 1.05].map(d => arch(v(MS + d), 0.66, [16.05, 17.9], glass(1, [0.85]))),
  // ground floor between cream iron columns
  win(v(-3.8), 0.75, [0.9, 4.0], pane(1, [2.7])), win(v(-1.6), 2.6, [0.9, 4.0], pane(2, [2.7])), win(v(0.75), 1.35, [0.1, 3.9], {...pane(2, [2.9]), frame: C.dark, depth: 0.6}), win(v(3.65), 2.6, [0.9, 4.1], pane(2, [2.7]))];
const CORNER_BANDS: [number, Col][] = [[0.8, C.roof], [9.0, C.plaster], [99, C.pale]];
const south: Front = {
  tag: 'spui', a: [W, S], b: [ROUND[0][0], S], n: [0, 1], ownEdge: true,
  segs: [
    {s: [0, v(MID)], bands: [[0.5, C.roof], [4.3, C.plaster], [99, C.brick]], wins: news},
    {s: [v(MID), v(ROUND[0][0])], bands: CORNER_BANDS, wins: corner}],
  extra: (b, F) => {
    const f = F.f;
    longBand(b, F, 0, v(MID), 4.2, 4.5, 0.32, C.plaster);
    longBand(b, F, 0, v(MID), 12.2, 12.75, 0.1, C.plaster);
    longBand(b, F, 0, v(MID), 12.72, 13.02, 0.42, C.plaster);
    for (const x of [-13.05, -11.75, -8.3, -4.85]) slab(b, f, v(x), 0.5, 0.26, 3.7, 0.1, C.plaster);
    dormer(b, f, v(-7.27), 12.95, 1.35, 1.55, -0.15, 1.3);
    letters(b, f, 'ATHENAEUM NIEUWSCENTRUM', v(-6.65), 0.95, 0.02, 0.018, 0.02, C.plaster);
    cornerBands(b, F, v(MID), v(ROUND[0][0]), [v(GABLE_S[0]), v(GABLE_S[1])]);
    gable(b, f, v(GABLE_S[0]), v(GABLE_S[1]), 23.1, 0.85, [19.15, 20.45]);
    // mansard dormer over the west bay, the little balcony, the name board and the striped blinds
    slab(b, f, v(-3.0), 19.0, 0.95, 0.95, 0.9, C.plaster, -1.0); slab(b, f, v(-3.0), 19.15, 0.7, 0.65, 0.03, 'glass', -0.1);
    slab(b, f, v(-0.85), 5.35, 1.9, 0.12, 0.6, C.dark);
    for (let k = 0; k <= 9; k++) slab(b, f, v(-1.75) + k * 0.2, 5.47, 0.04, 0.6, 0.04, C.dark, 0.54);
    slab(b, f, v(-0.85), 6.05, 1.9, 0.05, 0.05, C.dark, 0.54);
    slab(b, f, v(1.6), 4.72, 7.4, 0.5, 0.16, C.plaster, 0.42);
    letters(b, f, 'ATHENAEUM BOEKHANDEL', v(1.6), 4.85, 0.59, 0.045, 0.03, C.dark);
    blind(b, f, v(-3.2), v(5.0));
    columns(b, f, [-4.35, -3.1, -0.15, 1.65, 2.2, 5.1].map(v));
  },
};

// ---- the round corner: three facets, one curved window per storey
const round: Front[] = [0, 1, 2].map((i): Front => {
  const a = ROUND[i], b = ROUND[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = (15 + 30 * i) * Math.PI / 180;
  return {tag: `corner ${i}`, a, b, n: [Math.sin(q), Math.cos(q)], ownEdge: true, joinSplit: false, segs: [{s: [0, L], bands: [[0.8, C.roof], [99, C.plaster]], wins: [
    win(L / 2, L - 0.12, [0.95, 4.0], pane(1, [2.65])),
    ...([[5.75, 8.0], [9.25, 11.55], [12.45, 14.75], [15.75, 17.9]] as [number, number][]).map(y => win(L / 2, L - 0.12, y, {...glass(1, [1.5]), edge: 0.05}))]}]};
});

// ---- the Spui, east side: s = S - z
const e = (z: number) => S - z;
const GABLE_E: [number, number] = [2.4, -0.15], ME = 1.15;
const east: Front = {
  tag: 'spui east', a: [E, S], b: [E, EN], n: [1, 0], ownEdge: true,
  segs: [{s: [e(ROUND[3][1]), e(EN)], bands: CORNER_BANDS, wins: [
    win(e(ME), 1.9, [5.85, 8.1], glass(2, [1.5])), win(e(ME), 1.9, [9.1, 11.6], glass(2, [1.6])),
    ...[-0.48, 0.48].flatMap(d => [arch(e(ME + d), 0.76, [12.9, 14.85], glass(1, [0.95])), arch(e(ME + d), 0.76, [16.2, 18.1], glass(1, [0.95]))]),
    win(e(-1.6), 0.98, [5.9, 7.85], glass(1, [1.3])), win(e(-1.6), 0.98, [9.2, 11.35], glass(1, [1.45])), arch(e(-1.6), 0.95, [12.6, 14.5], glass(1, [0.95])), arch(e(-1.6), 0.95, [15.75, 17.6], glass(2, [0.95])),
    win(e(0.55), 3.6, [0.9, 3.9], pane(3, [2.6])), win(e(-2.05), 0.85, [0.3, 2.95], door), win(e(-2.05), 0.85, [3.15, 4.1], glass(1))]}],
  extra: (b, F) => {
    const f = F.f;
    cornerBands(b, F, e(ROUND[3][1]), e(EN), [e(GABLE_E[0]), e(GABLE_E[1])]);
    gable(b, f, e(GABLE_E[0]), e(GABLE_E[1]), 22.8, 0.75, [19.3, 20.6]);
    slab(b, f, e(-1.6), 19.1, 0.95, 0.9, 0.9, C.plaster, -1.0); slab(b, f, e(-1.6), 19.25, 0.7, 0.6, 0.03, 'glass', -0.1);
    blind(b, f, e(2.4), e(-1.2));
    columns(b, f, [-1.35, -2.75].map(e));
  },
};
const house: Front = {
  tag: 'spui east house', a: [E2, EN], b: [E2, EE], n: [1, 0], ownEdge: true,
  segs: [{s: [0, EN - EE], bands: [[0.9, C.roof], [3.4, C.plaster], [99, C.brick]], wins: [
    ...[1.25, 3.2].flatMap(s => ([[3.75, 5.5], [6.75, 8.5], [9.65, 11.45], [12.5, 14.35]] as [number, number][]).map(y => win(s, 1.08, y, glass(1, [1.15])))),
    win(1.5, 2.4, [1.1, 3.05], glass(1)), win(3.4, 0.8, [0.3, 2.9], door)]}],
  extra: (b, F) => {
    longBand(b, F, 0, F.len, 3.35, 3.65, 0.3, C.plaster);
    longBand(b, F, 0, F.len, 15.0, 16.35, 0.14, C.plaster);
    longBand(b, F, 0, F.len, 16.3, 16.75, 0.5, C.plaster);
    for (const s of [0.25, 1.55, 2.9, 4.2]) slab(b, F.f, s, 15.4, 0.22, 0.95, 0.38, C.plaster);
    dormer(b, F.f, 2.2, 16.72, 1.5, 1.5, -0.2, 1.8);
  },
};

/** The corner building's plaster courses and its cornice, which stops against the gable. */
function cornerBands(b: BuildingTools, F: FR, s0: number, s1: number, g: [number, number]) {
  for (const [y0, y1, d] of [[5.35, 5.6, 0.12], [8.75, 9.02, 0.14], [11.75, 12.2, 0.07], [15.05, 15.45, 0.1]]) longBand(b, F, s0, s1, y0, y1, d, C.plaster);
  longBand(b, F, s0, s1, 4.35, 4.75, 0.5, C.dark);
  // the middle under the gable is plastered up to the fourth storey: piers beside and between its windows
  for (const s of g) slab(b, F.f, s, 9.0, 0.34, 6.05, 0.09, C.plaster);
  for (const [a, c] of [[s0, g[0]], [g[1], s1]]) if (c - a > 0.4) { longBand(b, F, a, c, 18.15, 18.5, 0.12, C.plaster); longBand(b, F, a, c, 18.45, 18.85, 0.42, C.plaster); }
}
/** A pointed gable: kneelers, the slopes under a stone coping, a flat top with its finial, one arched light, the roof behind it. */
function gable(b: BuildingTools, f: Frame, s0: number, s1: number, top: number, lw: number, ly: [number, number]) {
  const m = (s0 + s1) / 2, foot = EAVE - 0.02, sh = foot + 0.75, tw = 0.38;
  gableWall(b, f, [[s0, foot], [s1, foot], [s1, sh], [m + tw, top], [m - tw, top], [s0, sh]], 0.4, C.pale, 0, [{s: m, w: lw, y: ly}]);
  slab(b, f, m, ly[0], lw, ly[1] - ly[0], 0.03, 'glass', -0.17);
  slab(b, f, m, ly[0], 0.06, ly[1] - ly[0], 0.05, C.plaster, -0.15);
  slab(b, f, m, ly[0] - 0.14, lw + 0.3, 0.14, 0.12, C.plaster);
  slab(b, f, m, ly[1], lw + 0.3, 0.2, 0.08, C.plaster);
  for (const d of [-1, 1]) {
    poly(b, f, m, sh, [[d * (m - s0), 0], [d * (m - s0), 0.2], [d * tw, top - sh + 0.2], [d * tw, top - sh]], 0.5, C.pale, -0.42);
    slab(b, f, m + d * ((s1 - s0) / 2 - 0.02), foot - 0.25, 0.42, 0.95, 0.5, C.plaster, -0.35);
  }
  slab(b, f, m, top - 0.02, 2 * tw + 0.25, 0.28, 0.5, C.plaster, -0.42);
  slab(b, f, m, top + 0.26, 0.09, 0.6, 0.09, C.roof, -0.2);
  // the roof behind: low, 3DBAG has nothing over 21 m but the gables
  const back = 2.4, hw = (s1 - s0) / 2 - 0.1, h = TOP + 0.7 - foot, in_ = hw * (h - 0.6) / (top - foot);
  poly(b, f, m, foot, [[-hw, 0], [hw, 0], [hw, 0.6], [hw - in_, h], [in_ - hw, h], [-hw, 0.6]], back, C.roof, -back - 0.38);
}
/** Red and white striped blind over a shop window. */
function blind(b: BuildingTools, f: Frame, s0: number, s1: number) {
  const n = Math.max(4, Math.round((s1 - s0) / 0.62)), ww = (s1 - s0) / n;
  for (let i = 0; i < n; i++) blindStrip(b, f, s0 + ww * i, ww, i % 2 ? C.plaster : C.cloth);
}
function blindStrip(b: BuildingTools, f: Frame, t: number, ww: number, c: Col) {
  const hi = 4.32, lo = 3.6, out = 1.35, at = (s: number, y: number, o: number) => [f.origin[0] + f.tangent[0] * s + f.n[0] * o, y, f.origin[1] + f.tangent[1] * s + f.n[1] * o];
  const A = at(t, hi, 0.05), B = at(t + ww, hi, 0.05), D = at(t + ww, lo, out), G = at(t, lo, out), H = at(t + ww, lo - 0.2, out), K = at(t, lo - 0.2, out);
  const quad = (p: number[], q: number[], r: number[], s: number[]) => [...p, ...q, ...r, ...p, ...r, ...s];
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([...quad(G, D, B, A), ...quad(A, B, D, G), ...quad(K, H, D, G), ...quad(G, D, H, K)], 3));
  g.computeVertexNormals();
  b.add(g, c as never);
}
/** Cream iron columns with a spread head under the canopy. */
function columns(b: BuildingTools, f: Frame, ss: number[]) {
  for (const s of ss) { slab(b, f, s, 0.8, 0.2, 3.4, 0.14, C.pillar); slab(b, f, s, 3.75, 0.5, 0.5, 0.22, C.pillar); slab(b, f, s, 0.8, 0.32, 0.35, 0.2, C.pillar); }
}

export function buildAthenaeum(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src: {surfaces, nativeRing} as Src, fronts: [west, south, ...round, east, house],
    wall: C.brick, roof: C.roof, ledge: C.plaster, setbackAbove: 99, storey: 3, firstSill: 5, gridWin: 1.2,
    defaults: {edge: 0.08}, gridDefaults: {edge: 0.08, cols: 2, frame: C.frame}, plain: () => true,
  });
  // the round corner's courses, drum, cornice and white hood
  const drum = (r: number, y0: number, y1: number, c: Col) => b.add(new T.CylinderGeometry(r, r, y1 - y0, 24).translate(RC[0], (y0 + y1) / 2, RC[1]), c as never);
  for (const [y0, y1, d] of [[5.35, 5.6, 0.14], [8.4, 9.02, 0.16], [11.75, 12.2, 0.1], [15.0, 15.5, 0.14], [18.3, 18.75, 0.2], [18.75, 19.05, 0.4]]) drum(RR + d, y0, y1, C.plaster);
  drum(RR + 0.5, 4.35, 4.75, C.dark);
  drum(RR, 19.05, 20.35, C.plaster);
  drum(RR + 0.28, 20.35, 20.65, C.plaster);
  b.add(new T.SphereGeometry(RR + 0.2, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1).translate(RC[0], 20.62, RC[1]), C.plaster as never);
}
