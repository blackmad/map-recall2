import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {crest, volute} from './canal-gables';
import {lumps, stoop} from './canal-front-kit';
import {canalRow, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-406-416-footprints.json';

/**
 * Keizersgracht 416 down to 406, seen from the canal left to right: black twins under one carved lijst and an open balustrade, two rich fronts
 * of the 1880s and two narrow brick ones. Places and heights off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000160 to
 * 000163), heights raised 0.6 m to the pavement; doors, stoops and stone feet off the street cars of 2018 to 2023.
 */
const C = {black: 'bronze', brick: 'brick', brown: 'ochre', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', oak: 'red'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), E = {edge: 0.12}, FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-94', up = 0.6, arc = (q: number, h = q, n = 12) => Array.from({length: n + 1}, (_, i): [number, number] => [q * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
/** a carved keystone: a block, a wider cap */
const key = (t: BuildingTools, f: FR, s: number, y: number, w = 0.2, h = 0.4) => { slab(t, f.f, s, y, w, h, 0.09, C.stone, 0); slab(t, f.f, s, y + h, w + 0.1, 0.07, 0.13, C.stone, 0); };

export function buildKeizersgracht406416(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], g = photoGrid(0, up);
  // ---- 416 and 414: black twins, white sashes, one lijst on carved consoles, a parapet with crossed lattices over the bays
  for (const [k, A, Z, c, doorAt] of [[0, [10.63, 5.59], [11.16, -2.9], [1.72, 4.3, 6.85], 2], [1, [11.16, -2.9], [11.68, -11.26], [1.6, 4.13, 6.7], 0]] as const) {
    const w = 1.42, cols = [...c], win = cols.filter((_, i) => i !== doorAt), D = cols[doorAt], dw = k ? 1.5 : 1.25, at0 = line([...A], [...Z]), L = at0.L;
    houses.push({k, tag, at: at0, wall: C.black, pui: [1.15, C.hard],
      wins: [...cells(win, w, [g.p(0.62, 3.85)], SASH(2, 2, E)), ...cells(cols, w, [g.p(4.95, 7.6)], SASH(2, 2, E)), ...cells(cols, w, [g.p(8.55, 10.45), g.p(11.4, 13.0)], SASH(2, 2, E)), ...(k ? cells([D - 0.38, D + 0.38], 0.7, [[1.05, 3.05]], DOOR()) : [at(D, dw, [1.05, 3.05], DOOR())]), at(D, dw, [3.15, 4.45], SASH(k ? 2 : 1, 1, E)), ...cells(win, 1.25, [[0.15, 0.95]], SASH(6, 1))],
      shell: {ridge: 17.0, eaves: g.y(15.2), run: 4, depth: 17 + k}, cornice: {y: [g.y(13.7), g.y(14.85), g.y(15.2)], proj: 0.6},
      extra: (t, f) => {
        for (const y of [4.75, 8.35, 11.22]) for (const s of cols) slab(t, f.f, s, g.y(y), w + 0.2, 0.13, 0.12, C.stone, 0); longBand(t, f, 0, L, 1.02, 1.18, 0.1, C.hard);
        const posts = [0.22, (c[0] + c[1]) / 2, (c[1] + c[2]) / 2, L - 0.22];
        for (const s of posts) { slab(t, f.f, s, g.y(13.75), 0.4, 1.1, 0.3, C.stone, 0); slab(t, f.f, s, g.y(14.4), 0.46, 0.5, 0.48, C.stone, 0); lumps(t, f.f, s, g.y(13.68), 0.08, [[0, 0, 0.15, 1, 1.3, 1], [0, -0.22, 0.1]], C.stone); }
        // the parapet: a rail over and under, piers, and between them two crossed diamonds with the sky behind
        longBand(t, f, 0, L, g.y(15.2), g.y(15.95), 0.12, C.stone); longBand(t, f, 0, L, g.y(16.5), g.y(16.95), 0.12, C.stone); longBand(t, f, 0, L, g.y(16.9), g.y(17.05), 0.24, C.stone); let from = 0;
        for (const s of [...cols, L + 0.75]) { const z = s - 0.75; if (z - from > 0.05) longBand(t, f, from, Math.min(z, L), g.y(15.9), g.y(16.55), 0.12, C.stone); from = s + 0.75; }
        for (const s of cols) { for (const e of [-0.375, 0.375]) for (const d of [-1, 1]) poly(t, f.f, s + e, g.y(16.22), [[-0.37, -d * 0.31 - 0.05], [0.37, d * 0.31 - 0.05], [0.37, d * 0.31 + 0.05], [-0.37, -d * 0.31 + 0.05]], d > 0 ? 0.08 : 0.06, C.stone, 0.02); } for (const s of posts) slab(t, f.f, s, g.y(15.2), 0.42, 1.8, 0.2, C.stone, 0);
        lumps(t, f.f, cols[1], g.y(15.35), 0.2, [[0, 0, 0.22, 1, 1, 1], [0, 0.2, 0.15]], C.stone); if (!k) { slab(t, f.f, D, 3.0, dw + 0.1, 0.14, 0.05, C.stone, -0.05); }
        stoop(t, f.f, {t0: D - 0.95, t1: D + 0.95, top: 0.95, depth: 1.2, flights: k ? [{t: D + 0.95, dir: 1, n: 5}] : [{t: D - 0.95, dir: -1, n: 5}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 412: bays under flat carved arches, bands of stone through the brick, a rich lijst, a dark mansard with a round-headed dormer; an oak door
    const c = [1.05, 2.76, 4.5], L = 5.7, m = 2.85, w = 1.12, K = SASH(1, 2, {frame: C.stone, edge: 0.07});
    houses.push({k: 2, tag, at: line([11.68, -11.26], [12.08, -16.95]), wall: C.brick, pui: [1.3, C.hard],
      wins: [...cells(c.slice(1), w, [g.p(1.0, 3.9)], K, 0.12), ...cells(c, w, [g.p(5.15, 7.6), ], K, 0.12), ...cells(c, w, [g.p(9.05, 11.3)], K), at(c[0], w, [0.75, 2.75], DOOR(undefined)), at(c[0], w, g.p(2.8, 3.9), SASH(1, 1, {frame: C.stone}), {head: {spring: g.y(3.78), segmental: true}}), ...cells(c.slice(1), 1.0, [[0.25, 0.85]], SASH(4, 1))],
      shell: {ridge: g.y(14.95), eaves: g.y(13.1), run: 0.75, hip: {left: 0.7, right: 0.7}, depth: 14.4}, cornice: {y: [g.y(11.8), g.y(12.75), g.y(13.1)], proj: 0.5, dentils: 0.24, consoles: [0.2, 1.9, 3.63, 5.5]},
      extra: (t, f) => {
        slab(t, f.f, c[0], 0.84, 0.9, 1.82, 0.05, C.oak, -0.18); poly(t, f.f, c[0], 1.75, [...arc(0.24, 0.6), [-0.24, -0.5], [0.24, -0.5]], 0.04, C.dark, -0.13); slab(t, f.f, c[0], 2.75, 1.3, 0.62, 0.1, C.stone, 0);
        for (const y of [3.95, 7.65]) for (const s of c) { poly(t, f.f, s, g.y(y) - 0.12, [[0.6, 0], [0.78, 0.4], [0.4, 0.58], [-0.4, 0.58], [-0.78, 0.4], [-0.6, 0], [-0.3, 0.13], [0.3, 0.13]], 0.06, C.stone, 0); key(t, f, s, g.y(y), 0.26, 0.45); }
        for (const y of [4.75, 8.7]) for (const s of c) { slab(t, f.f, s, g.y(y), w + 0.3, 0.22, 0.14, C.stone, 0); for (const e of [-0.5, 0.5]) slab(t, f.f, s + e, g.y(y) - 0.2, 0.18, 0.2, 0.1, C.stone, 0); }
        const gap: [number, number][] = [[0, 0.4], [1.72, 2.1], [3.42, 3.84], [5.16, L]]; for (const y of [3.1, 5.95, 6.95, 9.95]) for (const [p, q] of gap) longBand(t, f, p, q, g.y(y), g.y(y + 0.2), 0.04, C.stone); longBand(t, f, 1.72, L, 1.22, 1.38, 0.1, C.hard); longBand(t, f, 0, 0.38, 1.22, 1.38, 0.1, C.hard);
        slab(t, f.f, m, g.y(13.1), 1.6, 1.75, 1.7, C.stone, -1.62); faceWindow(t, f, m, g.y(13.2), 1.05, 0.85, 0.08, FD); for (const e of [-1, 1] as const) volute(t, f.f, m + e * 0.92, g.y(13.32), 0.2, e, C.stone, {out: 0.05, d: 0.08, back: 0.1}); slab(t, f.f, m, g.y(14.85), 2.0, 0.16, 1.95, C.stone, -1.7); poly(t, f.f, m, g.y(15.0), arc(0.98, 0.62), 1.7, C.stone, -1.6); slab(t, f.f, m, g.y(15.3), 0.24, 1.0, 0.4, C.stone, 0.02); drawHoistBeam(t, f, m, g.y(16.1), {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.1, hook: {}});
      }});
  }
  { // ---- 410: a hardstone foot, tall windows under carved half rounds, blocks of stone, a latticed parapet and behind it a small gable with scrolls
    const c = [1.25, 2.98, 4.72], L = 5.89, m = 2.98, w = 1.16, K = SASH(2, 2, {frame: C.stone, edge: 0.07}), top = g.y(5.75), up1: [number, number][] = [[1.95, 14.05], [1.9, 14.45], [1.62, 14.5], [1.5, 14.9], [1.25, 15.3], [1.1, 15.4], [1.1, 16.05], [1.02, 16.05], [1.02, 16.55]];
    houses.push({k: 3, tag, at: line([12.08, -16.95], [12.5, -22.82]), wall: C.brick, pui: [g.y(2.85), C.hard],
      wins: [...cells(c.slice(0, 2), 1.1, [[0.7, 2.75]], SASH(1, 2, {frame: C.stone})), at(c[2], 1.05, [0.2, 2.75], DOOR()), ...cells(c, w, [[g.y(2.98), top]], SASH(1, 2, {frame: C.stone, edge: 0.07})), ...cells(c, w, [g.p(7.2, 9.35), g.p(10.6, 12.55)], K)],
      shell: {ridge: 17.2, eaves: g.y(13.15), run: 4.5, depth: 14.2}, cornice: {y: [g.y(12.85), g.y(12.95), g.y(13.15)], proj: 0.3},
      extra: (t, f) => {
        for (const s of c) { poly(t, f.f, s, top, arc(0.72, 0.8), 0.07, C.stone, 0); poly(t, f.f, s, top + 0.06, arc(0.56, 0.6), 0.05, C.hard, 0.07); lumps(t, f.f, s, top + 0.28, 0.08, [[0, 0, 0.14, 1, 1.3, 0.5], [0.24, -0.06, 0.12, 1.2, 1, 0.5], [-0.24, -0.06, 0.12, 1.2, 1, 0.5]], C.stone); key(t, f, s, top + 0.72, 0.2, 0.36); key(t, f, s, g.y(9.4), 0.2, 0.22); key(t, f, s, g.y(12.6), 0.2, 0.2); slab(t, f.f, s, top - 0.1, w + 0.24, 0.12, 0.1, C.stone, 0); }
        longBand(t, f, 0, L, g.y(2.42), g.y(2.62), 0.12, C.hard); longBand(t, f, 0, L, g.y(2.62), g.y(2.85), 0.34, C.hard); for (const y of [7.02, 10.42]) longBand(t, f, 0.4, L - 0.4, g.y(y), g.y(y + 0.16), 0.1, C.stone);
        for (const y of [3.1, 4.7, 6.0, 7.2, 8.6, 9.6, 10.9, 11.9]) for (const s of [0.32, 2.12, 3.85, L - 0.32]) slab(t, f.f, s, g.y(y), y < 7 ? 0.5 : s < 1 || s > 5 ? 0.6 : 0.5, 0.2, 0.05, C.stone, 0);
        // the parapet: a lattice between two rails
        longBand(t, f, 0, L, g.y(13.15), g.y(13.32), 0.16, C.stone); longBand(t, f, 0, L, g.y(13.92), g.y(14.12), 0.18, C.stone); for (const s of [0.14, L - 0.14]) slab(t, f.f, s, g.y(13.15), 0.28, 0.95, 0.16, C.stone, 0);
        const n = 11, p = (L - 0.5) / n; for (let i = 0; i < n; i++) for (const d of [-1, 1]) poly(t, f.f, 0.25 + p * (i + 0.5), g.y(13.62), [[-p / 2, -d * 0.31 - 0.04], [p / 2, d * 0.31 - 0.04], [p / 2, d * 0.31 + 0.04], [-p / 2, -d * 0.31 + 0.04]], d > 0 ? 0.08 : 0.06, C.stone, 0.02);
        // the gable, set back behind it
        const r = up1.map(([x, y]): [number, number] => [x, g.y(y)]); poly(t, f.f, m, 0, [[1.95, g.y(13.2)], ...r, ...[...r].reverse().map(([x, y]): [number, number] => [-x, y]), [-1.95, g.y(13.2)]], 0.45, C.brick, -0.9); slab(t, f.f, m, g.y(14.05), 1.3, 1.45, 0.1, C.stone, -0.45); slab(t, f.f, m, g.y(14.1), 1.0, 1.3, 0.05, C.dark, -0.35); slab(t, f.f, m, g.y(14.1), 0.07, 1.3, 0.04, C.stone, -0.3);
        for (const e of [-1, 1] as const) { volute(t, f.f, m + e * 1.58, g.y(14.62), 0.34, e, C.stone, {out: -0.4, d: 0.12, back: 0.1}); volute(t, f.f, m + e * 1.35, g.y(15.2), 0.2, e, C.stone, {out: -0.4, d: 0.12, back: 0.1}); crest(t, f.f, m + e * 1.75, g.y(14.95), 0.5, 'vase', C.stone, -0.5); } slab(t, f.f, m, g.y(15.55), 2.35, 0.16, 0.62, C.stone, -0.95); slab(t, f.f, m, g.y(16.05), 2.5, 0.2, 0.7, C.stone, -0.95); slab(t, f.f, m, g.y(16.5), 2.15, 0.14, 0.62, C.stone, -0.95); poly(t, f.f, m, g.y(16.64), arc(0.5, 0.42), 0.5, C.stone, -0.92); crest(t, f.f, m, g.y(17.0), 0.35, 'palmette', C.stone, -0.6); drawHoistBeam(t, f, m, g.y(16.25), {c: C.stone, hookC: C.dark, reach: 0.9, out: -0.3, hook: {}});
      }});
  }
  { // ---- 408: two bays with a carved keystone over every window, a plain lijst, a hardstone cellar storey
    const c = [1.0, 2.66], L = 3.78;
    houses.push({k: 4, tag, at: line([12.5, -22.82], [12.75, -26.59]), wall: C.brown, pui: [1.75, C.hard],
      wins: [...cells(c, 1.18, [g.p(1.3, 3.5), g.p(4.35, 6.1), g.p(6.95, 8.65)], SASH(1, 2, E)), ...cells(c, 1.18, [g.p(9.5, 10.8)], SASH(1, 2, E)), at(c[0], 1.1, [0.6, 1.5], SASH(5, 1)), at(c[1], 1.15, [0.12, 1.5], DOOR())],
      shell: {ridge: 13.9, eaves: g.y(12.65), run: 4, depth: 13.8}, cornice: {y: [g.y(11.4), g.y(12.25), g.y(12.65)], proj: 0.42},
      extra: (t, f) => { for (const y of [3.55, 6.15, 8.7, 10.85]) for (const s of c) key(t, f, s, g.y(y), 0.22, 0.3); longBand(t, f, 0, L, 1.6, 1.78, 0.12, C.hard); for (const s of [0.2, L - 0.2]) slab(t, f.f, s, g.y(11.6), 0.18, 0.6, 0.16, C.stone, 0); }});
  }
  { // ---- 406: the narrow one, round-shouldered windows, a panelled lijst, a flat dormer behind it
    const c = [0.95, 2.55], L = 3.68;
    houses.push({k: 5, tag, at: line([12.75, -26.59], [12.97, -30.26]), wall: C.brown,
      wins: [...cells(c, 1.02, [g.p(3.95, 5.7), g.p(6.35, 8.05), g.p(8.75, 10.05)], SASH(1, 2, E), 0.12), at(0.72, 0.85, [0.3, 2.55], DOOR()), at(0.72, 0.85, [2.65, 3.4], SASH(1, 1)), at(2.35, 1.4, [0.7, 3.4], SASH(1, 2, E))],
      shell: {ridge: 13.0, eaves: g.y(11.7), run: 4, depth: 13.4}, cornice: {y: [g.y(10.45), g.y(11.35), g.y(11.7)], proj: 0.4, consoles: [0.18, 3.5]},
      extra: (t, f) => { for (const s of [1.05, 2.63]) { ringSlab(t, f.f, s, g.y(10.98), 0.12, 0.16, 0.03, C.stone, 0.06, 8); slab(t, f.f, s, g.y(10.68), 1.35, 0.05, 0.03, C.stone, 0.06); slab(t, f.f, s, g.y(11.2), 1.35, 0.05, 0.03, C.stone, 0.06); } poly(t, f.f, 1.9, g.y(11.65), [[0.95, 0], [0.55, 0.6], [-0.55, 0.6], [-0.95, 0]], 1.0, C.hard, -1.3); slab(t, f.f, 0.72, 0, 1.2, 0.27, 0.45, C.hard, 0); for (const y of [4.15, 6.55, 8.95]) for (const s of c) slab(t, f.f, s, g.y(y), 1.0, 0.035, 0.03, C.iron, 0.02); }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
