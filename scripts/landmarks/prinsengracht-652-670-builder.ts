import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {lumps, urn} from './canal-front-kit';
import {anchors, canalRow, dome, leafDoor, oriel, paneKinds, photoGrid, rowParts, sweptEdge, weldCorners, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-652-670-footprints.json';

/**
 * Prinsengracht 652 to 670, ten fronts. 670 brown with a high lijst; 668 a black neck gable with hollow sides, a round head and a carved oval; 666 black
 * with small panes and a denticulated lijst; 664 brown under a plain white lijst with a hatch; 662 low and brown over a pui with oak doors; 660 cream, with an
 * arched door and a round zinc dormer; 658 black with brackets, a white dormer and two chimneys; 656 a black gable of about 1890 with white pinnacles and
 * brick arches over its windows; 654 black with a wooden bay and a balcony on it; 652 small and brown with a pointed dormer. Heights and places off the boat of
 * 22 January 2021 (TMX7316010203-001974_pano_0000_001180 to _001185), raised to the pavement house by house (the boat's published height sinks 0.9 m along
 * the row) as the car across the water reads them (TMX7316010203-002979_pano_0008_000045); ground floors off the street cars of 2016 to 2023.
 */
const C = {brown: 'greyBrick', black: 'bronze', cream: 'pink', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', oak: 'ochre', wine: 'red'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.04};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-14', raw = weldCorners(source as unknown as RowSource, 0.12), R = raw.nativeRings;
const P = [...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => R[k][0]), R[9][1], R[9][6]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));
/** the grid of one house and the small parts on it */
const house = (dy: number) => { const g = photoGrid(0, dy); return {g, ...rowParts(g.y, C)}; };

export function buildPrinsengracht652670(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 670
    const {g, sill, cap, cased, doorcase} = house(0.5), F = AT[0], L = F.L, c = [1.35, 3.2, 5.12], w = 1.35, y: [number, number, number] = [g.y(11.15), g.y(12.25), g.y(12.8)];
    houses.push({k: 0, tag, at: F, wall: C.brown, pui: [2.35, C.hard],
      wins: [...cells(c, w, [g.p(5.05, 7.35), g.p(8.2, 10.6)], SASH(1, 1, {...DF, bars: [1.35]})), ...cells(c.slice(0, 2), w, [g.p(2.1, 4.35)], SASH(1, 1, {...DF, bars: [1.35]})), at(c[2] + 0.1, 1.05, [2.05, 4.9], DOOR()), ...cells([1.35, 3.2], 1.25, [[0.6, 1.75]], SASH(1, 1, DF))],
      shell: {ridge: 14.9, eaves: y[2] - 0.05, run: 3, depth: 11.2}, cornice: {y, proj: 0.6, consoles: [0.2, L - 0.2]},
      extra: (t, f) => { sill(t, f, c, w, [5.05, 8.2]); cap(t, f, 0, 4.4, 2.2); cased(t, f, c, w, [g.p(5.05, 7.35), g.p(8.2, 10.6)]); cased(t, f, c.slice(0, 2), w, [g.p(2.1, 4.35)]); windowRail(t, f, 1.35, 1.35, 0.6, 1.1, C.iron, {out: 0.05, bars: 7}); doorcase(t, f, c[2] + 0.1, 0.95, 2.05, 4.1, 4.95, -1); slab(t, f.f, L / 2, g.y(11.9), 0.14, 0.16, 0.9, C.iron, 0.1); for (const s of [0.2, L - 0.2]) lumps(t, f.f, s, g.y(11.5), 0.08, [[0, 0, 0.15, 0.8, 1.7, 0.7]], C.stone); }});
  }
  { // ---- 668: hollow sides, round head
    const {g, sill, cap, doorcase} = house(0.55), F = AT[1], L = F.L, m = 3.25, c = [1.35, m, 5.25], w = 1.22, side: P2[] = [[3.08, g.y(11.3)], [2.55, g.y(11.42)], [2.0, g.y(11.8)], [1.62, g.y(12.4)], [1.42, g.y(13.1)], [1.36, g.y(14.6)]];
    houses.push({k: 1, tag, at: F, wall: C.black, pui: [2.2, C.hard],
      wins: [...cells(c.slice(1), w, [g.p(1.75, 4.2)], SASH(1, 1, {...S, bars: [1.55]})), ...cells(c, w, [g.p(5.35, 7.6)], SASH(2, 2, S)), ...cells([c[0], c[2]], 1.18, [g.p(8.9, 10.2)], SASH(2, 1, S)), at(m, w, g.p(8.5, 10.25), SASH(2, 2, S)), at(1.45, 0.95, [1.7, 4.75], DOOR()), at(3.3, 1.2, [1.15, 1.85], SASH(1, 1, DF)), at(c[2], 1.2, [0.3, 1.85], DOOR())],
      shell: {ridge: g.y(14.3), depth: 10.9},
      gable: {axis: m, neckHalf: 1.36, shoulderY: g.y(11.3), footY: g.y(10.95), clawTopY: g.y(14.5), corniceY: g.y(14.6), corniceH: 0.1, corniceHalf: 1.5, apexY: g.y(15.6), crown: 'segment', step: {swept: true, coping: 0.1, steps: side, lights: [{s: m, w: 1.28, y: g.p(11.1, 12.6)}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.stone); slab(t, f.f, m, g.y(14.62), 3.0, 0.2, 0.66, C.stone, -0.44); poly(t, f.f, m, g.y(14.82), dome(1.42, 0.62), 0.5, C.stone, -0.44); poly(t, f.f, m, g.y(14.82), [...dome(1.56, 0.8), ...dome(1.34, 0.6).reverse()], 0.74, C.stone, -0.46);
        slab(t, f.f, m, g.y(11.18), 1.1, 1.34, 0.04, C.glass, 0.11); slab(t, f.f, m, g.y(11.82), 1.1, 0.06, 0.04, C.stone, 0.15); slab(t, f.f, m, g.y(11.18), 0.05, 1.34, 0.04, C.stone, 0.15); ringSlab(t, f.f, m, g.y(13.3), 0.2, 0.36, 0.09, C.stone, 0, 14); lumps(t, f.f, m, g.y(13.3), 0.04, Array.from({length: 10}, (_, k): [number, number, number, number, number, number] => [0.32 * Math.cos(k * Math.PI / 5), 0.38 * Math.sin(k * Math.PI / 5), 0.1, 1, 1, 0.8]), C.stone);
        for (const e of [-1, 1]) urn(t, f.f, m + e * 2.85, g.y(11.36), 0.3, C.stone, -0.2); sill(t, f, c, w, [5.35]); sill(t, f, [c[0], c[2]], 1.18, [8.9]); sill(t, f, [m], w, [8.5]); sill(t, f, c.slice(1), w, [1.75]); cap(t, f, 2.2, L, 2.05); doorcase(t, f, 1.45, 0.95, 1.7, 3.8, 4.8, 1); windowRail(t, f, 3.3, 1.2, 1.15, 0.65, C.iron, {out: 0.05, bars: 8});
      }});
  }
  { // ---- 666: small panes, dentils, a wine-red door
    const {g, sill, cap, doorcase} = house(0.65), F = AT[2], L = F.L, c = [1.4, 3.3, 5.12], w = 1.22, y: [number, number, number] = [g.y(10.6), g.y(11.65), g.y(12.15)];
    houses.push({k: 2, tag, at: F, wall: C.black, pui: [2.2, C.hard],
      wins: [...cells(c.slice(1), w, [g.p(1.7, 4.05)], SASH(3, 5, S)), ...cells(c, w, [g.p(4.7, 6.25), g.p(6.85, 8.45)], SASH(3, 3, S)), ...cells([c[0], c[2]], w, [g.p(9.05, 10.15)], SASH(3, 2, S)), at(c[1], w, g.p(9.05, 10.15), SASH(1, 1, S)), at(c[0], 1.15, [2.05, 4.75], DOOR()), ...cells([3.2, 5.05], 1.05, [[0.75, 1.7]], SASH(3, 1, DF))],
      shell: {ridge: g.y(13.6), eaves: y[2] - 0.05, run: 3, depth: 11.3}, cornice: {y, proj: 0.6, dentils: 0.42},
      extra: (t, f) => { slab(t, f.f, c[1], g.y(9.13), w - 0.2, 0.94, 0.09, C.wine, -0.13); sill(t, f, c, w, [4.7, 6.85, 9.05]); cap(t, f, 0, L, 2.05); doorcase(t, f, c[0], 1.15, 2.05, 4.2, 4.95, 1); for (const v of [0.12, 0.55]) slab(t, f.f, c[0], 2.1 + v * 2.05, 0.7, 0.75, 0.03, C.wine, -0.08); for (const s of [3.2, 5.05]) windowRail(t, f, s, 1.05, 0.75, 0.9, C.iron, {out: 0.05, bars: 6}); }});
  }
  { // ---- 664: a hatch in the lijst, one broad window
    const {g, sill, cased, doorcase} = house(0.75), F = AT[3], L = F.L, c = [1.22, 3.2], w = 1.32, y: [number, number, number] = [g.y(10.0), g.y(11.4), g.y(11.7)];
    houses.push({k: 3, tag, at: F, wall: C.brown,
      wins: [...cells(c, w, [g.p(5.15, 6.95), g.p(7.55, 9.2)], SASH(1, 1, {...DF, bars: [1.05]})), at(1.32, 1.95, g.p(2.25, 4.45), SASH(3, 1, {...DF, bars: [1.45]})), at(3.35, 0.85, [2.4, 5.1], DOOR()), at(1.25, 1.6, [1.0, 2.35], SASH(1, 1, DF)), at(3.4, 0.95, [0.1, 1.95], DOOR())],
      shell: {ridge: g.y(12.0), eaves: y[2] - 0.05, run: 1.4, depth: 10.8}, cornice: {y, proj: 0.4},
      extra: (t, f) => { slab(t, f.f, 2.12, g.y(10.02), 0.58, 0.85, 0.08, C.dark, 0.07); cased(t, f, c, w, [g.p(5.15, 6.95), g.p(7.55, 9.2)]); cased(t, f, [1.32], 1.95, [g.p(2.25, 4.45)]); cased(t, f, [1.25], 1.6, [[1.0, 2.35]]); sill(t, f, c, w, [5.15, 7.55]); sill(t, f, [1.32], 1.95, [2.25]); doorcase(t, f, 3.35, 0.72, 2.4, 4.3, 5.15, -1); leafDoor(t, f, 3.4, 0.95, [0.1, 1.95], C.door, 0.22); anchors(t, f, [0.2, 2.2, L - 0.15].map((s): P2 => [s, g.y(7.25)]), C.iron); }});
  }
  { // ---- 662: glazed double doors of the practice and an oak door, in a grey pui
    const {g, sill} = house(0.9), F = AT[4], L = F.L, c = [1.2, 3.02], w = 1.35, y: [number, number, number] = [g.y(9.15), g.y(10.05), g.y(10.32)];
    houses.push({k: 4, tag, at: F, wall: C.brown, pui: [3.65, C.hard],
      wins: [...cells(c, w, [g.p(3.45, 5.25), g.p(6.4, 8.2)], SASH(3, 3, S)), retailBay(1.4, 1.72, [0.75, 3.2], {pavementM: 0.7, signs: {}}), at(3.22, 0.85, [0.85, 3.2], DOOR())],
      shell: {ridge: g.y(10.7), eaves: y[2] - 0.05, run: 1.4, depth: 11.4}, cornice: {y, proj: 0.35},
      extra: (t, f) => { sill(t, f, c, w, [3.45, 6.4]); longBand(t, f, 0, L, 3.65, 3.8, 0.2, C.dark); for (const [s, foot] of [[3.22, 0.85]] as P2[]) { slab(t, f.f, s, foot + 0.05, 0.66, 2.3, 0.04, C.oak, -0.13); for (let k = 0; k < 3; k++) slab(t, f.f, s, foot + 0.72 + k * 0.52, 0.42, 0.46, 0.05, C.glass, -0.09); } slab(t, f.f, 1.4, 0, 2.0, 0.7, 0.35, C.hard, 0); slab(t, f.f, 3.22, 0, 1.2, 0.8, 0.35, C.hard, 0); for (const [x, q] of [[1.4, 2.2], [3.22, 1.3]] as P2[]) slab(t, f.f, x, 0, q, 0.38, 0.65, C.hard, 0); slab(t, f.f, 2.1, g.y(9.45), 0.12, 0.14, 0.8, C.iron, 0.1); for (const v of [5.65, 8.6]) slab(t, f.f, 2.1, g.y(v), 0.16, 0.24, 0.05, C.wine, 0); }});
  }
  { // ---- 660: cream boards, an arched door, a zinc dormer
    const {g, sill} = house(0.9), F = AT[5], L = F.L, c = [1.15, 3.02], w = 1.25, y: [number, number, number] = [g.y(9.35), g.y(9.72), g.y(9.98)], A = y[2];
    houses.push({k: 5, tag, at: F, wall: C.cream,
      wins: [...cells(c, w, [g.p(4.85, 6.45), g.p(7.2, 8.65)], SASH(2, 2, {...S, bars: [0.85]})), at(1.5, 1.45, [2.85, 4.5], SASH(3, 1, {...S, bars: [1.1]})), at(3.35, 0.95, [2.25, 4.2], DOOR()), at(1.5, 1.7, [0.3, 1.95], SASH(2, 1, DF))],
      shell: {ridge: A + 1.0, eaves: A - 0.05, run: 2.4, depth: 11.6}, cornice: {y, proj: 0.45},
      extra: (t, f) => {
        for (const v of [6.72, 6.92, 8.95, 9.15]) longBand(t, f, 0, L, g.y(v), g.y(v) + 0.03, 0.03, C.hard); longBand(t, f, 0, L, 5.42, 5.56, 0.14, C.stone); longBand(t, f, 0, 2.75, 2.12, 2.26, 0.14, C.stone); sill(t, f, c, w, [4.85, 7.2]); slab(t, f.f, 1.5, 2.72, 1.6, 0.12, 0.12, C.stone, 0);
        poly(t, f.f, 3.35, 4.2, dome(0.475, 0.475), 0.03, C.dark, 0.01); poly(t, f.f, 3.35, 4.2, [...dome(0.62, 0.62), ...dome(0.475, 0.475).reverse()], 0.07, C.stone, 0); for (const e of [-1, 1]) { slab(t, f.f, 3.35 + e * 0.55, 2.25, 0.14, 1.95, 0.07, C.stone, 0); slab(t, f.f, 3.35 + e * 0.21, 2.35, 0.3, 1.8, 0.04, C.door, -0.13); } for (let k = 0; k < 11; k++) slab(t, f.f, 3.35, 0.2 * k, 1.2, 0.2, 0.5 + (10 - k) * 0.24, C.hard, 0); for (const e of [-1, 1]) { for (let k = 0; k < 6; k++) slab(t, f.f, 3.35 + e * 0.56, 0.2 * (11 - k * 2), 0.04, 0.95, 0.04, C.iron, 0.45 + k * 0.46); const q = 5; for (let k = 0; k < q; k++) slab(t, f.f, 3.35 + e * 0.56, 0.2 * (11 - k * 2) + 0.72, 0.04, 0.05, 0.5, C.iron, 0.45 + k * 0.46); }
        slab(t, f.f, 2.35, A, 1.3, 0.75, 1.7, C.door, -1.9); poly(t, f.f, 2.35, A + 0.75, dome(0.65, 0.55), 1.7, C.door, -1.9); slab(t, f.f, 2.35, A + 0.1, 0.9, 0.7, 0.05, C.glass, -0.2); poly(t, f.f, 2.35, A + 0.8, dome(0.45, 0.36), 0.05, C.glass, -0.2); slab(t, f.f, 2.35, A + 0.1, 0.05, 1.05, 0.04, C.stone, -0.15);
      }});
  }
  { // ---- 658: brackets, a white dormer, two chimneys
    const {sill, cap, doorcase} = house(0), F = AT[6], L = F.L, c = [1.18, 2.98, 4.85], w = 1.28, m = c[1], y: [number, number, number] = [10.6, 11.6, 12.0], A = y[2];
    houses.push({k: 6, tag, at: F, wall: C.black, pui: [2.15, C.hard],
      wins: [...cells(c.slice(0, 2), w, [[2.7, 5.05]], SASH(2, 1, {...S, bars: [1.5]})), ...cells(c, w, [[5.95, 7.95], [8.7, 10.25]], SASH(2, 1, {...S, bars: [1.2]})), at(c[2], 1.0, [2.2, 5.0], DOOR()), ...cells([1.18, 2.7], 1.05, [[1.1, 1.85]], SASH(2, 1, DF)), at(5.05, 1.0, [0.1, 1.65], DOOR())],
      shell: {ridge: 13.8, eaves: A - 0.05, run: 0.9, depth: 11}, cornice: {y, proj: 0.6, consoles: Array.from({length: 13}, (_, k) => 0.25 + k * (L - 0.5) / 12)},
      extra: (t, f) => { sill(t, f, c, w, [5.95, 8.7]); sill(t, f, c.slice(0, 2), w, [2.7]); cap(t, f, 0, L, 2.0); doorcase(t, f, c[2], 1.0, 2.2, 4.15, 5.05, -1); slab(t, f.f, m, A, 1.9, 1.15, 1.6, C.stone, -1.55); slab(t, f.f, m, A + 1.15, 2.2, 0.16, 1.9, C.stone, -1.65); slab(t, f.f, m, A + 0.16, 1.15, 0.86, 0.05, C.glass, 0.05); slab(t, f.f, m, A + 0.16, 0.06, 0.86, 0.04, C.stone, 0.1); for (const e of [-1, 1]) { const q: P2[] = [[e * 0.95, 0], [e * 1.35, 0], [e * 1.2, 0.3], [e * 0.95, 0.9]]; poly(t, f.f, m, A, e > 0 ? q : q.reverse(), 0.16, C.stone, -0.3); } for (const s of [0.4, L - 0.4]) { slab(t, f.f, s, A + 0.2, 0.62, 2.3, 0.7, C.brown, -2.4); slab(t, f.f, s, A + 2.5, 0.76, 0.12, 0.84, C.hard, -2.47); } anchors(t, f, [0.25, 2.08, 3.9, L - 0.2].flatMap(s => [5.5, 8.3].map((v): P2 => [s, v])), C.iron); }});
  }
  { // ---- 656: white pinnacles, brick arches
    const {g, sill, cap} = house(1.2), F = AT[7], L = F.L, m = L / 2 + 0.02, c = [m - 1.87, m, m + 1.87], w = 1.28, side: P2[] = [[2.98, g.y(11.3)], [2.92, g.y(12.1)], [2.72, g.y(12.6)], [2.35, g.y(12.88)], [1.95, g.y(12.98)], [1.6, g.y(13.2)], [1.32, g.y(13.6)], [1.18, g.y(14.05)], [0.5, g.y(14.45)], [0.14, g.y(14.85)]];
    houses.push({k: 7, tag, at: F, wall: C.black, pui: [3.05, C.hard],
      wins: [...cells(c, w, [g.p(1.95, 4.6), g.p(5.7, 8.1), g.p(9.05, 10.85)], SASH(2, 1, {...S, bars: [1.65]})), ...cells(c.slice(0, 2), 1.2, [[0.95, 2.35]], SASH(1, 1, DF)), at(c[2], 1.12, [0.25, 2.35], DOOR())],
      shell: {ridge: g.y(13.6), depth: 11.2},
      gable: {axis: m, neckHalf: 0.14, shoulderY: g.y(11.3), footY: g.y(11.05), clawTopY: g.y(14.7), corniceY: g.y(14.8), corniceH: 0.1, corniceHalf: 0.2, apexY: g.y(15.5), crown: 'segment', hoist: g.y(14.15), step: {swept: true, coping: 0.1, steps: side, lights: [{s: m, w: 1.02, y: g.p(11.9, 13.2)}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.hard); slab(t, f.f, m, g.y(14.9), 0.24, 0.55, 0.3, C.stone, -0.35); slab(t, f.f, m, g.y(15.45), 0.36, 0.1, 0.42, C.stone, -0.41);
        for (const [x, y0, y1, r] of [[0.98, 13.35, 14.65, 0.3], [2.85, 11.3, 12.65, 0.34]] as [number, number, number, number][]) for (const e of [-1, 1]) { const s = m + e * x; slab(t, f.f, s, g.y(y0), r, y1 - y0, 0.24, C.stone, -0.04); slab(t, f.f, s, g.y(y1), r + 0.14, 0.14, 0.4, C.stone, -0.12); slab(t, f.f, s, g.y(y0) - 0.12, r * 0.7, 0.12, 0.18, C.stone, -0.02); slab(t, f.f, s, g.y(y0) - 0.24, r * 0.4, 0.12, 0.12, C.stone, -0.01); }
        slab(t, f.f, m, g.y(11.98), 0.84, 1.14, 0.04, C.glass, 0.11); slab(t, f.f, m, g.y(11.98), 0.08, 1.14, 0.04, C.stone, 0.15); for (const e of [-1, 1]) ringSlab(t, f.f, m + e * 2.05, g.y(13.12), 0.05, 0.12, 0.3, C.hard, -0.25, 8);
        for (const s of c) for (const v of [4.6, 8.1]) { poly(t, f.f, s, g.y(v) + 0.1, [...dome(0.78, 0.46), ...dome(0.62, 0.32).reverse()], 0.07, C.brown, 0); slab(t, f.f, s, g.y(v) + 0.02, w + 0.16, 0.12, 0.1, C.stone, 0); } longBand(t, f, 0, L, g.y(10.98), g.y(11.08), 0.08, C.hard); longBand(t, f, 0, L, g.y(8.88), g.y(8.96), 0.06, C.hard);
        sill(t, f, c, w, [1.95, 5.7, 9.05]); windowRail(t, f, c[1], w, g.y(5.75), 0.55, C.iron, {out: 0.08, bars: 4}); cap(t, f, 0, L, 2.8); for (const s of [0.2, m - 0.93, m + 0.93, L - 0.2]) slab(t, f.f, s, 0, 0.34, 2.75, 0.07, C.hard, 0); for (const s of c.slice(0, 2)) windowRail(t, f, s, 1.2, 0.95, 1.3, C.iron, {out: 0.05, bars: 8}); leafDoor(t, f, c[2], 1.12, [0.25, 2.35], C.door, 0.22); slab(t, f.f, c[2], 0, 1.5, 0.22, 0.4, C.hard, 0);
      }});
  }
  { // ---- 654: a wooden bay with a balcony
    const {sill, cased} = house(0), F = AT[8], L = F.L, bay = 1.3, w = 1.8, y: [number, number, number] = [9.75, 10.2, 10.45];
    houses.push({k: 8, tag, at: F, wall: C.black,
      wins: [at(bay, 1.95, [1.8, 4.0], SASH(4, 1, {...S, bars: [1.45]})), at(3.08, 0.8, [0.75, 3.0], DOOR()), at(3.08, 0.8, [3.15, 3.9], SASH(2, 1, S)), at(3.08, 0.8, [4.95, 6.6], SASH(2, 1, {...S, bars: [1.1]})), at(bay, 1.35, [7.45, 9.25], SASH(2, 2, S)), at(3.0, 1.0, [7.75, 9.25], SASH(2, 2, S))],
      shell: {ridge: 12.4, eaves: y[2] - 0.05, run: 3, depth: 9}, cornice: {y, proj: 0.4},
      extra: (t, f) => {
        oriel(t, f, bay, w, [5.4, 7.0], 0.85, {wood: C.stone, frame: C.stone, dark: C.glass}, {n: 1, breast: 0.65, foot: 0.5}); windowRail(t, f, bay, w - 0.3, 7.25, 0.75, C.iron, {out: 0.75}); for (const e of [-1, 1]) for (const [k, h] of [[0.25, 0], [0.5, 0]] as P2[]) slab(t, f.f, bay + e * (w / 2 - 0.15), 7.17, 0.03, 0.83 + h, 0.03, C.iron, k);
        sill(t, f, [3.08], 0.8, [4.95]); sill(t, f, [3.0], 1.0, [7.75]); longBand(t, f, 0, 0.36, 3.95, 4.12, 0.2, C.stone); longBand(t, f, 2.25, 2.72, 3.95, 4.12, 0.2, C.stone); longBand(t, f, 3.45, L, 3.95, 4.12, 0.2, C.stone); slab(t, f.f, bay, 1.68, 2.1, 0.12, 0.3, C.stone, 0); slab(t, f.f, 3.08, 6.65, 1.05, 0.2, 0.16, C.stone, 0); cased(t, f, [3.08], 0.8, [[0.75, 3.9]]); leafDoor(t, f, 3.08, 0.8, [0.75, 3.0], C.door, 0.22); for (let k = 0; k < 3; k++) slab(t, f.f, 3.08, k * 0.23, 1.2, 0.23, 0.9 - k * 0.27, C.hard, 0);
        for (let k = 0; k < 7; k++) { slab(t, f.f, bay - 0.84 + k * 0.28, 1.8, 0.2, 0.2, 0.2, C.hard, 0.08); }
      }});
  }
  { // ---- 652: small, a pointed dormer
    const {g, sill, cased} = house(1.2), F = AT[9], L = F.L, c = [1.12, 2.8], w = 1.18, y: [number, number, number] = [g.y(8.1), g.y(8.95), g.y(9.3)], A = y[2], m = L / 2;
    houses.push({k: 9, tag, at: F, wall: C.brown,
      wins: [...cells(c, w, [g.p(3.65, 5.5), g.p(6.0, 7.75)], SASH(3, 3, S)), at(1.2, 1.4, [1.9, 4.25], SASH(3, 4, DF)), at(2.92, 0.82, [1.55, 3.45], DOOR()), at(2.92, 0.82, [3.55, 4.3], SASH(3, 2, DF)), at(0.85, 0.75, [0.1, 1.45], DOOR()), at(1.75, 0.8, [0.75, 1.4], SASH(3, 1, DF))],
      shell: {ridge: g.y(10.4), eaves: A - 0.05, run: 2.4, depth: 10.7}, cornice: {y, proj: 0.4},
      extra: (t, f) => {
        slab(t, f.f, m, A, 1.15, 0.8, 1.7, C.stone, -1.85); poly(t, f.f, m, A + 0.8, [[0.82, 0], [0.82, 0.1], [0, 0.78], [-0.82, 0.1], [-0.82, 0]], 1.8, C.stone, -1.87); slab(t, f.f, m, A + 0.1, 0.76, 0.66, 0.05, C.glass, -0.15); slab(t, f.f, m, A + 0.1, 0.05, 0.66, 0.04, C.stone, -0.1); slab(t, f.f, m, A + 1.05, 0.13, 0.15, 0.9, C.iron, -0.1); for (const e of [-1, 1]) { const q: P2[] = [[e * 0.57, 0], [e * 1.0, 0], [e * 0.82, 0.22], [e * 0.62, 0.72], [e * 0.57, 0.72]]; poly(t, f.f, m, A, e > 0 ? q : q.reverse(), 0.16, C.stone, -0.3); }
        sill(t, f, c, w, [3.65, 6.0]); cased(t, f, [1.2], 1.4, [[1.9, 4.25]]); cased(t, f, [2.92], 0.82, [[1.55, 4.3]]); slab(t, f.f, 2.92, 4.3, 1.1, 0.12, 0.08, C.stone, 0); slab(t, f.f, 1.2, 4.25, 1.64, 0.12, 0.08, C.stone, 0); slab(t, f.f, 1.2, 1.78, 1.6, 0.12, 0.12, C.stone, 0); leafDoor(t, f, 2.92, 0.82, [1.55, 3.45], C.door, 0.22); for (let k = 0; k < 7; k++) slab(t, f.f, 2.92, k * 0.215, 1.2, 0.215, 0.5 + (6 - k) * 0.22, C.hard, 0);
        for (const s of [0.25, 2.0, L - 0.25]) for (const v of [5.75, 8.0]) ringSlab(t, f.f, s, g.y(v) - 0.05, 0.02, 0.1, 0.05, C.iron, 0, 8);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
