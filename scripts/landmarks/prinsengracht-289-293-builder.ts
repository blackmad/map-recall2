import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line} from './canal-monument-row-kit';
import {cantedBayOn} from './canted-bay-kit';
import {anchors, canalRow, oriel, paneKinds, photoGrid, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-289-293-footprints.json';

/**
 * Prinsengracht 289, 291 and 293 with Westermarkt 21: four old houses in one BAG outline, a supermarket behind them. The three canal fronts off
 * the boat of 22 January 2021 (TMX7316010203-001974_pano_0000_000578), heights raised 0.5 m to the pavement against the street car of 13 May 2019
 * (001178_pano_0001_001317) and the 3DBAG roofs; Westermarkt 21 off the car of 10 January 2020 (001549_pano_0000_000789).
 */
const C = {black: 'bronze', grey: 'ochre', yellow: 'brick', maroon: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), FD = {frame: C.frame, dark: C.dark}, DF = {frame: C.dark}, RED = {frame: C.maroon};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const W = 'w01-274', N = 'w02-4', S = 'w03-184', g = photoGrid(0, 0.5);
const A = [-20.04, -4.96], u = [-0.0606, 0.998], p = (s: number): [number, number] => [A[0] + u[0] * s, A[1] + u[1] * s];

export function buildPrinsengracht289293(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 289: tall black neck gable, its wings carved and white, a low storey over the white pui with the garage doors
    const c = [0.8, 2.85, 4.92], m = 2.85;
    houses.push({k: 0, tag: W, at: line(p(0), p(6.25)), wall: C.black, pui: [g.y(2.7), C.stone],
      wins: [...cells(c, 1.4, [g.p(5.3, 7.65), g.p(8.3, 10.6), g.p(11.5, 12.9)], SASH(2, 2, {edge: 0.13})), ...cells(c, 1.4, [g.p(3.15, 4.3)], SASH(1, 1, {edge: 0.13})), at(0.9, 0.95, [0.12, 2.35], DOOR()), at(0.9, 0.95, [2.45, 2.9], SASH(1, 1)), at(2.95, 2.2, [0.12, 2.8], SASH(3, 1, {...DF, back: C.dark})), at(5.2, 0.95, [0.12, 2.35], DOOR()), at(5.2, 0.95, [2.45, 2.9], SASH(1, 1))],
      shell: {ridge: 17.4, eaves: 12.3, across: true, acrossOnFront: true, depth: 16},
      gable: {axis: m, neckHalf: 1.38, shoulderY: g.y(13.75), footY: g.y(13.15), clawTopY: g.y(16.7), corniceY: g.y(17.6), corniceH: 0.24, corniceHalf: 1.65, apexY: g.y(18.65), crown: 'segment', hoist: g.y(16.9),
        neck: {scroll: 0.42, wingTop: 0.32, ledge: true, lights: [{s: m, w: 1.25, y: g.p(13.7, 15.1), cols: 2, depth: 0.06}]}},
      extra: (t, f) => {
        for (const s of c) windowRail(t, f, s, 1.25, g.y(5.45), 0.45, C.iron, {out: 0.1, bars: 9}); anchors(t, f, [1.82, 3.9].flatMap(s => [[s, g.y(7.95)], [s, g.y(11.0)]] as [number, number][]), C.iron);
        puiPosts(t, f, [[0.17, 0.3], [1.6, 0.26], [4.38, 0.26], [6.05, 0.34]], 0.06, g.y(2.45), C.stone, 0.1); longBand(t, f, 0, f.len, g.y(2.45), g.y(2.62), 0.14, C.stone); longBand(t, f, 0, f.len, g.y(2.62), g.y(2.75), 0.28, C.stone);
      }});
  }
  { // ---- 291: pale brick of about 1905: a bow window two storeys high under a stepped cornice, a tower bay with its hoist, a mansard, an arched shop window
    const L = 5.5, small = SASH(4, 2, {edge: 0.1}), arched = (y: number) => ({spring: y, segmental: true});
    houses.push({k: 1, tag: W, at: line(p(6.25), p(6.25 + L)), wall: C.grey, pui: [g.y(5.0), C.hard],
      wins: [at(1.25, 1.3, g.p(7.45, 8.3), small), at(1.25, 1.3, g.p(5.85, 7.35), SASH(1, 1, {edge: 0.1})), at(1.25, 1.3, g.p(10.65, 11.5), small), at(1.25, 1.3, g.p(9.3, 10.55), SASH(1, 1, {edge: 0.1})), at(1.25, 1.2, g.p(12.45, 14.25), SASH(2, 2, {edge: 0.1})), at(3.7, 1.95, g.p(13.3, 14.3), SASH(3, 1, {edge: 0.1}), {head: arched(g.y(14.1))}),
        at(1.95, 3.0, g.p(3.0, 4.75), SHOP(1), {head: arched(g.y(4.1))}), at(1.95, 3.0, [0.2, g.y(2.85)], SASH(3, 3, {...RED, depth: 0.2, edge: 0.1, bar: 0.08})), at(4.45, 1.05, [0.12, 2.35], DOOR(undefined, )), at(4.45, 1.05, g.p(2.95, 4.75), SASH(1, 2), {head: arched(g.y(4.5))})],
      shell: {ridge: 17.3, eaves: g.y(14.95), run: 0.55, depth: 13},
      extra: (t, f) => {
        // the bow: a three-sided bay, its cornice in three steps
        cantedBayOn(t, f.f, {plan: {t: 3.7, base: 2.45, front: 1.15, out: 0.7}, body: [g.y(5.3), g.y(12.0)], corbel: {y0: g.y(4.75), foot: 0.55, colour: C.stone}, windows: [{y0: g.y(6.1), y1: g.y(8.6), cols: 2, rows: 3, sideCols: 1, margin: 0.1, out: 0.02}, {y0: g.y(9.5), y1: g.y(11.85), cols: 2, rows: 3, sideCols: 1, margin: 0.1, out: 0.02}],
          bands: [{y: g.y(5.3), h: 0.16, d: 0.08, colour: C.stone}, {y: g.y(5.85), h: 0.12, d: 0.07, colour: C.hard}, {y: g.y(8.7), h: 0.16, d: 0.07, colour: C.hard}, {y: g.y(9.25), h: 0.12, d: 0.07, colour: C.hard}, {y: g.y(12.0), h: 0.16, d: 0.1, colour: C.hard}, {y: g.y(12.16), h: 0.18, d: 0.22, colour: C.stone}, {y: g.y(12.34), h: 0.16, d: 0.06, colour: C.hard}, {y: g.y(12.5), h: 0.18, d: -0.12, colour: C.hard}], colours: {wall: C.grey, trim: C.hard, glass: C.dark, frame: C.frame}});
        // the tower bay over the left windows
        slab(t, f.f, 1.08, g.y(14.4), 2.16, 3.05, 2.4, C.grey, -2.35); faceWindow(t, f, 1.25, g.y(14.85), 1.05, 1.3, 0.05, FD); slab(t, f.f, 1.25, g.y(15.55), 1.0, 0.07, 0.05, C.frame, 0.14); slab(t, f.f, 1.25, g.y(14.95), 0.07, 1.25, 0.05, C.frame, 0.14); poly(t, f.f, 1.25, g.y(16.25), [[0.62, 0], [0.62, 0.12], [0.35, 0.3], [0, 0.36], [-0.35, 0.3], [-0.62, 0.12], [-0.62, 0]], 0.12, C.hard, 0.05);
        slab(t, f.f, 1.08, g.y(17.4), 2.3, 0.3, 2.6, C.stone, -2.4); for (const s of [0.28, 1.9]) slab(t, f.f, s, g.y(16.9), 0.4, 1.15, 0.5, C.grey, -0.3); for (const s of [0.28, 1.9]) slab(t, f.f, s, g.y(18.05), 0.5, 0.12, 0.6, C.hard, -0.35); drawHoistBeam(t, f, 1.12, g.y(16.85), {c: C.dark, hookC: C.dark, reach: 1.0, out: 0.05, hook: {}});
        slab(t, f.f, 1.25, g.y(14.62), 1.6, 0.16, 0.16, C.hard, 0); for (const y of [5.7, 9.15, 12.3]) slab(t, f.f, 1.25, g.y(y), 1.6, 0.14, 0.12, C.hard, 0); for (const y of [8.35, 11.55]) slab(t, f.f, 1.25, g.y(y), 1.6, 0.16, 0.12, C.hard, 0); windowRail(t, f, 1.25, 1.3, g.y(12.5), 0.95, C.iron, {out: 0.2, bars: 11});
        slab(t, f.f, 3.7, g.y(13.1), 2.25, 0.15, 0.14, C.hard, 0); poly(t, f.f, 3.7, g.y(14.32), [[1.15, -0.05], [1.15, 0.12], [0.6, 0.3], [0, 0.36], [-0.6, 0.3], [-1.15, 0.12], [-1.15, -0.05], [-0.6, 0.12], [0, 0.18], [0.6, 0.12]], 0.14, C.hard, 0);
        longBand(t, f, 2.16, f.len, g.y(14.8), g.y(14.98), 0.16, C.stone); slab(t, f.f, 3.65, g.y(14.95), 1.95, 1.7, 1.2, C.stone, -1.15); faceWindow(t, f, 3.65, g.y(15.85), 1.35, 0.55, 0.05, FD); slab(t, f.f, 3.65, g.y(16.65), 2.3, 0.12, 1.4, C.stone, -1.2); slab(t, f.f, 5.25, g.y(14.95), 0.4, 2.2, 0.9, C.grey, -1.0);
        longBand(t, f, 0, 2.45, g.y(5.0), g.y(5.25), 0.14, C.stone); longBand(t, f, 4.98, f.len, g.y(5.0), g.y(5.25), 0.14, C.stone); slab(t, f.f, 3.72, 0.06, 0.34, g.y(4.75), 0.3, C.hard, 0); longBand(t, f, 0.35, 3.52, g.y(2.82), g.y(3.0), 0.14, C.stone); slab(t, f.f, 4.45, 2.4, 1.5, 0.16, 0.34, C.hard, 0); slab(t, f.f, 4.45, 0.16, 0.86, 2.05, 0.05, C.maroon, -0.18);
      }});
  }
  { // ---- 293: yellow brick with brown bands and arched heads of about 1890, a white wooden bay with a balcony on it, a lijst on brackets, a hoist dormer
    const c = [1.15, 2.88, 4.68], w = 1.2, L = 5.91, seg = (y: number) => ({head: {spring: g.y(y), segmental: true}}), rows: [number, number][] = [[5.1, 7.35], [8.5, 10.9], [12.05, 13.95]];
    houses.push({k: 2, tag: W, at: line(p(11.75), p(11.75 + L)), wall: C.yellow, pui: [g.y(4.05), C.hard],
      wins: [...rows.flatMap(([y0, y1], i) => (i ? c : [c[0], c[2]]).map(s => at(s, w, g.p(y0, y1), SASH(2, 2, {edge: 0.1}), seg(y1 - 0.14)))), at(0.95, 0.98, [0.12, 2.45], DOOR()), at(0.95, 0.98, g.p(2.9, 3.85), SASH(1, 1), seg(3.6)), at(3.75, 3.5, [0.35, g.y(2.55)], SASH(3, 3, {...RED, depth: 0.2, edge: 0.1, bar: 0.08})), at(3.75, 3.5, g.p(2.95, 3.85), SHOP(3))],
      shell: {ridge: 18.3, eaves: g.y(15.2), across: true, acrossOnFront: true, depth: 14, hip: {front: 3.4}}, cornice: {y: [g.y(14.35), g.y(14.9), g.y(15.22)], proj: 0.5, consoles: [0.16, 2.02, 3.86, 5.72]},
      extra: (t, f) => {
        for (const [i, [y0, y1]] of rows.entries()) { for (const s of i ? c : [c[0], c[2]]) { poly(t, f.f, s, g.y(y1) + 0.02, [[0.72, -0.1], [0.76, 0.12], [0.4, 0.34], [0, 0.4], [-0.4, 0.34], [-0.76, 0.12], [-0.72, -0.1], [-0.4, 0.06], [0, 0.12], [0.4, 0.06]], 0.05, C.maroon, 0); slab(t, f.f, s, g.y(y0) - 0.12, 1.4, 0.12, 0.09, C.hard, 0); }
          for (const y of [y0 + 0.55, y0 + 1.5]) for (const [a, z] of [[0.02, 0.5], [1.8, 2.23], [3.53, 4.03], [5.33, L - 0.02]]) if (i || a < 1 || a > 5) longBand(t, f, a, z, g.y(y), g.y(y + 0.14), 0.04, C.maroon); }
        for (const y of [8.05, 11.55]) { longBand(t, f, 0, f.len, g.y(y), g.y(y + 0.14), 0.05, C.maroon); }
        oriel(t, f, 2.95, 1.95, g.p(5.35, 7.75), 0.85, {wood: C.stone, frame: C.stone, dark: C.dark}, {breast: 0.8, n: 4, foot: 0.4}); slab(t, f.f, 2.95, g.y(4.75), 1.6, 0.42, 0.05, C.maroon, 0.84); slab(t, f.f, 2.95, g.y(4.8), 1.5, 0.32, 0.05, C.stone, 0.88); windowRail(t, f, 2.95, 1.8, g.y(7.98), 0.95, C.iron, {out: 0.75, bars: 12}); for (const e of [-1, 1]) slab(t, f.f, 2.95 + e * 0.9, g.y(8.85), 0.04, 0.04, 0.75, C.iron, 0);
        longBand(t, f, 0, f.len, g.y(3.95), g.y(4.25), 0.16, C.maroon); puiPosts(t, f, [[0.2, 0.34], [1.72, 0.3], [5.7, 0.34]], 0.06, g.y(3.9), C.hard, 0.12); longBand(t, f, 1.9, 5.55, g.y(2.6), g.y(2.88), 0.12, C.stone); slab(t, f.f, 0.95, 0.16, 0.8, 2.1, 0.05, C.maroon, -0.18); slab(t, f.f, 0.95, g.y(2.55), 1.3, 0.16, 0.3, C.hard, 0);
        slab(t, f.f, 2.9, g.y(15.2), 1.35, 1.2, 1.9, C.stone, -1.85); faceWindow(t, f, 2.9, g.y(15.3), 0.85, 0.85, 0.05, FD); slab(t, f.f, 2.9, g.y(16.4), 1.85, 0.16, 2.2, C.stone, -1.9); poly(t, f.f, 2.9, g.y(16.56), [[0.85, 0], [0, 0.7], [-0.85, 0]], 2.0, C.stone, -1.85); drawHoistBeam(t, f, 2.9, g.y(16.95), {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.12, hook: {}});
      }});
  }
  { // ---- Westermarkt 21: a small black neck gable with scrolled wings over a shop
    const c = [1.1, 2.76, 4.42], m = 2.76;
    houses.push({k: 3, tag: N, at: line([21.03, -18.94], [15.51, -19.34]), wall: C.black, pui: [4.3, C.maroon],
      wins: [...cells(c, 1.22, [[5.15, 7.3], [7.9, 9.5]], SASH(1, 2, {edge: 0.12})), at(0.98, 0.9, [0.12, 2.45], {...DOOR(), back: C.maroon}), at(0.98, 0.9, [2.6, 4.0], SASH(1, 1, DF)), retailBay(3.52, 3.0, [0.12, 2.75], {signs: {main: {y0: 2.98, y1: 3.4, outM: 0.12}}}), at(3.52, 3.0, [2.9, 4.0], SHOP(7, DF))],
      shell: {ridge: 12.9, eaves: 8.75, across: true, acrossOnFront: true, depth: 14},
      gable: {axis: m, neckHalf: 1.22, shoulderY: 9.95, footY: 9.7, clawTopY: 12.3, corniceY: 12.6, corniceH: 0.18, corniceHalf: 1.45, apexY: 13.55, crown: 'segment', hoist: 12.2, neck: {scroll: 0.34, wingTop: 0.2, ledge: true, lights: [{s: m, w: 1.05, y: [10.05, 11.35], cols: 1}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 4.28, 4.55, 0.12, C.stone); longBand(t, f, 0, f.len, 4.55, 4.75, 0.34, C.stone); puiPosts(t, f, [[0.2, 0.3], [1.74, 0.4], [5.33, 0.3]], 0.06, 4.28, C.maroon, 0.12); for (const s of c) for (const y of [5.15, 7.9]) slab(t, f.f, s, y - 0.12, 1.36, 0.12, 0.09, C.stone, 0); anchors(t, f, [1.93, 3.59].map(s => [s, 7.6] as [number, number]), C.iron); }});
  }
  // the shop floor behind, lower and flat, and the tall back house in the court: no public photo shows their walls
  const flat = (k: number, tag: string, a: [number, number], z: [number, number], h: number, depth: number) => houses.push({k, tag, at: line(a, z), wall: C.hard, wins: [], shell: {ridge: h + 0.05, eaves: h, run: 0.5, depth}});
  flat(4, S, [-8.0, 9.3], [7.0, 10.2], 15.9, 8); flat(5, N, [7.7, -2.67], [-2.67, -3.3], 7.65, 8); flat(6, S, [-8.2, 13.43], [7.0, 14.35], 8.7, 6); flat(7, S, [7.0, 14.35], [21.81, 15.25], 4.1, 30);
  const back = (s: number, x: number): [number, number] => { const [a, z] = p(s); return [a + 0.998 * x, z + 0.0606 * x]; };
  const rings = [[p(0), p(6.25), back(6.25, 15.2), [-4.83, -4.22]], [p(6.25), p(11.75), back(11.75, 12.35), back(6.25, 12.35)], [p(11.75), [-21.11, 12.67], [-8.2, 13.43], back(11.75, 12.6)], [[21.03, -18.94], [15.51, -19.34], [14.75, -6.9], [20.3, -6.5]],
    [back(6.25, 12.35), [-8.0, 9.3], [7.0, 10.2], [7.4, 2.8]], [[-4.83, -4.22], [-2.67, -3.3], [7.7, -2.67], [7.4, 2.8], back(6.25, 15.2)], [[-8.0, 9.3], [-8.2, 13.43], [7.0, 14.35], [7.0, 10.2]], [[7.7, -2.67], [14.41, -2.27], [14.75, -6.9], [20.3, -6.5], [20.11, -1.93], [22.83, -1.77], [22.46, 4.36], [21.81, 15.25], [7.0, 14.35], [7.0, 10.2], [7.4, 2.8]]] as number[][][];
  const row = source as unknown as RowSource;
  canalRow(b, {nativeRings: rings, surfaces: rings.flatMap(() => row.surfaces), surfacePand: rings.flatMap((_, k) => row.surfaces.map(() => k))}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
