import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {canalRow, cutOutline, leafDoor, lidDormer, paneKinds, rowParts, weldCorners, type CanalHouse, type RowSource} from './canal-house';
import {cantedBayOn} from './canted-bay-kit';
import source from './keizersgracht-307-313-footprints.json';

/**
 * Keizersgracht 307 to 313 and Wolvenstraat 33, one outline on the map: the brown brick corner office of about 1900 with sandstone blocks round every window
 * and pointed gables on both its streets; the old brick house of 309 under a deep white lijst; the tall office of 311-313 with three arches at the street,
 * windows two storeys high, a wooden bay of five storeys and two gables; and the little neck gable of Wolvenstraat 33. The canal side off the boat of
 * 22 January 2021 (TMX7316010203-001975_pano_0000_000179, raised 0.55 m) and the car of 13 February 2023 (TMX7316010203-002971_pano_0001_000067);
 * the Wolvenstraat off the cars of 9 January 2025 (b_20250109_1300_Track06_Sphere_00041) and March 2023.
 */
const C = {brown: 'brick', dim: 'bronze', red: 'pink', old: 'greyBrick', sand: 'ochre', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', wood: 'red'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045};
type P2 = [number, number];
type FR = Parameters<typeof longBand>[1];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w03-274', far = 'w04-274', side = 'w02-5';
const K: P2 = [-14.73, -20.16], J: P2 = [-15.82, -3.23], M: P2 = [-16.21, 5.43], Z: P2 = [-17.12, 18.43], P: P2 = [0.19, -19.13], Q: P2 = [5.29, -18.63];
const N307 = line(K, J), N309 = line(J, M), N311 = line(M, Z), W35 = line(P, K), W33 = line(Q, P), ALL = line(K, Z);
const along = (p: P2) => (p[0] - K[0]) * ALL.U[0] + (p[1] - K[1]) * ALL.U[1];
/** the outline without its porch at 309 and the small breaks along the canal */
const own = source as unknown as RowSource, near = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.06;
const ring = own.nativeRings[0].filter(p => p[0] > -14.8 || [K, J, M, Z].some(q => near(p, q))).filter(p => !near(p, [0.18, -19.03]));
const three = cutOutline(weldCorners({...own, nativeRings: [ring]}), 0, ALL, [along(J), along(M)]), two = cutOutline(three, 0, W35, [0]);
const rings = [...two.nativeRings, ...three.nativeRings.slice(1)];
const raw: RowSource = {nativeRings: rings, surfaces: rings.flatMap(() => own.surfaces), surfacePand: rings.flatMap((_, r) => own.surfaces.map(() => r))};

export function buildKeizersgracht307313(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(y => y, C);
  const arch = (y: P2, w: number) => ({head: {spring: y[1] - w * 0.16, segmental: true}});
  /** sandstone over an opening and blocks beside its middle and shoulders */
  const dress = (t: BuildingTools, f: FR, s: number, w: number, y: P2) => {
    slab(t, f.f, s, y[1] + 0.02, w + 0.5, 0.36, 0.06, C.sand, 0); slab(t, f.f, s, y[1] + 0.38, w + 0.56, 0.09, 0.12, C.sand, 0); slab(t, f.f, s, y[0] - 0.13, w + 0.24, 0.12, 0.14, C.dark, 0);
    for (const e of [-1, 1]) { slab(t, f.f, s + e * (w / 2 + 0.14), y[1] - 0.24, 0.22, 0.26, 0.06, C.sand, 0); slab(t, f.f, s + e * (w / 2 + 0.14), y[0] + (y[1] - y[0]) * 0.5, 0.22, 0.2, 0.06, C.sand, 0); }
  };
  /** a pointed gable over the eaves with a roof of its own running back, sandstone verges and shoulders */
  const point = (t: BuildingTools, f: FR, s: number, half: number, y: [number, number, number], back: number) => {
    poly(t, f.f, s, y[0], [[half, 0], [half, y[1] - y[0]], [0, y[2] - y[0]], [-half, y[1] - y[0]], [-half, 0]], 0.4, C.brown, -0.3); poly(t, f.f, s, y[0], [[half - 0.1, 0], [half - 0.1, y[1] - y[0]], [0, y[2] - y[0] - 0.06], [-half + 0.1, y[1] - y[0]], [-half + 0.1, 0]], back - 0.3, C.tile, -back);
    for (const e of [-1, 1]) { poly(t, f.f, s, y[1], ([[half - 0.45, 0.1], [half + 0.14, 0.0], [half + 0.14, 0.12], [0, y[2] - y[1] + 0.16], [0, y[2] - y[1] - 0.32]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.56, C.sand, -0.38); slab(t, f.f, s + e * (half - 0.16), y[0] + 0.05, 0.42, y[1] - y[0] - 0.05, 0.16, C.sand, 0); }
    slab(t, f.f, s, y[0] + 0.05, 2 * half - 0.8, 0.42, 0.15, C.sand, 0);
  };
  const rows: P2[] = [[6.0, 8.15], [9.3, 11.55], [12.75, 14.95]], EAVE = 15.75, low: P2 = [2.75, 4.8];
  const big = () => SASH(2, 1, {...S, bars: [1.1]}), one = () => SASH(1, 1, {...S, bars: [1.1]});
  const gutter = (t: BuildingTools, f: FR, a: number, z: number, y = EAVE) => { longBand(t, f, a, z, y - 0.42, y - 0.18, 0.14, C.sand); longBand(t, f, a, z, y - 0.18, y + 0.02, 0.38, C.dark); };
  /** the carved sandstone frieze under the first floor */
  const foot = (t: BuildingTools, f: FR, door = 0) => { for (const [a, z] of door ? [[0, door - 0.8], [door + 0.8, f.len]] : [[0, f.len]]) longBand(t, f, a, z, 2.5, 2.62, 0.1, C.hard); longBand(t, f, 0, f.len, 5.72, 5.86, 0.2, C.dark); longBand(t, f, 0, f.len, 5.02, 5.1, 0.07, C.sand); for (let s = 0.5, k = 0; s < f.len - 0.4; s += 0.55, k++) poly(t, f.f, s, 5.4, k % 2 ? [[0.22, 0], [0, 0.2], [-0.22, 0], [0, -0.2]] : [[0.2, -0.17], [0.09, 0.04], [0.2, 0.18], [-0.2, 0.18], [-0.09, 0.04], [-0.2, -0.17]], 0.06, C.sand, 0); };
  { // ---- 307 on the canal
    const F = N307, L = F.L, wide = [1.65, 10.05], slim = [4.15, 5.75, 7.35, 12.65, 14.1, 15.55], ground = [3.65, 4.9, 6.2, 7.45, 12.2, 13.35, 14.5, 15.65];
    houses.push({k: 1, tag: far, at: F, wall: C.brown, layers: [[2.5, C.hard], [5.75, C.sand]],
      wins: [...rows.flatMap(r => wide.map(s => at(s, 1.6, r, big(), arch(r, 1.6)))), ...rows.flatMap((r, i) => slim.map(s => at(s, 0.95, r, one(), i === 2 ? arch(r, 0.95) : {}))), at(1.65, 1.55, low, big(), arch(low, 1.55)), ...ground.map(s => at(s, 0.82, low, one(), arch(low, 1.2))), at(10.05, 1.45, [0.85, 3.25], {...DOOR(), frame: C.iron}), at(10.05, 1.45, [3.33, 4.75], SASH(1, 1, {...S, frame: C.iron}), {head: {spring: 4.45, segmental: true}}), ...[1.65, 5.2, 8.0, 13.3].map(s => at(s, 1.1, [0.85, 1.6], SASH(6, 1, {...S, frame: C.hard, bar: 0.03}), {head: {spring: 1.48, segmental: true}}))],
      shell: {ridge: 19.2, eaves: EAVE, run: 4, hip: {left: 4, right: 0}, depth: 14.8},
      extra: (t, f) => {
        foot(t, f, 10.05); for (const r of rows) { for (const s of wide) dress(t, f, s, 1.6, r); for (const s of slim) dress(t, f, s, 0.95, r); } gutter(t, f, 3.35, 8.35); gutter(t, f, 11.75, L); for (const s of wide) point(t, f, s, 1.62, [EAVE - 0.3, 16.35, 17.65], s < 3 ? 3.2 : 4);
        for (const [a, z] of [[0.05, 0.82], [2.48, 3.1], [8.5, 9.1], [11.0, 11.6]]) slab(t, f.f, (a + z) / 2, 2.72, z - a, 2.0, 0.05, C.brown, 0); for (const s of ground) slab(t, f.f, s, 2.63, 1.05, 0.1, 0.16, C.sand, 0); for (const s of [6.2, 14.2]) lidDormer(t, f, s, EAVE - 0.1, 1.45, 1.07, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: 0.02, back: 2.4, rise: 0.5, foot: 0.25});
        for (const s of [3.05, 8.6, 11.6]) slab(t, f.f, s, 5.9, 0.09, 9.5, 0.12, C.iron, 0); leafDoor(t, f, 10.05, 1.45, [0.85, 3.25], C.iron, 0.2); for (let k = 0; k < 4; k++) slab(t, f.f, 10.05, 0.21 * k, 2.1 + (3 - k) * 0.1, 0.21, 0.4 + (3 - k) * 0.26, C.hard, 0);
        for (const e of [-1, 1]) { slab(t, f.f, 10.05 + e * 1.15, 3.95, 0.05, 0.05, 0.55, C.iron, 0); slab(t, f.f, 10.05 + e * 1.15, 4.0, 0.3, 0.46, 0.3, C.iron, 0.42); slab(t, f.f, 10.05 + e * 1.15, 4.46, 0.18, 0.12, 0.18, C.iron, 0.48); }
      }});
  }
  { // ---- its longer side on the Wolvenstraat, the left part a little higher
    const F = W35, L = F.L, a3 = [1.4, 2.9, 4.4], b3 = [6.95, 9.0, 11.1], g = 13.4, HIGH = 16.5;
    houses.push({k: 1, tag: side, at: F, wall: C.brown, layers: [[2.5, C.hard], [4.98, C.brown], [5.75, C.sand]], shell: null,
      wins: [...rows.flatMap(r => a3.map(s => at(s, 1.0, r, one(), arch(r, 1.0)))), ...rows.flatMap((r, i) => b3.map(s => at(s, 1.05, r, one(), i === 2 ? arch(r, 1.05) : {}))), ...rows.map(r => at(g, 1.55, r, big(), arch(r, 1.55))), ...b3.map(s => at(s, 1.05, low, one(), arch(low, 1.05))), at(g, 1.55, low, big(), arch(low, 1.55)), ...[1.25, 4.75].map(s => at(s, 0.78, low, one(), arch(low, 0.8))), at(2.98, 1.6, low, big(), arch(low, 1.6)), ...[1.25, 4.75].map(s => at(s, 0.85, [0.1, 2.15], DOOR())), at(2.98, 1.35, [0.4, 1.65], SASH(4, 3, {...S, bar: 0.035})), ...[...b3, g].map(s => at(s, 1.05, [0.8, 1.55], SASH(6, 1, {...S, frame: C.hard, bar: 0.03}), {head: {spring: 1.42, segmental: true}}))],
      extra: (t, f) => {
        foot(t, f); for (const r of rows) { for (const s of a3) dress(t, f, s, 1.0, r); for (const s of b3) dress(t, f, s, 1.05, r); dress(t, f, g, 1.55, r); } slab(t, f.f, 2.85, EAVE - 0.3, 5.7, HIGH - EAVE + 0.3, 1.2, C.brown, -1.15); for (const s of [1.15, 2.85, 4.55]) slab(t, f.f, s, HIGH - 0.42, 1.4, 0.34, 0.1, C.sand, 0.05); longBand(t, f, 0, 5.7, HIGH - 0.06, HIGH + 0.14, 0.3, C.iron);
        gutter(t, f, 5.75, g - 1.58); point(t, f, g, 1.52, [EAVE - 0.3, 16.35, 17.65], 3.2); slab(t, f.f, 5.78, 0.1, 0.13, 15.4, 0.15, C.iron, 0); for (const s of [1.25, 4.75]) leafDoor(t, f, s, 0.85, [0.1, 2.1], C.iron, 0.2); slab(t, f.f, 2.98, 1.85, 1.75, 0.2, 0.16, C.hard, 0); lidDormer(t, f, 9.9, EAVE - 0.1, 1.45, 1.07, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: 0.02, back: 2.4, rise: 0.5, foot: 0.25});
        for (const s of [...b3, g]) slab(t, f.f, s, 2.63, (s === g ? 1.55 : 1.05) + 0.2, 0.1, 0.16, C.sand, 0); for (const s of b3) for (const e of [-1, 1]) slab(t, f.f, s + e * 0.66, 3.6, 0.2, 0.2, 0.05, C.sand, 0);
      }});
  }
  { // ---- Wolvenstraat 33: a neck gable over a shop
    const F = W33, L = F.L, c = [0.95, 2.6, 4.25], w = 1.02;
    houses.push({k: 0, tag: side, at: F, wall: C.old, pui: [3.9, C.stone],
      wins: [...cells(c, w, [[4.75, 6.95], [8.0, 10.0]], SASH(4, 4, {...S, bar: 0.03})), ...cells(c, w, [[10.95, 12.45]], SASH(4, 3, {...S, bar: 0.03})), at(0.95, 0.9, [0.15, 2.3], DOOR()), at(0.95, 0.9, [2.45, 3.2], SASH(1, 1, S)), at(2.2, 0.85, [0.15, 2.3], DOOR()), at(2.2, 0.85, [2.45, 3.2], SASH(1, 1, S)), retailBay(3.85, 1.95, [0.6, 3.15], {signs: {main: {y0: 3.46, y1: 3.8, outM: 0.09}}, door: false})],
      shell: {ridge: 16.4, depth: 11.5}, gable: {axis: L / 2, neckHalf: 1.0, shoulderY: 13.0, footY: 12.95, clawTopY: 15.3, corniceY: 15.7, corniceH: 0.24, corniceHalf: 1.25, apexY: 16.6, crown: 'segment', hoist: 15.35, neck: {scroll: 0.4, wingTop: 0.16, ledge: true, lights: [at(L / 2, 1.0, [13.3, 14.7], SASH(3, 3, {...S, bar: 0.03, depth: 0.06}))]}},
      extra: (t, f) => {
        longBand(t, f, 0, L, 3.4, 3.85, 0.08, C.iron); longBand(t, f, 0, L, 3.85, 4.08, 0.34, C.stone); sill(t, f, c, w, [4.75, 8.0, 10.95]); for (const s of [0.95, 2.2]) leafDoor(t, f, s, 0.88, [0.15, 2.25], C.iron, 0.2); for (const s of [0.28, 1.58, 2.75, L - 0.15]) slab(t, f.f, s, 0, 0.24, 3.4, 0.12, C.stone, 0);
      }});
  }
  { // ---- 309: old brick, small panes, a white lijst with attic lights
    const F = N309, L = F.L, c = [1.75, 4.4, 7.05], w = 1.45, y: [number, number, number] = [15.35, 16.7, 17.35], T: P2 = [2.35, 5.65];
    houses.push({k: 2, tag, at: F, wall: C.dim, pui: [2.2, C.hard],
      wins: [...cells(c, w, [[6.75, 9.35]], SASH(6, 8, {...S, bar: 0.03})), ...cells(c, w, [[10.45, 12.3]], SASH(6, 6, {...S, bar: 0.03})), ...cells(c, w, [[13.4, 15.1]], SASH(6, 5, {...S, bar: 0.03})), ...cells(c.slice(1), w, [T], SASH(6, 9, {...S, bar: 0.03})), at(c[0], 1.5, [1.55, 3.95], DOOR()), at(c[0], 1.5, [4.1, 5.65], SASH(6, 4, {...S, bar: 0.03})), ...cells(c.slice(1), 1.4, [[0.35, 1.25]], SASH(4, 2, {...S, bar: 0.035})), at(c[0], 1.2, [0.12, 1.0], SASH(2, 1, S)), ...cells(c, 1.1, [[15.85, 16.4]], SASH(3, 1, {...S, frame: C.stone}))],
      shell: {ridge: 20.2, eaves: y[2] - 0.05, run: 4.4, depth: 12.5, rear: 17.0}, cornice: {y, proj: 0.6},
      extra: (t, f) => {
        for (const [a, z] of [[0, 1.1], [2.4, 3.75], [5.05, 6.4], [7.7, L]]) longBand(t, f, a, z, 15.62, 16.62, 0.09, C.stone); longBand(t, f, 0, L, 15.35, 15.6, 0.16, C.stone); sill(t, f, c, w, [6.75, 10.45, 13.4]); sill(t, f, c.slice(1), w, [2.35]); longBand(t, f, c[0] + 1.0, L, 2.02, 2.2, 0.1, C.hard); leafDoor(t, f, c[0], 1.5, [1.55, 3.9], C.iron, 0.2);
        for (let k = 0; k < 5; k++) slab(t, f.f, c[0] + 1.25 + k * 0.27, 0, 0.27, 1.45 - k * 0.29, 1.0, C.hard, 0); slab(t, f.f, c[0], 1.2, 2.2, 0.25, 1.0, C.hard, 0); for (const s of [0.68, 2.82]) slab(t, f.f, s, 0, 0.16, 1.2, 1.0, C.hard, 0); for (const s of [0.68, 1.4, 2.1, 2.8]) slab(t, f.f, s, 1.45, 0.04, 0.9, 0.04, C.iron, 0.92); slab(t, f.f, 1.74, 2.35, 2.2, 0.05, 0.05, C.iron, 0.92);
      }});
  }
  { // ---- 311-313: three arches, tall windows between brick piers, a wooden bay, two gables
    const F = N311, L = F.L, c = [1.6, 4.72, 7.85], w = 1.9, m = 11.15, top = 21.2, orb: P2 = [0.35, 4.4], round = (r: number) => ({head: {spring: orb[1] - r, segmental: true}});
    const tall = (y: P2, sill: number) => c.map(s => at(s, w, y, SASH(2, 1, {...S, edge: 0.13, bar: 0.16, bars: [sill - y[0], y[1] - y[0] - 0.75]})));
    houses.push({k: 3, tag, at: F, wall: C.red, pui: [3.95, C.hard],
      wins: [...tall([5.3, 9.45], 7.05), ...tall([11.0, 15.2], 12.85), ...[...c, m].flatMap(s => [-1, 1].map(e => at(s + e * 0.55, 0.76, [16.95, 19.35], SASH(1, 1, {...S, bars: [1.5]})))), ...[c[0], c[2]].map(s => at(s, 2.0, orb, {...DOOR(), frame: C.door, cols: 2}, round(1.0))), at(c[1], 2.0, [1.3, 4.4], SASH(3, 1, {...S, bar: 0.14, bars: [1.9]}), round(1.0)), at(m, 2.0, [0.5, 4.4], SASH(3, 1, {...S, bar: 0.16, bars: [1.2, 2.2]}), round(1.0))],
      shell: {ridge: 24.6, eaves: top, run: 5, depth: 23.5, rear: 17.5},
      extra: (t, f) => {
        for (const s of c) { for (const v of [6.85, 12.65]) slab(t, f.f, s, v, w - 0.1, 0.42, 0.1, C.stone, -0.1); slab(t, f.f, s, 5.1, w + 0.55, 0.16, 0.34, C.hard, 0); slab(t, f.f, s, 4.68, w + 0.1, 0.42, 0.14, C.red, 0); for (const e of [-1, 1]) { slab(t, f.f, s + e * (w / 2 + 0.12), 4.62, 0.3, 0.48, 0.3, C.hard, 0); slab(t, f.f, s + e * (w / 2 + 0.12), 4.4, 0.2, 0.22, 0.2, C.hard, 0); } for (let k = -4; k <= 4; k++) slab(t, f.f, s + k * 0.22, k % 2 ? 9.95 : 10.2, 0.12, 0.3, 0.07, C.red, 0); slab(t, f.f, s, 10.58, w + 0.1, 0.12, 0.1, C.red, 0); slab(t, f.f, s, 10.86, w + 0.2, 0.12, 0.12, C.hard, 0); }
        for (const [a, z] of [[0.05, 0.5], [2.72, 3.6], [5.84, 6.73], [8.97, 9.35]]) longBand(t, f, a, z, 5.4, 15.75, 0.12, C.red); longBand(t, f, 0, 9.35, 15.75, 16.6, 0.16, C.hard); longBand(t, f, 9.35, L, 16.2, 16.6, 0.1, C.hard); for (const s of [...c, m]) { slab(t, f.f, s, 19.6, 2.2, 0.26, 0.1, C.hard, 0); slab(t, f.f, s, 16.82, 2.0, 0.12, 0.12, C.hard, 0); } for (let s = 3.3; s < 9.1; s += 0.42) slab(t, f.f, s, 20.1, 0.2, 0.55, 0.08, C.red, 0);
        // the wooden bay: five storeys on a stone bracket, a small tiled lid
        cantedBayOn(t, f.f, {plan: {t: m, base: 2.5, front: 1.45, out: 0.75}, body: [5.55, 15.4], corbel: {y0: 4.75, foot: 0.35, colour: C.hard}, bands: [{y: 5.4, h: 0.18, d: 0.08, colour: C.hard}, {y: 15.3, h: 0.22, d: 0.2, colour: C.dark}],
          windows: [5.7, 7.65, 9.6, 11.55, 13.5].map(y => ({y0: y + 0.42, y1: y + 1.62, cols: 4, rows: 2, sideCols: 2, margin: 0.08, fw: 0.05, out: 0.02})), colours: {wall: C.wood, trim: C.hard, glass: C.glass, frame: C.wood}});
        for (const [s, half, sh, ap] of [[1.5, 1.48, 21.35, 22.75], [m, 1.86, 21.3, 23.0]]) { poly(t, f.f, s, 20.4, [[half, 0], [half, sh - 20.4], [0.34, ap - 20.4], [0.34, ap + 0.35 - 20.4], [-0.34, ap + 0.35 - 20.4], [-0.34, ap - 20.4], [-half, sh - 20.4], [-half, 0]], 0.45, C.red, -0.33); for (const e of [-1, 1]) poly(t, f.f, s, sh, ([[half + 0.08, -0.05], [half + 0.08, 0.1], [0.36, ap - sh + 0.1], [0.36, ap - sh - 0.1]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.56, C.hard, -0.38); slab(t, f.f, s, ap + 0.35, 0.86, 0.14, 0.58, C.hard, -0.39); poly(t, f.f, s, 21.15, Array.from({length: 12}, (_, k): P2 => [0.55 * Math.cos(Math.PI * k / 6), 0.55 * Math.sin(Math.PI * k / 6)]), 0.06, C.hard, 0.12); }
        longBand(t, f, 3.05, 9.2, 21.0, 21.24, 0.3, C.stone); for (const s of [c[0], c[2]]) for (const e of [-1, 1]) { slab(t, f.f, s + e * 0.48, 0.42, 0.86, 2.55, 0.05, C.door, -0.14); slab(t, f.f, s + e * 0.48, 1.1, 0.5, 1.6, 0.04, C.iron, -0.09); } for (const s of [c[0], c[2]]) slab(t, f.f, s, 3.0, 1.95, 0.16, 0.08, C.door, -0.14); for (const s of [c[0], c[2]]) slab(t, f.f, s, 0, 2.3, 0.3, 0.3, C.hard, 0);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
