import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {urn} from './canal-front-kit';
import {anchors, canalRow, dome, doorSteps, leafDoor, ovalLight, photoGrid, rowParts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-699-705-footprints.json';

/**
 * Keizersgracht 699 to 705, four fronts beside the corner of the Reguliersgracht. 699 a brown neck gable with white wings and two oval lights; 701 on a
 * grey stone foot, with a balustrade and a round dormer; 703 small panes over F. Vork's greengrocery and its striped awning; 705 near black with
 * round-headed windows under a steep slate roof. Upper storeys off the car across the water of 15 March 2021 (TMX7316010203-002040_pano_0001_002487),
 * raised 0.5 m to the pavement; the ground storeys and doors off the street cars of 2019 to 2021.
 */
const C = {brown: 'greyBrick', black: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', awning: 'pink', green: 'green'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w03-163', raw = source as unknown as RowSource, R = raw.nativeRings, g = photoGrid(0, 0.5);
const P = [R[3][3], R[3][4], R[0][4], R[0][5], R[1][6]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));

export function buildKeizersgracht699705(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap} = rowParts(g.y, C);
  { // ---- 699: the neck gable
    const F = AT[0], L = F.L, c = [0.98, 3.05, 5.15], w = 1.45, m = 3.05;
    houses.push({k: 3, tag, at: F, wall: C.brown, pui: [2.35, C.hard],
      wins: [...cells(c, w, [g.p(6.55, 9.05)], SASH(1, 1, {...S, bars: [1.5]})), ...cells(c, w, [g.p(9.95, 11.7)], SASH(1, 1, {...S, bars: [1.0]})), ...cells(c.slice(0, 2), w, [[2.95, 6.4]], SASH(1, 1, {...S, bars: [2.3]})), at(c[2], 1.2, [2.45, 4.85], DOOR()), at(c[2], 1.2, [5.0, 6.4], SASH(1, 1, S)), at(c[0] + 0.05, 1.3, [0.7, 1.9], SASH(2, 1, S)), at(c[1], 1.2, [0.7, 1.9], SASH(1, 1, DF)), at(c[2] + 0.1, 1.2, [0.1, 1.95], DOOR())],
      shell: {ridge: g.y(17.1), depth: 11.4},
      gable: {axis: m, neckHalf: 1.36, shoulderY: g.y(14.0), footY: g.y(12.2), clawTopY: g.y(17.0), corniceY: g.y(17.75), corniceH: 0.24, corniceHalf: 1.72, apexY: g.y(18.75), crown: 'segment', hoist: g.y(16.35), neck: {shell: true, scroll: 0.5, wingTop: 0.28, ledge: true, lights: [{s: m, w: 1.2, y: g.p(12.4, 13.9), cols: 2, rows: 1, depth: 0.06, sill: C.stone}, {s: m, w: 0.72, y: g.p(14.65, 15.65), cols: 1, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { sill(t, f, c, w, [6.55, 9.95]); for (const s of [c[0], c[2] + 0.15]) ovalLight(t, f, s, g.y(13.15), C, 0.85); anchors(t, f, [0.15, 2.0, 4.1, 6.5].flatMap(s => [g.y(6.2), g.y(9.5)].map((y): P2 => [s, y])), C.iron); cap(t, f, 0, 4.4, 2.3); leafDoor(t, f, c[2], 1.2, [2.45, 4.85], C.door); slab(t, f.f, c[2], 4.85, 1.35, 0.16, 0.1, C.stone, 0); doorSteps(t, f, c[2], 1.3, 2.4, -1, C); }});
  }
  { // ---- 701: a grey stone foot, a balustrade and a round dormer
    const F = AT[1], L = F.L, c = [1.05, 2.8, 4.5], w = 1.18, y: [number, number, number] = [g.y(13.75), g.y(14.65), g.y(15.1)], A = y[2], m = 2.95;
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [5.0, C.hard],
      wins: [...cells(c, w, [g.p(8.25, 10.55), g.p(11.35, 13.3)], SASH(2, 1, {...S, bars: [1.55]})), ...cells(c, w, [[4.55, 7.4]], SASH(1, 1, {...S, bars: [2.0]})), at(1.0, 1.05, [0.65, 2.95], DOOR()), at(1.0, 1.05, [3.05, 3.65], SASH(1, 1, S)), ...cells([2.78, 4.5], 1.14, [[1.3, 3.65]], SASH(1, 1, {...S, bars: [1.8]}))],
      shell: {ridge: 17.6, eaves: A - 0.05, run: 1.6, depth: 11.8}, cornice: {y, proj: 0.6, consoles: [0.2, 1.93, 3.65, L - 0.2]},
      extra: (t, f) => {
        for (const s of c) for (const v of [8.3, 11.4]) windowRail(t, f, s, w, g.y(v), 0.55, C.iron, {out: 0.1}); sill(t, f, c, w, [8.25, 11.35]);
        for (const s of [0.12, 1.92, 3.65, L - 0.12]) longBand(t, f, Math.max(0, s - 0.28), Math.min(L, s + 0.28), 4.75, 5.05, 0.1, C.hard); longBand(t, f, 0, L, 3.85, 3.95, 0.06, C.hard); leafDoor(t, f, 1.0, 1.05, [0.65, 2.95], C.door); slab(t, f.f, 1.0, 0, 1.4, 0.55, 0.45, C.hard, 0);
        longBand(t, f, 0, L, A + 0.72, A + 0.87, 0.24, C.stone); for (const s of [0.18, 1.75, 4.15, L - 0.18]) slab(t, f.f, s, A, 0.3, 0.95, 0.26, C.stone, 0); for (let s = 0.5; s < L - 0.3; s += 0.24) if (Math.abs(s - m) > 1.05 && Math.abs(s - 1.75) > 0.2 && Math.abs(s - 4.15) > 0.2) slab(t, f.f, s, A, 0.1, 0.74, 0.12, C.stone, 0.06);
        poly(t, f.f, m, A, [[0.95, 0], ...dome(0.95, 0.95, 10).map(([x, v]): P2 => [x, v + 1.1]), [-0.95, 0]], 1.9, C.stone, -1.7); poly(t, f.f, m, A + 0.3, [[0.42, 0], ...dome(0.42, 0.42, 8).map(([x, v]): P2 => [x, v + 0.8]), [-0.42, 0]], 0.05, C.glass, 0.2); slab(t, f.f, m, A + 0.3, 0.05, 1.2, 0.04, C.stone, 0.25); poly(t, f.f, m, A + 1.12, [...dome(1.12, 1.12, 12), ...dome(0.9, 0.9, 12).reverse()], 0.32, C.stone, 0.02);
      }});
  }
  { // ---- 703: small panes over the greengrocer
    const F = AT[2], L = F.L, c = [0.85, 2.32, 3.8], w = 1.06, y: [number, number, number] = [g.y(12.6), g.y(13.75), g.y(14.2)], V = 2.42;
    houses.push({k: 0, tag, at: F, wall: C.brown, pui: [2.95, C.black],
      wins: [...cells(c, w, [g.p(7.8, 9.5)], SASH(3, 4, S)), ...cells(c, w, [g.p(10.4, 11.9)], SASH(3, 3, S)), ...cells(c, w, [[3.2, 5.2], [5.85, 7.95]], SASH(3, 4, S)), at(0.75, 1.0, [0.55, 2.6], SASH(1, 1, DF)), at(2.0, 1.1, [0.15, 2.6], DOOR()), at(3.45, 0.95, [0.15, 2.6], DOOR())],
      shell: {ridge: 16.4, eaves: y[2] - 0.05, run: 2.6, depth: 11.2}, cornice: {y, proj: 0.6},
      extra: (t, f) => {
        sill(t, f, c, w, [7.8, 10.4]); for (const v of [3.2, 5.85]) for (const s of c) slab(t, f.f, s, v - 0.13, w + 0.14, 0.12, 0.12, C.stone, 0); slab(t, f.f, 2.3, y[2], 0.34, 0.8, 0.5, C.stone, -0.3); anchors(t, f, [[4.6, 5.5], [4.6, 7.9]], C.iron);
        leafDoor(t, f, 3.45, 0.95, [0.15, 2.6], C.door); longBand(t, f, 0, L, 2.95, 3.03, 0.14, C.stone);
        // the awning: a sloping cloth with its valance and the shop's name
        for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) slab(t, f.f, (L / 9) * (i + 0.5), 2.86 - k * 0.05, L / 9, 0.05, 0.32, i % 2 ? C.awning : C.door, k * 0.3); slab(t, f.f, L / 2, V, L - 0.1, 0.34, 0.04, C.black, 1.2); letters(t, f.f, "F.VORK'S GROENTEN & FRUIT TRAITEUR", L / 2, V + 0.1, 1.24, 0.021, 0.02, C.stone);
        for (const [s, col] of [[0.5, C.awning], [1.05, C.green], [2.85, C.awning]] as [number, Col][]) { slab(t, f.f, s, 0, 0.5, 0.55, 0.8, C.hard, 0.05); slab(t, f.f, s, 0.55, 0.46, 0.12, 0.74, col, 0.08); }
      }});
  }
  { // ---- 705: near black, a steep slate roof
    const F = AT[3], L = F.L, c = [0.82, 2.22, 3.68], w = 1.18, y: [number, number, number] = [g.y(13.3), g.y(14.3), g.y(14.8)], A = y[2];
    houses.push({k: 1, tag, at: F, wall: C.black, pui: [1.55, C.hard],
      wins: [...cells(c, w, [g.p(7.55, 9.5), g.p(10.65, 12.6)], SASH(1, 1, {...S, bars: [1.25]}), 0.14), ...cells(c, w, [[5.0, 7.2]], SASH(1, 1, {...S, bars: [1.5]}), 0.14), ...cells(c.slice(1), 1.1, [[1.8, 4.1]], SASH(1, 1, {...DF, bars: [1.65]}), 0.14), at(0.75, 1.0, [1.6, 3.55], DOOR()), at(0.75, 1.0, [3.65, 4.1], SASH(1, 1, DF)), ...cells([2.35, 3.8], 0.95, [[0.3, 1.05]], SASH(2, 1, DF), 0.12)],
      shell: {ridge: 17.9, eaves: A - 0.05, run: 0.85, depth: 11.6}, cornice: {y, proj: 0.55},
      extra: (t, f) => {
        sill(t, f, c, w, [7.55, 10.65]); longBand(t, f, 0, L, 4.6, 4.84, 0.2, C.stone); anchors(t, f, [0.12, 1.52, 2.95, 4.5].flatMap(s => [4.4, g.y(7.2), g.y(10.1)].map((v): P2 => [s, v])), C.iron); leafDoor(t, f, 0.75, 1.0, [1.6, 3.55], C.door); doorSteps(t, f, 0.75, 1.1, 1.55, 1, C); slab(t, f.f, 3.2, 1.55, 3.1, 0.14, 0.14, C.stone, 0);
        slab(t, f.f, 2.3, A, 1.05, 1.45, 1.3, C.stone, -1.3); slab(t, f.f, 2.3, A + 0.25, 0.62, 1.0, 0.04, C.glass, 0); slab(t, f.f, 2.3, A + 0.7, 0.62, 0.05, 0.03, C.stone, 0.04); slab(t, f.f, 2.3, A + 1.45, 1.25, 0.14, 1.5, C.stone, -1.35); urn(t, f.f, 2.3, A + 1.59, 0.45, C.stone, -0.2);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
