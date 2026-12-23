import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {urn} from './canal-front-kit';
import {canalRow, clawLeaves, doorSteps, leafDoor, ovalLight, photoGrid, puiPosts, rowParts, weldCorners, type CanalHouse, type HouseGable, type RowSource} from './canal-house';
import source from './keizersgracht-778-788-footprints.json';

/**
 * Keizersgracht 778 to 788, a row of neck gables with leafy claws. 778 to 786 are five houses of one design, told apart by their brick, their foot and
 * their door; 788 is a narrower relation with two oval lights and a curved head. 780 keeps its high stoop and curved doorcase. Heights and places off the
 * boat of 22 January 2021 (TMX7316010203-001974_pano_0000_001455 to _001460), raised 0.75 m to the pavement against the car across the water of 11 January
 * 2023 and the street cars of 2016 to 2023 (doors, feet, colours).
 */
const C = {brown: 'greyBrick', black: 'bronze', grey: 'red', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-343', raw = weldCorners(source as unknown as RowSource), R = raw.nativeRings, g = photoGrid(0, 0.75);
const P = [R[5][0], R[4][2], R[3][0], R[2][0], R[1][0], R[0][2], R[0][6]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));

/** One house of the five: its place in the row, outline, wall and foot, the side its door is on; `high` a stoop up to the first floor. */
type Twin = {i: number; k: number; wall: Col; foot: Col; door: 'left' | 'right'; high?: boolean; entablature?: boolean; panes: [number, number]; /** the middle bay's distance off the front's middle */ mid?: number};
const FIVE: Twin[] = [
  {i: 1, k: 4, wall: C.brown, foot: C.hard, door: 'right', entablature: true, panes: [1, 2], mid: 0.08},
  {i: 2, k: 3, wall: C.brown, foot: C.hard, door: 'left', entablature: true, panes: [1, 2], mid: -0.08},
  {i: 3, k: 2, wall: C.black, foot: C.stone, door: 'right', panes: [2, 2]},
  {i: 4, k: 1, wall: C.black, foot: C.hard, door: 'left', high: true, panes: [2, 2]},
  {i: 5, k: 0, wall: C.black, foot: C.hard, door: 'right', panes: [2, 2]},
];
const F0 = 3.2;

export function buildKeizersgracht778788(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap} = rowParts(g.y, C);
  FIVE.forEach((p, n) => {
    const F = AT[p.i], L = F.L, c = [1.2, L / 2 + (p.mid ?? 0.02), L - 1.15], w = 1.28, m = c[1], o = SASH(p.panes[0], p.panes[1], S), side = p.door === 'left' ? 0 : 2, d = c[side], rest = c.filter((_, i) => i !== side), outer = [c[0], c[2]];
    const gable: HouseGable = {axis: m, neckHalf: 1.2, shoulderY: g.y(14.95), footY: g.y(14.45), clawTopY: g.y(17.75), corniceY: g.y(17.95), corniceH: 0.28, corniceHalf: 1.48, apexY: g.y(18.95), crown: 'segment', hoist: g.y(17.6), neck: {scroll: 0.16, wingTop: 0.16, ledge: true, lights: [{s: m, w: 1.24, y: g.p(15.05, 16.3), cols: 1, rows: 1, depth: 0.06, sill: C.stone}]}};
    houses.push({k: p.k, tag, at: F, wall: p.wall, pui: [F0, p.foot],
      wins: [...cells(p.high ? rest : c, w, [[F0 + 0.3, 6.65]], SASH(p.wall === C.brown ? 1 : 2, 1, {...S, bars: [2.05]})), ...cells(c, w, [g.p(6.8, 9.15), g.p(9.85, 11.7)], o), ...cells(outer, w, [g.p(12.5, 14.0)], o), at(m, w, g.p(12.4, 14.0), o),
        ...(p.high ? [at(d, 1.15, [F0, 5.3], DOOR()), at(d, 1.15, [5.5, 6.75], SASH(1, 1, S)), at(d, 1.05, [0.15, 2.3], DOOR())] : [at(d, 1.05, [0.2, 2.5], DOOR())]), ...cells(rest, 1.15, [[0.85, 2.5]], SASH(2, 1, {...DF, bars: [0.8]}))],
      shell: {ridge: g.y(17.6), depth: [10.6, 11.2, 10.8, 11.0, 10.7][n]}, gable,
      extra: (t, f) => {
        sill(t, f, c, w, [6.8, 9.85]); sill(t, f, outer, w, [12.5]); sill(t, f, [m], w, [12.4]); for (const s of p.high ? rest : c) slab(t, f.f, s, F0 + 0.17, w + 0.14, 0.12, 0.12, C.stone, 0); clawLeaves(t, f, gable, 8, C.stone); for (const s of [0.24, 0.62, L - 0.62, L - 0.24]) urn(t, f.f, s, g.y(14.95), 0.62, C.stone, -0.18);
        cap(t, f, 0, L, F0 - 0.14); if (p.entablature) { longBand(t, f, 0, L, F0 - 0.42, F0 - 0.24, 0.1, C.hard); longBand(t, f, 0, L, F0 - 0.14, F0 + 0.04, 0.3, C.hard); for (const s of [0.25, 2.1, L - 2.1, L - 0.25]) slab(t, f.f, s, 0, 0.34, F0 - 0.42, 0.07, C.hard, 0); }
        if (!p.high) { leafDoor(t, f, d, 1.05, [0.2, 2.5], C.door, 0.22); for (const e of [-1, 1]) slab(t, f.f, d + e * 0.62, 0, 0.18, 2.6, 0.07, p.foot, 0); return; }
        // the curved white doorcase and its long stoop
        puiPosts(t, f, [[d - 0.82, 0.38], [d + 0.82, 0.38]], F0 - 0.05, 6.85, C.stone, 0.2); poly(t, f.f, d, 6.85, [[1.15, 0], [1.15, 0.2], [0.8, 0.26], [0.45, 0.52], [0, 0.62], [-0.45, 0.52], [-0.8, 0.26], [-1.15, 0.2], [-1.15, 0]], 0.36, C.stone, 0); slab(t, f.f, d, 5.3, 1.25, 0.2, 0.12, C.stone, 0); leafDoor(t, f, d, 1.15, [F0, 5.3], C.door, 0.22); doorSteps(t, f, d, 1.7, F0 - 0.05, 1, C);
      }});
  });
  { // ---- 788: narrower, two oval lights
    const F = AT[0], L = F.L, c = [1.05, 2.55, 4.05], w = 1.05, m = 2.55, D = 2.45;
    const gable: HouseGable = {axis: m, neckHalf: 1.18, shoulderY: g.y(14.55), footY: g.y(14.25), clawTopY: g.y(17.15), corniceY: g.y(17.3), corniceH: 0.26, corniceHalf: 1.42, apexY: g.y(18.2), crown: 'segment', hoist: g.y(16.8), neck: {scroll: 0.16, wingTop: 0.16, ledge: true, lights: [{s: m, w: 0.92, y: g.p(14.7, 15.75), cols: 1, rows: 1, depth: 0.06, sill: C.stone}]}};
    houses.push({k: 5, tag, at: F, wall: C.grey, pui: [2.95, C.stone],
      wins: [...cells(c, w, [g.p(6.6, 9.35), g.p(9.95, 11.9)], SASH(2, 2, S)), at(m, w, g.p(12.8, 14.15), SASH(1, 2, S)), ...cells(c.slice(1), w, [[3.6, 6.3]], SASH(1, 1, {...S, bars: [1.75]})), at(0.95, 1.05, [D, 5.05], DOOR()), at(0.95, 1.05, [5.2, 6.15], SASH(1, 1, S)), at(0.9, 1.0, [0.15, 1.9], DOOR()), ...cells(c.slice(1), 0.95, [[1.35, 2.6]], SASH(2, 1, DF))],
      shell: {ridge: g.y(16.9), depth: 11.7}, gable,
      extra: (t, f) => { sill(t, f, c, w, [6.6, 9.95]); sill(t, f, [m], w, [12.8]); for (const s of c.slice(1)) slab(t, f.f, s, 3.47, w + 0.14, 0.12, 0.12, C.stone, 0); clawLeaves(t, f, gable, 7, C.stone); for (const s of [0.95, 4.2]) ovalLight(t, f, s, g.y(13.15), C, 0.95); for (const s of [0.24, L - 0.24]) urn(t, f.f, s, g.y(14.55), 0.55, C.stone, -0.18); for (const e of [-1, 1]) slab(t, f.f, 0.95 + e * 0.62, D, 0.2, 3.85, 0.1, C.stone, 0); slab(t, f.f, 0.95, 6.3, 1.5, 0.14, 0.14, C.stone, 0); slab(t, f.f, 0.95, 5.05, 1.1, 0.15, 0.08, C.stone, 0); leafDoor(t, f, 0.95, 1.05, [D, 5.05], C.door, 0.22); doorSteps(t, f, 0.95, 1.2, D - 0.05, 1, C); cap(t, f, 1.7, L, 2.9); }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
