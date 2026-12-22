import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, pair, windowKinds} from './canal-monument-row-kit';
import {crest, garland} from './canal-gables';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-505-509-footprints.json';

/**
 * Prinsengracht 505, 507 and 509, three black gables between two alleys, seen from the canal left to right. Heights off the car on the other
 * quay, 39 m off (TMX7316010203-002978_pano_0004_000121 to 000125, 20 February 2023); places along the front off the boats of
 * 22 January 2021 and 13 March 2017; doors and cellars off the street cars of 2020 to 2023.
 */
const C = {black: 'bronze', wood: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more});
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const arc = (r: number, h: number, n = 14) => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
const BROAD = {edge: 0.13, bar: 0.05}, tag = 'w04-273';

export function buildPrinsengracht505509(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 505: the tall swept gable under a white shell head, broad white window frames, a gable stone with a rider, the door in a carved frame
    const c = [0.72, 2.3, 3.9], m = 2.3, side: [number, number][] = [[2.27, 12.3], [1.95, 12.42], [1.6, 12.75], [1.35, 13.25], [1.2, 13.9], [1.13, 14.6], [1.12, 15.2]];
    houses.push({k: 0, tag, at: line([-3.4, -2.4], [-3.66, 2.17]), wall: C.black, pui: [2.05, C.hard],
      wins: [...cells(c.slice(0, 2), 1.3, [pair(2.8, 6.35)], SASH(2, 4, BROAD)), ...cells(c, 1.3, [pair(7.5, 9.4)], SASH(2, 2, BROAD)), ...cells([c[0], c[2]], 1.3, [pair(10.35, 11.75)], SASH(3, 3, BROAD)), at(m, 1.3, [9.75, 11.75], SASH(2, 2, BROAD)), at(3.88, 1.0, [2.2, 4.35], DOOR()), at(3.88, 1.0, [4.5, 6.3], SASH(1, 2)), at(0.75, 0.9, [0.12, 1.85], DOOR()), at(2.25, 1.3, [0.85, 1.85], SHOP(2))],
      shell: {ridge: 15.4, rear: 12.5},
      gable: {axis: m, neckHalf: 1.12, shoulderY: 12.3, footY: 12.2, clawTopY: 15, corniceY: 15.2, corniceH: 0.3, corniceHalf: 1.3, apexY: 16.2, crown: 'segment', hoist: 14.55, step: {swept: true, coping: 0.05, steps: side, lights: [{s: m, w: 0.8, y: [12.7, 13.65]}]}},
      extra: (t, f) => {
        // the stone edging down the sweep, its garlands, and the shell head on two mouldings
        for (const e of [-1, 1]) for (let k = 0; k < side.length - 1; k++) { const [x, y] = side[k], [u, v] = side[k + 1], l = Math.hypot(u - x, v - y), nx = (v - y) / l * 0.1, ny = (x - u) / l * 0.1, q: [number, number][] = [[e * x, y], [e * (x + nx), y + ny], [e * (u + nx), v + ny], [e * u, v]]; poly(t, f.f, m, 0, e > 0 ? q : q.reverse(), 0.53, C.stone, -0.46); }
        for (const e of [-1, 1]) { garland(t, f.f, m + e * 1.32, 14.5, 1.3, 0.24, C.stone, 0.0, e * 0.25); crest(t, f.f, m + e * 2.05, 12.35, 0.55, 'vase', C.stone, 0.02); }
        slab(t, f.f, m, 15.2, 2.45, 0.2, 0.62, C.stone, -0.46); slab(t, f.f, m, 15.4, 2.2, 0.12, 0.5, C.black, -0.45); slab(t, f.f, m, 15.52, 2.75, 0.14, 0.78, C.stone, -0.5); poly(t, f.f, m, 15.66, arc(1.32, 0.55), 0.55, C.stone, -0.45); poly(t, f.f, m, 15.66, [...arc(1.38, 0.62), ...arc(1.22, 0.47).reverse()], 0.75, C.stone, -0.5);
        for (let k = 1; k < 8; k++) { const a = Math.PI * k / 8, x = Math.cos(a), y = Math.sin(a); poly(t, f.f, m, 15.68, [[-0.03 * y, 0.03 * x], [0.03 * y, -0.03 * x], [1.05 * x + 0.05 * y, 0.42 * y - 0.05 * x], [1.05 * x - 0.05 * y, 0.42 * y + 0.05 * x]], 0.05, C.stone, 0.1); }
        slab(t, f.f, m, 6.7, 1.0, 0.68, 0.06, C.stone, 0); poly(t, f.f, m, 6.85, [[0.28, 0], [0.3, 0.22], [0.1, 0.42], [-0.08, 0.4], [-0.3, 0.2], [-0.25, 0]], 0.04, C.iron, 0.06);
        puiPosts(t, f, [[3.2, 0.26], [4.42, 0.2]], 2.05, 6.4, C.stone, 0.16); longBand(t, f, 3.02, f.len, 6.4, 6.6, 0.2, C.stone); longBand(t, f, 2.95, f.len, 6.6, 6.8, 0.4, C.stone); longBand(t, f, 0, f.len, 1.95, 2.1, 0.06, C.hard);
        anchors(t, f, [[1.51, 9.6], [3.1, 9.6]], C.iron); stoop(t, f.f, {t0: 3.15, t1: 4.5, top: 2.1, depth: 1.05, flights: [{t: 3.15, dir: -1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 507: neck gable of 1740 under a bent pediment, white wings with scrolls, red shutters at the hoist window, the wheel light over the door
    const c = [0.95, 2.7, 4.42], m = 2.7;
    houses.push({k: 1, tag, at: line([-3.66, 2.17], [-3.97, 7.6]), wall: C.black, pui: [2.05, C.hard],
      wins: [...cells(c.slice(1), 1.22, [pair(2.75, 6.3)], SASH(2, 4)), ...cells(c, 1.28, [pair(7.1, 9.25), pair(9.95, 11.5)], SASH(2, 2, {edge: 0.1})), at(0.95, 1.12, [2.05, 4.45], {...DOOR(), back: C.wood} as Win['o']), at(0.95, 1.12, [4.6, 6.3], SASH(1, 1)), ...cells(c.slice(1), 1.15, [pair(0.8, 1.85)], SHOP(2)), at(0.75, 0.9, [0.12, 1.4], DOOR())],
      shell: {ridge: 15.1, rear: 12},
      gable: {axis: m, neckHalf: 1.12, shoulderY: 12.1, footY: 12.0, clawTopY: 14.0, corniceY: 14.4, corniceH: 0.18, corniceHalf: 1.32, apexY: 15.05, crown: 'segment', hoist: 13.85,
        neck: {scroll: 0.3, wingTop: 0.18, ledge: true, crest: {kind: 'palmette', h: 0.45}, lights: [{s: m, w: 1.05, y: [12.2, 13.35], cols: 2}]}},
      extra: (t, f) => { for (const e of [-1, 1]) slab(t, f.f, m + e * 0.86, 12.2, 0.55, 1.15, 0.06, C.wood, 0); ringSlab(t, f.f, 0.95, 5.45, 0.24, 0.32, 0.05, C.stone, -0.14); for (const e of [-1, 1]) for (const g of [-1, 1]) poly(t, f.f, 0.95, 5.45, [[e * 0.2, g * 0.2 + 0.03], [e * 0.2, g * 0.2 - 0.03], [e * 0.5, g * 0.72 - 0.03], [e * 0.5, g * 0.72 + 0.03]].sort((p, q) => Math.atan2(p[1] - g * 0.46, p[0] - e * 0.35) - Math.atan2(q[1] - g * 0.46, q[0] - e * 0.35)) as [number, number][], 0.04, C.stone, -0.14);
        longBand(t, f, 0, f.len, 1.95, 2.1, 0.08, C.hard); anchors(t, f, [1.82, 3.56, 5.2].flatMap(s => [[s, 6.75], [s, 9.6]] as [number, number][]), C.iron); stoop(t, f.f, {t0: 0.2, t1: 1.75, top: 1.95, depth: 1.1, flights: [{t: 1.75, dir: 1, n: 6}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 509: the spout gable of a warehouse, two broad windows a storey, white string courses across its foot
    const c = [1.22, 3.35], m = 2.3;
    houses.push({k: 2, tag, at: line([-3.97, 7.6], [-4.23, 12.21]), wall: C.black, pui: [2.0, C.hard],
      wins: [...cells(c, 1.68, [pair(4.85, 6.75), pair(7.3, 8.9)], SASH(4, 3)), at(1.22, 1.6, [2.45, 4.25], SASH(4, 3)), at(3.35, 1.6, [2.05, 3.7], SASH(3, 1, {back: C.dark})), at(3.35, 1.6, [3.78, 4.25], SASH(3, 1)), at(m, 1.85, [9.85, 11.2], SASH(3, 1)), at(1.35, 0.8, [0.6, 1.75], SHOP(2))],
      shell: {ridge: 14.0, rear: 11},
      gable: {axis: m, neckHalf: 1, shoulderY: 11.35, footY: 11.3, clawTopY: 14, corniceY: 14, corniceH: 0.1, corniceHalf: 0.4, apexY: 14.3, crown: 'triangle', hoist: 13.35, step: {swept: true, coping: 0.12, steps: [[2.29, 11.4], [0.3, 13.95], [0.3, 14.25]], lights: [{s: m, w: 0.78, y: [11.9, 12.8]}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 9.35, 9.48, 0.1, C.stone); longBand(t, f, 0, 1.3, 10.1, 10.22, 0.08, C.stone); longBand(t, f, 3.3, f.len, 10.1, 10.22, 0.08, C.stone); for (const e of [-1, 1]) { slab(t, f.f, m + e * 2.05, 11.3, 0.5, 0.12, 0.55, C.stone, -0.47); poly(t, f.f, m, 0, e > 0 ? [[2.29, 11.42], [2.4, 11.45], [0.4, 14.02], [0.3, 13.97]] : [[-0.3, 13.97], [-0.4, 14.02], [-2.4, 11.45], [-2.29, 11.42]], 0.52, C.iron, -0.47); }
        longBand(t, f, 0, f.len, 1.9, 2.05, 0.06, C.hard); stoop(t, f.f, {t0: 2.45, t1: 4.35, top: 1.95, depth: 1.0, flights: [{t: 2.45, dir: -1, n: 6}], stone: C.hard, rail: C.iron}); }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
