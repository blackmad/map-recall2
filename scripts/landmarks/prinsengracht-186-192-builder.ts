import type {BuildingTools} from './cultural-builders';
import {awning, poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, windowKinds} from './canal-monument-row-kit';
import {canalRow, photoGrid, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-186-192-footprints.json';

/**
 * Prinsengracht 192 down to 186 and round the corner to Rozengracht 1, opposite the Westermarkt: brick houses of the 1920s and 30s under
 * pointed gables, and the white house with the red wooden point. The canal fronts read off TMX7316010203-001979_pano_0001_000278 to 000280
 * (a boat, 25 January 2021, 21 m off): grid `u`, lifted onto the 3DBAG ridges; the Rozengracht side off TMX7316010203-001551_pano_0000_000789
 * (10 January 2020, 18 m off); the ground storeys off the street cars of 2020 to 2022.
 */
const C = {
  red: 'pink', brown: 'brick', cream: 'greyBrick', paint: 'red', blue: 'blue', hard: 'concrete',
  stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
type F = Parameters<typeof longBand>[1];
/** a pointed brick gable standing on the wall plane, its roof running back behind it, capped shoulders */
function point(t: BuildingTools, f: F, s: number, half: number, y0: number, apex: number, back: number, brick: Col) {
  poly(t, f.f, s, y0, [[-half, 0], [half, 0], [0.04, apex - y0], [-0.04, apex - y0]], 0.4, brick, -0.32);
  poly(t, f.f, s, y0, [[-half + 0.12, 0], [half - 0.12, 0], [0, apex - y0 - 0.2]], back, C.tile, -0.2 - back);
  for (const e of [-1, 1]) poly(t, f.f, s, y0, e > 0 ? [[half, 0], [half + 0.12, 0], [0, apex - y0 + 0.14], [0, apex - y0]] : [[-half, 0], [0, apex - y0], [0, apex - y0 + 0.14], [-half - 0.12, 0]], 0.47, C.tile, -0.34);
}

export function buildPrinsengracht186192(_w: number, _d: number, b: BuildingTools) {
  const u = photoGrid(0, 0.9), houses: CanalHouse[] = [];
  { // ---- 190-192: one red brick front with two points, triple windows, a concrete balcony each side, the garage and its blue doors
    const cols = [3.2, 9.15];
    houses.push({k: 3, tag: 'w01-93', at: line([7.53, 12.29], [8.24, 0.01]), wall: C.red, pui: [3.1, C.hard],
      wins: [...cells(cols, 2.75, [u.p(2.95, 5.1), u.p(6.3, 8.05), u.p(9.2, 10.95)], SASH(4, 1)), ...cells([0.72, 6.5, 11.4], 0.36, [u.p(3.95, 4.55)], SASH(1, 1)),
        retailBay(3.4, 2.9, [0.25, 2.95], {signs: {main: {y0: 3, y1: 3.3, outM: 0.1}}}), at(0.75, 0.8, [0.1, 2.3], DOOR()), at(5.5, 0.32, [0.95, 2.65], SASH(1, 1)), at(6.85, 0.36, [0.95, 2.65], SASH(1, 1)), at(9.35, 2.95, [0.12, 2.35], {...DOOR(), cols: 2}), at(9.35, 2.95, [2.45, 2.95], SASH(2, 1)), at(11.75, 0.75, [0.1, 2.3], DOOR())],
      shell: {ridge: 14.2, eaves: 13.1, run: 3, rear: 10},
      extra: (t, F) => {
        cols.forEach((s, i) => {
          point(t, F, s, 2.55 + i * 0.15, 13.0, i ? 18.0 : 17.5, 8, C.red); faceWindow(t, F, s, 13.15, 0.85, 1.25, 0.08, FD); slab(t, F.f, s + (i ? 0 : -0.1), 15.5, 0.24, 0.8, 0.04, C.frame, 0.08);
          // the concrete balcony, thinner towards its edge, and its iron rail
          slab(t, F.f, s, 3.5, 3.7, 0.2, 0.95, C.hard, 0); slab(t, F.f, s, 3.35, 3.5, 0.15, 0.5, C.hard, 0); windowRail(t, F, s, 3.65, 3.72, 0.95, C.iron, {out: 0.88, bars: 18});
          for (const e of [-1, 1]) for (let k = 1; k < 5; k++) slab(t, F.f, s + e * 1.8, 3.72, 0.022, 0.95, 0.022, C.iron, 0.18 * k);
          longBand(t, F, s - 1.55, s + 1.55, u.y(5.1) + 0.05, u.y(5.1) + 0.2, 0.06, C.brown);
        });
        for (const s of [0.45, 6.18, 11.85]) { slab(t, F.f, s, 13.05, 0.85, 0.24, 0.3, C.stone, -0.1); }
        for (const s of [0.18, 6.2, 12.15]) slab(t, F.f, s, 3.2, 0.09, 9.8, 0.09, C.hard, 0);
        for (const e of [-1, 1]) for (const y of [0.35, 1.35]) slab(t, F.f, 9.35 + e * 0.73, y, 1.1, 0.85, 0.04, C.blue, -0.16);
      }});
  }
  { // ---- 188: 1930s bay of four-light windows with leaded tops, a brick point over it, the recessed stair side, a shop with a white lid
    const X = 2.45, rows = [u.p(3.5, 5.2), u.p(6.45, 8.25), u.p(9.5, 11.3)], w188: Win[] = rows.flatMap(([y0, y1]) => [at(X, 3.3, [y0, y0 + 1.05], SASH(4, 1)), at(X, 3.1, [y0 + 1.15, y1], SASH(8, 2, {bar: 0.03}))]);
    houses.push({k: 0, tag: 'w01-93', at: line([8.24, 0.01], [8.45, -5.15]), wall: C.red, pui: [3.45, C.stone],
      wins: [...w188, at(0.7, 0.85, [0.1, 2.35], DOOR()), retailBay(2.75, 3.0, [0.35, 2.75], {signs: {main: {y0: 2.88, y1: 3.28, outM: 0.1}}})],
      shell: {ridge: 13.35, eaves: 12.95, run: 3, rear: 12.9},
      extra: (t, F) => {
        for (const [y0] of rows) { slab(t, F.f, X, y0 - 0.2, 3.62, 0.16, 0.32, C.frame, 0); slab(t, F.f, X, y0 + 1.03, 3.62, 0.13, 0.32, C.frame, 0); for (const e of [-1, 1]) slab(t, F.f, X + e * 1.74, y0 - 0.04, 0.12, 1.08, 0.3, C.frame, 0); }
        point(t, F, X, 1.85, 12.9, 16.05, 5, C.red); faceWindow(t, F, X, 13.05, 0.72, 1.05, 0.08, FD);
        slab(t, F.f, 2.35, 3.42, 3.75, 0.2, 0.42, C.stone, 0); longBand(t, F, 0.3, 4.4, 2.85, 3.42, 0.08, C.dark);
        // the roof terrace's rail and the wall lamp
        for (let k = 0; k <= 5; k++) slab(t, F.f, 4.4 + k * 0.14, 13.0, 0.04, 0.95, 0.04, C.stone, -0.25); slab(t, F.f, 4.75, 13.9, 0.8, 0.06, 0.06, C.stone, -0.26); slab(t, F.f, 4.72, 2.4, 0.22, 0.5, 0.3, C.iron, 0); slab(t, F.f, 4.55, 0.06, 0.09, 12.6, 0.09, C.hard, 0);
      }});
  }
  { // ---- 186: brown brick under a tall point with corbelled shoulders, the glazed oriel, the brick balcony over the restaurant's corner
    const lights: [number, number][] = [[2.3, 0.52], [3.25, 0.52], [4.2, 0.52]];
    houses.push({k: 2, tag: 'w01-93', at: line([8.55, -5.24], [8.78, -11.36]), wall: C.brown, pui: [3.4, C.hard],
      wins: [...cells([1.75, 4.62], 1.12, [u.p(6.95, 8.65), u.p(9.95, 11.6)], SASH(1, 2)), at(4.6, 1.1, u.p(4.15, 5.7), SASH(2, 2)), at(2.15, 0.45, u.p(4.6, 5.35), SASH(1, 1)), at(0.7, 0.85, [0.1, 2.3], DOOR()), retailBay(3.75, 3.5, [0.95, 3.1], {signs: {main: {y0: 3.74, y1: 3.94, outM: 0.86}}})],
      shell: {across: true, acrossOnFront: true, eaves: 13.0, ridge: 18.2, rear: 12},
      gable: {axis: 3.06, neckHalf: 1, shoulderY: 15.0, footY: 12.75, clawTopY: 18, corniceY: 18, corniceH: 0.1, corniceHalf: 0.6, apexY: 19.2, crown: 'triangle', step: {swept: true, steps: [[3.03, 15.0], [2.75, 15.05], [0.04, 19.2]], lights: lights.map(([s, w]) => ({s, w, y: [14.0, 14.85]}))}},
      extra: (t, F) => {
        faceWindow(t, F, 3.06, 16.7, 0.45, 0.6, 0, FD); for (const s of [0.32, F.len - 0.32]) for (let k = 0; k < 3; k++) slab(t, F.f, s, 14.1 + k * 0.32, 0.6, 0.32, 0.1 + 0.1 * k, C.brown, 0);
        // the oriel: a brick foot, white posts with glass between, a flat lid
        const s = 0.85, y = 5.05; slab(t, F.f, s, 4.0, 1.0, 1.0, 0.6, C.brown, 0); slab(t, F.f, s, y - 0.08, 1.3, 0.14, 0.72, C.frame, 0); slab(t, F.f, s, y + 0.06, 0.98, 1.4, 0.52, C.dark, 0); for (const e of [-1, 0, 1]) slab(t, F.f, s + e * 0.5, y + 0.06, 0.1, 1.4, 0.58, C.frame, 0); slab(t, F.f, s, y + 1.45, 1.35, 0.14, 0.74, C.frame, 0);
        slab(t, F.f, 3.95, 3.95, 4.3, 0.95, 0.75, C.brown, 0); slab(t, F.f, 3.95, 3.72, 4.45, 0.24, 0.85, C.dark, 0); awning(t, F.f, 3.85, 3.16, 4.0, 0.6, 1.1, C.paint);
      }});
    // its Rozengracht side: tiled roof over a white gutter, the brick balcony and the long red awning, a second point at the far end
    const rows = [pair(7.8, 9.55), pair(10.85, 12.45)];
    houses.push({k: 2, tag: 'w01-93', at: line([7.5, -12.27], [-1.14, -8.92]), wall: C.brown, pui: [3.4, C.hard], shell: null,
      wins: [...cells([1.6], 1.1, rows, SASH(1, 2)), at(1.6, 1.1, [4.85, 6.4], SASH(2, 1)), ...cells([3.55], 0.4, [pair(5.4, 5.75), pair(8.5, 8.9), pair(11.45, 11.85)], SASH(1, 1)), ...cells([5.6], 0.92, [pair(4.85, 6.4), ...rows], SASH(1, 2)), ...cells([7.7], 1.75, rows, SASH(3, 1)), at(7.7, 1.3, [5.05, 6.4], SASH(1, 2)),
        retailBay(2.3, 2.6, [0.75, 2.75], {signs: {}}), at(4.65, 0.95, [0.1, 2.75], DOOR(2.1)), retailBay(6.7, 2.2, [0.75, 2.75], {signs: {}}), at(8.55, 0.8, [0.1, 2.5], DOOR())],
      extra: (t, F) => {
        longBand(t, F, 0, 6.45, 12.72, 13.0, 0.4, C.stone); point(t, F, 7.85, 1.35, 12.9, 17.4, 2.4, C.brown); faceWindow(t, F, 7.85, 14.2, 0.62, 0.85, 0.08, FD);
        for (const s of [4.0, 5.25]) { slab(t, F.f, s, 13.4, 0.95, 1.3, 1.5, C.brown, -1.35); faceWindow(t, F, s, 13.5, 0.62, 0.9, 0.15, FD); slab(t, F.f, s, 14.7, 1.15, 0.1, 1.9, C.dark, -1.6); }
        longBand(t, F, 0.1, 8.95, 3.85, 4.72, 0.75, C.brown); longBand(t, F, 0.05, 9.0, 3.62, 3.86, 0.85, C.dark); awning(t, F.f, 4.55, 2.92, 8.4, 0.75, 1.6, C.paint);
        slab(t, F.f, 6.5, 4.75, 0.09, 8.0, 0.09, C.hard, 0);
      }});
  }
  // ---- Rozengracht 1: the narrow white house, its red-boarded point, red doors behind little balconies, the black coffee-shop front of 2025
  const R1 = [pair(4.2, 5.85), pair(7.1, 8.55)];
  houses.push({k: 1, tag: 'w01-93', at: line([-1.2, -8.91], [-4.68, -7.52]), wall: C.cream, pui: [3.5, C.iron],
    wins: [...cells([1.05], 0.5, R1, SASH(1, 2)), ...cells([2.95], 0.5, R1, SASH(1, 2)), at(2.0, 1.1, [3.85, 5.85], SASH(2, 2, {frame: C.paint, depth: 0.13})), at(2.0, 1.1, [6.75, 8.55], SASH(2, 2, {frame: C.paint})), at(0.85, 0.75, [0.1, 2.3], DOOR()), retailBay(2.35, 1.9, [0.95, 2.82], {door: false, signs: {main: {y0: 3.02, y1: 3.45, outM: 0.1}}})],
    shell: {ridge: 12.1, eaves: 11.9, run: 3, rear: 11.7},
    extra: (t, F) => {
      const s = F.len / 2; poly(t, F.f, s, 10.05, [[-1.72, 0], [1.72, 0], [1.72, 0.25], [0.05, 2.4], [-0.05, 2.4], [-1.72, 0.25]], 0.24, C.paint, 0); slab(t, F.f, s, 12.4, 0.08, 1.0, 0.08, C.paint, 0.08);
      for (let k = 0; k < 13; k++) slab(t, F.f, 0.2 + k * 0.255, 9.93, 0.13, 0.14, 0.2, C.paint, 0); faceWindow(t, F, 2.0, 9.95, 0.75, 1.0, 0.24, FD);
      for (const y of [6.05, 8.75]) { longBand(t, F, 0.75, 3.25, y, y + 0.14, 0.05, C.brown); longBand(t, F, 1.25, 2.75, y + 0.14, y + 0.3, 0.05, C.brown); longBand(t, F, 1.75, 2.25, y + 0.3, y + 0.42, 0.05, C.brown); }
      slab(t, F.f, 2.0, 6.55, 1.5, 0.12, 0.45, C.paint, 0); windowRail(t, F, 2.0, 1.45, 6.67, 0.75, C.paint, {out: 0.38, bars: 11}); windowRail(t, F, 2.0, 1.15, 3.95, 0.75, C.paint, {bars: 8});
      longBand(t, F, 0, F.len, 2.86, 2.98, 0.22, C.iron); longBand(t, F, 0, F.len, 3.5, 3.62, 0.14, C.stone); puiPosts(t, F, [[0.2, 0.22], [1.3, 0.16], [F.len - 0.2, 0.22]], 0.06, 2.8, C.iron, 0.08);
    }});
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
