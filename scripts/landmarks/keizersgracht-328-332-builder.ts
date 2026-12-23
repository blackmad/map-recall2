import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {anchors, canalRow, dome, doorSteps, leafDoor, photoGrid, plainFronts, puiPosts, rowParts, sweptEdge, weldCorners, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-328-332-footprints.json';

/**
 * Keizersgracht 328 to 332, from the right: 328 a black pointed gable with a white verge, a stone in its wall and big windows over a stoop; 330 two bays of
 * black brick under a white lijst; 332 of about 1880, brown brick under a lijst that swells into a bow, over a carved pale stone ground floor. Read off the boat
 * of 22 January 2021 (TMX7316010203-001975_pano_0000_000174, 175), raised 1.05 m (checked against the car on the other quay of February 2023); ground floors
 * off the street car (TMX7316010203-002990_pano_0008_000090).
 */
const C = {black: 'greyBrick', brown: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', pale: 'ochre'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045}, DF = {frame: C.dark, edge: 0.07};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = weldCorners(source as unknown as RowSource, 0.09), g = photoGrid(0, 1.05), tag = 'w01-94', Y = g.y;
const P: P2[] = [[6.84, 13.57], [7.32, 7.18], [7.61, 2.61], [7.8, -0.49]], END: P2 = [7.88, -1.98];
const AT = [line(P[0], P[1]), line(P[1], P[2]), line(P[2], END)], K = [2, 1, 0], raw = plainFronts(src, AT.map((F, i) => ({k: K[i], at: F})), 0.6);

export function buildKeizersgracht328332(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap} = rowParts(g.y, C);
  { // ---- 332: a bow in the lijst, a carved stone ground floor
    const F = AT[0], L = F.L, m = L / 2, c = [1.36, 3.2, 5.04], w = 1.26, y: [number, number, number] = [Y(14.42), Y(15.3), Y(15.62)], top = 4.95;
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [top, C.pale],
      wins: [...cells(c, w, [g.p(4.45, 7.25)], SASH(2, 1, {...S, bars: [1.85]}), 0.1), ...cells(c, w, [g.p(8.45, 10.7)], SASH(2, 1, {...S, bars: [1.45]}), 0.1), ...cells(c, w, [g.p(11.9, 13.95)], SASH(2, 1, {...S, bars: [1.35]})),
        at(1.02, 0.9, [0.12, 3.05], DOOR(), {head: {spring: 2.95, segmental: true}}), ...cells([2.42, 3.36, 4.3], 0.8, [[2.05, 3.4]], SASH(1, 1, DF)), ...cells([2.42, 3.36, 4.3], 0.8, [[3.65, 4.4]], SASH(1, 1, DF)), at(5.42, 0.95, [1.5, 3.4], DOOR()), at(5.42, 0.95, [3.65, 4.4], SASH(1, 1, DF))],
      shell: {ridge: 18.6, eaves: y[2] - 0.05, run: 1.3, depth: 12}, cornice: {y, proj: 0.5, consoles: [0.18, 2.1, 4.3, L - 0.18]},
      extra: (t, f) => {
        // the crown rises in a bow over the middle, with the attic light under it
        const bow: P2[] = Array.from({length: 17}, (_, i) => { const x = -2.05 + i * 0.25625; return [x, 0.95 * Math.max(0, Math.cos(Math.PI * x / 4.1)) ** 1.4]; });
        poly(t, f.f, m, y[2] - 0.05, [[2.05, 0], ...[...bow].reverse(), [-2.05, 0]], 0.4, C.stone, 0); poly(t, f.f, m, y[2], [...bow.map(([x, v]): P2 => [x, v + 0.16]).reverse(), ...bow.map(([x, v]): P2 => [x, v - 0.02])], 0.56, C.stone, 0); poly(t, f.f, m, y[2] + 0.08, [...dome(1.0, 0.52)], 0.04, C.iron, 0.4); for (const e of [-0.6, -0.3, 0, 0.3, 0.6]) slab(t, f.f, m + e, y[2] + 0.06, 0.05, 0.46 * Math.sqrt(1 - e * e), 0.04, C.stone, 0.42);
        for (const s of c) { slab(t, f.f, s, Y(7.3), w + 0.3, 0.2, 0.1, C.stone, 0); poly(t, f.f, s, Y(10.72), dome(0.72, 0.24), 0.06, C.brown, 0); } sill(t, f, c, w, [4.45, 8.45, 11.9]); for (const s of [0.26, L - 0.26]) slab(t, f.f, s, y[2], 0.3, 2.0, 0.7, C.brown, -1.6);
        // the stone front: a portal with a panel and a lid, posts between the lights, panels under them
        longBand(t, f, 0, L, top - 0.12, top + 0.06, 0.26, C.stone); longBand(t, f, 0, L, 3.42, 3.62, 0.09, C.stone); puiPosts(t, f, [[0.2, 0.34], [1.86, 0.3], [2.89, 0.13], [3.83, 0.13], [4.85, 0.2], [L - 0.2, 0.36]], 0, top - 0.12, C.stone, 0.14); slab(t, f.f, 1.02, 3.2, 1.3, 0.16, 0.36, C.stone, 0); slab(t, f.f, 1.02, 3.62, 0.95, 0.75, 0.1, C.stone, 0); slab(t, f.f, 1.02, 3.74, 0.42, 0.5, 0.05, C.door, 0.09); slab(t, f.f, 1.02, 4.46, 1.35, 0.22, 0.12, C.stone, 0);
        for (const s of [2.42, 3.36, 4.3]) { slab(t, f.f, s, 1.35, 0.72, 0.42, 0.05, C.stone, 0); slab(t, f.f, s, 0.7, 0.66, 0.3, 0.05, C.dark, 0); } longBand(t, f, 1.9, 4.85, 1.88, 2.02, 0.14, C.stone); leafDoor(t, f, 1.02, 0.9, [0.12, 2.9], C.door, 0.2); leafDoor(t, f, 5.42, 0.95, [1.5, 3.4], C.door, 0.2); doorSteps(t, f, 5.42, 1.2, 1.45, -1, C);
      }});
  }
  { // ---- 330: two bays of black brick
    const F = AT[1], L = F.L, c = [1.32, 3.35], w = 1.2, y: [number, number, number] = [Y(11.2), Y(12.0), Y(12.45)];
    houses.push({k: 1, tag, at: F, wall: C.black,
      wins: [...cells(c, w, [g.p(3.7, 5.6)], SASH(2, 1, {...S, bar: 0.08})), ...cells(c, w, [g.p(6.3, 8.1)], SASH(2, 1, {...S, bar: 0.08})), ...cells(c, w, [g.p(8.85, 10.35)], SASH(2, 1, {...S, bar: 0.08})), at(0.75, 0.95, [0.35, 2.75], DOOR()), ...cells([2.2, 3.58], 1.12, [[1.5, 3.85]], SASH(1, 1, {...S, bars: [1.55]})), ...cells([2.2, 3.58], 1.0, [[0.12, 1.15]], SASH(2, 1, S))],
      shell: {ridge: 14.3, eaves: y[2] - 0.05, run: 2.4, depth: 11.4}, cornice: {y, proj: 0.6, consoles: [0.15, L - 0.15]},
      extra: (t, f) => { sill(t, f, c, w, [3.7, 6.3, 8.85]); leafDoor(t, f, 0.75, 0.95, [0.35, 2.75], C.door, 0.2); slab(t, f.f, 0.75, 0, 1.25, 0.32, 0.5, C.hard, 0); for (const s of [0.42, 0.64, 0.86, 1.08]) slab(t, f.f, s, 3.35, 0.07, 0.75, 0.05, C.iron, 0); slab(t, f.f, 2.9, 1.18, 2.75, 0.24, 0.14, C.stone, 0); anchors(t, f, [0.3, 2.33, L - 0.25].flatMap(s => [5.95, 8.4].map((v): P2 => [s, Y(v)])), C.iron); slab(t, f.f, 3.95, y[2], 0.35, 0.55, 0.6, C.black, -3); }});
  }
  { // ---- 328: the black point
    const F = AT[2], L = F.L, c = [0.95, 2.32, 3.7], w = 1.22, m = L / 2, sh = Y(10.05), foot = Y(9.55), side: P2[] = [[m - 0.04, sh], [0.38, Y(12.65)], [0.38, Y(12.9)]];
    houses.push({k: 0, tag, at: F, wall: C.black,
      wins: [...cells(c, w, [g.p(4.4, 6.3), g.p(7.15, 8.75)], SASH(2, 2, S)), ...cells(c.slice(0, 2), w, [[2.0, Y(3.45)]], SASH(3, 2, S)), at(c[2], 1.05, [1.7, 3.5], DOOR(), {head: {spring: 3.38, segmental: true}}), at(c[2], 1.1, g.p(2.65, 3.45), SASH(2, 1, S)), ...cells(c.slice(0, 2), 1.05, [[0.4, 1.35]], SASH(2, 1, DF))],
      shell: {ridge: Y(12.6), depth: 11.8}, gable: {axis: m, neckHalf: 0.5, shoulderY: sh, footY: foot, clawTopY: Y(12.9), corniceY: Y(12.9), corniceH: 0.08, corniceHalf: 0.45, apexY: Y(12.98), crown: 'triangle', hoist: Y(12.3), step: {swept: true, coping: 0.05, steps: side, lights: [{s: m, w: 1.0, y: g.p(9.75, 11.15), cols: 1, rows: 2, sill: C.stone}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.stone); slab(t, f.f, m, Y(12.9), 0.92, 0.12, 0.6, C.stone, -0.48); slab(t, f.f, m, Y(11.95), 0.3, 0.5, 0.12, C.stone, 0); sill(t, f, c, w, [4.4, 7.15]); slab(t, f.f, m, Y(6.62), 0.46, 0.42, 0.07, C.stone, 0); longBand(t, f, 0, L, Y(3.55), Y(3.8), 0.24, C.black); longBand(t, f, 0, L, Y(3.78), Y(3.86), 0.3, C.hard);
        slab(t, f.f, c[2], 3.52, 1.2, 0.15, 0.1, C.stone, 0); leafDoor(t, f, c[2], 1.05, [1.7, 3.4], C.door, 0.2); doorSteps(t, f, c[2], 1.25, 1.65, -1, C); cap(t, f, 0, 3.0, 1.62); anchors(t, f, [0.18, 1.63, 3.0, L - 0.15].map((s): P2 => [s, Y(6.75)]), C.iron);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
