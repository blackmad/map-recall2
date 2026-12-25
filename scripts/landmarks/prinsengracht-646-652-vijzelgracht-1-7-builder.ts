import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, windowKinds, type FR} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {canalRow, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-646-652-vijzelgracht-1-7-footprints.json';

/**
 * Prinsengracht 646 up to 650, three houses beside the bridge; the corner is in `vijzelgracht-1-11`. One datum for the whole row: the
 * ground of 648 (0.44 m NAP); the street climbs from there to the bridge. Canal fronts: heights off the car on the other quay, 37 m off
 * (March 2023), places off the boat of 22 January 2021 (001974_pano_0000_001178, 001179), doors and cellars off the street cars of 2022 and
 * 2023.
 */
const C = {brown: 'brick', dim: 'bronze', red: 'pink', wood: 'ochre', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const canal = 'w01-13';

/** The white dormer of 648 and 650: swept cheeks, a pointed head, a hoist beam. */
function sweptDormer(t: BuildingTools, f: FR, s: number, y: number) {
  slab(t, f.f, s, y, 1.4, 1.75, 1.3, C.stone, -1.45); faceWindow(t, f, s, y + 0.38, 0.95, 1.25, -0.1, FD); poly(t, f.f, s, y + 1.75, [[0.82, 0], [0, 0.42], [-0.82, 0]], 1.45, C.stone, -1.45);
  for (const e of [-1, 1]) { const q: [number, number][] = [[0.68, 0], [1.22, 0], [1.3, 0.3], [1.2, 0.62], [0.98, 0.68], [0.82, 0.95], [0.78, 1.6], [0.68, 1.7]]; poly(t, f.f, s, y, e > 0 ? q : q.map(([x, v]): [number, number] => [-x, v]).reverse(), 0.16, C.stone, -0.26); }
  drawHoistBeam(t, f, s, y + 1.92, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.02, hook: {}});
}

export function buildPrinsengracht646652Vijzelgracht17(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- Prinsengracht 646: dark brown neck gable of about 1740 with carved wings and a crest, blue-grey cellar storey
    const c = [0.95, 2.6, 4.2], m = 2.6;
    houses.push({k: 0, tag: canal, at: line([5.52, -10.22], [0.41, -11.4]), wall: C.dim, pui: [2.0, C.hard],
      wins: [...cells(c, 1.05, [pair(5.05, 7.0), pair(7.65, 9.4)], SASH(2, 2)), ...cells(c.slice(0, 2), 1.05, [pair(2.1, 4.4)], SASH(2, 2)), at(4.2, 1.0, [1.85, 3.65], DOOR()), at(4.2, 1.0, [3.78, 4.4], SASH(1, 1)), at(0.95, 1.05, [0.12, 1.5], DOOR()), at(2.35, 1.05, [0.85, 1.5], SASH(3, 1))],
      shell: {ridge: 14.0, rear: 11}, gable: {axis: m, neckHalf: 1.05, shoulderY: 10.45, footY: 10.35, clawTopY: 12.9, corniceY: 13.3, corniceH: 0.2, corniceHalf: 1.3, apexY: 14.15, crown: 'segment', hoist: 12.9,
        neck: {scroll: 0.36, wingTop: 0.2, ledge: true, crest: {kind: 'palmette', h: 0.5}, lights: [{s: m, w: 1.0, y: [10.5, 11.6], cols: 2}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 1.95, 2.08, 0.08, C.hard); slab(t, f.f, 3.35, 3.3, 0.22, 0.45, 0.28, C.iron, 0); stoop(t, f.f, {t0: 3.55, t1: 4.95, top: 1.75, depth: 1.05, flights: [{t: 3.55, dir: -1, n: 6}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 648: brown brick, narrow lights beside a wide one on the top storey, white lijst, the swept dormer
    const c = [1.05, 2.72, 4.45];
    houses.push({k: 1, tag: canal, at: line([0.41, -11.4], [-4.88, -12.65]), wall: C.brown,
      wins: [...cells(c, 1.3, [pair(5.3, 7.1)], SASH(3, 2)), at(1.05, 0.95, [7.7, 9.0], SASH(2, 2)), at(2.72, 1.35, [7.7, 9.0], SASH(3, 2)), at(4.45, 0.95, [7.7, 9.0], SASH(2, 2)), ...cells(c.slice(0, 2), 1.25, [pair(2.6, 4.75)], SASH(3, 3)), at(4.6, 1.0, [2.15, 3.95], DOOR()), at(4.6, 0.95, [4.15, 4.8], SASH(2, 1)), at(1.0, 1.1, [0.12, 1.85], DOOR()), at(2.6, 1.1, [1.35, 1.9], SASH(2, 1))],
      shell: {ridge: 13.95, eaves: 9.65, rear: 9}, cornice: {y: [9.1, 9.4, 9.65], proj: 0.4},
      extra: (t, f) => { sweptDormer(t, f, 2.72, 9.75); slab(t, f.f, 4.6, 4.0, 1.35, 0.12, 0.25, C.stone, 0); for (const s of [0.4]) slab(t, f.f, s, 12.4, 0.75, 1.9, 0.8, C.brown, -3.4); stoop(t, f.f, {t0: 3.95, t1: 5.25, top: 2.05, depth: 1.05, flights: [{t: 3.95, dir: -1, n: 7}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 650: its twin, the door on the left in a white frame with an arched light
    const c = [1.0, 2.72, 4.4];
    houses.push({k: 2, tag: canal, at: line([-4.88, -12.65], [-10.11, -13.86]), wall: C.brown, pui: [2.45, C.hard],
      wins: [...cells(c, 1.25, [pair(5.4, 7.0)], SASH(3, 2)), at(1.0, 0.95, [7.65, 8.95], SASH(2, 2)), at(2.72, 1.3, [7.65, 8.95], SASH(3, 2)), at(4.4, 0.95, [7.65, 8.95], SASH(2, 2)), ...cells(c.slice(1), 1.2, [pair(2.65, 4.65)], SASH(3, 3)), at(0.95, 0.95, [2.0, 3.8], DOOR()), at(0.95, 0.95, [3.92, 4.6], SASH(1, 1), {head: {spring: 4.2}}), at(2.4, 0.95, [0.5, 2.0], DOOR()), at(4.2, 0.95, [0.5, 2.0], DOOR())],
      shell: {ridge: 14.0, eaves: 9.65, rear: 9}, cornice: {y: [9.1, 9.4, 9.65], proj: 0.4},
      extra: (t, f) => { sweptDormer(t, f, 2.72, 9.75); puiPosts(t, f, [[0.3, 0.24], [1.6, 0.24]], 1.95, 4.7, C.stone, 0.15); longBand(t, f, 0.14, 1.76, 4.7, 4.86, 0.2, C.stone); longBand(t, f, 0.08, 1.82, 4.86, 5.0, 0.36, C.stone); longBand(t, f, 0, f.len, 2.4, 2.52, 0.08, C.hard); stoop(t, f.f, {t0: 0.25, t1: 1.75, top: 1.85, depth: 1.05, flights: [{t: 1.75, dir: 1, n: 6}], stone: C.hard, rail: C.iron}); }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
