/**
 * The open rows of 1956 on the east side of the Beethovenstraat, with the tower and the curved garages of 1961: long flats across the street,
 * each with its own way of doing the same thing. Balconies between brick piers over red garage doors; glass stairs with white balconies
 * and ribbon windows; a white concrete grid of balconies towards the garden; glass bays with grey panels; and a passage under the first row.
 *
 * Built on their outlines by outline-block-kit.ts. Wall items are metres read off grids over the panoramas of 24 March 2022, 30 April 2021 and
 * 11 April 2017, CC BY 4.0. Heights count from the pavement: roofs from AHN's surface model, window rows from the photos hung from those roofs.
 * Guessed: the east ends of 1956-trappen and 1956-glas, and the window left of the entrance on the tower's south side.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type P2} from './modern-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame, outlineBlock, type Block, type Item, type Look, type Range} from './outline-block-kit';

// outlines in metres east and north of RD 124000, 486600; the first edge runs from the first corner to the second
const R: Record<string, P2[]> = {
  hoog: [[-3748.43, -2444.99], [-3771.63, -2446.26], [-3770.88, -2459.89], [-3747.67, -2458.58]],
  brug: [[-3738.8, -2445.51], [-3748.37, -2446.04], [-3747.86, -2455.24], [-3738.25, -2454.72]],
  laag: [[-3723.38, -2442.56], [-3738.92, -2443.43], [-3738.18, -2455.84], [-3722.64, -2454.97]],
  '115422': [[-3700.14, -2441.27], [-3723.38, -2442.56], [-3722.64, -2454.97], [-3699.45, -2453.68]],
  '148144': [[-3736.24, -2483.36], [-3758.45, -2484.59], [-3757.81, -2496.57], [-3735.58, -2495.33]],
  '135954': [[-3714.03, -2482.13], [-3736.24, -2483.36], [-3735.58, -2495.33], [-3713.37, -2494.1]],
  '106411': [[-3734.03, -2523.23], [-3756.26, -2524.43], [-3755.63, -2536.41], [-3733.39, -2535.21]],
  '066467': [[-3711.81, -2522.03], [-3734.03, -2523.23], [-3733.39, -2535.21], [-3711.17, -2534.01]],
  '109401': [[-3729.68, -2603.13], [-3751.87, -2604.37], [-3751.27, -2616.09], [-3729.03, -2614.86]],
  '130262': [[-3707.49, -2601.9], [-3729.68, -2603.13], [-3729.03, -2614.86], [-3706.85, -2613.63]],
  '076754': [[-3709.65, -2561.91], [-3725.28, -2562.78], [-3725.67, -2561.12], [-3727.54, -2561.22], [-3727.45, -2562.9], [-3742.9, -2563.75], [-3743.27, -2562.15], [-3745.15, -2562.26], [-3745.06, -2563.87],
    [-3754.06, -2564.37], [-3753.41, -2576.35], [-3748.71, -2576.1], [-3748.27, -2578.55], [-3709.25, -2576.42]],
  toren: [[-3731.46, -2677.56], [-3745.79, -2678.14], [-3745.27, -2687.95], [-3733.36, -2687.08], [-3720.75, -2682.81], [-3711.1, -2675.56], [-3717.01, -2667.69], [-3728.54, -2676.27]],
  vleugel: [[-3733.36, -2687.08], [-3728.24, -2701.0], [-3715.81, -2696.48], [-3720.75, -2682.81]],
  '140795': [[-3739.84, -2638.8], [-3748.31, -2638.97], [-3747.43, -2655.07], [-3738.94, -2654.28]],
};
/** The curved row of twelve garages: corners along the garden side and along the doors, from west to east. */
const OUT: P2[] = [[-3739.84, -2638.8], [-3736.49, -2638.86], [-3732.61, -2639.84], [-3728.47, -2642.27], [-3725.67, -2645.24], [-3723.95, -2647.56], [-3722.23, -2649.88], [-3720.5, -2652.22], [-3718.79, -2654.53], [-3717.07, -2656.86], [-3715.35, -2659.2], [-3713.63, -2661.52], [-3711.81, -2663.98]];
const INN: P2[] = [[-3739.47, -2645.2], [-3736.59, -2644.88], [-3735.6, -2645.18], [-3733.21, -2646.59], [-3730.95, -2649.14], [-3729.21, -2651.45], [-3727.48, -2653.76], [-3725.73, -2656.09], [-3724.01, -2658.38], [-3722.26, -2660.7], [-3720.52, -2663.02], [-3718.78, -2665.33], [-3716.95, -2667.78]];

const same = (floors: string, kind: string, ...at: Range[]): Item[] => at.map(([p, q]) => [p, q, floors, kind]);
const mir = (L: number, items: Item[]): Item[] => items.map(([p, q, f, k]) => [L + 1 - q, L + 1 - p, f, k]);
const wall = (...items: Item[]) => ({k: 1, items});
const placer = (b: BuildingTools, o: P2) => (id: string, look: Look, walls: Block['walls'], x: Partial<Block> = {}): P2[] => { const ring = x.ring ?? R[id].map(([p, q]): P2 => [p - o[0], q - o[1]]); outlineBlock(b, {name: id, ...x, ring, walls}, look); return ring; };
const rows = (r0: Range, y: number, h: number, step: number, n: number): Range[] => [r0, ...Array.from({length: n}, (_, i): Range => [y + i * step, y + h + i * step])];
const BASE: Look = {rows: [], band: 2.4, H: 15, upper: 'brick', lower: 'brick', rail: 'concrete', stairFrame: 'stone', door: 'bronze', door2: 'pink', line: false, eave: [1.15, 0.3], stair: [2.5, 13]};

// ---- the first row: concrete balconies, six floors at the street, a passage under the middle ----
const NOORD: Look = {...BASE, rows: rows([1.7, 2.25], 3.5, 1.65, 3.03, 6), band: 2.6, H: 15.0, door2: 'copper', deep: 1.3};
export function buildBeethovenstraat1956Noord(tools: BuildingTools) {
  const b = up(tools, 0.1, 0.1), o: P2 = [-3745.29, -2449.105], put = placer(b, o);
  const side = (p: number, q: number, f: string): Item[] => [[p, q, f, 'B'], [p + 0.3, q - 0.4, f, 'f']];
  const porch = (ring: P2[], e: number, m: number, w: number) => { const {F} = edgeFrame(ring, e); slab(b, F.f, m, 3.55, w + 1.6, 0.22, 1.9, 'concrete', -0.02); slab(b, F.f, m, 0, w + 0.4, 0.3, 1.5, 'concrete', -0.02); slab(b, F.f, m, 0.3, w, 0.25, 0.9, 'concrete', -0.02); };
  const six = '123456', four = '1234';
  const hoog = put('hoog', {...NOORD, H: 20.85, stair: [2.6, 19]}, {
    0: wall(...same(six, 'b', [1.6, 4.4]), ...side(5.4, 8.2, six), ...same(six, 'p', [9.1, 10.3], [14.6, 15.7]), ...same('2345', 'M', [11.2, 13.6]), ...side(17.1, 19.9, six), ...same(six, 'n', [20.3, 21.1]), ...same('', 'V', [2.6, 4.9], [5.5, 7.9], [8.6, 10.2]), [11.4, 13.4, '', 'K']),
    1: wall(...same(six, 'b', [1.3, 5.2]), [5.3, 6.9, six, 'I'], ...same(six, 'n', [5.6, 6.6])),
    2: wall(...same(six, 'b', [0.8, 3.7], [8, 11.2], [11.7, 14.9], [19, 22.8]), ...side(3.9, 7.5, six), ...side(15.2, 18.6, six))}, {party: [3]});
  porch(hoog, 0, 11.9, 2.6);
  // the four galleries over the passage hang between the two ends
  put('brug', {...NOORD, eave: [0.5, 0.3]}, {0: wall(...same('234', 'Lp', [0.7, 5.3]), ...same('234', 'L', [5.6, 9.6])), 2: wall(...same('234', 'Lp', [0.7, 4.7]), ...same('234', 'L', [5, 9.6]))}, {party: [1, 3], y0: 4.7});
  const laag = put('laag', NOORD, {
    0: wall(...same(four, 'b', [1.5, 3.9]), ...side(5, 8.2, four), ...same(four, 'p', [8.8, 10], [14.7, 15.8]), ...same('234'.slice(0, 2), 'M', [11.1, 13.5]), ...same('', 'V', [2, 4.5], [5.1, 7.5], [8.1, 10.6]), [11.4, 13.3, '', 'K']),
    2: wall(...same(four, 'b', [0.7, 3.5], [4, 7.4], [11.2, 14.9]), ...side(7.6, 10.7, four))}, {party: [1, 3]});
  porch(laag, 0, 11.9, 2.6);
  const oost = put('115422', NOORD, {
    0: wall(...same(four, 'n', [3.1, 4]), ...side(4.8, 8, four), ...same(four, 'p', [8.9, 10], [14.8, 15.8]), ...same('23', 'M', [11.2, 13.6]), ...side(17, 20.4, four), ...same(four, 'b', [20.8, 22.9]), ...same('', 'V', [2.1, 4.6], [5.2, 7.6], [8.2, 10.5], [14.3, 16.5], [17.1, 19.5], [20.1, 22.5]), [11.3, 13.2, '', 'K']),
    2: wall(...same(four, 'b', [0.8, 3.9], [7.7, 11.1], [11.7, 14.8], [18.7, 22.6]), ...side(4.3, 7, four), ...side(15.4, 18.3, four))}, {party: [1, 3]});
  porch(oost, 0, 11.8, 2.6);
}

// ---- balconies between piers over red garage doors ----
const BALKON: Look = {...BASE, rows: rows([1.1, 1.75], 3.35, 1.8, 3.02, 4), band: 2.35, H: 15.25};
export function buildBeethovenstraat1956Balkons(tools: BuildingTools) {
  const b = up(tools, -0.3, -0.25), put = placer(b, [-3751.37, -2487.557]), f = '1234';
  const north: Item[] = [...same(f, 'b', [1.4, 5.6]), ...same(f, 'h', [6, 7.5], [15.9, 17.4]), ...same(f, 'p', [7.7, 9.5], [14, 15.8]), ...same(f, 'Lp', [10.05, 13.5]), ...same(f, 's', [17.9, 19.1]), ...same('', 'V', [1.6, 5.5], [6.1, 7.7], [7.9, 9.5], [14, 17.4], [17.7, 21.2]), [10.9, 12.7, '', 'D']];
  const south: Item[] = [...same(f, 'b', [0.7, 4.6], [18, 22]), ...same(f, 'Lp', [5.2, 8.9], [13.5, 17.4]), ...same(f, 'p', [9.4, 11], [11.6, 12.9]), ...same('0', 'n', [1.2, 2], [3.6, 4.4], [6.6, 7.4], [9.7, 10.5], [12, 12.8], [15.4, 16.2], [19.6, 20.4])];
  put('148144', BALKON, {0: wall(...north), 1: wall(...same(f, 'b', [2, 5]), ...same(f, 'p', [6.4, 8.5]), [7.6, 8.5, '', 'V']), 2: wall(...south)}, {party: [3]});
  put('135954', BALKON, {0: wall(...mir(22.7, north)), 2: wall(...south), 3: wall(...same(f, 'p', [3.8, 5.4], [7.6, 9.9]))}, {party: [1]});
}

// ---- glass stairs between white balconies ----
const TRAP: Look = {...BASE, rows: rows([0.5, 1.9], 3.15, 1.65, 2.93, 4), band: 2.3, H: 14.55, door2: 'bronze', door: 'sandstone', stair: [2.45, 14.2]};
export function buildBeethovenstraat1956Trappen(tools: BuildingTools) {
  const b = up(tools, -0.65, -0.78), put = placer(b, [-3746.181, -2527.318]), f = '1234';
  const north: Item[] = [...same(f, 'b', [1, 4.7], [5, 7.9]), ...same(f, 'B', [8.2, 10.2], [13, 15.1]), ...same(f, 'f', [8.6, 9.9], [13.2, 14.6]), ...same(f, 'b', [15.3, 18.1]), [10.6, 12.7, '', 'S^'], ...same('', 'V', [1.4, 4.8], [5.3, 8], [8.5, 10.1], [13.2, 14.8], [15.1, 18.1]), [10.7, 12.4, '', 'D']];
  const south: Item[] = [...same(f, 'L', [0.6, 4], [18.4, 22.5]), ...same(f, 'b', [4.3, 6.8], [7, 11], [11.2, 15.1], [15.3, 18.1])], head: Item[] = [...same(f, 'p', [3.7, 5.1], [9.8, 11.1]), ...same('', 'V', [1, 4.7], [5.2, 8], [8.5, 12])];
  put('106411', TRAP, {0: wall(...north), 1: wall(...head), 2: wall(...south)}, {party: [3]});
  put('066467', TRAP, {0: wall(...mir(22.2, north)), 2: wall(...south), 3: wall(...head)}, {party: [1]});
}

// ---- a white grid of balconies towards the garden ----
const RASTER: Look = {...BASE, rows: rows([1.2, 1.75], 3.55, 1.5, 3.03, 4), band: 2.45, H: 14.75, rail: 'greyBrick', door: 'sandstone', door2: 'blue', eave: undefined, deep: 1.35};
export function buildBeethovenstraat1956Raster(tools: BuildingTools) {
  const b = up(tools, -0.8, -0.9), o: P2 = [-3741.032, -2606.117], put = placer(b, o), f = '1234';
  const half = (id: string, flip: boolean, bays: Range[], party: number[]) => {
    const north: Item[] = [...same(f, 'n', [2.5, 3.7]), ...same(f, 'p', [5.5, 7.4], [16, 17.7]), [9, 11, f, 'Q'], [13, 15.5, f, 'Q'], ...same(f, 'f', [9.5, 10.6], [13.3, 14.5]), ...same('123', 'M', [11.2, 12.4]), ...same('', 'V', [1.6, 4.7], [5, 8.3], [15.1, 18.5]), ...same('', 'D', [9, 10.3], [13, 14.4]), [10.7, 12.5, '', 'X']];
    const head: Item[] = [[0.7, 4.9, f, 'B'], ...same(f, 'f', [1.2, 4.4]), ...same('1234', 'h', [6.7, 8.6]), ...same(f, 'p', [10.1, 12.1]), ...same('', 'D', [1.6, 3.2]), ...same('', 'V', [3.4, 4.8])];
    const ring = put(id, RASTER, {0: wall(...(flip ? mir(22.2, north) : north)), [flip ? 3 : 1]: wall(...(flip ? mir(11.7, head) : head)), 2: wall(...bays.flatMap(([p, q]) => same(f, 'L', [p, q])), ...same('0', 'h', [4, 5.6], [8, 9.6], [12, 13.6], [16, 17.6]))}, {party});
    // the concrete grid lies before the wall
    const {F, L} = edgeFrame(ring, 2), x0 = Math.max(0.02, bays[0][0] - 0.85), x1 = Math.min(L - 0.02, bays[bays.length - 1][1] - 0.15);
    for (let i = 0; i <= bays.length; i++) { const l = i ? bays[i - 1][1] - 0.5 : x0, r = i < bays.length ? bays[i][0] - 0.5 : x1; if (r - l > 0.08) slab(b, F.f, (l + r) / 2, 2.35, r - l - 0.12, 12.35, 0.3, 'stone', -0.02); }
    for (let i = 0; i < 5; i++) slab(b, F.f, (x0 + x1) / 2, i < 4 ? 2.3 + i * 3.03 : 14.5, x1 - x0, 0.3, 0.26, 'stone', -0.02);
    // white surround of the entrance and the garages
    const N = edgeFrame(ring, 0); slab(b, N.F.f, flip ? 22.2 - 13.4 : 13.4, 2.38, 9.8, 0.2, 0.12, 'stone', -0.01);
  };
  half('109401', false, [[3.6, 7.7], [8, 11.2], [11.8, 15], [15.5, 19.6], [20, 22.6]], [3]);
  half('130262', true, [[0.6, 3.1], [3.7, 7.7], [8.2, 11.3], [11.9, 15], [15.6, 19.6]], [1]);
}

// ---- glass bays with grey panels ----
const GLAS: Look = {...BASE, rows: rows([1.2, 1.75], 3.6, 1.5, 3.0, 4), band: 2.45, H: 14.9, rail: 'greyBrick', door2: 'copper', eave: undefined, deep: 1.2, door: 'sandstone'};
export function buildBeethovenstraat1956Glas(tools: BuildingTools) {
  const b = up(tools, -0.8, -0.92), o: P2 = [-3730.345, -2567.774], put = placer(b, o), f = '1234', bay: Range[] = [[2.8, 6.3], [6.8, 10.2], [14.5, 17.9], [18.4, 21.8], [26, 29.4], [29.9, 33.3]];
  const ring = put('076754', GLAS, {
    0: wall(...same(f, 'b', [7.2, 9.4]), [10.1, 12.6, f, 'I'], ...same(f, 'f', [10.6, 11.9]), ...same(f, 'n', [12.8, 13.6]), ...same(f, 'h', [14.3, 15.8]), ...same('', 'V', [6.2, 9.7], [10.1, 13.5])),
    2: wall(...same(f, 'n', [1.3, 2.1]), [0.9, 2.3, '', 'D']), 6: wall(...same(f, 'n', [1.3, 2.1]), [0.9, 2.3, '', 'D']),
    4: wall(...same(f, 'I', [0.7, 3.1], [9.8, 12.4]), ...same(f, 'f', [1.2, 2.5], [10.3, 11.7]), ...same(f, 'p', [3.9, 5.2], [5.9, 7.2], [7.9, 9.2]), ...same(f, 'n', [12.6, 13.4]), ...same(f, 'h', [13.9, 15.6]), ...same('', 'V', [1.6, 5.1], [5.6, 9.1], [9.6, 13.1])),
    8: wall(...same(f, 'I', [0.8, 3.2]), ...same(f, 'f', [1.3, 2.6]), ...same(f, 'n', [4.1, 4.9]), ...same('', 'V', [1.2, 4.9], [5.4, 8.9])),
    9: wall(...same(f, 'b', [4.9, 7])),
    12: wall(...same(f, 'P', ...bay), ...same(f, 'L', [0.6, 2.4], [10.6, 14.1], [22.2, 25.6], [33.7, 37.8]), ...same('0', 'h', [34, 35.6], [36.4, 38])),
    13: wall(...same(f, 'p', [5, 7]))}, {party: [1, 3, 5, 7, 11]});
  // white posts between the bays, the edge of the roof, and roofs over the top balconies
  const S = edgeFrame(ring, 12); for (const x of [2.6, 6.55, 10.4, 14.3, 18.15, 22, 25.8, 29.65, 33.5]) slab(b, S.F.f, x - 0.5, 2.5, 0.22, 12.1, 0.2, 'stone', -0.02);
  slab(b, S.F.f, S.L / 2, 14.6, S.L, 0.36, 0.7, 'stone', -0.02); slab(b, S.F.f, S.L / 2, 2.4, S.L, 0.16, 0.14, 'stone', -0.01);
  for (const [e, x] of [[0, 11.35], [4, 1.9], [4, 11.1], [8, 2]]) slab(b, edgeFrame(ring, e).F.f, x - 0.5, 14.72, 2.7, 0.24, 1.3, 'stone', -0.02);
  // the cream plaster panel on the street end
  const W = edgeFrame(ring, 9); slab(b, W.F.f, 9.1, 2.6, 5, 12, 0.05, 'concrete', -0.01); for (let i = 0; i < 4; i++) slab(b, W.F.f, 5.42, i ? 2.2 + i * 3 : 2.6, 2.3, i ? 1.3 : 0.9, 0.05, 'concrete', -0.01);
}

// ---- the tower of 1961 ----
const TOREN: Look = {...BASE, rows: [...rows([2.3, 3.2], 4.95, 1.65, 2.96, 8), [28.75, 30.05]], band: 4.05, H: 31.05, rail: 'concrete', eave: [0.35, 0.3], lines: [7.0, 2.96, 8], line: true, deep: 1.0, stair: [4, 27]};
export function buildBeethovenstraat1961Toren(tools: BuildingTools) {
  const b = up(tools, -0.62, -0.75), put = placer(b, [-3729.18, -2682.964]), f = '12345678';
  const white = (p: number, q: number): Item[] => [[p, q, f, 'B'], [p + 0.35, q - 0.4, f, 'f']], slit = (...x: number[]): Item[] => x.map(t => [t, t + 0.45, '0', 'n']);
  put('toren', TOREN, {
    0: wall(...same(f, 'b', [1.2, 2.9], [9.2, 12.1]), ...white(3.2, 5.1), ...same('9', 'b', [9.2, 12.1]), ...same('', 'K', [5.2, 7], [7.4, 9.4], [9.8, 12.2])),
    1: wall(...same(f, 'L', [1.1, 4.3]), ...same(f, 'p', [4.8, 5.9]), ...same('9', 'b', [1.2, 4.2]), [3, 6.6, '', 'K'], [7.2, 9.6, '', 'K']),
    2: wall(...white(0.7, 2.7), ...same(f, 'b', [4.4, 6.2]), ...same(f, 'p', [7.4, 8.9]), ...same('9', 'b', [4.4, 6.2]), [3.4, 5.6, '', 'K'], ...slit(8, 10)),
    4: wall(...same(f, 'b', [0.8, 2.6], [5.7, 8.2]), [2.9, 5.4, f, 'I'], ...same(f, 'f', [3.2, 5.1]), ...white(8.9, 12), ...slit(2, 4, 6.2, 7.6, 9)),
    5: wall(...same(f, 'p', [4.8, 5.9]), ...same(f, 'L', [6.3, 9.8]), ...same('9', 'b', [6.5, 9.3]), ...slit(1.2, 2.5, 6.6, 7.8)),
    6: wall(...same(f, 'b', [2.8, 5.6], [8.3, 10.2], [12.8, 14.7]), ...white(10.5, 12.4), ...same('9', 'n', [8.2, 8.8], [9, 9.6], [11.1, 11.7], [12.6, 13.2], [13.4, 14]), ...slit(2.2, 3.6, 5.2, 6.7, 9.9, 13.4))}, {party: [3, 7]});
  put('vleugel', {...TOREN, H: 28.15, lines: [7.0, 2.96, 7]}, {
    0: wall(...same(f, 'p', [1.9, 3], [4, 5.1], [6, 7.1]), ...white(7.6, 9.6), ...slit(6, 7.4, 12, 13.4), [1.2, 4.4, '', 'K']),
    1: wall(...white(0.65, 3.2), ...white(10.3, 13.1), ...same(f, 'b', [4, 6.4], [6.9, 9.3]), ...same('0', 'p', [2.1, 2.8], [3.4, 4.1], [5.8, 6.5], [7, 7.7], [10.1, 11.4])),
    2: wall(...white(5.8, 7.8), ...same(f, 'p', [8.4, 9.5], [10.5, 11.5], [12.5, 13.6]), ...same('0', 'p', [2.2, 3], [4.2, 5], [7.2, 8.7], [10.4, 11.9]), [5.8, 6.8, '', 'G'], [13.3, 14.2, '', 'V'])}, {party: [3]});
}

// ---- the studio over five garages and the curved row behind it ----
const BOOG: Look = {...BASE, rows: [[2.23, 2.65], [3.35, 5.3], [6.4, 8]], band: 2.5, H: 6.25, eave: [0.7, 0.28], door2: 'copper', stair: [2.6, 5]};
export function buildBeethovenstraat1961Boog(tools: BuildingTools) {
  const b = up(tools, -0.76, -0.9), o: P2 = [-3743.634, -2648.041], put = placer(b, o);
  put('140795', {...BOOG, line: true}, {0: wall(...same('1', 'b', [0.9, 3.7])), 1: wall(...same('1', 'b', [1.9, 5.1], [5.3, 8.1], [8.4, 11.2], [11.5, 14.3], [14.6, 16.5]), ...same('', 'V', [3.3, 5.4], [6, 8.1], [8.6, 10.7], [11, 13.1], [13.6, 15.7]))}, {party: [2, 3]});
  const GAR: Look = {...BOOG, H: 3.08, band: 2.9, eave: [0.3, 0.2]};
  for (let i = 0; i < 12; i++) {
    const ring = [OUT[i + 1], OUT[i], INN[i], INN[i + 1]].map(([p, q]): P2 => [p - o[0], q - o[1]]), wide = edgeFrame(ring, 2).L;
    put(`garage ${i + 1}`, GAR, {0: wall(...same('0', 'h', [1.1, 2.5])), 2: wall(...(wide > 2.4 ? same('', 'V', [0.75, wide + 0.25]) : [])), ...(i === 11 ? {3: wall()} : {})}, {ring, party: i === 11 ? [1] : [1, 3]});
  }
}
