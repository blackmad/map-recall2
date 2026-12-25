/**
 * The lanes of 1985 to 1987 beside the Ferdinand Bolstraat's south end: a saw-toothed row with half-round concrete balconies, a street of fronts with
 * round glass porches, flats with stair towers and long balconies over the footpath, a dark block with white pointed bays, a low row with arched
 * stairs and the tall block at the corner.
 *
 * Built on their outlines by outline-block-kit.ts. Wall items are metres read off grids over the panoramas of 23 March 2022 and 23 April 2021,
 * CC BY 4.0. Heights count from the pavement; roofs and set-backs from AHN's surface model, window rows from the photos hung from those roofs.
 * Guessed: yard sides, the ground floor behind the building huts at 101514, and the south side of 146786 above the corner.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type P2} from './modern-front-kit';
import {extrude, frontFrame, span, tier, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame, outlineBlock, type Block, type Item, type Look, type Notch, type Range, type Wall} from './outline-block-kit';

// outlines in metres east and north of RD 124000, 486600; the first edge runs from the first corner to the second. Small steps in front of a
// balcony or stair are left out: those parts are drawn on their own.
const R: Record<string, P2[]> = {
  '088879': [[-2640.56, -1761.54], [-2654.48, -1760.29], [-2655.48, -1771.26], [-2651.31, -1771.64], [-2651.45, -1773.13], [-2645.82, -1773.63], [-2645.66, -1772.14], [-2641.6, -1772.53]],
  '130142': [[-2627.55, -1762.71], [-2640.56, -1761.54], [-2641.6, -1772.53], [-2637.53, -1772.91], [-2637.66, -1774.42], [-2632.01, -1774.92], [-2631.89, -1773.41], [-2628.57, -1773.72]],
  '084117': [[-2614.59, -1763.87], [-2627.55, -1762.71], [-2628.57, -1773.72], [-2625.25, -1774.02], [-2625.36, -1775.54], [-2618.88, -1776.14], [-2618.78, -1774.63], [-2615.6, -1774.92]],
  '094168': [[-2601.67, -1765.03], [-2614.59, -1763.87], [-2615.6, -1774.92], [-2612.42, -1775.21], [-2612.45, -1776.7], [-2606.9, -1777.21], [-2606.75, -1775.7], [-2602.7, -1776.08]],
  '064803': [[-2587.85, -1766.27], [-2601.67, -1765.03], [-2602.7, -1776.08], [-2598.65, -1776.46], [-2598.75, -1777.95], [-2593.11, -1778.45], [-2593.01, -1776.99], [-2588.85, -1777.38]],
  '124464': [[-2586.02, -1809.33], [-2571.72, -1807.34], [-2577.34, -1767.16], [-2587.85, -1766.27], [-2588.82, -1778.5], [-2586.24, -1796.41], [-2587.48, -1797.91]],
  '110372': [[-2709.88, -1844.03], [-2726.93, -1847.37], [-2724.4, -1860.3], [-2707.35, -1856.98]],
  '144661': [[-2726.93, -1847.37], [-2740.17, -1850], [-2740.05, -1850.63], [-2743.92, -1851.38], [-2741.62, -1863.66], [-2724.4, -1860.3]],
  '072362': [[-2691.73, -1842.64], [-2694.4, -1841.83], [-2704.5, -1842.98], [-2709.88, -1844.03], [-2707.35, -1856.98], [-2696.12, -1854.79], [-2692.8, -1855.1]],
  '138616': [[-2630.89, -1802.14], [-2642.47, -1803.7], [-2640.96, -1815.43], [-2629.35, -1813.8]],
  '067677': [[-2616.24, -1800.1], [-2630.89, -1802.14], [-2629.35, -1813.8], [-2614.63, -1811.75]],
  '070530': [[-2604.8, -1798.54], [-2616.24, -1800.1], [-2614.63, -1811.75], [-2603.27, -1810.21]],
  '085798': [[-2587.48, -1797.91], [-2604.8, -1798.54], [-2603.27, -1810.21], [-2586.2, -1807.8]],
  '101514': [[-2666.99, -1769.47], [-2667.06, -1772.24], [-2666.93, -1773.16], [-2669.72, -1773.53], [-2671.52, -1779.02], [-2660.23, -1777.51], [-2659.64, -1770.89], [-2655.48, -1771.26], [-2654.48, -1760.29], [-2668.25, -1759.06], [-2668.23, -1759.3], [-2669.22, -1759.27], [-2670.09, -1759.75], [-2670.61, -1760.63], [-2670.7, -1761.62], [-2670.29, -1762.61], [-2670.87, -1769.08]],
  '147769': [[-2660.23, -1777.51], [-2671.52, -1779.02], [-2671.97, -1784.21], [-2660.68, -1782.7]],
  '096534': [[-2660.68, -1782.7], [-2671.97, -1784.21], [-2672.45, -1789.44], [-2661.15, -1787.93]],
  '143201': [[-2661.15, -1787.93], [-2672.45, -1789.44], [-2672.93, -1794.62], [-2661.6, -1793.11]],
  '128167': [[-2661.6, -1793.11], [-2672.93, -1794.62], [-2673.7, -1801.57], [-2662.21, -1800.03]],
  '146786': [[-2670.88, -1809.2], [-2675.74, -1811.11], [-2674.34, -1821.72], [-2673.5, -1821.61], [-2672.28, -1822.09], [-2671.09, -1821.92], [-2670.08, -1821.07], [-2669.79, -1820.35], [-2669.93, -1819.56], [-2656.56, -1817.7], [-2657.98, -1807.46], [-2662.93, -1808.13], [-2662.21, -1800.03], [-2674.34, -1802.13], [-2670.95, -1805.57]],
  '150195': [[-2748.44, -1865.34], [-2743.91, -1851.34], [-2762.38, -1852.77], [-2763.33, -1863.45], [-2764.2, -1864.16], [-2764.32, -1865.51], [-2763.59, -1866.36], [-2763.68, -1867.3], [-2764.55, -1868.02], [-2764.66, -1869.36], [-2763.94, -1870.22], [-2764.03, -1871.19], [-2764.89, -1871.9], [-2765, -1873.23], [-2764.29, -1874.08], [-2764.36, -1874.91], [-2765.22, -1875.63], [-2765.34, -1876.97], [-2764.62, -1877.84], [-2765.53, -1888.04], [-2766.4, -1888.75], [-2766.52, -1890.09], [-2765.79, -1890.92], [-2766.12, -1894.58], [-2766.99, -1895.32], [-2767.1, -1896.66], [-2766.38, -1897.5], [-2766.71, -1901.17], [-2767.56, -1901.9], [-2767.69, -1903.24], [-2766.97, -1904.09], [-2767.3, -1907.74], [-2768.16, -1908.46], [-2768.27, -1909.8], [-2767.56, -1910.67], [-2767.62, -1911.33], [-2767.18, -1911.37], [-2767.3, -1912.74], [-2752.79, -1914.05], [-2752.02, -1905.51]],};
const local = (id: string, o: P2) => R[id].map(([p, q]): P2 => [p - o[0], q - o[1]]);
const all = (e: number, d: number, y: Range, t: Range = [0, 99]): Notch => ({e, t, d, y});
const same = (floors: string, kind: string, ...at: Range[]): Item[] => at.map(([p, q]) => [p, q, floors, kind]);
type Place = (id: string, look: Look, walls: Block['walls'], x?: Partial<Block>) => P2[];
const placer = (b: BuildingTools, o: P2): Place => (id, look, walls, x = {}) => { const ring = x.ring ?? local(id, o); outlineBlock(b, {name: id, ...x, ring, walls}, look); return ring; };
const BASE: Look = {rows: [], band: 4, H: 15, upper: 'brick', lower: 'brick', rail: 'concrete', stairFrame: 'stone', door: 'ochre', door2: 'ochre', line: false, glassDoor: true};

// ---- the saw-toothed row ----
const TOOTH: Look = {...BASE, rows: [[2.2, 3.95], [4.3, 6.4], [7.55, 9.5], [10.6, 12.5], [13.5, 15.1]], band: 4.1, H: 15.75};
/** Puts the point of a saw tooth into edge `e`: a short face looking up the street, then a long one. */
function tooth(ring: P2[], e: number): P2[] {
  const {at} = edgeFrame(ring, e); return [...ring.slice(0, e + 1), at(1.35, -0.95), ...ring.slice(e + 1)];
}
/** One saw tooth: corner windows, glass doors, a half-round terrace and four half-round balconies, wide and narrow in turn. */
function toothFront(b: BuildingTools, ring: P2[], e: number): Block['walls'] {
  const {F, L} = edgeFrame(ring, e + 1), w = Math.min(3.9, L - 0.1);
  return {[e]: {o: 0, k: 1, mid: 0, items: [[0.35, edgeFrame(ring, e).L - 0.12, '01234', 'p']]}, [e + 1]: {o: 0, k: 1, mid: 0, items: [[0.15, 1.05, '01234', 'n'], [1.35, 3.1, '01234', 'f']]},
    ...(balconies(b, F, L, w), {})};
}
function balconies(b: BuildingTools, F: ReturnType<typeof edgeFrame>['F'], L: number, w: number) {
  const o = {slab: 'concrete', parapet: 'concrete', steps: 5, slabT: 0.3} as const;
  balcony(b, F, 0.05, w, 1.75, 2.0, {...o, slabT: 2.6, railH: 0.85, rLeft: 1.7, rRight: 1.7});
  for (const [y, big] of [[4.1, true], [7.35, false], [10.4, true], [13.3, false]] as const) balcony(b, F, big ? 0.05 : 0.35, big ? w : Math.min(2.0, L - 0.6), big ? 1.9 : 1.05, y, {...o, railH: 1.1, rLeft: big ? 1.85 : 1, rRight: big ? 1.85 : 1});
}
export function buildBolstraat1986HalveManen(tools: BuildingTools) {
  const b = up(tools, -0.48, -0.5), o: P2 = [-2669.417, -1772.833], put = placer(b, o);
  for (const id of ['147769', '096534', '143201', '128167']) { const ring = tooth(local(id, o), 1); put(id, TOOTH, toothFront(b, ring, 1), {ring, party: [0, 3]}); }
  const corner: Wall = {o: 0, k: 1, items: [[0.12, 0.9, '1234', 'n']]}, r1 = tooth(local('101514', o), 3), r2 = tooth(local('146786', o), 13);
  // the round corner starts one edge later here, because the tooth adds a corner
  put('101514', TOOTH, {...toothFront(b, r1, 3), 9: {k: 1, items: [...same('01234', 'b', [1, 2.8]), ...same('0123', 'p', [5.1, 6.4], [7.8, 9.2]), ...same('01234', 'b', [11.8, 13.7])]}, 12: corner, 13: corner, 14: corner, 15: corner,
    16: {k: 1, items: [[3.3, 4.5, '01234', 'p'], [1.7, 6.8, '123', 'I']]}}, {ring: r1, party: [5, 8], notches: [all(9, 3.6, [13.05, 99], [4.6, 9.3])]});
  put('146786', TOOTH, {...toothFront(b, r2, 13), 1: {o: 0, k: 1, items: [[4.2, 5.8, '01234', 'p'], [0.3, 1.2, '01234', 'n']]}, 2: corner, 3: corner, 4: corner, 5: corner, 6: corner, 7: corner,
    8: {k: 1, items: [...same('01234', 'b', [1, 3.6]), ...same('01234', 'p', [5, 6.4], [11.6, 13]), ...same('1234', 'f', [7.6, 10.2]), [7.2, 10.6, '1234', 'I'], [7.8, 9.6, '', 'D']]}}, {ring: r2, party: [9]});
}

// ---- fronts with round glass porches ----
const PORCH: Look = {...BASE, rows: [[1.9, 3.6], [5.1, 7.0], [8.2, 10.1], [11.3, 13.2], [14.35, 15.35]], band: 4.3, H: 15.9, lintel: true, lower: 'concrete'};
/** Half-round glass porch over the entrance, `y` from the door head up. */
function glassPorch(b: BuildingTools, ring: P2[], e: number, t0: number, t1: number) {
  const {G, at} = edgeFrame(ring, e), m = (t0 + t1) / 2, r = (t1 - t0) / 2, n = 6, pts = Array.from({length: n + 1}, (_, i): P2 => { const a = Math.PI * i / n; return at(m - r * Math.cos(a), 0.02 - 1.04 * Math.sin(a)); });
  const lights: Record<number, Light[]> = {}; for (let i = 0; i < n; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); lights[i] = [span(0.06, l - 0.06, 3.35, 2.75, {frame: 'stone', sill: false, edge: 0.06, depth: 0.12})]; }
  tier(b, G, pts, 3.05, 6.4, 'stone', lights, 'slate');
}
export function buildBolstraat1986Erkers(tools: BuildingTools) {
  const b = up(tools, -0.31, -0.68), o: P2 = [-2648.367, -1768.292], put = placer(b, o), ribbon = same('4', 'f', [0.8, 5], [5.4, 9], [9.4, 13.4]);
  const round = (id: string, flip: boolean, L: number) => {
    const m = (q: Range): Range => flip ? [L + 1 - q[1], L + 1 - q[0]] : q, items: Item[] = [...ribbon, ...same('0123', 'b', m([1, 4.1]), m([10.4, 13.3])), ...same('23', 'p', m([5.2, 6.6])), ...same('2', 'p', m([7.7, 9.4])), [...m([4.9, 5.8]), '', 'K'], [...m([6.1, 7.4]), '', 'D'], [...m([7.7, 9.5]), '', 'G']];
    const ring = put(id, PORCH, {0: {k: 1, items}}, {party: [1, 7]}), c = m([5.9, 8.6]); glassPorch(b, ring, 0, c[0] - 0.5, c[1] - 0.5);
  };
  round('088879', false, 13.97); round('064803', true, 13.9);
  for (const id of ['130142', '084117', '094168']) put(id, PORCH, {0: {k: 1, items: [...ribbon, ...same('0123', 'b', [0.9, 3.4], [10, 12.7]), ...same('1', 'p', [4.4, 5.9]), ...same('3', 'p', [4.5, 6]), ...same('123', 'p', [7.3, 8.7]), [4.3, 6.3, '', 'G'], [7, 9, '', 'D']]}}, {party: [1, 7], notches: [all(0, 1.1, [13.75, 99], [9.6, 99])]});
}

// ---- the dark corner block and the flats over the footpath ----
const DARK: Look = {...BASE, rows: [[1.0, 4.4], [6.1, 7.9], [9.3, 11.2], [12.45, 14.25], [15.6, 17.4]], band: 5.2, H: 18.05, upper: 'sandstone', lower: 'sandstone', door: 'pink', glassDoor: false, deep: 1.2};
const LANE: Look = {...BASE, rows: [[2.0, 3.8], [4.6, 6.4], [7.5, 9.3], [10.4, 12.2], [13.5, 15.2]], band: 4.35, H: 15.7, deep: 1.45, door: 'bronze', stair: [2.9, 14]};
export function buildBolstraat1986Hoek(tools: BuildingTools) {
  const b = up(tools, -0.01, -0.6), o: P2 = [-2585.787, -1787.513], put = placer(b, o);
  const W: Range[] = [[0.9, 2.8], [9, 10.9], [11.4, 13.3], [19.5, 21.4], [27, 28.9], [35.2, 37.1], [37.6, 39.4]];
  const ring: P2[] = ([[-2571.68, -1807.44], [-2577.19, -1767.27], [-2587.65, -1766.4]] as P2[]).map(([p, q]): P2 => [p - o[0], q - o[1]]);
  const c = edgeFrame(ring, 0), depth = 14.4; // the wing behind follows the street wall
  const wing: P2[] = [c.at(0, 0), c.at(c.L, 0), ring[2], c.at(c.L - 4, 12.2), c.at(18, 12.2), c.at(18, depth), c.at(0, depth)];
  put('124464', DARK, {
    0: {o: 0.5, k: 1, items: [...same('1234', 'b', ...W), ...same('1234', 'I', [21.9, 26.8]), ...same('1234', 'f', [22.2, 26.4]), ...same('', 'X', [0.8, 5.3], [6.2, 10.6], [11.4, 14.6]), ...same('', 'Xd', [16.8, 21], [22, 26], [26.9, 31.6], [32.4, 34], [35.1, 36.6], [38, 39.6]), [34.1, 35, '', 'D']]},
    1: {o: 0.5, k: 1, items: [...same('123', 'b', [1, 2.7], [3.6, 5.4]), ...same('123', 'p', [5.9, 7.2]), ...same('123', 'p', [8.9, 9.9]), [1.2, 4, '', 'Xd'], [7, 7.9, '', 'D'], [8.2, 9, '', 'D']]},
    6: {o: 0.5, k: 1, items: [...same('123', 'n', [3.9, 4.9]), ...same('1234', 'b', [5.9, 7.9], [8.4, 10.4], [11.6, 14.4]), [4, 5.6, '', 'G'], [6.3, 7.8, '', 'X'], [8.5, 11.4, '', 'X']]},
  }, {ring: wing, party: [2, 3, 4], notches: [all(1, 2, [14.8, 99])]});
  // white pointed bays, two by two: the long face carries the window
  for (const [t0, tp, t1] of [[3.2, 5.0, 5.3], [5.6, 5.9, 7.6], [13.8, 15.6, 15.9], [16.1, 16.4, 18.1], [29.5, 31.4, 31.7], [31.9, 32.2, 34]]) {
    const pts: P2[] = [c.at(t0, 0.02), c.at(tp, -1), c.at(t1, 0.02)], long = tp - t0 > t1 - tp ? 0 : 1, l = Math.hypot(pts[long + 1][0] - pts[long][0], pts[long + 1][1] - pts[long][1]);
    tier(b, c.G, pts, 5.9, 17.9, 'stone', {[long]: DARK.rows.slice(1).map(([p, q]) => span(0.35, l - 0.3, p + 0.1, q - p - 0.1, {frame: 'stone', cols: 2, sill: false}))}, 'slate');
  }
  // flats over the footpath: a stair tower (or a wider block) before the wall, with long and half-round balconies in turn on both sides
  const flat = (id: string, e: number, m: number, half: number, stairs: boolean, party: number[]) => {
    const r0 = local(id, o), {G, F, L, at} = edgeFrame(r0, e), sides: Range[] = [[0.1, m - half - 0.05], [m + half + 0.05, L - 0.1]], items: Item[] = [];
    for (const [p, q] of sides) { if (q - p < 1.6) continue; const porch = q - p > 3 && (stairs || (id === '067677' && p > m)) ? 1.55 : 0; items.push([p + 0.35, q - 0.3, '1234', 'f'], [p + (p > m ? porch : 0) + 0.35, q - (p > m ? 0 : porch) - 0.3, '0', 'f'], [p, q, '13', 'I']); balcony(b, F, p + (q - p) * 0.12, (q - p) * 0.76, 1.6, LANE.band + 5.8 / 2, {slab: 'stone', slabT: 0.26, railH: 1, rail: 'greyBrick', steps: 5, rLeft: 1.2, rRight: 1.2}); slab(b, F.f, (p + q) / 2, 0.1, q - p, 1.2, 1.5, 'greyBrick', -0.02); }
    put(id, LANE, {[e]: {o: 0, k: 1, mid: 0, items}}, {party, notches: [all(e, 2.7, [12.6, 99])]});
    // white porch beside the tower, up the outside steps, and the rail round the terrace on top
    for (const [p, q, side] of [[sides[0][0], sides[0][1], -1], [sides[1][0], sides[1][1], 1]] as const) if (q - p > 3 && (stairs || (id === '067677' && side > 0))) {
      const t = side < 0 ? q - 0.75 : p + 0.75; tier(b, G, [at(t - 0.68, -1.25), at(t + 0.68, -1.25), at(t + 0.68, 0.02), at(t - 0.68, 0.02)], 1.62, 4.12, 'stone', {0: [span(0.24, 1.12, 1.76, 2.12, {frame: 'stone', back: 'greyBrick', bars: [0.9], sill: false, edge: 0.06})]}, 'slate');
    }
    if (stairs) balcony(b, F, m - half + 0.05, half * 2 - 0.1, 1.35, 14.8, {slab: 'stone', slabT: 0.12, railH: 0.9, rail: 'greyBrick'});
    else balcony(b, F, m - 1.9, 3.8, 1.35, 12.95, {slab: 'stone', slabT: 0.12, railH: 0.9, rail: 'greyBrick', steps: 5, rLeft: 1.3, rRight: 1.3});
    const w = half * 2, ring: P2[] = [at(m - half, -1.4), at(m + half, -1.4), at(m + half, 0.02), at(m - half, 0.02)], n = 11;
    const door: Light = span(w / 2 - 1.15, w / 2 + 1.15, 0.1, 2.15, {frame: 'stone', back: 'bronze', cols: 2, sill: false});
    if (stairs) tier(b, G, ring, -9, 14.75, 'brick', {0: [door, span(0.5, w - 0.5, 2.75, 11.5, {frame: 'stone', cols: 4, bars: Array.from({length: n - 1}, (_, i) => (i + 1) * 11.5 / n), sill: false})]}, 'slate');
    else tier(b, G, ring, -9, 12.9, 'brick', {0: [door, span(w / 2 - 1.4, w / 2 + 1.4, 2.75, 1.6, {frame: 'stone', cols: 6, sill: false}), ...[1, 2, 3].flatMap(r => [w * 0.24, w * 0.76].map(t => span(t - 0.85, t + 0.85, LANE.rows[r][0], 1.75, {...{frame: 'stone', sill: 'stone'}, cols: 2}))), span(0.4, 1.9, 1.9, 1.7, {frame: 'stone', sill: 'stone', cols: 2})]}, 'slate');
  };
  flat('138616', 2, 6.1, 1.75, true, [1, 3]); flat('067677', 2, 7.4, 3.3, false, [1, 3]); flat('070530', 2, 5.9, 1.75, true, [1, 3]); flat('085798', 2, 5, 3.3, false, [1, 3]);
}

// ---- the low row with arched stairs ----
const ARCH: Look = {...BASE, rows: [[0.6, 2.35], [3.55, 5.5], [6.65, 8.35], [9.0, 10.8], [11.95, 13.75]], band: 6.5, first: 3.42, H: 14.45, lower: 'sandstone', stairFrame: 'bronze', stair: [3.6, 13.1]};
export function buildBolstraat1986Boogtrappen(tools: BuildingTools) {
  const b = up(tools, -0.63, -0.62), o: P2 = [-2735.555, -1850.151], put = placer(b, o);
  const arch = (ring: P2[], e: number, m: number) => {
    const {at, L, F} = edgeFrame(ring, e), p = at(0, 0), q = at(L, 0), {G} = frontFrame([p[0], -p[1]], [q[0], -q[1]]), ys = Array.from({length: 9}, (_, i): P2 => [m - 1.05 * Math.cos(Math.PI * i / 8), 13.75 + 1.05 * Math.sin(Math.PI * i / 8)]);
    extrude(b, G, [[m + 1.05, 13.2], [m - 1.05, 13.2], ...ys], 'v', -0.45, 3.2, 'bronze'); extrude(b, G, [[m + 0.8, 13.3], [m - 0.8, 13.3], ...ys.map(([t, y]): P2 => [m + (t - m) * 0.76, 13.75 + (y - 13.75) * 0.76])], 'v', -0.52, -0.4, 'glass');
    slab(b, F.f, m + 2.6, 0.02, 3.2, 1.3, 1.2, 'greyBrick', -0.02);
  };
  const r1 = put('110372', ARCH, {0: {k: 1, items: [...same('4', 'b', [2.4, 6.4], [12.6, 16.6]), ...same('3', 'b', [2.4, 5], [14.1, 16.6]), ...same('3', 'p', [6.1, 7.5], [11.6, 13]), ...same('2', 'f', [0.7, 3.8], [4, 7.5], [11.6, 14.4], [14.6, 17.3]), ...same('1', 'b', [2.4, 5], [14.5, 17]), ...same('1', 'p', [6, 7.5], [11.7, 13.2]), ...same('0', 'b', [2, 4.9]), ...same('0', 'p', [6, 7.4]), [14.1, 15.5, '', 'G'], [8.5, 9.9, '', 'S'], [8.4, 10, '', 'V']]}}, {party: [1, 3]}); arch(r1, 0, 8.7);
  const r2 = put('144661', ARCH, {
    0: {k: 1, items: [...same('4', 'b', [2, 6]), ...same('3', 'b', [2.1, 5]), ...same('3', 'p', [5.8, 7.3]), ...same('2', 'f', [0.7, 3.4], [3.6, 7.3]), ...same('1', 'b', [1.7, 4.7]), ...same('1', 'p', [5.8, 7.2]), ...same('0', 'b', [1.7, 5]), ...same('0', 'p', [5.8, 7.4]), ...same('01234', 'p', [11.6, 13]), [8.6, 10, '', 'S'], [8.5, 10.1, '', 'V']]},
    2: {k: 1, items: same('01234', 'b', [1.1, 3.6])}}, {party: [3, 5]}); arch(r2, 0, 8.8);
  const r3 = put('072362', ARCH, {0: {k: 1, items: same('0123', 'b', [0.8, 3])}, 1: {k: 1, items: [...same('0123', 'p', [0.7, 2.3]), ...same('1234', 'p', [4, 5.5], [9, 10.4]), [6.8, 8.2, '', 'S'], [6.7, 8.3, '', 'V'], [4, 5.4, '0', 'p']]}, 2: {k: 1, items: same('01234', 'b', [1.4, 4.4])}}, {party: [3, 6]}); arch(r3, 1, 7.0);
}

// ---- the tall block at the corner ----
const TALL: Look = {...BASE, rows: [[1.0, 3.6], ...[0, 1, 2, 3, 4, 5].map((i): Range => [5.0 + i * 2.95, 6.8 + i * 2.95])], band: 4.15, H: 21.3, lower: 'stone', deep: 0.9, stair: [1, 20]};
export function buildBolstraat1986Toren(tools: BuildingTools) {
  const b = up(tools, -0.46, -0.45), o: P2 = [-2755.134, -1891.483], put = placer(b, o), F6 = '123456', walls: Block['walls'] = {
    1: {k: 1, items: [...same('1234', 'b', [4, 5.9]), ...same(F6, 'b', [12.3, 14.2], [15.2, 18.3]), [7, 9.6, '12345', 'E'], [3, 6, '', 'X'], [6.6, 9.4, '', 'X'], [9.8, 14, '', 'X']]},
    2: {k: 1, items: [...same(F6, 'b', [0.8, 4.1]), [5, 10.7, F6, 'R'], [5.6, 7.7, F6, 'f'], [8, 10.2, F6, 'f'], [1, 4, '', 'K'], [5, 7.6, '', 'X'], [8, 10.5, '', 'X']]},
    18: {k: 1, items: [...same(F6, 'I', [0.9, 3.7], [7.5, 10.3]), ...same(F6, 'f', [1.1, 3.5], [7.7, 10.1]), [4.3, 7.0, F6, 'E'], [1, 5, '', 'X'], [5.4, 9.8, '', 'X']]}};
  for (const e of [22, 26, 30]) walls[e] = {k: 1, items: [[0.7, 3.95, F6, 'I'], [0.9, 3.7, F6, 'f'], [0.9, 3.7, '', 'X']]};
  // the small three-sided bays along the avenue
  for (const e of [3, 7, 11, 15, 19, 23, 27, 31]) { walls[e] = {o: 0, k: 1, items: [[0.12, 0.95, F6, 'n']]}; walls[e + 1] = {o: 0, k: 1, items: [[0.12, 1.2, F6, 'p']]}; walls[e + 2] = {o: 0, k: 1, items: [[0.12, 0.95, F6, 'n']]}; }
  put('150195', TALL, walls, {party: [37], notches: [all(1, 1.6, [16.2, 99], [0, 9.2])]});
}
