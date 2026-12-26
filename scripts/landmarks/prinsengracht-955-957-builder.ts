import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {canalRow, cutOutline, dome, doorSteps, leafDoor, lidDormer, paneKinds, plainFronts, rowParts, weldCorners, windowRail, type CanalHouse, type RowSource} from './canal-house';
import {mansardRoof} from './pavilion-kit';
import source from './prinsengracht-955-957-footprints.json';

/**
 * Prinsengracht 955 and 957 with Vijzelstraat 137, one outline on the map: the black corner house of three storeys, its corner cut off, white keystones over
 * every window, a deep white lijst and a slate mansard with three dormers, and a white shop front round the corner; and the brown brick house of about 1900
 * with arches at the street, small panes over its sashes, a balcony on brackets and a broad dormer under a round lid. Off the car across the canal of
 * 13 February 2023 (40 m), the car before it of 27 March 2023 (TMX7316010203-003011_pano_0001_000051) and the one on the Vijzelstraat of 10 January 2019
 * (TMX7316010203-001047_pano_0000_001176).
 */
const C = {black: 'greyBrick', brown: 'brick', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', sand: 'ochre', wine: 'red'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045};
type P2 = [number, number];
type FR = Parameters<typeof longBand>[1];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-193', side = 'w02-284', cant = 'w02-284';
const W0: P2 = [-9.37, -7.35], W1: P2 = [-10.48, -2.73], W2: P2 = [-9.51, -1.2], E: P2 = [9.04, 2.94], CUT = 11.1;
const ALL = line(W2, E), on = (s: number): P2 => [ALL.A[0] + ALL.U[0] * s, ALL.A[1] + ALL.U[1] * s], MID = on(CUT);
const N957 = line(W2, MID), N955 = line(MID, E), WEST = line(W0, W1), CANT = line(W1, W2);
const own = source as unknown as RowSource;
/** without the stoop the map draws before 955 */
const src = {...own, nativeRings: own.nativeRings.map(r => r.filter(p => !(p[1] > 3.5 || Math.hypot(p[0] - 7.79, p[1] - 2.72) < 0.05)))};
const raw = cutOutline(plainFronts(weldCorners(src), [{k: 0, at: ALL}], 0.5), 0, ALL, [CUT]);
/** where the cut meets the back wall */
const back = ((): P2 => { const d: P2 = [4.81 - W0[0], -4.11 - W0[1]], s = (p: P2) => (p[0] - ALL.A[0]) * ALL.U[0] + (p[1] - ALL.A[1]) * ALL.U[1], q = (CUT - s(W0)) / (s([4.81, -4.11]) - s(W0)); return [W0[0] + d[0] * q, W0[1] + d[1] * q]; })();

export function buildPrinsengracht955957(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(y => y, C), rows: P2[] = [[5.2, 7.35], [8.45, 10.65]], crown: [number, number, number] = [11.3, 11.95, 12.35], ground: P2 = [1.25, 4.1];
  const sash = (y: P2) => SASH(2, 1, {...S, bars: [(y[1] - y[0]) * 0.66]});
  /** a shop window: one pane, small upright lights over it */
  const pane = (s: number, w: number, n: number, named = false) => [retailBay(s, w, [1.08, 2.92], {signs: named ? {main: {y0: 4.12, y1: 4.44, outM: 0.11}} : {}, door: false}), at(s, w, [2.98, 3.95], SASH(n, 1, {...S, bar: 0.04}))];
  const key = (t: BuildingTools, f: FR, s: number, y: number, tilt = 0) => poly(t, f.f, s, y + 0.06, [[-0.1, 0], [0.1, 0], [0.13 + tilt, 0.42], [-0.13 + tilt, 0.42]], 0.12, C.stone, 0);
  /** a keystone over every window, white blocks beside its transom, a thin sill */
  const dress = (t: BuildingTools, f: FR, s: number, w: number, y: P2) => { key(t, f, s, y[1]); for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.1), y[0] + (y[1] - y[0]) * 0.64, 0.16, 0.13, 0.08, C.stone, 0); sill(t, f, [s], w, [y[0]], C.hard); };
  const lid = (t: BuildingTools, f: FR, a = 0, z = f.len) => { longBand(t, f, a, z, 11.28, 11.42, 0.12, C.stone); longBand(t, f, a, z, 11.42, 11.92, 0.07, C.stone); longBand(t, f, a, z, 11.92, 12.05, 0.2, C.stone); longBand(t, f, a, z, 12.05, 12.32, 0.55, C.stone); };
  /** the dormer with a pediment and a little spire */
  const temple = (t: BuildingTools, f: FR, s: number) => {
    lidDormer(t, f, s, 12.3, 1.35, 1.5, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: 0.02, back: 1.0, rise: 0.05, foot: 0.12, bars: [2, 2]}); poly(t, f.f, s, 13.9, [[0.86, 0], [0.86, 0.14], [0.1, 0.78], [-0.1, 0.78], [-0.86, 0.14], [-0.86, 0]], 1.1, C.stone, -0.95); poly(t, f.f, s, 14.66, [[0.09, 0], [0, 0.55], [-0.09, 0]], 0.14, C.stone, -0.1); drawHoistBeam(t, f, s, 14.05, {c: C.stone, hookC: C.dark, reach: 0.7, out: 0.15});
  };
  const plain = (t: BuildingTools, f: FR, s: number, w: number) => lidDormer(t, f, s, 12.3, w, 1.3, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: 0.02, back: 1.0, rise: 0.06, foot: 0.05, bars: [2, 1]});
  /** the white shop front: base, posts, and the board over it */
  const shop = (t: BuildingTools, f: FR, a: number, z: number, posts: number[]) => { longBand(t, f, a, z, 4.0, 4.55, 0.1, C.stone); longBand(t, f, a, z, 4.55, 4.72, 0.3, C.stone); for (const s of posts) { slab(t, f.f, s, 0.35, 0.26, 3.6, 0.12, C.stone, 0); slab(t, f.f, s, 0, 0.32, 0.4, 0.16, C.hard, 0); } };
  { // ---- 957: the black corner house on the canal
    const F = N957, L = F.L, one = [1.45, 8.55], w = 1.2, m = 4.95, dr = 10.2;
    houses.push({k: 0, tag, at: F, wall: C.black,
      wins: [...rows.flatMap(r => [...one.map(s => at(s, w, r, sash(r))), at(m - 0.57, 1.02, r, sash(r)), at(m + 0.57, 1.02, r, sash(r)), at(dr, 0.9, r, sash(r))]), ...pane(1.45, 2.0, 5), at(m - 0.57, 1.02, ground, sash(ground)), at(m + 0.57, 1.02, ground, sash(ground)), at(8.55, w, ground, sash(ground)), at(dr, 0.9, [0.25, 3.1], DOOR()), at(dr, 0.9, [3.2, 4.1], SASH(1, 1, S))],
      shell: {ridge: 12.36, eaves: 12.3, depth: 5}, cornice: {y: crown, proj: 0.55, dentils: 0.18},
      extra: (t, f) => {
        mansardRoof(t, [W0, W1, W2, MID, back] as never, [0.75, 0.75, 0.75, 0, 0.75], 12.28, 13.86, C.tile, C.hard); for (const r of [...rows, ground]) { dress(t, f, 8.55, w, r); dress(t, f, m, 2.16, r); for (const e of [-1, 1]) key(t, f, m + e * 1.05, r[1], e * 0.1); slab(t, f.f, m, r[0], 0.14, r[1] - r[0], 0.05, C.stone, 0); }
        for (const r of rows) { dress(t, f, 1.45, w, r); dress(t, f, dr, 0.9, r); windowRail(t, f, 1.45, w, r[0] + 0.02, 0.4, C.iron, {out: 0.16}); } key(t, f, dr, 4.1); shop(t, f, 0, 2.75, [0.24, 2.55]); slab(t, f.f, 1.45, 0, 2.0, 1.1, 0.08, C.stone, 0); leafDoor(t, f, dr, 0.9, [0.25, 3.05], C.door, 0.18); slab(t, f.f, dr, 0, 1.2, 0.2, 0.35, C.hard, 0);
        plain(t, f, 1.5, 1.05); temple(t, f, m); plain(t, f, 8.45, 0.95); slab(t, f.f, 6.75, 3.75, 0.22, 0.42, 0.24, C.iron, 0.18); slab(t, f.f, 6.75, 3.6, 0.05, 0.05, 0.4, C.iron, 0);
      }});
  }
  { // ---- its two bays on the Vijzelstraat
    const F = WEST, L = F.L, c = [1.13, 3.42], w = 1.2;
    houses.push({k: 0, tag: side, at: F, wall: C.black, pui: [4.05, C.stone], shell: null,
      wins: [...rows.flatMap(r => c.map(s => at(s, w, r, sash(r)))), ...pane(1.13, 1.3, 5), ...pane(3.35, 1.7, 6, true)],
      extra: (t, f) => { lid(t, f); for (const r of rows) for (const s of c) dress(t, f, s, w, r); shop(t, f, 0, L, [0.2, 2.13, L - 0.2]); for (const [s, q] of [[1.13, 1.55], [3.35, 1.95]]) slab(t, f.f, s, 0, q, 1.1, 0.08, C.stone, 0); plain(t, f, 1.13, 0.85); temple(t, f, 3.2); }});
  }
  { // ---- the cut-off corner with the shop door
    const F = CANT, L = F.L, m = L / 2;
    houses.push({k: 0, tag: cant, at: F, wall: C.black, pui: [4.05, C.stone], shell: null,
      wins: [...rows.map(r => at(m, 0.95, r, sash(r))), at(m, 0.95, [0.2, 2.75], SASH(1, 1, {...S, edge: 0.16})), at(m, 0.95, [2.9, 3.95], SASH(2, 2, {...S, bar: 0.03}))],
      extra: (t, f) => { lid(t, f); for (const r of rows) dress(t, f, m, 0.95, r); shop(t, f, 0, L, [0.2, L - 0.2]); slab(t, f.f, m, 0, 1.3, 0.18, 0.3, C.hard, 0); }});
  }
  { // ---- 955: brown brick over two arches
    const F = N955, L = F.L, c = [1.72, 4.05, 6.45], w = 1.4, y: [number, number, number] = [13.2, 13.85, 14.1], arches = [1.95, 4.75], orb: P2 = [0.3, 2.2];
    const lights = (s: number, q: number, r: P2) => at(s, q, r, SASH(2, 1, {...S, bars: [(r[1] - r[0]) * 0.62]}));
    const wins = [lights(c[0], w, [3.15, 5.3]), lights(c[1], w, [3.15, 5.3]), lights(5.95, 0.75, [3.15, 5.3]), lights(c[0], w, [6.7, 8.75]), lights(c[1], w, [6.85, 8.95]), lights(c[2], w, [6.7, 8.75]), lights(c[0], w, [10.05, 12.15]), lights(c[1], w, [10.55, 12.15]), lights(c[2], w, [10.05, 12.15])];
    houses.push({k: 1, tag, at: F, wall: C.brown, pui: [2.95, C.sand],
      wins: [...wins, ...arches.map(s => at(s, 1.95, orb, SASH(3, 1, {...S, bars: [1.35]}), {head: {spring: 1.55, segmental: true}})), at(7.15, 0.95, [1.15, 3.35], DOOR()), at(7.15, 0.95, [3.45, 4.5], SASH(3, 3, {...S, bar: 0.03}))],
      shell: {ridge: 17.4, eaves: 14.05, run: 2.6, depth: 6}, cornice: {y, proj: 0.5, consoles: Array.from({length: 11}, (_, k) => 0.3 + k * (L - 0.6) / 10)},
      extra: (t, f) => {
        for (const o of wins) { slab(t, f.f, o.s, o.y[1] + 0.02, o.w + 0.16, 0.36, 0.07, C.stone, 0); slab(t, f.f, o.s, o.y[0] - 0.14, o.w + 0.2, 0.13, 0.14, C.sand, 0); const h = o.y[1] - o.y[0], top = o.y[0] + h * 0.62; for (let k = -2; k <= 2; k++) if (Math.abs(k) > 0) slab(t, f.f, o.s + k * o.w * 0.165, top + 0.06, 0.028, h * 0.38 - 0.15, 0.03, C.frame, -0.09); slab(t, f.f, o.s, top + h * 0.19, o.w - 0.2, 0.028, 0.03, C.frame, -0.09); }
        for (const v of [4.25, 5.95, 9.4, 12.75]) { let s = 0.02; for (const o of [...wins.filter(q => q.y[0] - 0.2 < v && q.y[1] + 0.4 > v).map(q => [q.s - q.w / 2 - 0.1, q.s + q.w / 2 + 0.1]), ...(v < 5 ? [[6.55, L]] : []), [L, L]]) { if (o[0] - s > 0.2) longBand(t, f, s, o[0], v, v + 0.16, 0.05, C.sand); s = o[1]; } }
        longBand(t, f, 0, 6.5, 2.82, 3.0, 0.14, C.sand); for (const s of arches) poly(t, f.f, s, 1.55, [...dome(1.22, 0.92), ...dome(0.99, 0.66).reverse()], 0.08, C.sand, 0); for (const [s, q] of [[1.95, 1.05], [3.35, 0.7], [4.75, 1.05]]) slab(t, f.f, s, 2.42, q, 0.36, 0.06, C.iron, 0.09);
        slab(t, f.f, c[1], 6.4, 2.3, 0.22, 0.85, C.sand, 0); for (const e of [-1, 1]) { slab(t, f.f, c[1] + e * 0.95, 5.95, 0.24, 0.45, 0.6, C.sand, 0); slab(t, f.f, c[1] + e * 0.95, 5.55, 0.22, 0.42, 0.3, C.sand, 0); } slab(t, f.f, c[1], 9.6, 1.7, 0.7, 0.07, C.sand, 0); for (const e of [-1, 0, 1]) slab(t, f.f, c[1] + e * 0.48, 9.68, 0.3, 0.5, 0.05, C.iron, 0.07);
        for (const s of [0.2, 2.88, 5.25, L - 0.2]) for (let v = 6.9; v < 12.6; v += 0.95) if (Math.abs(v - 9.4) > 0.3) slab(t, f.f, s, v, 0.34, 0.24, 0.05, C.sand, 0); longBand(t, f, 0, L, 13.1, 13.22, 0.16, C.sand);
        lidDormer(t, f, c[1], 14.12, 2.3, 1.6, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: -0.1, back: 2.4, rise: 0.45, foot: 0.08, bars: [3, 2]}); for (const s of [0.4, L - 0.4]) { slab(t, f.f, s, 14.5, 0.62, 3.3, 0.8, C.brown, -2.9); slab(t, f.f, s, 17.8, 0.74, 0.14, 0.92, C.sand, -2.96); }
        leafDoor(t, f, 7.15, 0.95, [1.15, 3.3], C.wine, 0.18); doorSteps(t, f, 7.15, 1.0, 1.1, -1, C); for (const e of [-1, 1]) slab(t, f.f, 7.15 + e * 0.58, 1.1, 0.17, 3.5, 0.14, C.sand, 0); slab(t, f.f, 7.15, 4.6, 1.4, 0.24, 0.24, C.sand, 0); poly(t, f.f, 7.15, 4.84, dome(0.62, 0.4), 0.16, C.sand, 0);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
