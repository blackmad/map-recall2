import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, windowKinds} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, photoGrid, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-525-531-footprints.json';

/**
 * Prinsengracht 525 up to 531 on the corner of the Runstraat, seen from the canal left to right. Heights off the car on the other quay, 39 m
 * off (TMX7316010203-002978_pano_0004_000126 to 000132, 20 February 2023); places along the front off the boat of 22 January 2021
 * (001974_pano_0000_000765); doors, cellars and puis off the street cars of 2016 to 2023. The quay climbs 0.7 m to the bridge:
 * 529 and 531 stand that much higher, by the 3DBAG ground.
 */
const C = {brown: 'brick', red: 'pink', cream: 'ochre', wood: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), FD = {frame: C.frame, dark: C.dark}, DF = {frame: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w03-273';

export function buildPrinsengracht525531(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 525: two bays of red-brown brick with keyed lintels, a white lijst on brackets, a slate mansard between white edges
    const c = [1.33, 3.28];
    houses.push({k: 0, tag, at: line([-7.06, -3.07], [-7.19, 1.59]), wall: C.red,
      wins: [...cells(c, 1.32, [pair(0.6, 2.75), pair(3.35, 5.2), pair(6.25, 8.1)], SASH(2, 3, DF))],
      shell: {ridge: 11.3, eaves: 9.55, run: 0.6, rear: 9}, cornice: {y: [8.55, 9.2, 9.6], proj: 0.5, consoles: [0.2, 2.33, 4.45]},
      extra: (t, f) => {
        for (const s of c) for (const y of [2.8, 5.25]) { slab(t, f.f, s, y, 1.7, 0.24, 0.03, C.red, 0); for (const e of [-0.95, 0, 0.95]) slab(t, f.f, s + e, y, 0.24, 0.26, 0.06, C.stone, 0); }
        anchors(t, f, [0.3, 2.3, 4.35].flatMap(s => [[s, 3.05], [s, 5.75]] as [number, number][]), C.iron); for (const s of c) for (const y of [3.22, 6.12]) slab(t, f.f, s, y, 1.45, 0.12, 0.08, C.hard, 0);
        slab(t, f.f, 2.33, 9.6, 1.35, 1.65, 1.3, C.stone, -1.25); faceWindow(t, f, 2.33, 9.72, 0.95, 1.3, 0.05, FD); slab(t, f.f, 2.33, 11.25, 1.7, 0.12, 1.5, C.stone, -1.3); drawHoistBeam(t, f, 2.33, 11.45, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}});
        for (const e of [-1, 1]) poly(t, f.f, 2.33, 9.6, e > 0 ? [[1.95, 0], [2.3, 0], [1.85, 1.65], [1.65, 1.65]] : [[-2.3, 0], [-1.95, 0], [-1.65, 1.65], [-1.85, 1.65]], 0.12, C.stone, -0.32);
      }});
  }
  { // ---- 527: brown brick, a french window behind a rail on the third storey, the tiled mansard with a carved dormer, the door in a white frame on its stoop
    const c = [1.08, 2.78, 4.48];
    houses.push({k: 1, tag, at: line([-7.19, 1.64], [-7.57, 7.07]), wall: C.brown, pui: [2.25, C.hard],
      wins: [...cells(c, 1.28, [pair(6.2, 8.5)], SASH(2, 2)), ...cells([c[0], c[2]], 1.28, [pair(9.35, 11.4)], SASH(2, 2)), at(c[1], 1.28, [8.9, 11.4], SASH(2, 2)), ...cells(c.slice(1), 1.22, [pair(2.5, 5.0)], SASH(2, 2)), at(1.15, 1.0, [2.0, 4.05], DOOR()), at(1.15, 1.0, [4.18, 5.0], SASH(1, 1)), at(4.5, 1.15, [0.6, 1.7], SHOP(2))],
      shell: {ridge: 14.95, eaves: 12.6, run: 0.9, rear: 11.5}, cornice: {y: [11.95, 12.35, 12.65], proj: 0.42},
      extra: (t, f) => {
        puiPosts(t, f, [[0.42, 0.24], [1.88, 0.24]], 2.0, 5.05, C.stone, 0.14); longBand(t, f, 0.25, 2.05, 5.05, 5.25, 0.18, C.stone); longBand(t, f, 0.18, 2.12, 5.25, 5.4, 0.34, C.stone); ringSlab(t, f.f, 1.15, 4.58, 0.24, 0.3, 0.04, C.iron, -0.14);
        windowRail(t, f, 2.78, 1.35, 8.9, 0.85, C.iron, {out: 0.18, bars: 11}); anchors(t, f, [1.93, 3.63].flatMap(s => [[s, 8.8], [s, 11.75]] as [number, number][]), C.iron); slab(t, f.f, 2.0, 3.95, 0.2, 0.42, 0.26, C.iron, 0);
        slab(t, f.f, 2.78, 12.65, 1.4, 1.8, 1.2, C.stone, -1.15); faceWindow(t, f, 2.78, 12.75, 0.85, 1.5, 0.05, FD); poly(t, f.f, 2.78, 14.45, [[0.85, 0], [0, 0.4], [-0.85, 0]], 1.3, C.stone, -1.15); for (const e of [-1, 1]) poly(t, f.f, 2.78 + e * 0.7, 12.65, e > 0 ? [[-0.02, 0], [0.28, 0], [0.1, 0.5], [0.06, 1.5], [-0.02, 1.6]] : [[0.02, 1.6], [-0.06, 1.5], [-0.1, 0.5], [-0.28, 0], [0.02, 0]], 0.2, C.stone, -0.15);
        drawHoistBeam(t, f, 2.78, 15.0, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}}); for (const s of [0.2, 5.24]) slab(t, f.f, s, 12.6, 0.4, 2.6, 0.7, C.brown, -1.3);
        stoop(t, f.f, {t0: 0.3, t1: 2.05, top: 1.9, depth: 1.1, flights: [{t: 2.05, dir: 1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 529: brown brick of about 1885, white casements under shallow arches, a wide white dormer; the cream gallery front with arched lights
    const g = photoGrid(0, 0.4), c = [1.45, 3.7], rows = [g.p(4.7, 6.6), g.p(7.7, 9.15)];
    houses.push({k: 2, tag, at: line([-7.57, 7.13], [-8.03, 12.25]), wall: C.brown, pui: [g.y(4.25), C.cream],
      wins: [...cells(c, 1.3, rows, SASH(2, 2, {edge: 0.11, bar: 0.08}), 0.1), ...cells([0.95, 2.2], 1.05, [g.p(1.05, 2.5)], SHOP(1)), ...[0.95, 2.2, 3.4].map(s => at(s, s > 3 ? 0.85 : 1.05, g.p(2.6, 3.5), SASH(1, 1), {head: {spring: g.y(3.2), segmental: true}})), at(3.4, 0.85, g.p(0.1, 2.5), DOOR()), at(4.5, 0.85, g.p(0.1, 2.5), DOOR()), at(4.5, 0.85, g.p(2.6, 3.4), SASH(1, 1))],
      shell: {ridge: 13.3, eaves: g.y(10.85), run: 2.2, rear: 11}, cornice: {y: [g.y(9.95), g.y(10.5), g.y(10.85)], proj: 0.42},
      extra: (t, f) => {
        for (const s of c) for (const [y0, y1] of rows) { for (const e of [-1, 1]) slab(t, f.f, s + e * 0.82, y1 - 0.62, 0.3, 0.17, 0.07, C.stone, 0); poly(t, f.f, s, y1 + 0.02, [[0.75, 0], [0.8, 0.2], [0.45, 0.42], [0, 0.5], [-0.45, 0.42], [-0.8, 0.2], [-0.75, 0]], 0.04, C.red, 0); slab(t, f.f, s, y0 - 0.12, 1.5, 0.12, 0.09, C.stone, 0); }
        longBand(t, f, 0, f.len, g.y(4.35), g.y(4.5), 0.1, C.hard); longBand(t, f, 0, f.len, g.y(7.35), g.y(7.5), 0.07, C.hard); longBand(t, f, 0, f.len, g.y(3.75), g.y(4.25), 0.1, C.cream); longBand(t, f, 0, f.len, g.y(4.2), g.y(4.35), 0.3, C.cream);
        slab(t, f.f, 2.6, g.y(10.85), 3.2, 1.55, 1.8, C.stone, -1.75); for (const e of [-0.95, 0, 0.95]) faceWindow(t, f, 2.6 + e, g.y(11.05), 0.68, 0.95, 0.05, FD); slab(t, f.f, 2.6, g.y(12.4), 3.5, 0.14, 2.0, C.stone, -1.8);
        slab(t, f.f, f.len / 2, 0.06, f.len, g.y(0.85), 0.05, C.cream, 0);
      }});
  }
  { // ---- 531 on the corner: brown neck gable of 1735 between white wings with vases, the lower eaves of its Runstraat side, a shop on both streets
    const g = photoGrid(0, 0.7), c = [0.98, 2.7, 4.42], m = 2.7;
    houses.push({k: 3, tag, at: line([-8.1, 12.25], [-8.49, 17.57]), wall: C.brown, pui: [g.y(3.65), C.hard],
      wins: [...cells(c, 1.28, [g.p(4.35, 6.4), g.p(7.3, 9.2), g.p(10.05, 11.75)], SASH(2, 2)), at(1.2, 1.5, g.p(0.9, 3.3), SHOP(1)), at(3.6, 2.7, g.p(0.9, 3.3), SHOP(2))],
      shell: {ridge: 15.1, eaves: 11.1, across: true, acrossOnFront: true, rear: 11.1},
      gable: {axis: m, neckHalf: 1.28, shoulderY: g.y(12.45), footY: g.y(12.2), clawTopY: g.y(15.3), corniceY: g.y(15.75), corniceH: 0.18, corniceHalf: 1.6, apexY: g.y(16.6), crown: 'segment', hoist: g.y(15.0),
        neck: {scroll: 0.36, wingTop: 0.2, ledge: true, lights: [{s: m, w: 1.15, y: g.p(12.45, 13.75), cols: 2}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, g.y(3.55), g.y(3.72), 0.28, C.hard); for (const s of c) for (const y of [4.23, 7.18, 9.93]) slab(t, f.f, s, g.y(y), 1.42, 0.12, 0.09, C.stone, 0); anchors(t, f, [1.84, 3.56].flatMap(s => [[s, g.y(6.9)], [s, g.y(9.7)]] as [number, number][]), C.iron); }});
    const r = [3.7, 5.0, 6.4]; // Runstraat side off the street cars of 20 December 2019 and 8 January 2020 (001530_pano_0003_000209, 001543_pano_0000_000792)
    houses.push({k: 3, tag, at: line([-7.7, 18.48], [-0.26, 18.99]), wall: C.brown, shell: null,
      wins: [...cells(r, 0.95, [g.p(4.35, 6.2), g.p(7.2, 9.0)], SASH(2, 2, DF)), at(1.65, 2.5, g.p(1.0, 3.15), SHOP(1)), at(4.5, 1.6, g.p(1.45, 3.1), SHOP(2)), at(6.6, 0.85, g.p(0.12, 3.2), DOOR(2.6))],
      cornice: {y: [g.y(9.9), g.y(10.25), g.y(10.45)], proj: 0.4},
      extra: (t, f) => { longBand(t, f, 0, f.len, g.y(3.55), g.y(3.72), 0.3, C.hard); for (const s of [0.2, 3.1]) slab(t, f.f, s, 0.06, 0.28, g.y(3.4), 0.06, C.stone, 0); for (const s of r) for (const y of [4.23, 7.08]) slab(t, f.f, s, g.y(y), 1.1, 0.12, 0.09, C.stone, 0); anchors(t, f, [[0.7, g.y(6.6)], [2.4, g.y(6.6)], [0.7, g.y(9.3)], [2.4, g.y(9.3)]], C.iron); }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
