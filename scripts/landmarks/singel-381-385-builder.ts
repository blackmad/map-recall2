import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {retailBay, drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, windowKinds} from './canal-monument-row-kit';
import {leaf, volute} from './canal-gables';
import {canalRow, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-381-385-footprints.json';

/**
 * Singel 381 to 385, north of the Wijde Heisteeg, seen from the canal left to right, and 385's side in the alley.
 * Read off TMX7316010203-001975_pano_0000_001389 to 001391 (a boat, 22 January 2021, 22 to 25 m off) and the street cars right in front
 * (January 2019, June 2025); the alley side off TMX7316060226-000030_pano_0001_000101 (August 2016), 003014_pano_0000_000003 and 003013_pano_0015_000002 (2023).
 */
const C = {
  red: 'pink', black: 'bronze', wood: 'ochre', door: 'red', hard: 'concrete',
  stone: 'stone', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'gold',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07}), FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const arc = (r: number, h: number, n = 10) => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);

export function buildSingel381385(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  // ---- 381: near-black brick, white sashes with a cross bar, a deep white lijst with a small bell-shaped dormer over it
  houses.push({k: 2, tag: 'w02-278', at: line([-0.54, -13.96], [-1.29, -8.41]), wall: C.black,
    wins: [...cells([1.28, 2.95, 4.65], 1.12, [pair(5.3, 7.5), pair(8.15, 10.1), pair(10.95, 12.7)], SASH(2, 2)), ...cells([1.28, 2.95], 1.1, [pair(1.8, 4.3)], SASH(1, 2)),
      at(4.65, 1.05, [1.25, 4.35], DOOR(2.2)), at(1.3, 1.0, [0.12, 1.25], DOOR()), at(2.95, 1.0, [0.12, 1.25], DOOR())],
    shell: {ridge: 16.0, eaves: 14.85, run: 2.2, rear: 13}, cornice: {y: [13.25, 14.3, 14.85], proj: 0.5},
    extra: (t, F) => {
      const s = 3.1; longBand(t, F, 0, F.len, 13.75, 13.86, 0.14, C.stone);
      slab(t, F.f, s, 14.85, 1.35, 1.15, 1.2, C.stone, -1.0); faceWindow(t, F, s, 14.92, 0.75, 0.85, 0.2, FD); slab(t, F.f, s, 16.0, 1.65, 0.12, 1.35, C.stone, -1.05); poly(t, F.f, s, 16.12, arc(0.72, 0.42), 1.3, C.stone, -1.05);
      for (const e of [-1, 1] as const) { poly(t, F.f, s + e * 0.67, 14.85, e > 0 ? [[0, 0], [1.25, 0], [1.2, 0.2], [0.6, 0.35], [0.25, 0.7], [0, 1.1]] : [[0, 0], [0, 1.1], [-0.25, 0.7], [-0.6, 0.35], [-1.2, 0.2], [-1.25, 0]], 0.22, C.stone, -0.05); volute(t, F.f, s + e * 1.7, 15.02, 0.18, e, C.stone, {out: 0.17}); }
      for (let k = 0; k < 5; k++) slab(t, F.f, 4.65, 0.06, 1.15, 1.18 - 0.23 * k, 0.28 * (k + 1), C.hard, 0);
      slab(t, F.f, 5.3, 0.06, 0.05, 2.0, 0.05, C.iron, 1.2); slab(t, F.f, 5.3, 2.0, 0.05, 0.05, 1.2, C.iron, 0);
    }});
  // ---- 383 and 385: one rebuilding of 1900 in red-brown brick over a white plastered ground storey with round arches
  const rows = [pair(5.0, 7.05), pair(8.2, 10.35), pair(11.25, 13.4)], ROUND = (s: number, w: number, y0: number, spring: number, o: Win['o']): Win => at(s, w, [y0, spring + w / 2], o, {head: {spring}});
  const plinth = (t: BuildingTools, F: Parameters<typeof longBand>[1], parts: [number, number][]) => { for (const [a, z] of parts) longBand(t, F, a, z, 0.06, 0.95, 0.05, C.dark); };
  const teeth = (t: BuildingTools, F: Parameters<typeof longBand>[1], a: number, z: number) => { const n = Math.round((z - a) / 0.26); for (let k = 0; k < n; k++) slab(t, F.f, a + (k + 0.5) * (z - a) / n, 13.72, 0.13, 0.24, 0.14, C.red, 0); longBand(t, F, a, z, 13.96, 14.1, 0.22, C.red); longBand(t, F, a, z, 14.1, 14.22, 0.34, C.dark); };
  houses.push({k: 1, tag: 'w02-278', at: line([-1.29, -8.41], [-2.1, -2.42]), wall: C.red, pui: [4.75, C.stone],
    wins: [...cells([1.02, 2.45, 3.72, 5.15], 0.98, rows, SASH(1, 2)), at(1.02, 0.95, [0.12, 2.75], DOOR()), at(1.02, 0.95, [2.9, 4.15], SASH(1, 1)), ROUND(3.12, 2.15, 0.75, 3.0, SASH(2, 2)), ROUND(5.2, 1.05, 0.12, 2.9, DOOR(2.3))],
    shell: {ridge: 16.6, eaves: 14.1, rear: 13},
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 4.72, 4.84, 0.12, C.stone); plinth(t, F, [[0, 0.5], [1.55, 1.98], [4.25, 4.62]]); teeth(t, F, 2.05, F.len); slab(t, F.f, 1.02, 0.2, 0.8, 2.45, 0.04, C.wood, -0.14); slab(t, F.f, 1.02, 0.9, 0.34, 1.5, 0.03, C.dark, -0.1); slab(t, F.f, 5.2, 0.2, 0.88, 2.0, 0.04, C.door, -0.14);
      // the hoist tower at the left, brick with a wide flat lid, and the small dormer
      slab(t, F.f, 1.1, 13.7, 1.9, 2.55, 1.6, C.red, -1.55); faceWindow(t, F, 1.1, 14.45, 0.85, 1.2, 0.05, FD); slab(t, F.f, 1.1, 16.25, 2.4, 0.18, 2.3, C.iron, -1.6); drawHoistBeam(t, F, 1.1, 16.0, {c: C.iron, hookC: C.iron, reach: 0.6, hook: {}});
      slab(t, F.f, 3.65, 14.45, 0.95, 1.1, 1.2, C.stone, -1.6); faceWindow(t, F, 3.65, 14.6, 0.6, 0.7, -0.4, FD); slab(t, F.f, 3.65, 15.55, 1.15, 0.12, 1.4, C.dark, -1.65);
    }});
  houses.push({k: 0, tag: 'w02-278', at: line([-2.1, -2.42], [-2.56, 0.98]), wall: C.red, pui: [4.75, C.stone],
    wins: [...cells([1.0, 2.3], 1.02, rows, SASH(1, 2)), retailBay(1.62, 2.1, [0.8, 2.82], {signs: {}}), ROUND(1.62, 2.1, 2.92, 2.95, SASH(2, 1))],
    shell: {ridge: 17.5, rear: 14, depth: 7.4},
    gable: {axis: 1.7, neckHalf: 0.5, shoulderY: 14.0, footY: 13.75, clawTopY: 17, corniceY: 17, corniceH: 0.1, corniceHalf: 0.6, apexY: 17.8, crown: 'triangle',
      step: {swept: true, steps: [[1.68, 14.0], [0.03, 17.8]], lights: [{s: 1.7, w: 0.72, y: [14.4, 15.9]}, {s: 0.84, w: 0.36, y: [14.4, 15.15]}, {s: 2.56, w: 0.36, y: [14.4, 15.15]}]}},
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 4.72, 4.84, 0.12, C.stone); plinth(t, F, [[0, 0.52], [2.72, F.len]]); longBand(t, F, 0.5, 2.75, 2.72, 2.95, 0.4, C.stone);
      // the white verge boards of the point, the horned board at its top
      for (const e of [-1, 1]) poly(t, F.f, 1.7, 0, e > 0 ? [[0, 17.85], [0, 18.1], [2.0, 13.95], [1.8, 13.85]] : [[0, 18.1], [0, 17.85], [-1.8, 13.85], [-2.0, 13.95]], 0.3, C.stone, 0);
      slab(t, F.f, 1.7, 16.75, 0.1, 0.85, 0.12, C.stone, 0.05); for (const e of [-1, 1]) leaf(t, F.f, 1.7, 17.0, 0.55, 0.14, Math.PI / 2 - e * 0.75, 0.06, C.stone, 0.12);
    }});
  houses.push({k: 0, tag: 'w02-278', at: line([-2.67, 1.03], [-1.63, 2.37]), wall: C.red, pui: [4.75, C.stone], shell: null,
    wins: [...cells([0.85], 0.85, rows, SASH(1, 2)), at(0.85, 0.85, [0.12, 3.2], DOOR(2.3))], extra: (t, F) => longBand(t, F, 0, F.len, 4.72, 4.84, 0.12, C.stone)});
  houses.push({k: 0, tag: 'w02-278', at: line([-1.53, 2.3], [5.87, 0.54]), wall: C.red, pui: [4.75, C.stone], shell: null,
    wins: [...cells([2.45, 5.2, 6.55], 1.05, [pair(4.95, 7.05), pair(8.1, 10.35), pair(11.3, 13.4)], SASH(1, 2)), retailBay(2.5, 2.2, [0.8, 2.82], {signs: {main: {y0: 4.2, y1: 4.55, outM: 0.08}}}), ROUND(2.5, 2.2, 2.92, 2.95, SASH(3, 1)), ...cells([5.2, 6.55], 0.85, [pair(1.35, 3.7)], SASH(1, 2))],
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 4.72, 4.84, 0.12, C.stone); teeth(t, F, 0.9, 4.2); plinth(t, F, [[0, 1.35], [3.65, F.len]]);
      // the alley's own pointed gable over the pair of windows, its attic light between two small ones
      poly(t, F.f, 5.9, 0, [[-1.68, 14.0], [1.68, 14.0], [0, 16.75]], 1.64, C.red, -1.6); for (const e of [-1, 1]) poly(t, F.f, 5.9, 0, e > 0 ? [[0, 16.75], [0, 17.0], [1.85, 13.95], [1.68, 13.9]] : [[0, 17.0], [0, 16.75], [-1.68, 13.9], [-1.85, 13.95]], 0.25, C.stone, 0);
      faceWindow(t, F, 5.9, 14.05, 0.8, 1.45, 0.04, FD); for (const e of [-1, 1]) faceWindow(t, F, 5.9 + e * 0.95, 14.1, 0.36, 0.7, 0.04, FD);
    }});
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.slate});
}
