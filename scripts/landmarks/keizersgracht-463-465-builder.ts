import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab, type Frame} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, retailBay, type Win} from './hand-block-kit';
import {along, cells, line} from './canal-monument-row-kit';
import {festoon, lumps, stoop} from './canal-front-kit';
import {canalRow, paneKinds, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-463-465-footprints.json';

/**
 * Keizersgracht 463 and 465, seen from the canal left to right: a black house of small panes under a tall hollow lijst, festoons over its ground-floor
 * windows; and a neck gable under a broad arched head with garlands round its hoist, over a white shop front of two storeys with a red awning. Places
 * and heights off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000124, 000125); doors off the street car of March 2023. The cafe behind
 * 465 is plain glass and its awning carries no name.
 */
const C = {black: 'bronze', brown: 'brick', awning: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-223', g = photoGrid(0, 0.15);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const A463 = line([-4.572, 0.026], [-0.964, 3.422]), A465 = line([-0.964, 3.422], [2.646, 6.819]);

export function buildKeizersgracht463465(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 463
    const c = [0.93, 2.5, 4.06], w = 1.22, L = A463.L, D = 4.06, y: [number, number, number] = [g.y(15.15), g.y(16.65), g.y(17.25)], S = {edge: 0.09, bar: 0.04};
    houses.push({k: 0, tag, at: A463, wall: C.black, pui: [1.28, C.hard],
      wins: [...cells(c, w, [g.p(4.2, 6.3), g.p(7.1, 9.25), g.p(10.05, 12.25)], SASH(3, 4, S)), ...cells([c[0], c[2]], w, [g.p(13.1, 14.4)], SASH(3, 2, S)), at(c[1], w, g.p(12.95, 14.4), SASH(3, 2, S)), ...cells(c.slice(0, 2), w, [[1.65, 3.75]], SASH(3, 4, S)), at(D, 0.98, [1.35, 3.5], DOOR()), at(D, 0.98, [3.72, 4.18], SASH(2, 1, E)), ...cells(c.slice(0, 2), 1.1, [[0.25, 1.05]], SASH(4, 1, DF))],
      shell: {ridge: 17.5, eaves: y[2] - 0.05, run: 3, depth: 11.6}, cornice: {y, proj: 0.6},
      extra: (t, f) => {
        for (const [h, d] of [[15.15, 0.14], [15.4, 0.1], [16.2, 0.2], [16.45, 0.34]]) longBand(t, f, 0.02, L - 0.02, g.y(h), g.y(h) + 0.2, d, C.stone); for (const s of [0.17, L - 0.17]) { slab(t, f.f, s, g.y(15.3), 0.3, 1.35, 0.24, C.stone, 0); slab(t, f.f, s, g.y(16.0), 0.34, 0.65, 0.46, C.stone, 0); lumps(t, f.f, s, g.y(15.95), 0.3, [[0, 0, 0.16, 1, 1.2, 1], [0, -0.45, 0.13, 1, 1.4, 0.7]], C.stone); } ringSlab(t, f.f, 2.5, g.y(15.9), 0.14, 0.2, 0.05, C.stone, 0.06, 14);
        slab(t, f.f, 2.15, y[2], 0.55, 0.75, 1.0, C.stone, -0.55); slab(t, f.f, 2.15, y[2] + 0.75, 0.75, 0.12, 1.2, C.stone, -0.62);
        sills(t, f, c, w, [4.2, 7.1, 10.05], C.stone); sills(t, f, [c[0], c[2]], w, [13.1], C.stone); sills(t, f, [c[1]], w, [12.95], C.stone); for (const s of [0.13, 1.71, 3.28, L - 0.13]) for (const h of [6.55, 9.45, 12.45, 14.6]) slab(t, f.f, s, g.y(h), 0.05, 0.55, 0.05, C.dark, 0);
        for (const s of c.slice(0, 2)) { slab(t, f.f, s, 3.82, w + 0.06, 0.38, 0.05, C.stone, 0); festoon(t, f.f, s - 0.42, s + 0.42, 4.1, 0.16, C.stone, 0.05); slab(t, f.f, s, 1.5, w + 0.14, 0.13, 0.12, C.hard, 0); }
        for (const e of [-1, 1]) slab(t, f.f, D + e * 0.6, 1.3, 0.2, 2.95, 0.12, C.stone, 0); slab(t, f.f, D, 4.22, 1.42, 0.1, 0.2, C.stone, 0); for (const q of [-0.23, 0.23]) ringSlab(t, f.f, D + q, 3.95, 0.14, 0.18, 0.04, C.stone, -0.12, 14);
        stoop(t, f.f, {t0: 3.2, t1: L, top: 1.25, depth: 1.1, flights: [{t: 3.2, dir: -1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 465
    const L = A465.L, m = 2.45, S = [0.83, 4.12], foot = g.y(12.98), T = g.y(6.0);
    houses.push({k: 1, tag, at: A465, wall: C.brown, pui: [T, C.stone],
      wins: [...cells(S, 0.76, [g.p(7.2, 9.25), g.p(10.15, 12.1)], SASH(1, 2, E)), ...cells([m], 1.42, [g.p(7.2, 9.25), g.p(10.05, 12.1)], SASH(2, 2, E)), at(0.7, 0.72, g.p(4.35, 5.85), SASH(2, 2, DF)), at(2.35, 1.42, g.p(4.35, 5.85), SASH(4, 2, DF)), at(3.97, 1.35, g.p(4.35, 5.85), SASH(4, 2, DF)), at(0.7, 0.95, [1.35, 4.1], DOOR()), retailBay(3.12, 2.96, [2.0, 3.95], {signs: {main: {y0: T + 0.01, y1: T + 0.21, outM: 0.17}}, door: false}), at(2.35, 1.42, [0.3, 1.7], SASH(2, 1, DF)), at(3.97, 1.2, [0.12, 1.7], SASH(2, 1, DF))],
      shell: {ridge: 17.2, depth: 12.0}, gable: {axis: m, neckHalf: 1.3, shoulderY: g.y(13.2), footY: foot, clawTopY: g.y(15.2), corniceY: g.y(17.4), corniceH: 0.22, corniceHalf: 1.5, apexY: g.y(18.5), crown: 'segment', hoist: g.y(16.45), neck: {scroll: 0.3, wingTop: 0.16, ledge: true, lights: [{s: m, w: 1.32, y: g.p(13.1, 14.35), cols: 2, rows: 1, depth: 0.06, sill: C.stone}, {s: m, w: 0.72, y: g.p(15.1, 15.95), depth: 0.06}]}},
      extra: (t, f) => {
        const drop = (s: number, y0: number, n: number) => lumps(t, f.f, s, y0, 0.06, Array.from({length: n}, (_, i): [number, number, number, number, number, number] => [i % 2 ? 0.03 : -0.03, -i * 0.17, 0.085, 1, 1.2, 0.7]), C.stone); for (const e of [-1, 1]) { drop(m + e * 0.78, g.y(17.0), 9); lumps(t, f.f, m, g.y(17.05), 0.06, [[e * 0.6, 0, 0.09, 1.3, 1, 0.7], [e * 0.42, 0.06, 0.09, 1.3, 1, 0.7]], C.stone); }
        for (const [s, w, y0] of [[S[0], 0.4, 6.95], [m, 0.56, 6.95], [S[1], 0.4, 6.95], [S[0], 0.4, 9.98], [S[1], 0.4, 9.98], [S[0], 0.4, 12.9], [m, 0.56, 12.85], [S[1], 0.4, 12.9]]) festoon(t, f.f, s - w, s + w, g.y(y0) - 0.06, 0.2, C.stone, 0.03);
        for (const h of [7.1, 10.15]) for (const s of [...S, m]) slab(t, f.f, s, g.y(h) - 0.1, s === m ? 1.56 : 0.9, 0.12, 0.12, C.stone, 0); for (const s of [0.24, 1.55, 3.42, L - 0.2]) for (const h of [9.3, 12.2]) slab(t, f.f, s, g.y(h), 0.05, 0.55, 0.05, C.dark, 0);
        longBand(t, f, 0, L, T, T + 0.22, 0.16, C.stone); longBand(t, f, 0, L, T + 0.22, T + 0.42, 0.38, C.stone); puiPosts(t, f, [[0.14, 0.24], [1.42, 0.24], [3.18, 0.16], [L - 0.12, 0.22]], 0.05, T - 0.05, C.stone, 0.12); longBand(t, f, 1.5, L, 1.75, 1.93, 0.16, C.stone);
        const A = along(A465, 1.5), side: Frame = {origin: A as P2, tangent: [-f.f.n[0], -f.f.n[1]], n: [f.f.tangent[0], f.f.tangent[1]]}; poly(t, side, 0, 0, [[0.05, 4.4], [-1.25, 3.5], [-1.25, 3.2], [-1.2, 3.2], [-1.2, 3.42], [0.05, 4.25]], 3.42, C.awning, 0); longBand(t, f, 1.5, L, 4.18, 4.42, 0.14, C.awning);
        for (const [s, l] of [[2.35, 1.4], [3.97, 1.3]]) { slab(t, f.f, s, 1.93, l, 0.16, 0.3, C.hard, 0); lumps(t, f.f, s, 2.16, 0.18, [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((q, i): [number, number, number, number, number, number] => [q, 0.02 * (i % 2), 0.11, 1.1, 0.9, 0.9]), C.awning); }
        stoop(t, f.f, {t0: 0, t1: 1.45, top: 1.25, depth: 1.1, flights: [{t: 1.45, dir: 1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
