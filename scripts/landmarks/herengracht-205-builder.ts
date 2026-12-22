import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {canalRow, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-205-footprints.json';

/**
 * Herengracht 205, one building from canal to canal. On the Herengracht a dark steel and glass grid of eight bays (boat of 22 January 2021,
 * TMX7316010203-001975_pano_0000_000439, stretched to the 3DBAG roof and the street car's sills); on the Singel four red neo-renaissance fronts with
 * sandstone bands, a step gable on the second (boat 001975_pano_0000_001443). The offices between are only drawn as a block.
 */
const C = {steel: 'bronze', red: 'pink', sand: 'concrete', white: 'stone', frame: 'frame', dark: 'dark', tile: 'slate'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark}, FD = {frame: C.white, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});

export function buildHerengracht205(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- Herengracht: eight bays of paired panes between steel piers, panels under each row, a grille along the pavement
    const y = (v: number) => Math.round((v * 1.04 + 0.8) * 100) / 100, L = 17.3, c = Array.from({length: 8}, (_, k) => 1.17 + k * 2.137), rows: [number, number][] = [[y(3.5), y(6.45)], [y(8.1), y(10.6)], [y(12.0), y(14.2)], [y(15.55), y(17.6)]];
    houses.push({k: 0, tag: 'w02-275', at: line([-51.15, -21.36], [-52.57, -4.12]), wall: C.steel, wins: [...cells(c, 1.72, rows, SASH(2, 1, {...DF, depth: 0.2, edge: 0.08, bar: 0.08})), ...cells(c.slice(0, 6), 1.72, [[1.5, 2.9]], SASH(6, 1, {...DF, back: C.dark})), at(c[6], 1.5, [0.15, 2.9], DOOR(undefined, )), at(c[7], 1.72, [0.15, 2.9], SASH(2, 1, DF))],
      shell: {ridge: 19.55, eaves: 19.5, run: 0.5, depth: 30},
      extra: (t, f) => {
        for (let k = 0; k <= 8; k++) slab(t, f.f, Math.min(L - 0.14, Math.max(0.14, 0.1 + k * 2.137)), 0.06, 0.26, 19.3, 0.24, C.steel, 0);
        for (const v of [y(2.6), y(6.95), y(10.95), y(14.55)]) { longBand(t, f, 0, f.len, v, v + 0.22, 0.14, C.steel); } longBand(t, f, 0, f.len, y(17.85), 19.6, 0.3, C.steel);
        for (const s of c) for (const [y0] of rows) slab(t, f.f, s, y0 - 0.12, 1.8, 0.1, 0.12, C.steel, 0);
      }});
  }
  { // ---- Singel: four fronts, numbered from the left; s from the south corner, the boat's zero 12.4 m along
    const g = photoGrid(12.4, 0.3), L = 23.12, pier = [-12.15, -6.55, -0.25, 5.3, 10.45];
    // [centre, width] on the ground floor and first floor, on the second, and in the attic
    const low: [number, number][] = [[-11.05, 1.1], [-9.25, 1.1], [-7.6, 1.1], [-5.0, 1.1], [-3.2, 1.1], [-1.4, 1.1], [1.35, 2.5], [3.9, 1.1], [6.9, 2.4], [9.3, 1.1]];
    const high: [number, number][] = [[-10.9, 1.1], [-8.25, 2.4], ...low.slice(3)], attic = [-11.2, -9.85, -8.55, -7.35, 0.65, 1.88, 3.1, 4.35, 6.05, 7.25, 8.4, 9.65];
    const o = (w: number, r: number) => SASH(w > 2 ? 3 : 1, r, {edge: 0.1, bar: 0.09});
    houses.push({k: 1, tag: 'w03-104', at: line([13.45, 13.03], [18.7, -9.49]), wall: C.red,
      wins: [...low.map(([s, w], i) => at(g.s(s), w, i === 4 ? [0.2, 2.2] : [0.45, 2.2], i === 4 ? DOOR(undefined) : o(w, 2))), ...low.map(([s, w]) => at(g.s(s), w, g.p(3.2, 5.45), o(w, 2))), ...high.map(([s, w]) => at(g.s(s), w, g.p(8.05, 10.7), o(w, 2))), ...attic.map(s => at(g.s(s), 0.85, g.p(12.05, 13.4), SASH(1, 1, {edge: 0.06}))), ...[-5.0, -1.4].map(s => at(g.s(s), 1.05, g.p(12.05, 13.35), SASH(2, 1))), at(g.s(-3.2), 1.15, g.p(12.05, 13.95), SASH(1, 2, {edge: 0.1}), {head: {spring: g.y(13.42), segmental: true}})],
      shell: {ridge: 19.5, eaves: 14.35, run: 7, depth: 16.5},
      extra: (t, f) => {
        for (const [y, h, d] of [[2.05, 0.75, 0.1], [2.8, 0.2, 0.26], [6.45, 0.45, 0.1], [6.9, 0.18, 0.24], [11.75, 0.18, 0.12]]) longBand(t, f, 0, f.len, g.y(y), g.y(y + h), d, C.sand);
        // the piers between the fronts, sandstone blocks in the brick
        for (const s of pier) { slab(t, f.f, g.s(s), 0.06, 0.44, 14.2, 0.18, C.red, 0); for (const y of [0.1, 1.2, 3.1, 4.3, 5.4, 7.3, 8.6, 9.9, 11.2, 12.6]) slab(t, f.f, g.s(s), g.y(y), 0.5, 0.32, 0.23, C.sand, 0); }
        const arch = (s: number, w: number, y: number, rise: number, fill: Col) => {
          const r = w / 2 + 0.12, a = (k: number, z: number): [number, number] => [(r + z) * Math.cos(Math.PI * k / 10), 0.12 + (rise + z) * Math.sin(Math.PI * k / 10)], n = Array.from({length: 11}, (_, k) => k);
          poly(t, f.f, s, y, [[r, 0], ...n.map(k => a(k, 0)), [-r, 0]], 0.05, fill, 0); poly(t, f.f, s, y, [...n.map(k => a(k, 0.2)), ...n.map(k => a(k, 0)).reverse()], 0.09, C.red, 0);
          for (const k of w > 2 ? [2, 4, 6, 8] : [3, 7]) { const p = a(k, 0.1); slab(t, f.f, s + p[0], y + p[1] - 0.13, 0.2, 0.26, 0.13, C.sand, 0); } for (const e of [-1, 1]) slab(t, f.f, s + e * (r + 0.1), y - 0.08, 0.24, 0.2, 0.13, C.sand, 0);
        };
        for (const [s, w] of low) arch(g.s(s), w, g.y(5.47), 0.42, C.sand); for (const [s, w] of high) { arch(g.s(s), w, g.y(10.72), 0.45, C.red); slab(t, f.f, g.s(s), g.y(7.12), w, 0.88, 0.06, C.white, 0); slab(t, f.f, g.s(s), g.y(7.98), w + 0.1, 0.09, 0.14, C.white, 0); }
        for (const [s, w] of [...low, ...high]) for (const y of [4.55, 9.3]) if ((y < 5) === low.some(q => q[0] === s) || s > -6) for (const e of [-1, 1]) slab(t, f.f, g.s(s) + e * (w / 2 + 0.13), g.y(y), 0.2, 0.18, 0.05, C.sand, 0);
        for (const [a, z] of [[0, 5.5], [12.5, L]]) { longBand(t, f, a, z, g.y(13.55), g.y(13.8), 0.14, C.sand); longBand(t, f, a, z, g.y(13.8), g.y(14.08), 0.4, C.white); }
        for (const s of [-7.3, 1.75, 7.8]) { slab(t, f.f, g.s(s), g.y(14.15), 1.95, 1.75, 1.9, C.white, -2.15); for (const e of [-0.6, 0, 0.6]) faceWindow(t, f, g.s(s) + e, g.y(14.45), 0.4, 1.05, -0.25, FD); slab(t, f.f, g.s(s), g.y(15.9), 2.2, 0.12, 2.1, C.white, -2.2); }
        // the step gable with its scrolled shoulders, a round light and a finial
        const m = g.s(-3.2), y = g.y(14.05), st: [number, number][] = [[2.75, 14.55], [2.0, 15.1], [1.55, 16.15], [1.2, 16.95], [0.62, 17.6]];
        poly(t, f.f, m, 0, [...st.flatMap(([w, h], k): [number, number][] => [[w, k ? g.y(st[k - 1][1]) : y - 0.1], [w, g.y(h)]]), ...[...st].reverse().flatMap(([w, h], k): [number, number][] => [[-w, g.y(h)], [-w, k < 4 ? g.y(st[3 - k][1]) : y - 0.1]])], 0.5, C.red, -0.42);
        st.forEach(([w, h], k) => { const n = st[k + 1]?.[0]; if (n === undefined) slab(t, f.f, m, g.y(h), 2 * w + 0.16, 0.16, 0.64, C.sand, -0.48); else for (const e of [-1, 1]) slab(t, f.f, m + e * (w + n) / 2, g.y(h), w - n + 0.16, 0.16, 0.64, C.sand, -0.48); });
        for (const e of [-1, 1]) ringSlab(t, f.f, m + e * 2.3, g.y(14.35), 0.16, 0.34, 0.14, C.sand, 0.04); ringSlab(t, f.f, m, g.y(15.3), 0.36, 0.52, 0.1, C.sand, 0.08); poly(t, f.f, m, g.y(15.3), Array.from({length: 14}, (_, i): [number, number] => [0.36 * Math.cos(Math.PI * i / 7), 0.36 * Math.sin(Math.PI * i / 7)]), 0.05, C.dark, 0.08); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.85, g.y(15.25), 0.45, 0.14, 0.06, C.sand, 0.08); longBand(t, f, m - 1.2, m + 1.2, g.y(16.3), g.y(16.42), 0.14, C.sand);
        slab(t, f.f, m, g.y(17.76), 0.3, 0.45, 0.3, C.sand, -0.3);
      }});
  }
  houses.push({k: 2, tag: 'w05-191', at: line([-21.19, 1.2], [-3.28, 4.24]), wall: C.steel, wins: [], shell: {ridge: 19.55, eaves: 19.5, run: 0.5, depth: 40}});
  const rings = [[[-51.15, -21.36], [-52.57, -4.12], [-35.84, -1.28], [-34.4, -18.1]], [[18.7, -9.49], [13.45, 13.03], [-4.26, 10.03], [-3.28, 4.24], [0.2, -12.92]], [[-34.4, -18.1], [-35.84, -1.28], [-29.2, -0.16], [-26.71, -0.7], [-21.74, 0.14], [-21.19, 1.2], [-3.28, 4.24], [0.2, -12.92], [-20.6, -16.77], [-25.53, -16.38]]] as number[][][], row = source as unknown as RowSource;
  canalRow(b, {nativeRings: rings, surfaces: rings.flatMap(() => row.surfaces), surfacePand: rings.flatMap((_, k) => row.surfaces.map(() => k))}, houses, {stone: C.white, frame: C.frame, dark: C.dark, roof: C.tile});
}
