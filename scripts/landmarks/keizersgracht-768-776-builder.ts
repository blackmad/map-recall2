import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {lumps} from './canal-front-kit';
import {anchors, canalRow, dome, leafDoor, paneKinds, photoGrid, rowParts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-768-776-footprints.json';

/**
 * Keizersgracht 768 to 776 by the Utrechtsestraat, five fronts of two windows: the low twins 776 (black) and 774 (brown) with corbels and a round zinc
 * dormer each, 772 and 770 under one plain lijst, 768 with ornamental anchors, corbels and a hoist through its lijst. Heights and places off the car across
 * the water of 11 January 2023 (TMX7316010203-002926_pano_0007_000043), lowered 0.25 m to the pavement; 768's upper storeys and all doors off the street
 * cars of 2021 to 2023.
 */
const C = {brown: 'greyBrick', black: 'bronze', red: 'red', white: 'pink', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', oak: 'ochre'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-343', raw = source as unknown as RowSource, R = raw.nativeRings, g = photoGrid(0, -0.25);
const P = [R[4][0], R[3][1], R[2][0], R[1][0], R[0][0], R[0][4]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));

export function buildKeizersgracht768776(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap} = rowParts(g.y, C);
  // ---- 776 and 774: the twins, mirrored
  for (const [i, k, wall, door] of [[0, 4, C.black, 0], [1, 3, C.brown, 1]] as [number, number, Col, number][]) {
    const F = AT[i], L = F.L, c = [0.98, L - 0.98], w = 1.14, m = L / 2, y: [number, number, number] = [g.y(11.3), g.y(12.05), g.y(12.5)], A = y[2], frame = i ? DF : S;
    houses.push({k, tag, at: F, wall, pui: [3.0, C.white],
      wins: [...cells(c, w, [g.p(6.15, 8.2), g.p(8.8, 10.85)], SASH(2, 1, {...frame, bars: [1.45]}), i ? 0 : 0.1), ...cells(c, w, [[3.05, 5.35]], SASH(2, 1, {...frame, bars: [1.8]}), i ? 0 : 0.1), at(c[door], 0.95, [0.1, 2.15], DOOR()), at(c[1 - door], 1.05, [0.55, 2.15], SASH(2, 1, DF))],
      shell: {ridge: A + 1.7, eaves: A - 0.05, run: 2.2, depth: 9.8}, cornice: {y, proj: 0.55, consoles: [0.2, m, L - 0.2]},
      extra: (t, f) => {
        sill(t, f, c, w, [6.15, 8.8]); for (const s of c) windowRail(t, f, s, w, g.y(6.2), 0.5, C.iron, {out: 0.08}); for (const s of [0.2, m, L - 0.2]) lumps(t, f.f, s, g.y(11.25), 0.06, [[0, 0, 0.14, 0.8, 1.5, 0.7]], C.stone); cap(t, f, 0, L, 2.9); leafDoor(t, f, c[door], 0.95, [0.1, 2.15], C.door, 0.22); slab(t, f.f, m, 2.0, 0.14, 0.4, 0.2, C.iron, 0.04);
        poly(t, f.f, m, A, [[0.68, 0], ...dome(0.68, 0.68, 10).map(([x, v]): P2 => [x, v + 0.72]), [-0.68, 0]], 1.5, C.stone, -1.5); poly(t, f.f, m, A + 0.12, [[0.46, 0], ...dome(0.46, 0.46, 10).map(([x, v]): P2 => [x, v + 0.6]), [-0.46, 0]], 0.05, C.glass, 0); slab(t, f.f, m, A + 0.12, 0.05, 1.05, 0.04, C.stone, 0.05); poly(t, f.f, m, A + 0.72, [...dome(0.82, 0.82, 12), ...dome(0.64, 0.64, 12).reverse()], 0.3, C.stone, -0.2);
      }});
  }
  // ---- 772 and 770: one plain lijst
  for (const [i, k, wall, w, door] of [[2, 2, C.red, 1.4, 0], [3, 1, C.brown, 1.28, 1]] as [number, number, Col, number, number][]) {
    const F = AT[i], L = F.L, c = [1.02, L - 1.02], y: [number, number, number] = [g.y(14.15), g.y(14.75), g.y(15.15)], o = i === 2 ? S : DF;
    houses.push({k, tag, at: F, wall, pui: [2.95, C.white],
      wins: [...cells(c, w, [g.p(6.4, 9.0), g.p(9.55, 11.4)], SASH(i === 2 ? 2 : 1, 1, {...o, bars: [1.2]})), ...cells(c, w, [g.p(12.0, 13.7)], SASH(i === 2 ? 4 : 2, i === 2 ? 3 : 1, {...o, bar: 0.04})), ...cells(c, w, [[3.0, 5.4]], SASH(i === 2 ? 2 : 1, 1, {...DF, bars: [1.55]})), at(c[door], 1.4, [0.15, 2.4], DOOR()), i === 3 ? retailBay(c[1 - door], 1.4, [0.55, 2.4], {signs: {}, door: false}) : at(c[1 - door], 1.4, [0.75, 2.4], SASH(2, 1, {...DF, bars: [1.1]}))],
      shell: {ridge: y[2] + 0.35, eaves: y[2] - 0.05, run: 1.2, depth: i === 2 ? 11.2 : 11.5}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        sill(t, f, c, w, [6.4, 9.55, 12.0]); cap(t, f, 0, L, 2.85); for (const e of [-1, 1]) leafDoor(t, f, c[door] + e * 0.33, 0.66, [0.15, 2.4], C.door, 0.12);
        if (i === 3) { letters(t, f.f, 'RESTAURANT', 1.0, 2.62, 0.02, 0.022, 0.02, C.iron); letters(t, f.f, 'BONJOUR', L / 2 + 0.1, 2.44, 0.02, 0.026, 0.02, C.iron); for (const e of [-1, 1]) for (const v of [0.45, 1.1]) lumps(t, f.f, c[1] + e * 0.33, v + 0.2, -0.08, [[0, 0, 0.16, 0.8, 1.2, 0.25]], C.hard); }
      }});
  }
  { // ---- 768: ornamental anchors and a hoist through the lijst
    const F = AT[4], L = F.L, c = [1.7, 3.7], w = 1.3, y: [number, number, number] = [14.1, 14.95, 15.35], A = y[2], m = L / 2 + 0.1;
    houses.push({k: 0, tag, at: F, wall: C.brown, pui: [2.1, C.white],
      wins: [...cells(c, w, [[2.3, 4.7], [5.7, 8.05], [8.95, 10.85], [11.85, 13.3]], SASH(2, 1, {...S, bars: [1.35]})), at(1.35, 0.85, [0.1, 1.75], DOOR()), ...cells([2.8, 4.2], 1.0, [[0.4, 1.65]], SASH(2, 1, DF))],
      shell: {ridge: A + 1.4, eaves: A - 0.05, run: 2.2, depth: 6.4}, cornice: {y, proj: 0.7, consoles: [0.35, m, L - 0.35]},
      extra: (t, f) => { for (const v of [5.7, 8.95, 11.85]) for (const s of c) slab(t, f.f, s, v - 0.13, w + 0.14, 0.12, 0.12, C.stone, 0); anchors(t, f, [0.55, 2.7, 4.8].flatMap(s => [5.2, 8.45, 11.3, 13.7].map((v): P2 => [s, v])), C.iron); for (const s of [0.35, m, L - 0.35]) lumps(t, f.f, s, 14.05, 0.06, [[0, 0, 0.16, 0.8, 1.6, 0.7]], C.stone); leafDoor(t, f, 1.35, 0.85, [0.1, 1.75], C.oak, 0.22); cap(t, f, 0, L, 2.0); poly(t, f.f, m, A, [[0.75, 0], [0, 0.4], [-0.75, 0]], 0.5, C.stone, -0.3); slab(t, f.f, m, A + 0.12, 0.16, 0.18, 1.1, C.iron, 0.15); longBand(t, f, 0, L, 13.6, 13.68, 0.04, C.hard); }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
