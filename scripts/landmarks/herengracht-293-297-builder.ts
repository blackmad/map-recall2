import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps} from './canal-front-kit';
import {canalRow, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-293-297-footprints.json';

/**
 * Herengracht 293-297 with Singel 340: one bank between two canals, its red brick front of the 1930s on the Singel, its concrete grid of
 * the 1960s on the Herengracht. Both off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000472 to 000475 and 001407 to 001409),
 * heights raised 0.6 m to the pavement; the stone ground storey on the Singel off the car of December 2022.
 */
const C = {red: 'brick', brown: 'ochre', hard: 'concrete', pale: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', green: 'green'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark}, E = {edge: 0.09};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const west = 'w01-273', east = 'w02-97', g = photoGrid(0, 0.6);

export function buildHerengracht293297(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- Herengracht: fifteen bays in a grid of pale concrete, brick panels with one window each, a few of them large boxes in green metal
    const L = 42.91, n = 15, p = L / n, S = (i: number) => p * (i + 0.5), all = Array.from({length: n}, (_, i) => i), w = 1.18, K = SASH(1, 2, E), but = (...x: number[]) => all.filter(i => !x.includes(i)).map(S);
    const box: [number, number, number][] = [[2, 10.15, 14.2], [7, 5.35, 9.5], [12, 14.9, 19.1]];
    houses.push({k: 0, tag: west, at: line([-18.05, -20.95], [-20.41, 21.9]), wall: C.brown,
      wins: [...cells(but(7), w, [[2.65, 3.95]], SASH(1, 1, E)), ...cells(but(6, 7, 8, 11), w, [[6.05, 8.7]], K), ...cells([S(6), S(8)], w, [[6.35, 7.75]], SASH(1, 1, E)), ...cells(but(1, 2, 3), w, [[10.85, 13.5]], K), ...cells([S(1), S(3)], w, [[11.6, 12.95]], SASH(1, 1, E)), ...cells(but(12), w, [[15.65, 16.95]], SASH(1, 1, E)), ...box.map(([i, a, z]) => at(S(i), 2.0, [a, z], SASH(3, 4, {frame: C.green, edge: 0.1}))), at(S(7), 2.1, [0.12, 4.3], SASH(3, 3, DF))],
      shell: {ridge: 20.35, eaves: 20.3, run: 0.5, depth: 50},
      extra: (t, f) => {
        for (let i = 0; i <= n; i++) { const s = Math.max(0.22, Math.min(L - 0.22, p * i)); slab(t, f.f, s, 0, 0.44, 19.6, 0.12, C.pale, 0); }
        for (const y of [4.75, 9.6, 14.35]) for (let i = 0; i < n; i++) slab(t, f.f, S(i), y, p - 0.44, 0.36, 0.1, C.pale, 0); longBand(t, f, 0, L, 0, 0.8, 0.07, C.hard);
        // the panels end in a shallow peak under a flared concrete eave with a row of round holes
        for (let i = 0; i < n; i++) { poly(t, f.f, S(i), 0, [[-p / 2 + 0.2, 19.0], [0, 19.3], [p / 2 - 0.2, 19.0], [p / 2 - 0.2, 19.62], [-p / 2 + 0.2, 19.62]], 0.1, C.pale, 0); ringSlab(t, f.f, S(i), 18.35, 0.1, 0.17, 0.05, C.hard, 0, 10); }
        longBand(t, f, 0, L, 19.6, 19.85, 0.3, C.pale); longBand(t, f, 0, L, 19.85, 20.15, 0.52, C.pale); longBand(t, f, 0, L, 20.15, 20.5, 0.78, C.pale); for (let i = 0; i < n * 3; i++) slab(t, f.f, p / 3 * (i + 0.5), 20.25, 0.13, 0.13, 0.03, C.dark, 0.78);
        for (const [i, a, z] of box) { for (const e of [-1, 1]) slab(t, f.f, S(i) + e * 1.1, a - 0.12, 0.2, z - a + 0.24, 0.3, C.green, 0); slab(t, f.f, S(i), z, 2.4, 0.14, 0.32, C.green, 0); slab(t, f.f, S(i), a - 0.14, 2.4, 0.14, 0.32, C.green, 0); }
        slab(t, f.f, S(7), 4.35, 2.6, 0.24, 1.1, C.hard, 0); slab(t, f.f, S(11), 5.7, 2.1, 3.2, 0.12, C.hard, 0); for (let k = 0; k < 20; k++) slab(t, f.f, S(11) - 0.78 + (k % 4) * 0.52, 5.82 + Math.floor(k / 4) * 0.6 + (k % 3) * 0.05, 0.34 + (k * 7 % 5) * 0.03, 0.3 + (k * 3 % 4) * 0.05, 0.07 + (k * 5 % 7) * 0.02, C.hard, 0.12);
      }});
  }
  { // ---- Singel: five bays between brick piers that end in carved corbels, three windows to a bay, a rough stone ground storey behind iron grilles
    const c = [3.92, 9.55, 15.15, 20.75, 26.35], posts = [1.1, 6.74, 12.35, 17.95, 23.55, 29.17], L = 30.25, tri = c.flatMap(s => [s - 1.4, s, s + 1.4]), low = tri.slice(3);
    houses.push({k: 1, tag: east, at: line([18.32, 20.08], [22.11, -9.94]), wall: C.red, pui: [4.55, C.hard],
      wins: [...cells(tri, 1.08, [g.p(4.15, 6.35), g.p(9.55, 11.8)], SASH(1, 2, E)), ...cells(tri, 1.08, [g.p(6.95, 8.0)], SASH(1, 1, E)), ...cells(c, 1.1, [g.p(13.65, 15.1)], SASH(1, 2, E)), ...cells(c.flatMap(s => [s - 1.15, s + 1.15]), 0.58, [g.p(13.65, 15.1)], SASH(1, 2, E)), ...cells(low, 1.0, [[1.45, 3.15]], SASH(5, 7, {...DF, bar: 0.05})), at(c[0], 1.95, [0.12, 2.75], DOOR(undefined, ))],
      shell: {ridge: 17.65, eaves: 17.6, run: 0.5, depth: 50},
      extra: (t, f) => {
        for (const s of posts) { slab(t, f.f, s, 4.5, 1.15, 8.3, 0.14, C.red, 0); slab(t, f.f, s, 4.5, 0.5, 8.0, 0.14, C.red, 0.14); slab(t, f.f, s, g.y(12.0), 0.62, 1.35, 0.42, C.hard, 0); for (const e of [-1, 1]) { slab(t, f.f, s + e * 0.55, g.y(12.6), 0.5, 0.75, 0.34, C.hard, 0); lumps(t, f.f, s + e * 0.55, g.y(12.5), 0.1, [[0, 0, 0.22, 1, 0.9, 0.9]], C.hard); } slab(t, f.f, s, g.y(11.0), 0.12, 1.05, 0.12, C.hard, 0.28); }
        longBand(t, f, 0, L, g.y(13.3), g.y(13.62), 0.5, C.hard); for (const s of c) { for (const e of [-0.72, 0.72]) poly(t, f.f, s + e, g.y(12.0), [[-0.14, 0], [0.14, 0], [0.22, 0.95], [-0.22, 0.95]], 0.1, C.hard, 0); slab(t, f.f, s, g.y(11.85), 4.1, 0.14, 0.16, C.hard, 0); for (const y of [4.0, 9.42]) slab(t, f.f, s, g.y(y), 4.1, 0.13, 0.12, C.hard, 0); slab(t, f.f, s, g.y(6.8), 4.1, 0.12, 0.08, C.hard, 0); slab(t, f.f, s, g.y(15.14), 4.2, 0.26, 0.16, C.hard, 0); }
        for (let i = 0; i <= 5; i++) { const a = i ? c[i - 1] + 2.1 : 0, z = i < 5 ? c[i] - 2.1 : L; if (z - a > 0.1) slab(t, f.f, (a + z) / 2, g.y(14.62), z - a, 0.26, 0.16, C.hard, 0); } longBand(t, f, 0, L, 17.55, 17.75, 0.1, C.hard); for (const s of [0.6, L - 0.6]) { slab(t, f.f, s, 17.6, 1.2, 0.4, 0.6, C.red, -0.55); slab(t, f.f, s, 18.0, 1.3, 0.14, 0.72, C.hard, -0.6); }
        // the stone storey: a round moulding along its top, a carved stone at every pier, a battered foot
        longBand(t, f, 0, L, 3.75, 4.0, 0.16, C.hard); longBand(t, f, 0, L, 4.0, 4.35, 0.3, C.hard); longBand(t, f, 0, L, 4.35, 4.52, 0.16, C.hard); longBand(t, f, 0, c[0] - 1.15, 0, 1.0, 0.14, C.hard); longBand(t, f, c[0] + 1.15, L, 0, 1.0, 0.14, C.hard); slab(t, f.f, c[0], 2.85, 2.7, 0.55, 0.2, C.hard, 0);
        for (const s of posts) { poly(t, f.f, s, 3.7, [[-0.42, 0], [0.42, 0], [0.34, 1.0], [0.16, 1.62], [-0.16, 1.62], [-0.34, 1.0]], 0.5, C.hard, 0); for (const e of [-1, 1]) lumps(t, f.f, s + e * 0.68, 4.15, 0.25, [[0, 0, 0.26, 1, 1, 0.8]], C.hard); }
        for (const s of low) for (const y of [1.3, 3.2]) slab(t, f.f, s, y, 1.25, 0.09, 0.16, C.iron, 0); for (const s of low) for (const e of [-0.5, -0.25, 0, 0.25, 0.5]) slab(t, f.f, s + e, 1.35, 0.045, 1.9, 0.045, C.iron, 0.08);
      }});
  }
  const rings = [[[3.11, -8.09], [3.64, -12.25], [-3.36, -13.14], [-5.76, -13.44], [-5.61, -14.63], [-6.63, -14.76], [-6.02, -19.51], [-18.05, -20.95], [-20.41, 21.9], [-8.6, 22.55], [-7.98, 11.38], [-3.22, 11.64], [-3.27, 12.56], [5.67, 13.05]],
    [[22.11, -9.94], [8.54, -11.63], [8.01, -7.47], [3.11, -8.09], [5.67, 13.05], [4.99, 18.39], [18.32, 20.08]]] as number[][][];
  const row = source as unknown as RowSource;
  canalRow(b, {nativeRings: rings, surfaces: rings.flatMap(() => row.surfaces), surfacePand: rings.flatMap((_, k) => row.surfaces.map(() => k))}, houses, {stone: C.hard, frame: C.frame, dark: C.dark, roof: C.tile});
}
