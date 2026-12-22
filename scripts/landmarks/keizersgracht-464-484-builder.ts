import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, windowKinds} from './canal-monument-row-kit';
import {crest} from './canal-gables';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, lijst, photoGrid, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-464-484-footprints.json';

/**
 * Keizersgracht 484 down to 464, the even side up to the Leidsegracht, seen from the canal left to right, and 464's side on the
 * Leidsegracht. Read off TMX7316010203-001975_pano_0000_000135 to 000141 and 001974_pano_0000_001010 (boats, 22 January 2021, 16 to 24 m
 * off): grid `u`, a metre higher from 472 on, where the boat's published height dips (set on the 3DBAG roofs). Doors, cellars and shops
 * off the street cars right in front (2016 to 2025).
 */
const C = {
  brown: 'brick', black: 'bronze', plum: 'pink', render: 'greyBrick', cream: 'ochre', wood: 'red', hard: 'concrete',
  stone: 'stone', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'gold',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07}), FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const arc = (r: number, h: number, n = 14) => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
type F = Parameters<typeof longBand>[1];
/** crossed leads and a ring in the light over a door */
const wheel = (t: BuildingTools, f: F, s: number, y: number, r: number) => { ringSlab(t, f.f, s, y, r * 0.72, r * 0.86, 0.06, C.frame, -0.17); for (const a of [0, 1, 2, 3]) { const c = Math.cos(a * Math.PI / 4), n = Math.sin(a * Math.PI / 4), h = 0.02; poly(t, f.f, s, y, [[c * r + n * h, n * r - c * h], [c * r - n * h, n * r + c * h], [-c * r - n * h, -n * r + c * h], [-c * r + n * h, -n * r - c * h]], 0.05, C.frame, -0.17); } };

export function buildKeizersgracht464484(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  // ---- 484: brown brick, five storeys of cross-barred sashes, the high double lijst, the wheel light over a door on a carved stoop
  const c484 = [1.85, 3.9, 6.15];
  houses.push({k: 0, tag: 'w01-44', at: line([11.52, -7.47], [6.07, -12.66]), wall: C.brown, pui: [2.35, C.hard],
    wins: [...cells(c484, 1.38, [pair(6.95, 9.55), pair(10.35, 12.1), pair(12.95, 14.6), pair(15.2, 16.65)], SASH(2, 2)), ...cells(c484.slice(1), 1.45, [pair(2.5, 5.85)], SASH(1, 2)),
      at(1.85, 1.15, [1.8, 4.25], DOOR()), at(1.85, 1.15, [4.45, 5.75], SASH(1, 1)), at(1.0, 0.9, [0.1, 1.45], DOOR()), ...cells(c484.slice(1), 1.2, [pair(0.5, 1.8)], SHOP(2))],
    shell: {ridge: 19.4, eaves: 19.15, run: 3, rear: 14}, cornice: {y: [16.95, 18.5, 19.15], proj: 0.5},
    extra: (t, f) => {
      longBand(t, f, 0, f.len, 17.75, 17.95, 0.3, C.stone); longBand(t, f, 0, f.len, 2.2, 2.35, 0.08, C.hard); wheel(t, f, 1.85, 5.1, 0.55); anchors(t, f, [[0.75, 12.6], [2.85, 12.6], [5.05, 12.6], [7.1, 12.6], [2.85, 14.9], [5.05, 14.9], [7.1, 14.9]], C.iron);
      stoop(t, f.f, {t0: 0.15, t1: 2.75, top: 1.72, depth: 1.15, flights: [{t: 2.75, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
    }});
  // ---- 482: purple-black brick, wide sashes, the white attic with a great arch over its hoist door
  const c482 = [1.5, 3.78, 6.05];
  houses.push({k: 1, tag: 'w01-44', at: line([6.07, -12.66], [0.67, -17.73]), wall: C.black, pui: [2.1, C.hard],
    wins: [...cells(c482, 1.4, [pair(2.25, 5.8), pair(6.95, 9.25), pair(10.1, 12.1), pair(13.0, 14.6)], SASH(1, 2)), ...cells(c482.slice(0, 2), 1.2, [pair(0.5, 1.5)], SHOP(2)), at(6.05, 1.25, [0.1, 1.55], DOOR())],
    shell: {ridge: 17.9, eaves: 17.5, run: 3, rear: 14}, cornice: {y: [15.3, 17.1, 17.5], proj: 0.4},
    extra: (t, f) => {
      const s = 4.0; longBand(t, f, 0, f.len, 1.85, 2.1, 0.1, C.hard); longBand(t, f, 0, f.len, 15.95, 16.05, 0.12, C.stone); anchors(t, f, [0.35, 2.65, 4.9, 7.05].flatMap(x => [[x, 6.35], [x, 9.75], [x, 12.55]] as [number, number][]), C.iron);
      slab(t, f.f, s, 15.45, 2.1, 0.75, 0.3, C.stone, 0); poly(t, f.f, s, 16.2, arc(1.55, 2.0), 0.5, C.stone, -0.2); poly(t, f.f, s, 16.2, [...arc(1.62, 2.18), ...arc(1.4, 1.92).reverse()], 0.5, C.stone, 0);
      slab(t, f.f, s, 15.55, 1.35, 0.75, 0.04, C.dark, 0.3); poly(t, f.f, s, 16.3, arc(0.675, 0.68), 0.04, C.dark, 0.3); drawHoistBeam(t, f, s, 18.05, {c: C.stone, hookC: C.dark, reach: 1.2, out: 0.1, hook: {}});
      for (const x of [0.4, f.len - 0.4]) crest(t, f.f, x, 17.45, 0.75, 'vase', C.stone, 0.1);
    }});
  // ---- 480: grey render, a crowstep gable with a little pediment, the red-brown wooden oriel over two storeys
  const c480 = [0.95, 2.5, 3.98], steps: [number, number][] = [[2.42, 15.2], [2.0, 15.9], [1.55, 16.55], [1.1, 17.25], [0.65, 18.05]];
  houses.push({k: 2, tag: 'w01-44', at: line([0.67, -17.73], [-2.93, -21.12]), wall: C.render, pui: [3.35, C.hard],
    wins: [...cells(c480, 1.1, [pair(7.3, 9.6), pair(10.65, 12.1)], SASH(2, 2)), ...cells([0.95, 3.98], 1.08, [pair(3.5, 6.15)], SASH(1, 2)), at(0.95, 0.95, [0.1, 2.5], DOOR(2.05)), at(2.5, 1.05, [0.75, 2.4], SHOP(2)), at(3.98, 0.95, [0.75, 2.4], SHOP(2))],
    shell: {ridge: 17.6, rear: 13},
    gable: {axis: 2.5, neckHalf: 0.65, shoulderY: 15.2, footY: 12.9, clawTopY: 18, corniceY: 18, corniceH: 0.1, corniceHalf: 0.6, apexY: 18.6, crown: 'triangle', hoist: 16.6, step: {steps, lights: [{s: 2.5, w: 0.95, y: [13.35, 14.9]}]}},
    extra: (t, f) => {
      const s = 2.5; poly(t, f.f, s, 18.17, [[-0.85, 0], [0.85, 0], [0, 0.5]], 0.6, C.stone, -0.52); crest(t, f.f, s, 18.6, 0.45, 'palmette', C.stone, -0.2);
      for (const e of [-1, 1]) { slab(t, f.f, s + e * 1.45, 13.5, 0.62, 0.8, 0.05, C.render, 0); poly(t, f.f, s + e * 1.45, 14.3, arc(0.31, 0.3), 0.05, C.render, 0); }
      longBand(t, f, 0, f.len, 3.2, 3.38, 0.16, C.hard); for (const y of [12.25]) for (const x of c480) slab(t, f.f, x, y, 1.3, 0.16, 0.12, C.stone, 0);
      // the oriel: wooden foot, two tall panes, a hooded lid with a rail on it
      slab(t, f.f, s, 2.75, 1.55, 0.95, 0.62, C.wood, 0); slab(t, f.f, s, 3.7, 1.4, 2.75, 0.55, C.dark, 0); slab(t, f.f, s, 5.05, 1.5, 0.1, 0.62, C.frame, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.7, 3.7, 0.14, 2.75, 0.62, C.frame, 0); slab(t, f.f, s, 6.45, 1.65, 0.5, 0.7, C.wood, 0); slab(t, f.f, s, 6.95, 1.95, 0.16, 0.85, C.wood, 0); windowRail(t, f, s, 1.4, 7.12, 0.42, C.iron, {out: 0.6, bars: 6});
    }});
  // ---- 478 and 476: twin low fronts under one white lijst, blue-black with a carved white shop front, and plum over a grey plinth
  const twin = {y: [12.0, 13.15, 13.7] as [number, number, number], proj: 0.5};
  houses.push({k: 3, tag: 'w01-44', at: line([-2.93, -21.12], [-6.56, -24.53]), wall: C.black, pui: [4.1, C.stone],
    wins: [...cells([1.25, 3.42], 1.22, [pair(4.75, 6.9), pair(7.75, 9.4), pair(10.15, 11.65)], SASH(2, 2)), at(1.35, 2.1, [0.45, 2.35], SHOP(1)), at(1.35, 2.1, [2.47, 3.7], SHOP(1)), at(3.6, 1.55, [2.47, 3.7], SHOP(2)), at(3.25, 0.8, [0.12, 2.35], DOOR()), at(4.05, 0.6, [0.6, 2.35], SHOP(1))],
    shell: {ridge: 15.4, eaves: 13.7, rear: 9}, cornice: twin,
    extra: (t, f) => {
      longBand(t, f, 0.05, 4.7, 3.85, 4.12, 0.18, C.stone); puiPosts(t, f, [[0.18, 0.24], [2.58, 0.24], [4.55, 0.22]], 0.06, 3.85, C.stone, 0.12);
      slab(t, f.f, 2.5, 13.7, 1.0, 1.0, 1.4, C.stone, -2.2); poly(t, f.f, 2.5, 14.7, [[-1.1, 0], [1.1, 0], [0, 0.75]], 1.5, C.stone, -2.2);
    }});
  houses.push({k: 4, tag: 'w01-44', at: line([-6.56, -24.53], [-10.15, -27.9]), wall: C.plum, pui: [1.75, C.hard],
    wins: [...cells([1.4, 3.45], 1.15, [pair(1.95, 4.1), pair(5.05, 7.25), pair(8.1, 9.6)], SASH(2, 2)), ...cells([1.4, 3.45], 1.15, [pair(10.35, 11.5)], SASH(1, 2)), at(1.4, 1.05, [0.2, 1.4], SHOP(2)), at(3.45, 0.95, [0.1, 1.55], DOOR())],
    shell: {ridge: 15.4, eaves: 13.7, rear: 9, depth: 11.4}, cornice: twin, extra: (t, f) => longBand(t, f, 0, f.len, 1.68, 1.8, 0.06, C.hard)});
  { // ---- 474: a cream-painted office front of about 1905: framed bays, consoles, three round holes a bay in the frieze
    const cols: [number, number][] = [[1.68, 1.08], [3.93, 2.48], [6.15, 1.1]], rows = [pair(3.15, 6.05), pair(7.3, 9.5), pair(10.75, 13.0), pair(14.25, 15.95)];
    houses.push({k: 5, tag: 'w01-44', at: line([-10.15, -27.9], [-15.5, -32.98]), wall: C.cream, pui: [2.35, C.hard],
      wins: [...cols.flatMap(([s, w]) => rows.map(y => at(s, w, y, SASH(w > 2 ? 4 : 2, 2, {frame: C.dark})))), at(1.6, 1.25, [0.15, 1.9], DOOR()), at(3.7, 1.25, [0.15, 1.9], DOOR()), at(5.85, 1.5, [0.1, 2.0], {...DOOR(), cols: 2})],
      shell: {ridge: 18.75, eaves: 18.6, run: 3, rear: 14.7},
      extra: (t, f) => {
        lijst(t, f, {y: [17.0, 18.1, 18.6], proj: 0.6, colour: C.cream, consoles: [0.35, 2.75, 5.12, 7.1]}, C.cream); longBand(t, f, 0.95, 6.9, 16.35, 16.55, 0.1, C.cream);
        for (const [s] of cols) for (const e of [-1, 0, 1]) poly(t, f.f, s + e * 0.42, 17.55, Array.from({length: 12}, (_, i): [number, number] => [0.17 * Math.cos(Math.PI * i / 6), 0.17 * Math.sin(Math.PI * i / 6)]), 0.03, C.dark, 0.07);
        for (const [s, w] of cols) for (const [y0, y1] of rows) { slab(t, f.f, s, y0 - 0.18, w + 0.2, 0.13, 0.12, C.cream, 0); slab(t, f.f, s, y1 + 0.08, w + 0.2, 0.08, 0.07, C.cream, 0); }
        for (const s of [0.9, 2.45, 5.4, 6.95]) slab(t, f.f, s, 2.6, 0.14, 13.7, 0.07, C.cream, 0); longBand(t, f, 0, f.len, 2.3, 2.5, 0.12, C.hard); slab(t, f.f, 3.92, 3.2, 0.12, 12.7, 0.18, C.frame, -0.12);
      }});
  }
  const u = photoGrid(-0.05, 1.05);
  { // ---- 472: black brick, tall sashes with crossed bars, the deep toothed lijst on two consoles, a wheel light over the stoop door
    const cols = [1.38, 3.7, 6.0];
    houses.push({k: 6, tag: 'w01-44', at: line([-15.5, -32.98], [-20.85, -38.05]), wall: C.black, pui: [2.3, C.hard],
      wins: [...cells(cols, 1.28, [u.p(5.55, 8.55), u.p(9.45, 12.15), u.p(13.5, 14.75)], SASH(2, 3)), ...cells(cols.slice(0, 2), 1.28, [u.p(1.4, 4.75)], SASH(2, 3)), at(6.0, 1.08, [1.75, 4.35], DOOR()), at(6.0, 1.12, [4.5, 5.75], SASH(1, 1)),
        ...cells(cols.slice(0, 2), 1.1, [pair(0.45, 1.75)], SHOP(2)), at(6.3, 1.0, [0.1, 1.4], DOOR())],
      shell: {ridge: 18.9, eaves: 18.45, run: 3, rear: 16}, cornice: {y: [16.6, 17.95, 18.45], proj: 0.55, dentils: 0.18, consoles: [0.35, 7.0]},
      extra: (t, f) => {
        wheel(t, f, 6.0, 5.12, 0.5); slab(t, f.f, 4.0, 18.45, 0.45, 1.0, 0.45, C.stone, 0); drawHoistBeam(t, f, 4.0, 19.15, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.2, hook: {}}); longBand(t, f, 0, f.len, 2.2, 2.34, 0.08, C.hard);
        for (const s of [0.42, 6.95]) slab(t, f.f, s, 4.2, 0.24, 0.55, 0.45, C.iron, 0); stoop(t, f.f, {t0: 5.25, t1: f.len - 0.03, top: 1.7, depth: 1.1, flights: [{t: 5.25, dir: -1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 470: black-brown brick, the white doorcase with its cornice and carved light, the broad lijst, the hoist dormer behind it
    const cols = [1.55, 3.77, 6.05], x = 6.1;
    houses.push({k: 7, tag: 'w01-44', at: line([-20.85, -38.05], [-26.19, -43.25]), wall: C.black, pui: [2.4, C.hard],
      wins: [...cells(cols, 1.35, [u.p(6.0, 8.0), u.p(8.95, 10.7), u.p(11.8, 13.2)], SASH(2, 2)), ...cells(cols.slice(0, 2), 1.32, [u.p(1.5, 4.6)], SASH(2, 3)), at(x, 1.45, [2.15, 4.35], {...DOOR(), cols: 2}), at(x, 1.45, [4.5, 5.75], SASH(1, 1)), ...cells(cols.slice(0, 2), 1.2, [pair(0.6, 1.8)], SHOP(2)), at(6.6, 0.9, [0.1, 1.75], DOOR())],
      shell: {ridge: 17.9, eaves: 17.35, run: 3, rear: 13, depth: 11.6}, cornice: {y: [15.5, 16.8, 17.35], proj: 0.55, dentils: 0.16},
      extra: (t, f) => {
        for (const e of [-1, 1]) slab(t, f.f, x + e * 0.95, 2.1, 0.34, 3.85, 0.22, C.stone, 0); slab(t, f.f, x, 5.95, 2.3, 0.38, 0.26, C.stone, 0); slab(t, f.f, x, 6.33, 2.55, 0.18, 0.48, C.stone, 0); slab(t, f.f, x, 4.37, 1.55, 0.11, 0.1, C.stone, 0);
        slab(t, f.f, 3.9, 17.35, 0.95, 0.75, 1.2, C.dark, -1.6); poly(t, f.f, 3.9, 18.1, [[-0.65, 0], [0.65, 0], [0, 0.35]], 1.4, C.slate, -1.65); longBand(t, f, 0, f.len, 2.3, 2.44, 0.08, C.hard); longBand(t, f, 0, f.len, 15.92, 16.0, 0.12, C.stone);
        crest(t, f.f, x, 4.55, 1.0, 'palmette', C.iron, -0.14); stoop(t, f.f, {t0: 5.0, t1: f.len - 0.03, top: 2.1, depth: 1.15, flights: [{t: 5.0, dir: -1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 468 and 466: two small houses in one outline, 468 brown over a white shop front, 466 black and a storey lower with an arched dormer
    const L = line([-26.19, -43.25], [-31.55, -48.44]), M = 3.88, v = photoGrid(-0.1, 1.0);
    houses.push({k: 8, tag: 'w01-44', at: L, wall: C.black, pui: [1.0, C.hard],
      wins: [...cells([1.15, 2.85], 1.2, [v.p(5.45, 7.65), v.p(8.45, 9.95)], SASH(2, 2)), ...cells([0.78, 1.95, 3.12], 1.02, [v.p(3.15, 4.7)], SASH(1, 2)), ...cells([1.95, 3.12], 1.02, [v.p(0.9, 2.75)], SHOP(1)), at(0.72, 0.82, [0.75, 3.05], DOOR()), at(0.72, 0.82, [3.2, 3.75], SHOP(1)),
        ...cells([4.88, 6.5], 0.95, [v.p(2.65, 4.45), v.p(5.05, 6.8), v.p(7.75, 8.95), v.p(0.6, 2.05)], SASH(2, 2))],
      shell: {ridge: 13.0, eaves: 12.3, run: 2.5, rear: 9},
      extra: (t, f) => {
        // the brown skin of 468, one storey higher than its neighbour
        for (const [s, w, y0, y1] of [[M / 2, M, 10.98, 14.3], [0.27, 0.54, 6.15, 11], [2.0, 0.5, 6.15, 11], [M - 0.2, 0.4, 6.15, 11], [M / 2, M, 8.68, 9.42], [M / 2, M, 6.02, 6.42]]) slab(t, f.f, s, y0, w, y1 - y0, y0 > 10.9 ? 4.05 : 0.05, C.brown, y0 > 10.9 ? -4 : 0);
        lijst(t, {...f, f: {...f.f, origin: [f.f.origin[0] + f.f.n[0] * 0.05, f.f.origin[1] + f.f.n[1] * 0.05]}}, {y: [13.0, 13.85, 14.3], proj: 0.45, t: [0, M]}, C.stone);
        for (const [s, w, y0, h] of [[0.9, 0.68, 12.0, 0.75], [2.05, 1.1, 11.5, 1.3], [3.15, 0.66, 12.0, 0.75]]) faceWindow(t, f, s, y0, w, h, 0.05, FD);
        // the shop front of 468: posts, a cornice, a sill of flowers
        longBand(t, f, 0, 3.75, 5.75, 6.05, 0.3, C.stone); puiPosts(t, f, [[0.14, 0.22], [1.36, 0.16], [2.54, 0.16], [3.68, 0.16]], 0.7, 5.75, C.stone, 0.12); longBand(t, f, 0, 3.75, 3.82, 4.08, 0.24, C.stone); longBand(t, f, 1.3, 3.75, 1.0, 1.85, 0.08, C.stone);
        lijst(t, f, {y: [11.0, 11.9, 12.3], proj: 0.4, t: [M + 0.05, f.len]}, C.stone);
        const d = 5.75; slab(t, f.f, d, 12.3, 1.35, 0.55, 1.4, C.stone, -1.5); poly(t, f.f, d, 12.85, arc(0.72, 0.68), 1.45, C.stone, -1.5); poly(t, f.f, d, 12.85, arc(0.52, 0.5), 0.06, C.dark, -0.05); slab(t, f.f, d, 12.4, 1.04, 0.45, 0.07, C.dark, -0.1);
        stoop(t, f.f, {t0: 0.1, t1: 1.35, top: 0.7, depth: 0.9, flights: [{t: 1.35, dir: 1, n: 3}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 464: the corner house of plum brick, a swept gable with a white rim, two round lights, the white restaurant front of small panes
    const v = photoGrid(0, 0.5), x = 2.6, FRONT = line([-31.55, -48.44], [-35.26, -52.03]);
    houses.push({k: 9, tag: 'w01-44', at: FRONT, wall: C.plum, pui: [5.85, C.stone],
      wins: [...cells([1.0, x, 4.15], 1.12, [v.p(6.2, 8.1), v.p(9.2, 10.9)], SASH(4, 4, {bar: 0.03})), ...[0.8, 2.15, 3.3, 4.4].map(s => at(s, s < 1 ? 0.95 : 1.0, [3.6, 5.5], SASH(4, 4, {bar: 0.03}))), ...[2.15, 3.3, 4.4].map(s => at(s, 1.0, [1.0, 2.8], SASH(4, 4, {bar: 0.03}))), at(0.8, 0.85, [0.12, 2.15], DOOR()), at(0.8, 0.85, [2.3, 2.8], SASH(4, 1))],
      shell: {ridge: 16.5, rear: 14, depth: 9},
      gable: {axis: x, neckHalf: 0.85, shoulderY: 14.2, footY: 12.2, clawTopY: 15.6, corniceY: 15.75, corniceH: 0.18, corniceHalf: 1.05, apexY: 16.6, crown: 'segment', hoist: 16.0,
        bell: {band: 0.2, feet: {kind: 'scroll', r: 0.26}, lights: [{s: x, w: 1.1, y: [12.5, 14.0], cols: 4, sill: C.stone}]}},
      extra: (t, f) => {
        for (const s of [1.05, 4.15]) { ringSlab(t, f.f, s, 13.05, 0.28, 0.4, 0.06, C.frame, 0); poly(t, f.f, s, 13.05, Array.from({length: 14}, (_, i): [number, number] => [0.29 * Math.cos(Math.PI * i / 7), 0.29 * Math.sin(Math.PI * i / 7)]), 0.03, C.dark, 0); }
        longBand(t, f, 0, f.len, 2.9, 3.45, 0.1, C.iron); longBand(t, f, 0, f.len, 5.7, 5.95, 0.32, C.stone); puiPosts(t, f, [[0.16, 0.22], [1.5, 0.22], [5.03, 0.22]], 0.06, 5.7, C.stone, 0.13);
      }});
    houses.push({k: 9, tag: 'w01-44', at: line([-35.26, -52.03], [-36.74, -52.12]), wall: C.plum, pui: [5.85, C.stone], shell: null, wins: [at(0.74, 0.95, [3.6, 5.5], SASH(4, 4, {bar: 0.03})), at(0.74, 0.95, [1.0, 2.8], SASH(4, 4, {bar: 0.03}))],
      extra: (t, f) => { slab(t, f.f, f.len / 2, 12.1, f.len, 2.1, 0.06, C.plum, 0); longBand(t, f, 0, f.len, 2.9, 3.45, 0.1, C.iron); longBand(t, f, 0, f.len, 5.7, 5.95, 0.32, C.stone); }});
    // the Leidsegracht side: small panes in pairs, a plain lijst, two pedimented dormers
    const w = photoGrid(0, 0.7);
    houses.push({k: 9, tag: 'w01-44', at: line([-36.74, -52.12], [-41.75, -49.23]), wall: C.plum, shell: null,
      wins: [...cells([3.98, 5.15], 0.75, [w.p(3.45, 5.4), w.p(6.35, 8.3), w.p(9.35, 11.2)], SASH(2, 4, {bar: 0.03})), ...cells([0.75], 0.72, [w.p(6.8, 7.8), w.p(9.8, 10.8)], SASH(2, 2, {bar: 0.03})), ...cells([0.9, 2.05], 0.95, [pair(3.6, 5.5), pair(1.0, 2.8)], SASH(4, 4, {bar: 0.03})), at(4.0, 0.95, [0.1, 2.6], DOOR()), at(5.05, 0.8, [0.6, 2.6], SHOP(2))],
      cornice: {y: [13.3, 13.85, 14.2], proj: 0.4},
      extra: (t, f) => {
        longBand(t, f, 0, 2.75, 2.9, 3.45, 0.1, C.iron); longBand(t, f, 0, 2.8, 5.7, 5.95, 0.32, C.stone); puiPosts(t, f, [[0.2, 0.2], [2.68, 0.2]], 0.06, 5.7, C.stone, 0.13); longBand(t, f, 3.35, f.len, 2.7, 2.95, 0.15, C.stone);
        for (const s of [1.5, 4.6]) { slab(t, f.f, s, 14.2, 1.1, 1.05, 1.3, C.stone, -1.2); faceWindow(t, f, s, 14.28, 0.72, 0.8, 0.1, FD); poly(t, f.f, s, 15.25, [[-0.75, 0], [0.75, 0], [0, 0.42]], 1.4, C.stone, -1.2); }
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.slate});
}
