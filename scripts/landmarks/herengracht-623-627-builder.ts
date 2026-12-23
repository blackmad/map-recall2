import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {balustradeRun} from './canal-front-kit';
import {canalRow, cutOutline, doorSteps, leafDoor, lidDormer, plainFronts, rowParts, weldCorners, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-623-627-footprints.json';

/**
 * Herengracht 623 to 627 round the corner to Amstel 212 to 208: a white wooden front; a narrow brick house of 1902 with a white box bay and a triple attic
 * window; the big brick corner house of the same years with a gable, a box bay on brackets and a white foot on both its streets; and the twin white
 * wooden fronts of Amstel 210 and 208 under one lijst (the map draws 208 and Herengracht 623 as one outline). Herengracht off the boat of 22 January
 * 2021 (TMX7316010203-001975_pano_0000_000009) and the car of 20 February 2023 (TMX7316010203-002979_pano_0007_000122); Amstel off the boat
 * (TMX7316010203-001974_pano_0000_001495, raised 1.1 m) and the cars of March 2023 and September 2021 (TMX7316010203-002310_pano_0001_001285).
 */
const C = {white: 'ochre', slim: 'pink', brick: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', wood: 'copper'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045}, DF = {frame: C.dark, edge: 0.07};
type P2 = [number, number];
type FR = Parameters<typeof longBand>[1];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = weldCorners(source as unknown as RowSource, 0.09), tag = 'w02-163', side = 'w01-73';
const N623 = line([-3.14, 15.4], [1.97, 13.89]), N625 = line([1.97, 13.89], [6.49, 12.53]), N627 = line([6.49, 12.53], [16.81, 9.42]), A212 = line([16.81, 9.42], [13.62, -1.35]), A210 = line([13.62, -1.35], [12.05, -6.7]), A208 = line([12.05, -6.7], [10.42, -12.14]);
const flat = plainFronts(src, [{k: 0, at: N623}, {k: 0, at: A208}, {k: 1, at: N625}, {k: 2, at: N627}, {k: 2, at: A212}, {k: 3, at: A210}], 0.4);
/** 208 and 623, one outline: cut behind the canal house */ const two = cutOutline(flat, 0, line([0, 0], [2.87, 9.58]), [-2.9]);
const raw: RowSource = {nativeRings: [...two.nativeRings, ...flat.nativeRings.slice(1)], surfaces: [...two.surfaces, ...flat.surfaces.filter((_, i) => flat.surfacePand[i] > 0)], surfacePand: [...two.surfacePand, ...flat.surfacePand.filter(k => k > 0).map(k => k + 1)]};

export function buildHerengracht623627(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(y => y, C);
  /** the wooden boards, scored as stone */
  const boards = (t: BuildingTools, f: FR, wins: Win[], y0: number, y1: number) => { for (let y = y0; y < y1; y += 0.42) { const cut = wins.filter(w => w.y[0] - 0.06 < y + 0.03 && w.y[1] + 0.06 > y).map(w => [w.s - w.w / 2 - 0.05, w.s + w.w / 2 + 0.05]).sort((p, q) => p[0] - q[0]); let s = 0; for (const [a, z] of [...cut, [f.len, f.len]]) { if (a - s > 0.12) longBand(t, f, s, a, y, y + 0.025, 0.045, C.hard); s = Math.max(s, z); } } };
  /** a white box bay on the wall, its lights, and brackets under it */
  const bay = (t: BuildingTools, f: FR, s: number, w: number, y: P2, lights: P2, n: number, d = 0.85) => {
    slab(t, f.f, s, y[0], w, y[1] - y[0], d, C.stone, 0); slab(t, f.f, s, y[1] - 0.02, w + 0.36, 0.16, d + 0.2, C.stone, 0); slab(t, f.f, s, y[0] - 0.02, w + 0.14, 0.14, d + 0.08, C.stone, 0); const p = (w - 0.2) / n;
    for (let k = 0; k < n; k++) { const x = s - w / 2 + 0.1 + p * (k + 0.5); slab(t, f.f, x, lights[0], p - 0.14, lights[1] - lights[0], 0.04, C.glass, d); slab(t, f.f, x, lights[0] + (lights[1] - lights[0]) * 0.68, p - 0.1, 0.07, 0.07, C.frame, d + 0.02); }
    for (const e of [-1, 0, 1]) poly(t, f.f, s + e * (w / 2 - 0.12), y[0] - 1.1, [[-0.06, 0], [0.06, 0], [0.06, 1.1], [-0.06, 1.1]], 0.12, C.stone, 0); for (const e of [-1, 0, 1]) { slab(t, f.f, s + e * (w / 2 - 0.12), y[0] - 0.3, 0.12, 0.3, d * 0.75, C.stone, 0); slab(t, f.f, s + e * (w / 2 - 0.12), y[0] - 0.62, 0.12, 0.33, d * 0.42, C.stone, 0); }
  };
  { // ---- 623: white boards
    const F = N623, c = [0.88, 2.62, 4.35], w = 1.05, y: [number, number, number] = [12.45, 12.65, 12.9];
    const wins = [...cells(c.slice(0, 2), w, [[1.75, 4.3]], SASH(1, 1, {...DF, bars: [1.75]})), at(c[2], 0.98, [1.05, 3.4], DOOR()), at(c[2], 0.98, [3.55, 4.15], SASH(4, 1, {...DF, bar: 0.03})), ...cells(c, 0.86, [[5.75, 7.15]], SASH(1, 1, {...DF, bars: [0.85]})), ...cells(c, 0.86, [[8.65, 10.0]], SASH(2, 2, DF)), ...cells(c, 0.72, [[11.72, 12.36]], SASH(2, 1, DF)), ...cells(c.slice(0, 2), 0.95, [[0.25, 0.95]], SASH(2, 1, DF))];
    houses.push({k: 1, tag, at: F, wall: C.white, wins, shell: {ridge: 14.3, eaves: y[2] - 0.05, depth: 11.4}, cornice: {y, proj: 0.35},
      extra: (t, f) => { boards(t, f, wins, 1.5, 10.9); longBand(t, f, 0, f.len, 11.05, 11.4, 0.1, C.stone); for (let k = 0; k < 18; k++) slab(t, f.f, 0.15 + k * (f.len - 0.3) / 17, 11.22, 0.15, 0.18, 0.2, C.stone, 0); longBand(t, f, 0, f.len, 11.4, 11.55, 0.36, C.stone); longBand(t, f, 0, f.len, 1.2, 1.34, 0.1, C.hard); leafDoor(t, f, c[2], 0.98, [1.05, 3.35], C.door, 0.2); doorSteps(t, f, c[2], 1.1, 1.0, -1, C); slab(t, f.f, 3.5, 3.1, 0.24, 0.5, 0.24, C.iron, 0.25); slab(t, f.f, 3.5, 3.0, 0.05, 0.12, 0.4, C.iron, 0); lidDormer(t, f, c[1], 12.9, 1.1, 1.0, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: -0.5, back: 2.2, rise: 0.12, foot: 0.05}); }});
  }
  { // ---- 625: the slim house of 1902
    const F = N625, L = F.L, m = 3.02, y: [number, number, number] = [16.75, 17.05, 17.4];
    houses.push({k: 2, tag, at: F, wall: C.slim,
      wins: [at(0.98, 0.95, [0.08, 2.2], DOOR()), at(m, 1.95, [0.5, 2.2], SASH(3, 1, {...S, bar: 0.08, bars: [1.2]})), at(0.98, 0.95, [3.0, 5.35], SASH(2, 1, {...S, bars: [1.75]})), at(m, 1.95, [3.4, 5.35], SASH(4, 1, {...S, bar: 0.09, bars: [1.4]})), at(0.98, 0.98, [6.75, 8.95], SASH(1, 1, {...S, bars: [1.45]})), at(0.98, 0.98, [9.95, 12.2], SASH(1, 1, {...S, bars: [1.45]})), at(m, 1.95, [9.95, 12.2], SASH(3, 1, {...S, bar: 0.1, bars: [1.5]})), at(2.35, 2.2, [13.3, 15.5], SASH(4, 1, {...S, bar: 0.1, bars: [1.55]}))],
      shell: {ridge: 19.6, eaves: y[2] - 0.05, run: 1.9, hip: {left: 1.0, right: 1.0}, depth: 11.8}, cornice: {y, proj: 0.75, consoles: [0.3, 1.35, 2.4, 3.45, L - 0.3], colour: C.stone},
      extra: (t, f) => {
        bay(t, f, m, 2.6, [6.15, 9.55], [6.95, 9.25], 3); balustradeRun(t, f.f, m - 1.28, m + 1.28, 9.68, {open: true, h: 0.95, col: C.stone, out: 0.68, depth: 0.16, pitch: 0.24, post: 0.16}); for (const e of [-1, 1]) slab(t, f.f, m + e * 1.21, 9.68, 0.14, 0.93, 0.7, C.stone, 0); windowRail(t, f, 0.98, 1.0, 3.05, 0.85, C.iron, {out: 0.4}); slab(t, f.f, 0.98, 2.88, 1.05, 0.12, 0.45, C.stone, 0); longBand(t, f, 0, L, 2.35, 2.55, 0.06, C.hard); sill(t, f, [0.98], 0.98, [6.75, 9.95]); sill(t, f, [2.35], 2.2, [13.3]); sill(t, f, [m], 1.95, [3.4]);
        for (const s of [0.98, m]) slab(t, f.f, s, 5.42, s === m ? 2.2 : 1.2, 0.24, 0.05, C.hard, 0); leafDoor(t, f, 0.98, 0.95, [0.08, 2.15], C.door, 0.2); slab(t, f.f, 1.95, 2.5, 0.24, 0.5, 0.24, C.iron, 0.25); slab(t, f.f, 1.95, 2.95, 0.05, 0.05, 0.4, C.iron, 0);
        lidDormer(t, f, 2.35, 17.3, 1.5, 1.85, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: 0.02, back: 1.4, rise: 0.14, foot: 0.05, bars: [3, 1]});
      }});
  }
  const crown: [number, number, number] = [13.35, 13.65, 14.05];
  const lid = (t: BuildingTools, f: FR, a: number, z: number) => { longBand(t, f, a, z, 13.5, 13.7, 0.12, C.stone); longBand(t, f, a, z, 13.78, 14.05, 0.75, C.stone); for (let k = 0, n = Math.max(1, Math.round((z - a) / 0.85)); k <= n; k++) slab(t, f.f, a + 0.15 + (z - a - 0.3) * k / n, 13.52, 0.12, 0.28, 0.6, C.stone, 0); };
  /** the point of a gable standing over the lijst, with its white verge and shoulder blocks */
  const point = (t: BuildingTools, f: FR, s: number, half: number, sh: number, top: number, foot: number) => {
    const w = half - 0.38; poly(t, f.f, s, foot, [[half, 0], [half, sh - foot], [w, sh - foot + 0.12], [0, top - foot], [-w, sh - foot + 0.12], [-half, sh - foot], [-half, 0]], 0.36, C.brick, -0.3);
    for (const e of [-1, 1]) { poly(t, f.f, s, sh, ([[w - 0.05, 0.02], [w + 0.14, 0.2], [0, top - sh + 0.2], [0, top - sh - 0.02]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.5, C.stone, -0.36); slab(t, f.f, s + e * (half - 0.17), sh - 0.06, 0.46, 0.4, 0.5, C.stone, -0.36); }
  };
  const base = (t: BuildingTools, f: FR, sills: number[]) => { longBand(t, f, 0, f.len, 0, 1.25, 0.09, C.stone); for (const s of sills) slab(t, f.f, s, 2.16, 1.36, 0.14, 0.14, C.stone, 0); };
  { // ---- 627: the corner house on the Herengracht
    const F = N627, L = F.L, w = 1.22, m = 4.15, low = [3.35, 5.0, 7.5, 9.2];
    houses.push({k: 3, tag, at: F, wall: C.brick, pui: [2.12, C.stone],
      wins: [at(1.08, 1.2, [0.15, 3.4], {...DOOR(), cols: 1}), at(1.08, 1.2, [3.7, 5.35], SASH(1, 1, S)), ...cells(low, w, [[2.3, 5.4]], SASH(1, 1, {...DF, bars: [1.6]})), at(1.08, 1.24, [6.85, 9.2], SASH(2, 1, {...S, bars: [1.5]})), at(1.08, 1.24, [10.45, 12.5], SASH(2, 1, {...S, bars: [1.4]})), ...cells([7.5, 9.2], w, [[6.85, 9.2]], SASH(1, 1, {...S, bars: [1.5]})), at(9.2, w, [10.5, 12.5], SASH(1, 1, {...S, bars: [1.35]})), at(m, 1.05, [10.5, 12.5], SASH(2, 1, {...S, bars: [1.4]})), ...cells([m - 1.18, m + 1.18], 0.62, [[10.5, 12.5]], SASH(1, 1, {...S, bars: [1.4]}))],
      shell: {ridge: 16.6, eaves: crown[2] - 0.05, run: 3, hip: {left: 0, right: 3}, depth: 10.9},
      extra: (t, f) => {
        lid(t, f, 0, m - 1.75); lid(t, f, m + 1.75, L); point(t, f, m, 1.75, 15.75, 17.5, 13.3); slab(t, f.f, m, 13.85, 1.1, 1.75, 0.045, C.glass, 0.06); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.55, 13.78, 0.12, 1.9, 0.1, C.stone, 0.06); for (const v of [13.72, 14.98, 15.6]) slab(t, f.f, m, v, 1.22, v === 14.98 ? 0.06 : 0.12, 0.11, C.stone, 0.06); slab(t, f.f, m, 13.8, 0.06, 1.2, 0.1, C.stone, 0.06);
        bay(t, f, m + 0.1, 3.5, [6.35, 10.15], [7.15, 9.6], 2); windowRail(t, f, m + 0.1, 3.4, 10.3, 0.85, C.iron, {out: 0.88}); base(t, f, low); for (const s of low) slab(t, f.f, s, 0.25, 1.15, 0.65, 0.04, C.dark, 0.09); sill(t, f, [1.08, 7.5, 9.2], w, [6.85]); sill(t, f, [1.08, 9.2], w, [10.45]);
        for (let k = 1; k < 8; k++) { const a = Math.PI * k / 8, r = 0.5; poly(t, f.f, 1.08, 4.35, [[Math.cos(a) * 0.1, Math.sin(a) * 0.1], [Math.cos(a + 0.06) * r * 1.5, Math.sin(a + 0.06) * r * 1.5], [Math.cos(a - 0.06) * r * 1.5, Math.sin(a - 0.06) * r * 1.5]], 0.03, C.stone, -0.06); } slab(t, f.f, 1.08, 3.45, 1.3, 0.22, 0.1, C.stone, 0); leafDoor(t, f, 1.08, 1.2, [0.15, 3.35], C.door, 0.2); for (const y of [5.55, 9.35, 12.65]) for (const s of [1.08, 9.2, ...(y < 9.4 ? [7.5] : [])]) slab(t, f.f, s, y, 1.45, 0.2, 0.05, C.slim, 0);
        lidDormer(t, f, 1.0, 14.08, 1.05, 1.05, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: -0.55, back: 1.6, rise: 0.12, foot: 0.05});
      }});
  }
  { // ---- its front on the Amstel: a second gable, a balcony on brackets
    const F = A212, L = F.L, w = 1.22, m = 8.25, x = 2.95;
    houses.push({k: 3, tag: side, at: F, wall: C.brick, pui: [2.12, C.stone], shell: null,
      wins: [...cells([1.98, 3.55], w, [[2.3, 5.4]], SASH(1, 1, {...DF, bars: [1.6]})), ...cells([2.15, 3.75], 1.2, [[10.5, 12.5]], SASH(2, 1, {...S, bars: [1.4]})), ...cells([6.3, 7.15, 8.0], 0.6, [[1.6, 5.1]], SASH(1, 1, {...S, bars: [1.9]})), at(9.5, 1.3, [0.1, 3.0], {...DOOR(), cols: 2}), at(m, 1.3, [6.35, 9.0], SASH(2, 1, {...S, bars: [1.9]})), ...cells([m - 1.25, m + 1.25], 0.72, [[6.35, 9.0]], SASH(1, 1, {...S, bars: [1.9]})), ...cells([7.45, 9.05], 1.24, [[10.3, 12.3]], SASH(1, 1, {...S, bars: [1.35]}))],
      extra: (t, f) => {
        lid(t, f, 0, 5.55); point(t, f, m, 2.72, 14.15, 16.7, 12.9); slab(t, f.f, m, 13.2, 1.1, 1.7, 0.045, C.glass, 0.06); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.55, 13.12, 0.12, 1.86, 0.1, C.stone, 0.06); for (const v of [13.06, 14.3, 14.9]) slab(t, f.f, m, v, 1.22, v === 14.3 ? 0.06 : 0.12, 0.11, C.stone, 0.06);
        bay(t, f, x, 3.7, [6.35, 10.15], [7.15, 9.6], 2); windowRail(t, f, x, 3.6, 10.3, 0.85, C.iron, {out: 0.88}); base(t, f, [1.98, 3.55]); for (const s of [1.98, 3.55]) slab(t, f.f, s, 0.25, 1.15, 0.65, 0.04, C.dark, 0.09);
        slab(t, f.f, m + 0.1, 6.12, 5.1, 0.16, 1.15, C.stone, 0); windowRail(t, f, m + 0.1, 5.0, 6.32, 0.9, C.iron, {out: 1.1}); for (const s of [5.95, 7.6, 9.0, 10.6]) { slab(t, f.f, s, 5.8, 0.12, 0.33, 0.85, C.stone, 0); slab(t, f.f, s, 5.45, 0.12, 0.36, 0.5, C.stone, 0); slab(t, f.f, s, 4.9, 0.12, 0.56, 0.2, C.stone, 0); }
        for (const s of [6.72, 7.58]) slab(t, f.f, s, 1.6, 0.14, 3.6, 0.08, C.stone, 0); slab(t, f.f, 9.75, 3.45, 2.1, 0.95, 0.5, C.iron, 0); slab(t, f.f, 9.75, 3.32, 2.3, 0.14, 1.0, C.iron, 0); for (const e of [-1, 1]) slab(t, f.f, 9.5 + e * 0.32, 0.2, 0.55, 2.6, 0.05, C.door, -0.12); slab(t, f.f, 5.62, 0.3, 0.1, 13.2, 0.12, C.stone, 0); sill(t, f, [7.45, 9.05], 1.24, [10.3], C.hard); sill(t, f, [2.15, 3.75], 1.2, [10.45], C.hard); lidDormer(t, f, 2.6, 14.08, 1.2, 1.0, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: -0.55, back: 1.6, rise: 0.1, foot: 0.05});
      }});
  }
  const twin: [number, number, number] = [10.15, 10.7, 11.15];
  { // ---- Amstel 210
    const F = A210, c = [1.12, 2.8, 4.48], w = 1.0;
    const wins = [at(0.98, 0.84, [0.75, 2.6], DOOR()), at(0.98, 0.84, [2.75, 3.6], SASH(1, 1, DF)), ...cells(c.slice(1), 1.06, [[0.8, 3.65]], SASH(1, 1, {...DF, bars: [2.1]})), ...cells(c, w, [[4.85, 7.05]], SASH(1, 1, {...DF, bars: [1.4]})), ...cells(c, w, [[8.0, 9.6]], SASH(1, 1, {...DF, bars: [0.95]})), ...cells(c.slice(1), 1.0, [[0.05, 0.5]], SASH(2, 1, DF))];
    houses.push({k: 4, tag: side, at: F, wall: C.white, wins, shell: {ridge: 13.4, eaves: twin[2] - 0.05, run: 3.2, depth: 9.2}, cornice: {y: twin, proj: 0.5, consoles: [0.25, 1.0, 1.75, 2.5, 3.25, 4.0, 4.75]},
      extra: (t, f) => {
        boards(t, f, wins, 1.0, 10.0); longBand(t, f, 0, f.len, 11.15, 12.0, 0.2, C.stone); longBand(t, f, 0, f.len, 11.98, 12.1, 0.3, C.stone); slab(t, f.f, 2.75, 11.2, 0.8, 0.74, 0.05, C.dark, 0.2); for (const s of [1.55, 3.95]) poly(t, f.f, s, 11.58, Array.from({length: 12}, (_, k): P2 => [0.22 * Math.cos(Math.PI * k / 6), 0.22 * Math.sin(Math.PI * k / 6)]), 0.04, C.dark, 0.2); drawHoistBeam(t, f, 2.75, 12.15, {c: C.stone, hookC: C.dark, reach: 1.2, out: 0.2, hook: {}});
        slab(t, f.f, 0.98, 4.0, 1.75, 0.12, 0.4, C.stone, 0); slab(t, f.f, 0.98, 3.7, 1.4, 0.3, 0.1, C.stone, 0); leafDoor(t, f, 0.98, 0.84, [0.75, 2.55], C.door, 0.18); for (let k = 0; k < 4; k++) slab(t, f.f, 0.98, 0.18 * k, 1.3, 0.18, 0.4 + (3 - k) * 0.24, C.hard, 0);
      }});
  }
  { // ---- Amstel 208
    const F = A208, c = [0.8, 2.55, 4.35], w = 1.02;
    const wins = [...cells(c.slice(0, 2), w, [[1.4, 3.6]], SASH(4, 4, {...DF, bar: 0.03})), at(c[2], 1.0, [0.1, 2.3], DOOR()), at(c[2], 1.0, [2.42, 3.55], SASH(4, 2, {...DF, bar: 0.03})), ...cells(c, w, [[4.8, 7.0]], SASH(4, 4, {...DF, bar: 0.03})), ...cells(c, w, [[8.0, 9.75]], SASH(4, 4, {...DF, bar: 0.03})), ...cells(c.slice(0, 2), 1.05, [[0.05, 0.6]], SASH(2, 1, DF))];
    houses.push({k: 0, tag: side, at: F, wall: C.white, wins, shell: {ridge: 13.6, eaves: twin[2] - 0.05, run: 3.2, depth: 9.0, rear: 6.5}, cornice: {y: twin, proj: 0.5, consoles: [0.3, 1.05, 1.8, 2.55, 3.3, 4.05, 4.8, 5.4]},
      extra: (t, f) => { boards(t, f, wins, 1.2, 10.0); longBand(t, f, 0, 3.7, 0.9, 1.08, 0.12, C.hard); leafDoor(t, f, c[2], 1.0, [0.1, 2.25], C.wood, 0.2); lidDormer(t, f, 2.5, 11.2, 2.5, 1.75, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: -0.35, back: 2.4, rise: 0.1, foot: 0.05, bars: [3, 2], beam: 1.2}); for (const [a, z] of [[0.1, 3.4]]) windowRail(t, f, (a + z) / 2, z - a, 0.05, 0.75, C.iron, {out: 0.55}); }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
