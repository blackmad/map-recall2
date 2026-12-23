import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {canalRow, leafDoor, photoGrid, plainFronts, puiPosts, rowParts, weldCorners, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-426-428-footprints.json';

/**
 * Singel 426 and 428 beside the Heiligeweg bridge. 428 of 1970, a frame of pale concrete posts and beams between two brick strips, its top cut off at a slant;
 * 426 dark brick under a carved white lijst, over the cream wooden front of a restaurant in a grey stone case. Read off the street cars of 13 May 2019
 * (TMX7316010203-001178_pano_0001_000113) and 20 January 2025 (b_20250120_0926_Track18_Sphere_00016), tops off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_001386), raised 0.2 m; the plastered side wall of 426 off the cars on the bridge (TMX7316010203-002045_pano_0001_001909). The street climbs to the bridge here, a metre over the ground the map gives.
 */
const C = {brick: 'greyBrick', dim: 'bronze', beton: 'pink', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', cream: 'ochre', plaster: 'red'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07, bar: 0.05}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = weldCorners(source as unknown as RowSource, 0.09), g = photoGrid(0, 0.2), tag = 'w02-50';
const LEFT = line([12.32, 4.02], [8.34, -0.63]), RIGHT = line([8.34, -0.63], [4.34, -5.71]), SIDE = line([4.34, -5.71], [-11.03, 2.06]), raw = plainFronts(src, [{k: 1, at: LEFT}, {k: 0, at: RIGHT}, {k: 0, at: SIDE}], 0.5);

export function buildSingel426428(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(g.y, C);
  { // ---- 428: posts and beams of concrete
    const F = LEFT, L = F.L, c = [1.38, 3.02, 4.66], w = 1.16, posts = [0.62, 2.2, 3.84, 5.42], floors: P2[] = [[5.0, 6.75], [7.45, 9.1], [9.85, 11.5], [12.25, 13.9]], T = 15.8, top = 17.85;
    houses.push({k: 1, tag, at: F, wall: C.brick,
      wins: [at(c[0], w, [1.15, 4.15], SASH(1, 2, DF)), at(c[1], w, [0.12, 4.15], SASH(2, 1, {...DF, bars: [2.3]})), at(c[2], w, [0.12, 4.15], DOOR()), ...cells(c, w, floors, SASH(1, 1, {...DF, bars: [0.55]}))],
      shell: {ridge: T + 0.02, eaves: T, run: 2.5, depth: 9.5},
      extra: (t, f) => {
        for (const s of posts) slab(t, f.f, s, 0, 0.36, 14.75, 0.2, C.beton, 0); for (const s of [2.02, 2.38, 3.66, 4.02]) for (const [u, v] of floors) slab(t, f.f, s, u + 0.25, 0.09, v - u - 0.5, 0.3, C.dark, 0.02);
        for (const [u, v] of [[4.3, 4.92], [6.83, 7.37], [9.18, 9.77], [11.58, 12.17], [13.98, 14.75]] as P2[]) longBand(t, f, 0.44, 5.6, u, v, 0.14, C.beton); for (const s of posts.slice(1, 3)) slab(t, f.f, s, 3.75, 0.56, 0.5, 0.3, C.beton, 0);
        // the top storey's wall rises past the roof and falls away to the right
        poly(t, f.f, 0, 0, [[0.05, T - 0.1], [L - 0.05, T - 0.1], [L - 0.05, T + 0.05], [4.75, T + 0.12], [3.45, top], [0.05, top]], 3.2, C.beton, -3.16); slab(t, f.f, 1.38, 14.95, 1.2, 1.7, 0.05, C.glass, 0.16); for (const e of [-0.6, 0.6]) slab(t, f.f, 1.38 + e, 14.9, 0.08, 1.8, 0.13, C.dark, 0.13); for (const v of [14.9, 16.62]) slab(t, f.f, 1.38, v, 1.28, 0.08, 0.13, C.dark, 0.13); slab(t, f.f, 3.02, 14.75, 5.16, T - 14.9, 0.12, C.beton, 0);
        slab(t, f.f, c[2], 0.14, w - 0.1, 2.2, 0.04, C.iron, -0.12); slab(t, f.f, L - 0.55, 0, 0.75, 1.15, 0.5, C.beton, 0);
      }});
  }
  { // ---- 426: a restaurant's wooden front
    const F = RIGHT, L = F.L, c = [1.35, 3.18, 4.98], w = 1.22, y: [number, number, number] = [13.45, 14.95, 15.35], m = 2.62, W = 4.3, l = m - W / 2, r = m + W / 2;
    houses.push({k: 0, tag, at: F, wall: C.dim, pui: [6.15, C.hard],
      wins: [retailBay(m, W, [0.2, 3.15], {signs: {main: {y0: 3.26, y1: 3.6, outM: 0.14}}}), at(5.42, 0.82, [0.5, 2.75], DOOR()), at(5.42, 0.82, [2.88, 3.2], SASH(1, 1, DF)), at(L / 2, 5.1, [3.72, 5.2], SASH(1, 1, {frame: C.cream, edge: 0.1})), ...cells(c, w, [[6.6, 8.3]], SASH(2, 1, {...S, bars: [1.25]}), 0.05), ...cells(c, w, [[9.0, 10.8]], SASH(2, 1, {...S, bars: [1.3]}), 0.05), ...cells(c, w, [[11.5, 12.85]], SASH(2, 1, S))],
      shell: {ridge: 16.1, eaves: y[2] - 0.05, run: 2.2, depth: 7.9, rear: 12.35}, cornice: {y, proj: 0.6, dentils: 0.3, consoles: [0.3, 0.5, 2.0, 2.2, 3.95, 4.15, L - 0.5, L - 0.3]},
      extra: (t, f) => {
        sill(t, f, c, w, [6.38, 8.8, 11.3]); for (const [s, v] of c.flatMap(s => [[s, 6.68], [s, 9.08]] as P2[])) windowRail(t, f, s, 1.05, v, 0.36, C.iron, {out: 0.08, bars: 8}); longBand(t, f, 0.5, L - 0.5, 13.65, 14.5, 0.1, C.stone); slab(t, f.f, 3.3, y[2] - 0.4, 0.45, 0.95, 0.8, C.stone, -0.1);
        const wood = (s: number, u: number, v: number, q: number, o: number) => slab(t, f.f, s, u, q, v - u, o, C.cream, 0); for (const s of [l - 0.06, 1.72, 3.5, r + 0.06]) wood(s, 0.2, 3.2, 0.13, 0.12); wood((1.72 + 3.5) / 2, 0.2, 0.75, 1.65, 0.07); wood(2.61, 0.75, 3.15, 0.09, 0.07); wood((1.72 + 3.5) / 2, 2.35, 2.45, 1.65, 0.07); for (const [u, v] of [[l, 1.65], [3.57, r]] as P2[]) { slab(t, f.f, (u + v) / 2, 0, v - u, 1.05, 0.05, C.dark, 0); wood((u + v) / 2, 1.05, 1.15, v - u, 0.1); }
        for (const s of [0.76, 1.42, 1.72, 3.08, 3.4, 4.72, 5.02, L - 0.76]) wood(s, 3.72, 5.2, 0.13, 0.1); longBand(t, f, 0.6, L - 0.6, 4.78, 4.86, 0.09, C.cream); longBand(t, f, 0.5, L - 0.5, 3.2, 3.68, 0.13, C.cream); longBand(t, f, 0.45, L - 0.45, 5.24, 5.5, 0.16, C.cream); longBand(t, f, 0.3, L - 0.3, 5.5, 5.72, 0.75, C.cream);
        puiPosts(t, f, [[0.2, 0.36], [L - 0.2, 0.36]], 0, 5.75, C.hard, 0.2); longBand(t, f, 0, L, 5.8, 6.15, 0.22, C.hard); for (const s of [0.22, L - 0.22]) slab(t, f.f, s, 6.15, 0.42, 0.34, 0.3, C.hard, 0); leafDoor(t, f, 5.42, 0.82, [0.5, 2.75], C.door, 0.2); for (const [h, o] of [[0, 0.7], [0.22, 0.42]] as P2[]) slab(t, f.f, 5.4, h, 1.2, 0.22, o, C.hard, 0);
      }});
  }
  { // ---- 426 on the bridge: plaster, a few windows, long wall anchors
    const c = [5.5, 8.25, 10.5], w = 1.05, blind: P2 = [3.6, 5.45], bar = (s: number, y: number, lean: -1 | 0 | 1): [number, number, -1 | 0 | 1] => [s, y, lean];
    const irons = [...[1.6, 3.9, 7.4, 9.9].map(s => bar(s, 3.0, -1)), ...[1.6, 3.9, 7.6, 9.3, 10.9].map(s => bar(s, 6.3, 1)), ...[0.55, 3.5, 7.35, 9.1].map(s => bar(s, 9.0, -1)), ...[0.75, 2.1, 3.5, 9.0, 9.9].map(s => bar(s, 11.7, 0)), ...[0.75, 2.1, 4.05].map(s => bar(s, 13.8, 1)), ...[1.4, 2.85, 5.8].map(s => bar(s, 13.8, 0))];
    houses.push({k: 0, tag: 'w01-334', at: SIDE, wall: C.plaster, shell: null,
      wins: [...cells(c.slice(0, 2), w, [blind, [6.8, 8.5], [9.6, 11.05]], SASH(2, 1, {...DF, bars: [1.1]})), at(c[2], w, [6.8, 8.5], SASH(2, 1, {...DF, bars: [1.1]})), at(c[2], w, [9.9, 11.3], SASH(2, 1, {...DF, bars: [0.8]})), ...[[7.85, 8.25], [10.7, 11.1]].map(y => at(7.0, 0.36, y as P2, SASH(1, 1, {frame: C.dark, edge: 0.05})))],
      extra: (t, f) => {
        slab(t, f.f, c[2], blind[0], w, 1.95, 0.05, C.stone, 0); for (const s of c) for (const y of [3.5, 6.7]) slab(t, f.f, s, y, w + 0.2, 0.1, 0.12, C.stone, 0); longBand(t, f, 0.05, 7.8, 15.36, 15.5, 0.14, C.hard);
        // behind the tall front part: a white eave and a low glazed attic
        longBand(t, f, 8, f.len - 0.2, 12.3, 12.6, 0.25, C.stone); slab(t, f.f, 12.2, 12.2, 7.6, 1.8, 3.6, C.stone, -4); for (let k = 0; k < 8; k++) if (k !== 3) slab(t, f.f, 8.95 + k * 0.93, 13.05, 0.72, 0.62, 0.05, C.glass, -0.4); slab(t, f.f, 11.7, 12.2, 0.8, 2.6, 0.7, C.brick, -1);
        for (const [s, y, e] of irons) poly(t, f.f, s, y, e ? [[-0.3 * e - 0.03, -0.35], [-0.3 * e + 0.03, -0.35], [0.3 * e + 0.03, 0.35], [0.3 * e - 0.03, 0.35]] : [[-0.03, -0.35], [0.03, -0.35], [0.03, 0.35], [-0.03, 0.35]], 0.05, C.iron, 0.01);
        slab(t, f.f, 7.75, 1.5, 0.65, 0.42, 0.05, C.dark, 0); for (const s of [6.95, 9.5]) { slab(t, f.f, s, 3.75, 0.05, 0.05, 0.5, C.iron, 0); slab(t, f.f, s, 3.8, 0.28, 0.5, 0.28, C.iron, 0.3); }
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
