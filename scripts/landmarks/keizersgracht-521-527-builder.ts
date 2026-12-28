import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line} from './canal-monument-row-kit';
import {garland, volute} from './canal-gables';
import {festoon, lumps, urn} from './canal-front-kit';
import {anchors, canalRow, cantedBalcony, litBox, paneKinds, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-521-527-footprints.json';

/**
 * Keizersgracht 521 to 527, seen from the canal left to right: a black neck gable with leafy white edges over a cream shop front under a pediment, a
 * red front with a balcony and a white wooden attic, a black front striped with white bands and green awnings, and a brown front with white corner
 * blocks under a tiled mansard. Places and heights off the picture over the canal of 30 January 2023 (TMX7316010203-002951_pano_0018_000081), lowered
 * 0.3 m to the pavement; detail off the boat of 22 January 2021 (001975_pano_0000) and the street cars of 20 February and 27 March 2023.
 */
const C = {brown: 'brick', red: 'ochre', black: 'bronze', cream: 'pink', green: 'green', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.12};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-223', g = photoGrid(0, -0.3);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.16, 0.12, 0.12, col, 0); };
/** a blind pulled half out: a sloping striped cloth and its valance */
const awning = (t: BuildingTools, f: FR, s: number, w: number, y: number) => { const n = 9, p = w / n; for (let k = 0; k < n; k++) { const x = s - w / 2 + p * (k + 0.5), col = k % 2 ? C.stone : C.green; for (const [dy, h, d, o] of [[0, 0.1, 0.14, 0], [-0.1, 0.12, 0.16, 0.08], [-0.22, 0.12, 0.16, 0.18], [-0.44, 0.24, 0.1, 0.3]]) slab(t, f.f, x, y + dy, p, h, d, col, o); } };
/** a white wooden dormer standing on the lijst: its window, posts and a small pediment */
const dormer = (t: BuildingTools, f: FR, s: number, w: number, y: number, h: number, deep: number, peak: number) => { if (w < 1.2) { slab(t, f.f, s, y, w, h, deep, C.stone, -deep); faceWindow(t, f, s, y + 0.1, w - 0.42, h - 0.42, 0, {frame: C.stone, dark: C.glass}); } else litBox(t, f, [s - w / 2, s + w / 2], [y, y + h], 0.1, deep + 0.1, {wall: C.stone, frame: C.stone}, [{s, w: w - 0.2, y: [y + 0.06, y + h - 0.06], ...(w > 1.6 ? {cols: 2} : {}), depth: 0.07}]); slab(t, f.f, s, y + h, w + 0.24, 0.12, deep + 0.3, C.stone, -deep); if (peak) poly(t, f.f, s, y + h + 0.12, [[w / 2 + 0.12, 0], [0, peak], [-w / 2 - 0.12, 0]], deep + 0.2, C.stone, -deep); };
const lintel = (t: BuildingTools, f: FR, s: number, w: number, y: number) => { poly(t, f.f, s, y, [[w / 2, 0], [w / 2 + 0.16, 0.32], [0.16, 0.42], [-0.16, 0.42], [-w / 2 - 0.16, 0.32], [-w / 2, 0]], 0.08, C.stone, 0); slab(t, f.f, s, y + 0.02, 0.24, 0.48, 0.14, C.stone, 0); };

export function buildKeizersgracht521527(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 521
    const c = [1.52, 4.4], c3 = [1.1, 3.0, 4.88], m = 2.98, L = 6.02, w = 1.55, W = SASH(2, 2, E);
    houses.push({k: 3, tag, at: line([-20.4, -8.79], [-16.04, -4.64]), wall: C.black, pui: [4.3, C.cream],
      wins: [...cells(c, w, [g.p(4.95, 7.2), g.p(7.9, 9.75)], W), ...cells([c3[0], c3[2]], 0.82, [g.p(10.7, 12.25)], SASH(1, 1, E)), at(c3[1], 1.4, g.p(10.35, 12.3), W), ...cells([0.72, 5.32], 0.85, [[0.2, 2.65]], DOOR()), ...cells([0.72, 5.32], 0.85, [[2.78, 3.75]], SASH(1, 1, DF)).map(v => ({...v, head: {spring: 3.5, segmental: true}})), ...cells([2.2, 3.85], 1.4, [[1.05, 3.85]], SASH(1, 1, DF)).map(v => ({...v, head: {spring: 3.6, segmental: true}}))],
      shell: {ridge: 16.6, depth: 28}, gable: {axis: m, neckHalf: 1.3, shoulderY: g.y(13.7), footY: g.y(12.85), clawTopY: g.y(16.6), corniceY: g.y(17.3), corniceH: 0.2, corniceHalf: 1.42, apexY: g.y(17.55), crown: 'segment', neck: {scroll: 0.3, wingTop: 0.24, lights: [{s: m, w: 1.2, y: g.p(13.1, 14.7), cols: 2, rows: 2, depth: 0.2, sill: C.stone}, {s: m, w: 0.74, y: g.p(15.4, 16.5), cols: 1, rows: 1, depth: 0.2, sill: C.stone}]}},
      extra: (t, f) => {
        for (const e of [-1, 1] as const) { for (const [x, y, r] of [[1.45, 16.3, 0.13], [1.5, 15.75, 0.15], [1.58, 15.2, 0.16], [1.72, 14.7, 0.17], [2.05, 14.3, 0.16]]) { volute(t, f.f, m + e * x, g.y(y), r, e, C.stone, {out: 0.03, d: 0.08, back: 0.12}); lumps(t, f.f, m + e * (x + 0.08), g.y(y) - 0.18, 0, [[0, 0, r * 0.8, 1, 1.1, 0.9]], C.stone); } garland(t, f.f, m + e * 0.62, g.y(16.75), 1.35, 0.18, C.stone, 0.03); festoon(t, f.f, m + e * 0.6, m + e * 0.1, g.y(16.85), 0.1, C.stone, 0.04); }
        lumps(t, f.f, m, g.y(16.95), 0.04, [[0, 0, 0.17, 1, 1.1, 0.7]], C.stone); drawHoistBeam(t, f, m, g.y(17.1), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.05, hook: {}});
        sills(t, f, c, w, [7.9], C.frame); anchors(t, f, [0.2, 2.96, 5.8].map((s): [number, number] => [s, g.y(7.55)]), C.iron);
        // the shop front: slender posts, a moulded lid, a low broken pediment with a vase
        longBand(t, f, 0, L, 4.12, 4.32, 0.18, C.cream); longBand(t, f, 0, L, 4.32, 4.46, 0.36, C.cream); for (const s of [0.13, 1.3, 3.02, 4.74, 5.89]) slab(t, f.f, s, 0.1, 0.2, 4.02, 0.14, C.cream, 0); longBand(t, f, 1.4, 4.65, 0.82, 0.96, 0.16, C.cream); for (const half of [[[2.3, 0], [2.4, 0.13], [0.25, 0.6], [0.25, 0.46]], [[-0.25, 0.46], [-0.25, 0.6], [-2.4, 0.13], [-2.3, 0]]] as [number, number][][]) poly(t, f.f, m, 4.46, half, 0.3, C.cream, 0); slab(t, f.f, m, 4.46, 0.5, 0.5, 0.26, C.cream, 0); urn(t, f.f, m, 4.94, 0.62, C.cream, 0.14);
      }});
  }
  { // ---- 523
    const c = [1.2, 2.98, 4.78], m = 2.98, L = 6.03, w = 1.16, K = SASH(1, 2, E), top = g.y(12.5);
    houses.push({k: 2, tag, at: line([-16.04, -4.64], [-11.65, -0.51]), wall: C.red, pui: [3.95, C.hard],
      wins: [at(c[0], 1.02, [0.2, 2.9], DOOR()), ...cells(c.slice(1), w, [[1.45, 2.95]], SASH(1, 2, DF)), ...cells(c, w, [g.p(4.45, 7.35)], K), ...cells([c[0], c[2]], w, [g.p(8.55, 11.25)], K), at(m, w, g.p(8.05, 11.25), SASH(2, 2, E))],
      shell: {ridge: 16.3, eaves: top - 0.05, run: 3.2, depth: 27}, cornice: {y: [g.y(11.5), g.y(12.1), top], proj: 0.55, consoles: [0.2, 0.55, 2.1, 2.45, 3.5, 3.85, 5.45, 5.8]},
      extra: (t, f) => {
        for (const y of [0.9, 1.75, 2.6, 3.2]) for (const [a, z] of [[0, 0.62], [1.78, 2.34], [3.62, 4.14], [5.42, L]]) slab(t, f.f, (a + z) / 2, y, z - a, 0.05, 0.05, C.hard, 0); longBand(t, f, 0, L, 3.85, 4.05, 0.16, C.hard); longBand(t, f, 0, L, 3.15, 3.25, 0.08, C.hard); sills(t, f, [c[0], c[2]], w, [8.55], C.hard); cantedBalcony(t, f, m, 2.35, g.y(7.98), 0.85, {slab: C.hard, rail: C.iron}, {foot: 0.6, h: 0.95});
        dormer(t, f, m, 1.95, top, 2.35, 2.6, 0.72); for (const s of [1.02, 4.95]) dormer(t, f, s, 1.35, top, 1.25, 1.5, 0); for (const e of [-1, 1] as const) volute(t, f.f, m + e * 1.22, top + 0.28, 0.24, e, C.stone, {out: 0, d: 0.08, back: 0.2}); drawHoistBeam(t, f, m, top + 2.3, {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.2, hook: {}});
      }});
  }
  { // ---- 525
    const c = [1.22, 3.02, 4.82], m = 3.02, L = 6.01, w = 1.32, T = SASH(1, 2, E), top = g.y(13.35);
    houses.push({k: 1, tag, at: line([-11.65, -0.51], [-7.29, 3.63]), wall: C.black, pui: [1.45, C.hard],
      wins: [...cells([1.0, 5.02], 1.0, [[0.2, 2.85]], DOOR()), ...cells([1.0, 5.02], 1.0, [[3.0, 4.05]], SASH(1, 1, E)), ...cells([2.42, 3.62], 1.12, [[1.75, 4.05]], SASH(1, 2, E)), ...cells(c, w, [g.p(5.65, 7.95), g.p(9.45, 11.45)], T)],
      shell: {ridge: 16.0, eaves: top - 0.05, run: 1.2, depth: 26.4}, cornice: {y: [g.y(12.2), g.y(12.95), top], proj: 0.55, consoles: [0.35, 1.95, 2.3, 3.75, 4.1, 5.7]},
      extra: (t, f) => {
        for (const y of [3.0, 4.15, g.y(5.55), g.y(7.55), g.y(9.35), g.y(10.95)]) for (const [a, z] of y < 4.5 ? [[0, 0.44], [1.56, 1.8], [4.24, 4.46], [5.58, L]] : [[0, 0.5], [1.94, 2.3], [3.74, 4.1], [5.54, L]]) slab(t, f.f, (a + z) / 2, y, z - a, 0.16, 0.06, C.stone, 0); for (const s of [0.55, 1.0, 1.45, 1.95, 3.02, 4.1, 4.57, 5.02, 5.47]) poly(t, f.f, s, 4.18, [[0.07, 0], [0.12, 0.36], [-0.12, 0.36], [-0.07, 0]], 0.12, C.stone, 0);
        for (const y of [8.15, 11.65]) for (const s of c) awning(t, f, s, 1.62, g.y(y)); longBand(t, f, 0, L, 1.35, 1.5, 0.1, C.hard); slab(t, f.f, m, 1.55, 2.5, 0.14, 0.16, C.stone, 0);
        dormer(t, f, m, 1.5, top, 1.75, 1.6, 0.5); for (const s of [0.95, 5.1]) dormer(t, f, s, 1.05, top, 1.2, 1.1, 0); for (const e of [-1, 1] as const) volute(t, f.f, m + e * 0.95, top + 0.24, 0.2, e, C.stone, {out: 0, d: 0.08, back: 0.2}); drawHoistBeam(t, f, m, top + 1.72, {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.2, hook: {}});
      }});
  }
  { // ---- 527
    const c = [1.88, 4.4], L = 6.1, w = 1.36, top = g.y(14.55), W = SASH(2, 2, E);
    houses.push({k: 0, tag, at: line([-7.29, 3.63], [-2.87, 7.84]), wall: C.brown, pui: [2.95, C.hard],
      wins: [at(1.95, 1.05, [0.2, 2.25], DOOR()), at(4.4, 1.3, [1.05, 2.35], SASH(1, 1, E)), ...cells(c, w, [g.p(3.5, 6.0)], W), ...cells(c, w, [g.p(7.5, 9.7)], W), ...cells(c, w, [g.p(10.9, 12.95)], W)],
      shell: {ridge: g.y(16.3), eaves: top - 0.05, run: 0.9, depth: 25}, cornice: {y: [g.y(13.55), g.y(14.05), top], proj: 0.55},
      extra: (t, f) => {
        longBand(t, f, 0, L, 2.85, 3.02, 0.14, C.hard); longBand(t, f, 0, L, g.y(7.0), g.y(7.25), 0.16, C.stone); for (const s of c) { lintel(t, f, s, w, g.y(6.05)); lintel(t, f, s, w, g.y(9.78)); lintel(t, f, s, w, g.y(13.0)); awning(t, f, s, 1.7, g.y(9.72)); awning(t, f, s, 1.7, g.y(12.98)); } sills(t, f, c, w, [10.9], C.stone);
        for (const s of [0.13, L - 0.13]) for (let k = 0; k < 4; k++) slab(t, f.f, s, g.y(3.65 + k * 0.78), 0.26, 0.28, 0.06, C.stone, 0); for (const s of [0.28, L - 0.28]) for (const y of [7.25, 13.05]) slab(t, f.f, s, g.y(y) - 0.45, 0.42, 0.6, 0.18, C.stone, 0); anchors(t, f, [0.45, 3.14, 5.7].flatMap(s => [6.5, 10.2].map((y): [number, number] => [s, g.y(y)])), C.iron); for (const e of [-0.68, 0.68]) slab(t, f.f, 1.95 + e, 0.1, 0.2, 2.35, 0.1, C.hard, 0); slab(t, f.f, 1.95, 2.35, 1.6, 0.16, 0.14, C.hard, 0);
        for (const s of [1.75, 4.25]) dormer(t, f, s, 1.35, top, 1.35, 0.9, 0.3); drawHoistBeam(t, f, 4.25, top + 1.3, {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.2, hook: {}});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
