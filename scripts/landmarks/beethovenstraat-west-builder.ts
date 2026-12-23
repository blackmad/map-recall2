/**
 * The long rows of 1955 to 1961 on the west side of the Beethovenstraat, across the street from beethovenstraat-1956-builder.ts, and the hotel of
 * 2013 at the corner. Five times the same block with different balconies: white boxes beside glass stairs, green and black half-round ones in white frames,
 * cream fronts with holes, white concrete frames. Most have a low deck of garages or shops along the garden, with the flats standing back on it.
 *
 * Built on their outlines by outline-block-kit.ts. Wall items are metres read off grids over the panoramas of 24 March 2022 and 30 April 2021, CC BY 4.0;
 * garden sides were rescaled for the wall standing back behind the deck. Heights count from the pavement, roofs from AHN's surface model.
 * Guessed: the garden side of west-wit beyond its first ten metres, and the west ends.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type P2} from './modern-front-kit';
import {span, tier, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame, outlineBlock, type Block, type Item, type Look, type Range} from './outline-block-kit';

const same = (floors: string, kind: string, ...at: Range[]): Item[] => at.map(([p, q]) => [p, q, floors, kind]);
/** Items read with the grid's half-metre margin at the left; `far` holds true metres from the corner. */
const wall = (...items: Item[]) => ({k: 1, items});
const far = (...items: Item[]) => ({k: 1, o: 0, items});
const rows = (r0: Range, y: number, h: number, step: number, n: number): Range[] => [r0, ...Array.from({length: n}, (_, i): Range => [y + i * step, y + h + i * step])];
const placer = (b: BuildingTools, o: P2) => (id: string, pts: P2[], look: Look, walls: Block['walls'], x: Partial<Block> = {}): P2[] => { const ring = pts.map(([p, q]): P2 => [p - o[0], q - o[1]]); outlineBlock(b, {name: id, ...x, ring, walls}, look); return ring; };
const BASE: Look = {rows: [], band: 2.4, H: 15, upper: 'brick', lower: 'brick', rail: 'concrete', stairFrame: 'stone', door: 'sandstone', door2: 'bronze', line: false, eave: [1.15, 0.3], stair: [2.6, 14.3]};
/** Low deck along the garden: pale edge, doors or shop glass below. */
const DECK: Look = {...BASE, rows: [[0.8, 2.0], [3, 4], [5, 6]], band: 2.3, H: 2.72, eave: [0.12, 0.26], lower: 'concrete', upper: 'concrete', stair: [1, 2]};
/** A balcony with doors behind it. */
const out = (floors: string, kind: string, ...at: Range[]): Item[] => at.flatMap(([p, q]): Item[] => [[p, q, floors, kind], [p + 0.35, q - 0.35, floors, 'f']]);
const F4 = '1234';

// ---- white balconies beside two glass stairs ----
export function buildBeethovenstraatWestTrappen(tools: BuildingTools) {
  const b = up(tools, -0.55, -0.5), put = placer(b, [-3846.21, -2495.426]);
  const look: Look = {...BASE, rows: rows([0.8, 2], 3.35, 1.62, 2.96, 4), H: 14.85, band: 2.5, stair: [2.65, 14.4]};
  put('132645', [[-3820.37, -2487.97], [-3864.77, -2490.46], [-3864.16, -2502.4], [-3819.73, -2499.94]], look, {
    0: wall(...same(F4, 'b', [5.3, 7.7], [15.4, 18.6], [18.9, 22.4], [22.8, 26.4], [26.7, 29.6], [37.2, 39.4]), ...out(F4, 'B', [7.95, 10.4], [12.9, 15.2], [29.8, 32], [34.5, 36.9]), [10.7, 12.6, '', 'S^'], [32.3, 34.2, '', 'S^'],
      ...same('', 'V', [1.4, 4.9], [5.6, 8.4], [8.8, 10.3], [13.3, 14.9], [15.6, 18.6], [19, 22.3], [22.9, 26.2], [26.6, 29.7], [30.2, 31.6], [34.8, 36], [36.4, 39.5], [40, 43.8]), [10.9, 12.4, '', 'D'], [32.5, 34, '', 'D']),
    2: far(...same(F4, 'L', [0.2, 3.9], [18.6, 22.2], [22.6, 26.2], [39.6, 43.8]), ...same(F4, 'b', [4.8, 8.1], [8.5, 11.5], [11.8, 14.8], [15.1, 18], [26.8, 29.9], [30.3, 33], [33.3, 35.9], [36.3, 39])),
    3: wall(...same(F4, 'p', [1.7, 3.5]), ...same(F4, 'b', [7.8, 11.4]), ...same('', 'X', [0.8, 4.5], [5.1, 7.4], [7.9, 11.6]))}, {party: [1]});
  put('dek', [[-3864.0, -2502.1], [-3864.0, -2505.42], [-3819.8, -2502.97], [-3819.95, -2499.7]], DECK, {1: far(...Array.from({length: 14}, (_, i): Item => [0.6 + i * 3.1, 2.9 + i * 3.1, '0', 'h']))}, {party: [0, 3]});
}

// ---- half-round balconies in white frames: green ones, and black rails ----
/** White posts and head round every stack of balconies. */
function frames(b: BuildingTools, ring: P2[], e: number, y0: number, y1: number, at: Range[]) {
  const {F} = edgeFrame(ring, e); for (const [p, q] of at) { for (const t of [p - 0.62, q - 0.38]) slab(b, F.f, t, y0, 0.2, y1 - y0, 0.24, 'stone', -0.02); slab(b, F.f, (p + q) / 2 - 0.5, y1, q - p + 0.44, 0.2, 0.24, 'stone', -0.02); }
}
/** A pale frame and a little roof round every entrance. */
function porches(b: BuildingTools, ring: P2[], e: number, at: Range[]) {
  const {F} = edgeFrame(ring, e); for (const [p, q] of at) { const m = (p + q) / 2 - 0.5, w = q - p; for (const s of [-1, 1]) slab(b, F.f, m + s * (w / 2 + 0.2), 0, 0.24, 2.46, 0.1, 'concrete', -0.02); slab(b, F.f, m, 2.46, w + 1.2, 0.16, 0.95, 'concrete', -0.02); }
}
export function buildBeethovenstraatWestGroen(tools: BuildingTools) {
  const b = up(tools, -0.73, -0.8), put = placer(b, [-3840.995, -2534.935]), look: Look = {...BASE, rows: rows([1.5, 2.3], 3.75, 1.45, 2.93, 4), H: 14.85, band: 2.7, rail: 'green', door2: 'greyBrick', deep: 1.05};
  const at: Range[] = [[8.7, 11.6], [20.1, 22.6], [31, 33.5], [41.4, 44.3]];
  const top = put('120734', [[-3817.6, -2526.63], [-3825.38, -2527.06], [-3825.32, -2528.26], [-3873.55, -2530.93], [-3873.02, -2540.16], [-3817.0, -2537.06]], look, {
    0: wall(...same('234', 'p', [3.4, 4.9])),
    2: wall(...out(F4, 'R', ...at), ...same(F4, 'b', [5.9, 8.2], [23.7, 25.9], [27.5, 29.8], [44.8, 47]), ...same(F4, 'p', [12.1, 13.4], [18.5, 19.8], [33.8, 35.1], [39.8, 41.1]), ...same('234', 'n', [2.8, 4]), ...same('123', 'M', [15.4, 16.5], [36.8, 37.9]),
      ...same('', 'D', [2.3, 4.1], [15, 16.8], [36.5, 38.3]), ...same('', 'V', [10, 11.4], [20.8, 22.1], [31.6, 32.8], [42.2, 43.4]), ...same('0', 'n', [6.5, 7.1], [7.4, 8], [18.6, 19.2], [28, 28.6], [29.2, 29.8], [34.1, 34.7], [44.7, 45.3])),
    4: far(...same('234', 'b', [2.9, 5], [8.2, 10.6], [14.1, 16.3], [19.4, 21.8], [25.3, 27.7], [30.8, 33.4], [36.2, 38.8], [42.1, 44.5], [47.4, 49.7]), ...out('234', 'R', [5.2, 8], [16.5, 19.2], [27.9, 30.6], [39, 41.9]), ...same('1', 'b', [2.9, 5], [5.3, 7.9], [8.2, 10.6], [14.1, 16.3], [16.6, 19.1], [19.4, 21.8], [25.3, 27.7], [28, 30.5], [30.8, 33.4], [36.2, 38.8], [39.1, 41.8], [42.1, 44.5])),
    5: far(...same('234', 'f', [0.6, 2.4], [8.1, 9.9]), ...same('1', 'b', [0.8, 2.7], [3.3, 5.2], [5.7, 7.6], [8.1, 9.9]))}, {party: [1, 3]});
  frames(b, top, 2, 2.9, 14.2, at); porches(b, top, 2, [[2.3, 4.1], [15, 16.8], [36.5, 38.3]]);
  put('winkel', [[-3815.75, -2526.6], [-3817.9, -2526.68], [-3817.2, -2540.6], [-3815.2, -2540.5]], {...DECK, H: 3.68, band: 3.4}, {3: wall(...same('', 'X', [1.2, 2.6], [2.9, 7.2], [8.8, 12], [12.4, 13.9]), [7.5, 8.5, '', 'D'])}, {party: [1]});
  put('dek', [[-3817.2, -2536.8], [-3873.3, -2539.9], [-3873.92, -2545.46], [-3819.03, -2542.92]], {...DECK, H: 2.95, band: 2.6}, {2: far(...Array.from({length: 15}, (_, i): Item => [0.7 + i * 3.6, 3.7 + i * 3.6, '', 'V']))}, {party: [0, 1]});
}
export function buildBeethovenstraatWestRond(tools: BuildingTools) {
  const b = up(tools, -0.69, -0.8), put = placer(b, [-3839.905, -2621.773]), look: Look = {...BASE, rows: rows([1.5, 2.3], 3.4, 1.5, 2.85, 4), H: 14.3, band: 2.6, rail: 'green', door: 'pink', door2: 'greyBrick', deep: 1.05};
  const at: Range[] = [[5.7, 8.1], [16.3, 18.9], [27.4, 29.7], [38.1, 40.5], [48.7, 51.3]];
  const top = put('102017', [[-3813.81, -2607.71], [-3869.13, -2610.77], [-3868.47, -2622.24], [-3813.14, -2619.17]], look, {
    0: wall(...out(F4, 'O', ...at), ...same(F4, 'p', [4, 5.3], [19.3, 20.7], [25.8, 27.1], [40.8, 42.1], [46.9, 48.2]), ...same(F4, 'b', [13.3, 15.6], [30.9, 33.1], [34.7, 36.9], [51.7, 53.9]), ...same('234', 'n', [10.6, 11.7]), ...same('123', 'M', [22.7, 23.8], [43.8, 44.8]),
      ...same('', 'D', [9.7, 11.4], [22.4, 24.1], [43.5, 45.2]), [1.2, 5.4, '', 'X'], ...same('', 'V', [17.2, 18.2], [28, 29], [38.7, 39.6], [49.5, 50.5]), ...same('0', 'n', [13.8, 14.4], [15.1, 15.7], [19.9, 20.5], [30.7, 31.3], [32, 32.6], [35.2, 35.8], [36.4, 37], [41, 41.6], [51.5, 52.1], [52.7, 53.3])),
    2: far(...same(F4, 'b', [1.6, 3.9], [7, 9.6], [13, 15.4], [18.5, 21.1], [24.3, 27], [30.2, 32.6], [35.8, 38.4], [42, 44.2], [47.4, 49.9]), ...out('234', 'O', [4.1, 6.8], [15.6, 18.3], [27.2, 30], [38.8, 41.7], [50.2, 53]), ...same('1', 'b', [4.2, 6.7], [15.7, 18.2], [27.3, 29.9], [38.9, 41.6], [50.3, 53])),
    3: wall(...same('234', 'f', [0.8, 2], [8.7, 10.3]), ...same('1', 'b', [0.9, 3.4], [3.7, 5.7], [6, 8], [8.4, 10.6]), ...same('', 'X', [1, 4.2], [6, 9.6]), [4.6, 5.6, '', 'D'])}, {party: [1]});
  frames(b, top, 0, 2.7, 13.6, at); porches(b, top, 0, [[9.7, 11.4], [22.4, 24.1], [43.5, 45.2]]);
  put('winkels', [[-3868.6, -2621.95], [-3868.69, -2627.8], [-3814.26, -2625.4], [-3814.5, -2618.9]], {...DECK, H: 3.2, band: 2.9}, {1: far(...same('', 'X', [2, 5.4], [6, 9.4], [13.8, 18], [18.4, 22.5], [24, 28.4], [28.8, 33], [35, 39.6], [44.5, 48], [49, 53])), 2: wall([1, 5.4, '', 'X'])}, {party: [0, 3]});
}

// ---- cream balcony fronts with rows of holes ----
export function buildBeethovenstraatWestGeperforeerd(tools: BuildingTools) {
  const b = up(tools, -0.95, -0.92), put = placer(b, [-3846.267, -2576.58]), look: Look = {...BASE, rows: rows([1.0, 1.8], 3.35, 1.65, 2.95, 4), H: 14.72, band: 2.45, door2: 'pink', deep: 1.35};
  const at: Range[] = [[5.6, 9], [15.3, 18.6], [26.9, 30.1], [37.1, 40.4], [48.3, 51.6]];
  const top = put('092162', [[-3816.01, -2567.8], [-3871.46, -2570.87], [-3870.72, -2582.9], [-3815.4, -2579.0]], look, {
    0: wall(...at.flatMap(([p, q]): Item[] => [[p, q, F4, 'B'], [p + 0.3, q - 0.6, F4, 'f']]), ...same(F4, 'b', [12.6, 14.3]), ...same(F4, 'p', [19.6, 20.7], [24.7, 25.8], [31.2, 32.8], [34.5, 36.1], [41.2, 42.3], [46.6, 47.6]), ...same('123', 'M', [9.8, 11.5], [21.6, 23.9], [43.4, 45.6]),
      ...same('', 'D', [9.5, 11], [21.8, 23.6], [44, 45.7]), [19.8, 20.7, '', 'V'], [1, 4.6, '', 'X'], ...same('0', 'n', [15.4, 15.9], [17.6, 18.1], [27.2, 27.7], [29.4, 29.9], [35.9, 36.4])),
    2: far(...same(F4, 'b', [0.5, 3.1], [11.6, 14.5], [15.3, 18.3], [24.4, 27], [27.4, 30], [36.4, 39], [39.5, 42.2]), ...out('234', 'B', [5.2, 10.4], [18.8, 23.8], [30.4, 35.6], [44, 48.6]), ...same('1', 'b', [5.4, 7.7], [7.9, 10.2], [19, 21.2], [21.4, 23.6], [30.6, 32.9], [33.1, 35.4], [44.2, 46.3], [46.5, 48.5]), ...same(F4, 'b', [49.6, 52.5])),
    3: wall(...same('234', 'b', [8.4, 11.1]), ...same('1', 'p', [1, 2.7]), ...same('', 'X', [1.3, 7.3], [9.4, 11.2]), [7.8, 8.8, '', 'V'])}, {party: [1]});
  const {F} = edgeFrame(top, 0), g = edgeFrame(top, 2).F;
  for (const [p, q] of at) for (let r = 0; r < 4; r++) for (const y of [0.45, 0.8]) for (let t = p + 0.05; t < q - 0.9; t += 0.5) slab(b, F.f, t - 0.05, 2.45 + r * 2.95 + y, 0.16, 0.16, 0.045, 'greyBrick', 1.335);
  for (const m of [10.2, 22.2, 44.3]) slab(b, F.f, m, 2.72, 3.6, 0.2, 1.5, 'stone', -0.02);
  // brick piers with the pale bands between the garden windows
  for (let r = 0; r < 4; r++) slab(b, g.f, 27.6, 5.08 + r * 2.95, 54.8, 0.14, 0.06, 'stone', -0.01);
  put('dek', [[-3870.7, -2582.6], [-3866.7, -2584.95], [-3863.82, -2582.89], [-3815.33, -2580.33], [-3815.45, -2578.8]], {...DECK, H: 2.7}, {2: far(...Array.from({length: 13}, (_, i): Item => [0.7 + i * 3.7, 3.4 + i * 3.7, '0', 'h']))}, {party: [0, 4]});
}

// ---- white concrete frames with a glass stair in the middle ----
export function buildBeethovenstraatWestWit(tools: BuildingTools) {
  const b = up(tools, -0.69, -0.81), put = placer(b, [-3839.828, -2657.531]), look: Look = {...BASE, rows: rows([1.0, 1.8], 3.6, 1.35, 2.97, 4), H: 15.05, band: 2.45, eave: undefined, lower: 'concrete', rail: 'stone', stair: [2.75, 14.3]};
  const S: Range[] = [[43.9, 49.4], [32.6, 38.1], [17.4, 22.9], [6.1, 11.6]];
  const ring = put('098335', [[-3811.58, -2647.69], [-3866.97, -2650.74], [-3866.23, -2663.73], [-3810.84, -2660.66]], look, {
    0: wall(...same(F4, 's', [5.5, 6.7], [23.9, 25.1], [26.5, 27.7], [29.1, 30.3], [31.7, 32.9], [49.6, 50.8]), ...same(F4, 'Lp', [9.1, 11.8], [18.1, 20.8], [35.7, 38.5], [45, 47.7]), ...same(F4, 'h', [12.3, 13.4], [16.4, 17.5], [39.1, 40.2], [43.3, 44.3]), [13.9, 15.9, '', 'S'], [40.7, 42.7, '', 'S'],
      ...same('', 'V', [20.9, 23], [23.5, 25.6], [25.9, 28.2], [28.5, 30.7], [31.1, 33.3], [33.6, 35.6]), ...same('', 'D', [12.8, 13.8], [16.9, 17.9], [38.9, 39.9], [43, 44]), ...same('0', 's', [3.3, 4], [5.8, 6.5], [8.1, 8.8], [10.6, 11.3], [19.4, 20.1], [36.9, 37.6], [45.4, 46.1], [47.7, 48.4], [50.1, 50.8], [52.4, 53.1])),
    2: far(...same(F4, 'Lp', ...S), ...same(F4, 'b', [50.2, 53.3], [40.8, 43.4], [38.6, 40.4], [28.4, 31.9], [23.6, 27.1], [15.2, 16.9], [12.1, 14.7], [2.2, 5.4])),
    3: wall(...same(F4, 'b', [5.1, 7.3]), ...out(F4, 'B', [9.9, 13]))}, {party: [1]});
  const {F} = edgeFrame(ring, 0);
  for (const [p, q, cut] of [[8.1, 20.8, [11.4, 13.1, 15.55, 17.2]], [34.8, 47.5, [38.1, 39.9, 42.3, 44.1]]] as [number, number, number[]][]) {
    for (const t of [p + 0.12, q - 0.12, ...cut]) slab(b, F.f, t, 2.5, 0.24, 12.7, 0.34, 'stone', -0.02);
    slab(b, F.f, (p + q) / 2, 15.0, q - p + 0.02, 0.55, 0.36, 'stone', -0.02); slab(b, F.f, (p + q) / 2, 2.42, q - p + 0.02, 0.16, 0.36, 'stone', -0.02);
    // dark panels under the strip lights
    for (const [l, r] of [[cut[0], cut[1]], [cut[2], cut[3]]]) for (let i = 0; i < 4; i++) slab(b, F.f, (l + r) / 2, 2.65 + i * 2.97, r - l - 0.34, 1.75, 0.06, 'pink', -0.01);
  }
}

// ---- the hotel of 2013: white boxes with deep glass ----
export function buildBeethovenstraatHotel(tools: BuildingTools) {
  const b = up(tools, -1.1, -0.85), o: P2 = [-3840.603, -2697.76], ring = ([[-3809.56, -2687.99], [-3869.38, -2691.3], [-3868.62, -2705.58], [-3808.76, -2702.27]] as P2[]).map(([p, q]): P2 => [p - o[0], q - o[1]]), floors = 5, y0 = 3.5, dy = 3.04;
  const {G} = edgeFrame(ring, 0), L = edgeFrame(ring, 0).L, n = 20, w = L / n;
  const boxes = (side: number): Light[] => Array.from({length: n * floors}, (_, i) => { const c = i % n, r = Math.floor(i / n); return span(c * w + 0.13, (c + 1) * w - 0.13, y0 + r * dy + 0.12, dy - 0.3, {frame: 'bronze', cols: 1, edge: 0.06, sill: false, depth: [0.35, 0.75, 0.5, 0.95][(c * 7 + r * 5 + side) % 4]}); });
  const shop: Light[] = Array.from({length: 15}, (_, i) => span(0.4 + i * 3.95, 4.05 + i * 3.95, 0.35, 2.7, {frame: 'bronze', cols: 3, bars: [2.1], sill: false, depth: 0.5, shop: true}));
  tier(b, G, ring, -9, y0 - 0.05, 'bronze', {0: shop, 2: shop, 3: [span(1, 5, 0.35, 2.7, {frame: 'bronze', cols: 3, sill: false, shop: true}), span(6, 10, 0.35, 2.7, {frame: 'bronze', cols: 3, sill: false, shop: true})]}, 'slate');
  tier(b, G, ring, y0 - 0.05, 18.75, 'stone', {0: boxes(0), 2: boxes(3)}, 'slate');
  // street ends: plain pale plates with a dark joint at every floor
  for (const e of [1, 3]) { const {F, L: l} = edgeFrame(ring, e); for (let r = 0; r <= floors; r++) slab(b, F.f, l / 2, y0 + r * dy - 0.08, l - 0.1, 0.16, 0.05, 'bronze', -0.01); }
  tier(b, G, [[-19, -5], [-10, -4.6], [-10.3, 0.4], [-19.3, 0]], 18.7, 20.3, 'greyBrick', {}, 'slate');
}

// ---- the first row: flats round a passage, with brick bays and long concrete balconies ----
export function buildBeethovenstraatWestStadionkade(tools: BuildingTools) {
  const b = up(tools, 0.17, 0.25), o: P2 = [-3845.342, -2455.366], put = placer(b, o), n = (x: number): P2 => [x, -2447.42 + 0.0537 * (x + 3810.49)], s = (x: number): P2 => [x, -2458.93 + 0.0537 * (x + 3810.9)];
  const look: Look = {...BASE, rows: rows([1.4, 2.0], 3.45, 1.75, 2.95, 6), band: 2.7, H: 15.7, eave: [0.25, 0.2], door2: 'copper', deep: 1.25, stair: [3, 15]};
  const six = '123456', L = (ring: P2[], e: number, p: number, q: number, d: number, top: number, floors: number, wide: boolean, foot = 0) => {
    // a brick bay in front of the wall, wide windows on every floor
    const {G, at} = edgeFrame(ring, e), w = q - p, ls = look.rows.slice(1, 1 + floors).map(([y, z]) => span(wide ? 0.35 : 0.6, w - (wide ? 0.35 : 0.6), wide ? y : y + 1.45, wide ? z - y : 1.15, {frame: 'stone', cols: wide ? 3 : 2, sill: 'stone'}));
    tier(b, G, [at(p, 0.3), at(p, -d), at(q, -d), at(q, 0.3)], foot, top, 'brick', {1: ls.filter(l => l.y > foot && l.y + l.h < top)}, 'slate');
  };
  const oost = put('oost', [n(-3811.3), n(-3833.2), s(-3833.6), s(-3810.9)], {...look, H: 21.85}, {
    0: far(...same(six, 'n', [20.4, 21.2]), ...same(six, 'p', [18, 19.4]), ...same(six, 'B', [1.4, 9.2], [13.3, 17.6]), ...same(six, 'f', [2, 4.4], [5, 8.6], [13.8, 16.9]), ...same('', 'V', [2, 4.4], [5, 7.4], [14, 16.4], [17.2, 19.6])),
    2: far(...same(six, 'b', [0.9, 2.9]), ...out(six, 'B', [3.1, 6.6], [13.6, 17.9]), ...same('0', 'n', [1.2, 2], [4, 4.8], [15, 15.8])),
    3: wall(...same(six, 's', [4.7, 5.8]), ...same(six, 'b', [7.9, 11.1]), ...same('0', 'n', [5, 5.8], [8.2, 9]))}, {party: [1]});
  L(oost, 0, 9.6, 12.9, 1.35, 22.3, 6, false); L(oost, 2, 6.9, 11.6, 1.2, 22.2, 6, true); L(oost, 2, 18.1, 22.6, 1.2, 22.2, 6, true);
  put('brug', [n(-3833.2), n(-3843), s(-3843), s(-3833.6)], look, {0: far(...same('234', 'b', [1, 4], [5, 8])), 2: far(...same('234', 'b', [0.4, 2.7], [6.6, 8.8]), ...out('34', 'R', [2.9, 6.4]))}, {party: [1, 3], y0: 4.7});
  const west = put('west', [n(-3843), n(-3881.6), s(-3881.2), s(-3843)], look, {
    0: far(...same(F4, 's', [9.6, 10.9], [20.4, 21.6]), ...same(F4, 'b', [11.8, 15], [16.4, 19.6], [31, 34], [34.6, 37.6]), ...same(F4, 'B', [0.4, 3.2], [7.2, 9.3], [22.4, 25.3]), ...same(F4, 'f', [0.8, 2.8], [7.5, 8.9], [22.8, 24.9]), ...same('', 'V', [7.4, 9.1], [9.7, 11.4], [12.3, 14.3], [16.9, 18.5], [19.8, 21.2], [22.2, 23.6]), [30.4, 32, '', 'D']),
    2: far(...out(F4, 'B', [2.4, 7], [13.8, 18.2], [25, 29.4]), ...same(F4, 'b', [35, 37.8]), ...same('0', 'n', [2, 2.8], [4, 4.8], [14, 14.8], [16, 16.8], [25.3, 26.1], [27.3, 28.1], [35.3, 36.1]))}, {party: [3]});
  for (const [p, q] of [[7.3, 12], [18.5, 23.2], [29.7, 34.3]]) L(west, 2, p, q, 1.2, 16.3, 4, true);
  L(west, 0, 3.5, 6.9, 1.35, 16.4, 4, false); L(west, 0, 25.6, 29, 1.35, 16.4, 4, false);
  // yellow edges and pillars of the passage
  for (const y of [[n(-3834.2), n(-3842.6)], [s(-3842.6), s(-3834.2)]]) { const {F} = edgeFrame(y.map(([p, q]): P2 => [p - o[0], q - o[1]]), 0); slab(b, F.f, F.len / 2, 4.4, F.len, 0.42, 0.12, 'ochre', 0.02); slab(b, F.f, F.len * 0.45, -0.4, 0.34, 4.9, 0.34, 'ochre', -0.5); }
  // yellow canopies over the two entrances
  for (const [ring, t] of [[west, 5.2], [oost, 11.2]] as [P2[], number][]) slab(b, edgeFrame(ring, 0).F.f, t, 3.1, 7.5, 0.25, 2.6, 'ochre', -0.02);
}
