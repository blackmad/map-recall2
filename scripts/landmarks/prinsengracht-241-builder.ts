import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {canalRow, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-241-footprints.json';

/**
 * Prinsengracht 241: flats of 1968 (BAG) in yellow render on a grey stone foot, seven bays to the canal and five to the side street, grey panels
 * under the windows, blue ones between the topmost, a slate mansard with tall dormers. Canal front off the car on the other quay
 * (TMX7316010203-001543_pano_0000_001173, 8 January 2020) and the boat of 25 January 2021, side off 002950_pano_0000_000141 (30 January 2023).
 */
const C = {render: 'ochre', blue: 'pink', hard: 'concrete', frame: 'frame', dark: 'dark', tile: 'slate', rail: 'stone'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), W = 1.45, ROWS: [number, number][] = [[5.5, 7.35], [8.2, 9.95], [10.7, 12.45], [13.35, 15.05]];
const at = (s: number, w: number, y: [number, number], o: Win['o']): Win => ({s, w, y, o});

/** What both fronts share: panels, the rail across each window, bands and dormers. `blank` the stretch right of the last bay. */
function dress(t: BuildingTools, f: FR, c: number[]) {
  const edge = (s: number, w: number, y0: number, y1: number, col: Col, d = 0.05) => slab(t, f.f, s, y0, w, y1 - y0, d, col, 0);
  for (const s of c) {
    for (let k = 0; k < 4; k++) { edge(s, W + 0.02, k ? ROWS[k - 1][1] + 0.02 : 5.2, ROWS[k][0] - 0.02, C.hard); slab(t, f.f, s, ROWS[k][0] + 0.42, W - 0.12, 0.05, 0.05, C.rail, 0.02); }
    slab(t, f.f, s, 16.1, W + 0.1, 2.75, 1.3, C.rail, -1.25); faceWindow(t, f, s - 0.32, 16.25, 0.52, 2.35, 0.05, {frame: C.rail, dark: C.dark}); faceWindow(t, f, s + 0.36, 16.25, 0.44, 2.35, 0.05, {frame: C.rail, dark: C.dark}); slab(t, f.f, s, 17.4, W, 0.09, 0.06, C.rail, 0.13); slab(t, f.f, s, 18.85, W + 0.3, 0.12, 1.5, C.rail, -1.3);
  }
  const e = [0, ...c.flatMap(s => [s - W / 2 - 0.02, s + W / 2 + 0.02]), f.len]; for (let k = 0; k < e.length; k += 2) if (e[k + 1] - e[k] < 3) longBand(t, f, e[k], e[k + 1], 14.2, 15.1, 0.06, C.blue); else { longBand(t, f, e[k], e[k] + 1.0, 14.2, 15.1, 0.06, C.blue); longBand(t, f, e[k + 1] - 0.95, e[k + 1], 14.2, 15.1, 0.06, C.blue); }
  longBand(t, f, 0, f.len, 15.1, 15.75, 0.08, C.hard); longBand(t, f, 0, f.len, 15.75, 16.1, 0.28, C.hard); longBand(t, f, 0, f.len, 5.0, 5.18, 0.1, C.hard); longBand(t, f, 0, f.len, 2.35, 2.45, 0.05, C.hard);
}

export function buildPrinsengracht241(_w: number, _d: number, b: BuildingTools) {
  const c = [1.85, 4.35, 7.95, 10.5, 14.1, 17.75, 20.35], z = [2.05, 4.7, 7.2, 10.9, 13.4], w = SASH(2, 1, {edge: 0.09, bar: 0.08}), low = SASH(2, 1, {edge: 0.08});
  const houses: CanalHouse[] = [
    {k: 0, tag: 'w01-300', at: line([-2.96, -16.04], [-16.33, 7.57]), wall: C.render, pui: [5.1, C.hard],
      wins: [...cells(c, W, ROWS, w), ...cells(c.filter(s => s !== 14.1), W, [[3.0, 4.8]], w), ...cells(c.filter(s => s !== 14.1), W, [[1.15, 1.95]], low), at(14.1, W, [2.5, 4.8], SASH(2, 1, {edge: 0.1})), at(14.1, 1.3, [0.15, 2.3], DOOR())],
      shell: {ridge: 19.2, eaves: 16.1, run: 1.1, depth: 15.6, hip: {left: 0.5, right: 1.1}}, extra: (t, f) => dress(t, f, c)},
    {k: 0, tag: 'w02-209', at: line([-16.33, 7.57], [-3.09, 14.92]), wall: C.render, pui: [5.1, C.hard], shell: null,
      wins: [...cells(z, W, ROWS, w), ...cells(z, W, [[2.8, 4.6]], w), ...cells(z, 1.2, [[1.0, 1.7]], low)], extra: (t, f) => dress(t, f, z)},
  ];
  canalRow(b, source as unknown as RowSource, houses, {stone: C.rail, frame: C.frame, dark: C.dark, roof: C.tile});
}
