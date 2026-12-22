import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {crest, volute} from './canal-gables';
import {balustradeRun, cartouche, lumps, oculus, stoop} from './canal-front-kit';
import {canalRow, photoGrid, sweptEdge, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-607-615-footprints.json';

/**
 * Herengracht 607 to 615, seen from the canal left to right: a small red bell gable, the two houses of 609 and 611 under one carved attic, a
 * yellow-brown rebuilding of the last century and the great pediment of 615. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000015, 000016 and 000633 to 000635), raised 0.5 m to the pavement; 615 off the picture from over the
 * canal of 6 February 2023 (002958_pano_0001_000161); basements, doors and stoops off the street cars of early 2023.
 */
const C = {brown: 'brick', red: 'ochre', yellow: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), FD = {frame: C.frame, dark: C.dark}, DF = {frame: C.dark}, E = {edge: 0.1};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-163', g = photoGrid(0, 0.5), h = photoGrid(0, 0);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.16, 0.12, 0.1, col, 0); };
const mirror = (pts: [number, number][]) => [...pts, ...[...pts].reverse().map(([x, y]): [number, number] => [-x, y])];
/** the attic that 609 and 611 share: a stone parapet on the lijst, open over some bays, small palmettes standing on its piers */
const attic = (t: BuildingTools, f: FR, a: number, z: number, open: [number, number][], piers: number[]) => {
  const y = g.y(17.05); let from = a; for (const [p, q] of [...open, [z, z] as [number, number]]) { slab(t, f.f, (from + p) / 2, y, p - from, 1.5, 0.3, C.stone, -0.05); if (q > p) { slab(t, f.f, (p + q) / 2, y, q - p, 0.3, 0.3, C.stone, -0.05); balustradeRun(t, f.f, p, q, y + 0.3, {h: 1.05, col: C.stone, out: 0.2, bays: 1, pitch: 0.3}); } from = q; }
  longBand(t, f, a, z, y + 1.42, y + 1.6, 0.36, C.stone); for (const s of piers) { slab(t, f.f, s, y, 0.75, 1.42, 0.1, C.stone, 0.25); slab(t, f.f, s, y + 1.6, 0.8, 0.12, 0.5, C.stone, -0.08); crest(t, f.f, s, y + 1.72, 0.6, 'palmette', C.stone, 0.05); }
};

export function buildHerengracht607615(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 607: narrow red bell gable, side lights that follow its sweep, scrolls round the loft light, a flat white lid
    const c = [0.95, 2.78, 4.85], m = 2.78, L = 6.01, neck: [number, number][] = [[2.75, 12.5], [2.4, 12.85], [2.02, 13.4], [1.7, 14.0], [1.45, 14.6], [1.25, 15.2], [1.14, 15.9], [1.1, 16.6]].map(([x, y]) => [x, g.y(y)]);
    const slant = (t: BuildingTools, f: FR, e: number) => { const q = (k: number, out: number, col: Col, d: number) => poly(t, f.f, m + e * 1.72, g.y(12.45), ([[-0.42 + k, k], [0.68 - 2.2 * k, k], [0.3 - k, 0.62], [-0.42 + k, 1.45 - 2.6 * k]] as [number, number][]).map(([x, y]) => [e * x, y]), d, col, out); q(0, 0, C.frame, 0.06); q(0.1, 0.06, C.dark, 0.04); };
    houses.push({k: 0, tag, at: line([-0.58, 8.58], [5.18, 6.86]), wall: C.red, pui: [g.y(1.55), C.hard],
      wins: [...cells(c, 1.5, [g.p(6.3, 9.1)], SASH(2, 3, E)), ...cells(c.slice(1), 1.42, [g.p(2.15, 5.5)], SASH(2, 3, E)), at(m, 1.45, g.p(9.35, 11.65), SASH(2, 2, E)), ...cells([1.0, 4.65], 0.9, [g.p(10.1, 11.55)], SASH(2, 2, E)), at(0.95, 1.12, g.p(1.6, 3.95), DOOR()), at(0.95, 1.12, g.p(4.1, 5.5), SASH(1, 1, E)), ...cells(c.slice(1), 1.3, [[0.5, 1.95]], SASH(2, 2))],
      shell: {ridge: 16.6, depth: 24}, gable: {axis: m, neckHalf: 1.1, shoulderY: g.y(12.4), footY: g.y(12.2), clawTopY: g.y(16), corniceY: g.y(16.5), corniceH: 0.15, corniceHalf: 1.25, apexY: g.y(16.8), crown: 'segment', step: {swept: true, coping: 0.06, steps: neck}},
      extra: (t, f) => {
        for (const e of [-1, 1]) slant(t, f, e); faceWindow(t, f, m, g.y(12.4), 1.5, 1.42, 0, FD); slab(t, f.f, m, g.y(12.5), 0.05, 1.25, 0.04, C.frame, 0.12); slab(t, f.f, m, g.y(12.05), 1.15, 0.26, 0.05, C.stone, 0); sweptEdge(t, f, m, neck, C.red);
        faceWindow(t, f, m, g.y(14.7), 0.85, 0.95, 0, FD); for (const e of [-1, 1] as const) { slab(t, f.f, m + e * 0.62, g.y(14.6), 0.18, 1.35, 0.07, C.stone, 0); volute(t, f.f, m + e * 0.45, g.y(16.0), 0.2, e, C.stone, {out: 0.02, d: 0.08, back: 0.05}); } slab(t, f.f, m, g.y(16.6), 2.5, 0.2, 0.7, C.stone, -0.5); poly(t, f.f, m, g.y(16.8), [[1.35, 0], [0.7, 0.28], [0, 0.36], [-0.7, 0.28], [-1.35, 0]], 0.75, C.stone, -0.5); drawHoistBeam(t, f, m, g.y(16.25), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}});
        for (const e of [-1, 1]) slab(t, f.f, 0.95 + e * 0.7, g.y(1.55), 0.18, 4.1, 0.1, C.stone, 0); slab(t, f.f, 0.95, g.y(5.6), 1.75, 0.22, 0.24, C.stone, 0); longBand(t, f, 1.75, L, g.y(1.45), g.y(1.6), 0.1, C.hard); stoop(t, f.f, {t0: 0.15, t1: 1.75, top: g.y(1.5), depth: 1.3, flights: [{t: 1.75, dir: 1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 609: four broad bays, the stone door bay in the second, half of the shared attic with its great carved clock-like crest
    const c = [1.9, 4.6, 7.27, 9.95], D = 4.6, L = 11.45, m = 8.75, w = 1.56, K = (r: number) => SASH(2, r, {frame: C.dark, edge: 0.07});
    houses.push({k: 1, tag, at: line([5.18, 6.86], [16.13, 3.51]), wall: C.brown, pui: [g.y(2.05), C.hard],
      wins: [...cells(c.filter(s => s !== D), w, [g.p(2.8, 6.7)], SASH(2, 3, E)), ...cells(c, w, [g.p(8.1, 11.15)], SASH(2, 3, E)), ...cells(c, w, [g.p(12.45, 14.4)], SASH(2, 2, E)), at(D, 1.22, g.p(2.15, 4.8), DOOR()), at(D, 1.22, g.p(5.0, 6.7), SASH(1, 1, DF)), ...cells(c.slice(2), 1.45, [[0.6, 2.25]], K(1), 0.12), at(D, 1.35, [0.12, 1.95], DOOR())],
      shell: {ridge: 19.4, eaves: g.y(17.0), run: 3, depth: 27}, cornice: {y: [g.y(15.3), g.y(16.6), g.y(17.05)], proj: 0.55, dentils: 0.72},
      extra: (t, f) => {
        attic(t, f, 0, L, [[3.85, 5.5]], [0.45, 3.4, 5.95, 11.05]); sills(t, f, c, w, [8.1, 12.45].map(g.y), C.stone); longBand(t, f, 0, D - 1.6, g.y(1.92), g.y(2.1), 0.1, C.hard); longBand(t, f, D + 1.6, L, g.y(1.92), g.y(2.1), 0.1, C.hard);
        // the crest: a carved field with two round lights, scrolls down its sides, a leaf on top
        const q = g.y(17.4); poly(t, f.f, m, q, mirror([[2.0, 0], [1.9, 0.35], [1.6, 0.6], [1.62, 1.2], [1.3, 1.75], [0.95, 2.25], [0.55, 2.55], [0.45, 2.9]]), 0.4, C.stone, 0.12); for (const e of [-1, 1] as const) { oculus(t, f.f, m + e * 0.68, q + 1.25, 0.4, {ring: C.stone, frame: C.frame, glass: C.dark, out: 0.52}); volute(t, f.f, m + e * 1.6, q + 0.4, 0.32, e, C.stone, {out: 0.5, d: 0.1, back: 0.05}); volute(t, f.f, m + e * 0.95, q + 2.05, 0.28, e, C.stone, {out: 0.5, d: 0.1, back: 0.05}); lumps(t, f.f, m + e * 1.45, q + 1.25, 0.5, [[0, 0, 0.17, 0.8, 2, 0.7]], C.stone); lumps(t, f.f, m + e * 0.7, q + 0.45, 0.52, [[0, 0, 0.15, 2.2, 0.8, 0.7]], C.stone); } crest(t, f.f, m, q + 2.8, 0.6, 'palmette', C.stone, 0.35); cartouche(t, f.f, m, q + 0.35, 0.7, 0.6, C.stone, 0.53);
        // the door bay
        for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.98, g.y(2.05), 0.5, 4.9, 0.16, C.stone, 0); slab(t, f.f, D + e * 0.98, g.y(6.4), 0.3, 0.55, 0.32, C.stone, 0); } slab(t, f.f, D, g.y(6.78), 1.46, 0.16, 0.14, C.stone, 0); slab(t, f.f, D, g.y(6.95), 2.6, 0.2, 0.34, C.stone, 0); slab(t, f.f, D, g.y(7.15), 2.95, 0.17, 0.55, C.stone, 0);
        stoop(t, f.f, {t0: D - 1.55, t1: D + 1.4, top: g.y(2.0), depth: 1.5, flights: [{t: D - 1.55, dir: -1, n: 10}], stone: C.hard, rail: C.iron}); for (const e of [6.15, 7.27, 8.6, 9.95, 11.3]) slab(t, f.f, e, 0, 0.09, 1.25, 0.09, C.iron, 1.2); for (let k = 0; k < 34; k++) slab(t, f.f, 6.2 + k * 0.155, 0.1, 0.03, 0.95, 0.03, C.iron, 1.23); for (const y of [0.15, 1.0]) slab(t, f.f, 8.72, y, 5.2, 0.05, 0.05, C.iron, 1.22);
      }});
  }
  { // ---- 611: the other two bays of the same house, small panes, two doors at the street
    const c = [0.88, 3.62], L = 6.3, w = 1.46;
    houses.push({k: 2, tag, at: line([16.13, 3.51], [22.16, 1.68]), wall: C.brown, pui: [g.y(2.05), C.hard],
      wins: [...cells(c, w, [g.p(2.7, 6.4)], SASH(3, 5, E)), ...cells(c, w, [g.p(8.0, 11.0)], SASH(2, 3, E)), ...cells(c, w, [g.p(12.25, 14.15)], SASH(2, 2, E)), at(1.0, 1.1, [0.15, 2.2], DOOR()), at(3.62, 1.35, [0.65, 2.2], SASH(4, 3))],
      shell: {ridge: 19.4, eaves: g.y(17.0), run: 3, depth: 27.4}, cornice: {y: [g.y(15.3), g.y(16.6), g.y(17.05)], proj: 0.55, dentils: 0.72},
      extra: (t, f) => { attic(t, f, 0, L, [[0.35, 2.3]], [2.85, 5.75]); sills(t, f, c, w, [8.0, 12.25].map(g.y), C.stone); longBand(t, f, 0, L, g.y(1.92), g.y(2.1), 0.1, C.hard); slab(t, f.f, 5.5, 0.2, 0.09, g.y(14.6), 0.1, C.hard, 0); }});
  }
  { // ---- 613: yellow-brown brick, windows with a row of small lights at their heads, a loggia storey behind a white rail, a tiled roof with a hoist dormer
    const c = [0.98, 2.88, 4.78], L = 6.0, w = 1.42, heads = (y: number, z: number) => [...cells(c, w, [[g.y(y), g.y(z) - 1.02]], SASH(1, 1, E)), ...cells(c, w, [[g.y(z) - 0.92, g.y(z)]], SASH(5, 1, E))];
    houses.push({k: 3, tag, at: line([22.16, 1.68], [27.89, -0.12]), wall: C.yellow, pui: [g.y(2.5), C.hard],
      wins: [...heads(2.65, 4.9), ...heads(6.05, 8.35), ...heads(9.5, 11.7), ...cells(c, 1.45, [g.p(12.6, 13.65)], SASH(3, 1, E)), ...cells(c.slice(0, 2), 1.4, [[0.65, 1.3], [1.45, 2.5]], SASH(5, 1)), at(c[2], 0.95, [0.12, 2.5], DOOR())],
      shell: {ridge: g.y(16.0), eaves: g.y(14.6), run: 2.2, depth: 21}, cornice: {y: [g.y(13.75), g.y(14.1), g.y(14.55)], proj: 0.6},
      extra: (t, f) => {
        for (const s of c) for (const [y, z] of [[2.65, 4.9], [6.05, 8.35], [9.5, 11.7]]) { for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.05), g.y(y), 0.1, z - y, 0.06, C.frame, 0); slab(t, f.f, s, g.y(y) - 0.12, w + 0.3, 0.11, 0.12, C.frame, 0); slab(t, f.f, s, g.y(z), w + 0.2, 0.1, 0.07, C.frame, 0); }
        slab(t, f.f, L / 2, g.y(12.2), L - 0.1, 0.12, 0.42, C.stone, 0); balustradeRun(t, f.f, 0.08, L - 0.08, g.y(12.32), {h: 0.5, col: C.stone, out: 0.36, bays: 3, pitch: 0.2}); for (const s of [0.12, 1.93, 3.83, L - 0.12]) slab(t, f.f, s, g.y(12.32), 0.2, 1.43, 0.12, C.stone, 0);
        slab(t, f.f, 2.7, g.y(14.55), 0.9, 1.25, 1.6, C.stone, -1.55); faceWindow(t, f, 2.7, g.y(14.65), 0.55, 0.85, 0.05, FD); poly(t, f.f, 2.7, g.y(15.8), [[0.55, 0], [0.1, 0.45], [-0.1, 0.45], [-0.55, 0]], 1.7, C.stone, -1.5); drawHoistBeam(t, f, 2.7, g.y(16.0), {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.2, hook: {}});
        longBand(t, f, 0, L, g.y(2.38), g.y(2.55), 0.14, C.hard); slab(t, f.f, 4.78, 0, 1.5, 0.12, 0.4, C.hard, 0);
      }});
  }
  { // ---- 615: the left part of a wide front under one great pediment, ground storey of hardstone, two doors between carved consoles
    const c = [1.35, 4.35, 7.25, 9.72], D = 4.35, D2 = 9.65, m = 7.25, L = 10.58, w = 1.5, lid = h.y(17.15), W = SASH(2, 2, E);
    houses.push({k: 4, tag, at: line([27.89, -0.12], [38.02, -3.17]), wall: C.brown, pui: [4.75, C.stone],
      wins: [...cells(c, w, [h.p(5.0, 8.45), h.p(9.95, 12.45), h.p(13.45, 15.3)], W), ...cells([1.35, 7.25], 1.4, [[1.6, 3.55]], SASH(2, 2, E)), ...cells([D, D2], 1.35, [[0.35, 3.2]], DOOR(), 0), ...cells([D, D2], 1.35, [[3.32, 4.05]], SASH(3, 1), 0.2)],
      shell: {ridge: 20.6, eaves: h.y(17.3), run: 4, depth: 24}, cornice: {y: [h.y(15.9), h.y(16.95), h.y(17.2)], proj: 0.55, dentils: 1.3},
      extra: (t, f) => {
        const half = 5.1, top = 20.0, r = Math.min(L, m + half); // the pediment runs on over 617; here it stops at the party wall
        const y = (s: number) => lid + (top - 0.45 - lid) * (1 - Math.abs(s - m) / half); poly(t, f.f, 0, 0, [[m - half, lid], [r, lid], [r, y(r)], [m, y(m)]], 0.3, C.stone, -0.25);
        poly(t, f.f, 0, 0, [[m - half - 0.15, lid + 0.05], [m, y(m)], [r, y(r)], [r, y(r) + 0.42], [m, y(m) + 0.45], [m - half - 0.15, lid + 0.4]], 0.75, C.stone, -0.25); for (const s of [3.0, 4.0, 5.0, 6.0, 8.4, 9.4]) slab(t, f.f, s, y(s) - 0.32, 0.26, 0.3, 0.3, C.stone, 0.02); lumps(t, f.f, m, 18.35, 0.06, [[0, 0, 0.35, 0.8, 1.1, 0.4], [-0.55, 0, 0.2, 1.4, 0.8, 0.5], [0.55, 0, 0.2, 1.4, 0.8, 0.5]], C.stone);
        sills(t, f, c, w, [5.0, 9.95, 13.45].map(h.y), C.stone); slab(t, f.f, 0.98, h.y(17.2), 0.9, 1.9, 1.3, C.brown, -2.2);
        for (const s of [D, D2]) { for (const e of [-1, 1]) if (s + e * 1.25 < L) { slab(t, f.f, s + e * 1.02, 0.3, 0.42, 4.1, 0.14, C.stone, 0); slab(t, f.f, s + e * 1.2, 4.05, 0.3, 0.55, 0.32, C.stone, 0); } const z = Math.min(L, s + 1.6); longBand(t, f, s - 1.6, z, 4.45, 4.62, 0.36, C.stone); longBand(t, f, s - 1.7, z, 4.62, 4.8, 0.52, C.stone); slab(t, f.f, s, 0, 1.7, 0.33, 0.5, C.hard, 0); } longBand(t, f, 0, D - 1.7, 4.55, 4.78, 0.12, C.stone); longBand(t, f, D + 1.6, D2 - 1.7, 4.55, 4.78, 0.12, C.stone);
        for (const s of [2.4, 5.65, 9.0]) { slab(t, f.f, s, 0, 0.32, 1.1, 0.32, C.hard, 1.15); } for (let k = 0; k < 8; k++) slab(t, f.f, 5.95 + k * 0.4, 0.62 + 0.05 * Math.abs(k - 3.5), 0.42, 0.05, 0.05, C.iron, 1.28);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
