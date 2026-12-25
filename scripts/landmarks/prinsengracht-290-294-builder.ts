import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {lumps} from './canal-front-kit';
import {stripedAwningOn} from './striped-awning-kit';
import {canalRow, dome, leafDoor, lijst, litBox, paneKinds, photoGrid, plainFronts, puiPosts, rowParts, weldCorners, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-290-294-footprints.json';

/**
 * Prinsengracht 290 to 294 at the Berenstraat bridge, three shops in white wooden puis under old fronts, their shop windows open for the live shops. 294 red
 * brick with white bands of about 1890 under a mansard with an iron cresting; 292 blue-black, three iron balconies up its middle and a stepped gable through
 * the lijst; 290 dark brown with small panes and a white attic. Read off the car on the bridge of 8 January 2020 (TMX7316010203-001543_pano_0000_000000);
 * the pavement rises to the bridge, so its grid stands on the ground here as published.
 * 294 turns the corner: its side on the Berenstraat (three balconies, one bay of blind panels, a hoist dormer) and the narrow cut corner, off the car of
 * 16 June 2025, in the front's own storey heights.
 */
const C = {brick: 'greyBrick', ink: 'pink', brown: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-94', welded = weldCorners(source as unknown as RowSource, 0.05), R = welded.nativeRings, g = photoGrid(0, 0);
const near = (x: number, z: number): P2 => R.flat().reduce((q, p) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(q[0] - x, q[1] - z) ? p : q) as P2;
const P = [near(7.46, 8.48), near(7.72, 4.02), near(8.08, -1.59), near(8.54, -7.19)], AT = P.slice(1).map((p, i) => line(P[i], p)), K = [2, 1, 0];
const raw = plainFronts(welded, AT.map((F, i) => ({k: K[i], at: F})), 0.6);

export function buildPrinsengracht290294(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(g.y, C);
  { // ---- 294: banded brick, a mansard
    const F = AT[0], L = F.L, a = 1.3, z = 3.4, y: [number, number, number] = [12.05, 12.85, 13.15], A = y[2];
    houses.push({k: 2, tag, at: F, wall: C.brick, pui: [3.85, C.stone],
      wins: [retailBay(1.55, 2.6, [0.12, 2.75], {signs: {main: {y0: 3.25, y1: 3.68, outM: 0.1}}}), at(3.72, 0.8, [0.2, 2.3], DOOR()), at(3.72, 0.8, [2.42, 3.15], SASH(1, 1, S)),
        ...[[4.0, 5.8], [6.75, 8.6], [9.55, 11.45]].flatMap(([u, v]): Win[] => [at(a, 1.55, [u, v], SASH(2, 1, {...S, bars: [1.25]})), at(z, 1.0, [u, v], SASH(2, 1, {...S, bars: [1.25]}))])],
      shell: {ridge: 14.4, eaves: A - 0.05, run: 0.75, depth: 9.2}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        for (const v of [4.8, 5.62, 6.62, 7.35, 9.42, 10.15]) for (const [p, q] of [[0, a - 0.8], [a + 0.8, z - 0.53], [z + 0.53, L]] as P2[]) longBand(t, f, p, q, v, v + 0.13, 0.04, C.stone); for (const v of [3.88, 6.62, 9.42]) longBand(t, f, 0, L, v, v + 0.12, 0.1, C.stone);
        for (const [s, w] of [[a, 1.55], [z, 1.0]] as P2[]) { poly(t, f.f, s, 5.86, dome(w / 2, 0.36), 0.03, C.brick, 0); poly(t, f.f, s, 5.86, [...dome(w / 2 + 0.16, 0.5), ...dome(w / 2, 0.36).reverse()], 0.07, C.brick, 0); slab(t, f.f, s, 6.16, 0.2, 0.32, 0.12, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.08), 5.8, 0.2, 0.14, 0.1, C.stone, 0); for (const v of [8.62, 11.47]) for (const [x, h] of [[0, 0.42], [-w / 2 + 0.05, 0.26], [w / 2 - 0.05, 0.26]] as P2[]) slab(t, f.f, s + x, v, 0.18, h, 0.1, C.stone, 0); }
        for (const [s, w] of [[a, 1.5], [z, 1.0]] as P2[]) slab(t, f.f, s, 12.22, w, 0.22, 0.05, C.brick, 0.06);
        litBox(t, f, [a - 0.86, a + 0.86], [A, A + 1.35], 0.16, 1.6, {wall: C.stone, frame: C.stone}, [{s: a, w: 1.42, y: [A + 0.1, A + 1.27], cols: 2, rows: 1, depth: 0.06}]); poly(t, f.f, a, A + 1.35, [[1.0, 0], [1.0, 0.12], [0.1, 0.9], [-0.1, 0.9], [-1.0, 0.12], [-1.0, 0]], 1.75, C.stone, -1.5); lumps(t, f.f, a, A + 1.75, 0.04, [[0, 0, 0.12, 1.6, 0.8, 0.5]], C.stone);
        longBand(t, f, 2.35, L - 0.2, 14.38, 14.42, 0.03, C.iron); longBand(t, f, 2.35, L - 0.2, 14.72, 14.75, 0.03, C.iron); for (let k = 0; k < 9; k++) slab(t, f.f, 2.4 + k * (L - 2.65) / 8, 14.3, 0.03, k % 4 ? 0.52 : 0.68, 0.03, C.iron, 0);
        puiPosts(t, f, [[0.12, 0.2], [3.08, 0.2], [L - 0.14, 0.24]], 0, 3.2, C.stone, 0.14); longBand(t, f, 0, L, 3.2, 3.72, 0.1, C.stone); longBand(t, f, 0, L, 3.72, 3.88, 0.32, C.stone); leafDoor(t, f, 3.72, 0.8, [0.2, 2.3], C.stone, 0.22); slab(t, f.f, 3.72, 0, 1.0, 0.2, 0.35, C.hard, 0);
      }});
  }
  { // ---- 292: balconies and a stepped gable
    const F = AT[1], L = F.L, m = L / 2, c = [1.15, m, L - 1.18], w = 1.12, y: [number, number, number] = [12.5, 13.15, 13.5], A = y[2], gap = 1.32;
    houses.push({k: 1, tag, at: F, wall: C.ink, pui: [4.65, C.stone],
      wins: [retailBay(2.32, 3.3, [0.12, 2.88], {signs: {main: {y0: 3.86, y1: 4.42, outM: 0.12}}}), at(4.72, 0.92, [0.15, 2.8], DOOR()), at(1.08, 0.85, [2.98, 3.68], SASH(2, 1, S), {arch: 0.18} as Partial<Win>), at(2.92, 2.0, [2.98, 3.68], SASH(5, 1, S), {arch: 0.12} as Partial<Win>), at(4.72, 0.92, [2.98, 3.68], SASH(2, 1, S), {arch: 0.18} as Partial<Win>),
        ...cells(c, w, [[5.05, 6.95], [7.65, 9.5], [10.2, 12.05]], SASH(2, 1, {frame: C.stone, edge: 0.08, bar: 0.05, bars: [1.35]}), 0.05)],
      shell: {ridge: 14.9, eaves: A - 0.05, run: 0.75, depth: 9.6}, cornice: {y, proj: 0.5, t: [0, m - gap]},
      extra: (t, f) => {
        lijst(t, f, {y, proj: 0.5, t: [m + gap, L]}, C.stone);
        // the middle bay breaks through the lijst: brick, six steps, an arch over its window, a hoist
        slab(t, f.f, m, 12.4, 2 * gap, 2.35, 0.45, C.ink, -0.41); for (let k = 0; k < 6; k++) { const h = 1.28 - k * 0.2; slab(t, f.f, m, 14.75 + k * 0.29, 2 * h, 0.29, 0.45, C.ink, -0.41); for (const e of [-1, 1]) slab(t, f.f, m + e * (h - 0.09), 15.04 + k * 0.29, 0.24, 0.05, 0.5, C.hard, -0.43); } slab(t, f.f, m, 12.95, 1.2, 1.35, 0.06, C.glass, 0.03); for (const e of [-0.6, 0, 0.6]) slab(t, f.f, m + e, 12.95, 0.08, 1.35, 0.1, C.stone, 0.03); for (const v of [12.88, 14.24]) slab(t, f.f, m, v, 1.28, 0.08, 0.1, C.stone, 0.03); poly(t, f.f, m, 14.36, [...dome(0.86, 0.72), ...dome(0.72, 0.58).reverse()], 0.09, C.ink, 0.04); drawHoistBeam(t, f, m, 14.95, {c: C.stone, hookC: C.dark, hook: {}});
        for (const v of [4.98, 7.12, 9.72]) { slab(t, f.f, m, v - 0.1, 1.95, 0.12, 0.62, C.iron, 0); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.75, v - 0.3, 0.1, 0.2, 0.45, C.iron, 0); windowRail(t, f, m, 1.9, v + 0.05, 0.85, C.iron, {out: 0.6, bars: 14}); for (const e of [-1, 1]) for (const d of [0.2, 0.4]) slab(t, f.f, m + e * 0.93, v, 0.025, 0.9, 0.025, C.iron, d); }
        sill(t, f, [c[0], c[2]], w, [5.05, 7.65, 10.2]); puiPosts(t, f, [[0.16, 0.26], [4.12, 0.2], [L - 0.16, 0.26]], 0, 3.72, C.stone, 0.14); longBand(t, f, 0, L, 3.75, 4.5, 0.1, C.stone); longBand(t, f, 0, L, 4.5, 4.66, 0.36, C.stone); leafDoor(t, f, 4.72, 0.92, [0.15, 2.8], C.door, 0.22);
      }});
  }
  { // ---- 290: small panes under a white attic
    const F = AT[2], L = F.L, m = 2.62, c = [0.95, m, 4.35], w = 1.24, y: [number, number, number] = [15.5, 16.95, 17.45];
    houses.push({k: 0, tag, at: F, wall: C.brown, pui: [4.85, C.stone],
      wins: [retailBay(2.25, 3.55, [0.12, 2.9], {signs: {main: {y0: 4.42, y1: 4.7, outM: 0.12}}}), at(4.72, 0.92, [0.15, 2.95], DOOR()), at(0.92, 0.85, [3.15, 4.35], SASH(1, 1, S)), at(2.88, 2.35, [3.15, 4.35], SASH(1, 1, S)), at(4.72, 0.88, [3.1, 4.35], SASH(1, 1, S)),
        ...cells(c, w, [[5.4, 7.4]], SASH(2, 1, {...S, bars: [1.45]}), 0.06), ...cells(c, w, [[8.25, 9.98], [10.95, 12.65]], SASH(2, 2, S), 0.06), ...cells([c[0], c[2]], w, [[13.55, 14.9]], SASH(4, 3, {...S, bar: 0.035}), 0.05), at(m, w, [13.55, 14.9], SASH(1, 1, {frame: C.stone, edge: 0.05}))],
      shell: {ridge: 17.8, eaves: y[2] - 0.05, run: 1.4, depth: 9.9}, cornice: {y, proj: 0.6},
      extra: (t, f) => { slab(t, f.f, m, 13.62, w - 0.12, 1.22, 0.06, C.brown, -0.1); for (const s of [1.05, 4.5]) { slab(t, f.f, s, 16.0, 1.15, 0.36, 0.04, C.dark, 0.06); slab(t, f.f, s, 15.9, 1.3, 0.09, 0.1, C.stone, 0.05); } drawHoistBeam(t, f, m + 0.15, 16.75, {c: C.stone, hookC: C.dark, hook: {}}); sill(t, f, c, w, [5.4, 8.25, 10.95, 13.55]); puiPosts(t, f, [[0.18, 0.28], [4.14, 0.2], [L - 0.18, 0.3]], 0, 4.4, C.stone, 0.14); longBand(t, f, 0, L, 4.38, 4.7, 0.1, C.stone); longBand(t, f, 0, L, 4.7, 4.88, 0.36, C.stone); longBand(t, f, 0.32, 4.05, 2.95, 3.1, 0.16, C.stone); leafDoor(t, f, 4.72, 0.92, [0.15, 2.95], C.door, 0.22); }});
  }
  { // ---- 294 round the corner: the Berenstraat side, then the cut corner
    const Q = near(-0.007, 13.356), M = near(6.625, 9.894), y: [number, number, number] = [12.05, 12.85, 13.15], rows: P2[] = [[4.0, 5.8], [6.75, 8.6], [9.55, 11.45]];
    const heads = (t: BuildingTools, f: FR, q: P2[]) => { for (const [s, w] of q) { poly(t, f.f, s, 5.86, [...dome(w / 2 + 0.16, 0.5), ...dome(w / 2, 0.36).reverse()], 0.07, C.brick, 0); slab(t, f.f, s, 6.16, 0.2, 0.32, 0.12, C.stone, 0); for (const v of [8.62, 11.47]) for (const [x, h] of [[0, 0.42], [-w / 2 + 0.05, 0.26], [w / 2 - 0.05, 0.26]] as P2[]) slab(t, f.f, s + x, v, 0.18, h, 0.1, C.stone, 0); } };
    const balcony = (t: BuildingTools, f: FR, s: number, w: number) => { for (const v of [3.98, 6.73, 9.53]) { slab(t, f.f, s, v - 0.14, w + 0.1, 0.14, 0.72, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 - 0.12), v - 0.42, 0.16, 0.28, 0.45, C.stone, 0); windowRail(t, f, s, w, v + 0.06, 0.62, C.iron, {out: 0.66, bars: Math.round(w / 0.14)}); } };
    /** The relief in a blind panel: a stem between three pairs of spirals that shrink upwards. */
    const scrolls = (t: BuildingTools, f: FR, s: number, [y0, y1]: P2) => {
      const h = y1 - y0; slab(t, f.f, s, y0 + 0.14, 0.05, h - 0.28, 0.035, C.stone, -0.1);
      for (const [q, k] of [[0.24, 0.23], [0.53, 0.2], [0.79, 0.16]] as P2[]) for (const e of [-1, 1]) {
        const arc = (r: number): P2[] => Array.from({length: 11}, (_, i) => { const g = -1.9 + 4.6 * i / 10, d = r * (1 - 0.35 * i / 10); return [e * (Math.sin(g) * d), Math.cos(g) * d]; });
        poly(t, f.f, s + e * 0.27, y0 + h * q, [...arc(k), ...arc(k - 0.055).reverse()], 0.035, C.stone, -0.1);
      }
    };
    const F = line(Q, M), L = F.L, a = 1.23, z = 3.74, p = 6.3;
    houses.push({k: 2, tag: 'w03-152', at: F, wall: C.tile, layers: [[3.85, C.stone], [13.1, C.brick]], shell: null, cornice: {y, proj: 0.5},
      wins: [retailBay(a, 1.2, [1.3, 3.15], {signs: {}, door: false}), retailBay(z, 2.1, [1.25, 3.15], {signs: {}, door: false}), retailBay(p, 1.1, [0.85, 3.15], {signs: {}, door: false}), ...rows.map(([u, v]) => at(p, 1.25, [u, v], {depth: 0.1, edge: 0, back: C.stone, reveal: C.stone})), ...rows.flatMap(([u, v]): Win[] => [at(a, 1.25, [u, v], SASH(2, 1, {...S, bars: [1.25]})), at(z, 2.1, [u, v], SASH(3, 1, {...S, bars: [1.25]}))])],
      extra: (t, f) => {
        heads(t, f, [[a, 1.25], [z, 2.1], [p, 1.25]]); for (const [u] of rows) slab(t, f.f, p, u - 0.13, 1.4, 0.12, 0.12, C.stone, 0);
        for (const v of [4.8, 7.35, 10.15]) for (const [q, r] of [[0, a - 0.66], [a + 0.66, z - 1.1], [z + 1.1, p - 0.66], [p + 0.66, L]] as P2[]) longBand(t, f, q, r, v, v + 0.13, 0.04, C.stone);
        balcony(t, f, z, 2.75); for (const [s, w] of [[a, 1.3], [z, 2.2], [p, 1.25]] as P2[]) slab(t, f.f, s, 12.22, w, 0.22, 0.05, C.brick, 0.06);
        puiPosts(t, f, [[0.14, 0.24], [2.3, 0.24], [5.3, 0.24], [L - 0.16, 0.28]], 0, 3.2, C.stone, 0.14); longBand(t, f, 0, L, 3.2, 3.72, 0.1, C.stone); longBand(t, f, 0, L, 3.72, 3.84, 0.3, C.stone);
        // the shop's striped blinds, and the scrolls pressed into the plaster of the blind bay
        for (const [s, w] of [[a, 1.6], [z, 2.55], [p, 1.5]] as P2[]) stripedAwningOn(t, f.f, {head: [[s - w / 2, 0.16], [s + w / 2, 0.16]], proj: 0.55, yHead: 3.2, drop: 0.34, stripe: 0.15, valance: 0.18, cheeks: true, colours: [C.dark, C.stone]});
        for (const [u, v] of rows) scrolls(t, f, p, [u, v]);
        // the hoist dormer over the balconies
        const A = y[2]; litBox(t, f, [z - 0.75, z + 0.75], [A, A + 1.6], 0.16, 1.5, {wall: C.stone, frame: C.stone}, [-1, 1].map(e => ({s: z + e * 0.32, w: 0.46, y: [A + 0.2, A + 1.25] as P2, cols: 1, rows: 1, depth: 0.06}))); poly(t, f.f, z, A + 1.6, [[1.0, 0], [1.0, 0.12], [0.1, 0.62], [-0.1, 0.62], [-1.0, 0.12], [-1.0, 0]], 1.65, C.stone, -1.39); drawHoistBeam(t, f, z, A + 1.85, {c: C.stone, hookC: C.dark, hook: {}});
        longBand(t, f, 0.3, z - 0.9, 14.38, 14.42, 0.03, C.iron); longBand(t, f, z + 0.9, L - 0.3, 14.38, 14.42, 0.03, C.iron);
      }});
    const N = line(M, P[0]), n = N.L, m = n / 2;
    houses.push({k: 2, tag: 'w04-120', at: N, wall: C.tile, layers: [[3.85, C.stone], [13.1, C.brick]], shell: null, cornice: {y, proj: 0.5},
      wins: [at(m, 0.85, [0.2, 3.05], SASH(1, 1, {...S, bars: [2.05]})), ...rows.map(([u, v]): Win => at(m, 0.85, [u, v], SASH(1, 1, {...S, bars: [1.25]})))],
      extra: (t, f) => { slab(t, f.f, m, 0.25, 0.72, 0.68, 0.05, C.stone, -0.1); slab(t, f.f, m + 0.24, 1.15, 0.035, 0.4, 0.05, C.iron, -0.06); heads(t, f, [[m, 0.85]]); balcony(t, f, m, 1.3); longBand(t, f, 0, n, 3.2, 3.72, 0.1, C.stone); longBand(t, f, 0, n, 3.72, 3.84, 0.3, C.stone); }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
