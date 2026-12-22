import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {volute} from './canal-gables';
import {lumps, stoop, urn} from './canal-front-kit';
import {archMouth, canalRow, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-563-567-footprints.json';

/**
 * Herengracht 563 to 567, seen from the canal left to right: a low grey house under a bracketed lijst and a tiled roof, a grey neck gable edged in white
 * leaves, and a dark front full of small panes under a white lijst that swells into a bell. Heights off the picture over the canal of 30 January 2023
 * (TMX7316010203-002951_pano_0016_000319), lowered 0.1 m to the pavement; places and carving off the boat of 22 January 2021
 * (001975_pano_0000_000611, 000612); doors, stoops and basements off the street cars of 2023 and 2025.
 */
const C = {grey: 'bronze', brown: 'brick', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, B = {edge: 0.16};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-164', g = photoGrid(0, -0.1);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.16, 0.12, 0.12, col, 0); };
const doorcase = (t: BuildingTools, f: FR, D: number, y0: number, lid: number, half: number) => { for (const e of [-1, 1]) { slab(t, f.f, D + e * half, y0, 0.42, lid - y0, 0.18, C.stone, 0); slab(t, f.f, D + e * half, y0, 0.5, 0.35, 0.24, C.stone, 0); slab(t, f.f, D + e * half, lid - 0.16, 0.52, 0.16, 0.26, C.stone, 0); } slab(t, f.f, D, lid, half * 2 + 0.5, 0.28, 0.2, C.stone, 0); slab(t, f.f, D, lid + 0.28, half * 2 + 0.66, 0.12, 0.38, C.stone, 0); slab(t, f.f, D, lid + 0.4, half * 2 + 0.82, 0.13, 0.5, C.stone, 0); };

export function buildHerengracht563567(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 563
    const c = [1.18, 3.45, 5.68], L = 7.58, D = 5.85, w = 1.52;
    houses.push({k: 0, tag, at: line([-2.5, 4.8], [4.74, 2.56]), wall: C.grey, pui: [2.35, C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(3.25, 6.3)], SASH(3, 4, B)), ...cells(c, w, [g.p(7.2, 9.3)], SASH(3, 3, B)), ...cells(c, w, [g.p(10.15, 11.4)], SASH(2, 1, B)), at(D, 1.12, [2.15, 4.85], DOOR()), at(D, 1.12, [5.05, 6.2], SASH(1, 1, DF)), ...cells(c.slice(0, 2), 1.35, [[0.7, 1.95]], SASH(6, 1, DF)), at(D, 1.0, [0.12, 1.75], DOOR())],
      shell: {ridge: 15.0, eaves: g.y(12.5), run: 4, depth: 11}, cornice: {y: [g.y(11.7), g.y(12.2), g.y(12.6)], proj: 0.5},
      extra: (t, f) => {
        for (const s of [0.18, 2.32, 4.6, L - 0.2]) { slab(t, f.f, s, g.y(11.62), 0.3, 0.62, 0.3, C.stone, 0); lumps(t, f.f, s, g.y(11.6), 0.14, [[0, 0, 0.15, 1, 1.2, 0.8]], C.stone); } drawHoistBeam(t, f, 3.45, g.y(12.1), {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.1, hook: {}}); slab(t, f.f, 3.45, g.y(12.6), 1.6, 0.7, 1.2, C.stone, -1.2); slab(t, f.f, 3.45, g.y(12.7), 1.35, 0.5, 0.05, C.dark, 0); slab(t, f.f, 3.45, g.y(13.3), 1.8, 0.1, 1.5, C.stone, -1.25); for (const s of [0.1, L - 0.1]) slab(t, f.f, s, g.y(12.5), 0.2, 0.9, 0.9, C.stone, -1.2);
        sills(t, f, c, w, [7.2, 10.15], C.stone); sills(t, f, c.slice(0, 2), w, [3.25], C.stone); doorcase(t, f, D, 2.1, 6.3, 0.86); ringSlab(t, f.f, D, 5.62, 0.38, 0.48, 0.05, C.stone, -0.12, 20); longBand(t, f, 0, 4.7, 2.25, 2.4, 0.08, C.hard); stoop(t, f.f, {t0: 4.6, t1: L - 0.03, top: 2.1, depth: 1.45, flights: [{t: 4.6, dir: -1, n: 11}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 565
    const c = [1.5, 3.72, 5.95], m = 3.7, L = 7.36, w = 1.5, half = 1.47, sh = 15.9;
    houses.push({k: 1, tag, at: line([4.74, 2.56], [11.82, 0.55]), wall: C.grey, pui: [2.95, C.hard],
      wins: [...cells(c, w, [g.p(3.25, 6.5)], SASH(2, 3, B)), ...cells(c, w, [g.p(7.65, 10.4)], SASH(2, 3, B)), ...cells([c[0], c[2]], w, [g.p(11.2, 13.1), g.p(13.8, 15.35)], SASH(2, 2, B)), at(c[1], w, g.p(11.0, 13.1), SASH(2, 2, B)), at(c[1], w, g.p(13.6, 15.4), SASH(2, 2, B)), at(c[0], 1.2, [0.12, 2.35], DOOR(), {head: {spring: 1.85, segmental: true}}), ...cells(c.slice(1), 1.4, [[0.9, 2.25]], SASH(6, 4, {frame: C.dark, edge: 0.06, bar: 0.03}))],
      shell: {ridge: 18.7, depth: 17.5}, gable: {axis: m, neckHalf: half, shoulderY: g.y(sh), footY: g.y(15.75), clawTopY: g.y(18.4), corniceY: g.y(19.25), corniceH: 0.26, corniceHalf: half + 0.36, apexY: g.y(20.5), crown: 'segment', neck: {scroll: 0.2, wingTop: 0.22, lights: [{s: m, w: 1.42, y: g.p(16.25, 17.75), cols: 2, rows: 2, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        for (const e of [-1, 1] as const) { for (const [x, y, r] of [[1.62, 18.5, 0.12], [1.64, 18.0, 0.13], [1.68, 17.5, 0.13], [1.76, 17.0, 0.14], [1.95, 16.6, 0.14], [2.35, 16.35, 0.14], [2.75, 16.2, 0.13]]) lumps(t, f.f, m + e * x, g.y(y), 0.02, [[0, 0, r, 1, 1.2, 0.9], [-e * 0.1, -0.16, r * 0.8, 1.2, 0.8, 0.9]], C.stone); slab(t, f.f, m + e * 3.38, g.y(sh), 0.44, 0.3, 0.44, C.stone, -0.36); urn(t, f.f, m + e * 3.38, g.y(sh) + 0.3, 0.75, C.stone, -0.2); }
        for (let k = 0; k < 12; k++) slab(t, f.f, m - 1.68 + k * 0.305, g.y(19.1), 0.15, 0.14, 0.24, C.stone, 0); drawHoistBeam(t, f, m, g.y(18.35), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.05, hook: {}}); sills(t, f, c, w, [7.65], C.stone); sills(t, f, [c[0], c[2]], w, [11.2, 13.8], C.stone); sills(t, f, [c[1]], w, [11.0, 13.6], C.stone); longBand(t, f, 0, L, 2.82, 2.98, 0.1, C.hard); archMouth(t, f, c[0], 0.1, 1.72, 0.72, {ring: C.stone, dark: C.dark}, {band: 0.17, out: 0.1});
      }});
  }
  { // ---- 567
    const c = [1.35, 3.7, 6.1], m = 3.7, L = 7.45, w = 1.6, D = c[2], S = (r: number) => SASH(6, r, {edge: 0.12, bar: 0.035}), y = g.y(16.15), top = g.y(17.75);
    houses.push({k: 2, tag, at: line([11.82, 0.55], [18.93, -1.67]), wall: C.brown, pui: [2.45, C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(3.2, 7.2)], S(9)), ...cells(c, w, [g.p(8.2, 10.95)], S(7)), ...cells([c[0], c[2]], w, [g.p(11.7, 13.45), g.p(14.2, 15.75)], S(4)), at(m, w, g.p(11.4, 13.5), SASH(3, 1, {edge: 0.3})), at(m, w, g.p(13.9, 15.75), SASH(3, 1, {edge: 0.3})), at(D, 1.36, [2.6, 4.95], DOOR()), at(D, 1.36, [5.2, 7.05], S(5)), ...cells([c[0], c[1]], 1.3, [[0.75, 2.1]], SASH(5, 4, {edge: 0.08, bar: 0.03})), at(D, 1.5, [0.12, 2.05], DOOR())],
      shell: {ridge: 19.0, eaves: top - 0.05, run: 3.5, depth: 17.8}, cornice: {y: [y, g.y(17.05), top], proj: 0.5},
      extra: (t, f) => {
        // the lijst's tails between the windows, and the bell that rises out of its middle
        for (const s of [0.28, 2.5, 4.9, L - 0.28]) { slab(t, f.f, s, y - 0.3, 0.44, 0.5, 0.18, C.stone, 0); lumps(t, f.f, s, y - 0.3, 0.1, [[0, 0, 0.2, 1, 0.9, 0.7]], C.stone); slab(t, f.f, s, y + 0.2, 0.36, 0.75, 0.3, C.stone, 0); } lumps(t, f.f, m, y - 0.05, 0.12, [[0, 0, 0.26, 1.1, 1, 0.5], [-0.4, 0.12, 0.18, 1.4, 0.8, 0.5], [0.4, 0.12, 0.18, 1.4, 0.8, 0.5]], C.stone);
        const H: P2[] = [[2.15, 0], [1.95, 0.12], [1.62, 0.34], [1.36, 0.68], [1.18, 1.1], [1.06, 1.55], [0.98, 1.95]], bell: P2[] = [...H, ...H.slice().reverse().map(([x, v]): P2 => [-x, v])];
        poly(t, f.f, m, top, bell, 0.62, C.stone, -0.3); for (const e of [-1, 1] as const) { const band: P2[] = [...H, ...H.slice().reverse().map(([x, v], i): P2 => [x - 0.2, v + (i === H.length - 1 ? 0 : 0.02)])].map(([x, v]): P2 => [e * x, v]); poly(t, f.f, m, top, e > 0 ? band : band.reverse(), 0.12, C.stone, 0.32); volute(t, f.f, m + e * 1.85, top + 0.26, 0.2, e, C.stone, {out: 0.32, d: 0.12, back: 0.05}); }
        slab(t, f.f, m, top + 1.95, 2.3, 0.14, 0.85, C.stone, -0.38); slab(t, f.f, m, top + 2.09, 0.5, 0.35, 0.5, C.stone, -0.2); slab(t, f.f, m, top + 2.44, 0.72, 0.12, 0.66, C.stone, -0.28); lumps(t, f.f, m, top + 1.35, 0.32, [[0, 0, 0.24, 1.2, 1.1, 0.5], [-0.45, 0.05, 0.17, 1.2, 1, 0.5], [0.45, 0.05, 0.17, 1.2, 1, 0.5]], C.stone); drawHoistBeam(t, f, m, top + 0.55, {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.32, hook: {}});
        for (const s of [0.42, L - 0.42]) { slab(t, f.f, s, top, 0.6, 0.55, 0.6, C.stone, -0.25); slab(t, f.f, s, top + 0.55, 0.78, 0.14, 0.78, C.stone, -0.34); }
        sills(t, f, [c[0], c[2]], w, [8.2, 11.7, 14.2], C.frame); sills(t, f, [m], w, [8.2, 11.4, 13.9], C.frame); sills(t, f, c.slice(0, 2), w, [3.2], C.frame); doorcase(t, f, D, 2.5, 7.25, 0.98); slab(t, f.f, D, 4.98, 1.5, 0.2, 0.1, C.stone, 0); longBand(t, f, 0, 4.85, 2.35, 2.5, 0.1, C.hard); stoop(t, f.f, {t0: 4.75, t1: L - 0.03, top: 2.5, depth: 1.5, flights: [{t: 4.75, dir: -1, n: 13}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
