import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps, urn} from './canal-front-kit';
import {anchors, canalRow, clawLeaves, doorSteps, leafDoor, ovalLight, photoGrid, puiPosts, rowParts, weldCorners, windowRail, type CanalHouse, type HouseGable, type RowSource} from './canal-house';
import source from './keizersgracht-790-802-footprints.json';

/**
 * Keizersgracht 790 to 802, seven fronts east of the six gables. 802 a coach house of about 1890 in red brick with white stripes and broad arches; 800
 * white with curved hoods over its windows; 798 white and narrow; 796 small and brown with one window under the lijst; 794 a tall gable with hollow sides, a flat
 * lijst and carved oval lights; 792 white with a denticulated lijst; 790 a leafy neck gable with oval lights. Heights and places off the boat of 22 January
 * 2021 (TMX7316010203-001974_pano_0000_001451 to _001463), raised 0.7 m to the pavement; ground floors off the street cars of 2016 to 2023.
 */
const C = {brown: 'greyBrick', warm: 'red', white: 'pink', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = source as unknown as RowSource, tag = 'w03-343', g = photoGrid(0, 0.7);
/** 802 without the little piers the map draws before its front: the piers are drawn as piers */
const raw = weldCorners({...src, nativeRings: src.nativeRings.map((r, k) => k === 4 ? [r[0], r[1], r[22], r[23], r[24]] : r)}), R = raw.nativeRings;
const P = [R[4][1], R[4][2], R[5][0], R[6][0], R[2][3], R[1][0], R[0][1], R[0][4]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));

export function buildKeizersgracht790802(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap, cased} = rowParts(g.y, C);
  { // ---- 802: the coach house
    const F = AT[0], L = F.L, m = L / 2, big = [m - 1.33, m + 1.33], small = [m - 3.55, m + 3.55], up = [m - 3.5, m - 1.25, m + 1.25, m + 3.5], y: [number, number, number] = [g.y(12.25), g.y(12.6), g.y(12.95)];
    houses.push({k: 4, tag, at: F, wall: C.warm, pui: [0.7, C.hard],
      wins: [...cells(big, 1.85, [[4.4, 6.3]], SASH(3, 1, {...S, bars: [1.25]}), 0.35), ...cells(small, 0.95, [[4.05, 5.35]], SASH(2, 1, {...S, bars: [0.85]}), 0.12), ...cells(big, 1.85, [[0.15, 1.4]], DOOR()), ...cells(big, 1.85, [[1.5, 2.95]], SASH(6, 1, DF)), ...cells(big, 1.85, [[3.15, 3.75]], SASH(4, 1, S)), ...cells(small, 0.9, [[0.15, 2.95]], DOOR(), 0.12), ...cells(up, 1.4, [g.p(7.45, 9.95)], SASH(2, 1, {...S, bars: [1.65]})), ...cells(up, 1.25, [g.p(11.05, 12.15)], SASH(2, 1, S))],
      shell: {ridge: g.y(16.0), eaves: y[2] - 0.05, run: 4.2, depth: 12.2}, cornice: {y, proj: 0.6, consoles: [0.2, m - 2.4, m, m + 2.4, L - 0.2]},
      extra: (t, f) => {
        const piers = [0.22, m - 2.72, m, m + 2.72, L - 0.22]; // the striped piers and the white blocks round the arches
        for (const s of piers) { slab(t, f.f, s, 0, 0.42, 6.75, 0.16, C.warm, 0); slab(t, f.f, s, 0, 0.5, 0.75, 0.2, C.hard, 0); for (let k = 0; k < 9; k++) slab(t, f.f, s, 1.05 + k * 0.62, 0.45, 0.2, 0.2, C.stone, 0); lumps(t, f.f, s, 6.95, 0.16, [[0, 0, 0.2, 0.9, 1.4, 0.8]], C.stone); }
        for (const s of big) for (const e of [-1, 1]) for (let k = 0; k < 4; k++) slab(t, f.f, s + e * (0.93 + 0.06), 4.45 + k * 0.42, 0.16, 0.18, 0.07, C.stone, 0); for (const s of big) { const arc = (h: number, r: number): P2[] => Array.from({length: 9}, (_, k) => { const u = 1 - k / 4; return [u * (0.93 + r), h + 0.35 * (1 - u * u)]; }); poly(t, f.f, s, 5.95, [...arc(0.36, 0.12), ...arc(0.04, 0).reverse()], 0.06, C.hard, 0); for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) slab(t, f.f, s + u * 0.98, 6.0 + 0.35 * (1 - u * u), 0.16, 0.32, 0.12, C.stone, 0); }
        longBand(t, f, piers[1] - 0.2, piers[3] + 0.2, 3.95, 4.18, 0.45, C.stone); longBand(t, f, 0, L, 6.75, 6.95, 0.12, C.stone); longBand(t, f, 0, L, 7.2, 7.5, 0.24, C.stone); longBand(t, f, 0, L, 7.5, 7.66, 0.4, C.hard); longBand(t, f, 0, L, 5.75, 5.9, 0.06, C.stone);
        for (const s of big) for (let k = 0; k < 4; k++) slab(t, f.f, s + (k - 1.5) * 0.44, 0.3, 0.34, 0.95, 0.04, C.door, -0.11); for (const s of small) leafDoor(t, f, s, 0.9, [0.15, 2.8], C.door, 0.22);
        sill(t, f, up, 1.4, [7.45]); for (const s of up) { slab(t, f.f, s, g.y(10.0), 1.7, 0.12, 0.06, C.stone, 0); poly(t, f.f, s, g.y(10.12), [[0.85, 0], [0.6, 0.38], [0, 0.55], [-0.6, 0.38], [-0.85, 0]], 0.05, C.warm, 0.02); slab(t, f.f, s, g.y(10.15), 0.24, 0.6, 0.12, C.stone, 0); }
        // the white attic round its four windows
        const y0 = g.y(10.95), y1 = g.y(12.2), h = 0.64; let from = 0; for (const s of [...up, L + h]) { if (s - h - from > 0.05) longBand(t, f, from, s - h, y0, y1, 0.05, C.stone); from = s + h; } longBand(t, f, 0, L, y0 - 0.12, y0, 0.12, C.stone);
      }});
  }
  { // ---- 800: white, curved hoods
    const F = AT[1], L = F.L, c = [1.38, 3.34], w = 1.28, y: [number, number, number] = [g.y(14.9), g.y(15.7), g.y(16.15)];
    houses.push({k: 3, tag, at: F, wall: C.white,
      wins: [...cells(c, w, [g.p(2.5, 5.35), g.p(6.5, 8.8), g.p(9.8, 11.55), g.p(12.55, 13.8)], SASH(2, 1, {...DF, bars: [1.4]}), 0.12), at(c[0], 1.15, [0.1, 2.3], DOOR()), at(c[1], 1.25, [0.8, 2.25], SASH(2, 1, DF))],
      shell: {ridge: y[2] + 0.4, eaves: y[2] - 0.05, run: 1.4, depth: 11.4}, cornice: {y, proj: 0.6},
      extra: (t, f) => {
        sill(t, f, c, w, [2.5, 6.5, 9.8, 12.55]); for (const s of c) for (const v of [5.35, 8.8, 11.55, 13.8]) { for (const [x, h] of [[0, 0.2], [0.42, 0.13], [0.7, 0.04]] as P2[]) for (const e of x ? [-1, 1] : [1]) slab(t, f.f, s + e * x, g.y(v) + 0.06 + h, x === 0.7 ? 0.24 : 0.44, 0.1, 0.16, C.stone, 0); if (v < 6) lumps(t, f.f, s, g.y(v) + 0.42, 0.08, [[0, 0, 0.14, 1.8, 0.7, 0.6]], C.stone); }
        for (const s of c) windowRail(t, f, s, w, g.y(6.55), 0.4, C.iron, {out: 0.06}); longBand(t, f, 0, L, 2.62, 2.78, 0.1, C.stone); leafDoor(t, f, c[0], 1.15, [0.1, 2.3], C.door, 0.22);
      }});
  }
  { // ---- 798: white and narrow on a grey foot
    const F = AT[2], L = F.L, c = [0.93, 2.62], w = 1.08, y: [number, number, number] = [g.y(13.0), g.y(13.9), g.y(14.35)];
    houses.push({k: 5, tag, at: F, wall: C.white, pui: [3.0, C.hard],
      wins: [...cells(c, w, [[3.25, g.y(4.95)], g.p(5.75, 7.65), g.p(8.4, 10.3), g.p(11.2, 12.6)], SASH(1, 1, {...DF, bars: [0.95]})), at(c[0], 1.1, [0.9, 2.45], SASH(3, 1, DF)), at(c[1], 1.15, [0.15, 2.5], DOOR())],
      shell: {ridge: y[2] + 0.2, eaves: y[2] - 0.05, run: 0.8, depth: 10.9}, cornice: {y, proj: 0.5},
      extra: (t, f) => { sill(t, f, c, w, [5.75, 8.4, 11.2]); cap(t, f, 0, L, 2.9); for (const s of c) for (const v of [4.95, 7.65, 10.3, 12.6]) slab(t, f.f, s, g.y(v) + 0.06, w + 0.24, 0.12, 0.1, C.stone, 0); for (const e of [-1, 1]) leafDoor(t, f, c[1] + e * 0.27, 0.55, [0.15, 2.5], C.door, 0.12); }});
  }
  { // ---- 796: small and brown
    const F = AT[3], L = F.L, c = [1.02, 2.68], w = 1.3, y: [number, number, number] = [g.y(12.05), g.y(12.95), g.y(13.35)];
    houses.push({k: 6, tag, at: F, wall: C.brown, pui: [1.75, C.hard],
      wins: [...cells(c, w, [g.p(4.75, 7.05), g.p(7.95, 9.75)], SASH(1, 1, {...S, bars: [1.4]})), at(1.92, 1.25, g.p(10.55, 11.8), SASH(2, 1, S)), at(0.78, 0.85, [1.7, 3.7], DOOR()), at(0.78, 0.85, [3.85, 4.4], SASH(1, 1, S)), at(2.6, 1.55, [2.2, 4.45], SASH(2, 1, {...S, bars: [1.5]})), at(2.7, 1.2, [0.35, 1.35], SASH(2, 1, DF))],
      shell: {ridge: y[2] + 0.5, eaves: y[2] - 0.05, run: 1.8, depth: 11.2}, cornice: {y, proj: 0.5},
      extra: (t, f) => { sill(t, f, c, w, [4.75, 7.95]); sill(t, f, [1.92], 1.25, [10.55]); cap(t, f, 1.4, L, 1.65); slab(t, f.f, 2.6, 2.07, 1.7, 0.12, 0.14, C.stone, 0); windowRail(t, f, 2.6, 1.6, 2.15, 0.25, C.iron, {out: 0.2}); leafDoor(t, f, 0.78, 0.85, [1.7, 3.7], C.door, 0.22); doorSteps(t, f, 0.78, 0.95, 1.65, 1, C); }});
  }
  { // ---- 794: the tall gable with hollow sides
    const F = AT[4], L = F.L, m = L / 2, c = [1.45, m, L - 1.45], w = 1.42, H = L / 2 - 0.1, side: P2[] = [[H, g.y(14.85)], [2.75, g.y(15.1)], [2.1, g.y(15.7)], [1.65, g.y(16.6)], [1.42, g.y(17.5)], [1.32, g.y(18.2)]];
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [3.15, C.hard],
      wins: [...cells(c, w, [[3.4, g.y(5.7)], g.p(7.25, 9.65)], SASH(2, 1, {...S, bars: [1.55]})), ...cells([c[0], c[2]], w, [g.p(10.55, 12.3)], SASH(2, 1, {...S, bars: [0.9]})), at(m, w, g.p(10.4, 12.3), SASH(2, 1, {...S, bars: [1.2]})), ...cells([1.3, m], 1.5, [[0.55, 2.4]], SASH(3, 1, DF)), at(L - 1.2, 1.55, [0.2, 2.3], DOOR())],
      shell: {ridge: g.y(17.4), depth: 11.6},
      gable: {axis: m, neckHalf: 1.32, shoulderY: g.y(14.85), footY: g.y(12.9), clawTopY: g.y(18.1), corniceY: g.y(18.2), corniceH: 0.1, corniceHalf: 1.4, apexY: g.y(18.7), crown: 'segment', hoist: g.y(17.75), step: {swept: true, coping: 0.12, steps: side, lights: [{s: m, w: 1.42, y: g.p(13.2, 14.75)}]}},
      extra: (t, f) => {
        for (const e of [-1, 1]) for (let k = 0; k < side.length - 1; k++) { const [x, y] = side[k], [u, v] = side[k + 1], q: P2[] = [[e * x, y], [e * (x + 0.05), y + 0.07], [e * (u + 0.07), v + 0.05], [e * u, v]]; poly(t, f.f, m, 0, e > 0 ? q : q.reverse(), 0.5, C.hard, -0.45); }
        slab(t, f.f, m, g.y(18.25), 2.8, 0.2, 0.55, C.stone, -0.42); slab(t, f.f, m, g.y(18.45), 3.0, 0.24, 0.68, C.stone, -0.45);
        for (const e of [-1, 1]) { slab(t, f.f, m + e * (H - 0.28), g.y(14.85), 0.62, 0.14, 0.6, C.stone, -0.42); slab(t, f.f, m + e * (H - 0.2), g.y(14.98), 0.4, 0.62, 0.4, C.stone, -0.36); slab(t, f.f, m + e * (H - 0.2), g.y(15.6), 0.52, 0.12, 0.5, C.stone, -0.4); ovalLight(t, f, m + e * 2.28, g.y(13.98), C, 1.25); }
        // the attic light's glass, and the loft hatch in its carved garland
        slab(t, f.f, m, g.y(13.3), 1.2, 1.35, 0.04, C.glass, 0.11);
        slab(t, f.f, m, g.y(15.6), 1.16, 1.32, 0.05, C.stone, 0); slab(t, f.f, m, g.y(15.7), 0.94, 1.12, 0.04, C.glass, 0.05); for (const e of [-1, 1]) lumps(t, f.f, m + e * 0.86, g.y(16.6), 0.04, Array.from({length: 7}, (_, k): [number, number, number, number, number, number] => [e * (k % 2 ? 0.05 : -0.03), 1.0 - k * 0.31, 0.15, 0.75, 1.2, 0.5]), C.stone); lumps(t, f.f, m, g.y(17.35), 0.04, [[-0.5, 0.1, 0.17, 1.6, 0.6, 0.5], [0.5, 0.1, 0.17, 1.6, 0.6, 0.5]], C.stone);
        anchors(t, f, [0.2, 2.55, L - 2.55, L - 0.2].flatMap(s => [g.y(9.9), g.y(12.7)].map((v): P2 => [s, v])), C.iron); sill(t, f, c, w, [7.25]); sill(t, f, [c[0], c[2]], w, [10.55]); sill(t, f, [m], w, [10.4, 13.2]); for (const s of c) slab(t, f.f, s, 3.27, w + 0.14, 0.12, 0.12, C.stone, 0); cap(t, f, 0, L, 3.0); for (const e of [-1, 1]) leafDoor(t, f, L - 1.2 + e * 0.37, 0.75, [0.2, 2.3], C.door, 0.12); puiPosts(t, f, [[L - 2.15, 0.28], [L - 0.25, 0.28]], 0, 2.9, C.hard, 0.12);
      }});
  }
  { // ---- 792: white, a denticulated lijst
    const F = AT[5], L = F.L, c = [1.48, 3.55], w = 1.35, y: [number, number, number] = [g.y(14.75), g.y(15.65), g.y(16.1)];
    houses.push({k: 1, tag, at: F, wall: C.white, pui: [3.5, C.hard],
      wins: [...cells(c, w, [[3.75, g.y(6.0)], g.p(7.15, 9.25), g.p(10.2, 11.8), g.p(12.75, 14.05)], SASH(2, 1, {...DF, bars: [1.5]})), at(c[0], 1.3, [0.2, 2.75], DOOR()), at(c[1], 1.4, [0.8, 2.8], SASH(2, 1, DF))],
      shell: {ridge: g.y(17.2), eaves: y[2] - 0.05, run: 2, depth: 11.8}, cornice: {y, proj: 0.55, dentils: 0.36},
      extra: (t, f) => { sill(t, f, c, w, [7.15, 10.2, 12.75]); for (const s of c) { for (const v of [7.2, 10.25]) windowRail(t, f, s, w, g.y(v), 0.5, C.iron, {out: 0.1}); windowRail(t, f, s, w + 0.5, 3.85, 0.12, C.iron, {out: 0.25, bars: 4}); for (const v of [6.0, 9.25, 11.8]) slab(t, f.f, s, g.y(v) + 0.08, w + 0.3, 0.12, 0.14, C.stone, 0); } cap(t, f, 0, L, 3.4); longBand(t, f, 0, L, 2.95, 3.1, 0.06, C.hard); anchors(t, f, [0.2, L / 2, L - 0.2].flatMap(s => [g.y(6.4), g.y(9.55)].map((v): P2 => [s, v])), C.iron); for (const e of [-1, 1]) leafDoor(t, f, c[0] + e * 0.31, 0.62, [0.2, 2.75], C.door, 0.12); slab(t, f.f, L / 2 - 0.2, 2.2, 0.2, 0.55, 0.24, C.iron, 0.05); }});
  }
  { // ---- 790: the leafy neck gable
    const F = AT[6], L = F.L, c = [1.0, 2.5, 4.0], w = 1.1, m = 2.5;
    const gable: HouseGable = {axis: m, neckHalf: 1.18, shoulderY: g.y(14.2), footY: g.y(14.0), clawTopY: g.y(16.85), corniceY: g.y(17.0), corniceH: 0.26, corniceHalf: 1.42, apexY: g.y(17.95), crown: 'segment', hoist: g.y(16.45), neck: {scroll: 0.16, wingTop: 0.16, ledge: true, lights: [{s: m, w: 0.95, y: g.p(14.35, 15.4), cols: 1, rows: 1, depth: 0.06, sill: C.stone}]}};
    houses.push({k: 0, tag, at: F, wall: C.brown, pui: [3.45, C.hard],
      wins: [...cells(c, w, [g.p(6.4, 9.1), g.p(9.75, 11.6)], SASH(1, 1, {...S, bars: [1.2]})), at(m, 1.08, g.p(12.6, 13.9), SASH(2, 1, S)), ...cells(c, w, [[3.65, g.y(5.6)]], SASH(1, 1, {...S, bars: [1.85]})), ...cells(c.slice(0, 2), 1.05, [[1.0, 2.65]], SASH(3, 1, DF)), at(c[2] + 0.1, 1.0, [0.2, 2.6], DOOR())],
      shell: {ridge: g.y(16.6), depth: 10.7}, gable,
      extra: (t, f) => { sill(t, f, c, w, [6.4, 9.75]); sill(t, f, [m], 1.08, [12.6]); for (const s of c) slab(t, f.f, s, 3.52, w + 0.14, 0.12, 0.12, C.stone, 0); clawLeaves(t, f, gable, 7, C.stone); for (const s of [0.9, 4.1]) ovalLight(t, f, s, g.y(13.1), C, 0.95); for (const s of [0.24, L - 0.24]) urn(t, f.f, s, g.y(14.2), 0.55, C.stone, -0.18); cap(t, f, 0, L, 3.32); for (const s of [0.25, 1.75, 3.25]) slab(t, f.f, s, 1.5, 0.26, 0.9, 0.05, C.hard, 0); leafDoor(t, f, c[2] + 0.1, 1.0, [0.2, 2.6], C.door, 0.22); cased(t, f, [c[2] + 0.1], 1.0, [[0.2, 2.6]]); ringSlab(t, f.f, 0.25, 3.0, 0.08, 0.16, 0.05, C.hard, 0.02, 8); }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
