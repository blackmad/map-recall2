import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {anchors, canalRow, photoGrid, puiPosts, windowRail, type RowSource} from './canal-house';
import source from './prinsengracht-555-footprints.json';

/** Prinsengracht 555, between two passages: grey-brown brick of 1979, a tiled mansard with a double dormer. Read off TMX7316010203-001974_pano_0000_000911 (a boat, 22 January 2021, 25 m off), lifted 1.1 m; the ground storey off the street car of August 2016. */
const C = {brown: 'brick', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o']): Win => ({s, w, y, o});

export function buildPrinsengracht555(_w: number, _d: number, b: BuildingTools) {
  const g = photoGrid(0, 1.1);
  canalRow(b, source as unknown as RowSource, [{k: 0, tag: 'w02-275', at: line([-7.91, -2.63], [-8.27, 2.0]), wall: C.brown, pui: [3.45, C.brown],
    wins: [...cells([1.25, 3.4], 1.32, [g.p(5.9, 7.65), g.p(8.8, 10.4)], SASH(1, 2)), ...cells([0.8, 3.85], 0.72, [g.p(3.1, 4.7)], SASH(1, 2)), at(2.33, 1.72, g.p(2.55, 4.7), SASH(2, 1)), at(0.72, 0.9, [0.12, 2.6], DOOR()), at(0.72, 0.9, [2.72, 3.2], SASH(2, 1)), at(2.33, 1.75, [0.95, 3.2], SASH(1, 1)), at(3.92, 0.9, [0.12, 2.6], DOOR()), at(3.92, 0.9, [2.72, 3.2], SASH(2, 1))],
    shell: {ridge: 14.3, eaves: 12.75, run: 0.75, rear: 14.3}, cornice: {y: [12.0, 12.45, 12.75], proj: 0.32},
    extra: (t, F) => {
      longBand(t, F, 0, F.len, 3.28, 3.55, 0.16, C.stone); puiPosts(t, F, [[0.12, 0.18], [1.32, 0.18], [3.34, 0.18], [F.len - 0.12, 0.18]], 0.06, 3.28, C.stone, 0.06); slab(t, F.f, 2.33, 0.12, 1.75, 0.72, 0.05, C.hard, 0);
      windowRail(t, F, 2.33, 2.0, g.y(2.5), 0.95, C.iron, {out: 0.32, bars: 14}); slab(t, F.f, 2.33, g.y(5.75), 0.42, 0.42, 0.06, C.stone, 0); anchors(t, F, [[0.3, g.y(8.1)], [2.33, g.y(8.1)], [4.35, g.y(8.1)], [0.3, g.y(5.3)], [2.33, g.y(5.3)], [4.35, g.y(5.3)]], C.iron);
      slab(t, F.f, 2.33, 12.75, 2.1, 1.5, 1.7, C.stone, -1.75); for (const e of [-1, 1]) faceWindow(t, F, 2.33 + e * 0.52, 12.85, 0.85, 1.25, -0.05, FD); slab(t, F.f, 2.33, 14.25, 2.35, 0.24, 2.0, C.stone, -1.8); drawHoistBeam(t, F, 2.33, 14.6, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}});
    }}], {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
