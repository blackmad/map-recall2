/**
 * HAPARANDA, Haparandaweg / Houthavenkade (BAG pand 0363100012247438, 2017): David, 2026-12-23, "also needs windows, and I think
 * a cut through?". There is one. Three houses in one pand: a red-brown brick tower of nine storeys with stacked loggias, a house
 * in a pink-brown concrete grid that stands over an open passage lettered HAPARANDA, and a low brick wing on the quay with a
 * terrace deck behind it. Fronts read off straightened Gemeente Amsterdam panoramas (2024-2025, CC BY 4.0), heights 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {planFrame} from './modern-front-kit';
import {beginParts, buildMass, endParts, grid, placer, storeys, type Design, type Item} from './newbuild-kit';
import {wallLetters} from './houthavens-shell';
import source from './haparanda-footprints.json';

const S8 = storeys(4.05, 6.3, 2.99, 8);
/** The brick tower on the street, t from the north-east end. */
const TOWER: Design = {wall: 'brick', floors: [0, 4], cols: [], frame: 'frame', railC: 'bronze', panel: 'stone', gate: 'bronze', coping: [0.18, 0.06, 'bronze'],
  items: [
    ...grid([[2.1, 3], [9.35, 3], [16.7, 3.1]], S8, {kind: 'loggia', deep: 1.1, c: 'brick'}),
    ...grid([[5.6, 2.9], [13.05, 3.05], [20.65, 2.75]], storeys(4, 5.95, 2.99, 8), {cols: 3}),
    ...grid([[2.1, 2.7], [5.6, 2.8]], [[0.05, 2.15]], {kind: 'gate'}), ...grid([[2.1, 2.7], [5.6, 2.8]], [[2.25, 3.05]], {kind: 'panel'}),
    ...grid([[9.35, 2.8], [13.05, 3], [16.7, 3], [20.65, 2.8]], [[0.08, 3.05]], {cols: 3, bars: [0.68], frame: 'bronze'}),
  ],
  boxes: S8.flatMap(([y]) => [2.1, 9.35, 16.7].map(t => [t - 1.75, t + 1.75, y - 0.78, y, 0.16, 'brick'] as [number, number, number, number, number, 'brick']))};
/** The tower on the plaza side: balconies that stand out, seen over the low wing. */
const TOWER_BACK: Design = {wall: 'brick', floors: [0, 4], cols: [], frame: 'frame', railC: 'bronze', slab: 'brick', coping: [0.18, 0.06, 'bronze'],
  items: [...grid([[2.4, 2.8], [10, 2.8], [17.4, 2.8]], storeys(6.95, 9.2, 2.99, 7), {kind: 'balcony', bw: 4, deep: 1.7, cols: 3}),
    ...grid([[6.2, 2.7], [13.7, 2.7], [21, 2.5]], storeys(7.1, 9, 2.99, 7), {cols: 3}), ...grid([[3, 3], [9, 3], [15, 3], [20.5, 2.6]], [[4.4, 6.4]], {cols: 2})]};

/** The concrete grid: cells two storeys high between bands and piers that stand half a metre out; in each cell two windows
 *  with a cream panel between. Bands at 6.1, 12.4, 18.8 and 25 m. */
const BAND = [6.1, 12.45, 18.8], CELL = 6.35;
type Bay = [number, number, 'w' | 's' | 'wl' | 'lw' | 'b' | 'x'];
const cells = (bays: Bay[]): Item[] => bays.flatMap(([a, z, k], i) => BAND.flatMap((y, n) => {
  const w = z - a, t = (a + z) / 2, lo: [number, number] = [y + 0.42, y + 2.35], hi: [number, number] = [y + 3.4, y + 5.25], mid: [number, number] = [y + 2.45, y + 3.3];
  const pair = (tt: number, ww: number, cols: number): Item[] => [{t: tt, w: ww, y: lo, cols}, {t: tt, w: ww, y: hi, cols}, {t: tt, w: ww, y: mid, kind: 'panel', c: 'stone'}];
  const logg = (tt: number, ww: number): Item[] => [{t: tt, w: ww, y: [y + 0.42, y + 2.6], kind: 'loggia', deep: 1.3, c: 'concrete'}, {t: tt, w: ww, y: [y + 3.4, y + 5.5], kind: 'loggia', deep: 1.3, c: 'concrete', rail: 'solid', railC: 'stone', railH: 0.75}];
  if (k === 's') return [{t, w, y: [y + 0.42, y + 2.35], cols: 1}, {t, w, y: [y + 2.55, y + 5.25], cols: 1, bars: [0.3]}] as Item[];
  if (k === 'w') return pair(t, w, 2);
  if (k === 'x') return n === 1 ? pair(t, w, 2) : logg(t, w);
  if (k === 'b') return [{t, w: w - 0.5, y: [y + 0.5, y + 2.6], kind: 'balcony', bw: w, deep: 1.5, cols: 2, rail: n === 1 ? 'bars' : 'solid', railC: n === 1 ? 'bronze' : 'stone'}, {t, w: w - 0.5, y: [y + 3.5, y + 5.6], ...((n + i) % 2 ? {kind: 'balcony' as const, bw: w, deep: 1.5, rail: 'solid' as const, railC: 'stone' as const} : {}), cols: 2}] as Item[];
  const half = w / 2 - 0.12, flip = (k === 'wl') !== (n === 1), tl = flip ? a + half / 2 + (w - half) : a + half / 2, tw = flip ? a + half / 2 : z - half / 2;
  return [...pair(tw, half, 2), ...logg(tl, half)];
}));
const frameOf = (bays: Bay[], len: number): NonNullable<Design['boxes']> => {
  const out: NonNullable<Design['boxes']> = [], ends = [0, ...bays.slice(1).map((c, i) => (bays[i][1] + c[0]) / 2), len];
  for (const [i, t] of ends.entries()) { const a = i === 0 ? 0 : i === ends.length - 1 ? len - 0.42 : t - 0.21; for (const [n, y] of BAND.entries()) out.push([a, a + 0.42, y + 0.3, y + CELL, 0.5, 'concrete']); }
  for (const y of [...BAND, 24.95]) out.push([0, len, y === 24.95 ? y + 0.2 : y, y === 24.95 ? 25.5 : y + 0.3, 0.55, 'concrete']);
  return out;
};
// t from the brick tower (23 m on the photo is 0 here)
const FB: Bay[] = [[0.3, 4.6, 'lw'], [5.05, 6.8, 's'], [7.4, 10.9, 'w'], [11.35, 14.95, 'x'], [15.4, 19, 'x'], [19.45, 23, 'w'], [23.45, 25.1, 's'], [25.6, 31.2, 'lw']];
const GRID_FRONT: Design = {wall: 'concrete', floors: [0, 6], cols: [], frame: 'frame', items: [...cells(FB),
  {t: 3.3, w: 5.9, y: [0.15, 4], cols: 5, bars: [0.52]}, {t: 24.3, w: 1.5, y: [0.15, 4.2], cols: 1, bars: [0.5]}, {t: 28.4, w: 4.8, y: [0.15, 4], cols: 4, bars: [0.5]}],
  boxes: frameOf(FB, 31.7)};
// from the plaza, t from the south-west end
const RB: Bay[] = [[0.35, 4.1, 'w'], [4.6, 7.9, 'b'], [8.45, 12, 'w'], [12.45, 15.95, 'b'], [16.45, 20.2, 'w'], [20.65, 24.1, 'b'], [24.6, 28, 'w'], [28.45, 31.3, 'b']];
const GRID_BACK: Design = {wall: 'concrete', floors: [0, 6], cols: [], frame: 'frame', items: [...cells(RB), {t: 4.3, w: 6.6, y: [0.15, 4], cols: 6, bars: [0.55]}, {t: 26.6, w: 5, y: [0.15, 4.1], cols: 4, bars: [0.52]}],
  boxes: frameOf(RB, 31.7)};

/** The quay wing (t 0-17.8) */
const QC: [number, number][] = [[1.9, 2], [4.75, 2], [7.65, 2.1], [10.45, 2.1], [13.3, 2], [16.1, 2]];
const WING: Design = {wall: 'brick', floors: [0, 4], cols: [], frame: 'stone', railC: 'bronze', coping: [0.16, 0.05, 'bronze'], items: [
  ...grid(QC, [[0.1, 3.05]], {cols: 2, bars: [0.66], frame: 'bronze'}),
  ...grid([QC[0], QC[2], QC[5]], [[4.05, 6.1], [7.1, 9.15]], {cols: 2}), ...grid([QC[1], QC[3], QC[4]], [[4.05, 9.15]], {cols: 2, bars: [0.38, 0.43]}),
  ...grid([QC[0], QC[1], QC[4], QC[5]], [[10.2, 12.2]], {cols: 2}), {t: 9.05, w: 4.8, y: [10.2, 12.4], kind: 'loggia', deep: 2.2, c: 'brick'}],
  boxes: []};
const WING_SIDE: Design = {wall: 'brick', floors: [0, 4], cols: [], frame: 'stone', coping: [0.16, 0.05, 'bronze'], railC: 'bronze', items: [
  {t: 2.2, w: 2.6, y: [0.1, 3.05], cols: 3, bars: [0.66]}, {t: 8.6, w: 2.4, y: [0.1, 3.05], cols: 2, bars: [0.66]}, {t: 5.4, w: 1.1, y: [0.1, 2.5], kind: 'door'},
  {t: 2.6, w: 1, y: [4.2, 6.1]}, {t: 4.4, w: 1, y: [7.2, 9.1]}, ...grid([[8.6, 2.2]], [[4.05, 6.1], [7.1, 9.15]], {cols: 2}), {t: 8.7, w: 2.6, y: [10.2, 12.3], kind: 'loggia', deep: 2, c: 'brick'}]};
const WING_BACK: Design = {wall: 'brick', floors: [0, 4], cols: [], frame: 'stone', coping: [0.16, 0.05, 'bronze'], railC: 'bronze', items: grid(QC, [[4.5, 6.5], [7.3, 9.2], [10.3, 12.2]], {cols: 2})};
/** The one-storey deck round the garden: shop-high windows, a brick parapet with rails between piers. */
const DECK = (len: number): Design => ({wall: 'brick', floors: [0, 4], cols: [], frame: 'bronze', railC: 'bronze', items: Array.from({length: Math.max(1, Math.round(len / 2.8))}, (_, k, n = Math.max(1, Math.round(len / 2.8))) => ({t: len * (k + 0.5) / n, w: 1.9, y: [0.1, 3.05] as [number, number], cols: 2, bars: [0.66], ...(k % 3 === 1 ? {kind: 'door' as const, c: 'bronze' as const} : {})}))});

const A: P2 = [-390.68, 203.72], F1: P2 = [-408.33, 188.95], F2: P2 = [-432.68, 168.79], R2: P2 = [-421.56, 155.65], R1: P2 = [-397.45, 176.16], B1: P2 = [-396.6, 174.7], B2: P2 = [-378.87, 189.77];
const W0: P2 = [-381.6, 157.63], W1: P2 = [-368.03, 169.2], W2: P2 = [-374.84, 177.25], W3: P2 = [-388.42, 165.68], E1: P2 = [-363.98, 172.65];
const len = (a: P2, c: P2) => Math.hypot(c[0] - a[0], c[1] - a[1]);
/** the ring edge a-c moved `d` m inwards at both ends (a set-back storey) */
const inward = (a: P2, c: P2, d: number): [P2, P2] => { const L = len(a, c), n: P2 = [-(c[1] - a[1]) / L, (c[0] - a[0]) / L]; return [[a[0] + n[0] * d, a[1] + n[1] * d], [c[0] + n[0] * d, c[1] + n[1] * d]]; };

export function buildHaparanda(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor);
  beginParts();
  buildMass(b, at, {ring: [A, F1, B1, B2], top: 28.4, c: 'brick', walls: [TOWER, 'plain', TOWER_BACK, 'plain']});
  buildMass(b, at, {ring: [F1, F2, R2, R1], top: 25.5, c: 'concrete', walls: [GRID_FRONT, 'plain', GRID_BACK, 'none'],
    passage: {i: 0, t: [7.7, 23], j: 2, s: [8.7, 24], h: 3.75, side: 'concrete', ceiling: 'stone'}});
  // the set-back top storey on the concrete house
  const [p0, p1] = inward(F1, F2, 1.4), [q0, q1] = inward(R2, R1, 4.2), top = (n: number): Design => ({wall: 'dark', floors: [0], cols: [], frame: 'frame', items: Array.from({length: n}, (_, k) => ({t: len(p0, p1) * (k + 0.5) / n, w: 2.6, y: [25.75, 27.9] as [number, number], cols: 2}))});
  buildMass(b, at, {ring: [p0, p1, q0, q1], y0: 25.49, top: 28.4, c: 'bronze', walls: [{...top(9), wall: 'bronze'}, 'plain', {...top(9), wall: 'bronze'}, 'none']});
  buildMass(b, at, {ring: [W0, W1, W2, W3], top: 13.4, c: 'brick', walls: [WING, {d: {...WING_BACK, items: grid([[2.6, 1.8], [7.6, 1.8]], [[4.5, 6.5], [7.3, 9.2], [10.3, 12.2]], {cols: 2})}, from: 4.3}, {d: WING_BACK, from: 4.3}, WING_SIDE]});
  // the deck: a front bay beside the wing, the garden side, and the wall along the plaza up to the tower
  buildMass(b, at, {ring: [W1, E1, B2, B1, W3, W2], top: 4.3, c: 'brick', roof: 'green', walls: [DECK(len(W1, E1)), 'plain', 'none', DECK(len(B1, W3)), 'none', 'none']});
  const g = planFrame([0, 0], [1, 0], [0, 1]), [a, c, d, e] = [F1, F2, R2, R1].map(at) as P2[];
  wallLetters(b, g.fr(a, c).f, 'HAPARANDA', 15.3, 4.45, 0.85, 9, 'stone', 0, 0.05);
  wallLetters(b, g.fr(d, e).f, 'HAPARANDA', 16.3, 4.45, 0.85, 9, 'stone', 0, 0.05);
  endParts(b);
}
