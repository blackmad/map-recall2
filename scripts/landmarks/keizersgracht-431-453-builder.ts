import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, windowKinds} from './canal-monument-row-kit';
import {garland} from './canal-gables';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, oriel, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-431-453-footprints.json';

/**
 * Keizersgracht 431 up to 453, the odd side between the Leidsegracht and Metz, seen from the canal left to right. Heights off the car on the
 * other quay, 45 m off (TMX7316010203-002958_pano_0003_000075 to 000089, 6 February 2023; 001047 of January 2019 where a tree or car stands in
 * the way), which agree with the 3DBAG roofs; places along the front off the boat of January 2021 (001975_pano_0000_000129 to 000136); doors,
 * cellars and puis off the street cars of 2019 to 2025.
 */
const C = {
  brown: 'brick', red: 'pink', pale: 'greyBrick', black: 'bronze', cream: 'ochre', wood: 'red', hard: 'concrete',
  stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), FD = {frame: C.frame, dark: C.dark}, DF = {frame: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const arc = (r: number, h: number, n = 12) => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
type F = Parameters<typeof longBand>[1];
const tag = 'w03-223';
/** a carved garland lying under a window: two short swags */
const swag = (t: BuildingTools, f: F, s: number, y: number, w: number) => { for (const e of [-1, 1]) garland(t, f.f, s + e * w * 0.42, y, 0.45, 0.16, C.stone, 0.02); poly(t, f.f, s, y, [[-w * 0.42, 0], [-w * 0.2, -0.16], [0, -0.2], [w * 0.2, -0.16], [w * 0.42, 0], [w * 0.2, -0.05], [0, -0.09], [-w * 0.2, -0.05]].reverse() as [number, number][], 0.07, C.stone, 0); };
/** the small tiled cap over a hoist beam behind a flat lijst */
const hoistCap = (t: BuildingTools, f: F, s: number, y: number) => { slab(t, f.f, s, y - 0.3, 0.7, 0.55, 1.2, C.stone, -1.3); poly(t, f.f, s, y + 0.25, [[-0.6, 0], [0.6, 0], [0, 0.5]], 1.5, C.tile, -1.35); drawHoistBeam(t, f, s, y, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}}); };

export function buildKeizersgracht431453(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 431: black brick with white woodwork: a heavy band over the high ground floor, white archivolts, a stepped and swept gable of the 1880s
    const c = [1.5, 3.75, 6.0], m = 3.75;
    houses.push({k: 11, tag, at: line([-60.62, -40.61], [-55.22, -35.52]), wall: C.black, pui: [3.0, C.hard],
      wins: [...cells(c, 1.45, [pair(8.0, 10.3), pair(11.05, 13.1)], SASH(2, 2, {depth: 0.13})), ...c.map(s => at(s, 1.45, [13.8, 16.0], SASH(2, 2), {head: {spring: 15.3, segmental: true}})), ...cells(c.slice(1), 1.5, [pair(3.1, 6.6)], SASH(1, 2)),
        at(1.5, 1.2, [2.3, 4.9], DOOR()), at(1.5, 1.3, [5.05, 6.6], SASH(1, 2)), at(3.75, 1.3, [0.5, 1.85], SHOP(2, DF)), at(6.0, 1.3, [0.12, 2.1], DOOR())],
      shell: {ridge: 21.2, rear: 15},
      gable: {axis: m, neckHalf: 1, shoulderY: 17.1, footY: 16.9, clawTopY: 20, corniceY: 20, corniceH: 0.1, corniceHalf: 1, apexY: 21.9, crown: 'triangle', hoist: 18.9,
        step: {swept: true, coping: 0.12, steps: [[3.6, 17.25], [3.1, 17.75], [2.65, 18.55], [2.6, 18.95], [2.3, 18.97], [1.95, 19.6], [1.55, 20.2], [1.5, 20.65], [1.2, 20.67], [0.65, 21.4], [0.12, 21.8]], lights: [{s: m, w: 1.15, y: [17.35, 18.6]}, {s: m, w: 0.8, y: [19.3, 20.2]}]}},
      extra: (t, f) => {
        longBand(t, f, 0, f.len, 6.85, 7.15, 0.16, C.stone); longBand(t, f, 0, f.len, 7.15, 7.65, 0.1, C.stone); longBand(t, f, 0, f.len, 7.65, 7.9, 0.28, C.stone); longBand(t, f, 0, f.len, 10.42, 10.72, 0.14, C.stone);
        for (const s of c) {
          poly(t, f.f, s, 15.3, [...arc(1.08, 1.05), ...arc(0.78, 0.74).reverse()], 0.12, C.stone, 0); slab(t, f.f, s, 16.1, 0.3, 0.55, 0.2, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.95, 15.05, 0.36, 0.28, 0.16, C.stone, 0);
          for (const y of [10.36, 13.16]) slab(t, f.f, s, y, 1.62, 0.12, 0.1, C.stone, 0);
        }
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 2.45, 18.95, 0.5, 0.14, 0.12, C.stone, 0); slab(t, f.f, m + e * 1.35, 20.65, 0.42, 0.14, 0.12, C.stone, 0); slab(t, f.f, m + e * 3.45, 17.2, 0.4, 0.14, 0.12, C.stone, 0);
          for (const [a, z] of [[[3.4, 17.35], [2.62, 18.7]], [[2.25, 19.05], [1.52, 20.3]], [[1.15, 20.75], [0.1, 21.85]]] as [[number, number], [number, number]][]) { const [x, y] = a, [u, v] = z, l = Math.hypot(u - x, v - y), nx = (v - y) / l * 0.09, ny = (x - u) / l * 0.09, q: [number, number][] = [[e * x, y], [e * (x + nx), y + ny], [e * (u + nx), v + ny], [e * u, v]]; poly(t, f.f, m, 0, e > 0 ? q : q.reverse(), 0.52, C.stone, -0.45); } }
        poly(t, f.f, m, 20.2, [...arc(0.62, 0.6), ...arc(0.42, 0.4).reverse()], 0.1, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.52, 19.2, 0.2, 1.0, 0.1, C.stone, 0); longBand(t, f, m - 0.75, m + 0.75, 18.75, 18.9, 0.2, C.stone);
        anchors(t, f, [[2.6, 9.4], [4.9, 9.4], [2.6, 12.2], [4.9, 12.2]], C.iron); longBand(t, f, 0, f.len, 2.88, 3.02, 0.08, C.hard);
        stoop(t, f.f, {t0: 0.5, t1: 2.5, top: 2.2, depth: 1.2, flights: [{t: 2.5, dir: 1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 433: black brick, a broad white lijst before a tiled roof
    const c = [1.1, 2.75, 4.4];
    houses.push({k: 10, tag, at: line([-55.22, -35.52], [-51.37, -31.83]), wall: C.black, pui: [2.8, C.hard],
      wins: [...cells(c, 1.12, [pair(7.1, 9.35), pair(10.3, 11.95)], SASH(2, 2)), ...cells([1.1, 4.4], 1.12, [pair(12.9, 14.5)], SASH(2, 2)), at(2.75, 1.12, [12.9, 14.5], SASH(4, 3)), ...cells(c.slice(0, 2), 1.15, [pair(3.1, 5.9)], SASH(1, 2)),
        at(4.4, 1.05, [2.3, 4.85], DOOR()), at(4.4, 1.05, [5.0, 5.85], SASH(1, 1)), at(1.1, 1.05, [0.55, 1.95], SHOP(2)), at(2.6, 0.95, [0.55, 1.95], SHOP(2))],
      shell: {ridge: 17.9, eaves: 16.6, rear: 14}, cornice: {y: [15.05, 16.15, 16.65], proj: 0.45},
      extra: (t, f) => { longBand(t, f, 0, f.len, 2.6, 2.82, 0.08, C.hard); drawHoistBeam(t, f, 2.75, 16.85, {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.1, hook: {}});
        stoop(t, f.f, {t0: 3.6, t1: 5.2, top: 2.2, depth: 1.1, flights: [{t: 3.6, dir: -1, n: 7}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 435: the broad house of pale brown brick, five storeys, a high lijst on paired consoles with two hoist beams
    const c = [1.65, 4.75, 7.9];
    houses.push({k: 9, tag, at: line([-51.37, -31.83], [-44.4, -25.29]), wall: C.pale, pui: [3.1, C.hard],
      wins: [...cells(c, 1.4, [pair(8.5, 11.15), pair(12.1, 14.1), pair(15.0, 16.9)], SASH(2, 2)), ...cells(c.slice(0, 2), 1.4, [pair(3.45, 6.95)], SASH(2, 2)), at(7.9, 1.35, [2.75, 5.6], {...DOOR(), cols: 2}), at(7.9, 1.35, [5.75, 6.95], SASH(1, 1)),
        ...cells(c.slice(0, 2), 1.35, [pair(0.8, 2.4)], SHOP(2))],
      shell: {ridge: 19.4, eaves: 19.3, run: 3, rear: 16}, cornice: {y: [17.75, 18.95, 19.5], proj: 0.6, dentils: 0.45, consoles: [0.35, 0.85, 3.0, 3.4, 6.1, 6.5, 8.7, 9.2]},
      extra: (t, f) => { longBand(t, f, 0, f.len, 2.9, 3.12, 0.1, C.hard); for (const s of c) for (const y of [8.38, 11.98, 14.88]) slab(t, f.f, s, y, 1.6, 0.12, 0.1, C.hard, 0);
        for (const s of [1.65, 7.9]) drawHoistBeam(t, f, s, 17.35, {c: C.dark, hookC: C.dark, reach: 1.0, out: 0.05, hook: {}}); anchors(t, f, [3.2, 6.3, 9.15].flatMap(s => [[s, 11.7], [s, 14.5], [s, 17.1]] as [number, number][]), C.iron);
        ringSlab(t, f.f, 7.9, 6.35, 0.36, 0.42, 0.04, C.iron, -0.14, 8);
        stoop(t, f.f, {t0: 6.9, t1: 8.95, top: 2.68, depth: 1.2, flights: [{t: 6.9, dir: -1, n: 9}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 437: red-brown neck gable of 1700 with toothed carving down its sides, segment-headed lights, a hardstone pui
    const c = [0.85, 2.45, 4.1], m = 2.45;
    houses.push({k: 8, tag, at: line([-44.4, -25.29], [-40.8, -21.89]), wall: C.red, pui: [5.75, C.hard],
      wins: [...cells([c[0], c[2]], 0.8, [pair(7.25, 9.4), pair(10.15, 12.15)], SASH(1, 2)), ...cells([m], 1.3, [pair(7.25, 9.4), pair(10.15, 12.15)], SASH(2, 2)),
        at(0.8, 1.05, [0.12, 2.3], {...DOOR(), back: C.wood} as Win['o']), at(0.8, 1.05, [2.45, 3.3], SASH(1, 1)), at(0.8, 1.05, [3.8, 5.25], SASH(1, 1)), ...cells([m, 4.1], 1.12, [pair(2.65, 5.25)], SASH(1, 2)), ...cells([m, 4.1], 1.1, [pair(0.45, 1.6)], SHOP(2))],
      shell: {ridge: 17.4, rear: 12.5},
      gable: {axis: m, neckHalf: 1.12, shoulderY: 13.4, footY: 12.55, clawTopY: 17.1, corniceY: 17.55, corniceH: 0.16, corniceHalf: 1.4, apexY: 18.2, crown: 'segment', hoist: 16.75,
        neck: {wings: 'garland', wingTop: 0.24, lights: [{s: m, w: 1.3, y: [12.8, 14.5]}, {s: m, w: 0.72, y: [15.25, 16.1]}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 5.55, 5.75, 0.12, C.hard); longBand(t, f, 0, f.len, 6.0, 6.3, 0.26, C.hard); longBand(t, f, 0, f.len, 2.35, 2.5, 0.07, C.hard); slab(t, f.f, 0.8, 3.42, 1.4, 0.2, 0.12, C.hard, 0);
        for (const s of c) for (const y of [7.12, 10.02]) slab(t, f.f, s, y, s === m ? 1.5 : 1.0, 0.11, 0.1, C.hard, 0);
        for (const e of [-1, 1]) { garland(t, f.f, m + e * 1.72, 14.35, 0.9, 0.36, C.hard, 0, -e * 0.25); slab(t, f.f, m + e * 2.12, 13.4, 0.42, 0.14, 0.52, C.hard, -0.4); poly(t, f.f, m + e * 1.4, 13.4, e > 0 ? [[-0.05, 0], [0.7, 0], [0.4, 0.45], [0.12, 1.15], [-0.05, 1.3]] : [[0.05, 1.3], [-0.12, 1.15], [-0.4, 0.45], [-0.7, 0], [0.05, 0]], 0.4, C.red, -0.42); }
      }});
  }
  { // ---- 439: cream stucco between white pilasters, dark sashes, a tapered boarded front before the mansard
    const c = [0.95, 2.5, 4.08], p = [0.17, 1.72, 3.3, 4.87], m = 2.5;
    houses.push({k: 7, tag, at: line([-40.8, -21.89], [-37.18, -18.47]), wall: C.cream, pui: [2.35, C.hard],
      wins: [...cells(c, 1.15, [pair(2.95, 6.0), pair(7.3, 9.4), pair(10.2, 12.2)], SASH(1, 2, DF)), ...cells(c.slice(0, 2), 1.15, [pair(0.45, 1.8)], SHOP(2, DF)), at(4.08, 1.1, [0.12, 1.85], {...DOOR(), back: C.wood} as Win['o'])],
      shell: {ridge: 17.0, rear: 12},
      gable: {axis: m, neckHalf: 1, shoulderY: 13.3, footY: 13.2, clawTopY: 17, corniceY: 17, corniceH: 0.1, corniceHalf: 1, apexY: 17.3, crown: 'triangle', hoist: 16.5,
        step: {swept: true, coping: 0.1, steps: [[2.05, 13.35], [1.5, 17.2]], lights: [{s: m, w: 1.3, y: [13.6, 14.7]}, {s: m, w: 1.15, y: [15.2, 16.05]}]}},
      extra: (t, f) => {
        for (const [y0, y1] of [[2.7, 6.1], [7.15, 9.5], [10.1, 12.45]]) for (const s of p) { slab(t, f.f, s, y0, 0.3, y1 - y0, 0.08, C.stone, 0); slab(t, f.f, s, y1 - 0.24, 0.38, 0.24, 0.15, C.stone, 0); }
        longBand(t, f, 0, f.len, 6.1, 6.55, 0.14, C.stone); longBand(t, f, 0, f.len, 6.55, 6.85, 0.32, C.stone); longBand(t, f, 0, f.len, 9.5, 9.7, 0.12, C.stone); longBand(t, f, 0, f.len, 9.7, 9.9, 0.24, C.stone);
        longBand(t, f, 0, f.len, 12.45, 12.9, 0.12, C.stone); longBand(t, f, 0, f.len, 12.9, 13.3, 0.42, C.stone); longBand(t, f, 0, f.len, 2.15, 2.4, 0.12, C.hard);
        for (const s of c.slice(0, 2)) windowRail(t, f, s, 1.1, 0.5, 1.25, C.iron, {out: 0.05, bars: 7, rings: true});
      }});
  }
  { // ---- 441: white neck gable of 1730 between carved wings, small panes, garlands under the sills, a door behind an iron arch
    const c = [0.85, 2.45, 4.05], m = 2.45;
    houses.push({k: 6, tag, at: line([-37.18, -18.47], [-33.61, -15.09]), wall: C.red, pui: [2.65, C.hard],
      wins: [...cells([c[0], c[2]], 0.82, [pair(7.55, 9.5), pair(10.4, 12.35)], SASH(2, 4)), ...cells([m], 1.3, [pair(7.4, 9.6), pair(10.15, 12.35)], SASH(4, 5)),
        at(0.8, 1.0, [2.0, 4.2], DOOR()), at(0.8, 1.0, [4.35, 6.05], SASH(1, 1)), ...cells([2.35, 3.95], 1.2, [pair(2.85, 6.05)], SASH(3, 4)), at(3.8, 1.1, [0.5, 1.9], SHOP(2))],
      shell: {ridge: 17.65, rear: 12.5},
      gable: {axis: m, neckHalf: 1.02, shoulderY: 13.35, footY: 12.95, clawTopY: 16.9, corniceY: 17.45, corniceH: 0.16, corniceHalf: 1.38, apexY: 18.35, crown: 'segment', hoist: 16.75,
        neck: {scroll: 0.3, wingTop: 0.2, tympanum: C.stone, lights: [{s: m, w: 1.2, y: [13.3, 14.65], cols: 4, rows: 4}, {s: m, w: 0.72, y: [15.4, 16.25], ring: {w: 0.12, c: C.stone}}]}},
      extra: (t, f) => {
        longBand(t, f, 0, f.len, 6.2, 6.55, 0.14, C.stone); longBand(t, f, 0, f.len, 6.55, 6.85, 0.32, C.stone); longBand(t, f, 0, f.len, 2.5, 2.7, 0.08, C.hard);
        for (const s of c) for (const y of [10.05, 13.0]) swag(t, f, s, y - 0.05, s === m ? 1.3 : 0.9);
        for (const e of [-1, 1]) slab(t, f.f, m + e * 0.82, 13.35, 0.36, 1.25, 0.05, C.dark, 0);
        poly(t, f.f, 0.8, 4.2, [...arc(0.48, 0.3), ...arc(0.4, 0.22).reverse()], 0.04, C.stone, -0.1); slab(t, f.f, 0.8, 5.0, 0.3, 0.42, 0.05, C.stone, -0.14);
        stoop(t, f.f, {t0: 0.12, t1: 1.6, top: 1.9, depth: 1.1, flights: [{t: 1.6, dir: 1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 443: brown brick, high ground floor under a white string, the plain white lijst with a hoist cap over it
    const c = [1.05, 2.8, 4.55];
    houses.push({k: 5, tag, at: line([-33.61, -15.09], [-29.54, -11.23]), wall: C.brown, pui: [2.5, C.hard],
      wins: [...cells(c, 1.22, [pair(8.2, 10.55), pair(11.4, 13.25), pair(14.05, 15.7)], SASH(2, 2)), ...cells(c.slice(1), 1.25, [pair(2.75, 7.2)], SASH(2, 4, DF)), at(1.05, 1.1, [2.0, 4.75], DOOR()), at(1.05, 1.1, [4.88, 5.65], SASH(1, 1, DF)), at(1.05, 1.1, [5.78, 7.2], SASH(3, 2, DF)),
        ...cells([4.55], 1.2, [pair(0.6, 1.85)], SHOP(2, DF))],
      shell: {ridge: 19.1, eaves: 17.9, rear: 14}, cornice: {y: [16.1, 17.35, 17.95], proj: 0.5},
      extra: (t, f) => { longBand(t, f, 0, f.len, 7.42, 7.68, 0.14, C.stone); longBand(t, f, 0, f.len, 2.35, 2.52, 0.08, C.hard); hoistCap(t, f, 2.8, 18.2);
        stoop(t, f.f, {t0: 0.2, t1: 1.95, top: 1.9, depth: 1.1, flights: [{t: 1.95, dir: 1, n: 6}], stone: C.hard, rail: C.iron}); slab(t, f.f, 1.85, 5.0, 0.22, 0.45, 0.28, C.iron, 0); }});
  }
  { // ---- 445: the plain swept gable with a round head, a white string over the high ground floor
    const c = [0.95, 2.75, 4.52], m = 2.8;
    houses.push({k: 4, tag, at: line([-29.54, -11.23], [-25.48, -7.31]), wall: C.brown, pui: [3.0, C.hard],
      wins: [...cells(c, 1.2, [pair(8.25, 10.3), pair(11.3, 13.0)], SASH(2, 2)), ...cells([c[0], c[2]], 1.15, [pair(14.0, 15.2)], SASH(2, 2)), at(c[1], 1.2, [13.6, 15.35], SASH(2, 2)), ...cells(c, 1.25, [pair(3.55, 6.9)], SASH(2, 4)), ...cells(c.slice(0, 2), 1.15, [pair(1.1, 2.55)], SHOP(2)), at(4.52, 1.05, [0.12, 2.55], DOOR())],
      shell: {ridge: 19.0, rear: 14},
      gable: {axis: m, neckHalf: 1, shoulderY: 16.0, footY: 15.9, clawTopY: 19, corniceY: 19, corniceH: 0.1, corniceHalf: 1, apexY: 19.7, crown: 'segment', hoist: 18.35,
        step: {swept: true, coping: 0.05, steps: [[2.74, 16.15], [2.25, 16.5], [1.82, 17.05], [1.5, 17.7], [1.32, 18.4], [1.3, 18.55], [1.12, 18.57], [1.06, 19.0], [0.85, 19.38], [0.5, 19.62], [0.1, 19.7]], lights: [{s: m, w: 1.15, y: [16.25, 17.6]}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 7.3, 7.52, 0.14, C.stone); longBand(t, f, 0, f.len, 2.85, 3.05, 0.1, C.hard); for (const e of [-1, 1]) slab(t, f.f, m + e * 1.22, 18.5, 0.36, 0.14, 0.55, C.stone, -0.47);
        for (const s of c) for (const y of [8.13, 11.18]) slab(t, f.f, s, y, 1.4, 0.12, 0.09, C.hard, 0); anchors(t, f, [[1.85, 10.9], [3.65, 10.9], [1.85, 13.4], [3.65, 13.4]], C.iron); }});
  }
  { // ---- 447: brown brick, the white rounded oriel over the shop, a plain white attic with one light
    const c = [1.0, 2.75, 4.6];
    houses.push({k: 3, tag, at: line([-25.48, -7.31], [-21.45, -3.42]), wall: C.brown, pui: [3.0, C.hard],
      wins: [...cells(c, 1.2, [pair(8.2, 10.3), pair(11.1, 12.95)], SASH(2, 2)), ...cells([c[0], c[2]], 1.2, [pair(13.7, 15.45)], SASH(2, 2)), at(2.75, 1.1, [13.3, 15.45], SASH(2, 2)), at(1.0, 1.2, [4.05, 6.8], SASH(1, 2)), at(1.0, 1.0, [0.12, 2.75], DOOR()), retailBay(3.65, 2.8, [0.85, 2.7], {signs: {main: {y0: 2.85, y1: 3.05, outM: 0.26}}})],
      shell: {ridge: 19.0, eaves: 18.0, rear: 14}, cornice: {y: [15.95, 17.5, 18.05], proj: 0.4},
      extra: (t, f) => {
        oriel(t, f, 3.75, 3.3, [4.1, 6.85], 0.85, {wood: C.stone, frame: C.stone, dark: C.dark}, {breast: 0.8, foot: 0.12, n: 3}); slab(t, f.f, 3.75, 6.95, 3.4, 0.4, 0.9, C.stone, 0); slab(t, f.f, 3.75, 7.35, 3.65, 0.16, 1.02, C.stone, 0);
        longBand(t, f, 1.9, f.len, 2.85, 3.05, 0.25, C.iron); slab(t, f.f, 2.75, 16.35, 1.2, 1.0, 0.1, C.stone, 0); faceWindow(t, f, 2.75, 16.42, 1.0, 0.85, 0.1, FD); hoistCap(t, f, 2.75, 18.3);
        anchors(t, f, [[1.88, 10.8], [3.68, 10.8], [1.88, 13.3], [3.68, 13.3]], C.iron);
      }});
  }
  { // ---- 449: brown brick bell gable of 1740 under a carved crest, dark sashes, the grey shop front
    const c = [1.0, 2.8, 4.55], m = 2.8;
    houses.push({k: 2, tag, at: line([-21.45, -3.42], [-17.33, 0.44]), wall: C.brown, pui: [4.95, C.iron],
      wins: [...cells(c, 1.25, [pair(5.1, 6.95), pair(8.3, 10.6), pair(11.3, 13.3), pair(14.0, 15.5)], SASH(2, 2, DF)), retailBay(2.1, 3.7, [0.5, 3.95], {signs: {main: {y0: 4.2, y1: 4.75, outM: 0.1}}}), at(4.72, 1.1, [0.12, 3.95], SASH(2, 4, {depth: 0.2}))],
      shell: {ridge: 19.0, rear: 14},
      gable: {axis: m, neckHalf: 1.05, shoulderY: 16.1, footY: 16.0, clawTopY: 18.1, corniceY: 18.6, corniceH: 0.18, corniceHalf: 1.45, apexY: 19.35, crown: 'segment', hoist: 17.95,
        bell: {feet: {kind: 'carved', w: 0.95, h: 0.95}, crest: {kind: 'palmette', h: 0.95}, lights: [{s: m, w: 1.1, y: [16.4, 17.55], cols: 2}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 4.0, 4.14, 0.22, C.stone); longBand(t, f, 0, f.len, 4.82, 4.98, 0.16, C.iron); for (const s of c) for (const y of [6.98, 10.63, 13.33, 15.53]) slab(t, f.f, s, y, 1.3, 0.07, 0.05, C.stone, 0); }});
  }
  { // ---- 451: black painted brick, four-light windows in broad white frames, the white attic on consoles, a wheel light over the door
    const c = [1.5, 3.75, 6.05];
    houses.push({k: 1, tag, at: line([-17.33, 0.44], [-11.83, 5.61]), wall: C.black, pui: [2.35, C.hard],
      wins: [...cells(c, 1.5, [pair(6.9, 9.75), pair(10.4, 12.6), pair(13.2, 15.3)], SASH(2, 3, {edge: 0.12})), at(0.95, 1.25, [1.95, 4.4], DOOR()), at(0.95, 1.25, [4.55, 5.85], SASH(1, 1)), ...cells([3.3, 5.65], 1.6, [pair(2.6, 5.95)], SASH(2, 4)), ...cells([3.4, 5.65], 1.2, [pair(0.6, 1.7)], SHOP(3))],
      shell: {ridge: 18.1, eaves: 18.0, run: 3, rear: 14}, cornice: {y: [15.85, 17.5, 18.05], proj: 0.5, consoles: [0.3, 0.6, 2.45, 2.8, 4.75, 5.1, 6.9, 7.15].filter(s => s < 7.3)},
      extra: (t, f) => { for (const s of c) faceWindow(t, f, s, 16.35, 1.25, 0.75, 0.07, FD); longBand(t, f, 0, f.len, 6.05, 6.3, 0.25, C.stone); longBand(t, f, 0, f.len, 2.2, 2.38, 0.08, C.hard); hoistCap(t, f, 3.75, 18.1);
        ringSlab(t, f.f, 0.95, 5.2, 0.34, 0.43, 0.05, C.stone, -0.13); ringSlab(t, f.f, 0.95, 5.2, 0.1, 0.17, 0.05, C.stone, -0.13); for (const e of [-1, 1]) { slab(t, f.f, 0.95 + e * 0.25, 5.18, 0.2, 0.04, 0.05, C.stone, -0.13); slab(t, f.f, 0.95, 5.2 + e * 0.25 - 0.1, 0.04, 0.2, 0.05, C.stone, -0.13); }
        stoop(t, f.f, {t0: 0.15, t1: 1.75, top: 1.85, depth: 1.1, flights: [{t: 1.75, dir: 1, n: 4}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 453: the broad brown neck gable in white carving, shutters on its loading door, a hardstone shop storey
    const c = [1.4, 3.72, 6.05], m = 3.72;
    houses.push({k: 0, tag, at: line([-11.73, 5.73], [-6.35, 10.9]), wall: C.brown, pui: [3.1, C.hard],
      wins: [...c.map(s => at(s, 1.55, [3.3, 6.6], SASH(1, 2, DF), {head: {spring: 6.35, segmental: true}})), ...cells(c, 1.6, [pair(8.0, 10.4), pair(11.2, 13.25)], SASH(1, 2)), ...cells([1.4, 6.0], 0.68, [pair(14.3, 15.3)], SASH(1, 1)), at(m, 1.55, [13.8, 15.6], SASH(2, 2)),
        retailBay(1.4, 1.6, [0.35, 2.3], {signs: {main: {y0: 2.45, y1: 2.85, outM: 0.1}}}), retailBay(3.75, 1.6, [0.35, 2.3], {signs: {}}), at(5.85, 1.3, [0.12, 2.3], {...DOOR(), cols: 2})],
      shell: {ridge: 19.9, rear: 14},
      gable: {axis: m, neckHalf: 1.12, shoulderY: 16.0, footY: 15.95, clawTopY: 19.5, corniceY: 19.95, corniceH: 0.2, corniceHalf: 1.55, apexY: 21.05, crown: 'segment', hoist: 18.95,
        neck: {scroll: 0.42, wingTop: 0.26, shell: true, ledge: true, lights: [{s: m, w: 1.5, y: [16.95, 18.3], cols: 2}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 2.9, 3.12, 0.12, C.hard); for (const e of [-1, 1]) slab(t, f.f, m + e * 1.2, 13.8, 0.62, 1.75, 0.05, C.dark, 0);
        for (const s of c) windowRail(t, f, s, 1.55, 8.05, 0.75, C.iron, {out: 0.14, bars: 9}); anchors(t, f, [0.3, 2.55, 4.9, 7.1].flatMap(s => [[s, 7.4], [s, 10.8]] as [number, number][]), C.iron);
        for (const e of [-1, 1]) garland(t, f.f, m + e * 0.92, 19.3, 2.2, 0.2, C.stone, 0.01); for (const s of c) slab(t, f.f, s, 2.42, 0.3, 0.45, 0.1, C.hard, 0); puiPosts(t, f, [[0.2, 0.3], [f.len - 0.2, 0.3]], 0.06, 2.9, C.hard, 0.08); }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
