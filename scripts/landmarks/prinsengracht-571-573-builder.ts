import type {BuildingTools} from './cultural-builders';
import {ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, photoGrid, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-571-573-footprints.json';

/**
 * Prinsengracht 571 (1725, a neck gable between scrolls) and 573 (1937, a tall point with its chimney). Read off TMX7316010203-000205_pano_0000_001109
 * (a boat, 13 March 2017) and 001974_pano_0000_000919 (22 January 2021), 20 and 23 m off, both lifted 1.1 m onto the 3DBAG ridges; the
 * doors and stoop off the street cars of 2016 and 2023.
 */
const C = {brown: 'brick', plum: 'pink', cream: 'greyBrick', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07});
const at = (s: number, w: number, y: [number, number], o: Win['o']): Win => ({s, w, y, o});

export function buildPrinsengracht571573(_w: number, _d: number, b: BuildingTools) {
  const g = photoGrid(0, 1.1), houses: CanalHouse[] = [];
  houses.push({k: 1, tag: 'w02-273', at: line([-11.09, -9.2], [-11.5, -3.51]), wall: C.plum, pui: [5.0, C.cream],
    wins: [...cells([1.0, 2.75, 4.5], 1.3, [g.p(4.25, 6.4)], SASH(3, 4)), ...cells([0.95, 4.6], 0.85, [g.p(7.15, 8.65)], SASH(2, 4)), at(2.75, 1.32, g.p(7.1, 8.65), SASH(3, 4)), ...cells([0.82, 1.78], 0.82, [[1.75, 3.9]], DOOR()), ...cells([0.82, 1.78], 0.82, [[4.02, 4.5]], SASH(1, 1)), ...cells([3.2, 4.65], 1.05, [g.p(1.5, 3.35)], SASH(2, 4)), ...cells([3.2, 4.65], 0.95, [[0.25, 1.4]], SHOP(2))],
    shell: {ridge: 13.5, rear: 9.3},
    gable: {axis: 2.82, neckHalf: 1.38, shoulderY: 10.2, clawTopY: 13.4, corniceY: 13.45, corniceH: 0.24, corniceHalf: 1.6, apexY: 14.4, crown: 'segment', hoist: 13.1, neck: {scroll: 0.42, crownHalf: 1.0, shell: true, lights: [{s: 2.82, w: 0.85, y: [10.85, 12.05]}]}},
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 4.75, 5.05, 0.24, C.cream); longBand(t, F, 0, F.len, 1.5, 1.62, 0.07, C.hard); anchors(t, F, [[0.28, 9.4], [1.8, 9.4], [3.7, 9.4], [5.35, 9.4]], C.iron); slab(t, F.f, 2.45, 3.9, 0.24, 0.55, 0.3, C.iron, 0);
      stoop(t, F.f, {t0: 0.2, t1: 2.4, top: 1.68, depth: 1.15, flights: [{t: 2.4, dir: 1, n: 6}], stone: C.hard, rail: C.iron}); for (const s of [0.82, 1.78]) ringSlab(t, F.f, s, 4.26, 0.13, 0.18, 0.07, C.frame, -0.17, 10);
    }});
  const c = [1.17, 2.86, 4.52];
  houses.push({k: 0, tag: 'w02-273', at: line([-11.51, -3.42], [-11.74, 2.25]), wall: C.brown, pui: [3.6, C.stone],
    wins: [...cells(c, 1.25, [g.p(3.25, 5.4), g.p(6.3, 8.5), g.p(9.4, 11.6)], SASH(2, 2)), at(0.85, 1.1, [0.9, 3.15], SHOP(1)), at(2.12, 0.85, [0.2, 2.45], DOOR()), at(2.12, 0.85, [2.58, 3.15], SASH(1, 1)), at(3.35, 1.25, [0.9, 3.15], SHOP(1)), at(4.72, 0.85, [0.2, 2.45], DOOR()), at(4.72, 0.85, [2.58, 3.15], SASH(1, 1))],
    shell: {ridge: 17.8, rear: 9},
    gable: {axis: 2.84, neckHalf: 1, shoulderY: 14.4, footY: 13.5, clawTopY: 18, corniceY: 18, corniceH: 0.1, corniceHalf: 0.6, apexY: 19, crown: 'triangle', step: {swept: true, steps: [[2.8, 14.4], [2.62, 14.45], [0.56, 17.95], [0.5, 19.0]], lights: [{s: 2.86, w: 1.3, y: g.p(12.75, 14.15)}]}},
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 3.42, 3.68, 0.2, C.stone); puiPosts(t, F, [[0.15, 0.22], [1.55, 0.18], [2.68, 0.16], [4.12, 0.18], [F.len - 0.2, 0.3]], 0.35, 3.42, C.stone, 0.06); longBand(t, F, 0, F.len, 0.06, 0.4, 0.07, C.hard);
      for (const y of [g.y(3.35), g.y(6.4), g.y(9.5)]) for (const s of c) windowRail(t, F, s, 1.15, y, 0.4, C.iron, {out: 0.14, bars: 8}); windowRail(t, F, 2.86, 1.15, g.y(12.85), 0.4, C.iron, {out: 0.14, bars: 8});
      anchors(t, F, [[0.3, 6.0], [5.4, 6.0], [0.3, 9.2], [5.4, 9.2], [0.3, 12.3], [5.4, 12.3]], C.iron); slab(t, F.f, 2.84, 16.1, 0.14, 0.55, 0.14, C.stone, 0); slab(t, F.f, 2.84, 18.95, 1.2, 0.12, 0.6, C.hard, -0.52);
    }});
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
