import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {volute} from './canal-gables';
import {lumps, stoop} from './canal-front-kit';
import {canalRow, photoGrid, type CanalHouse, type HouseGable, type RowSource} from './canal-house';
import source from './herengracht-506-510-footprints.json';

/**
 * Herengracht 510 down to 506, seen from the canal left to right: three brown fronts under tall neck gables whose wings are sculpture: sea gods seated
 * on dolphins at 510, tritons blowing shells at 508, a pair of dolphins at 506. Places and heights off the picture over the canal of 17 February 2020
 * (TMX7316010203-001646_pano_0001_000016), lowered 0.1 m to the pavement; the sculpture off the boat of 22 January 2021 (001975_pano_0000_000593,
 * 000594); doors, stoops and basements off the street cars of 2021 and 2023.
 */
const C = {brown: 'brick', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.08}, B = {edge: 0.17};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-13', g = photoGrid(0, -0.1), FOOT = 16.45;
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.16, 0.12, 0.1, col, 0); };
const gable = (m: number, half: number, light: {w: number; y: P2}): HouseGable => ({axis: m, neckHalf: half, shoulderY: g.y(FOOT), footY: g.y(16.4), clawTopY: g.y(20.0), corniceY: g.y(20.95), corniceH: 0.24, corniceHalf: half + 0.34, apexY: g.y(22.05), crown: 'segment', neck: {wings: 'garland', wingTop: 0.12, ledge: false, lights: [{s: m, w: light.w, y: light.y, cols: 2, rows: 2, depth: 0.06, sill: C.stone}]}});

/** a closed line through the points, rounded (Catmull-Rom, three steps a side) */
const round = (p: P2[], n = 3): P2[] => p.flatMap((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], d = p[(i + 2) % p.length]; return Array.from({length: n}, (_, k): P2 => { const u = k / n, q = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u); return [q(0), Math.max(0.1, q(1))]; }); });
/** the same line drawn in by `d` (the points run clockwise: up the neck side, out over the top, back along the foot) */
const inset = (p: P2[], d: number): P2[] => p.map((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [b[0] + d * (c[1] - a[1]) / l, b[1] - d * (c[0] - a[0]) / l]; });
/**
 * One carved wing, `e` its side of the neck: x runs out from the neck, y up from the wing's foot. Every body is its own silhouette, rounded towards the
 * front in three steps, each standing before the last: the leaf-work, the beast, its rider.
 */
const wing = (t: BuildingTools, f: FR, m: number, half: number, e: -1 | 1, bodies: P2[][], reach: number, eye: P2) => {
  const X = (x: number) => m + e * (half + x), y0 = g.y(FOOT), turn = (p: P2[]): P2[] => { const q = p.map(([x, y]): P2 => [X(x), y0 + y]); return e < 0 ? q : q.reverse(); };
  slab(t, f.f, X(reach / 2), y0 - 0.12, reach + 0.03, 0.16, 0.62, C.stone, -0.5); slab(t, f.f, X(reach / 2), y0 + 0.04, reach, 0.1, 0.5, C.stone, -0.42);
  bodies.forEach((b, k) => { const line = round(b), out = -0.03 + 0.11 * k; for (const [d, a, z] of [[0, -0.32, out], [0.035, out, out + 0.06], [0.085, out + 0.06, out + 0.1]]) poly(t, f.f, 0, 0, turn(d ? inset(line, d) : line), z - a, C.stone, a); });
  lumps(t, f.f, 0, y0, 0.2, [[X(eye[0]), eye[1], 0.06, 1, 1, 0.8]], C.stone, 7);
};
/** the leaf-work that climbs a neck's side */
const CLIMB: P2[] = [[-0.02, 0.1], [-0.02, 3.75], [0.1, 3.72], [0.28, 3.5], [0.3, 3.2], [0.15, 2.95], [0.36, 2.72], [0.42, 2.35], [0.28, 2.0], [0.58, 1.75], [0.68, 1.35], [0.52, 0.95], [0.6, 0.1]];
const DOLPHIN: P2[] = [[-0.02, 0.1], [-0.02, 0.8], [0.4, 0.88], [0.8, 0.82], [1.2, 0.98], [1.5, 1.24], [1.85, 1.28], [2.08, 1.02], [2.1, 0.7], [1.94, 0.42], [2.08, 0.12]];
const SEA_GOD: P2[] = [[0.58, 0.35], [0.66, 0.78], [0.84, 1.02], [0.94, 1.25], [0.96, 1.6], [0.9, 1.85], [1.0, 2.0], [0.97, 2.2], [1.1, 2.36], [1.25, 2.28], [1.27, 2.1], [1.2, 1.98], [1.4, 1.86], [1.58, 1.58], [1.78, 1.34], [1.66, 1.14], [1.46, 1.3], [1.42, 1.0], [1.3, 0.7], [1.0, 0.56], [0.84, 0.28]];
const COILS: P2[] = [[-0.02, 0.1], [-0.02, 0.9], [0.18, 1.0], [0.42, 1.16], [0.76, 1.18], [1.06, 1.02], [1.3, 0.72], [1.5, 0.5], [1.86, 0.44], [2.06, 0.34], [2.12, 0.12]];
const TRITON: P2[] = [[1.18, 0.5], [1.2, 1.0], [1.28, 1.35], [1.2, 1.7], [1.3, 1.9], [1.42, 1.96], [1.34, 2.1], [1.38, 2.3], [1.54, 2.35], [1.66, 2.22], [1.68, 2.1], [1.86, 2.3], [2.02, 2.44], [2.1, 2.34], [1.94, 2.12], [1.94, 1.72], [1.84, 1.52], [1.76, 1.72], [1.72, 1.55], [1.72, 1.2], [1.76, 0.8], [1.7, 0.45]];

export function buildHerengracht506510(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], w = 1.46, top = 2.4;
  { // ---- 510: sea gods, one arm on their dolphin's head; a round window in the neck
    const c = [1.52, 3.8, 6.05], m = 3.72, half = 1.5, L = 7.47;
    houses.push({k: 0, tag, at: line([5.71, -10.71], [-1.58, -12.37]), wall: C.brown, pui: [2.95, C.hard],
      wins: [...cells(c.slice(1), w, [g.p(3.25, 6.55)], SASH(2, 2, B)), ...cells(c, w, [g.p(7.95, 10.45)], SASH(2, 2, E)), ...cells(c, w, [g.p(11.35, 13.1), g.p(14.1, 15.65)], SASH(2, 2, E)), at(c[0], 1.16, [top + 0.05, 4.75], DOOR()), at(c[0], 1.3, [4.98, 6.45], SASH(1, 1, B)), at(0.95, 1.3, [0.12, 1.95], DOOR()), at(c[1] + 0.4, 0.9, [1.0, 2.05], SASH(4, 1, DF)), at(c[2], 1.2, [0.85, 2.1], SASH(5, 4, {frame: C.dark, edge: 0.06, bar: 0.03}))],
      shell: {ridge: 20.3, depth: 27.5}, gable: gable(m, half, {w: 1.4, y: g.p(16.6, 17.85)}),
      extra: (t, f) => {
        for (const e of [-1, 1] as const) wing(t, f, m, half, e, [CLIMB, DOLPHIN, SEA_GOD], 2.12, [1.9, 1.0]);
        ringSlab(t, f.f, m, g.y(18.95), 0.36, 0.58, 0.09, C.stone, 0.01, 22); poly(t, f.f, m, g.y(18.95), Array.from({length: 18}, (_, i): P2 => [0.37 * Math.cos(Math.PI * i / 9), 0.37 * Math.sin(Math.PI * i / 9)]), 0.04, C.dark, 0.01); drawHoistBeam(t, f, m, g.y(20.05), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.05, hook: {}});
        sills(t, f, c, w, [7.95, 11.35, 14.1], C.hard); longBand(t, f, 2.4, L, 2.82, 2.98, 0.1, C.hard); for (const e of [-1, 1]) slab(t, f.f, c[0] + e * 0.72, top, 0.18, 2.5, 0.1, C.stone, 0); slab(t, f.f, c[0], 4.8, 1.7, 0.15, 0.2, C.stone, 0); ringSlab(t, f.f, c[0], 5.72, 0.36, 0.42, 0.04, C.stone, -0.12, 8);
        stoop(t, f.f, {t0: 0.04, t1: 2.35, top, depth: 1.5, flights: [{t: 2.35, dir: 1, n: 12}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 508: tritons with coiled tails, blowing shells turned outwards; small panes on two floors
    const c = [1.55, 3.78, 6.02], m = 3.75, half = 1.5, L = 7.45, S = (r: number) => SASH(4, r, {edge: 0.08, bar: 0.03}), D = c[2];
    houses.push({k: 1, tag, at: line([-1.58, -12.37], [-8.87, -14.04]), wall: C.brown, pui: [3.0, C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(3.25, 6.6)], S(6)), ...cells(c, w, [g.p(7.95, 10.5)], S(5)), ...cells(c, w, [g.p(11.4, 13.1), g.p(14.1, 15.65)], S(4)), at(D, 1.2, [top + 0.05, 5.35], DOOR()), at(D, 1.2, [5.5, 6.45], SASH(1, 1, DF)), ...cells(c.slice(0, 2), 1.35, [[1.0, 2.2]], SASH(7, 1, DF)), at(D + 0.3, 1.0, [0.12, 2.05], DOOR())],
      shell: {ridge: 20.2, depth: 28}, gable: gable(m, half, {w: 1.42, y: g.p(16.7, 17.95)}),
      extra: (t, f) => {
        for (const e of [-1, 1] as const) wing(t, f, m, half, e, [CLIMB, COILS, TRITON], 2.14, [0.5, 0.75]);
        ringSlab(t, f.f, m, g.y(19.0), 0.36, 0.58, 0.1, C.stone, 0.01, 22); poly(t, f.f, m, g.y(19.0), Array.from({length: 18}, (_, i): P2 => [0.37 * Math.cos(Math.PI * i / 9), 0.37 * Math.sin(Math.PI * i / 9)]), 0.05, C.stone, 0.01); drawHoistBeam(t, f, m, g.y(20.05), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.05, hook: {}});
        sills(t, f, c, w, [7.95, 11.4, 14.1], C.hard); longBand(t, f, 0, 4.9, 2.86, 3.03, 0.1, C.hard); for (const e of [-1, 1]) slab(t, f.f, D + e * 0.76, top, 0.26, 4.3, 0.16, C.stone, 0); slab(t, f.f, D, 6.62, 1.8, 0.24, 0.2, C.stone, 0); slab(t, f.f, D, 6.86, 1.95, 0.1, 0.3, C.stone, 0); slab(t, f.f, D, 5.36, 1.26, 0.13, 0.1, C.stone, 0); ringSlab(t, f.f, D, 5.98, 0.3, 0.36, 0.04, C.stone, -0.12, 16);
        stoop(t, f.f, {t0: 4.95, t1: L, top, depth: 1.5, flights: [{t: 4.95, dir: -1, n: 12}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 506: broad white window frames, dolphins with their tails up the neck, a white door case with a deep lid
    const c = [1.45, 3.72, 5.95], m = 3.66, half = 1.5, L = 7.47, D = c[0];
    const TAIL: P2[] = [[-0.02, 0.1], [-0.02, 3.7], [0.08, 3.65], [0.16, 3.3], [0.2, 2.78], [0.44, 2.62], [0.36, 2.4], [0.42, 1.9], [0.62, 1.42], [0.95, 1.16], [1.3, 0.9], [1.4, 0.12]];
    const HEAD: P2[] = [[0.3, 0.3], [0.36, 0.95], [0.6, 1.28], [0.95, 1.12], [1.32, 1.2], [1.7, 1.38], [2.0, 1.3], [2.12, 1.0], [2.06, 0.7], [1.84, 0.46], [1.5, 0.4], [1.0, 0.24]];
    houses.push({k: 2, tag, at: line([-8.87, -14.04], [-16.15, -15.71]), wall: C.brown, pui: [2.95, C.hard],
      wins: [...cells(c.slice(1), 1.56, [g.p(3.2, 6.65)], SASH(1, 2, B)), ...cells(c, 1.6, [g.p(7.65, 10.3)], SASH(1, 2, B)), ...cells(c, 1.6, [g.p(11.35, 13.2), g.p(13.95, 15.8)], SASH(2, 2, B)), at(D, 1.12, [top + 0.05, 5.1], DOOR()), at(D, 1.12, [5.42, 6.3], SASH(1, 1, DF)), at(D, 1.5, [0.12, 1.95], DOOR()), ...cells(c.slice(1), 1.3, [[1.0, 2.1]], SASH(6, 1, DF))],
      shell: {ridge: 20.3, depth: 32}, gable: gable(m, half, {w: 1.56, y: g.p(16.65, 18.15)}),
      extra: (t, f) => {
        for (const e of [-1, 1] as const) { wing(t, f, m, half, e, [TAIL, HEAD], 2.12, [1.88, 1.05]); volute(t, f.f, m + e * (half + 1.88), g.y(FOOT) + 0.3, 0.16, e, C.stone, {out: 0.18, d: 0.1, back: 0.15}); }
        drawHoistBeam(t, f, m, g.y(20.05), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.05, hook: {}}); sills(t, f, c, 1.6, [7.65, 11.35, 13.95], C.hard); longBand(t, f, 2.6, L, 2.82, 2.98, 0.1, C.hard);
        for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.84, top, 0.42, 4.1, 0.16, C.stone, 0); for (const q of [-0.12, 0, 0.12]) slab(t, f.f, D + e * 0.84 + q, top + 0.35, 0.06, 3.5, 0.04, C.stone, 0.16); slab(t, f.f, D + e * 0.84, 6.3, 0.52, 0.16, 0.24, C.stone, 0); } slab(t, f.f, D, 6.45, 2.2, 0.3, 0.2, C.stone, 0); slab(t, f.f, D, 6.75, 2.35, 0.13, 0.4, C.stone, 0); slab(t, f.f, D, 6.88, 2.5, 0.14, 0.52, C.stone, 0); slab(t, f.f, D, 5.12, 1.24, 0.24, 0.1, C.stone, 0); ringSlab(t, f.f, D, 5.86, 0.28, 0.34, 0.04, C.stone, -0.12, 16);
        stoop(t, f.f, {t0: 0, t1: 2.55, top, depth: 1.5, flights: [{t: 2.55, dir: 1, n: 12}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
