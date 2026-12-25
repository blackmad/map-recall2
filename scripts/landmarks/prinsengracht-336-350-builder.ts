import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, windowKinds, type FR} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, photoGrid, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-336-350-footprints.json';

/**
 * Prinsengracht 350 down to 336, seen from the canal left to right: a front of the 1970s, a banded one of the 1880s, a tall lijst house, and
 * the low black houses of the 1600s. Heights off the car on the other quay, 40 m off (TMX7316010203-001530_pano_0003_000199, 20 December
 * 2019, less 0.3 m, with 002976_pano_0007_000317 of February 2023 for 350 and 348); places off the same cars and the boat of
 * 22 January 2021; doors, cellars and shop off the street cars of 2016, 2019 and 2023.
 */
const C = {brown: 'brick', red: 'pink', cream: 'ochre', black: 'bronze', orange: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), FD = {frame: C.frame, dark: C.dark}, DF = {frame: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-94';

/** A small white dormer on a steep tiled roof: a box, its light, a pointed or flat head. */
function dormerBox(t: BuildingTools, f: FR, s: number, w: number, y: [number, number], set: number, o: {point?: number; hoist?: boolean; cols?: number} = {}) {
  slab(t, f.f, s, y[0], w, y[1] - y[0], 1.6, C.stone, -set - 1.6); faceWindow(t, f, s, y[0] + 0.1, w - 0.3, y[1] - y[0] - 0.22, -set, FD);
  for (let k = 1; k < (o.cols ?? 2); k++) slab(t, f.f, s - (w - 0.3) / 2 + (w - 0.3) * k / (o.cols ?? 2), y[0] + 0.12, 0.05, y[1] - y[0] - 0.26, 0.03, C.stone, -set + 0.03);
  if (o.point) poly(t, f.f, s, y[1], [[w / 2 + 0.12, 0], [0, o.point], [-w / 2 - 0.12, 0]], 1.7, C.stone, -set - 1.6); else slab(t, f.f, s, y[1], w + 0.16, 0.1, 1.75, C.stone, -set - 1.65);
  if (o.hoist) slab(t, f.f, s, y[1] + (o.point ?? 0.1), 0.14, 0.32, 0.5, C.stone, -set - 0.35);
}

export function buildPrinsengracht336350(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 350: cream brick of the 1970s, wide two-light windows, an open passage under the front, a flat roof
    const rows = [pair(6.2, 8.0), pair(8.85, 10.65), pair(11.6, 13.35)];
    houses.push({k: 0, tag, at: line([7.2, -1.3], [7.78, -6.4]), wall: C.cream, pui: [1.2, C.hard],
      wins: [...cells([1.08], 0.92, rows, SASH(1, 2)), ...cells([2.8], 1.85, [pair(3.5, 5.35), ...rows], SASH(2, 2)), at(1.05, 0.85, [0.1, 5.4], DOOR(2.2, DF)), at(3.2, 0.75, [1.45, 2.55], SHOP(1, DF))],
      shell: {ridge: 14.25, eaves: 14.05, run: 1, rear: 14.05},
      extra: (t, f) => { longBand(t, f, 0, f.len, 14.0, 14.14, 0.06, C.hard); drawHoistBeam(t, f, 1.95, 13.7, {c: C.iron, hookC: C.dark, reach: 0.7, hook: {}}); }});
  }
  { // ---- 348: red brick of the 1880s with white bands and keyed arches over yellow brick, a white bracketed frieze, a mansard with a dormer, the white undercroft
    const c = [1.25, 3.13, 5.0], rows = [[3.1, 5.0], [6.25, 8.3], [9.4, 11.4]] as [number, number][];
    houses.push({k: 1, tag, at: line([7.78, -6.4], [8.18, -12.68]), wall: C.red, pui: [2.95, C.stone], roof: C.orange,
      wins: [...cells(c, 1.12, rows, SASH(2, 2, {edge: 0.08})), at(1.05, 0.75, [0.1, 2.35], DOOR()), at(1.95, 0.75, [0.1, 2.35], DOOR()), at(3.15, 1.15, [0.45, 2.35], SHOP(2)), at(4.75, 1.6, [0.7, 2.35], SHOP(2))],
      shell: {ridge: 14.4, eaves: 12.78, run: 0.8, rear: 11.5}, cornice: {y: [11.95, 12.45, 12.75], proj: 0.42, consoles: [0.18, 2.19, 4.06, 6.08]},
      extra: (t, f) => {
        for (const y of [3.0, 6.1, 9.22]) longBand(t, f, 0, f.len, y, y + 0.14, 0.12, C.stone);
        const edge = [0, ...c.flatMap(s => [s - 0.6, s + 0.6]), f.len]; // the bands stop at the window frames
        for (const [y0, y1] of rows) for (const y of [y1 - 0.62, y1 - 0.02]) for (let k = 0; k < edge.length; k += 2) longBand(t, f, edge[k], edge[k + 1], y, y + 0.15, 0.05, C.stone, 0);
        for (const s of c) for (const [, y] of rows) { poly(t, f.f, s, y + 0.06, [[0.55, 0], [0.45, 0.2], [0.2, 0.32], [-0.2, 0.32], [-0.45, 0.2], [-0.55, 0]], 0.04, C.cream, 0); slab(t, f.f, s, y + 0.32, 0.2, 0.26, 0.09, C.stone, 0); for (const e of [-1, 1]) poly(t, f.f, s + e * 0.66, y, e > 0 ? [[-0.1, 0.13], [0.14, 0.13], [0.14, 0.36], [0.02, 0.36]] : [[-0.02, 0.36], [-0.14, 0.36], [-0.14, 0.13], [0.1, 0.13]], 0.08, C.stone, 0); }
        anchors(t, f, [0.28, 2.19, 4.06, 5.98].flatMap(s => [[s, 5.65], [s, 8.75]] as [number, number][]), C.iron);
        slab(t, f.f, 2.7, 12.78, 1.4, 1.6, 1.2, C.stone, -1.15); faceWindow(t, f, 2.7, 12.9, 0.95, 1.3, 0.05, FD); slab(t, f.f, 2.7, 12.95, 0.07, 1.2, 0.03, C.stone, 0.09); poly(t, f.f, 2.7, 14.38, [[0.95, 0], [0, 0.42], [-0.95, 0]], 1.35, C.stone, -1.15); drawHoistBeam(t, f, 2.7, 14.75, {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.1, hook: {}});
        longBand(t, f, 0, f.len, 2.8, 2.98, 0.28, C.stone); for (const s of [0.2, 6.05]) slab(t, f.f, s, 0.06, 0.4, 2.75, 0.2, C.stone, 0);
      }});
  }
  { // ---- 346: brown brick, broad windows between thin piers, a high white cornice with a dentil course, a panelled house front with double doors
    const g = photoGrid(0.35, -0.3), c = g.ss(1.1, 3.35, 5.6);
    houses.push({k: 2, tag, at: line([8.26, -12.68], [8.63, -20.0]), wall: C.brown, pui: [2.95, C.stone],
      wins: [...cells(c, 1.6, [g.p(3.9, 5.75), g.p(6.65, 8.5), g.p(9.45, 11.1)], SASH(2, 2)), at(c[0], 1.6, g.p(11.95, 13.3), SASH(2, 2)), at(c[2], 1.6, g.p(11.95, 13.3), SASH(2, 2)), at(c[1], 1.5, g.p(11.6, 13.3), SASH(2, 2)), at(1.4, 1.55, [0.25, 2.2], DOOR()), at(1.4, 1.55, [2.3, 2.65], SASH(1, 1)), at(3.2, 1.45, [0.85, 2.65], SHOP(2)), at(4.95, 1.45, [0.85, 2.65], SHOP(2)), at(6.6, 0.85, [0.25, 2.2], DOOR()), at(6.6, 0.85, [2.3, 2.65], SASH(1, 1))],
      shell: {ridge: 15.6, eaves: 15.05, run: 3.5, rear: 12}, cornice: {y: [13.65, 14.5, 15.05], proj: 0.5, dentils: 0.3},
      extra: (t, f) => {
        slab(t, f.f, f.len / 2, 13.62, f.len, 0.1, 0.12, C.stone, 0);
        windowRail(t, f, c[1], 1.5, g.y(11.65), 0.75, C.iron, {out: 0.08, bars: 13}); slab(t, f.f, f.len / 2, 15.05, 0.5, 0.75, 0.45, C.stone, -0.5); drawHoistBeam(t, f, f.len / 2, 15.45, {c: C.stone, hookC: C.dark, reach: 0.9, hook: {}});
        longBand(t, f, 0, f.len, 2.75, 2.95, 0.12, C.stone); longBand(t, f, 0, f.len, 2.95, 3.1, 0.3, C.stone); puiPosts(t, f, [[0.3, 0.3], [2.32, 0.2], [4.07, 0.16], [5.95, 0.24], [7.2, 0.2]], 0.1, 2.75, C.stone, 0.1); slab(t, f.f, 4.07, 0.06, 3.4, 0.75, 0.05, C.hard, 0);
        anchors(t, f, [0.25, 2.55, 4.85, 7.1].flatMap(s => [[s, 5.95], [s, 8.8], [s, 11.2]] as [number, number][]), C.iron);
      }});
  }
  { // ---- 344: black brick, three bays, a white cornice on small brackets, the door on the left level with the windows
    const g = photoGrid(0.4, -0.3), c = g.ss(0.6, 2.0, 3.35);
    houses.push({k: 3, tag, at: line([8.4, -20.21], [8.64, -25.01]), wall: C.black, roof: C.tile,
      wins: [...cells(c, 1.06, [g.p(5.0, 7.1), g.p(8.05, 9.65)], SASH(2, 3)), ...cells(c.slice(1), 1.06, [g.p(1.75, 3.85)], SASH(2, 3)), at(c[0], 1.0, [0.35, 2.65], DOOR()), at(c[0], 1.0, [2.8, 3.55], SASH(1, 1))],
      shell: {ridge: 11.1, eaves: 10.9, run: 1.5, rear: 9}, cornice: {y: [9.85, 10.5, 10.85], proj: 0.4, consoles: [0.2, 0.93, 1.66, 2.39, 3.12, 3.85, 4.58]},
      extra: (t, f) => { anchors(t, f, [1.7, 3.08, 4.4].flatMap(s => [[s, 4.05], [s, 7.2]] as [number, number][]), C.iron); slab(t, f.f, c[0], 0.06, 1.3, 0.28, 0.45, C.hard, 0); slab(t, f.f, 3.05, 1.28, 2.6, 0.14, 0.1, C.stone, 0); slab(t, f.f, 3.1, 11.0, 0.9, 1.15, 0.6, C.brown, -3.2); for (const e of [-0.28, 0, 0.28]) slab(t, f.f, 3.1 + e, 12.15, 0.16, 0.3, 0.16, C.iron, -3.0); }});
  }
  { // ---- 342: low black house of the 1600s, a plain eaves board, paired windows, two of the three doors side by side on a broad stoop
    const w2 = [1.22, 2.26];
    houses.push({k: 4, tag, at: line([8.64, -25.01], [8.87, -30.82]), wall: C.black, roof: C.tile,
      wins: [...cells(w2, 0.98, [pair(5.5, 7.1)], SASH(3, 3)), at(3.98, 0.75, [5.6, 7.1], SASH(2, 3)), ...cells(w2, 0.98, [pair(2.05, 4.42)], SASH(2, 4)), ...cells(w2, 0.95, [pair(0.95, 1.65)], SASH(2, 1)), at(1.1, 0.8, [0.08, 0.85], DOOR(undefined, DF)), ...cells([4.0, 4.98], 0.85, [pair(1.35, 3.35)], DOOR()), ...cells([4.0, 4.98], 0.85, [pair(3.5, 4.35)], SASH(3, 2))],
      shell: {ridge: 11.45, eaves: 7.75, rear: 8}, cornice: {y: [7.25, 7.5, 7.75], proj: 0.32},
      extra: (t, f) => {
        dormerBox(t, f, 2.55, 1.05, [8.2, 9.35], 0.85, {hoist: true, cols: 3}); for (const s of [3.48, 4.49, 5.55]) slab(t, f.f, s, 1.3, 0.12, 3.15, 0.1, C.stone, 0); slab(t, f.f, 4.52, 4.45, 2.3, 0.16, 0.22, C.stone, 0);
        for (const s of [0.65, 1.74, 2.84]) slab(t, f.f, s, 0.06, 0.1, 1.75, 0.06, C.stone, 0); slab(t, f.f, 1.74, 1.72, 2.3, 0.14, 0.1, C.stone, 0); slab(t, f.f, 3.1, 3.4, 0.2, 0.4, 0.26, C.iron, 0);
        stoop(t, f.f, {t0: 3.35, t1: 5.6, top: 1.25, depth: 1.15, flights: [{t: 3.35, dir: -1, n: 4}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 340: its twin, the third door, a wide double window over its cellar lights
    houses.push({k: 5, tag, at: line([8.87, -30.82], [9.05, -35.12]), wall: C.black, roof: C.tile,
      wins: [at(0.82, 1.1, [5.45, 7.1], SASH(4, 3)), at(3.0, 1.15, [5.45, 7.1], SASH(4, 3)), at(0.55, 0.85, [1.35, 3.35], DOOR()), at(0.55, 0.85, [3.5, 4.35], SASH(3, 2)), ...cells([2.2, 3.26], 1.0, [pair(2.05, 4.45)], SASH(2, 4)), at(2.2, 1.0, [0.95, 1.65], SASH(2, 1)), at(3.3, 0.9, [0.1, 1.65], DOOR())],
      shell: {ridge: 11.5, eaves: 7.75, rear: 8}, cornice: {y: [7.25, 7.5, 7.75], proj: 0.32},
      extra: (t, f) => { dormerBox(t, f, 2.05, 1.05, [8.2, 9.35], 0.85, {hoist: true, cols: 3}); slab(t, f.f, 1.05, 1.3, 0.12, 3.15, 0.1, C.stone, 0); slab(t, f.f, 0.6, 4.45, 1.1, 0.16, 0.22, C.stone, 0); for (const s of [1.62, 2.76, 3.86]) slab(t, f.f, s, 0.06, 0.1, 1.75, 0.06, C.stone, 0); slab(t, f.f, 2.74, 1.72, 2.4, 0.14, 0.1, C.stone, 0); slab(t, f.f, 1.32, 3.4, 0.2, 0.4, 0.26, C.iron, 0); slab(t, f.f, 0.62, 0.06, 1.15, 1.2, 1.1, C.hard, 0); }});
  }
  { // ---- 338 and 336: one broad black front of six bays, two doors in white fluted frames, a moulded cornice, red tiles with two pointed dormers
    const g = photoGrid(0.3, -0.3), c = g.ss(1.1, 3.55, 5.55, 7.45, 9.7, 12.0);
    houses.push({k: 6, tag, at: line([9.05, -35.12], [9.9, -49.22]), wall: C.black, roof: C.orange,
      wins: [...cells(c, 1.4, [g.p(4.95, 7.4)], SASH(2, 2, {edge: 0.12})), ...[c[2], c[3], c[5]].map(s => at(s, 1.4, g.p(1.95, 4.4), SASH(2, 2, {edge: 0.12}))), at(c[0], 1.35, g.p(2.95, 4.4), SASH(2, 2)), at(c[0], 1.4, [0.1, 2.15], DOOR()), at(c[1], 1.25, g.p(1.6, 3.75), DOOR()), at(c[1], 1.25, g.p(3.85, 4.45), SASH(3, 1)), at(c[4], 1.25, g.p(1.6, 3.75), DOOR()), at(c[4], 1.25, g.p(3.85, 4.45), SASH(3, 1)), at(5.75, 1.15, [0.08, 0.95], DOOR()), at(7.6, 1.15, [0.08, 0.95], DOOR())],
      shell: {ridge: 11.55, eaves: 7.95, rear: 8}, cornice: {y: [7.25, 7.65, 7.95], proj: 0.46, dentils: 0.17},
      extra: (t, f) => {
        for (const s of [c[1], c[4]]) {
          puiPosts(t, f, [[s - 0.85, 0.3], [s + 0.85, 0.3]], 1.25, 4.2, C.stone, 0.13); longBand(t, f, s - 1.05, s + 1.05, 4.2, 4.42, 0.18, C.stone); longBand(t, f, s - 1.15, s + 1.15, 4.42, 4.58, 0.34, C.stone);
          stoop(t, f.f, {t0: s - 0.95, t1: s + 0.95, top: 1.2, depth: 1.1, flights: [{t: s - 0.95, dir: -1, n: 4}, {t: s + 0.95, dir: 1, n: 4}], stone: C.hard, rail: C.iron});
          dormerBox(t, f, s, 1.55, [8.35, 9.85], 0.65, {point: 0.65, cols: 2});
        }
        puiPosts(t, f, [[c[0] - 0.85, 0.24], [c[0] + 0.85, 0.24]], 0.1, 2.25, C.stone, 0.12); longBand(t, f, c[0] - 1.0, c[0] + 1.0, 2.25, 2.42, 0.2, C.stone);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
