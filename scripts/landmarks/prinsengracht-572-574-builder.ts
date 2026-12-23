import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps} from './canal-front-kit';
import {canalRow, sweptEdge, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-572-574-footprints.json';

/**
 * Prinsengracht 574 and 572, seen from the canal left to right: a dark house under a steep pointed gable with white key stones, corner discs and red
 * doors, and a red-brick house of about 1900 with a white bay window of two storeys, rounded at its corners, under a toothed pediment. Places and
 * heights off the boat of 22 January 2021 (TMX7316010203-001974_pano_0000_001151, 001152), checked on the car across the water of 20 March 2023;
 * ground floors off the street cars of 2016 and 2023.
 */
const C = {black: 'brick', red: 'pink', sand: 'bronze', door: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', wood: 'green', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.06}, E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w03-12';
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
/** one level of the bay window: three slabs, each narrower and further out, stand in for its rounded corners */
const bay = (t: BuildingTools, f: FR, s: number, w: number, y: number, h: number, col: Col, more = 0) => { for (const [cut, a, z] of [[0, 0, 0.32], [0.3, 0.32, 0.52], [0.7, 0.52, 0.66]]) slab(t, f.f, s, y, w - cut + more * 2, h, z - a + (a ? 0 : more), col, a ? a + more : 0); };
/** white posts and bars before one storey of the bay's glass */
const bayBars = (t: BuildingTools, f: FR, s: number, w: number, y: number, h: number) => { for (const e of [-1, 1]) { slab(t, f.f, s + e * (w / 2 - 0.05), y, 0.14, h, 0.36, C.frame, 0); slab(t, f.f, s + e * (w / 2 - 0.4), y, 0.13, h, 0.7, C.frame, 0); } slab(t, f.f, s, y + h * 0.62, w - 0.8, 0.08, 0.7, C.frame, 0); for (const k of [-0.28, 0, 0.28]) slab(t, f.f, s + k, y + h * 0.62, 0.04, h * 0.38, 0.69, C.frame, 0); };

export function buildPrinsengracht572574(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 574
    const c = [1.45, 3.22, 5.02], m = 3.18, L = 6.21, w = 1.24, S = [c[0], c[2]], foot = 12.85, side: P2[] = [[2.72, 13.15], [0.86, 16.45], [0.68, 16.5], [0.68, 17.0]];
    houses.push({k: 0, tag, at: line([4.599, -7.913], [-1.454, -9.31]), wall: C.black, pui: [3.68, C.stone],
      wins: [...cells(S, w, [[4.38, 6.75]], SASH(1, 2, E)), at(c[1], w, [3.88, 6.75], {...SASH(2, 2, {edge: 0.1}), frame: C.frame}), ...cells(c, w, [[7.65, 9.75]], SASH(2, 2, E)), ...cells(c, w, [[10.65, 12.42]], SASH(2, 2, E)), at(1.6, 1.56, [0.18, 2.1], {...DOOR(), cols: 2, back: C.door}), at(1.6, 1.56, [2.22, 3.08], SASH(2, 1, DF)), at(3.52, 1.2, [0.7, 3.1], SASH(1, 2, E)), at(5.2, 1.12, [0.7, 3.1], SASH(1, 2, E))],
      shell: {ridge: 16.3, depth: 15.4}, gable: {axis: m, neckHalf: 0.68, shoulderY: 13.1, footY: foot, clawTopY: 16.45, corniceY: 17.0, corniceH: 0.12, corniceHalf: 0.8, apexY: 17.6, crown: 'segment', step: {swept: true, coping: 0.05, steps: [[3.0, 13.1], ...side]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side.slice(0, 2), C.stone); slab(t, f.f, m, 17.0, 1.62, 0.14, 0.66, C.stone, -0.5); poly(t, f.f, m, 17.14, [[0.8, 0], [0, 0.42], [-0.8, 0]], 0.6, C.stone, -0.48); for (const s of [0.34, L - 0.3]) { ringSlab(t, f.f, s, 13.3, 0.02, 0.3, 0.3, C.stone, -0.24, 18); slab(t, f.f, s, 12.9, 0.5, 0.14, 0.5, C.stone, -0.42); }
        faceWindow(t, f, m, 13.18, 0.86, 1.4, 0, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, 13.26, 0.12, 1.4, 0.04, C.frame, 0.1); slab(t, f.f, m, 14.05, 0.85, 0.05, 0.035, C.frame, 0.1); for (const e of [-1, 1]) for (const y of [13.06, 13.8, 14.6]) slab(t, f.f, m + e * 0.6, y, 0.24, 0.2, 0.09, C.stone, 0); slab(t, f.f, m, 14.85, 0.22, 0.22, 0.1, C.stone, 0); drawHoistBeam(t, f, m, 15.4, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}});
        for (const s of c) for (const y of [6.92, 9.9, 12.56]) { slab(t, f.f, s, y, 0.22, y > 12 ? 0.24 : 0.3, 0.1, C.stone, 0); if (y < 12) lumps(t, f.f, s, y + 0.17, 0.1, [[0, 0, 0.09, 1, 1.2, 0.6]], C.stone); }
        sills(t, f, c, w, [7.65, 10.65], C.stone); for (const s of c) windowRail(t, f, s, w - 0.05, 10.7, 0.4, C.frame, {rings: true, bars: 7, out: 0.12}); windowRail(t, f, c[1], w, 3.95, 0.68, C.door, {rings: true, out: 0.16});
        for (const s of S) { slab(t, f.f, s, 3.9, w, 0.06, 0.12, C.stone, 0); slab(t, f.f, s, 4.24, w + 0.12, 0.12, 0.16, C.stone, 0); for (let k = 0; k < 8; k++) slab(t, f.f, s - 0.52 + k * 0.149, 3.96, 0.08, 0.28, 0.08, C.stone, 0); } longBand(t, f, 0, L, 3.55, 3.7, 0.12, C.stone); longBand(t, f, 0, L, 3.7, 3.8, 0.24, C.stone);
        for (const s of [1.6, 3.52, 5.2]) lumps(t, f.f, s, 3.33, 0.04, [[0, 0, 0.13, 1, 1.2, 0.8]], C.stone); slab(t, f.f, 2.48, 2.7, 0.18, 0.36, 0.18, C.door, 0.05); longBand(t, f, 2.55, L, 0.05, 0.5, 0.08, C.hard); longBand(t, f, 0, 0.7, 0.05, 0.5, 0.08, C.hard);
      }});
  }
  { // ---- 572
    const m = 3.22, L = 6.4, W = 2.46, a = 1.2, z = 5.18, w = 1.26, y: [number, number, number] = [10.42, 10.75, 11.08], B = {edge: 0.1};
    houses.push({k: 1, tag, at: line([-1.454, -9.31], [-7.667, -10.84]), wall: C.red, pui: [0.55, C.hard],
      wins: [...cells([a, z], w, [[3.98, 6.42], [7.78, 9.62]], SASH(2, 2, B)), ...cells([a, m], 1.28, [[0.62, 2.62]], SASH(2, 2, B)), at(z, 1.02, [0.3, 2.62], {...DOOR(2.1), back: C.wood})],
      shell: {ridge: 14.9, eaves: 11.0, run: 3.4, depth: 17.5}, cornice: {y, proj: 0.45, dentils: 0.24},
      extra: (t, f) => {
        const half = 3.3, rise = 1.75; poly(t, f.f, m, y[2], [[half - 0.1, 0], [0, rise - 0.06], [-half + 0.1, 0]], 0.4, C.stone, -0.3); for (const e of [-1, 1]) { const q: P2[] = [[e * half, 0], [0, rise], [0, rise + 0.24], [e * (half + 0.22), 0.1]]; poly(t, f.f, m, y[2], e > 0 ? q.reverse() : q, 0.75, C.stone, -0.3); for (let k = 1; k < 13; k++) { const x = e * k * 0.24; slab(t, f.f, m + x, y[2] + rise * (1 - Math.abs(x) / half) - 0.17, 0.13, 0.13, 0.1, C.stone, 0.1); } }
        ringSlab(t, f.f, m, y[2] + 0.72, 0.36, 0.48, 0.08, C.stone, 0.1, 22); poly(t, f.f, m, y[2] + 0.72, Array.from({length: 18}, (_, i): P2 => [0.37 * Math.cos(Math.PI * i / 9), 0.37 * Math.sin(Math.PI * i / 9)]), 0.03, C.black, 0.1);
        for (const e of [-1, 1]) slab(t, f.f, m + e * 0.85, 2.72, 0.26, 0.5, 0.5, C.sand, 0); bay(t, f, m, W, 3.18, 0.16, C.sand, 0.06); bay(t, f, m, W, 3.34, 0.84, C.red); bay(t, f, m, W, 4.18, 0.14, C.frame, 0.05); bay(t, f, m, W - 0.1, 4.32, 2.4, C.glass, -0.05); bayBars(t, f, m, W, 4.32, 2.4); bay(t, f, m, W, 6.72, 0.3, C.frame, 0.07); bay(t, f, m, W, 7.02, 0.86, C.red); bay(t, f, m, W, 7.88, 0.14, C.frame, 0.05); bay(t, f, m, W - 0.1, 8.02, 1.88, C.glass, -0.05); bayBars(t, f, m, W, 8.02, 1.88); bay(t, f, m, W, 9.9, 0.36, C.frame, 0.07);
        for (const y0 of [3.34, 7.02]) for (const e of [-0.86, -0.28, 0.28, 0.86]) slab(t, f.f, m + e, y0, 0.07, 0.86, Math.abs(e) > 0.5 ? 0.57 : 0.7, C.frame, 0);
        for (const [p, q] of [[0, 0.5], [1.9, 1.97], [4.48, 4.5], [5.85, L]]) for (const h of [4.6, 6.0, 8.35, 9.3, 1.5]) if (q - p > 0.2) longBand(t, f, p, q, h, h + 0.13, 0.04, C.sand); sills(t, f, [a, z], w, [3.98, 7.78], C.sand); for (const s of [a, z]) for (const h of [6.42, 9.62]) slab(t, f.f, s, h, w + 0.2, 0.24, 0.07, C.sand, 0); for (const [s, l] of [[a, 1.4], [m, 1.4], [z, 1.15]]) { slab(t, f.f, s, 2.66, l, 0.12, 0.18, C.door, 0); slab(t, f.f, s, 2.8, l + 0.1, 0.18, 0.06, C.sand, 0); }
        slab(t, f.f, z, 0.02, 1.3, 0.26, 0.4, C.hard, 0); for (const s of [2.3, 4.15]) slab(t, f.f, s, 14.85, 0.1, 0.55, 0.1, C.dark, -3.5);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
