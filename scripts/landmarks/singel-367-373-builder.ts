import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {anchors, canalRow, dome, leafDoor, lidDormer, paneKinds, photoGrid, plainFronts, puiPosts, rowParts, weldCorners, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-367-373-footprints.json';

/**
 * Singel 367 to 373, from the left: 367 the low bookshop with a gable stone; 369 a brown bell gable over a white shop front; 371 three bays under a white lijst
 * with a hoist dormer; 373 the grand cafe of about 1900, red brick with stone lintels and three-light windows under a wide eave with an ochre frieze, a glass
 * canopy on the canal, and the same front again on the Spuistraat over two open bays. The boat of 22 January 2021 (TMX7316010203-001975_pano_0000_001392 to
 * 1394) draws it 7 % too large and half a metre low (against the 3DBAG roof and the street cars), hence `Y`; the Spuistraat side off
 * TMX7316010203-002932_pano_0001_000222.
 */
const C = {brick: 'greyBrick', red: 'bronze', tan: 'pink', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', ochre: 'ochre', grey: 'red'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045}, DF = {frame: C.dark, edge: 0.07};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = weldCorners(source as unknown as RowSource, 0.09), tag = 'w01-278', Y = (y: number) => y * 0.93 + 0.5, p = (a: number, z: number): P2 => [Y(a), Y(z)];
const P: P2[] = [[-8.69, -0.51], [-9.3, 4.13], [-9.87, 8.5], [-10.44, 12.62], [-11.95, 23.52]];
const AT = P.slice(1).map((q, i) => line(P[i], q)), SPUI = line([14.59, 15.56], [15.25, 5.05]), raw = plainFronts(src, [...AT.map((F, i) => ({k: i, at: F})), {k: 3, at: SPUI}], 0.6);

export function buildSingel367373(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(photoGrid(0, 0).y, C);
  { // ---- 367: the bookshop
    const F = AT[0], L = F.L, c = [1.3, 3.25], w = 1.16, y: [number, number, number] = [Y(9.45), Y(10.05), Y(10.5)], top = 3.55;
    houses.push({k: 0, tag, at: F, wall: C.tan, pui: [top, C.grey],
      wins: [...cells(c, w, [p(4.1, 6.1)], SASH(2, 1, {...S, bars: [1.25]})), ...cells(c, w, [p(7.1, 9.0)], SASH(2, 1, {...S, bars: [1.2]})), at(0.72, 0.78, [0.12, 1.95], DOOR()), at(1.75, 0.78, [0.12, 1.95], DOOR()), ...cells([0.72, 1.75], 0.8, [[2.1, 3.15]], SASH(1, 1, {...DF, frame: C.grey})), retailBay(3.52, 1.85, [0.75, 2.85], {signs: {main: {y0: 2.95, y1: 3.35, outM: 0.08}}})],
      shell: {ridge: 12.8, eaves: y[2] - 0.05, run: 3.2, depth: 9.5}, cornice: {y, proj: 0.45},
      extra: (t, f) => {
        sill(t, f, c, w, [Y(4.1), Y(7.1)]); longBand(t, f, 0, L, top - 0.1, top + 0.05, 0.22, C.grey); puiPosts(t, f, [[0.14, 0.24], [1.24, 0.16], [2.38, 0.24], [L - 0.1, 0.18]], 0, top - 0.1, C.grey, 0.12);
        for (const s of [0.72, 1.75]) { leafDoor(t, f, s, 0.78, [0.12, 1.95], C.door, 0.1); for (const e of [-1, 1]) poly(t, f.f, s, 2.62, [[-0.36, 0.0], [0, e * 0.48], [0.36, 0.0], [0.3, 0], [0, e * 0.4], [-0.3, 0]], 0.03, C.stone, -0.1); }
        slab(t, f.f, 2.28, 3.75, 0.55, 0.55, 0.08, C.stone, 0); slab(t, f.f, 2.28, 3.88, 0.28, 0.3, 0.05, C.hard, 0.08); lidDormer(t, f, 2.4, y[2], 1.15, 1.25, {stone: C.stone, fill: C.stone, dark: C.dark}, {beam: 0.7}); anchors(t, f, [0.35, 2.28, L - 0.3].map((s): P2 => [s, Y(6.6)]), C.iron);
      }});
  }
  { // ---- 369: the bell gable
    const F = AT[1], L = F.L, c = [0.85, 2.2, 3.55], w = 0.96, m = 2.2, top = 4.0;
    houses.push({k: 1, tag, at: F, wall: C.brick, pui: [top, C.stone],
      wins: [...cells(c, w, [[4.6, 6.4], [7.15, 8.65], [9.4, 10.8]], SASH(2, 2, S)), ...cells(c, 0.92, [[11.45, 12.55]], SASH(2, 2, S)), at(0.5, 0.62, [0.15, 2.4], DOOR()), at(1.3, 0.68, [0.15, 2.4], DOOR()), ...cells([0.5, 1.3], 0.66, [[2.55, 3.4]], SASH(1, 1, S)), retailBay(3.05, 2.1, [1.15, 3.4], {signs: {main: {y0: 3.46, y1: 3.76, outM: 0.12}}})],
      shell: {ridge: 15.1, depth: 11}, gable: {axis: m, neckHalf: 0.85, shoulderY: 13.0, footY: 12.7, clawTopY: 14.75, corniceY: 14.85, corniceH: 0.12, corniceHalf: 0.98, apexY: 15.4, crown: 'segment', hoist: 14.45, bell: {feet: {kind: 'scroll', r: 0.26}, band: 0.12, lights: [{s: m, w: 0.72, y: [12.95, 13.85], cols: 2, sill: C.stone, depth: 0.06}]}},
      extra: (t, f) => { sill(t, f, c, w, [4.6, 7.15, 9.4, 11.45]); longBand(t, f, 0, L, 3.42, 3.8, 0.1, C.stone); longBand(t, f, 0, L, 3.8, 4.02, 0.3, C.stone); puiPosts(t, f, [[0.1, 0.18], [0.9, 0.14], [1.82, 0.24], [L - 0.12, 0.22]], 0, 3.42, C.stone, 0.12); for (const s of [0.5, 1.3]) leafDoor(t, f, s, 0.64, [0.15, 2.4], C.door, 0.18); slab(t, f.f, 3.05, 0.25, 1.9, 0.8, 0.05, C.stone, 0); for (const e of [-0.63, 0, 0.63]) slab(t, f.f, 3.05 + e, 0.4, 0.5, 0.52, 0.04, C.dark, 0.06); anchors(t, f, [1.52, 2.88].flatMap(s => [6.8, 9.05, 11.1].map((v): P2 => [s, v])), C.iron); }});
  }
  { // ---- 371: three bays, a white hoist dormer
    const F = AT[2], L = F.L, c = [0.75, 2.05, 3.38], w = 1.0, y: [number, number, number] = [Y(10.45), Y(11.6), Y(12.1)], top = Y(5.1);
    houses.push({k: 2, tag, at: F, wall: C.brick, pui: [top, C.stone],
      wins: [...cells(c, w, [p(5.55, 7.55)], SASH(1, 1, {...S, bars: [1.3]})), ...cells(c, w, [p(8.4, 10.1)], SASH(1, 1, {...S, bars: [1.1]})), at(0.75, 1.1, [3.2, 4.4], SASH(2, 1, {...DF, frame: C.stone})), at(2.05, 0.95, [3.2, 4.4], SASH(1, 1, {...DF, frame: C.stone})), at(3.35, 1.1, [3.2, 4.4], SASH(2, 1, {...DF, frame: C.stone})), at(0.5, 0.68, [0.15, 2.4], DOOR()), at(1.3, 0.72, [0.15, 2.4], DOOR()), retailBay(2.98, 1.95, [0.82, 2.65], {signs: {main: {y0: 2.73, y1: 3.02, outM: 0.13}}, door: false})],
      shell: {ridge: 15.3, eaves: y[2] - 0.05, run: 4.5, depth: 11.6}, cornice: {y, proj: 0.55, consoles: [0.16, L - 0.16]},
      extra: (t, f) => {
        sill(t, f, c, w, [Y(5.55), Y(8.4)]); longBand(t, f, 0, L, 4.5, 4.95, 0.13, C.dark); longBand(t, f, 0.6, L - 0.6, 4.64, 4.8, 0.17, C.stone); longBand(t, f, 0, L, 4.98, top + 0.04, 0.34, C.stone); longBand(t, f, 0, L, 2.7, 3.05, 0.12, C.stone); puiPosts(t, f, [[0.1, 0.18], [0.9, 0.12], [1.8, 0.22], [L - 0.1, 0.18]], 0, 2.7, C.stone, 0.12); for (const s of [0.5, 1.3]) leafDoor(t, f, s, 0.7, [0.15, 2.4], C.door, 0.18); slab(t, f.f, 2.98, 0.4, 2.0, 0.4, 0.08, C.hard, 0);
        const m = 2.05; slab(t, f.f, m, y[2], 1.45, 1.35, 1.6, C.stone, -1.55); poly(t, f.f, m, y[2] + 1.35, [[0.92, 0], [0.92, 0.1], [0, 0.95], [-0.92, 0.1], [-0.92, 0]], 1.75, C.stone, -1.6); slab(t, f.f, m, y[2] + 0.12, 0.95, 1.12, 0.05, C.dark, 0.03); slab(t, f.f, m, y[2] + 0.12, 0.05, 1.12, 0.03, C.stone, 0.08); drawHoistBeam(t, f, m, y[2] + 1.75, {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.15, hook: {}});
      }});
  }
  { // ---- 373: one design on both streets
    const rows: P2[] = [[3.95, 6.2], [7.1, 9.55], [10.25, 12.7], [13.55, 15.3]], w = 2.75, y: [number, number, number] = [16.2, 17.15, 17.6];
    const lights = (c: number[]): Win[] => c.flatMap(s => rows.map(r => at(s, w, r, SASH(1, 1, {...S, edge: 0.12}))));
    const dress = (t: BuildingTools, f: Parameters<NonNullable<CanalHouse['extra']>>[1], c: number[]) => {
      const L = f.len, mid = (c[0] + c[1]) / 2;
      rows.forEach(([u, v], i) => { for (const s of c) {
        for (const e of [-0.62, 0.62]) slab(t, f.f, s + e, u + 0.05, 0.13, v - u - 0.1, 0.1, C.frame, -0.1); if (i < 3) poly(t, f.f, s, v - 0.95, [...dome(0.62, 0.22), ...dome(0.6, 0.12).reverse()], 0.07, C.frame, -0.1); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.98, i < 3 ? v - 1.0 : u + 0.55, 0.62, 0.07, 0.07, C.frame, -0.1);
        slab(t, f.f, s, v + 0.06, w + 0.55, 0.42, 0.08, C.hard, 0); slab(t, f.f, s, u - 0.16, w + 0.3, 0.16, 0.16, C.hard, 0);
      } for (const v2 of [v - 0.75]) for (const [a, z] of [[0.05, c[0] - w / 2 - 0.12], [c[0] + w / 2 + 0.12, c[0] + w / 2 + 0.75], [c[1] - w / 2 - 0.75, c[1] - w / 2 - 0.12], [c[1] + w / 2 + 0.12, L - 0.05]] as P2[]) longBand(t, f, a, z, v2, v2 + 0.18, 0.05, C.stone); });
      longBand(t, f, 0.05, L - 0.05, 16.26, 17.1, 0.17, C.ochre); longBand(t, f, 0, L, 16.05, 16.24, 0.2, C.stone); poly(t, f.f, 0, 0, [[0.0, 17.14], [L, 17.14], [L, 17.24], [0.0, 17.24]], 1.05, C.stone, 0); for (let k = 0; k <= 12; k++) slab(t, f.f, 0.25 + k * (L - 0.5) / 12, 17.0, 0.12, 0.16, 0.95, C.stone, 0); for (const s of [0.18, 0.72, mid - 0.32, mid + 0.32, L - 0.72, L - 0.18]) poly(t, f.f, s, 15.75, [[-0.07, 0], [0.07, 0], [0.07, 1.4], [-0.07, 1.4]], 0.32, C.stone, 0);
      for (const s of [0.16, mid - 0.48, mid + 0.48, L - 0.16]) slab(t, f.f, s, 3.6, 0.1, 12.4, 0.06, C.red, 0); slab(t, f.f, mid, 3.5, 0.62, 0.95, 0.25, C.hard, 0);
    };
    const A = AT[3], cA = [3.05, 8.1], rust = (t: BuildingTools, f: Parameters<typeof longBand>[1], parts: P2[]) => { for (const [a, z] of parts) for (const v of [0.1, 0.72, 1.34, 1.96, 2.58]) longBand(t, f, a, z, v, v + 0.52, 0.09, C.hard); };
    houses.push({k: 3, tag, at: A, wall: C.red, pui: [3.7, C.hard],
      wins: [...lights(cA), at(3.05, 1.0, [0.15, 2.7], DOOR()), ...cells([2.1, 4.0], 0.62, [[0.9, 2.7]], SASH(1, 1, DF)), retailBay(8.05, 2.5, [0.15, 2.75], {signs: {main: {y0: 3.18, y1: 3.58, outM: 0.1}}})],
      shell: {ridge: 17.5, eaves: 17.2, run: 0.5, depth: 30}, cornice: {y, proj: 0.95},
      extra: (t, f) => {
        dress(t, f, cA); rust(t, f, [[0.05, 1.65], [4.45, 6.65], [9.45, f.len - 0.05]]); leafDoor(t, f, 3.05, 1.0, [0.15, 2.7], C.door, 0.12);
        // the glass canopy on its iron ribs
        poly(t, f.f, 0, 0, [[0.3, 3.0], [f.len - 0.3, 3.0], [f.len - 0.3, 3.05], [0.3, 3.05]], 1.25, C.iron, 0.05); for (let k = 0; k <= 10; k++) slab(t, f.f, 0.36 + k * (f.len - 0.72) / 10, 3.05, 0.05, 0.12, 1.25, C.iron, 0.05); slab(t, f.f, f.len / 2, 3.03, f.len - 0.6, 0.12, 0.05, C.iron, 1.28);
      }});
    const cS = [2.95, 7.6];
    houses.push({k: 3, tag: 'w02-93', at: SPUI, wall: C.red, shell: null, pui: [3.7, C.hard],
      wins: [...lights(cS), retailBay(3.05, 4.1, [0.15, 2.75], {signs: {main: {y0: 2.95, y1: 3.45, outM: 0.14}}}), retailBay(7.65, 4.1, [0.15, 2.75], {signs: {}})], cornice: {y, proj: 0.95},
      extra: (t, f) => { dress(t, f, cS); rust(t, f, [[0.05, 0.9], [9.8, f.len - 0.05]]); slab(t, f.f, 5.35, 0, 0.42, 2.85, 0.14, C.hard, 0); longBand(t, f, 0.1, f.len - 0.1, 2.85, 3.5, 0.13, C.dark); longBand(t, f, 0.05, f.len - 0.05, 3.52, 3.7, 0.3, C.hard); }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
