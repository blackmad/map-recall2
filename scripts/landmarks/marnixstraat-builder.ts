/**
 * Marnixstraat. Nos. 14-56 (1872) are two designs set down seventeen times: a flat front under a white cornice and, every fourth house, the
 * same front under a wide white pediment. Nos. 319-345 (1882-1888) are ten house fronts in one line each.
 *
 * Sizes were read off rectified panoramas of 2025-06 and 2025-07 (Gemeente Amsterdam, CC BY 4.0). Nos. 28, 30, 46 and 48 stood behind trees or
 * out of reach; the row's own order (pediment, three flat fronts, pediment) says which of the two each is.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archRing, glazingBars, type Look, type Pen, type Pt, type Slope} from './amsterdam-1900/pieces';
import type {Floor} from './clercq-84-builder';
import {BRICK, doors, front as anyFront, PAINT, shop, TERRA, TRIM, win, WOOD, type Bay, type Front, type Head, type Top} from './amsterdam-1910-row';
import {all, cornice, course, moulds, type Piece} from './amsterdam-1870-row';

const PLAIN: Look = {...BRICK, arch: 'sandstone', roof: TERRA}, GREYTILE: Look = {...PLAIN, roof: 'slate'};

/* 1872: the workers' houses. */
const LOW: Floor[] = [{sill: 4.05, head: 6.0, floor: 4}, {sill: 6.95, head: 8.85, floor: 6.9}], E0 = 10.5;
const wall = (t: number, y: number, p: Pen) => p.face([[t - 0.07, y - 0.13], [t + 0.07, y - 0.13], [t + 0.07, y + 0.13], [t - 0.07, y + 0.13]], [], 0.04, 'green');
/** The white board under the gutter, standing forward over the stair bay; or the two raking boards of a pediment. */
const flatBoard: Piece = (p, W) => { cornice(E0, 1.15, 0)(p, W); p.box(4.15, 6.95, E0 - 1.2, E0 + 0.05, 0.05, 0.2, TRIM); p.box(4.05, 7.05, E0 - 0.05, E0 + 0.1, 0, 0.66, TRIM); };
const rakes: Piece = (p, W) => {
  const m = W / 2, top = 13.0, k = (top - E0) / m, y = (t: number) => top - Math.abs(t - m) * k;
  for (const [a, z, o] of [[0, m - 1.4, 0], [m - 1.4, m, 0.12], [m, m + 1.4, 0.12], [m + 1.4, W, 0]]) {
    p.slab([[a, y(a) - 1.05], [z, y(z) - 1.05], [z, y(z)], [a, y(a)]], -0.05, 0.1 + o, TRIM);
    p.slab([[a, y(a) - 0.2], [z, y(z) - 0.2], [z, y(z) + 0.06], [a, y(a) + 0.06]], -0.05, 0.42 + o, TRIM);
  }
};
const chimney: Piece = (p, W) => { for (const t of [1.0, W - 1.6]) { p.box(t - 0.5, t + 0.5, 11, 13.6, -3.6, -2.6, 'brick'); p.box(t - 0.56, t + 0.56, 13.5, 13.66, -3.66, -2.54, 'sandstone'); } };
const ironwork: Piece = (p, W) => { for (const y of [3.6, 6.4, 9.15]) for (const t of [0.35, 2.05, 3.95, 7.05, 8.95, W - 0.75]) wall(t, y, p); };
/** One of the row; `v` is a pediment or a flat front, `n` how many ground-floor doors a pediment has. */
interface Worker {ped?: number; k?: Look; bars?: boolean; pipe?: number}
function worker(b: BuildingTools, a: P2, z: P2, v: Worker) {
  const ts = v.ped ? [0.8, 2.15, 3.5, 7.85, 9.2, 10.6] : [1.2, 2.85, 8.15, 9.85], m = 5.6, w = v.ped ? 0.95 : 1.05, side = v.ped === 3 ? [0.8, 7.85] : [];
  const stair: Piece = p => { if (v.bars) for (const s of LOW) glazingBars(p, v.k ?? PLAIN, {t: m, w: 1.02, sill: s.sill, head: s.head}); };
  anyFront(b, a, z, {k: v.k ?? PLAIN, band: null, heads: ['flat', 'flat'], gutter: 'coping', S: LOW, slope: {eaves: E0, roof: 12.7, lean: 3.6}, foot: 3.9, pipe: v.pipe, bays: [...ts, m].map(t => ({t, w: t === m ? 1.02 : w})),
    tops: v.ped ? [{m: 5.8, half: [], line: [[0, E0 + 0.05], [5.8, 12.95], [11.6, E0 + 0.05]], w: 0.95, y: [9.7, 11.35], at: m, hoist: false, coping: TRIM}] : [],
    more: all(v.ped ? rakes : flatBoard, ironwork, chimney, stair),
    g: {street: 'Marnixstraat', windows: ts.filter(t => !side.includes(t)).map(t => win(t, w, 1.0, 3.0)), doors: v.ped ? [...side, m].flatMap(t => doors(t - 0.45, 1, 'dark', 0.9)) : doors(m - 0.76, 2, 'dark', 0.72)}});
}
const workers = (b: BuildingTools, P: P2[], list: Worker[]) => list.forEach((v, i) => worker(b, P[i], P[i + 1], v));

export function buildMarnixstraat14Row(_w: number, _d: number, b: BuildingTools) {
  workers(b, [[-4.82, 4.33], [-0.57, -6.46], [3.68, -17.25], [7.92, -28.01], [12.18, -38.82], [16.42, -49.59], [20.65, -60.33], [24.95, -71.27]],
    [{bars: true, pipe: 6.85}, {bars: true}, {ped: 1, bars: true}, {pipe: 4.0}, {k: GREYTILE}, {k: GREYTILE, pipe: 6.85}, {ped: 1, k: GREYTILE}]);
}
export function buildMarnixstraat28Row(_w: number, _d: number, b: BuildingTools) {
  workers(b, [[-26.13, 58.43], [-21.8, 47.43], [-17.55, 36.66], [-13.3, 25.88], [-9.06, 15.11], [-4.82, 4.32], [-0.57, -6.45]], [{ped: 1}, {}, {pipe: 4.1}, {bars: true}, {ped: 1}, {}]);
}
export function buildMarnixstraat46Row(_w: number, _d: number, b: BuildingTools) {
  workers(b, [[-4.46, 3.72], [-0.09, -7.26], [4.32, -18.29], [8.63, -29.09], [12.9, -40.08], [17.07, -50.81], [21.52, -62.29]], [{k: GREYTILE, bars: true, pipe: 10.9}, {k: GREYTILE, bars: true, ped: 3}, {k: GREYTILE, bars: true, pipe: 4.2}, {bars: true, pipe: 4.2}, {bars: true}, {ped: 1}]);
}

/* 1882-1888. */
type Line = Omit<Front, 'S' | 'slope'> & {S: Floor[]; e: number; slope?: Slope};
const RED: Look = {...BRICK, wall: 'greyBrick', arch: 'sandstone'};
const row = (b: BuildingTools, P: P2[], list: Line[]) => list.forEach(({e, ...o}, i) => anyFront(b, P[i], P[i + 1], {k: PLAIN, band: null, gutter: 'coping', slope: {eaves: e, roof: e + 0.35, lean: 1.3}, ...o, g: {street: 'Marnixstraat', ...o.g}}));
const S3 = (s: [number, number, number], h: [number, number, number]): Floor[] => h.map((head, i) => ({sill: s[i], head, floor: s[i] - 0.1}));
const at = (ts: number[], w = 1.15): Bay[] => ts.map(t => ({t, w}));
const FIELD: Head[] = ['field', 'field', 'field'], GOTHIC = S3([5.25, 8.6, 12.1], [7.55, 10.9, 13.95]);
const tall = (m: number): Top => ({m, half: [[3.55, 17.0], [2.75, 17.25], [2.2, 18.3], [1.85, 19.4], [1.85, 20.0], [1.55, 20.1], [0.35, 21.9], [0.3, 22.2]], w: 1.25, y: [15.75, 17.35], round: true, hoist: false});
/** One great round arch of brick round the attic of nos. 319 and 325. */
const great = (m: number): Piece => p => archRing(p, {t: m, w: 6.2, sill: 14, spring: 15.6, crown: 18.55}, 'sandstone', {th: 0.22});
/** The white scallop shells over the windows of nos. 331 to 335. */
const shells = (ts: number[], y: number, w = 1.15): Piece => p => { for (const t of ts) { const n = 10, arc = Array.from({length: n + 1}, (_, i): Pt => { const u = Math.PI * i / n; return [t - Math.cos(u) * w * 0.52, y + 0.06 + Math.sin(u) * w * 0.5]; });
  p.face([...arc].reverse(), [], 0.05, TRIM); archRing(p, {t, w: w * 1.02, sill: y - 1, spring: y + 0.06, crown: y + 0.06 + w * 0.51}, TRIM, {th: 0.09}); } };
/** White courses between the windows, stopping short of the glass. */
const stripes = (ts: number[], ys: number[], w = 1.3): Piece => (p, W) => { for (const y of ys) { let a = 0.05; for (const t of [...ts, W + w]) { const z = Math.min(W - 0.05, t - w / 2); if (z - a > 0.1) p.box(a, z, y, y + 0.16, 0, 0.05, TRIM); a = t + w / 2; } } };
const lids = (ts: number[], y: number, w: number, point = false): Piece => p => { for (const t of ts) { p.box(t - w / 2 - 0.22, t + w / 2 + 0.22, y + 0.22, y + 0.4, 0, 0.28, TRIM); p.box(t - w / 2 - 0.12, t + w / 2 + 0.12, y, y + 0.22, 0, 0.09, TRIM); if (point) p.slab([[t - w / 2 - 0.22, y + 0.4], [t + w / 2 + 0.22, y + 0.4], [t, y + 0.72]], 0, 0.24, TRIM); } };
const surrounds = (ts: number[], S: Floor, w: number): Piece => p => { for (const t of ts) for (const s of [-1, 1]) p.box(t + s * (w / 2 + 0.09) - 0.09, t + s * (w / 2 + 0.09) + 0.09, S.sill - 0.1, S.head + 0.1, 0, 0.07, TRIM); };
const PAL = S3([5.5, 8.9, 12.15], [7.7, 11.0, 14.2]);
/** Nos. 327 and 329, a mirrored pair under one shared pediment: `a` the two windows, `m` the bay by the shared wall. */
const palace = (a: number[], m: number, left: boolean): Piece => all(cornice(16.0, 1.45, 0.42), surrounds([...a, m], PAL[0], 1.15), surrounds([...a, m], PAL[1], 1.15), surrounds([...a, m], PAL[2], 1.15), lids(a, 7.75, 1.15), lids([m], 7.75, 1.15, true), moulds([...a, m], 1.3, 11.05), course([4.55, 5.1], TRIM, 0.2, 0.14), course([8.55], TRIM, 0.14, 0.1), course([11.85], TRIM, 0.14, 0.1),
  (p, W) => { const [x0, x1] = left ? [W - 2.3, W] : [0, 2.3], hi = left ? x1 : x0, lo = left ? x0 : x1; p.slab(left ? [[lo, 16], [hi, 16], [hi, 16.95], [lo - 0.1, 16.15]] : [[hi, 16], [lo, 16], [lo + 0.1, 16.15], [hi, 16.95]], 0, 0.5, TRIM); });
const banded: Piece = (p, W) => { for (const y of [1.7, 2.25, 2.8, 3.35]) for (const [a, z] of W ? [[0, 0.35], [W - 0.35, W]] : []) p.box(a, z, y, y + 0.2, 0, 0.04, TRIM); };
const triple = [1.3, 3.25, 5.2];

export function buildMarnixstraat319Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[-6.88, -5.72], [-8.24, 1.45], [-9.58, 8.49], [-10.94, 15.63], [-12.3, 22.78], [-13.52, 29.19], [-14.77, 35.79], [-15.96, 42.03], [-17.14, 48.25], [-18.34, 54.55]], [
    {k: RED, S: GOTHIC, e: 15.6, heads: FIELD, bays: at([1.75, 3.65, 6.15], 1.2), tops: [tall(3.65)], more: great(3.65), g: {shops: [shop(0.75, 2.35, PAINT, 0.7, 4.0, 0), shop(2.75, 3.7, PAINT, 0.4, 4.0, 0), shop(4.05, 5.7, PAINT, 0.7, 4.0, 0)], doors: doors(6.15, 1, WOOD, 0.85)}, foot: 4.4},
    {k: RED, S: GOTHIC, e: 16.2, slope: {eaves: 16.2, roof: 17.4, lean: 1.2}, heads: FIELD, bays: at([1.55, 3.4, 6.05], 1.2), lucarnes: [{t: 2.45, w: 1.4}], more: all(cornice(16.2, 0.55, 0.7), course([15.1], TERRA, 0.3, 0.08)), pipe: 7.05, foot: 4.4, g: {windows: [win(1.55, 1.15, 1.5, 3.9), win(3.4, 1.15, 1.5, 3.9)], doors: doors(5.45, 2, WOOD, 0.68)}},
    {k: RED, S: GOTHIC, e: 16.3, heads: FIELD, bays: at([1.25, 3.9, 5.75], 1.2), lucarnes: [{t: 4.75, w: 1.45}], more: all(cornice(16.3, 0.55, 0.7), course([15.1], TERRA, 0.3, 0.08)), pipe: 0.15, foot: 4.4, g: {windows: [win(3.9, 1.15, 1.5, 3.9), win(5.75, 1.15, 1.5, 3.9)], doors: doors(0.65, 2, WOOD, 0.68)}},
    {k: RED, S: GOTHIC, e: 15.6, heads: FIELD, bays: at([1.2, 3.7, 5.65], 1.2), tops: [tall(3.65)], more: great(3.65), foot: 4.4, g: {shops: [shop(1.7, 3.35, PAINT, 0.7, 4.0, 0), shop(3.75, 4.65, PAINT, 0.4, 4.0, 0), shop(5.05, 6.75, PAINT, 0.7, 4.0, 0)], doors: doors(0.35, 1, WOOD, 0.85)}},
    {S: PAL, e: 16.0, heads: ['flat', 'arch', 'flat'], bays: at([1.1, 2.95, 5.55], 1.12), lucarnes: [{t: 3.0, w: 1.35}], more: all(palace([1.1, 2.95], 5.55, true), banded), g: {windows: [win(1.1, 1.15, 1.3, 3.5), win(2.95, 1.15, 1.3, 3.5)], doors: doors(4.8, 2, 'dark', 0.7)}},
    {S: PAL, e: 16.0, heads: ['flat', 'arch', 'flat'], bays: at([1.15, 3.7, 5.5], 1.12), lucarnes: [{t: 3.7, w: 1.35}], pipe: 6.5, more: all(palace([3.7, 5.5], 1.15, false), banded), g: {windows: [win(3.75, 1.15, 1.3, 3.5), win(5.5, 1.15, 1.3, 3.5)], doors: doors(0.45, 2, WOOD, 0.7)}},
    {S: S3([4.8, 8.3, 11.6], [7.0, 10.4, 13.65]), e: 16.1, heads: ['flat', 'blocks', 'flat'], bays: at([1.35, 3.25, 5.15], 1.1), lucarnes: [{t: 3.25, w: 1.3, flat: true, h: 1.5}], more: all(cornice(16.1, 1.15, 0), shells([1.35, 3.25, 5.15], 13.65), shells([1.35, 3.25, 5.15], 7.0), stripes([1.35, 3.25, 5.15], [7.05, 8.15, 10.45, 11.55, 12.7, 13.75]), course([4.25], TRIM, 0.18, 0.2)),
      g: {paint: [[0.1, 6.15]], col: PAINT, windows: [win(1.3, 1.0, 1.0, 3.4)], doors: [...doors(2.4, 2, 'concrete', 0.7), ...doors(4.65, 1, 'concrete', 0.9)]}},
    {k: {...PLAIN, wall: 'brick'}, S: S3([4.8, 8.15, 11.6], [7.1, 10.35, 13.95]), e: 16.4, heads: ['white', 'white', 'blocks'], bays: at([1.55, 3.45, 5.35], 1.1), lucarnes: [{t: 3.5, w: 1.35, flat: true, h: 1.75}, {t: 1.4, w: 0.9, flat: true, h: 0.7}, {t: 5.6, w: 0.9, flat: true, h: 0.7}], more: all(cornice(16.4, 1.3, 0), surrounds([1.55, 3.45, 5.35], {sill: 4.8, head: 7.1, floor: 4}, 1.1), surrounds([1.55, 3.45, 5.35], {sill: 8.15, head: 10.35, floor: 4}, 1.1)),
      g: {shops: [shop(2.45, 4.35, 'dark', 0.4, 3.3, 0.15), shop(4.8, 6.05, PAINT, 0.7, 3.4, 0.05)], doors: doors(1.0, 1, PAINT, 1.05)}},
    {S: S3([4.8, 8.35, 11.65], [7.05, 10.4, 13.6]), e: 16.8, heads: ['flat', 'blocks', 'flat'], bays: at([1.65, 3.55, 5.5], 1.1), lucarnes: [{t: 3.5, w: 1.3, flat: true, h: 1.4}], more: all(cornice(16.8, 1.8, 0), shells([1.65, 3.55, 5.5], 13.6), shells([1.65, 3.55, 5.5], 7.05), stripes([1.65, 3.55, 5.5], [7.1, 8.25, 10.45, 11.55, 12.75, 13.85]), course([4.2], TRIM, 0.2, 0.22), course([3.65], TRIM, 0.45, 0.06)),
      g: {windows: [win(3.55, 1.7, 1.2, 3.35)], doors: [...doors(1.15, 1, 'dark', 1.0), ...doors(5.0, 1, 'dark', 1.0)]}},
  ]);
}
export function buildMarnixstraat341Row(_w: number, _d: number, b: BuildingTools) {
  const a = [1.65, 3.55, 5.45], z = [7.7, 10.05];
  row(b, [[-1.83, -9.84], [-4.0, 1.57]], [
    {S: S3([4.7, 8.2, 11.6], [7.0, 10.35, 13.75]), e: 16.1, heads: ['white', 'white', 'blocks'], bays: [...at(a, 1.08), ...z.flatMap((t): Bay[] => [{t, w: 1.1, floors: [0, 2], head: 'flat'}, {t, w: 1.1, floors: [1], head: 'blocks'}])], lucarnes: [{t: 3.55, w: 1.5, flat: true, h: 2.0}, {t: 9.2, w: 1.35, flat: true, h: 1.5}],
      more: all(cornice(16.1, 1.15, 0), (p: Pen) => p.box(6.5, 7.0, 4, 15, -0.02, 0.1, 'brick'), shells(z, 13.75), shells(z, 7.0)), g: {shops: [shop(3.0, 4.15, PAINT, 0.9, 3.35, 0.05), shop(8.75, 11.4, PAINT, 0.9, 3.4, 0.4)], doors: [...doors(1.2, 1, 'dark', 1.0), ...doors(5.05, 1, 'dark', 1.0), ...doors(7.2, 1, 'dark', 0.95)]}},
  ]);
}

export const MARNIXSTRAAT: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'mar-14-26': buildMarnixstraat14Row, 'mar-28-38': buildMarnixstraat28Row, 'mar-46-56': buildMarnixstraat46Row, 'mar-319-335': buildMarnixstraat319Row, 'mar-341-345': buildMarnixstraat341Row,
};
