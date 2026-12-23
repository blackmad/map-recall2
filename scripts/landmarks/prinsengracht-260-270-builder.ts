import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {cantedBayOn} from './canted-bay-kit';
import {anchors, canalRow, dome, leafDoor, photoGrid, puiPosts, rowParts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-260-270-footprints.json';

/**
 * Prinsengracht 260 to 270, five fronts at the Elandsstraat. 270 a pointed brick gable of about 1910 beside a tall glazed bay over its shop; 266-268 a broad
 * brick warehouse front with rusticated ends and a many-paned shop window; 264 brick with a white lijst over a coach door; 262 a tall black-and-white pui; 260
 * cream, two iron balconies up its middle and a round-headed loft light between two quarter lights. Heights off the boat of 22 January 2021
 * (TMX7316010203-001974_pano_0000_000619, _000620, _000621, _000792) raised 0.4 m, doors off the cars of 2016 to 2025.
 */
const C = {brown: 'bronze', brick: 'greyBrick', red: 'pink', cream: 'red', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07, bar: 0.05}, S = {edge: 0.11, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = source as unknown as RowSource, tag = 'w02-94', g = photoGrid(0, 0.4);
// the fronts meet at the map's own jogs, about a metre off the party walls behind them
const P: P2[] = [[3.42, 20.93], [3.72, 15.09], [4.47, 1.25], [4.86, -4.98], [5.19, -10.89], [5.43, -17.16]], AT = P.slice(1).map((p, i) => line(P[i], p));
const BACK: P2[][] = [[[-14.92, 21.61], [-12.42, 27.58]], [[-7.34, 7.31], [-12.7, 9.55], [-18.39, 11.95], [-14.92, 21.61]], [[-3.71, -1.4], [-6.58, -0.2], [-10.08, 1.27], [-7.34, 7.31]], [[-12.27, -3.56], [-10.08, 1.27], [-6.58, -0.2], [-7.43, -2.22], [-4.56, -3.43], [-3.71, -1.4]], [[-14.62, -8.74], [-12.27, -3.56]]], K = [4, 3, 0, 1, 2];
const rings = BACK.map((r, i): P2[] => [P[i], P[i + 1], ...r]);
const raw: RowSource = {...src, nativeRings: src.nativeRings.map((_, k) => rings[K.indexOf(k)])};

export function buildPrinsengracht260270(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cased} = rowParts(g.y, C), T = 0.16;
  { // ---- 270: a pointed gable and a bay
    const F = AT[0], L = F.L, m = L / 2, a = 1.15, q = 3.72, side: P2[] = [[m - 0.02, g.y(12.95)], [m - 0.1, g.y(13.1)], [0.2, g.y(17.75)], [0.14, g.y(18.0)]];
    houses.push({k: K[0], tag, at: F, wall: C.brown, pui: [3.3, C.stone],
      wins: [retailBay(2.5, 3.5, [0.9, 3.0], {signs: {main: {y0: 3.05, y1: 3.28, outM: 0.05}}}), at(5.0, 0.95, [0.15, 2.95], DOOR()), ...cells([a], 0.95, [g.p(4.15, 5.85), g.p(7.15, 8.95), g.p(10.2, 12.05)], SASH(1, 1, {...S, bars: [1.0]}))],
      shell: {ridge: g.y(17.2), depth: 11.6},
      gable: {axis: m, neckHalf: 0.14, shoulderY: g.y(12.95), footY: g.y(12.7), clawTopY: g.y(17.9), corniceY: g.y(17.98), corniceH: 0.08, corniceHalf: 0.2, apexY: g.y(18.15), crown: 'segment', step: {swept: true, coping: 0.06, steps: side, lights: [{s: m + 0.15, w: 1.4, y: g.p(13.7, 14.75)}]}},
      extra: (t, f) => {
        for (const e of [-1, 1]) { const p: P2[] = [[e * (m - 0.12), g.y(13.1)], [e * (m + 0.02), g.y(13.14)], [e * 0.34, g.y(17.82)], [e * 0.2, g.y(17.75)]]; poly(t, f.f, m, 0, e > 0 ? p : p.reverse(), 0.55, C.stone, -0.46); }
        cantedBayOn(t, f.f, {plan: {t: q, base: 3.7, front: 2.75, out: 0.62}, body: [g.y(3.45), g.y(13.4)], colours: {wall: C.brown, trim: C.stone, glass: C.glass, frame: C.stone}, windows: ([[4.1, 5.85], [7.25, 9.05], [10.45, 12.2]] as P2[]).map(([u, v]) => ({y0: g.y(u), y1: g.y(v), cols: 3, rows: 2, sideCols: 1, margin: 0.04, out: 0.02, rowWeights: [2, 1]})), bands: [{y: g.y(13.4), h: 0.14, d: 0.06, colour: C.brown}, ...[3.95, 7.1, 10.3].map(v => ({y: g.y(v), h: 0.13, d: 0.09}))]});
        sill(t, f, [a], 0.95, [4.15, 7.15, 10.2]); slab(t, f.f, q - 0.5, 3.3, 4.2, 0.18, 0.95, C.stone, 0); slab(t, f.f, m + 0.15, g.y(13.79), 1.22, 0.88, 0.04, C.glass, 0.11); slab(t, f.f, m + 0.15, g.y(13.79), 0.08, 0.88, 0.04, C.stone, 0.15); drawHoistBeam(t, f, m, g.y(15.35), {c: C.dark, hookC: C.dark, hook: {}}); for (const s of [0.18, L - 0.18]) for (const v of [5.6, 8.7, 11.8]) slab(t, f.f, s, g.y(v), 0.3, 0.24, 0.05, C.stone, 0);
        for (const s of [0.3, L - 0.2]) for (const v of [0.55, 1.35, 2.15]) slab(t, f.f, s, v, 0.4, T, 0.05, C.brown, 0); leafDoor(t, f, 5.0, 0.95, [0.15, 2.95], C.door, 0.22);
      }});
  }
  { // ---- 266-268: a broad front between rusticated ends
    const F = AT[1], L = F.L, m = L / 2, c = [-3.8, -1.9, 0, 1.9, 3.8].map(d => m + 0.1 + d), w = 1.5, W = 5.6, y: [number, number, number] = [g.y(12.55), g.y(13.15), g.y(13.55)], A = y[2], n = 6;
    houses.push({k: K[1], tag, at: F, wall: C.brick, pui: [2.0, C.hard],
      wins: [retailBay(m - 0.1, W, [1.0, 3.6], {signs: {main: {y0: 3.7, y1: 4.05, outM: 0.12}}}), at(m - 0.1, W, [4.15, 5.45], SASH(n, 1, {frame: C.stone, edge: 0.1, bar: 0.1})), at(2.35, 1.0, [2.25, 3.4], SASH(2, 2, S)), at(2.35, 1.0, [0.12, 2.15], DOOR()), at(m + 4.4, 1.0, [0.12, 2.35], DOOR()), at(m + 4.4, 1.0, [2.45, 2.85], SASH(2, 1, S)), ...cells(c, w, [g.p(6.9, 9.0), g.p(9.95, 12.05)], SASH(2, 1, {...S, bars: [1.45]}), 0.05)],
      shell: {ridge: g.y(15.55), eaves: A - 0.05, run: 3.2, depth: 12.4}, cornice: {y, proj: 0.6},
      extra: (t, f) => {
        for (const s of [0.55, L - 0.55]) for (let k = 0; k < 21; k++) slab(t, f.f, s, 2.1 + k * 0.5, 0.95, 0.07, 0.07, C.brick, 0); sill(t, f, c, w, [6.9, 9.95]);
        longBand(t, f, m - 0.1 - W / 2 - 0.12, m - 0.1 + W / 2 + 0.12, 5.52, 5.72, 0.32, C.stone); longBand(t, f, m - 0.1 - W / 2, m - 0.1 + W / 2, 3.64, 4.12, 0.1, C.stone); for (const e of [-1, 1]) slab(t, f.f, m - 0.1 + e * (W / 2 + 0.06), 1.0, 0.14, 4.52, 0.12, C.stone, 0);
        for (const e of [-1.85, 1.85]) { const s = m + e; slab(t, f.f, s, A, 1.55, 1.15, 1.9, C.stone, -1.93); slab(t, f.f, s, A + 0.12, 1.15, 0.95, 0.05, C.glass, -0.03); slab(t, f.f, s, A + 0.12, 0.08, 0.95, 0.04, C.stone, 0.02); poly(t, f.f, s, A + 1.15, [[0.95, 0], [0.95, 0.1], [0.45, 0.25], [0.2, 0.55], [-0.2, 0.55], [-0.45, 0.25], [-0.95, 0.1], [-0.95, 0]], 0.5, C.stone, -0.6); }
        for (const s of [m - 3.6, m + 3.6]) { slab(t, f.f, s - 0.4, 2.55, 0.05, 0.05, 0.55, C.iron, 0); slab(t, f.f, s - 0.4, 2.6, 0.26, 0.45, 0.26, C.iron, 0.42); } leafDoor(t, f, 2.35, 1.0, [0.12, 2.15], C.door, 0.22); leafDoor(t, f, m + 4.4, 1.0, [0.12, 2.35], C.door, 0.22);
      }});
  }
  { // ---- 264: a white lijst over a coach door
    const F = AT[2], L = F.L, c = [1.25, 3.1, 4.95], w = 1.25, y: [number, number, number] = [g.y(11.7), g.y(12.55), g.y(12.85)];
    houses.push({k: K[2], tag, at: F, wall: C.red, pui: [3.35, C.stone],
      wins: [at(1.78, 2.75, [0.12, 2.75], DOOR()), at(4.45, 1.0, [0.15, 2.3], DOOR()), at(4.45, 1.0, [2.4, 2.8], SASH(1, 1, DF)), ...cells(c, w, [g.p(3.4, 5.4), g.p(6.4, 8.5), g.p(9.35, 11.25)], SASH(2, 1, {...S, bars: [1.3]}))],
      shell: {ridge: y[2] + 1.0, eaves: y[2] - 0.05, run: 2.4, depth: 7.9}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        sill(t, f, c, w, [3.4, 6.4, 9.35]); longBand(t, f, 0, L, 3.35, 3.55, 0.35, C.stone); longBand(t, f, 0, L, 2.92, 3.32, 0.1, C.stone); puiPosts(t, f, [[0.2, 0.28], [3.52, 0.34], [L - 0.5, 0.5]], 0, 2.9, C.stone, 0.12); for (const v of [0.7, 1.35, 2.0]) slab(t, f.f, 1.78, v, 2.6, 0.05, 0.03, C.iron, -0.17); slab(t, f.f, 1.78, 0.14, 0.05, 2.55, 0.03, C.iron, -0.17); leafDoor(t, f, 4.45, 1.0, [0.15, 2.3], C.door, 0.22); drawHoistBeam(t, f, 2.95, g.y(11.62), {c: C.stone, hookC: C.dark, hook: {}});
      }});
  }
  { // ---- 262: a tall pui
    const F = AT[3], L = F.L, c = [1.12, 2.93, 4.7], w = 1.2, y: [number, number, number] = [g.y(12.35), g.y(13.5), g.y(13.85)];
    houses.push({k: K[3], tag, at: F, wall: C.red, pui: [5.3, C.stone],
      wins: [retailBay(1.95, 3.1, [0.12, 3.0], {signs: {main: {y0: 4.72, y1: 5.02, outM: 0.1}}}), at(4.62, 1.25, [0.15, 3.0], DOOR()), at(1.95, 3.1, [3.15, 4.6], SASH(3, 1, DF)), at(4.62, 1.25, [3.15, 4.6], SASH(2, 1, DF)), ...cells(c, w, [g.p(5.2, 7.35), g.p(8.3, 9.95)], SASH(2, 1, {...S, bars: [1.1]}), 0.05), ...cells([c[0], c[2]], w, [g.p(11.05, 11.95)], SASH(1, 1, S)), at(c[1], w, g.p(10.75, 12.0), SASH(2, 2, S))],
      shell: {ridge: y[2] + 1.0, eaves: y[2] - 0.05, run: 2.4, depth: 8.3}, cornice: {y, proj: 0.5},
      extra: (t, f) => { sill(t, f, c, w, [5.2, 8.3]); sill(t, f, [c[0], c[2]], w, [11.05]); sill(t, f, [c[1]], w, [10.75]); puiPosts(t, f, [[0.16, 0.26], [3.74, 0.24], [L - 0.2, 0.34]], 0, 4.65, C.stone, 0.12); longBand(t, f, 0, L, 4.68, 5.08, 0.1, C.stone); longBand(t, f, 0, L, 5.08, 5.32, 0.36, C.stone); for (const s of [4.32, 4.93]) leafDoor(t, f, s, 0.58, [0.15, 3.0], C.door, 0.22); anchors(t, f, [0.25, 2.02, 3.82, L - 0.2].flatMap(s => [7.9, 10.4].map((v): P2 => [s, g.y(v)])), C.iron); }});
  }
  { // ---- 260: cream, two balconies, a round-headed loft light
    const F = AT[4], L = F.L, m = L / 2, c = [m - 1.75, m, m + 1.75], w = 1.12, side: P2[] = [[m - 0.02, g.y(12.05)], [m - 0.35, g.y(12.6)], [m - 0.75, g.y(13.0)], [m - 1.02, g.y(13.5)], [m - 1.05, g.y(14.15)]];
    houses.push({k: K[4], tag, at: F, wall: C.cream,
      wins: [at(3.6, 1.7, [0.75, 2.05], SASH(1, 1, S)), at(c[0] + 0.15, 1.1, [1.95, 4.0], DOOR()), at(c[0] + 0.15, 1.1, [4.1, 4.75], SASH(1, 1, S)), ...cells([m + 0.2, c[2] + 0.15], 1.22, [g.p(2.3, 4.4)], SASH(1, 1, {...S, bars: [1.55]})), ...[[5.35, 7.35], [8.4, 10.4]].flatMap(([u, v]): Win[] => [at(c[0], w, g.p(u, v), SASH(1, 1, {...S, bars: [1.35]})), at(m, 1.25, g.p(u - 0.3, v), SASH(2, 1, {...S, bars: [1.7]})), at(c[2], w, g.p(u, v), SASH(1, 1, {...S, bars: [1.35]}))])],
      shell: {ridge: g.y(13.9), depth: 12.9},
      gable: {axis: m, neckHalf: m - 1.05, shoulderY: g.y(12.05), footY: g.y(11.0), clawTopY: g.y(14.1), corniceY: g.y(14.15), corniceH: 0.1, corniceHalf: m - 0.95, apexY: g.y(14.3), crown: 'segment', step: {swept: true, coping: 0.08, steps: side, lights: [{s: m, w: 1.45, y: g.p(11.5, 12.85)}]}},
      extra: (t, f) => {
        poly(t, f.f, m, g.y(12.87), [...dome(0.8, 0.42), ...dome(0.66, 0.3).reverse()], 0.09, C.stone, 0.03); poly(t, f.f, m, g.y(12.87), dome(0.66, 0.3), 0.05, C.glass, 0.03);
        for (const e of [-1, 1]) { const q = (r: number): P2[] => [[0, 0], ...[0, 1, 2, 3, 4].map((k): P2 => [e * r * Math.cos(k * Math.PI / 8) * 0.45, r * Math.sin(k * Math.PI / 8) * 1.25])], o = (l: P2[]) => e > 0 ? l : [...l].reverse(); poly(t, f.f, m + e * 0.98, g.y(11.5), o(q(1.1)), 0.05, C.stone, 0.03); poly(t, f.f, m + e * 1.02, g.y(11.57), o(q(0.9)), 0.05, C.glass, 0.09); }
        slab(t, f.f, m, g.y(11.6), 1.26, 1.2, 0.04, C.glass, 0.11); for (const e of [-0.2, 0.2]) slab(t, f.f, m + e, g.y(11.6), 0.04, 1.2, 0.04, C.stone, 0.15);
        for (const v of [5.0, 8.05]) { slab(t, f.f, m + 0.05, g.y(v) - 0.14, 2.1, 0.14, 0.85, C.hard, 0); for (const e of [-1, 1]) slab(t, f.f, m + 0.05 + e * 0.85, g.y(v) - 0.5, 0.16, 0.36, 0.55, C.cream, 0); windowRail(t, f, m + 0.05, 2.0, g.y(v) + 0.06, 0.9, C.iron, {out: 0.8, bars: 12}); for (const e of [-1, 1]) for (const d of [0.25, 0.5]) slab(t, f.f, m + 0.05 + e * 0.98, g.y(v), 0.025, 0.95, 0.025, C.iron, d); }
        sill(t, f, [c[0], c[2]], w, [5.35, 8.4]); sill(t, f, [m + 0.2, c[2] + 0.15], 1.22, [2.3]); cased(t, f, [c[0] + 0.15], 1.1, [[1.95, 4.75]]); leafDoor(t, f, c[0] + 0.15, 1.1, [1.95, 4.0], C.door, 0.22); STEPS(t, f, c[0] + 0.15, 1.35, 1.9); drawHoistBeam(t, f, m, g.y(13.5), {c: C.dark, hookC: C.dark, hook: {}});
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
const STEPS = (t: BuildingTools, f: Parameters<typeof longBand>[1], s: number, w: number, top: number) => { const n = Math.round(top / 0.21), h = top / n; for (let k = 0; k < n; k++) slab(t, f.f, s, h * k, w, h, 0.45 + (n - 1 - k) * 0.22, C.hard, 0); };
