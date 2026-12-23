import type {BuildingTools} from './cultural-builders';
import {poly, segBand, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {cartouche, lumps} from './canal-front-kit';
import {canalRow, casings, cityArms, lidDormer, onOnePlane, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-421-footprints.json';

/**
 * Singel 421, the black house of the university library: seven bays of tall crosses in white casings, the city's arms with their lions in a round pediment
 * that breaks the lijst, three small shields under the window below it, and a hoisting dormer on either side. Places and heights off the car of 13 January
 * 2023 across the tram tracks (TMX7316010203-002947_pano_0001_000141), lowered 0.55 m to the pavement; the door, behind the tram shelter there, off August 2020.
 */
const C = {wall: 'brick', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', gold: 'gold', red: 'red', hard: 'concrete', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), X = {frame: C.dark, edge: 0.05, bar: 0.06};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const tag = 'w02-232', g = photoGrid(0, -0.55), R = source.nativeRings;

export function buildSingel421(_w: number, _d: number, b: BuildingTools) {
  const A = line(R[0][4] as P2, R[0][5] as P2), L = A.L, m = L / 2, c = [-7.68, -5.12, -2.56, 0, 2.56, 5.12, 7.68].map(x => m + x), w = 1.46, y: P2 = g.p(13.4, 14.5), top = g.y(14.85);
  const tall = [...cells(c, w, [g.p(5.85, 9.35)], SASH(2, 4, X)), ...cells([...c.slice(0, 3), ...c.slice(4)], w, [g.p(1.25, 4.85)], SASH(2, 4, X))], upper = cells(c, w, [g.p(10.9, 12.8)], SASH(4, 4, {...X, bar: 0.035}));
  const house: CanalHouse = {k: 0, tag, at: A, wall: C.wall,
    wins: [...tall, ...upper, at(m, 1.36, [0.1, 2.85], DOOR()), at(m, 1.36, [2.98, 4.05], SASH(3, 2, X))],
    shell: {ridge: 17.6, eaves: top - 0.05, run: 3.2, depth: 12}, cornice: {y: [y[0], y[1], top], proj: 0.55, consoles: [0.3, 2.85, 5.5, L - 5.5, L - 2.85, L - 0.3]},
    extra: (t, f) => {
      casings(t, f, [...tall, ...upper], C.stone); sills(t, f, c, w + 0.1, [5.85, 10.9], C.stone); sills(t, f, [...c.slice(0, 3), ...c.slice(4)], w + 0.1, [1.25], C.stone);
      // the round pediment through the lijst, and the arms
      const r = 1.72, foot = g.y(13.55), spring = g.y(14.55), arc = (q: number): P2[] => Array.from({length: 13}, (_, i) => [q * Math.cos(Math.PI * i / 12), q * Math.sin(Math.PI * i / 12)]);
      poly(t, f.f, m, spring, [[r - 0.1, foot - spring], ...arc(r - 0.1), [-r + 0.1, foot - spring]], 1.3, C.stone, -0.7); poly(t, f.f, m, spring, [...arc(r), ...arc(r - 0.3).reverse()], 1.62, C.stone, -0.7);
      poly(t, f.f, m, spring, [[1.32, foot - spring + 0.06], ...arc(1.32), [-1.32, foot - spring + 0.06]], 0.04, C.wall, 0.6); slab(t, f.f, m, foot - 0.12, 2.8, 0.14, 0.95, C.stone, 0);
      cityArms(t, f, m, foot + 0.04, 2.05, 0.64, {red: C.red, pale: C.dark, white: C.stone, gold: C.gold});
      for (const [x, h] of [[-0.68, 0.72], [0, 0.95], [0.66, 0.72]]) { cartouche(t, f.f, m + x, g.y(10.2), h * 0.6, h, C.stone, 0, x ? C.gold : C.red); lumps(t, f.f, m + x, g.y(10.2) - h * 0.55, 0.02, [[0, 0, 0.09, 0.7, 1.3, 0.6]], C.gold); }
      for (const e of [-1, 1]) lidDormer(t, f, m + e * 5.18, top - 0.02, 1.5, 1.3, {stone: C.stone, fill: C.dark, dark: C.dark}, {beam: 1.0, foot: 0.32, bars: [1, 1]});
      for (const e of [-1, 1]) slab(t, f.f, m + e * (m - 0.35), top, 0.5, 2.1, 0.9, C.wall, -1.6);
      puiPosts(t, f, [[m - 0.96, 0.42], [m + 0.96, 0.42]], 0.04, 4.3, C.stone, 0.16); slab(t, f.f, m, 4.3, 2.5, 0.38, 0.2, C.stone, 0); slab(t, f.f, m, 4.68, 2.75, 0.12, 0.34, C.stone, 0); slab(t, f.f, m, 4.8, 3.0, 0.12, 0.48, C.stone, 0); longBand(t, f, 0, m - 1.25, 0, 0.35, 0.05, C.hard); longBand(t, f, m + 1.25, L, 0, 0.35, 0.05, C.hard);
      for (const s of [...c.slice(0, -1).map((v, i) => (v + c[i + 1]) / 2)]) for (const v of [5.1, 10.0]) slab(t, f.f, s, g.y(v), 0.05, 0.6, 0.05, C.dark, 0);
    }};
  canalRow(b, onOnePlane(source as unknown as RowSource, [{k: 0, at: A}]), [house], {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
