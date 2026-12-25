/**
 * Marnixstraat 1 to 199, the long free-standing row between the street and the Lijnbaansgracht: 26 buildings in eight models.
 *  - marnixstraat-1980: three blocks of 1980, brick towers between slate roofs and green stair fronts, white arches over the doors.
 *  - marnixstraat-1994-noord and -zuid: brown fronts with a wide flat eave, orange garden side with balconies; shops in the north half.
 *  - marnixstraat-1996-noord and -zuid: red-brown pairs with a shallow grey bay, a round gutter and a tilted roof over the top flats.
 *  - marnixstraat-1998-noord, -zuid and -hoek: red brick with blue doors and a striped attic; three old houses (1888, 1896) stand among them.
 *
 * Each part of a building is one `slice` with its windows on the street side (`w`) and the garden side (`e`), read off metre grids over
 * the panoramas of 7 January 2020 (street) and 16 December 2024 and February 2023 (canal), CC BY 4.0. Heights count from the street,
 * which lies about a metre above the gardens. Eaves and window rows come from the photos, flat roofs from 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type P2} from './modern-front-kit';
import {archHead, box as rect, each, extrude, frontFrame, paint, pitched, span, tier, type Light} from './plain-front-kit';
import {B, cornice, S, stones} from './nieuwendammerdijk-oost-builder';
import {up} from './nieuwendammerdijk-dorp-builder';
import {site} from './schellingwouderdijk-kit';

// left and right end of every street front, metres east and north of RD 124000, 486600
const F: Record<string, [number, number, number, number]> = {
  '168725': [-3355.24, 1944.91, -3360.81, 1930.79], '168724': [-3360.82, 1930.82, -3366.39, 1916.7], '172807': [-3366.49, 1916.76, -3372.11, 1902.53],
  '173745': [-3372.04, 1902.65, -3377.91, 1887.77], '184744': [-3377.93, 1887.79, -3383.25, 1874.29], '168722': [-3383.23, 1874.3, -3394.74, 1845.12],
  '172798': [-3394.55, 1845.43, -3399.72, 1832.33], '172598': [-3399.71, 1832.33, -3404.88, 1819.23], '172597': [-3404.87, 1819.23, -3410.11, 1805.97],
  '173278': [-3480.54, 1627.79, -3487.55, 1610.01], '173276': [-3487.52, 1610.02, -3493.06, 1595.99], '173373': [-3493.04, 1596.0, -3498.58, 1581.96],
  '173372': [-3498.55, 1581.97, -3504.09, 1567.93], '169399': [-3504.07, 1567.94, -3509.6, 1553.9], '169398': [-3509.58, 1553.91, -3515.12, 1539.88],
  '173178': [-3515.09, 1539.89, -3520.63, 1525.85], '173177': [-3520.55, 1526.04, -3523.06, 1519.67], '173176': [-3523.06, 1519.72, -3527.71, 1507.95],
  '173175': [-3527.7, 1508.0, -3530.41, 1501.13], '173174': [-3530.43, 1501.16, -3535.94, 1487.19], '173179': [-3535.96, 1487.21, -3541.47, 1473.24],
  '173255': [-3541.49, 1473.27, -3547.0, 1459.3], '168354': [-3547.01, 1459.32, -3552.52, 1445.35], '168313': [-3552.53, 1445.38, -3558.04, 1431.41],
  '168304': [-3558.06, 1431.43, -3563.57, 1417.46], '173503': [-3563.64, 1417.51, -3584.56, 1364.47],
};
type G = ReturnType<typeof frontFrame>['G'];
type Range = [number, number];
const CELLAR = -9;

/** Where a building stands: its frame, its length along the street and how far it runs back. */
type Plot = {g: G; L: number; d: number};
const plot = (at: ReturnType<typeof site>, id: string, d: number): Plot => { const [a, c] = at(id), {G, L} = frontFrame(a, c); return {g: G, L: L - 0.006, d}; };
/** One block of a building, t0..t1 along the street, v0..v1 deep. `w` counts from the north end, `e` from the south end, as each side is seen. */
type Slice = {t?: Range; v?: Range; y?: Range; wall: Col; roof?: Col; w?: Light[]; e?: Light[]; n?: Light[]; s?: Light[]};
function slice(b: BuildingTools, {g, L, d}: Plot, o: Slice) {
  const [t0, t1] = o.t ?? [0, L], [v0, v1] = o.v ?? [0, d], [y0, y1] = o.y ?? [CELLAR, 10], on = (ls: Light[] = [], from: number) => ls.map(l => ({...l, t: l.t - from}));
  return tier(b, g, [[t0, v0], [t1, v0], [t1, v1], [t0, v1]], y0, y1, o.wall, {0: on(o.w, t0), 1: o.s ?? [], 2: on(o.e, L - t1), 3: o.n ?? []}, o.roof ?? 'slate');
}
/** The street wall and the garden wall as frames for trim; both read left to right as seen. */
const street = (p: Plot) => p.g.fr([0, 0], [p.L, 0]), garden = (p: Plot, v = p.d) => p.g.fr([p.L, v], [0, v]);
/** Openings from pairs of ends, on every row of [sill, head]. */
const grid = (ts: Range[], ys: Range[], o: Partial<Light> = {}): Light[] => ys.flatMap(([y0, y1]) => ts.map(([t0, t1]) => span(t0, t1, y0, y1 - y0, {...S, ...o})));
/** `n` equal panes side by side in a low strip of wall. */
const ribbon = ([t0, t1]: Range, [y0, y1]: Range, n: number): Light[] => { const w = (t1 - t0) / n; return grid(Array.from({length: n}, (_, i): Range => [t0 + i * w + 0.1, t0 + (i + 1) * w - 0.1]), [[y0, y1]], {cols: 2, sill: false}); };
/** A strip along a wall over t0..t1. */
const strip = (b: BuildingTools, f: ReturnType<typeof street>, [t0, t1]: Range, y: number, h: number, out: number, c: Col, from = -0.04) => slab(b, f.f, (t0 + t1) / 2, y, t1 - t0, h, out - from, c, from);
/** A balcony sunk into the wall, with a rail or a closed panel in front. */
const loggia = {depth: 1.2, frame: 'bronze', sill: false, edge: 0.07} as const;
const rails = (b: BuildingTools, f: ReturnType<typeof street>, ls: Light[], c: Col, panel = 0) => { for (const l of ls) slab(b, f.f, l.t, l.y + (panel ? 0.05 : 0.9), l.w - 0.04, panel || 0.06, 0.05, c, -0.06); };

// ---- 1980 ----
const ROWS80: Range[] = [[4.4, 5.9], [7.1, 8.65], [9.9, 11.45]], BANDS80 = [3.4, 6.12, 8.87];
export function buildMarnixstraat1980(tools: BuildingTools) {
  const b = up(tools, -0.54, -0.15), at = site(F, -3354, 1936.44), H = 12.9, E0 = 9.95, two = {cols: 2} as const;
  type Block = {id: string; towers: Range[]; low: Range[]; stairs: Range[]; wins: Range[][]; ground: Light[]; arches: Range[]; north?: boolean};
  const blocks: Block[] = [
    {id: '168725', north: true, low: [[0, 5.6]], stairs: [[5.6, 7.6]], towers: [[7.6, 15.17]], wins: [[[3.1, 4.4]], [[8.9, 10.2], [11.5, 12.8], [13.15, 14.5]]], ground: grid([[3.1, 4.4]], [[1.9, 3.25]], two), arches: [[8.7, 10.05], [10.5, 11.85]]},
    {id: '168724', low: [], stairs: [[5.3, 7.3]], towers: [[0, 5.3], [7.3, 15.17]], wins: [[[1.0, 2.4], [2.8, 4.15]], [[8.65, 10], [11.2, 12.5], [12.9, 14.25]]], ground: grid([[1.1, 2.4], [2.8, 4.1]], [[1.9, 3.2]], two), arches: [[8.45, 9.8], [10.2, 11.55]]},
    {id: '172807', low: [], stairs: [[7.75, 9.85]], towers: [[0, 7.75], [9.85, 15.29]], wins: [[[0.85, 2.15], [2.55, 3.9], [5.2, 6.55]], [[11.05, 12.35], [12.75, 14.05]]], ground: grid([[11.05, 12.35], [12.75, 14.05]], [[1.6, 3.2]], two), arches: [[3.6, 5.0], [5.4, 6.75]]},
  ];
  for (const o of blocks) {
    const p = plot(at, o.id, 12.62), {g, L, d} = p, m = 6.3, w = street(p), e = garden(p), brick = [...o.low, ...o.towers].sort((q, r) => q[0] - r[0]), doors = o.arches.map(([q, r]) => span(q, r, 0.1, 3.25, {back: 'bronze', frame: 'bronze', depth: 0.6, sill: false, bars: [2.2]}));
    for (const [i, t] of brick.entries()) {
      const top = o.towers.includes(t), ls = [...grid(o.wins[i], top ? ROWS80 : ROWS80.slice(0, 2), two), ...[...o.ground, ...doors].filter(l => l.t > t[0] && l.t < t[1])];
      slice(b, p, {t, v: [0, m], y: [CELLAR, top ? H : E0], wall: 'brick', w: ls, ...(o.north && i === 0 ? {n: grid([[2.3, 3.6]], ROWS80.slice(0, 2), two).map(l => ({...l, t: l.t}))} : {})});
      for (const y of BANDS80) for (const [q, r] of gaps(t, y < 3.5 ? doors : [])) strip(b, w, [q, r], y, 0.16, 0.05, 'stone');
      for (const l of ls) if (l.y > 9.5) slab(b, w.f, l.t, l.y + l.h, l.w + 0.1, 0.18, 0.06, 'stone'); if (top) strip(b, w, [t[0] + 0.02, t[1] - 0.02], H - 0.1, 0.14, 0.08, 'greyBrick');
    }
    // the white field with two arches over the doors
    const [[q0, q1], [r0, r1]] = o.arches; for (const [q, r] of [[q0 - 0.75, q0], [q1, r0], [r1, r1 + 0.75]]) strip(b, w, [q, r], 2.3, 1.09, 0.05, 'stone'); for (const l of doors) archHead(b, w, l.t, l.w, 3.36, l.w / 2, 'stone', 0.05);
    for (const t of o.stairs) {
      slice(b, p, {t, v: [0.4, m], y: [CELLAR, 2.95], wall: 'brick', w: [span((t[0] + t[1]) / 2 - 0.2, (t[0] + t[1]) / 2 + 0.2, 1.2, 1.0, S)]});
      slice(b, p, {t, v: [0.3, m], y: [2.96, E0], wall: 'green', w: grid([[t[0] + 0.08, t[1] - 0.08]], [[3.2, 4.2], [5.7, 6.85], [8.5, 9.65]], {frame: 'blue', cols: 3, sill: false, depth: 0.1})}); slab(b, p.g.fr([0, 0.3], [L, 0.3]).f, (t[0] + t[1]) / 2, 2.97, 0.34, 6.9, 0.05, 'blue');
    }
    for (const t of [...o.low, ...o.stairs]) { extrude(b, g, [[0.05, E0 + 0.01], [m, E0 + 0.01], [m, 11.6], [0.95, 11.6]], 'u', t[0] + 0.01, t[1] - 0.01, 'slate'); strip(b, w, [t[0] - 0.05, t[1] + 0.05], 9.9, 0.32, 0.2, 'stone', -0.35); }
    // garden side: a tall middle, slate shoulders, sunken balconies at both ends
    const win: Range[] = [[4.1, 5.4], [5.85, 7.1], [8.35, 9.6], [10.1, 11.4]], lg = grid([[0.7, 2.45], [L - 2.45, L - 0.7]], [[1.3, 3.3], [4.05, 6.0], [6.75, 8.75]], loggia), mid: Range = [4.9, 10.4];
    slice(b, p, {v: [m + 0.005, d], y: [CELLAR, E0], wall: 'brick', e: [...grid(win, [[1.6, 3.2], ...ROWS80.slice(0, 2)], two), ...lg], ...(o.north ? {n: grid([[1.9, 3.1], [3.5, 4.7]], ROWS80.slice(0, 2), two)} : {})}); rails(b, e, lg, 'greyBrick');
    slice(b, p, {t: [L - mid[1], L - mid[0]], v: [m + 0.005, d], y: [E0 + 0.01, H], wall: 'brick', e: grid(win.slice(1, 3), ROWS80.slice(2), two)}); for (const y of BANDS80) strip(b, e, [2.6, L - 2.6], y, 0.16, 0.05, 'stone');
    for (const t of [[0, mid[0]], [mid[1], L]]) { extrude(b, g, [[m + 0.005, E0 + 0.01], [d - 0.05, E0 + 0.01], [d - 0.95, 11.6], [m + 0.005, 11.6]], 'u', L - t[1] + 0.01, L - t[0] - 0.01, 'slate'); strip(b, e, [Math.max(t[0], 2.6), Math.min(t[1], L - 2.6)], 9.9, 0.32, 0.2, 'stone'); }
  }
}
/** What is left of a stretch of wall between openings. */
const gaps = ([t0, t1]: Range, ls: Light[], pad = 0.75): Range[] => { if (!ls.length) return [[t0 + 0.02, t1 - 0.02]]; const q = Math.min(...ls.map(l => l.t - l.w / 2)) - pad, r = Math.max(...ls.map(l => l.t + l.w / 2)) + pad; return ([[t0 + 0.02, q - 0.01], [r + 0.01, t1 - 0.02]] as Range[]).filter(([x, y]) => y - x > 0.15); };

// ---- 1993 and 1994 ----
const ROWS94: Range[] = [[5.45, 7.1], [8.15, 9.85], [10.95, 12.55]];
type Flats = {big: Range[]; narrow: Range[]; small: [number, number][]; ground: Light[]; t?: Range};
/** The brown street half under its wide eave and the start of the red roof; `v` is where the garden half takes over. */
function front94(b: BuildingTools, p: Plot, o: Flats, v = 6, shoplike = false) {
  const t = o.t ?? [0, p.L], w = street(p), rows = shoplike ? ROWS94 : ROWS94, up3 = [...grid(o.big, rows, {cols: 3, bars: [0.35]}), ...grid(o.narrow, rows, {cols: 2, bars: [0.35]})];
  slice(b, p, {t, v: [0, v], y: [CELLAR, 13.1], wall: 'brick', w: [...up3, ...o.small.map(([q, y]) => span(q, q + 1, y, 0.68, {...B, sill: false})), ...o.ground]});
  for (const l of up3) { slab(b, w.f, l.t, l.y + l.h + 0.02, l.w, 0.2, 0.04, 'greyBrick'); slab(b, w.f, l.t, l.y + l.h + 0.23, l.w + 0.1, 0.08, 0.07, 'stone'); }
  strip(b, w, [t[0] + 0.01, t[1] - 0.01], 12.86, 0.23, 0.06, 'concrete'); strip(b, w, [t[0], t[1]], 13.11, 0.17, 1.0, 'slate');
  extrude(b, p.g, [[0.05, 13.12], [v, 13.12], [v, 15.2], [3, 14.75]], 'u', t[0] + 0.005, t[1] - 0.005, 'copper');
}
/** The orange garden half: tall window groups with a balcony on every floor. */
function back94(b: BuildingTools, p: Plot, bays: Range[], o: {t?: Range; v?: number; to?: number; floors: number[]; extra?: Light[]; low?: Light[]; wall?: Col; bal?: number}) {
  const to = o.to ?? p.d, e = garden(p, to), t = o.t ?? [0, p.L]; slice(b, p, {t, v: [(o.v ?? 6) + 0.005, to], y: [CELLAR, 15.1], wall: o.wall ?? 'ochre', roof: 'copper', e: [...grid(bays, o.floors.map((y): Range => [y + 0.08, y + 2.05]), {cols: 4}), ...(o.extra ?? []), ...(o.low ?? [])]});
  for (const [q, r] of bays) for (const y of o.floors) balcony(b, e, (q + r) / 2 - 1.15 + (o.bal ?? 0), 2.3, 1.3, y, {rail: 'concrete', slab: 'greyBrick', slabT: 0.16, railH: 1.0});
}
/** A shop front between grey posts: dark frames, a grey beam over it. */
const shops = (ts: Range[], o: Partial<Light> = {}) => grid(ts, [[0.45, 4.3]], {...B, shop: true, bars: [2.6], cols: 2, sill: false, ...o});
export function buildMarnixstraat1994Noord(tools: BuildingTools) {
  const b = up(tools, -0.95, -0.25), at = site(F, -3366.965, 1891.777);
  { // the orange tower beside the stairs, and the front that starts the long row
    const p = plot(at, '173745', 13), {L, d} = p, w = street(p), H = 18, rows: Range[] = [[1.4, 3.05], [5.2, 6.85], [7.8, 9.5], [10.35, 12.0], [12.95, 14.6], [15.45, 17.05]], pair = {cols: 4} as const;
    slice(b, p, {t: [0, 6.6], y: [CELLAR, H], wall: 'ochre', w: grid([[2.1, 5.1]], rows, pair), n: grid([[2.2, 3.6], [8.2, 9.6]], rows.slice(1), {cols: 2}), e: grid([[L - 1.9, L - 0.5]], rows, {...B}).concat(grid([[L - 5.9, L - 2.4]], [2.7, 5.4, 8.1, 10.8, 13.5].map((y): Range => [y + 0.05, y + 2.1]), {...B, cols: 3, sill: false}))});
    slice(b, p, {t: [6.605, 7.9], v: [1.0, 12.6], y: [CELLAR, 16.9], wall: 'bronze', w: grid([[6.7, 7.8]], [[0.3, 2.9], [3.3, 6.0], [6.3, 9.0], [9.3, 12.2], [12.5, 15.8]], {...B, cols: 1, sill: false}), e: grid([[L - 7.8, L - 6.7]], [[0.3, 4], [4.4, 8], [8.4, 12], [12.4, 16]], {...B, sill: false})});
    front94(b, p, {t: [7.905, L], big: [[13.1, 15.55]], narrow: [[10.2, 11.7]], small: [], ground: [...shops([[8.9, 11.8], [12.2, 15.6]])]}, 3); strip(b, w, [7.95, L], 4.42, 0.28, 0.12, 'concrete');
    slice(b, p, {t: [7.905, L], v: [3.005, d], y: [CELLAR, H], wall: 'ochre', w: grid([[10, 11.4], [13, 14.3]], [[15.55, 17.0]], {cols: 2}), e: [...grid([[0.4, 4.3]], [2.7, 5.4, 8.1, 10.8, 13.5].map((y): Range => [y + 0.05, y + 2.15]), {...B, cols: 3, sill: false}), ...grid([[4.9, 7.3]], [[0.5, 3.4], [3.6, 6.4], [6.6, 9.4], [9.6, 12.4], [12.6, 15.6]], {...B, cols: 2, sill: false})]});
    const e = garden(p); for (const y of [2.7, 5.4, 8.1, 10.8, 13.5]) for (const [q, l] of [[0.25, 4.2], [10.1, 3.6]]) balcony(b, e, q, l, 1.6, y, {rail: 'greyBrick', slab: 'greyBrick', slabT: 0.2, railH: 1.0});
    const cx = L - 8.75, ring = Array.from({length: 9}, (_, i): P2 => [cx + 1.35 * Math.cos(i * Math.PI / 8), d + 0.01 + 1.35 * Math.sin(i * Math.PI / 8)]); tier(b, p.g, ring, CELLAR, 18.6, 'stone');
  }
  const small = [10.95, 7.45, 5.35], door = (q: number, r: number) => span(q, r, 0.2, 3.0, {...B, cols: 2, bars: [2.2], sill: false});
  { const p = plot(at, '184744', 17.1), w = street(p); front94(b, p, {big: [[0.7, 3.25], [11.35, 13.85]], narrow: [[4.8, 6.0]], small: [[7.65, small[0]], [7.55, small[1]], [8.95, small[2]]], ground: [...shops([[0.3, 3.9], [4.7, 7.0], [10.6, 14.0]]), door(7.8, 10.1)]}); strip(b, w, [0, p.L], 4.42, 0.28, 0.12, 'concrete'); for (const t of [4.3, 7.4, 10.35]) strip(b, w, [t - 0.14, t + 0.14], 0.05, 4.36, 0.14, 'concrete');
    back94(b, p, [[2.1, 5.9], [8.5, 12.3]], {to: 12.7, floors: [4.95, 7.6, 10.2, 12.8], low: terrace(0.6, 7)}); podium(b, p, 12.7); }
  { const p = plot(at, '168722', 17.1), w = street(p), cut = 15.0; for (const [t, big, narrow, sm, ground] of [[[0, cut - 0.005], [[0.1, 2.65], [10.9, 13.4]], [[4.1, 5.35]], [[6.9, small[0]], [8.4, small[1]], [6.9, small[2]]], [...shops([[0.4, 2.6], [4.3, 6.8], [10.4, 14.2]]), door(2.8, 3.9), door(7.2, 9.9)]], [[cut, p.L], [[15.05, 17.45], [27.6, 30.0]], [[18.85, 20.0], [25.15, 26.2]], [[22.2, small[0] - 0.2], [21.5, small[1]]], [...shops([[15.3, 17.6], [18.3, 21.0]]), door(21.5, 24.3), ...grid([[25.15, 26.2]], [[2.75, 4.4]], {cols: 2}), ...grid([[27.6, 30.0]], [[2.75, 4.4]], {cols: 3})]]] as [Range, Range[], Range[], [number, number][], Light[]][]) front94(b, p, {t, big, narrow, small: sm, ground});
    strip(b, w, [0, 24.5], 4.42, 0.28, 0.12, 'concrete'); for (const t of [6.98, 10.15, 14.75, 17.95, 21.25]) strip(b, w, [t - 0.14, t + 0.14], 0.05, 4.36, 0.14, 'concrete');
    const L = p.L, fl = [4.95, 7.6, 10.2, 12.8]; back94(b, p, [[2.4, 6.1], [11.1, 14.7]], {t: [L - 16.5, L], to: 12.7, floors: fl, low: terrace(0.7, 8), extra: grid([[7.7, 9.1]], fl.map((y): Range => [y + 0.3, y + 1.9]), {cols: 2})}); back94(b, p, [[17.9, 21.6], [24.0, 27.9]], {t: [0, L - 16.505], to: 12.7, floors: fl, low: terrace(17.0, 7)}); podium(b, p, 12.7); }
}
/** Windows on the terrace over the low strip, one every two metres. */
const terrace = (from: number, n: number) => grid(Array.from({length: n}, (_, i): Range => [from + i * 1.98, from + i * 1.98 + 1.2]), [[2.35, 4.2]], {cols: 2, sill: false});
/** The low brick strip along the canal gardens. */
function podium(b: BuildingTools, p: Plot, v: number) { const n = Math.round(p.L / 12.5); for (let i = 0; i < n; i++) { const t: Range = [p.L * i / n + 0.003, p.L * (i + 1) / n]; slice(b, p, {t, v: [v + 0.01, p.d], y: [CELLAR, 1.75], wall: 'ochre', roof: 'greyBrick', e: grid([[p.L - t[1] + 2, p.L - t[1] + 4.2], [p.L - t[1] + 8, p.L - t[1] + 10.2]], [[-0.6, 1.2]], {...B, back: 'bronze', cols: 2, sill: false})}); } }
export function buildMarnixstraat1994Zuid(tools: BuildingTools) {
  const b = up(tools, -0.98, -0.25), at = site(F, -3392.924, 1837.119), floors = [2.3, 4.97, 7.67, 10.4], d = 11.3;
  for (const [id, big, narrow, small, q0] of [['172798', [[0.35, 2.85], [10.8, 13.25]], [[8.25, 9.4]], [[5.7, 11.0], [5.55, 7.55], [4.35, 5.35]], 4.15], ['172598', [[0.4, 2.9], [10.9, 13.3]], [[8.4, 9.5]], [[4.4, 10.5], [5.75, 7.6], [4.4, 5.25]], 4.2]] as [string, Range[], Range[], [number, number][], number][]) {
    const p = plot(at, id, d), w = street(p), r = q0 + 5.4, high = small.map(([t, y]): [number, number] => [t, Math.max(y, 5.3)]);
    front94(b, p, {big, narrow, small: high, ground: [...grid(big, [[2.7, 4.35]], {cols: 3, bars: [0.35]}), span(q0, q0 + 1.0, 0.1, 2.8, {...B, back: 'bronze', sill: false}), span(q0 + 1.0, q0 + 2.6, 0.1, 4.3, {...B, cols: 2, bars: [2.6, 3.3], sill: false}), span(q0 + 2.95, r, 0.1, 4.3, {...B, cols: 3, bars: [2.8], sill: false})]}, 5.5);
    strip(b, w, [q0 - 0.05, q0 + 2.75], 3.3, 0.14, 0.7, 'stone'); strip(b, w, [q0 - 0.05, r + 0.1], 4.42, 0.18, 0.3, 'stone'); strip(b, w, [q0 + 2.68, q0 + 2.9], 0.05, 4.36, 0.12, 'stone');
    back94(b, p, [[2.1, 5.5], [8.3, 11.7]], {v: 5.5, floors, bal: 0.1, low: grid([[2.4, 5.0], [8.6, 11.2]], [[-0.5, 1.7]], {cols: 3, sill: false})});
  }
  { // the end block: a glass strip up the stairs and top flats under a tilted roof
    const p = plot(at, '172597', d), w = street(p), L = p.L, big: Range[] = [[0.65, 3.15]], g94 = {cols: 3, bars: [0.35]}; front94(b, p, {t: [0, 4.3], big, narrow: [], small: [], ground: grid(big, [[2.7, 4.35]], g94)}, 5.5);
    slice(b, p, {t: [4.305, L], v: [0, 5.5], y: [CELLAR, 13.85], wall: 'brick', w: [...grid([[8.3, 9.4]], [[2.7, 4.35], ...ROWS94], {cols: 2, bars: [0.35]}), ...grid([[10.85, 13.25]], [[2.7, 4.35], ...ROWS94], g94), ...grid([[4.65, 5.15]], [[3.5, 6.0], [6.2, 8.7], [8.9, 10.3]], {...B, sill: false}), span(4.45, 7.0, 0.1, 2.7, {...B, cols: 3, bars: [1.9], sill: false})]}); strip(b, w, [4.35, 7.1], 3.05, 0.2, 0.5, 'greyBrick'); for (const y of [6.02, 8.72]) strip(b, w, [4.45, 7.0], y, 0.14, 0.08, 'concrete');
    slice(b, p, {t: [4.4, L - 0.1], v: [0.1, 5.5], y: [13.86, 15.2], wall: 'stone', w: ribbon([4.6, 13.8], [14.0, 15.0], 6)}); extrude(b, p.g, [[-1.1, 15.45], [5.5, 15.21], [5.5, 15.4], [-1.1, 15.62]], 'u', 3.9, L + 0.1, 'concrete');
    back94(b, p, [[2.1, 5.5], [8.3, 11.7]], {v: 5.5, floors, bal: 0.1});
  }
}

// ---- 1996 ----
const ROWS96: Range[] = [[7.95, 9.5], [10.6, 12.15]], TOP96: [Range[], Range[]] = [[[1.45, 4.05], [12.1, 14.5]], [[5.25, 6.95], [9.25, 10.95]]];
const wood = {frame: 'stone', back: 'pink', sill: false, bars: [2.35, 2.95, 3.4]} as const;
/** The garden side of a pair: sunken balconies left and right of a pale stair with glass blocks. */
function back96(b: BuildingTools, p: Plot, low: 'shop' | 'home') {
  const e = garden(p), deep: Range[] = [[1.05, 3.2], [3.7, 5.85], [9.4, 11.55], [12.05, 14.15]], ls = grid(deep, [[3.05, 4.65], [5.6, 7.3], [8.35, 10.1], [10.95, 12.75]], {...loggia, cols: 2}), foot = grid([[1.0, 3.3], [3.7, 5.9], [9.3, 11.5], [12.0, 14.2]], [low === 'shop' ? [0.4, 2.5] : [0.1, 2.05]], {cols: 2, sill: false});
  slice(b, p, {v: [6.6, p.d], y: [CELLAR, 13.55], wall: 'brick', e: [...ls, ...foot, span(6.6, 8.75, 0.1, 1.95, {...B, cols: 2, sill: false})]}); rails(b, e, ls, 'concrete', 0.45);
  strip(b, e, [6.5, 8.85], 3.3, 9.4, 0.05, 'sandstone'); for (const [y, h] of [[3.6, 3.2], [7.7, 3.4]]) { strip(b, e, [7.05, 8.25], y, h, 0.09, 'glass'); for (let k = 1; k < 4; k++) strip(b, e, [7.05 + k * 0.3 - 0.02, 7.05 + k * 0.3 + 0.02], y, h, 0.13, 'greyBrick'); }
  for (const t of [[1.0, 5.9], [9.35, 14.2]] as Range[]) { strip(b, e, t, 12.76, 0.12, 0.06, 'stone'); strip(b, e, t, 10.12, 0.12, 0.06, 'stone'); } for (const t of [[0.02, 6.48], [8.87, p.L - 0.02]] as Range[]) strip(b, e, t, 7.34, 0.12, 0.05, 'stone');
}
/** Top flats set back behind the gutter, under a roof that tips up over the street from t0 to t1. */
function attic96(b: BuildingTools, p: Plot, [t0, t1]: Range, high: Light[]) {
  slice(b, p, {v: [2.4, p.d - 1.7], y: [13.56, 14.75], wall: 'slate', e: grid([[0.6, 4.6], [5.0, 9.8], [10.2, 14.4]], [[13.8, 14.6]], {cols: 4, sill: false})}); extrude(b, p.g, [[0.02, 13.56], [2.39, 13.56], [2.39, 14.6]], 'u', 0.01, p.L - 0.01, 'slate');
  slice(b, p, {t: [t0 + 0.7, t1 - 0.7], v: [0.25, 6], y: [13.57, 14.95], wall: 'slate', w: high}); extrude(b, p.g, [[-0.95, 15.28], [6.6, 14.96], [6.6, 15.1], [-0.95, 15.42]], 'u', t0, t1, 'greyBrick');
}
/** The street half: brick, a white line, a round grey gutter. */
function front96(b: BuildingTools, p: Plot, w: Light[], n?: Light[], split?: number) {
  const f = street(p), parts: Range[] = split ? [[0, split], [split + 0.005, p.L]] : [[0, p.L]]; for (const [i, t] of parts.entries()) slice(b, p, {t, v: [0, 6.595], y: [CELLAR, 13.55], wall: 'brick', w: w.filter(l => l.t > t[0] && l.t < t[1]), ...(n && !i ? {n} : {})});
  strip(b, f, [0.02, p.L - 0.02], 7.2, 0.15, 0.06, 'stone'); extrude(b, p.g, [[-0.02, 13.0], [-0.3, 13.05], [-0.45, 13.25], [-0.45, 13.42], [-0.3, 13.62], [-0.02, 13.67]].reverse() as P2[], 'u', 0, p.L, 'greyBrick'); strip(b, f, [0.02, p.L - 0.02], 0.02, 0.26, 0.05, 'concrete');
}
function pair96(b: BuildingTools, p: Plot) {
  const f = street(p), dark = {frame: 'greyBrick', sill: false} as const, doors: [number, number][] = [[4.85, 5.6], [6.15, 7.4], [8.8, 10.05], [10.5, 11.35]];
  front96(b, p, [...grid(TOP96[0], ROWS96, {cols: 3}), ...grid(TOP96[1], ROWS96, {cols: 2}), ...grid([[1.5, 4.05], [12.1, 14.5]], [[5.3, 6.9]], {...dark, cols: 2}), ...grid([[1.5, 4.05], [12.1, 14.5]], [[1.0, 4.1]], {...dark, cols: 3, bars: [1.0]}), ...doors.map(([q, r]) => span(q, r, 0.35, 3.75, wood))]);
  for (const t of [[1.5, 4.05], [12.1, 14.5]] as Range[]) { strip(b, f, t, 0.95, 1.0, 0.03, 'greyBrick'); strip(b, f, [t[0] - 0.15, t[1] + 0.15], 4.14, 0.14, 0.1, 'concrete'); } strip(b, f, [7.62, 8.5], 1.0, 1.35, 0.05, 'concrete'); for (let k = 0; k < 4; k++) strip(b, f, [7.68, 8.44], 1.1 + k * 0.3, 0.14, 0.08, 'bronze');
  // the shallow grey bay that comes to a point over the doors
  const m = 8.05, q = m - 3.45, r = m + 3.45, win = (len: number): Light[] => [{...S, frame: 'greyBrick', sill: false, t: len / 2, y: 5.3, w: len - 0.45, h: 1.55, cols: 4}], len = Math.hypot(3.45, 0.55); tier(b, p.g, [[q, -0.01], [m, -0.56], [r, -0.01]], 4.3, 7.15, 'greyBrick', {0: win(len), 1: win(len)}, 'greyBrick');
  attic96(b, p, [3.7, 12.4], ribbon([4.7, 11.4], [13.8, 14.7], 4)); back96(b, p, 'home');
}
export function buildMarnixstraat1996Noord(tools: BuildingTools) {
  const b = up(tools, -0.72, -0.15), at = site(F, -3473.827, 1617.901);
  { // the corner block with its glazed middle
    const p = plot(at, '173278', 13.4), f = street(p), L = p.L, dark = {frame: 'greyBrick', sill: false} as const, low: Range[] = [[1.85, 4.1], [4.8, 7.9], [8.65, 12.05], [12.8, 15.7], [16.3, 18.9]], N = 17.5, nw: Range[] = [[3.0, 4.7], [5.7, 7.4], [8.3, 10.0], [11.2, 12.8], [13.7, 15.3], [16.1, 17.2]], n = (v0: number, v1: number) => [...grid(nw, ROWS96, {cols: 2}), ...grid([[4.0, 7.6], [11.2, 12.8], [13.6, 17.1]], [[5.4, 6.95]], {...dark, cols: 3}), ...shops([[3.8, 7.9], [11.2, 13.1], [13.6, 16.8]]), span(8.4, 9.6, 0.3, 3.4, {...B, sill: false})].map(l => ({...l, t: l.t - (N - v1)})).filter(l => l.t - l.w / 2 > 0 && l.t + l.w / 2 < v1 - v0);
    front96(b, p, [...grid([[1.25, 4.0], [16.6, 18.9]], ROWS96, {cols: 3}), ...grid([[5.3, 7.0], [13.7, 15.4]], ROWS96, {cols: 2}), span(8.8, 12.2, 8.1, 5.0 - 0.1, {...dark, cols: 3, bars: [1.75, 2.75]}), ...grid(low, [[5.35, 6.95]], {...dark, cols: 3}), ...shops([[1.9, 4.2], [4.9, 7.8]]), ...grid([[8.8, 9.4], [11.7, 12.3]], [[2.4, 4.4]], {sill: false}), span(9.8, 11.3, 0.35, 3.95, wood), span(12.9, 14.2, 0.35, 3.95, wood), span(14.6, 15.7, 0.35, 3.95, {...S, sill: false, cols: 2}), ...shops([[16.1, 18.8]])], n(0, 6.595), 8.45);
    slab(b, f.f, 10.5, 9.86, 3.3, 0.98, 0.03, 'greyBrick'); strip(b, f, [1.7, 8.2], 4.45, 0.12, 0.7, 'concrete'); strip(b, f, [15.9, 18.9], 4.4, 0.12, 0.5, 'concrete');
    slice(b, p, {t: [0, 10.6], v: [6.6, N], y: [CELLAR, 13.55], wall: 'brick', n: n(6.6, N), e: [...grid([[L - 7.0, L - 5.3], [L - 3.9, L - 2.1]], ROWS96, {cols: 2}), ...grid([[L - 7.3, L - 4.9], [L - 4.3, L - 1.9]], [[5.3, 7.1]], {...dark, cols: 2}), ...shops([[L - 7.3, L - 4.9], [L - 4.3, L - 1.9]])]}); const e = garden(p, N); strip(b, e, [L - 10.6, L - 7.6], 5.5, 1.6, 0.05, 'sandstone');
    slice(b, p, {t: [10.605, L], v: [6.6, 13.4], y: [CELLAR, 13.55], wall: 'brick', e: grid([[1.0, 3.2], [3.7, 5.9]], [[5.6, 7.3], [8.35, 10.1], [10.95, 12.75]], {...loggia, cols: 2})}); slice(b, p, {t: [10.605, L], v: [13.405, N], y: [CELLAR, 4.9], wall: 'brick', e: [...grid([[1.1, 2.2], [2.9, 4.0], [4.7, 5.8], [6.5, 7.6]], [[2.65, 4.0]], {}), ...grid([[1.45, 1.95], [3.2, 3.7], [4.9, 5.4], [6.7, 7.2]], [[0.9, 1.45]], {})]});
    slice(b, p, {t: [0.8, L - 0.05], v: [0.6, 12], y: [13.56, 14.95], wall: 'slate', w: [...ribbon([1.2, 8.4], [13.8, 14.7], 4), ...ribbon([12.6, 18.6], [13.8, 14.7], 4)], n: ribbon([0.9, 10.6], [13.8, 14.7], 6), e: grid([[L - 10, L - 5.6], [L - 5, L - 1.2]], [[13.75, 14.8]], {cols: 4, sill: false})}); for (const t of [[-0.9, 9.4], [9.41, L]] as Range[]) extrude(b, p.g, [[-0.95, 15.28], [12.6, 14.96], [12.6, 15.12], [-0.95, 15.44]], 'u', t[0], t[1], 'greyBrick');
  }
  for (const id of ['173276', '173373']) pair96(b, plot(at, id, 13.4));
}
export function buildMarnixstraat1996Zuid(tools: BuildingTools) {
  const b = up(tools, -1.05, -0.15), at = site(F, -3495.054, 1572.476); for (const id of ['173372', '169399', '169398']) pair96(b, plot(at, id, 13.4));
  const p = plot(at, '173178', 13.4), f = street(p), dark = {frame: 'greyBrick', sill: false} as const, doors: Range[] = [[6.0, 7.35], [8.65, 9.9]];
  front96(b, p, [...grid(TOP96[0], ROWS96, {cols: 3}), ...grid(TOP96[1], ROWS96, {cols: 2}), ...grid([[1.15, 3.85], [4.6, 7.2], [8.7, 11.3], [12.0, 14.5]], [[5.3, 6.9]], {...dark, cols: 3}), ...shops([[1.2, 3.9], [12.0, 14.5]]), ...doors.map(([q, r]) => span(q, r, 0.35, 3.75, wood)), ...grid([[4.65, 5.4], [10.4, 11.2]], [[0.35, 4.1]], {back: 'greyBrick', sill: false, bars: [2.7]})]);
  for (const t of [[1.05, 4.05], [11.85, 14.65]] as Range[]) strip(b, f, t, 4.36, 0.14, 0.12, 'concrete'); attic96(b, p, [0.05, p.L - 0.05], ribbon([0.9, 14.1], [13.8, 14.7], 8)); back96(b, p, 'shop');
}

// ---- 1998 ----
const ROWS98: Range[] = [[5.3, 6.85], [7.95, 9.5], [10.6, 12.2]], blue = {frame: 'stone', back: 'blue', sill: false, bars: [2.3, 3.0]} as const;
/** The striped attic over the gutter: windows over `wins`, zinc between, one roof slab tipping up to the garden. */
function attic98(b: BuildingTools, p: Plot, t: Range, wins: Range[]) {
  const f = p.g.fr([0, 0.35], [p.L, 0.35]), w = street(p); slice(b, p, {t: [t[0] + 0.005, t[1]], v: [0.35, 6.2], y: [13.51, 15.0], wall: 'greyBrick', w: grid(wins, [[13.62, 14.9]], {cols: 2, sill: false})});
  const groups: Range[] = []; for (const [q, r] of wins) { const g = groups[groups.length - 1]; if (g && q - g[1] < 1) g[1] = r; else groups.push([q, r]); }
  for (const [q, r] of groups) for (const [x, y] of [[q - 0.75, q - 0.02], [r + 0.02, r + 0.75]]) for (let k = 0; k < 3; k++) strip(b, f, [Math.max(x, t[0] + 0.02), Math.min(y, t[1] - 0.02)], 13.65 + k * 0.45, 0.2, 0.05, 'stone');
  strip(b, w, [t[0] + 0.005, t[1]], 13.0, 0.46, 0.45, 'concrete'); extrude(b, p.g, [[-0.6, 15.0], [6.2, 15.25], [6.2, 15.42], [-0.6, 15.18]], 'u', t[0] + 0.004, t[1], 'greyBrick');
}
/** One block of the row; `o` shifts its windows a little, as on the photo. */
function block98(b: BuildingTools, p: Plot, o: number) {
  const {L} = p, w = street(p), e = garden(p), x = (q: number, r: number): Range => [q + o, r + o], wide = [x(0.65, 2.2), x(3.4, 4.95), x(9.5, 11.0), x(12.1, 13.6)];
  slice(b, p, {v: [0, 6.2], y: [CELLAR, 13.5], wall: 'red', w: [...grid(wide, ROWS98, {cols: 2, bars: [0.35]}), ...grid([x(6.65, 7.8)], ROWS98, {}), ...grid([x(1.6, 4.8), x(9.5, 12.45)], [[2.05, 4.1]], {cols: 4, bars: [0.7], sill: false}), ...grid([x(0.6, 1.5), x(12.6, 13.5), x(5.7, 6.75), x(7.7, 8.55)], [[0.35, 4.1]], blue), span(6.85 + o, 7.6 + o, 0.35, 3.75, {frame: 'stone', back: 'concrete', sill: false, bars: [2.6]})]});
  for (const t of [x(1.62, 4.78), x(9.52, 12.43)]) strip(b, w, t, 0.35, 1.62, 0.04, 'concrete'); for (let k = 0; k < 5; k++) strip(b, p.g.fr([0, 0.09], [L, 0.09]), x(6.98, 7.47), 0.95 + k * 0.32, 0.22, 0.05, 'pink'); for (const t of [x(0.5, 5.0), x(5.6, 8.65), x(9.4, 13.6)]) strip(b, w, t, 4.13, 0.13, 0.1, 'concrete');
  attic98(b, p, [0, L], [x(1.7, 3.0), x(3.6, 4.95), x(9.5, 10.8), x(11.4, 12.7)]);
  // garden side: two brick towers, a lower middle with sunken balconies and a terrace
  const lg = grid([[6.35, 8.15], [8.55, 10.35]], [[5.0, 6.75], [7.7, 9.45], [10.4, 12.2]], {...loggia, cols: 2}), rows: Range[] = [[4.9, 6.5], [7.6, 9.2], [10.25, 11.9]], glass = {cols: 3, bars: [1.5, 2.6], sill: false} as const;
  slice(b, p, {t: [L - 6.0, L], v: [6.205, p.d], y: [CELLAR, 15.7], wall: 'red', e: [...grid([[1.75, 3.25], [3.8, 5.3]], rows, {cols: 2, bars: [0.3]}), ...grid([[1.75, 4.95]], [[13.0, 14.3]], {cols: 4, bars: [0.3]}), ...grid([[1.75, 5.3]], [[0.1, 4.4]], glass)]}); slice(b, p, {t: [0, L - 10.6], v: [6.205, p.d], y: [CELLAR, 15.7], wall: 'red', e: [...grid([[11.3, 12.8], [13.3, 14.75]], rows, {cols: 2, bars: [0.3]}), ...grid([[11.6, 14.75]], [[13.0, 14.3]], {cols: 4, bars: [0.3]}), ...grid([[11.3, 14.75]], [[0.1, 4.4]], glass)]});
  slice(b, p, {t: [L - 10.595, L - 6.005], v: [6.205, p.d - 0.25], y: [CELLAR, 13.4], wall: 'red', e: [...lg, ...grid([[6.35, 10.35]], [[1.7, 4.4]], {cols: 5, bars: [0.9], sill: false})]}); slice(b, p, {t: [L - 10.595, L - 6.005], v: [6.205, p.d - 2.4], y: [13.41, 15.1], wall: 'stone', e: grid([[6.3, 8.1], [8.5, 10.3]], [[13.5, 14.8]], {cols: 3, sill: false})}); rails(b, garden(p, p.d - 0.25), lg, 'greyBrick');
}
/** An old brick house or two between the new blocks: arched windows with keystones, a deep cornice, a hoist dormer; long balconies at the back. */
function old(b: BuildingTools, p: Plot, ts: Range[], ground: Light[], hoists: number[], back: Range[]) {
  const {g, L, d} = p, w = street(p), e = garden(p), up3 = grid(ts, [[4.3, 6.2], [7.3, 9.15], [10.15, 11.95]], {cols: 2, bars: [1.25]}), f = [...up3, ...ground]; slice(b, p, {y: [CELLAR, 13.3], wall: 'brick', w: f, e: grid(back, [[1.0, 3.2], [4.45, 6.4], [7.25, 9.2], [10.1, 12.0]], {cols: 2, bars: [1.5], frame: 'greyBrick'})});
  for (const l of up3) { archHead(b, w, l.t, l.w, l.y + l.h, 0.16, 'brick', 0.012); slab(b, w.f, l.t, l.y + l.h + 0.02, 0.22, 0.34, 0.06, 'stone'); } cornice(b, g, L, 12.45, 13.5, 0.5); for (let k = 0; k <= Math.round(L / 2.1); k++) slab(b, w.f, 0.15 + k * (L - 0.3) / Math.round(L / 2.1), 12.7, 0.2, 0.65, 0.32, 'stone', 0.05);
  pitched(b, g, [0, L, 0, d], 13.31, {kind: 'pitched', ridge: 15.9, c: 'copper', over: 0.02, hipL: 0.02, hipR: 0.02}, 'brick');
  for (const m of hoists) { tier(b, g, [[m - 0.6, 0.25], [m + 0.6, 0.25], [m + 0.6, 3], [m - 0.6, 3]], 13.6, 15.2, 'stone', {0: [{...S, t: 0.6, y: 13.85, w: 0.75, h: 1.15, sill: false}]}); extrude(b, g, [[m - 0.75, 15.21], [m + 0.75, 15.21], [m, 15.65]], 'v', 0.1, 3, 'stone'); g.prism(b, [[m - 0.07, -0.75], [m + 0.07, -0.75], [m + 0.07, 0.6], [m - 0.07, 0.6]], 15.66, 15.84, 'bronze', 'bronze'); }
  for (const y of [4.3, 7.1, 9.95]) balcony(b, e, 0.1, L - 0.2, 1.2, y, {rail: 'concrete', slab: 'stone', slabT: 0.14, railH: 1.0}); for (let t = 0.2; t < L; t += (L - 0.4) / Math.max(2, Math.round(L / 2.4))) g.prism(b, [[t - 0.05, d + 1.1], [t + 0.05, d + 1.1], [t + 0.05, d + 1.19], [t - 0.05, d + 1.19]], CELLAR, 11, 'stone', 'stone');
}
export function buildMarnixstraat1998Noord(tools: BuildingTools) {
  const b = up(tools, -0.95, -0.15), at = site(F, -3517.598, 1522.257), d = 12.25, dk = {...S, frame: 'stone', sill: false} as const, door = (q: number, r: number) => span(q, r, 0.35, 2.9, {...dk, back: 'bronze', bars: [2.1]}), win = (q: number, r: number) => span(q, r, 1.0, 2.25, {...dk, cols: 2, bars: [1.6]});
  old(b, plot(at, '173177', d), [[1.4, 2.7], [3.3, 4.6], [5.2, 6.45]], [door(1.4, 2.6), win(3.3, 4.6), win(5.2, 6.45)], [3.95], [[0.7, 1.9], [2.7, 3.9], [4.8, 6.0]]);
  old(b, plot(at, '173176', d), [[1.0, 2.35], [3.0, 4.3], [4.85, 6.2], [7.3, 8.55], [9.2, 10.45], [11.1, 12.3]], [win(0.9, 2.4), win(3.0, 4.25), door(5.0, 6.2), door(7.2, 8.5), win(9.2, 10.4), win(11.1, 12.3)], [3.6, 9.8], [[0.6, 1.9], [2.7, 4.0], [4.6, 5.7], [6.8, 8.0], [8.6, 9.8], [10.4, 11.5]]);
  old(b, plot(at, '173175', d), [[1.0, 2.35], [2.95, 4.3], [4.9, 6.25]], [door(0.9, 1.65), door(1.75, 2.5), win(2.95, 4.3), win(4.9, 6.25)], [3.6], [[0.7, 1.9], [2.9, 4.1], [5.2, 6.4]]);
  for (const [id, o] of [['173174', 0.6], ['173179', 0], ['173255', 0.1]] as const) block98(b, plot(at, id, d), o);
  for (const p of [plot(at, '173177', d)]) stones(b, street(p), {...S, t: 2.0, y: 0.35, w: 1.2, h: 2.9});
}
export function buildMarnixstraat1998Zuid(tools: BuildingTools) {
  const b = up(tools, -0.61, -0.1), at = site(F, -3546.678, 1451.508); for (const [id, o] of [['168354', 0.12], ['168313', 0.2], ['168304', 0.35]] as const) block98(b, plot(at, id, 12.25), o);
}
export function buildMarnixstraat1998Hoek(tools: BuildingTools) {
  const b = up(tools, -0.77, -0.12), at = site(F, -3570.512, 1393.262), p = plot(at, '173503', 12.25), {L, g} = p, w = street(p), e = garden(p), m = 6.2;
  // pairs of windows and sunken balconies take turns along the street, with a glass stair in the middle
  const pairs: Range[] = [[0.2, 1.2], [1.9, 3.0], [7.5, 8.8], [9.6, 10.8], [15.4, 16.6], [17.3, 18.5], [30.8, 32.1], [32.7, 34.0], [38.2, 39.4], [40.1, 41.3], [45.4, 46.7], [47.2, 48.5], [52.5, 53.8], [54.4, 55.7]], deep: Range[] = [[3.9, 6.3], [11.8, 14.2], [19.5, 21.9], [27.7, 29.9], [35.0, 37.2], [42.3, 44.5], [49.5, 51.7]], shop: Range[] = [[0.3, 3.1], [7.4, 10.9], [15.3, 18.6], [30.8, 34.1], [38.1, 41.4], [45.3, 48.6], [52.4, 55.8]], cuts: Range[] = [[0, 11.2], [11.205, 23.6], [26.05, 37.6], [37.605, 49.0], [49.005, L]];
  const lg = grid(deep, ROWS98.map(([y0, y1]): Range => [y0 - 0.25, y1 + 0.15]), {...loggia, cols: 2}), low = [...grid(shop, [[0.4, 4.1]], {cols: 4, bars: [1.0, 2.6], sill: false, shop: true}), ...deep.flatMap(([q, r]) => [span(q + 0.1, q + 1.25, 0.35, 3.75, {...S, cols: 2, bars: [2.5], sill: false}), span(q + 1.4, r - 0.05, 0.35, 3.75, {...blue})])], ws = [...grid(pairs, ROWS98, {cols: 2, bars: [0.35]}), ...lg, ...low];
  // garden side: rows of deep openings, tall glass below, the stair tower
  const ed: Range[] = [[5.1, 6.7], [8.5, 10.1], [10.6, 12.3], [12.7, 14.3], [16.0, 17.6], [18.0, 19.5], [20.0, 21.6], [23.4, 25.0], [25.4, 27.0], [27.4, 29.0], [35.8, 37.4], [37.9, 39.5], [40.0, 41.6], [43.3, 44.9], [45.4, 47.0], [47.5, 49.1], [51.0, 52.6], [53.1, 54.7]], el = grid(ed, [[4.95, 6.75], [7.65, 9.45], [10.4, 12.25]], {...loggia, depth: 0.9}), eg = grid([[1.0, 6.7], [8.5, 14.3], [16.0, 21.6], [23.4, 29.0], [35.8, 41.6], [43.3, 49.1], [51.0, 55.5]], [[0.1, 4.3]], {cols: 6, bars: [1.5, 2.7], sill: false}), es = [...grid([[0.9, 2.4], [2.9, 4.5]], [[4.95, 6.6], [7.65, 9.3], [10.4, 12.05]], {cols: 2, bars: [0.3]}), ...el, ...eg], ecuts: Range[] = [[0, 15.2], [15.205, 30.2], [35.2, 50.05], [50.055, L]];
  for (const t of cuts) { slice(b, p, {t, v: [0, m], y: [CELLAR, 13.5], wall: 'red', w: ws.filter(l => l.t > t[0] && l.t < t[1])}); attic98(b, p, t, pairs.filter(([q]) => q > t[0] && q < t[1] - 0.8)); }
  for (const t of ecuts) { slice(b, p, {t: [L - t[1], L - t[0]], v: [m + 0.005, p.d], y: [CELLAR, 13.7], wall: 'red', e: es.filter(l => l.t > t[0] && l.t < t[1])}); slice(b, p, {t: [L - t[1], L - t[0]], v: [m + 0.005, p.d - 1.6], y: [13.71, 15.2], wall: 'stone', e: Array.from({length: Math.floor((t[1] - t[0]) / 3)}, (_, k) => span(t[0] + 0.7 + k * 3, t[0] + 2.4 + k * 3, 13.85, 1.1, {...S, cols: 2, sill: false}))}); }
  rails(b, w, lg, 'bronze'); rails(b, e, el, 'bronze'); for (const [q, r] of [...shop, ...deep]) strip(b, w, [q - 0.1, r + 0.1], 4.13, 0.13, 0.1, 'concrete');
  { const t: Range = [23.605, 26.045]; slice(b, p, {t, v: [0.5, m], y: [CELLAR, 14.6], wall: 'red', w: [span(23.75, 25.9, 4.6, 9.4, {...S, cols: 2, bars: [2.4, 4.8, 7.2], sill: false}), span(23.75, 25.9, 0.3, 3.0, {...B, back: 'blue', cols: 3, sill: false})]}); strip(b, p.g.fr([0, 0.5], [L, 0.5]), [23.62, 26.03], 3.6, 0.25, 0.9, 'concrete'); }
  slice(b, p, {t: [L - 35.195, L - 30.205], v: [m + 0.005, p.d + 0.3], y: [CELLAR, 15.8], wall: 'red', e: [span(31.4, 33.9, 3.0, 12.2, {...S, cols: 2, bars: [2.4, 4.8, 7.2, 9.6], sill: false}), span(31.4, 33.9, 0.1, 2.3, {...B, cols: 2, sill: false})]});
}
