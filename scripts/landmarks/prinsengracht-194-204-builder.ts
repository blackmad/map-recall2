import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line} from './canal-monument-row-kit';
import {crest} from './canal-gables';
import {anchors, canalRow, paneKinds, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-194-204-footprints.json';

/**
 * Prinsengracht 204 down to 194, seen from the canal left to right: twin brick houses under one white lijst, a broad house with hoist doors
 * behind rails, a narrow 1920s front between two brick piers with a balcony on every floor, and a front with round-headed windows under a deep
 * bracketed lid. Places and heights off one picture of the whole row from over the canal (20 February 2023,
 * TMX7316010203-002976_pano_0008_000064), carving off the boats of 13 March 2017 (000205_pano_0000_000948) and January 2021 (001974, 001979).
 */
const C = {brown: 'brick', red: 'ochre', green: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), SHOP = (n: number, r = 1) => SASH(n, r, {depth: 0.18, edge: 0.08, bar: 0.06}), FD = {frame: C.frame, dark: C.dark}, E = {edge: 0.1}, DF = {frame: C.dark, edge: 0.07};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-93';
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col = C.stone) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.12, 0.12, 0.1, col, 0); };
const hoist = (t: BuildingTools, f: FR, s: number, y: number, top: number) => { slab(t, f.f, s, y, 1.1, top - y, 1.9, C.stone, -1.85); faceWindow(t, f, s, y + 0.1, 0.72, top - y - 0.3, 0.05, FD); slab(t, f.f, s, top, 1.35, 0.12, 2.0, C.stone, -1.8); poly(t, f.f, s, top + 0.12, [[0.68, 0], [0.12, 0.6], [-0.12, 0.6], [-0.68, 0]], 1.9, C.stone, -1.75); drawHoistBeam(t, f, s, top + 0.45, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.15, hook: {}}); };
/** a pair or a set of green panelled doors with small panes over them, as the old workshops have */
const leaves = (t: BuildingTools, f: FR, s: number, w: number, n: number) => { const p = w / n; for (let k = 0; k < n; k++) slab(t, f.f, s - w / 2 + p * (k + 0.5), 0.16, p - 0.1, 0.72, 0.05, C.green, -0.12); };

export function buildPrinsengracht194204(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], rowsY: [number, number][] = [[5.05, 6.85], [7.8, 9.7], [10.65, 12.55]], pins = (c: number[]) => c.flatMap(s => [7.25, 10.15].map((y): [number, number] => [s, y]));
  { // ---- 204: the shop with its white wooden front, three floors of segment-headed windows
    const c = [1.15, 2.76, 4.38], L = 5.41, w = 1.1;
    houses.push({k: 0, tag, at: line([5.35, 1.21], [5.525, -4.2]), wall: C.brown, pui: [4.65, C.stone],
      wins: [...cells(c, w, rowsY, SASH(2, 2, DF), 0.12), at(0.92, 0.78, [0.15, 2.75], DOOR()), at(0.92, 0.78, [2.9, 4.05], SASH(1, 1)), retailBay(3.33, 3.62, [0.45, 2.85], {signs: {main: {y0: 4.21, y1: 4.49, outM: 0.11}}}), at(2.79, 2.54, [2.95, 4.05], SHOP(1)), at(4.72, 0.85, [2.95, 4.05], SHOP(1))],
      shell: {ridge: 15.2, eaves: 14.2, run: 1.2, hip: {left: 0.8, right: 0.6}, depth: 9}, cornice: {y: [12.95, 13.85, 14.25], proj: 0.5},
      extra: (t, f) => { hoist(t, f, 2.76, 14.25, 15.3); sills(t, f, c, w, rowsY.map(r => r[0])); anchors(t, f, pins([0.35, 1.95, 3.57, 5.2]), C.iron); longBand(t, f, 0, L, 4.2, 4.5, 0.1, C.stone); longBand(t, f, 0, L, 4.5, 4.7, 0.36, C.stone); puiPosts(t, f, [[0.3, 0.3], [1.42, 0.16], [5.26, 0.26]], 0.1, 4.2, C.stone, 0.12); }});
  }
  { // ---- 202: its twin, white window frames, a tablet with a figure between the floors
    const c = [1.1, 2.72, 4.34], L = 5.45, w = 1.1;
    houses.push({k: 1, tag, at: line([5.525, -4.2], [5.75, -9.65]), wall: C.brown, pui: [4.65, C.stone],
      wins: [...cells(c, w, rowsY, SASH(2, 2, E), 0.12), at(1.68, 2.45, [1.05, 2.75], SHOP(1)), at(1.68, 2.45, [2.85, 4.1], SHOP(1)), at(3.42, 0.82, [0.12, 2.35], DOOR()), at(3.42, 0.82, [2.85, 4.1], SHOP(1)), at(4.85, 0.75, [0.12, 2.35], DOOR()), at(4.85, 0.75, [2.45, 4.1], SHOP(1))],
      shell: {ridge: 15.4, eaves: 14.2, run: 1.2, hip: {left: 0.8, right: 0.6}, depth: 14}, cornice: {y: [12.95, 13.85, 14.25], proj: 0.5},
      extra: (t, f) => { hoist(t, f, 2.72, 14.25, 15.35); sills(t, f, c, w, rowsY.map(r => r[0])); anchors(t, f, pins([0.2, 1.9, 3.53, 5.2]), C.iron); longBand(t, f, 0, L, 4.25, 4.5, 0.1, C.stone); longBand(t, f, 0, L, 4.5, 4.7, 0.36, C.stone); slab(t, f.f, 1.68, 0.05, 2.6, 0.85, 0.06, C.brown, 0); slab(t, f.f, 2.72, 7.3, 0.3, 0.42, 0.06, C.stone, 0); crest(t, f.f, 2.72, 7.35, 0.3, 'palmette', C.stone, 0.06); }});
  }
  { // ---- 200: dark brick, hoist doors in the middle of every floor, a tiled mansard with one broad window, a white wooden ground storey
    const c = [1.45, 3.62, 5.75], m = 3.62, L = 7.3, w = 1.34, W = SASH(2, 2, E);
    houses.push({k: 2, tag, at: line([5.75, -9.65], [6.2, -16.94]), wall: C.red, pui: [3.5, C.stone],
      wins: [...cells([c[0], c[2]], w, [[4.3, 6.15], [7.2, 9.1], [10.15, 12.0]], W), ...cells([m], 1.55, [[3.75, 6.15], [6.7, 9.1], [9.6, 12.0]], SASH(2, 2, E)), at(0.95, 0.85, [0.12, 2.45], DOOR()), at(0.95, 0.85, [2.55, 3.15], SHOP(1)), ...cells([2.2, 3.18, 4.16], 0.9, [[0.6, 2.45], [2.55, 3.15]], SHOP(1)), at(5.15, 0.75, [0.6, 3.15], SHOP(1)), at(6.35, 0.85, [0.12, 2.45], DOOR()), at(6.35, 0.85, [2.55, 3.15], SHOP(1))],
      shell: {ridge: 15.1, eaves: 13.3, run: 0.9, hip: {left: 0.5, right: 0.4}, depth: 16}, cornice: {y: [12.4, 13.0, 13.3], proj: 0.42},
      extra: (t, f) => {
        slab(t, f.f, m, 13.3, 1.75, 1.6, 1.5, C.stone, -1.45); faceWindow(t, f, m, 13.42, 1.35, 1.25, 0.05, FD); slab(t, f.f, m, 13.5, 0.06, 1.15, 0.04, C.frame, 0.16); slab(t, f.f, m, 14.9, 2.2, 0.16, 1.8, C.stone, -1.6); for (const e of [-1, 1]) poly(t, f.f, m + e * 0.87, 13.3, e > 0 ? [[0, 0], [0.24, 0], [0.12, 0.35], [0, 0.45]] : [[0, 0], [0, 0.45], [-0.12, 0.35], [-0.24, 0]], 0.2, C.stone, -0.15);
        sills(t, f, [c[0], c[2]], w, [4.3, 7.2, 10.15]); sills(t, f, [m], 1.55, [3.75, 6.7, 9.6]); for (const y of [6.72, 9.62]) windowRail(t, f, m, 1.5, y, 0.75, C.iron, {out: 0.06, bars: 11}); anchors(t, f, [0.4, 2.5, 4.72, 6.85].flatMap(s => [6.25, 9.2, 12.1].map((y): [number, number] => [s, y])), C.iron); longBand(t, f, 0, L, 3.25, 3.42, 0.12, C.stone); longBand(t, f, 0, L, 3.42, 3.58, 0.32, C.stone); puiPosts(t, f, [[0.28, 0.3], [1.55, 0.2], [5.75, 0.16], [7.05, 0.3]], 0.1, 3.25, C.stone, 0.1);
      }});
  }
  { // ---- 196: three bays between two brick piers with rounded caps, French windows on small balconies, green workshop doors
    const c = [1.12, 2.72, 4.4], m = 2.72, L = 5.51, side = [c[0], c[2]], up = (y: number, z: number): Win[] => [...cells(side, 1.0, [[y + 0.62, z - 0.82]], SASH(1, 1, E)), ...cells(side, 1.0, [[z - 0.76, z]], SASH(3, 2, E)), at(m, 1.45, [y, z - 0.82], SASH(2, 1, E)), at(m, 1.45, [z - 0.76, z], SASH(6, 2, E))];
    houses.push({k: 3, tag, at: line([6.2, -16.94], [6.48, -22.44]), wall: C.brown,
      wins: [...up(4.1, 6.85), ...up(7.25, 10.1), ...up(10.45, 13.2), at(1.12, 1.0, [0.12, 2.5], DOOR()), at(1.12, 1.0, [2.68, 3.4], SASH(2, 1)), at(3.45, 2.8, [0.12, 2.55], SHOP(3)), at(3.45, 2.8, [2.7, 3.4], SHOP(3))],
      shell: {ridge: 13.95, eaves: 13.9, run: 0.6, depth: 18.6},
      extra: (t, f) => {
        for (const s of [0.29, L - 0.29]) { slab(t, f.f, s, 0, 0.54, 14.4, 0.35, C.brown, -0.2); slab(t, f.f, s, 14.4, 0.62, 0.14, 0.45, C.hard, -0.25); } slab(t, f.f, L / 2, 13.8, L - 1.16, 0.45, 0.35, C.brown, -0.3); slab(t, f.f, L / 2, 14.25, L - 1.16, 0.09, 0.42, C.hard, -0.33); slab(t, f.f, L / 2, 13.32, L - 1.2, 0.16, 0.08, C.brown, 0); longBand(t, f, 0.6, L - 0.6, 3.6, 3.86, 0.16, C.dark);
        for (const y of [4.1, 7.25, 10.45]) { windowRail(t, f, m, 1.55, y + 0.02, 0.98, C.iron, {out: 0.28, bars: 13}); slab(t, f.f, m, y - 0.1, 1.6, 0.09, 0.34, C.hard, 0); sills(t, f, side, 1.0, [y + 0.62]); } leaves(t, f, 3.45, 2.64, 3);
      }});
  }
  { // ---- 194: red brick with pale blocks, round-headed windows on the top floor, a deep white lid on brackets, green doors on the ground floor
    const c = [1.12, 2.73, 4.36], L = 5.69, w = 1.1, spring = 12.35;
    houses.push({k: 4, tag, at: line([6.48, -22.44], [6.73, -28.13]), wall: C.red,
      wins: [...cells(c, w, [[4.7, 6.6], [7.8, 9.75]], SASH(1, 2, E)), ...cells(c, 0.9, [[11.0, 12.8]], SASH(2, 2, E)).map(x => ({...x, head: {spring}})), at(0.75, 0.85, [0.15, 2.5], DOOR()), at(0.75, 0.85, [2.68, 3.4], SASH(1, 1)), at(3.25, 3.1, [0.12, 2.55], SHOP(4)), at(3.25, 3.1, [2.7, 3.4], SHOP(4))],
      shell: {ridge: 14.1, eaves: 13.95, run: 0.8, depth: 18}, cornice: {y: [13.1, 13.65, 14.0], proj: 0.75, consoles: Array.from({length: 11}, (_, i) => 0.25 + i * 0.52)},
      extra: (t, f) => {
        leaves(t, f, 3.25, 2.95, 4); sills(t, f, c, w, [4.7, 7.8], C.hard); sills(t, f, c, 0.95, [11.0], C.hard); longBand(t, f, 0.25, 1.25, 3.55, 3.8, 0.12, C.dark); longBand(t, f, 1.6, 4.9, 3.55, 3.8, 0.12, C.dark); for (const s of [0.13, 1.43, 5.08]) { slab(t, f.f, s, 3.45, 0.24, 0.42, 0.14, C.stone, 0); slab(t, f.f, s, 0, 0.26, 0.5, 0.1, C.hard, 0); }
        for (const s of [0.28, 1.92, 3.55, 5.15]) { slab(t, f.f, s, 6.6, 0.3, 0.32, 0.05, C.stone, 0); for (const y of [9.0, 12.05]) slab(t, f.f, s, y, 0.36, 0.14, 0.05, C.stone, 0); } for (const s of c) poly(t, f.f, s, spring, [...Array.from({length: 13}, (_, i): [number, number] => [0.72 * Math.cos(Math.PI * i / 12), 0.72 * Math.sin(Math.PI * i / 12)]), ...Array.from({length: 13}, (_, i): [number, number] => [-0.55 * Math.cos(Math.PI * i / 12), 0.55 * Math.sin(Math.PI * i / 12)])], 0.05, C.stone, 0); slab(t, f.f, L - 0.18, 0.1, 0.09, 12.9, 0.1, C.stone, 0);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
