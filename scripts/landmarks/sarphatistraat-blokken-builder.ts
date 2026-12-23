/**
 * The street blocks of 2001 and 2002 on the Sarphatistraat between the Roetersstraat and the Valckenierstraat, and the tower behind them.
 *
 * `pillen`: a smooth grey front with seven lozenge windows on each of five floors over a glass ground floor. `toren`: a grey-brown brick front whose deep
 * white window boxes shift from floor to floor, some behind an orange blind, its east end clad in white slanting boards; behind it the brown tower of
 * twelve floors with one narrow window every 1.8 m. `hoek`: the dark brick corner block with tall slots over two floors, two-storey picture windows and
 * a top floor that stands out over the street.
 *
 * Metres read off grids over the panoramas of 31 December 2021, 7 January 2020, 19 March and 26 February 2021, 21 November 2018 and 23 March 2017,
 * CC BY 4.0; roof heights from AHN. Guessed: the yard sides and the low parts between the blocks.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type P2} from './modern-front-kit';
import {extrude, frontFrame, paint, row, span, tier, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame} from './outline-block-kit';

const local = (pts: P2[], o: P2): P2[] => pts.map(([p, q]) => [p - o[0], q - o[1]]);
const slots = (at: [number, number][], y: number, h: number, bars: number[]): Light[] => at.map(([p, q]) => span(p, q, y, h, {frame: 'greyBrick', edge: 0.06, bars, depth: 0.22}));

export function buildSarphatiPillen(tools: BuildingTools) {
  const b = up(tools, -0.08, 0), o: P2 = [-1365.332, -455.588], ring = local([[-1389.43, -471.74], [-1337.51, -454.5], [-1342.54, -438.49], [-1394.43, -455.73]], o), {G, F, L} = edgeFrame(ring, 0), H = 17.95, BASE = 3.35;
  const W = 5.3, h = 1.6, r = h / 2, ys = [5.0, 7.7, 10.4, 13.1, 15.8], ts = [4.75, 12.0, 19.3, 26.65, 34.2, 41.55, 49.15];
  tier(b, G, ring, BASE, H, 'stone', {0: ys.flatMap((y, i) => ts.map((t, k) => span(t - W / 2, t + W / 2, y - r, h, {frame: 'greyBrick', edge: 0.07, depth: 0.2, at: (i + k) % 2 ? [2.6, 3.9] : [1.5, 2.8]}))), 2: ys.flatMap(y => row(4, 7.7, 7, [y - 0.7], {w: 2.6, h: 1.5, cols: 2, frame: 'greyBrick'}))}, 'slate');
  // round ends: the corners of each opening filled in
  for (const y of ys) for (const t of ts) for (const s of [-1, 1]) for (const v of [-1, 1]) {
    const c = t + s * (W / 2 - r), q = (k: number): P2 => [c + s * r * Math.cos(k * Math.PI / 8), y + v * r * Math.sin(k * Math.PI / 8)], corner: P2 = [t + s * W / 2, y + v * r];
    for (let k = 0; k < 4; k++) { const tri: P2[] = [corner, q(k), q(k + 1)]; paint(b, F, s * v > 0 ? [tri[0], tri[2], tri[1]] : tri, 'stone', -0.012); }
  }
  // glass ground floor standing back under the front
  const inn = [[0, 0.7], [L, 0.7], [L, 16], [0, 16]].map(([t, v]) => edgeFrame(ring, 0).at(t, v)) as P2[], glass = (p: number, q: number): Light => span(p, q, 0.3, 2.75, {frame: 'greyBrick', cols: Math.round((q - p) / 1.5), bars: [2.1], shop: true, edge: 0.08});
  tier(b, G, inn, -9, BASE, 'greyBrick', {0: [glass(1.0, 6.2), glass(6.8, 13.4), glass(14.2, 21.0), glass(21.6, 29.2), span(30.2, 32.6, 0.05, 2.9, {frame: 'greyBrick', back: 'bronze', cols: 2, depth: 0.5}), glass(33.4, 39.0), glass(39.6, 45.0), glass(45.6, 53.2)]}, 'slate');
  slab(b, F.f, L / 2, BASE - 0.03, L - 0.05, 0.14, 0.05, 'bronze', -0.01); slab(b, F.f, L / 2, H - 0.05, L, 0.14, 0.3, 'greyBrick', -0.26);
  for (const t of [8.3, 15.65, 22.95, 30.4, 37.9, 45.35]) slab(b, F.f, t, BASE + 0.15, 0.04, H - BASE - 0.3, 0.055, 'greyBrick', -0.01);
}

export function buildSarphatiToren(tools: BuildingTools) {
  const b = up(tools, -0.09, -0.01), o: P2 = [-1323.282, -435.925], A = (...p: P2[]) => local(p, o), H = 17.9;
  const front = A([-1337.51, -454.5], [-1283.82, -436.67], [-1287.0, -426.5], [-1340.7, -443.9]), {G, F, L} = edgeFrame(front, 0);
  // left ends of the window boxes, floor by floor from the first; the orange blinds as [floor, box]
  const x = [[0.5, 5.0, 10.4, 13.7, 17.2, 22.0, 26.9, 30.6, 35.0, 43.9, 48.4, 52.4], [1.1, 4.8, 9.5, 13.0, 17.8, 21.7, 26.6, 30.1, 35.0, 39.2, 43.0, 47.4, 52.4], [0.5, 5.2, 9.5, 13.7, 17.2, 22.0, 26.6, 30.6, 34.4, 39.2, 44.0, 48.3, 52.4], [0.5, 4.9, 9.4, 13.0, 17.8, 22.0, 25.9, 30.6, 34.9, 38.6, 43.6, 47.3, 51.7], [1.0, 5.1, 9.3, 13.5, 17.1, 21.7, 26.4, 30.1, 35.0, 39.3, 43.1, 48.1, 52.5]];
  const y = [4.0, 6.65, 9.3, 11.9, 14.45], w = 3.15, h = 1.95, blinds = [[0, 4], [0, 5], [1, 1], [1, 2], [2, 11], [3, 4], [3, 8], [3, 10], [4, 7]], down = (i: number, k: number) => blinds.some(([p, q]) => p === i && q === k);
  const boxes = x.flatMap((ts, i) => ts.map(t => span(t, t + w, y[i], h, {frame: 'stone', edge: 0.07, depth: 0.42, reveal: 'stone', at: [0.85, 2.0]}))), shop = (p: number, q: number): Light => span(p, q, 0.3, 2.6, {frame: 'greyBrick', cols: Math.round((q - p) / 1.6), bars: [2.0], shop: true, edge: 0.08});
  tier(b, G, front, -9, H, 'brick', {0: [...boxes, shop(5.0, 12.9), span(13.5, 17.2, 0.06, 2.6, {frame: 'greyBrick', back: 'greyBrick', cols: 3, depth: 0.2}), span(17.8, 21.0, 0.06, 2.7, {frame: 'bronze', back: 'green', cols: 4, depth: 0.25}), shop(27.0, 31.6), span(32.2, 34.6, 0.06, 2.6, {frame: 'greyBrick', back: 'greyBrick', cols: 2, depth: 0.2}), span(39.0, 42.2, 1.3, 4.5, {frame: 'greyBrick', back: 'bronze', cols: 2, bars: [2.2], depth: 0.6}), shop(45.4, 54.4)], 2: x.map((ts, i) => ts.slice(1, 11).map(t => span(t, t + 2.4, y[i], 1.6, {frame: 'greyBrick', cols: 2}))).flat()}, 'slate');
  x.forEach((ts, i) => ts.forEach((t, k) => {
    slab(b, F.f, t + 0.43, y[i] + 0.08, 0.7, h - 0.14, 0.05, 'stone', -0.3); // the splayed white side of the box
    if (down(i, k)) slab(b, F.f, t + w / 2, y[i] + ((i + k) % 2 ? 0.75 : 0.12), w - 0.08, (i + k) % 2 ? 1.15 : 1.78, 0.05, 'ochre', -0.12);
    const e = {l: t - 0.05, r: t + w + 0.05}; slab(b, F.f, (e.l + e.r) / 2, y[i] - 0.08, w + 0.2, 0.08, 0.06, 'stone', -0.01); slab(b, F.f, (e.l + e.r) / 2, y[i] + h, w + 0.2, 0.08, 0.06, 'stone', -0.01);
  }));
  slab(b, F.f, L / 2, H - 0.05, L, 0.16, 0.3, 'greyBrick', -0.26);
  // white slanting boards on the east end, over a dark foot
  const E = edgeFrame(front, 1), P = frontFrame([front[1][0], -front[1][1]], [front[2][0], -front[2][1]]).G, len = E.L; extrude(b, P, [[-0.06, 4.4], [len + 0.06, 4.4], [len + 0.06, H + 0.08], [-0.06, H + 0.08]], 'v', -0.1, 0.05, 'stone');
  for (let i = 0; i < 17; i++) { const s = 4.6 + i * 1.25, lo = (t: number) => s - t * 0.62, t0 = Math.max(0.1, (s - (H - 0.1)) / 0.62), t1 = Math.min(len - 0.1, (s - 4.5) / 0.62); if (t1 - t0 < 0.6) continue; extrude(b, P, [[t1, lo(t1)], [t1, lo(t1) + 0.07], [t0, lo(t0) + 0.07], [t0, lo(t0)]], 'v', -0.15, -0.08, 'sandstone'); }
  slab(b, E.F.f, len / 2, 0, len - 0.04, 4.3, 0.05, 'greyBrick', -0.0);
  // the low wing along the side street, the campus side, and what lies between
  const low = A([-1303.0, -431.5], [-1287.0, -426.5], [-1291.98, -410.36], [-1306.4, -414.8]), pairs = [[3.2, 4.2], [5.2, 6.2], [7.2, 8.2], [9.2, 10.2], [11.6, 12.6], [13.6, 14.6]] as [number, number][];
  tier(b, G, low, -9, 7.95, 'red', {1: [...slots(pairs, 4.7, 2.5, [1.8]), span(1.0, 4.0, 0.1, 2.6, {frame: 'greyBrick', cols: 3, bars: [2.0]}), span(8.2, 9.6, 0.06, 2.4, {frame: 'greyBrick', back: 'greyBrick', cols: 2})]}, 'slate');
  const side = A([-1306.4, -414.8], [-1297.86, -412.19], [-1299.77, -406.06], [-1293.88, -404.23], [-1298.8, -388.46], [-1311.2, -392.4]);
  tier(b, G, side, -9, 7.9, 'red', {1: slots([[1.0, 1.8], [2.8, 3.6], [4.6, 5.4]], 4.9, 2.3, [1.6]), 3: [...slots([[2.0, 3.0], [4.4, 5.4], [6.8, 7.8], [9.2, 10.2], [11.6, 12.6], [14, 15]], 4.9, 2.3, [1.6]), span(3.0, 8.0, 0.1, 2.7, {frame: 'greyBrick', cols: 4, bars: [2.1]})], 4: slots([[2, 3], [5, 6], [8, 9]], 4.9, 2.3, [1.6])}, 'slate');
  tier(b, G, A([-1340.6, -443.8], [-1303.1, -431.4], [-1303.0, -421.9], [-1343.1, -435.3]), -9, 3.95, 'red', {}, 'slate');
  tier(b, G, A([-1394.43, -455.73], [-1365.33, -446.06], [-1342.54, -438.49], [-1343.2, -435.4], [-1350.4, -418.0], [-1401.26, -433.83]), -9, 3.7, 'red', {}, 'slate');
  tier(b, G, A([-1400.2, -436.7], [-1382.4, -431.4], [-1376.3, -426.4], [-1401.2, -433.9]), 3.6, 11.6, 'red', {}, 'slate');
  // the tower: one ribbon of windows a floor, divided by broad piers in the colour of the wall
  const T = A([-1343.2, -435.4], [-1302.9, -421.8], [-1311.2, -393.2], [-1353.6, -406.4]), top = 44.4, floors = [2.6, 6.3, 10.0, 13.75, 17.45, 21.1, 24.85, 28.55, 32.25, 35.95];
  const ribbon = (e: number, from: number): Light[] => { const l = edgeFrame(T, e).L, n = Math.round((l - 1) / 1.8), d = (l - 1) / n; return floors.filter(v => v >= from).map(v => span(0.5, l - 0.5, v, 2.75, {frame: 'copper', edge: 0.1, depth: 0.16, bar: 0.72, at: Array.from({length: n - 1}, (_, i) => (i + 1) * d)})); };
  tier(b, G, T, -9, top, 'copper', {0: [...ribbon(0, 17), ...row(1.6, 1.8, 18, [39.7], {w: 0.9, h: 2.6, frame: 'copper', edge: 0.06})], 1: ribbon(1, 9), 2: ribbon(2, 2), 3: ribbon(3, 5)}, 'slate');
  const N = edgeFrame(T, 1); for (let i = 0; i < 8; i++) slab(b, N.F.f, 2.0 + i * 3.6, 39.8, 3.0, 2.7, 0.05, 'bronze', -0.0);
  tier(b, G, A([-1334.6, -421.0], [-1315.6, -414.9], [-1317.8, -407.0], [-1337.1, -412.8]), top - 0.05, 49.5, 'copper', {}, 'slate');
}

export function buildSarphatiHoek(tools: BuildingTools) {
  const b = up(tools, -0.45, -0.45), o: P2 = [-1404.424, -452.985], ring = local([[-1406.1, -477.25], [-1389.43, -471.74], [-1401.26, -433.83], [-1418.0, -439.35]], o), {G, L} = edgeFrame(ring, 0), W = edgeFrame(ring, 3), H = 26.0, BASE = 7.0, TOP = 22.7;
  const w: [number, number][] = [[4.2, 4.8], [5.8, 7.1], [8.0, 9.2], [9.55, 10.0], [11.6, 12.7], [13.2, 13.7], [15.1, 16.4], [17.2, 17.8], [19.2, 19.8], [20.3, 21.6], [22.3, 23.6], [24.4, 24.9], [26.5, 27.1], [27.6, 28.8], [29.6, 30.1], [31.4, 32.6], [33.05, 33.55], [34.5, 35.7], [36.6, 37.1], [38.4, 38.9]], two = [1.95, 3.35];
  const big = (p: number, q: number, y: number, h: number): Light => span(p, q, y, h, {frame: 'stone', edge: 0.16, at: [1.1], bars: [h * 0.4], depth: 0.2});
  const east = row(3, 3.4, 11, [18.6], {w: 1.0, h: 2.6, frame: 'greyBrick', bars: [1.6]});
  tier(b, G, ring, BASE, TOP, 'brick', {0: [...slots([[1.3, 1.9], [5.8, 6.45], [7.1, 7.75], [9.3, 9.9]], 8.6, 5.0, two), big(11.2, 15.8, 8.7, 5.2), big(1.5, 6.0, 15.4, 5.2), big(7.9, 12.4, 15.4, 5.2), ...slots([[13.3, 13.9], [15.3, 15.9]], 15.4, 5.2, two)], 1: east, 2: slots([[2, 3], [5, 6], [8, 9], [11, 12]], 15.4, 5.2, two), 3: [...slots(w, 8.7, 5.2, two), ...slots(w, 15.5, 5.2, two)]}, 'slate');
  // spandrels between the two floors of a slot
  for (const [p, q] of w) for (const y of [8.7, 15.5]) slab(b, W.F.f, (p + q) / 2, y + 2.02, q - p - 0.06, 1.28, 0.05, 'greyBrick', -0.14);
  // top floor: a ribbon of glass to the side street, a box standing out over the Sarphatistraat
  const at = edgeFrame(ring, 0).at, cap = [at(0, -2.4), at(L, -2.4), at(L, W.L - 0.3), at(0, W.L - 0.3)] as P2[];
  tier(b, G, cap, TOP, H, 'greyBrick', {0: [span(0.6, L - 0.6, TOP + 0.7, 1.7, {frame: 'greyBrick', cols: 9})], 3: [span(3.6, 38.0, TOP + 0.55, 1.6, {frame: 'greyBrick', cols: 16, bars: [0.5]})]}, 'slate');
  // two floors of glass set back under the brick, with a pale band between them
  const inn = [at(1.0, 1.2), at(L - 0.6, 1.2), at(L - 0.6, W.L - 0.6), at(1.0, W.L - 0.6)] as P2[], gl = (p: number, q: number, y: number, h: number): Light => span(p, q, y, h, {frame: 'greyBrick', cols: Math.max(2, Math.round((q - p) / 1.7)), edge: 0.08});
  tier(b, G, inn, -9, BASE, 'greyBrick', {0: [gl(0.6, 7.6, 0.3, 2.8), gl(8.2, 15.4, 0.3, 2.8), gl(0.6, 15.4, 4.3, 2.4)], 3: [gl(9.6, 16.4, 4.3, 2.4), span(6.9, 11.9, 0.05, 2.7, {frame: 'greyBrick', back: 'bronze', depth: 0.5}), gl(14.4, 26.0, 0.3, 3.0), gl(17.0, 35.0, 4.6, 2.1), gl(30.6, 37.2, 0.3, 3.0)]}, 'slate');
  const I = edgeFrame(inn, 3), S = edgeFrame(inn, 0); slab(b, I.F.f, 25.0, 3.55, 24.0, 0.95, 0.3, 'stone', -0.02); slab(b, S.F.f, 8, 3.3, 15.6, 0.8, 0.3, 'stone', -0.02);
  for (const [t, wd] of [[2.6, 3.0], [28.0, 3.6]] as [number, number][]) { tier(b, G, [I.at(t - wd / 2, -0.75), I.at(t + wd / 2, -0.75), I.at(t + wd / 2, 0.2), I.at(t - wd / 2, 0.2)] as P2[], -9, 5.0, 'stone', {0: [span(wd / 2 - 0.75, wd / 2 + 0.75, 0.05, 2.6, {frame: 'greyBrick', cols: 2, bars: [2.1], depth: 0.3})]}, 'slate'); }
}
