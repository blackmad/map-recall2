import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop, urn} from './canal-front-kit';
import {anchors, canalRow, cityArms, dome, doorSteps, leafDoor, onOnePlane, photoGrid, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-133-149-footprints.json';

/**
 * Keizersgracht 133 to 149, eight fronts. 133 and 141 are Dutch Renaissance, red with white and black with white: stepped gables with a pedimented neck,
 * cushion arches with keystones, 141 with a balustrade either side of its gable; 135 to 139 three tall black fronts under carved white crowns, 135 with a
 * balustrade and arms; 143 to 147 plain lijst fronts; 149 four broad bays with windows in the frieze. The stoops are part of the outlines on the map and
 * are laid back on the front. Places and heights off the boats of 22 and 25 January 2021 (TMX7316010203-001979_pano_0001_000486 to _000491) and the car
 * across the water of 10 January 2019 (TMX7316010203-001047_pano_0000_000813), each house raised by what its lowest sill stands higher in the street car's
 * photo (0.8 to 1.2 m).
 */
const C = {red: 'brick', black: 'bronze', brown: 'greyBrick', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', pan: 'pink', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', arms: 'red', pale: 'green'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05}, N = {edge: 0.1, bar: 0.035};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-300', raw = source as unknown as RowSource, R = raw.nativeRings;
/** the party lines on the front, from 133's left end; 147 and 149 meet on the map at the foot of a stoop, 1.2 m before the front */
const run = line(R[2][0] as P2, R[0][6] as P2), meet = ((p: number[]): P2 => { const s = (p[0] - run.A[0]) * run.U[0] + (p[1] - run.A[1]) * run.U[1]; return [run.A[0] + run.U[0] * s, run.A[1] + run.U[1] * s]; })(R[0][0]);
const P = [R[7][2], R[6][0], R[5][0], R[4][2], R[3][1], R[2][0], R[1][7], meet, R[0][6]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));
const rows = onOnePlane(raw, AT.map((l, i) => ({k: 7 - i, at: l, tol: 1.5})));

export function buildKeizersgracht133149(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  const sill = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col = C.stone) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
  /** the cap of the hardstone foot */
  const base = (t: BuildingTools, f: FR, a: number, z: number, y: number) => longBand(t, f, a, z, y, y + 0.2, 0.12, C.hard);
  /** a window's cushion arch in white: end blocks and a keystone over a dark field */
  const arches = (t: BuildingTools, f: FR, c: number[], w: number, y: number, h: number) => { for (const s of c) { poly(t, f.f, s, y, dome(w / 2 + 0.12, h), 0.05, C.black, 0); poly(t, f.f, s, y, [[0.13, 0], [0.24, h + 0.1], [-0.24, h + 0.1], [-0.13, 0]], 0.15, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.2), y - 0.05, 0.32, 0.26, 0.1, C.stone, 0); } };
  /** the pedimented top of a neck */
  const temple = (t: BuildingTools, f: FR, m: number, y: number, half: number, rise: number) => { slab(t, f.f, m, y - 0.3, half * 2 + 0.1, 0.3, 0.62, C.stone, -0.5); slab(t, f.f, m, y, half * 2 + 0.5, 0.14, 0.85, C.stone, -0.5); poly(t, f.f, m, y + 0.14, [[half + 0.25, 0], [0, rise], [-half - 0.25, 0]], 0.8, C.stone, -0.5); };
  { // ---- 133: red, stepped, a tall neck
    const F = AT[0], L = F.L, g = photoGrid(0, 0.9), m = L / 2, c = [1.4, 3.35, 5.45, 7.35], w = 1.2, up = [m - 2.1, m, m + 2.1], st: [number, number][] = [[m - 0.03, g.y(11.3)], [3.15, g.y(13.2)], [1.42, g.y(16.1)]];
    houses.push({k: 7, tag, at: F, wall: C.red, pui: [1.7, C.hard], roof: C.pan,
      wins: [...cells(c, w, [g.p(6.0, 8.0)], SASH(2, 2, S)), ...cells([c[0], c[2], c[3]], w, [g.p(1.85, 4.7)], SASH(2, 1, {...S, bars: [1.6]})), ...cells(up, 1.05, [g.p(9.25, 10.7)], SASH(2, 2, S)), at(c[1], 1.0, [1.75, 4.0], DOOR()), at(c[1], 1.0, [4.2, 5.55], SASH(1, 1, S))],
      shell: {ridge: g.y(14.4), depth: 11.4},
      gable: {axis: m, neckHalf: 1.42, shoulderY: g.y(11.15), clawTopY: st[2][1], corniceY: st[2][1], corniceH: 0.1, corniceHalf: 1.5, apexY: st[2][1] + 0.8, footY: g.y(10.95), step: {steps: st, coping: 0.15, lights: [{s: m, w: 1.1, y: g.p(11.45, 12.85)}]}},
      extra: (t, f) => {
        const y1 = g.y(5.45), y2 = g.y(8.85); for (const y of [y1, y2]) { longBand(t, f, 0, L, y, y + 0.16, 0.1, C.stone); longBand(t, f, 0, L, y + 0.16, y + 0.32, 0.22, C.stone); }
        arches(t, f, c, w, g.y(8.05), 0.5); arches(t, f, [c[0], c[2], c[3]], w, g.y(4.75), 0.42); arches(t, f, up, 1.05, g.y(10.75), 0.45); for (const s of [0.18, (c[0] + c[1]) / 2, (c[1] + c[2]) / 2, (c[2] + c[3]) / 2, L - 0.18]) for (const y of [2.9, 6.9]) slab(t, f.f, s, g.y(y), 0.34, 0.2, 0.06, C.stone, 0);
        for (const e of [-1, 1]) slab(t, f.f, c[1] + e * 0.66, 1.7, 0.26, 4.1, 0.14, C.stone, 0); slab(t, f.f, c[1], 5.6, 1.7, 0.3, 0.2, C.stone, 0); slab(t, f.f, c[1], 5.9, 1.95, 0.13, 0.34, C.stone, 0); slab(t, f.f, c[1], 4.0, 1.05, 0.2, 0.06, C.stone, 0);
        temple(t, f, m, st[2][1], 1.42, 0.75); slab(t, f.f, m, g.y(14.4), 0.42, 0.5, 0.75, C.stone, 0); for (const e of [-1, 1]) { urn(t, f.f, m + e * 3.75, st[0][1] + 0.12, 0.75, C.stone, -0.15); urn(t, f.f, m + e * 2.75, st[1][1] + 0.12, 0.7, C.stone, -0.15); }
        base(t, f, 0, 2.6, 1.7); base(t, f, 4.2, L, 1.7); sill(t, f, [c[0], c[2], c[3]], w, [g.y(1.85)]); leafDoor(t, f, c[1], 1.0, [1.75, 4.0], C.door); doorSteps(t, f, c[1], 1.0, 1.7, 1, C);
      }});
  }
  { // ---- 135: black, small panes, a balustrade and the arms
    const F = AT[1], L = F.L, g = photoGrid(0, 0.85), c = [0.98, 2.69, 4.4], w = 1.2, y: [number, number, number] = [g.y(15.8), g.y(16.6), g.y(17.05)], T = y[2];
    houses.push({k: 6, tag, at: F, wall: C.black, pui: [1.75, C.hard],
      wins: [...cells(c, w, [g.p(6.05, 8.6)], SASH(4, 6, N)), ...cells(c, w, [g.p(9.85, 12.15)], SASH(4, 5, N)), ...cells(c, w, [g.p(13.05, 15.05)], SASH(4, 5, N)), ...cells(c.slice(0, 2), w, [g.p(1.7, 4.95)], SASH(4, 7, N)), at(c[2], 1.05, [1.85, 4.1], DOOR()), at(c[2], 1.05, [4.3, 5.8], SASH(3, 3, N)), ...cells(c.slice(0, 2), 1.1, [[0.45, 1.6]], SASH(4, 2, N))],
      shell: {ridge: T + 0.7, eaves: T - 0.05, run: 3, depth: 11.7}, cornice: {y, proj: 0.45},
      extra: (t, f) => {
        const m = L / 2; sill(t, f, c, w, [6.05, 9.85, 13.05].map(g.y)); for (const e of [-1, 1]) { slab(t, f.f, m + e * (m - 0.25), T, 0.42, 1.25, 0.4, C.stone, -0.3); slab(t, f.f, m + e * 0.95, T, 0.3, 1.25, 0.4, C.stone, -0.3); for (let i = 0; i < 4; i++) slab(t, f.f, m + e * (1.25 + 0.27 * i), T + 0.2, 0.12, 0.75, 0.14, C.stone, -0.2); slab(t, f.f, m + e * 1.72, T, 1.5, 0.2, 0.3, C.stone, -0.26); slab(t, f.f, m + e * 1.72, T + 0.95, 1.6, 0.16, 0.34, C.stone, -0.28); urn(t, f.f, m + e * (m - 0.25), T + 1.25, 0.75, C.stone, -0.12); }
        poly(t, f.f, m, T, [[1.05, 0], [1.05, 1.0], [0.8, 1.35], [0.75, 1.9], ...dome(0.6, 0.6, 6).map(([x, v]): P2 => [x, v + 2.1]), [-0.75, 1.9], [-0.8, 1.35], [-1.05, 1.0], [-1.05, 0]], 0.35, C.stone, -0.3); cityArms(t, f, m, T + 0.45, 1.7, 0.05, {red: C.arms, pale: C.pale, white: C.stone, gold: C.iron}); lumps(t, f.f, m, T + 2.75, -0.1, [[0, 0, 0.17, 1, 1.3, 1]], C.stone);
        base(t, f, 0, 3.6, 1.75); leafDoor(t, f, c[2], 1.05, [1.85, 4.1], C.door); slab(t, f.f, c[2], 4.1, 1.3, 0.2, 0.12, C.stone, 0); doorSteps(t, f, c[2], 1.05, 1.8, -1, C);
      }});
  }
  { // ---- 137 and 139: one wide black front, two crowns
    const F = AT[2], L = F.L, g = photoGrid(0, 0.95), c = [1.1, 2.95, 4.75, 6.75, 8.6, 10.5], w = 1.3, y: [number, number, number] = [g.y(15.8), g.y(16.75), g.y(17.1)], T = y[2], doors = [c[0], c[3]], low = [c[1], c[2], c[4], c[5]];
    houses.push({k: 5, tag, at: F, wall: C.black, pui: [2.1, C.hard],
      wins: [...cells(c, w, [g.p(6.05, 8.6)], SASH(2, 1, {...S, bars: [1.55]})), ...cells(c, w, [g.p(9.8, 12.05)], SASH(2, 1, {...S, bars: [1.35]})), ...cells(c, w, [g.p(12.95, 14.95)], SASH(2, 1, {...S, bars: [1.2]})), ...cells(low, w, [g.p(1.85, 4.9)], SASH(3, 1, {...DF, bars: [2.15]})), ...cells(doors, 1.15, [[2.15, 4.25]], DOOR()), ...cells(doors, 1.15, [[4.45, 5.85]], SASH(1, 1, S)), ...cells(low, 1.15, [[0.4, 1.95]], DOOR())],
      shell: {ridge: 19.2, eaves: T - 0.05, run: 4.4, depth: 12.1}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        for (const v of [6.05, 9.8, 12.95]) { sill(t, f, c, w, [g.y(v)]); } for (const s of low) for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.05), g.y(1.85), 0.1, 3.05, 0.05, C.stone, 0); for (const s of low) slab(t, f.f, s, g.y(4.9), w + 0.2, 0.11, 0.06, C.stone, 0);
        for (const m of [2.95, 8.68]) {
          // the crown: scrolled steps up to a round top, a round-headed loft light through the lijst
          poly(t, f.f, m, T, [[2.65, 0], [2.65, 0.45], [2.3, 0.6], [2.05, 1.05], [1.55, 1.15], [1.35, 1.75], [1.05, 1.95], ...dome(0.95, 0.85, 8).map(([x, v]): P2 => [x, v + 2.05]), [-1.05, 1.95], [-1.35, 1.75], [-1.55, 1.15], [-2.05, 1.05], [-2.3, 0.6], [-2.65, 0.45], [-2.65, 0]], 0.5, C.stone, -0.42);
          poly(t, f.f, m, T + 2.05, [...dome(1.08, 0.98, 10), ...dome(0.82, 0.72, 10).reverse()], 0.26, C.stone, 0); for (const e of [-1, 1]) { slab(t, f.f, m + e * 0.98, y[0] + 0.1, 0.36, T + 1.85 - y[0], 0.6, C.stone, 0); slab(t, f.f, m + e * 1.0, T + 1.95, 0.6, 0.14, 0.68, C.stone, 0); lumps(t, f.f, m + e * 1.75, T + 0.62, 0.06, [[0, 0, 0.27, 1, 1, 0.5], [e * 0.45, -0.2, 0.18, 1, 1, 0.5]], C.stone); lumps(t, f.f, m + e * 2.4, T + 0.8, -0.15, [[0, 0, 0.2]], C.stone); }
          slab(t, f.f, m, y[0] + 0.1, 1.7, T + 0.85 - y[0], 0.56, C.stone, 0); poly(t, f.f, m, y[0] + 0.3, [[0.46, 0], ...dome(0.46, 0.46, 8).map(([x, v]): P2 => [x, v + 0.95]), [-0.46, 0]], 0.05, C.glass, 0.56); slab(t, f.f, m, y[0] + 0.3, 0.06, 1.4, 0.04, C.stone, 0.61); slab(t, f.f, m, T + 1.05, 0.34, 0.34, 1.05, C.stone, 0);
        }
        base(t, f, c[0] + 0.95, c[3] - 0.95, 2.1); base(t, f, c[3] + 0.95, L, 2.1);
        for (const s of doors) { leafDoor(t, f, s, 1.15, [2.15, 4.25], C.door); slab(t, f.f, s, 4.25, 1.4, 0.2, 0.12, C.stone, 0); ringSlab(t, f.f, s, 5.15, 0.4, 0.45, 0.03, C.iron, -0.1, 14); doorSteps(t, f, s, 1.15, 2.1, 1, C); slab(t, f.f, s - (s > 3 ? 0.98 : 0.92), 5.2, 0.34, 0.6, 0.34, C.iron, 0.15); }
      }});
  }
  { // ---- 141: black and white, the gable between two balustrades
    const F = AT[3], L = F.L, g = photoGrid(0, 0.9), m = L / 2, c = [1.25, 3.2, 5.35, 7.4], w = 1.22, K = g.y(9.55), st: [number, number][] = [[2.72, g.y(12.5)], [1.32, g.y(15.1)]], up = [m - 1.75, m, m + 1.75];
    houses.push({k: 4, tag, at: F, wall: C.black, pui: [1.5, C.hard],
      wins: [...cells(c, w, [g.p(5.55, 7.75)], SASH(2, 1, {...S, bars: [1.0]})), ...cells([c[0], c[2], c[3]], w, [g.p(1.4, 4.2)], SASH(2, 1, {...S, bars: [1.4]})), at(c[1], 1.05, [1.75, 3.75], DOOR()), at(c[1], 1.05, [3.95, 5.05], SASH(1, 1, S)), ...cells([c[0], c[2], c[3]], 1.0, [[0.35, 1.25]], SASH(3, 1, DF))],
      shell: {ridge: g.y(13.3), depth: 11.4},
      gable: {axis: m, neckHalf: 1.32, shoulderY: K, clawTopY: st[1][1], corniceY: st[1][1], corniceH: 0.1, corniceHalf: 1.4, apexY: st[1][1] + 0.8, footY: K - 0.05, step: {steps: st, coping: 0.15, lights: [...up.map(s => ({s, w: 0.85, y: g.p(9.95, 11.3)})), {s: m, w: 0.95, y: g.p(12.75, 14.05)}] as {s: number; w: number; y: [number, number]}[]}},
      extra: (t, f) => {
        const y1 = g.y(4.95); longBand(t, f, 0, L, y1, y1 + 0.16, 0.1, C.stone); longBand(t, f, 0, L, y1 + 0.16, y1 + 0.32, 0.22, C.stone); longBand(t, f, 0, L, g.y(8.75), g.y(8.95), 0.12, C.stone); longBand(t, f, 0, L, K - 0.3, K, 0.3, C.stone);
        arches(t, f, c, w, g.y(7.8), 0.5); arches(t, f, [c[0], c[2], c[3]], w, g.y(4.25), 0.42); for (const s of [0.2, (c[0] + c[1]) / 2, (c[1] + c[2]) / 2, (c[2] + c[3]) / 2, L - 0.2]) for (const y of [2.8, 6.7]) slab(t, f.f, s, g.y(y), 0.36, 0.2, 0.06, C.stone, 0);
        for (const e of [-1, 1]) { const a = m + e * 2.85, z = m + e * (m - 0.05), q = (a + z) / 2, d = Math.abs(z - a); slab(t, f.f, q, K, d, 0.16, 0.3, C.stone, -0.1); slab(t, f.f, q, K + 0.85, d, 0.15, 0.32, C.stone, -0.11); for (let i = 0; i < 5; i++) slab(t, f.f, a + e * d * (i + 0.5) / 5, K + 0.16, 0.13, 0.69, 0.14, C.stone, -0.02); slab(t, f.f, z - e * 0.18, K, 0.36, 1.1, 0.4, C.stone, -0.14); lumps(t, f.f, z - e * 0.18, K + 1.28, 0.05, [[0, 0, 0.2]], C.stone); urn(t, f.f, m + e * 2.1, st[0][1] + 0.12, 0.85, C.stone, -0.15); slab(t, f.f, m + e * 1.15, g.y(12.6), 0.24, 2.3, 0.1, C.stone, 0); }
        slab(t, f.f, m, g.y(11.65), 5.6, 0.18, 0.14, C.stone, 0); arches(t, f, up, 0.85, g.y(11.45), 0.2); temple(t, f, m, st[1][1], 1.32, 0.75); slab(t, f.f, m, g.y(14.3), 0.32, 0.32, 0.9, C.stone, 0);
        base(t, f, 0, 2.4, 1.5); base(t, f, 4.05, L, 1.5); sill(t, f, [c[0], c[2], c[3]], w, [g.y(1.4)]); for (const e of [-1, 1]) slab(t, f.f, c[1] + e * 0.66, 1.7, 0.22, 3.45, 0.12, C.stone, 0); slab(t, f.f, c[1], 5.1, 1.65, 0.2, 0.2, C.stone, 0); leafDoor(t, f, c[1], 1.05, [1.75, 3.75], C.door); doorSteps(t, f, c[1], 1.05, 1.7, 1, C);
      }});
  }
  { // ---- 143: brown, a pointed roof over the lijst
    const F = AT[4], L = F.L, g = photoGrid(0, 0.8), c = [1.3, 3.25, 5.2], w = 1.32, y: [number, number, number] = [g.y(14.05), g.y(15.1), g.y(15.55)];
    houses.push({k: 3, tag, at: F, wall: C.brown, pui: [1.6, C.hard], roof: C.pan,
      wins: [...cells(c, w, [g.p(5.85, 8.2)], SASH(3, 4, N)), ...cells(c, w, [g.p(9.0, 11.0)], SASH(3, 3, N)), ...cells([c[0], c[2]], w, [g.p(12.0, 13.5)], SASH(1, 1, {...S, bars: [0.8]})), at(c[1], w, g.p(11.55, 13.5), SASH(2, 1, {...S, bars: [1.15]})), ...cells(c.slice(0, 2), w, [g.p(1.55, 4.95)], SASH(3, 6, N)), at(c[2], 1.2, [1.75, 4.0], DOOR()), at(c[2], 1.2, [4.2, 5.7], SASH(3, 3, N)), ...cells(c.slice(0, 2), 1.1, [[0.3, 1.4]], SASH(4, 1, DF))],
      shell: {ridge: 18.0, eaves: y[2] - 0.05, run: 3.1, hip: {left: 2.9, right: 2.9}, depth: 11.8}, cornice: {y, proj: 0.45},
      extra: (t, f) => { sill(t, f, c, w, [5.85, 9.0].map(g.y)); sill(t, f, [c[0], c[2]], w, [g.y(12.0)]); base(t, f, 0, 4.2, 1.6); leafDoor(t, f, c[2], 1.2, [1.75, 4.0], C.door); slab(t, f.f, c[2], 4.0, 1.4, 0.2, 0.12, C.stone, 0); doorSteps(t, f, c[2], 1.2, 1.7, -1, C); slab(t, f.f, c[1], y[2] + 0.1, 0.36, 0.7, 0.9, C.stone, -0.5); anchors(t, f, [0.3, 2.28, 4.22, L - 0.3].map((s): P2 => [s, g.y(5.25)]), C.iron); }});
  }
  { // ---- 145: brown, a name stone, double doors on the left
    const F = AT[5], L = F.L, g = photoGrid(0, 0.8), c = [0.98, 2.7, 4.42], w = 1.22, y: [number, number, number] = [g.y(14.45), g.y(15.4), g.y(15.9)];
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [1.5, C.hard],
      wins: [...cells(c, w, [g.p(5.7, 8.1)], SASH(1, 1, {...S, bars: [1.6]})), ...cells([c[0], c[2]], w, [g.p(9.0, 11.2)], SASH(1, 1, {...S, bars: [1.4]})), at(c[1], w, g.p(8.75, 11.2), SASH(2, 1, {...S, bars: [1.65]})), ...cells(c, w, [g.p(12.1, 13.75)], SASH(1, 1, {...S, bars: [1.0]})), ...cells(c.slice(1), w, [[2.0, 5.3]], SASH(1, 1, {...S, bars: [2.05]})), at(c[0], 1.4, [1.55, 3.95], DOOR()), at(c[0], 1.4, [4.1, 5.3], SASH(2, 1, S)), ...cells(c.slice(1), 1.05, [[0.35, 1.25]], SASH(2, 1, S))],
      shell: {ridge: 16.9, eaves: y[2] - 0.05, run: 0.6, depth: 11.4}, cornice: {y, proj: 0.45},
      extra: (t, f) => { sill(t, f, [c[0], c[2]], w, [g.y(9.0)]); sill(t, f, c, w, [g.y(5.7), g.y(12.1)]); slab(t, f.f, c[1], 5.72, 1.3, 0.5, 0.05, C.stone, 0); slab(t, f.f, c[1], g.y(8.62), 1.5, 0.1, 0.45, C.hard, 0); windowRail(t, f, c[1], 1.45, g.y(8.75), 0.85, C.iron, {out: 0.42, bars: 10}); base(t, f, 1.75, L, 1.5);
        for (const e of [-1, 1]) leafDoor(t, f, c[0] + e * 0.33, 0.7, [1.55, 3.95], C.door); slab(t, f.f, c[0], 3.95, 1.5, 0.16, 0.1, C.stone, 0); doorSteps(t, f, c[0], 1.4, 1.5, 1, C); slab(t, f.f, c[1], y[0] + 0.45, 0.42, 0.75, 0.75, C.stone, 0); }});
  }
  { // ---- 147: near black, modillions under the lijst, a slate hip
    const F = AT[6], L = F.L, g = photoGrid(0, 0.9), c = [1.0, 2.64, 4.28], w = 1.16, y: [number, number, number] = [g.y(13.5), g.y(14.5), g.y(14.95)];
    houses.push({k: 1, tag, at: F, wall: C.black, pui: [1.7, C.hard],
      wins: [...cells(c, w, [g.p(5.6, 7.9)], SASH(1, 1, {...DF, bars: [1.5]})), ...cells(c, w, [g.p(8.95, 10.5)], SASH(2, 1, S)), ...cells(c, w, [g.p(11.3, 12.9)], SASH(2, 1, S)), ...cells(c.slice(0, 2), w, [g.p(1.6, 4.55)], SASH(1, 1, {...DF, bars: [1.95]})), at(c[2], 1.05, [2.0, 3.95], DOOR()), at(c[2], 1.05, [4.1, 5.3], SASH(1, 1, S)), ...cells(c.slice(0, 2), 1.0, [[0.5, 1.5]], SASH(4, 1, DF))],
      shell: {ridge: 17.0, eaves: y[2] - 0.05, run: 2.4, hip: {left: 1.4, right: 1.4}, depth: 11.2}, cornice: {y, proj: 0.55, consoles: Array.from({length: 11}, (_, i) => 0.18 + (L - 0.36) * i / 10)},
      extra: (t, f) => { sill(t, f, c, w, [5.6, 8.95, 11.3].map(g.y)); sill(t, f, c.slice(0, 2), w, [g.y(1.6)]); for (const s of c) for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.04), g.y(5.6), 0.09, 2.3, 0.05, C.stone, 0); base(t, f, 0, 3.4, 1.7); leafDoor(t, f, c[2], 1.05, [2.0, 3.95], C.door); doorSteps(t, f, c[2], 1.05, 1.95, -1, C); }});
  }
  { // ---- 149: four broad bays, frieze windows, a coach door
    const F = AT[7], L = F.L, g = photoGrid(0, 1.2), c = [1.62, 3.9, 6.25, 9.0], w = 1.4, y: [number, number, number] = [g.y(14.1), g.y(15.7), g.y(16.3)];
    houses.push({k: 0, tag, at: F, wall: C.black, pui: [1.75, C.hard],
      wins: [...cells(c, w, [g.p(5.85, 8.0)], SASH(2, 1, {...S, bars: [1.45]})), ...cells(c, w, [g.p(8.9, 10.95)], SASH(2, 1, {...S, bars: [1.35]})), ...cells(c, w, [g.p(11.8, 13.55)], SASH(2, 1, {...S, bars: [1.15]})), ...cells([c[1], c[2]], w, [[2.3, 6.0]], SASH(3, 1, {...S, bars: [2.1]})), at(c[0], 1.2, [2.0, 4.4], DOOR()), at(c[0], 1.2, [4.6, 5.9], SASH(1, 1, S)), at(c[3], 1.95, [0.6, 3.8], DOOR()), at(c[3], w, [4.45, 6.0], SASH(2, 1, S)), at(c[1], 1.2, [0.7, 1.35], SASH(4, 1, DF)), at(c[2], 1.4, [0.1, 1.35], DOOR())],
      shell: {ridge: 18.4, eaves: y[2] - 0.05, run: 3.2, depth: 12.3}, cornice: {y, proj: 0.6},
      extra: (t, f) => {
        sill(t, f, c, w, [5.85, 8.9, 11.8].map(g.y)); for (const s of c) { faceWindow(t, f, s, y[0] + 0.35, 1.25, 0.6, 0.06, {frame: C.stone, dark: C.glass}); slab(t, f.f, s, y[0] + 0.43, 0.06, 0.6, 0.03, C.stone, 0.16); } base(t, f, 2.9, 7.75, 1.75);
        // the white doorcase: posts, an entablature and a low pediment
        puiPosts(t, f, [[c[0] - 0.86, 0.36], [c[0] + 0.86, 0.36]], 1.95, 6.1, C.stone, 0.24); slab(t, f.f, c[0], 6.1, 2.15, 0.4, 0.26, C.stone, 0); slab(t, f.f, c[0], 6.5, 2.4, 0.14, 0.48, C.stone, 0); leafDoor(t, f, c[0], 1.2, [2.0, 4.4], C.door); slab(t, f.f, c[0], 4.4, 1.3, 0.2, 0.1, C.stone, 0); stoop(t, f.f, {t0: 0.55, t1: 2.75, top: 1.95, depth: 1.25, flights: [{t: 2.75, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
        for (const e of [-1, 1]) { for (let i = 0; i < 8; i++) slab(t, f.f, c[3] + e * 1.12, 0.1 + 0.46 * i, i % 2 ? 0.34 : 0.26, 0.42, 0.1, C.hard, 0); leafDoor(t, f, c[3] + e * 0.47, 0.96, [0.6, 3.8], C.door); ringSlab(t, f.f, c[3] + e * 0.47, 2.3, 0.14, 0.2, 0.03, C.iron, -0.08, 12); } slab(t, f.f, c[3], 3.85, 2.6, 0.24, 0.26, C.hard, 0);
        lumps(t, f.f, (c[1] + c[2]) / 2, 4.3, 0.08, [[0, 0, 0.16, 1, 1.6, 0.8], [0, 0.42, 0.13, 1, 1.4, 0.8], [0, 0.7, 0.09]], C.hard); slab(t, f.f, (c[1] + c[2]) / 2, 3.95, 0.3, 0.12, 0.2, C.hard, 0);
      }});
  }
  canalRow(b, rows, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
