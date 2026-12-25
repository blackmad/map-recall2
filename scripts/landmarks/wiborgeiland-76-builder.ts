/**
 * WIBORGEILAND, the long row on the quay (BAG pand 0363100012249707, 2020, 88 homes), redone 2026-12-23. From the north-east: a brick
 * corner block under a dark steel crown, four brick spout gables, a broad buff warehouse gable with wine-red shutters, three dark houses
 * with white stepped bays, a brown warehouse with arched windows, loggias and a stone gateway (ANNO 2018), three gables with hung
 * balconies, two red houses with white bays, two dark gables with white sashes, and a buff corner block with pilasters. Each design is
 * written once and placed in the order of the straightened Gemeente Amsterdam panoramas (2022-2025, CC BY 4.0); heights 3DBAG less the
 * quay (its ground is the water). The water side is read from oblique views at both ends, its middle is inferred.
 */
import type {BuildingTools} from './cultural-builders';
import type {Col, P2} from './modern-front-kit';
import {beginParts, box, buildMass, buildRow, endParts, front, grid, mirror, placer, prow, rail, storeys, type Design, type House, type Item} from './newbuild-kit';
import {wallLetters} from './houthavens-shell';
import source from './wiborgeiland-76-footprints.json';

const A: P2 = [-386.6, 75.3], B: P2 = [-501.8, -22.5], C: P2 = [-488.8, -37.8], E: P2 = [-380.5, 54.3];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]), U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
/** t along the quay from the north-east corner, v behind the front */
const at0 = (t: number, v = 0): P2 => [A[0] + U[0] * t - U[1] * v, A[1] + U[1] * t + U[0] * v];
type Y2 = [number, number];
const D = (wall: Col, items: Item[], more: Partial<Design> = {}): Design => ({wall, floors: [0, 4], cols: [], frame: 'frame', railC: 'bronze', slab: 'bronze', door: 'bronze', gate: 'bronze', edge: 0.08, items, ...more} as Design);
const w = (ts: number[], ww: number, ys: Y2[], more: Partial<Item> = {}): Item[] => grid(ts.map(t => [t, ww]), ys, more);
const SILL: [number, number, Col] = [0.12, 0.1, 'stone'];
const door = (t: number, c: Col = 'bronze', ww = 1): Item => ({t, w: ww, y: [0.05, 3.1], kind: 'door', c});

// 1. a spout gable with French windows between small lights
const GABLE = (W: number, wall: Col): Design => { const m = W / 2; return D(wall, [...w([m], 2.1, [[4.4, 6.5], [7.4, 9.4], [10.4, 12.4]], {cols: 3, sill: SILL}), ...w([m - 1.75, m + 1.75], 0.46, [[5.1, 6.5], [8.1, 9.4], [11.1, 12.4]], {sill: SILL}),
  {...door(1.1, 'bronze', 1.05), surround: [0.14, 0.06, 'stone']}, ...w([W - 2.5, W - 1.05], 0.95, [[1.2, 3.4]], {bars: [0.45], head: [0.2, 0.06, 'stone']}), ...w([W - 2.5, W - 1.05], 0.95, [[0.2, 0.9]])], {base: [1.1, 'slate']}); };
// 2. the broad gable with shutters
const SH: Y2[] = [[4.25, 6.3], [7.2, 9.2], [10.15, 12.1]];
const SHUTTERS = D('sandstone', [...w([2.75], 2.3, SH, {cols: 2}), ...w([7.75], 2.3, SH, {cols: 2}), {t: 2, w: 2.4, y: [1.3, 3.3], cols: 2, bars: [0.65]}, {t: 5.2, w: 2.9, y: [0.05, 3.3], kind: 'door', c: 'bronze', cols: 2}, {t: 8.2, w: 1.9, y: [1.3, 3.3], cols: 2, bars: [0.65]}, {t: 2, w: 2.4, y: [0.25, 0.95], cols: 2}],
  {boxes: [...SH.flatMap(([a, z]) => [1, 4.5, 6, 9.45].map(t => [t - 0.5, t + 0.5, a - 0.05, z + 0.05, 0.08, 'red'] as [number, number, number, number, number, Col])), [0, 9.8, 3.5, 3.85, 0.08, 'concrete']]});
// 3. dark or red brick with a stepped white bay
const BAYF: Y2[] = [[4.6, 6.95], [7.9, 9.95], [10.95, 13.05]];
const WHITEBAY = (W: number, wall: Col): Design => { const m = W / 2, f = (t0: number, t1: number, y0: number, y1: number): [number, number, number, number, number, Col] => [m + t0, m + t1, y0, y1, 0.22, 'stone']; return D(wall, [
  {t: m, w: 1.95, y: BAYF[0], cols: 3}, {t: m, w: 1.95, y: BAYF[1], kind: 'loggia', deep: 1.2, c: 'stone', rail: 'none'}, {t: m, w: 1.95, y: BAYF[2], cols: 3}, ...w([m - 1.98, m + 1.98], 0.5, [[5.75, 6.75], [8.75, 9.75], [11.9, 12.9]], {sill: SILL}),
  ...w([1.15, 2.85], 1.35, [[1.35, 2.95], [3.15, 3.85]], {cols: 1}), ...w([1.15, 2.85], 1.35, [[0.25, 1]]), {t: W - 0.95, w: 1.05, y: [0.05, 2.95], kind: 'door', c: 'bronze'}, {t: W - 0.95, w: 1.05, y: [3.15, 3.85]}],
  {boxes: [[0.03, W - 0.03, 3.95, 4.35, 0.2, 'stone'], f(-1.32, -0.99, 4.35, 13.7), f(0.99, 1.32, 4.35, 13.7), f(-0.99, 0.99, 7.05, 7.85), f(-0.99, 0.99, 10.05, 10.88), f(-0.99, 0.99, 13.15, 13.7), [0.03, 0.4, 0, 3.95, 0.08, 'stone'], [1.88, 2.12, 0, 3.95, 0.08, 'stone'], [3.6, W - 1.55, 0, 3.95, 0.08, 'stone'], [W - 0.36, W - 0.03, 0, 3.95, 0.08, 'stone'],
    [0.4, 1.88, 1.05, 1.3, 0.08, 'stone'], [2.12, 3.6, 1.05, 1.3, 0.08, 'stone'], [0, W, 14.85, 15.2, 0.14, 'stone']]}); };
// 4. a tall gable with a hung balcony and louvres over the French windows
const HUNG = (W: number, wall: Col): Design => { const m = W / 2; return D(wall, [...w([m], 2.3, [[4.55, 6.85]], {cols: 4}), {t: m, w: 2.3, y: [7.75, 9.95], kind: 'balcony', bw: 2.9, deep: 1.2, cols: 4, rail: 'bars', railC: 'slate'}, ...w([m], 2.3, [[11, 13.05]], {cols: 4}), ...w([m], 2.3, [[6.95, 7.35], [10.05, 10.75], [13.15, 13.7]], {kind: 'panel', c: 'slate'}),
  door(1.1, 'bronze', 1.05), ...w([m + 0.35, m + 1.95], 0.95, [[1.35, 3.6]], {bars: [0.5]}), ...w([m + 0.35, m + 1.95], 0.95, [[0.25, 1]])], {boxes: [[0.03, W - 0.03, 3.95, 4.3, 0.1, 'concrete']]}); };
// 5. a dark gable with three white sashes a storey
const SASH = (W: number, wall: Col): Design => { const m = W / 2; return D(wall, [...w([m - 1.55, m, m + 1.55], 1.02, [[4.35, 6.5], [7.35, 9.35], [10.35, 12.3]], {frame: 'white', bars: [0.22, 0.62], edge: 0.1, sill: SILL}),
  ...w([m - 0.35, m + 1.2 - 2.75], 1.02, [[1.3, 3.5]], {bars: [0.45], frame: 'white'}), ...w([m - 0.35, m - 1.55], 1.02, [[0.25, 0.95]]), door(W - 0.95, 'red', 1)], {}); };
/** a gable from the sill of its hatch: gutter `eave` over that, ridge `h` over it */
const gab = (m: number, eave: number, h: number, y1: number, more: Partial<Item> = {}, tip = 1, coping: Col = 'slate') => ({h, tip, eave, coping, rear: false, roof: 'slate' as Col, win: [{t: m, w: 1, y: [0, y1] as Y2, bars: [0.35], sill: SILL, ...more}]});
const blank = (wall: Col): Design => D(wall, []);
type Part = [number, (W: number) => Design, Partial<House>];
const ROW1: Part[] = [[5.2, W => GABLE(W, 'brick'), {top: 13.2, gable: gab(2.6, 0.95, 4.2, 15.2)}], [5.3, W => GABLE(W, 'pink'), {top: 13.2, gable: gab(2.65, 0.95, 4.2, 15.2)}], [5.7, W => GABLE(W, 'pink'), {top: 13.3, gable: gab(2.85, 1.2, 4.7, 15.4)}], [5.4, W => GABLE(W, 'pink'), {top: 13.3, gable: gab(2.7, 1.2, 4.7, 15.4)}],
  [9.8, () => SHUTTERS, {top: 13.8, gable: {...gab(2.95, 0.5, 4, 15.6, {}, 5.7, 'concrete'), win: [2.95, 7.1].map(t => ({t, w: 1.6, y: [0.15, 15.6] as Y2, cols: 2}))}}], [5.7, W => WHITEBAY(W, 'greyBrick'), {top: 15.1}], [5.8, W => WHITEBAY(W, 'greyBrick'), {top: 15.1}], [5.6, W => WHITEBAY(W, 'greyBrick'), {top: 15.1}]];
const ROW2: Part[] = [[5.5, W => HUNG(W, 'brick'), {top: 14.5, gable: gab(2.75, 0.5, 4.1, 16.4, {w: 0.8, sill: undefined})}], [5.7, W => HUNG(W, 'pink'), {top: 14.5, gable: gab(2.85, 0.5, 3.7, 16.4, {w: 0.8, sill: undefined})}], [5.6, W => HUNG(W, 'brick'), {top: 14.5, gable: gab(2.8, 0.5, 3.7, 16.4, {w: 0.8, sill: undefined})}], [5.3, W => mirror(WHITEBAY(W, 'pink'), W), {top: 15.1}], [5.3, W => WHITEBAY(W, 'pink'), {top: 15.1}], [5.2, W => SASH(W, 'greyBrick'), {top: 13.2, gable: gab(2.6, 1.1, 4.9, 15, {frame: 'white', bars: [0.5]}, 1, 'stone')}], [5.1, W => SASH(W, 'greyBrick'), {top: 13.2, gable: gab(2.55, 1.1, 4.1, 15, {frame: 'white', bars: [0.5]}, 1, 'stone')}]];

// the corner block with the steel crown, t from the north-east
const CF: Y2[] = [[3.95, 6.15], [7, 9.2], [10.05, 12.3]];
const CORNER = D('brick', [...w([2.1, 3.8, 5.5, 7.4, 15.6, 17, 18.4], 0.92, CF, {bars: [0.22, 0.6]}), ...w([2.1, 3.8, 5.5], 0.92, [[0.4, 2.9]], {bars: [0.3]}), door(7.4, 'glass'), ...storeys(4.15, 6.5, 3.1, 3).map((y): Item => ({t: 11.7, w: 3.3, y, kind: 'loggia', deep: 1.8, c: 'bronze', rail: 'none'})), {t: 11.7, w: 3, y: [1, 3.6], cols: 3, bars: [0.55]}, ...w([15.6], 1, [[1.2, 3.4]], {bars: [0.4]}), {t: 17.7, w: 2.3, y: [1.2, 3.4], cols: 3, bars: [0.4]}, ...w([15.6, 17.7], 1, [[0.25, 0.9]])]);
const endWall = (L: number, wall: Col): Design => { const n = Math.floor(L / 3.4); return D(wall, [...w(Array.from({length: n}, (_, k) => L * (k + 0.5) / n), 0.95, CF, {bars: [0.22, 0.6]}), ...w(Array.from({length: n}, (_, k) => L * (k + 0.5) / n), 0.95, [[0.6, 2.9]], {bars: [0.3]})]); };
const crown = (L: number): Design => { const n = Math.max(1, Math.round(L / 1.25)); return D('bronze', w(Array.from({length: n}, (_, k) => L * (k + 0.5) / n), L / n - 0.22, [[14.1, 15.3]]), {boxes: Array.from({length: n + 1}, (_, k) => { const t = Math.min(L - 0.16, Math.max(0, L * k / n - 0.08)); return [t, t + 0.16, 13.9, 16.7, 0.14, 'bronze'] as [number, number, number, number, number, Col]; })}); };

// the warehouse: loggia, windows, gateway, windows, loggia (t from its left, 26.7 m)
const AR = 0.55, WS: Y2[] = [[4.65, 6.65], [7.55, 9.55], [10.5, 12.5]], WT: Y2 = [13.7, 15.4];
const HALL = D('ochre', [...[2.75, 23.95].flatMap((t): Item[] => [...([[4.6, 6.75], [7.45, 9.75], [10.35, 12.65]] as Y2[]).map((y): Item => ({t, w: 3.1, y, kind: 'loggia', deep: 1.7, c: 'ochre', rail: 'bars', arch: 0.65})), ...w([t - 1.1, t + 1.1], 1.25, [WT], {arch: AR, bars: [0.5]}), ...w([t - 1.45, t, t + 1.45], 1, [[1.35, 3.7]], {arch: 0.45, bars: [0.5]}), ...w([t - 1.45, t, t + 1.45], 1, [[0.2, 0.95]])]),
  ...[7.9, 18.8].flatMap((t): Item[] => [...w([t - 1.15, t + 1.15], 1.25, [...WS, WT], {arch: AR, bars: [0.33], cols: 2}), ...w([t - 0.1, t + 1.5], 1.05, [[1.35, 3.7]], {arch: 0.45, bars: [0.5]}), {t: t - 1.7, w: 1.05, y: [0.05, 3.7], kind: 'door', c: 'bronze', arch: 0.45}, ...w([t - 0.1, t + 1.5], 1.05, [[0.2, 0.95]])]),
  ...([[4.6, 6.75], [7.45, 9.75], [10.35, 12.65]] as Y2[]).map((y): Item => ({t: 13.35, w: 3.1, y, kind: 'loggia', deep: 1.7, c: 'ochre', rail: 'bars', arch: 0.65})), ...w([11.95, 13.35, 14.75], 0.95, [WT], {arch: 0.42, bars: [0.5]}), {t: 13.35, w: 3.6, y: [0.05, 3.8], kind: 'loggia', deep: 1.6, c: 'concrete', rail: 'none', arch: 1.5}],
  {boxes: [...[0.02, 5.2, 10.35, 15.6, 20.8, 26].map(t => [t, t + 0.68, 0, 16.6, 0.16, 'ochre'] as [number, number, number, number, number, Col]), ...[[5.88, 10.35], [16.28, 20.8]].flatMap(([a, z]) => [[a, z, 3.95, 4.25, 0.07, 'stone'], [a, z, 13.2, 13.4, 0.07, 'stone']] as [number, number, number, number, number, Col][]), [11.03, 15.6, 13.2, 13.4, 0.07, 'stone'], [11.03, 15.6, 15.75, 17, 0.12, 'stone'], [11.1, 11.5, 0, 2.4, 0.1, 'stone'], [15.2, 15.6, 0, 2.4, 0.1, 'stone']]});
const HALL_BACK: Design = {...HALL, items: [...HALL.items!.filter(i => i.y[0] > 4), ...w([2.75, 7.9, 13.35, 18.8, 23.95], 3.1, [[0.4, 3.5]], {arch: 0.65, cols: 3, bars: [0.6]})], boxes: HALL.boxes!.filter(x => x[2] < 0.5 && x[3] > 10)};

// the buff corner block, t from its left on the quay (18.4 m)
const PIL = (ts: number[], top: number): NonNullable<Design['boxes']> => ts.map(t => [t - 0.3, t + 0.3, 0, top, 0.12, 'concrete']);
const BF: Y2[] = [[4.6, 6.3], [7.6, 9.2], [10.4, 12]], BT: Y2 = [13.45, 14.95], LOGF: Y2[] = [[4.3, 6.65], [7.15, 9.5], [10.1, 12.45]];
const framed = (t: number, ww: number, y: Y2): Item => ({t, w: ww, y, kind: 'loggia', deep: 1.6, c: 'bronze', rail: 'none'});
const ENDF = D('concrete', [...LOGF.map(y => framed(2.4, 3.1, y)), ...w([1.1, 2.4, 3.7], 0.85, [BT]), ...w([1.1, 2.4, 3.7], 0.9, [[1.3, 3.2]], {bars: [0.4]}), ...w([7.1, 9.6, 12.1], 0.92, [...BF, BT], {bars: [0.5]}), door(7.1, 'glass', 1.3), {t: 9.9, w: 2.3, y: [0.05, 3.1], kind: 'loggia', deep: 1.4, c: 'concrete', rail: 'none'}, door(12.3, 'glass', 1), ...LOGF.slice(0, 2).map(y => framed(16.1, 2.6, y)), ...w([15.4, 16.9], 0.9, [BF[2], BT], {bars: [0.5]}), ...w([15.4, 16.9], 0.95, [[0.5, 2.4]], {bars: [0.5]})],
  {boxes: [...PIL([5.2, 8.4, 10.9, 13.4], 16.4), [0, 4.9, 12.9, 13.1, 0.08, 'stone'], [13.7, 18.4, 12.9, 13.1, 0.08, 'stone'], [0, 4.85, 0.95, 1.1, 0.06, 'stone']]});
const ENDS = D('concrete', [...w([2.5, 5.9, 9, 11, 13, 16], 0.95, [...BF, BT], {bars: [0.5]}), ...w([2.5, 5.9, 16], 1, [[0.5, 2.4]], {bars: [0.5]}), ...w([9.4, 12.4], 2.5, [[0.05, 2.75]], {kind: 'gate'}), {t: 18.6, w: 1.6, y: [0.8, 2.9]}], {boxes: [...PIL([4.4, 7.5, 10, 12, 14.4, 17.4], 16.4), [0, 4.1, 12.9, 13.1, 0.08, 'stone'], [17.7, 20, 12.9, 13.1, 0.08, 'stone'], [8, 14, 2.8, 3.1, 0.17, 'stone']]});
const ENDB = D('concrete', [...LOGF.slice(0, 2).map(y => framed(3.6, 4.4, y)), ...w([2, 3.6, 5.2], 0.95, [BF[2], BT], {bars: [0.5]}), {t: 3.6, w: 5, y: [0.9, 3.1], cols: 4}, ...w([8.1, 9.9, 11.7], 0.95, [[0.9, 2.9], ...BF, BT], {bars: [0.5]}), ...LOGF.map(y => framed(15.6, 3.1, y)), ...w([15.6], 3, [[0.9, 3.1]], {cols: 3})], {boxes: [...PIL([6.7, 9, 10.8, 13.1], 16.4), [0, 6.4, 3.5, 3.7, 0.08, 'stone'], [0, 6.4, 12.9, 13.1, 0.08, 'stone']]});

/** The water side of a house (inferred from the ends): French windows with a balcony and a window a storey. */
const rears = (parts: Part[]): Item[] => { let s = parts.reduce((m, p) => m + p[0], 0); return parts.flatMap(([W]): Item[] => { s -= W; const n = W > 7 ? 2 : 1; return Array.from({length: n}, (_, k) => s + W * (k + 0.5) / n).flatMap(m => [...CF, [13.2, 15.1] as Y2].flatMap((y, k): Item[] => [{t: m - 1, w: 2, y: [y[0], y[1]], cols: 2, kind: k < 3 ? 'balcony' : 'window', bw: 2.6, deep: 1.3, slab: 'bronze'}, {t: m + 1.35, w: 1, y: [y[0] + 0.5, y[1]], bars: [0.5]}]).concat([{t: m, w: 3.4, y: [1.25, 3.2], cols: 4}])); }); };

export function buildWiborgeiland76(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor);
  const T1 = 19.8, T2 = T1 + ROW1.reduce((m, p) => m + p[0], 0), T3 = T2 + 26.7, T4 = T3 + ROW2.reduce((m, p) => m + p[0], 0), DEEP = 20.05, V = 12, F0 = 2.4;
  const F = front(at, A, B);
  // the rows of houses: a shallow front with its gable, and the flat main roof behind it
  for (const [t0, parts] of [[T1, ROW1], [T3, ROW2]] as [number, Part[]][]) {
    const t1 = t0 + parts.reduce((m, p) => m + p[0], 0);
    buildRow(b, at, {front: [at0(t0), at0(t1)], rear: [at0(t0, F0), at0(t1, F0)], left: 'none', right: 'none', houses: parts.map(([W, d, h]) => { const f = d(W); return {w: W, top: 14.5, front: f, rear: blank(f.wall), ...h, ...(h.gable ? {gable: {...h.gable, win: h.gable.win!.map(i => ({...i, y: [h.top! + i.y[0] + 0.14, i.y[1]] as Y2}))}} : {})} as House; })});
    let s = t0; beginParts();
    for (const [W, d, h] of parts) {
      const m = s + W / 2, f = d(W), c = f.wall;
      if (h.gable && h.gable.tip > 2) for (const u of [2.95, 7.1]) for (const k of [-1.25, 1.25]) box(b, F, s + u + k - 0.4, s + u + k + 0.4, 13.98, 15.62, 0, 0.08, 'red');
      if (h.gable && h.gable.tip < 2) { box(b, F, m - 0.55, m + 0.55, h.top! + h.gable.h - 0.1, h.top! + h.gable.h + 0.75, -0.5, 0.11, c); box(b, F, m - 0.64, m + 0.64, h.top! + h.gable.h + 0.75, h.top! + h.gable.h + 0.93, -0.55, 0.14, 'stone'); box(b, F, m - 0.06, m + 0.06, h.top! + h.gable.h - 0.45, h.top! + h.gable.h - 0.25, 0, 0.9, 'stone'); }
      else if (!h.gable) { // the stepped neck of a white-bay house, its hatch in a white frame, the hung balcony
        const p = (t: number, v: number) => at0(t, v); buildMass(b, at, {ring: [p(m - 1.45, 0), p(m + 1.45, 0), p(m + 1.45, F0), p(m - 1.45, F0)], y0: 15.09, top: 17.75, c, walls: [D(c, w([1.45], 1.05, [[15.25, 16.5]], {bars: [0.4]}), {coping: [0.35, 0.14, 'stone']}), 'plain', 'none', 'plain']});
        for (const [a, z, y0, y1] of [[-0.82, -0.55, 13.7, 16.8], [0.55, 0.82, 13.7, 16.8], [-0.55, 0.55, 16.52, 16.8], [-0.55, 0.55, 13.7, 15.16]]) box(b, F, m + a, m + z, y0, y1, 0, 0.22, 'stone');
        prow(b, F, [[m - 1.15, 0], [m - 1.15, 1], [m + 1.15, 1], [m + 1.15, 0]], 7.5, 7.88, 'stone', {rail: 'glass', railC: 'slate'});
      }
      s += W;
    }
    buildMass(b, at, {ring: [at0(t0, F0), at0(t1, F0), at0(t1, V), at0(t0, V)], top: 16.7, c: 'brick', walls: [{d: {...blank('slate')}, from: 13.9}, 'none', D('brick', rears(parts), {railC: 'bronze'}), 'none']});
    // garden decks over the water, a low quay wall and hedges between them
    buildMass(b, at, {ring: [at0(t0, V), at0(t1, V), at0(t1, DEEP), at0(t0, DEEP)], top: 1.05, c: 'concrete', roof: 'green', walls: ['plain', 'plain', 'plain', 'plain']});
    const Q = front(at, at0(t1, DEEP), at0(t0, DEEP)); for (let t = 0.05; t < t1 - t0 - 3; t += 5.5) rail(b, Q, t, Math.min(t1 - t0 - 0.05, t + 5.45), 1.05, -0.1, 'bars', 'bronze', false);
    endParts(b);
  }
  beginParts();
  // the north-east block and its crown, open between its two halves
  const e = (t: number): P2 => at0(t, DEEP), LE = Math.hypot(E[0] - A[0], E[1] - A[1]), SE0 = Math.hypot(e(T1)[0] - E[0], e(T1)[1] - E[1]);
  buildMass(b, at, {ring: [A, at0(T1), e(T1), E], top: 13.9, c: 'brick', walls: [CORNER, 'plain', D('brick', [...endWall(SE0, 'brick').items!.filter(i => Math.abs(i.t - SE0 / 2) > 2.6), ...CF.map((y): Item => ({t: SE0 / 2, w: 3, y: [y[0] - 0.1, y[1]], kind: 'balcony', deep: 1.4, bw: 3.8, cols: 3}))]), endWall(LE, 'brick')]});
  buildMass(b, at, {ring: [A, at0(9), at0(9, 6), at0(T1 - 5.4, 6), at0(T1 - 5.4), at0(T1), e(T1), E], y0: 13.89, top: 16.8, c: 'bronze', walls: [crown(9), 'plain', crown(5.4), 'plain', crown(5.4), 'plain', crown(SE0), crown(LE)]});
  box(b, F, 9, T1 - 5.4, 16.5, 16.8, -0.3, 0.14, 'bronze'); rail(b, F, 9.1, T1 - 5.5, 13.9, -0.15, 'glass', 'bronze', false);
  for (const y of [4.15, 7.25, 10.35]) prow(b, F, [[10, 0], [10, 1.1], [13.4, 1.1], [13.4, 0]], y - 0.32, y - 0.02, 'bronze', {rail: 'glass', railC: 'bronze'});
  // the warehouse
  const HF = front(at, at0(T2), at0(T3)), HB = front(at, at0(T3, DEEP), at0(T2, DEEP));
  buildMass(b, at, {ring: [at0(T2), at0(T3), at0(T3, DEEP), at0(T2, DEEP)], top: 16.2, c: 'ochre', walls: [HALL, {...endWall(DEEP, 'ochre'), base: undefined, items: endWall(DEEP, 'ochre').items!.filter(i => i.t > V + 1).map(i => ({...i, y: [Math.max(i.y[0], 1.3), i.y[1]] as Y2, arch: 0.4}))} as Design, HALL_BACK, {...endWall(DEEP, 'ochre'), items: endWall(DEEP, 'ochre').items!.filter(i => i.t < DEEP - V - 1).map(i => ({...i, y: [Math.max(i.y[0], 1.3), i.y[1]] as Y2, arch: 0.4}))} as Design]});
  for (const [a, z] of [[0.7, 5.2], [5.9, 10.35], [16.3, 20.8], [21.5, 26]]) for (const H of [HF, HB]) prow(b, H, [[a, 0], [a, 0.3], [z, 0.3], [z, 0]], 15.75, 16.1, 'slate'), box(b, H, a, z, 16.1, 17, -0.5, 0.12, 'slate');
  buildMass(b, at, {ring: [at0(T2 + 10.4), at0(T2 + 16.3), at0(T2 + 16.3, 1.5), at0(T2 + 10.4, 1.5)], y0: 16.19, top: 17.2, c: 'ochre', walls: ['plain', 'plain', 'plain', 'plain']});
  for (const [H, y] of [[HF, 7.45], [HF, 10.35], [HB, 7.45], [HB, 10.35]] as [typeof HF, number][]) for (const t of [2.75, 13.35, 23.95]) prow(b, H, [[t - 1.75, 0], [t - 1.75, 0.95], [t + 1.75, 0.95], [t + 1.75, 0]], y - 0.35, y, 'bronze', {rail: 'bars', railC: 'bronze'});
  wallLetters(b, HF.f, 'ANNO 2018', 13.3, 16.1, 0.6, 3.9, 'bronze', 0.12, 0.05); wallLetters(b, HF.f, 'STADSVEEM', 8.1, 3.98, 0.24, 3.2, 'bronze', 0.07, 0.04);
  // the buff corner block, its middle a little higher, a white cornice all round
  buildMass(b, at, {ring: [at0(T4), B, C, at0(T4 + 0.1, DEEP)], top: 15.5, c: 'concrete', walls: [ENDF, ENDS, ENDB, 'plain']});
  const EF = front(at, at0(T4), B), ES = front(at, B, C), EB = front(at, C, at0(T4 + 0.1, DEEP));
  for (const [H, a, z] of [[EF, 4.9, 13.7], [ES, 7.2, 14.7], [EB, 6.4, 13.4]] as [typeof EF, number, number][]) { prow(b, H, [[a, -4], [a, 0], [z, 0], [z, -4]], 15.5, 16.7, 'concrete', {top: 'slate'}); box(b, H, a, z, 16.42, 16.78, 0, 0.3, 'stone'); }
  for (const [H, a, z] of [[EF, 0, 4.9], [EF, 13.7, EF.len], [ES, 0, 7.2], [ES, 14.7, ES.len], [EB, 0, 6.4], [EB, 13.4, EB.len]] as [typeof EF, number, number][]) box(b, H, a, z, 15.05, 15.55, 0, 0.26, 'stone');
  for (const [H, t, ww, n] of [[EF, 2.4, 3.1, 3], [EF, 16.1, 2.6, 2], [EB, 3.6, 4.4, 2], [EB, 15.6, 3.1, 3]] as [typeof EF, number, number, number][]) LOGF.slice(0, n).forEach(([y], k) => prow(b, H, [[t - ww / 2 - 0.12, 0], [t - ww / 2 - 0.12, k ? 0.95 : 0.12], [t + ww / 2 + 0.12, k ? 0.95 : 0.12], [t + ww / 2 + 0.12, 0]], y - 0.3, y - 0.02, 'bronze', {rail: 'glass', railC: 'bronze'}));
  wallLetters(b, ES.f, 'HOUTHAVEN', 11, 3.15, 0.45, 4.4, 'bronze', 0.14, 0.05);
  endParts(b);
}
