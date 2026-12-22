import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {cartouche, lumps, stoop} from './canal-front-kit';
import {canalRow, photoGrid, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-281-footprints.json';

/**
 * Keizersgracht 281 with Wolvenstraat 32: one office block of the 1950s and 60s behind five fronts, 71 m on the canal and 31 m in the
 * Wolvenstraat. Canal fronts off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000182 to 000188), heights raised 0.5 to
 * 0.75 m to the pavement; the Wolvenstraat off the car of 30 January 2023 (002951_pano_0017_000382 and 385), which stood a tenth nearer
 * than published: every height above its camera and place along the wall is drawn in by that much.
 */
const C = {brown: 'brick', black: 'bronze', red: 'ochre', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), E = {edge: 0.1}, DF = {frame: C.dark}, FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const canal = 'w03-276', lane = 'w02-184';
/** a dormer of `w` by `h` standing on the gutter line, `d` deep, its lid flat or a shallow arch */
const dormer = (t: BuildingTools, f: FR, s: number, w: number, y: number, h: number, d: number, arch = 0) => {
  slab(t, f.f, s, y, w, h, d + 0.05, C.stone, -d); faceWindow(t, f, s, y + 0.1, w - 0.42, h - 0.4, 0.05, FD);
  if (arch) poly(t, f.f, s, y + h, [...Array.from({length: 9}, (_, i): [number, number] => [(w / 2 + 0.1) * Math.cos(Math.PI * i / 8), arch * Math.sin(Math.PI * i / 8)])], d + 0.2, C.stone, -d); else slab(t, f.f, s, y + h, w + 0.24, 0.16, d + 0.25, C.stone, -d);
};

export function buildKeizersgracht281(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], P = {n: [-11.153, -37.811], a: [-11.714, -26.314], b: [-13.644, -9.004], c: [-14.843, 8.303], corner: [-16.45, 33.25], lane: [-3.65, 34.05], end: [14.863, 35.202]} as unknown as Record<string, [number, number]>;
  { // ---- the northern end: brown brick with tall white windows in five rows, a narrow light all the way up, a dark box on the roof
    const g = photoGrid(0, 0.5), c = [1.55, 3.56, 5.6, 7.66], L = 11.5, K = {...SASH(1, 1, {edge: 0.12}), bars: [0.6]}, all = [...c, 10.2];
    houses.push({k: 0, tag: canal, at: line(P.n, P.a), wall: C.brown,
      wins: [...cells(c, 1.65, [g.p(2.65, 5.1)], K), ...cells(all, 1.65, [g.p(5.85, 8.4), g.p(9.15, 11.7), g.p(12.45, 14.98), g.p(15.7, 18.1)], K), ...cells([9.12], 0.26, [g.p(2.7, 8.4), g.p(9.15, 11.7), g.p(12.45, 14.98), g.p(15.7, 18.1)], SASH(1, 1, {edge: 0.05})), at(10.2, 1.65, g.p(2.15, 5.1), SASH(2, 2, DF)), at(3.4, 2.2, [0.12, 1.9], DOOR(undefined)), at(7.0, 2.6, [0.6, 2.0], SASH(3, 1)), at(10.2, 1.9, [0.12, 2.2], DOOR())],
      shell: {ridge: g.y(20.0), eaves: g.y(18.75), run: 1.1, depth: 40},
      extra: (t, f) => { for (const s of c) slab(t, f.f, s, g.y(5.12), 1.65, 0.72, 0.06, C.hard, 0); longBand(t, f, 0, L, g.y(18.6), g.y(18.78), 0.1, C.hard); slab(t, f.f, 6.6, g.y(18.8), 4.3, 3.0, 5, C.tile, -5.7); for (const s of [5.6, 7.66]) faceWindow(t, f, s, g.y(19.75), 1.5, 1.6, -0.7, FD); slab(t, f.f, 10.2, g.y(1.95), 2.3, 0.18, 1.1, C.dark, 0); windowRail(t, f, 10.2, 2.2, g.y(2.13), 0.9, C.iron, {out: 1.0, bars: 14}); }});
  }
  { // ---- 281: seven bays under a smooth white lijst, dormers with round lids, the wide door in a hardstone frame
    const g = photoGrid(0, 0.55), D = 9.05, c = [2.3, 4.34, 6.32, D, 11.8, 13.82, 15.82], L = 17.42, low = c.filter(s => s !== D);
    houses.push({k: 1, tag: canal, at: line(P.a, P.b), wall: C.brown, pui: [g.y(1.75), C.hard],
      wins: [...cells(low, 1.48, [g.p(2.02, 4.85)], SASH(2, 2, E)), ...cells(c, 1.48, [g.p(5.9, 8.2), g.p(9.1, 11.5), g.p(12.3, 14.35)], SASH(2, 2, E)), at(D, 2.2, [0.12, 3.6], SASH(2, 1, {...DF, depth: 0.4})), at(D, 2.2, [3.72, g.y(4.65)], SASH(1, 1, {...DF, depth: 0.4})), ...cells(low, 1.45, [[0.35, 1.95]], SASH(2, 1))],
      shell: {ridge: g.y(18.15), eaves: g.y(16.1), run: 1.7, depth: 40}, cornice: {y: [g.y(15.15), g.y(15.7), g.y(16.1)], proj: 0.55},
      extra: (t, f) => {
        for (const y of [5.75, 8.95, 12.15]) for (const s of c) slab(t, f.f, s, g.y(y), 1.65, 0.12, 0.09, C.hard, 0); for (const [p, q] of [[0, D - 1.4], [D + 1.4, L]]) longBand(t, f, p, q, g.y(1.72), g.y(1.98), 0.1, C.hard);
        for (const e of [-1, 1]) slab(t, f.f, D + e * 1.28, 0, 0.32, g.y(4.65), 0.12, C.hard, 0); slab(t, f.f, D, g.y(4.65), 2.88, 0.34, 0.12, C.hard, 0); for (const e of [-1, 1]) slab(t, f.f, D + e * 1.85, g.y(2.8), 0.2, 0.55, 0.24, C.iron, 0); slab(t, f.f, D, g.y(5.55), 1.3, 0.24, 0.14, C.stone, 0);
        for (const s of [3.0, 5.45, 12.62, 15.1]) dormer(t, f, s, 1.35, g.y(16.1), 1.5, 1.4, 0.22); dormer(t, f, D, 2.0, g.y(16.1), 1.8, 1.7, 0.16); drawHoistBeam(t, f, D, g.y(16.0), {c: C.stone, hookC: C.dark, reach: 0.9, hook: {}});
      }});
  }
  { // ---- the black front: seven bays, the lijst stepping forward at both ends, three white dormers, oval lights, a white carved door bay
    const g = photoGrid(0, 0.7), D = 8.76, c = [2.3, 4.75, 6.72, D, 10.85, 12.8, 15.25], L = 17.35, low = c.filter(s => s !== D), K = SASH(2, 3, {edge: 0.13});
    houses.push({k: 2, tag: canal, at: line(P.b, P.c), wall: C.black, pui: [g.y(1.65), C.hard],
      wins: [...cells(low, 1.5, [g.p(2.05, 4.75)], SASH(2, 4, {edge: 0.13})), ...cells(c, 1.5, [g.p(5.85, 8.05), g.p(9.0, 11.3)], K), ...cells(c, 1.5, [g.p(12.15, 13.8)], SASH(2, 2, {edge: 0.13})), at(D, 1.45, g.p(1.9, 3.95), SASH(2, 1, DF)), ...cells(low, 1.3, [[0.45, 1.75]], SASH(3, 1))],
      shell: {ridge: g.y(18.25), eaves: g.y(16.0), run: 1.7, depth: 40}, cornice: {y: [g.y(14.4), g.y(15.35), g.y(16.0)], proj: 0.5},
      extra: (t, f) => {
        for (const s of [2.3, 15.25]) { longBand(t, f, s - 0.95, s + 0.95, g.y(14.4), g.y(15.4), 0.2, C.stone); longBand(t, f, s - 0.95, s + 0.95, g.y(15.35), g.y(16.02), 0.62, C.stone); dormer(t, f, s, 1.7, g.y(16.0), 1.35, 1.4); slab(t, f.f, s, g.y(17.4), 1.1, 0.25, 0.8, C.stone, -0.9); drawHoistBeam(t, f, s, g.y(17.75), {c: C.stone, hookC: C.dark, reach: 1.2, hook: {}}); }
        dormer(t, f, D, 1.75, g.y(16.0), 1.3, 1.4); for (const s of [4.5, 6.45, 11.1, 13.05]) { slab(t, f.f, s, g.y(16.3), 0.95, 0.4, 0.6, C.hard, -1.1); lumps(t, f.f, s, g.y(17.0), -0.95, [[0, 0, 0.42, 0.85, 1.1, 0.8]], C.dark, 10); }
        for (const [a, z] of [[0, D - 1.1], [D + 1.1, L]]) longBand(t, f, a, z, g.y(1.62), g.y(1.86), 0.1, C.hard); for (const s of [3.45, 14.1]) slab(t, f.f, s, g.y(1.9), 0.06, 12.4, 0.06, C.black, 0); for (const y of [5.7, 8.85, 12.0]) for (const s of c) if (y > 6 || s !== D) slab(t, f.f, s, g.y(y), 1.65, 0.12, 0.09, C.hard, 0);
        for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.9, g.y(1.4), 0.3, 3.65, 0.16, C.stone, 0); slab(t, f.f, D + e * 0.88, g.y(5.8), 0.24, 2.4, 0.14, C.stone, 0); slab(t, f.f, D + e * 1.3, g.y(3.9), 0.2, 0.5, 0.24, C.iron, 0); } slab(t, f.f, D, g.y(4.05), 1.5, 0.85, 0.12, C.stone, 0); slab(t, f.f, D, g.y(4.9), 2.2, 0.16, 0.34, C.stone, 0); slab(t, f.f, D, g.y(5.06), 2.05, 0.7, 0.14, C.stone, 0); lumps(t, f.f, D, g.y(5.42), 0.1, [[0, 0, 0.24, 1.2, 0.9, 0.5], [0.5, 0, 0.18, 1.6, 0.8, 0.5], [-0.5, 0, 0.18, 1.6, 0.8, 0.5]], C.stone);
        slab(t, f.f, D, g.y(8.2), 2.2, 0.2, 0.3, C.stone, 0); lumps(t, f.f, D, g.y(8.6), 0.1, [[0, 0, 0.28, 1, 1, 0.7], [0.45, -0.05, 0.2, 1.4, 0.9, 0.7], [-0.45, -0.05, 0.2, 1.4, 0.9, 0.7]], C.stone); stoop(t, f.f, {t0: D - 1.05, t1: D + 1.05, top: g.y(1.75), depth: 1.45, flights: [{t: D - 1.05, dir: -1, n: 8}, {t: D + 1.05, dir: 1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- the red-brown corner: broad white windows, a grey gutter, a steep roof that folds up over the southern half
    const g = photoGrid(0, 0.75), D = 9.4, c = [2.0, 4.0, 6.0, 12.85, 14.8, 16.8, 19.45, 21.45, 23.35], L = 25, K = {...SASH(1, 1, {edge: 0.11})};
    houses.push({k: 3, tag: canal, at: line(P.c, P.corner), wall: C.red, pui: [g.y(1.5), C.hard],
      wins: [...cells(c, 1.38, [g.p(1.75, 4.3), g.p(5.55, 7.6), g.p(8.8, 10.85), g.p(12.05, 14.1)], K), ...cells([D], 1.0, [g.p(5.85, 7.5), g.p(9.1, 10.85), g.p(12.2, 14.0)], SASH(1, 1, E)), at(D, 1.3, g.p(1.7, 4.0), SASH(2, 2, DF)), ...cells([2.0, 4.0, 6.0], 1.2, [[0.4, 1.7]], SASH(2, 1))],
      shell: {ridge: g.y(17.4), eaves: g.y(15.35), run: 1.6, depth: 45, hip: {right: 1.6}}, cornice: {y: [g.y(14.8), g.y(14.95), g.y(15.35)], proj: 0.4, colour: C.hard},
      extra: (t, f) => {
        for (const y of [5.42, 8.67, 11.92]) for (const s of c) slab(t, f.f, s, g.y(y), 1.55, 0.12, 0.09, C.hard, 0); longBand(t, f, 0, D - 1.2, g.y(1.42), g.y(1.66), 0.1, C.hard); longBand(t, f, D + 1.2, L, g.y(1.42), g.y(1.66), 0.1, C.hard); for (const s of [3.95, 14.8, 18.1, 21.45]) dormer(t, f, s, 1.55, g.y(15.35), 1.7, 1.4);
        for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.76, g.y(1.5), 0.2, 2.6, 0.14, C.hard, 0); slab(t, f.f, D + e * 1.2, g.y(4.1), 0.2, 0.5, 0.24, C.iron, 0); } slab(t, f.f, D, g.y(4.05), 1.75, 0.22, 0.16, C.hard, 0); slab(t, f.f, D, g.y(4.6), 1.3, 0.62, 0.08, C.stone, 0); lumps(t, f.f, D, g.y(4.95), 0.05, [[0, 0, 0.12, 1.3, 1, 0.5], [0.36, 0, 0.1, 1.5, 1, 0.5], [-0.36, 0, 0.1, 1.5, 1, 0.5]], C.hard);
        stoop(t, f.f, {t0: D - 0.95, t1: D + 0.95, top: g.y(1.55), depth: 1.25, flights: [{t: D - 0.95, dir: -1, n: 7}, {t: D + 0.95, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- its Wolvenstraat side: the supermarket's two high glass fronts, a white lijst, two white dormers
    const c = [1.5, 3.5, 8.0, 9.92], L = 12.82;
    houses.push({k: 3, tag: lane, at: line(P.corner, P.lane), wall: C.red, pui: [2.4, C.hard], shell: null,
      wins: [...cells(c, 1.35, [[6.4, 8.4], [9.5, 11.6], [12.75, 14.75]], SASH(1, 1, {edge: 0.11})), at(2.35, 3.4, [0.12, 3.45], SASH(3, 1, {...DF, depth: 0.25})), at(2.35, 3.4, [3.55, 5.1], SASH(2, 1, {...DF, depth: 0.25})), at(8.95, 3.4, [0.12, 3.45], SASH(3, 1, {...DF, depth: 0.25})), at(8.95, 3.4, [3.55, 5.1], SASH(2, 1, {...DF, depth: 0.25}))],
      extra: (t, f) => { for (const y of [6.27, 9.37, 12.62]) for (const s of c) slab(t, f.f, s, y, 1.55, 0.12, 0.09, C.hard, 0); for (const s of [2.35, 8.95]) slab(t, f.f, s, 5.1, 3.6, 0.22, 0.3, C.dark, 0); longBand(t, f, 0, L - 0.02, 15.55, 15.75, 0.2, C.stone); longBand(t, f, 0, L - 0.02, 15.75, 16.13, 0.42, C.stone); for (const s of [8.0, 9.92]) dormer(t, f, s, 1.6, 16.12, 1.75, 1.3); slab(t, f.f, 11.75, 3.7, 1.25, 0.34, 0.07, C.stone, 0); }});
  }
  { // ---- the low wing: three storeys of the same brick between two concrete stair strips with a notched top
    const c = [5.15, 7.15, 10.85, 12.9], L = 18.55, strips: [number, number, number][] = [[0.02, 3.15, 1.4], [14.95, L - 0.02, 16.2]];
    houses.push({k: 4, tag: lane, at: line(P.lane, P.end), wall: C.red, pui: [2.35, C.hard],
      wins: [...cells(c, 1.35, [[2.5, 5.05], [6.4, 8.15], [9.5, 11.2]], SASH(1, 1, {edge: 0.11})), ...cells(strips.map(q => q[2]), 0.95, [[3.25, 4.8], [6.6, 7.95], [9.6, 11.0]], SASH(1, 1, {edge: 0.09})), at(16.2, 1.5, [0.12, 2.2], DOOR()), at(1.4, 1.1, [0.5, 1.7], SASH(3, 1)), ...cells([5.9, 9.9], 1.2, [[0.5, 1.7]], SASH(3, 1))],
      shell: {ridge: 14.6, eaves: 13.05, run: 1.6, depth: 30}, cornice: {y: [12.3, 12.5, 13.05], proj: 0.35, colour: C.hard, t: [3.17, 14.93]},
      extra: (t, f) => {
        for (const [a, z, s] of strips) { const p = (q: number, r: number, y: number, h: number) => slab(t, f.f, (q + r) / 2, y, r - q, h, 0.1, C.hard, 0); p(a, s - 0.5, 2.35, 9.9); p(s + 0.5, z, 2.35, 9.9); for (const [y, h] of [[2.35, 0.88], [4.82, 1.76], [7.97, 1.61], [11.02, 1.23]]) p(s - 0.5, s + 0.5, y, h); p(a, z, 12.25, 0.75); const n = 5, q = (z - a) / n; for (let k = 0; k < n; k++) slab(t, f.f, a + q * (k + 0.5), 12.98, q * 0.6, 0.55, 0.6, C.hard, -0.5); }
        for (const y of [6.27, 9.37]) for (const s of c) slab(t, f.f, s, y, 1.55, 0.12, 0.09, C.hard, 0); longBand(t, f, 3.17, 14.93, 2.22, 2.42, 0.08, C.hard); for (const s of [6.1, 11.8]) { dormer(t, f, s, 1.6, 13.05, 1.75, 1.3); poly(t, f.f, s, 14.95, [[0.95, 0], [0.5, 0.35], [-0.5, 0.35], [-0.95, 0]], 1.3, C.stone, -1.3); } cartouche(t, f.f, 9.0, 4.0, 1.0, 0.4, C.stone, 0.0);
      }});
  }
  // the outline cut into the five fronts' own depths, and the back house in the court
  const rings = [[[17.268, -35.932], P.n, P.a, [16.116, -24.474], [16.517, -24.448]], [[16.116, -24.474], P.a, P.b, [14.998, -7.561]], [[14.998, -7.561], P.b, P.c, [13.889, 9.23], [14.25, 3.76], [14.512, -0.206]],
    [[13.889, 9.23], P.c, P.corner, P.lane, [-2.55, 16.6], [13.335, 17.608]], [[13.335, 17.608], [-2.55, 16.6], P.lane, P.end, [16.049, 17.787]], [[14.512, -0.206], [14.25, 3.76], [17.357, 3.965], [16.995, 9.435], [33.911, 10.554], [35.021, -6.238], [18.105, -7.356], [17.619, -0.001]]] as number[][][];
  // the back house in the court is not seen from any street: a plain grid of windows
  houses.push({k: 5, tag: 'w05-184', at: line([16.995, 9.435], [33.911, 10.554]), wall: C.brown, wins: cells([1.6, 4.4, 7.2, 10, 12.8, 15.4], 1.4, [[0.9, 2.7], [4.1, 5.9], [7.2, 9.0]], SASH(2, 1)), shell: {ridge: 10.05, eaves: 10, run: 0.5, depth: 17}});
  const row = source as unknown as RowSource;
  canalRow(b, {nativeRings: rings, surfaces: rings.flatMap(() => row.surfaces), surfacePand: rings.flatMap((_, k) => row.surfaces.map(() => k))}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
