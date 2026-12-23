import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, pair, windowKinds} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, puiPosts, type RowSource} from './canal-house';
import source from './prinsengracht-499-footprints.json';

/**
 * Prinsengracht 499, a small black neck gable with a horse in its round head, the gate of an alley on its left inside the same outline.
 * Heights off the car on the other quay (TMX7316010203-002978_pano_0004_000119, 20 February 2023), places off the boat of 13 March 2017,
 * door and cellar off the street car of February 2023.
 */
const C = {black: 'bronze', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), at = (s: number, w: number, y: [number, number], o: Win['o']): Win => ({s, w, y, o});

export function buildPrinsengracht499(_w: number, _d: number, b: BuildingTools) {
  // the alley is left out of the outline: the house starts `g0` further on, over its whole depth
  const row = source as unknown as RowSource, g0 = 1.12, f = line([-2.511 - 0.0574 * g0, -2.635 + 0.9983 * g0], [-2.817, 2.727]);
  const rings = [[[8.119 - 0.0574 * g0, -2.037 + 0.9983 * g0], f.A, [-2.817, 2.727], [7.771, 3.404]]];
  const c = [0.83, 2.12, 3.41], m = 2.12;
  canalRow(b, {...row, nativeRings: rings as number[][][]}, [{k: 0, tag: 'w03-273', at: f, wall: C.black, pui: [1.95, C.hard],
    wins: [...cells(c, 0.98, [pair(5.45, 7.2), pair(7.9, 9.4)], SASH(2, 2)), at(1.4, 1.95, [2.05, 4.75], SASH(4, 4)), at(3.58, 0.9, [1.9, 3.75], DOOR()), at(3.58, 0.9, [3.9, 4.7], SASH(1, 1)), at(0.83, 0.85, [0.45, 1.45], SASH(2, 1)), at(1.93, 0.85, [0.45, 1.45], SASH(2, 1))],
    shell: {ridge: 12.6, rear: 9.5, across: true, acrossOnFront: true},
    gable: {axis: m, neckHalf: 0.8, shoulderY: 10.0, footY: 9.9, clawTopY: 12.2, corniceY: 12.55, corniceH: 0.16, corniceHalf: 1.0, apexY: 13.35, crown: 'segment', hoist: 12.1,
      neck: {scroll: 0.3, wingTop: 0.17, ledge: true, lights: [{s: m, w: 0.95, y: [10.05, 11.25], depth: 0.06}]}},
    extra: (t, f) => {
      // the iron gate before the alley, the door between white posts, a ring in its light
      slab(t, f.f, -g0 / 2, 0.06, g0, 2.6, 0.03, C.iron, 0); for (let k = 0; k < 9; k++) slab(t, f.f, 0.08 - g0 + k * 0.12, 0.06, 0.03, 2.6 + (k % 2) * 0.12, 0.04, C.iron, 0.03); for (const y of [0.4, 1.4, 2.4]) slab(t, f.f, -g0 / 2, y, g0, 0.05, 0.05, C.iron, 0.03);
      puiPosts(t, f, [[2.98, 0.22], [4.13, 0.18]], 1.9, 4.75, C.stone, 0.14); longBand(t, f, 2.83, f.len, 4.75, 4.92, 0.18, C.stone); longBand(t, f, 2.76, f.len, 4.92, 5.08, 0.34, C.stone); ringSlab(t, f.f, 3.58, 4.3, 0.24, 0.3, 0.04, C.stone, -0.14);
      poly(t, f.f, m, 12.78, [[0.26, 0], [0.24, 0.18], [0.3, 0.36], [0.16, 0.34], [-0.2, 0.22], [-0.28, 0], [-0.16, 0], [-0.12, 0.1], [0.12, 0.1], [0.16, 0]], 0.05, C.iron, 0.16);
      longBand(t, f, 0, f.len, 1.85, 2.0, 0.08, C.hard); slab(t, f.f, 2.73, 3.6, 0.2, 0.42, 0.26, C.iron, 0); anchors(t, f, [[1.48, 7.6], [2.78, 7.6]], C.iron);
      stoop(t, f.f, {t0: 2.88, t1: 4.18, top: 1.8, depth: 1.05, flights: [{t: 2.88, dir: -1, n: 5}], stone: C.hard, rail: C.iron});
    }}], {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
