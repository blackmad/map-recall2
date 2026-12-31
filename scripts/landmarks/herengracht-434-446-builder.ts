import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {cantedBayOn} from './canted-bay-kit';
import {balustradeRun, lumps, stoop} from './canal-front-kit';
import {crest} from './canal-gables';
import {canalRow, cutOutline, dome, leafDoor, paneKinds, plainFronts, puiPosts, rowParts, stretch, weldCorners, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-434-446-footprints.json';

/**
 * Herengracht 446 to 434, seven large houses (the map has two outlines for them), from the left: a black double house with a balustrade, urns and a crest;
 * brown brick with white cased windows under a white attic; a grey brick office with a bow and a pale stone ground floor; a brown double house with a porch;
 * four bays under a dentilled lijst and a balustrade; the bank, with stone corner piers, a portal, a balcony and an eagle over its carved parapet; and a narrow
 * sandstone front with a round pediment. Read off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000554 to 558), raised 0.4 m for the
 * three on the left and 0.75 m for the next two, and the cars on the other quay of January 2020 and March 2023 (TMX7316010203-001543_pano_0000_003528,
 * TMX7316010203-002988_pano_0022_000073); stoops off the street cars of January and February 2023.
 * No photo shows the backs, which a path in the garden block looks at: they get the plain sashes such a back has, at the storeys of the fronts.
 */
const C = {black: 'greyBrick', red: 'pink', grey: 'green', brown: 'bronze', bank: 'brick', sand: 'ochre', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', wood: 'copper'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045}, DF = {frame: C.dark, edge: 0.07}, WF = {frame: C.wood, edge: 0.09};
type P2 = [number, number];
type FR = Parameters<typeof longBand>[1];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = weldCorners(source as unknown as RowSource, 0.09), tag = 'w01-43', A = line([47.11, 33.09], [-12.1, -22.81]);
/** where the two outlines meet */ const MID: P2 = [27.18, 14.3];
const flat = plainFronts(src, [{k: 0, at: line(MID, [-12.1, -22.81])}, {k: 1, at: line([47.11, 33.09], MID)}], 0.6), CUTS = [16.24, 27.4, 38.47, 49.64, 60.77, 75.56];
const left = cutOutline(flat, 1, A, CUTS.slice(0, 1)), right = cutOutline(flat, 0, A, CUTS.slice(2));
const raw: RowSource = {nativeRings: [...left.nativeRings, ...right.nativeRings], surfaces: [...left.surfaces, ...right.surfaces], surfacePand: [...left.surfacePand, ...right.surfacePand.map(k => k + left.nativeRings.length)]};
const front = (i: number) => stretch(A, i ? CUTS[i - 1] : 0, CUTS[i] ?? A.L);

export function buildHerengracht434446(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cased} = rowParts(y => y, C);
  const lids = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col, h = 0.34) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y + 0.02, w + 0.3, h, 0.09, col, 0); };
  /** a landing before the door with stairs down both ways */
  const landing = (t: BuildingTools, f: FR, a: number, z: number, top: number, n: number) => stoop(t, f.f, {t0: a, t1: z, top, depth: 1.25, flights: [{t: a, dir: -1, n}, {t: z, dir: 1, n}], stone: C.hard, rail: C.iron});
  const foot = (t: BuildingTools, f: FR, y: number, col: Col = C.hard) => longBand(t, f, 0, f.len, y - 0.1, y + 0.08, 0.12, col);
  { // ---- 446: the black double house
    const F = front(0), L = F.L, m = 8.1, c = [1.55, 4.15, 12.1, 14.65], n = [6.35, 9.85], w = 1.26, y: [number, number, number] = [14.6, 15.15, 15.6];
    const wide = SASH(2, 1, {...S, bar: 0.09, bars: [2.35]});
    houses.push({k: 0, tag, at: F, wall: C.black, pui: [2.4, C.hard],
      wins: [...cells(c, w, [[2.6, 6.15]], wide), ...cells([...c], w, [[7.95, 11.0]], SASH(2, 1, {...S, bar: 0.09, bars: [2.2]})), ...cells([...c, m], w, [[12.2, 13.75]], SASH(2, 2, {...S, bar: 0.07})), ...cells(n, 0.76, [[2.6, 6.15]], SASH(1, 1, {...S, bars: [2.35]})), ...cells(n, 0.76, [[7.95, 11.0]], SASH(1, 1, {...S, bars: [2.2]})), ...cells(n, 0.76, [[12.2, 13.75]], SASH(1, 1, {...S, bars: [0.8]})), at(m, 1.2, [7.95, 10.9], SASH(2, 1, {...S, bar: 0.09, bars: [2.1]})), at(m, 1.24, [2.5, 5.05], DOOR()), at(m, 1.2, [5.2, 6.15], SASH(1, 1, S)), ...cells(c, 1.15, [[0.7, 1.8]], SASH(2, 1, DF))],
      shell: {ridge: 16.6, eaves: y[2] - 0.05, run: 3, depth: 12}, cornice: {y, proj: 0.6},
      extra: (t, f) => {
        foot(t, f, 2.4); sill(t, f, c, w, [7.95, 12.2]); sill(t, f, n, 0.76, [7.95, 12.2]); sill(t, f, [m], w, [12.2]);
        // the porch: a stone field round the door and its two side lights, a lid, a balcony, and the cased window over it
        puiPosts(t, f, [[5.62, 0.5], [7.1, 0.52], [9.1, 0.52], [10.58, 0.5]], 2.4, 6.3, C.sand, 0.16); longBand(t, f, 5.3, 10.9, 6.25, 6.95, 0.2, C.sand); longBand(t, f, 5.1, 11.1, 6.95, 7.12, 0.42, C.sand); longBand(t, f, 5.0, 11.2, 7.12, 7.26, 0.54, C.sand);
        slab(t, f.f, m, 5.05, 1.3, 0.14, 0.12, C.sand, 0); poly(t, f.f, m, 5.22, dome(0.5, 0.72), 0.03, C.iron, -0.06); leafDoor(t, f, m, 1.24, [2.5, 5.0], C.door, 0.2);
        for (const e of [-1, 1]) slab(t, f.f, m + e * 0.95, 7.26, 0.24, 0.42, 0.62, C.sand, 0); slab(t, f.f, m, 7.62, 2.6, 0.2, 0.92, C.sand, 0); for (const e of [-1, 1]) { slab(t, f.f, m + e * 1.18, 7.82, 0.26, 0.86, 0.26, C.sand, 0.66); slab(t, f.f, m + e * 1.24, 7.82, 0.14, 0.84, 0.66, C.sand, 0); } windowRail(t, f, m, 2.1, 7.82, 0.78, C.iron, {out: 0.76, rings: true});
        for (const e of [-1, 1]) slab(t, f.f, m + e * 0.82, 7.82, 0.34, 3.2, 0.14, C.sand, 0); slab(t, f.f, m, 11.0, 2.0, 0.55, 0.16, C.sand, 0); slab(t, f.f, m, 11.55, 2.5, 0.16, 0.42, C.sand, 0);
        landing(t, f, 5.9, 10.3, 2.45, 7);
        // over the lijst: balusters between piers, urns, and the round crest with its red arms
        for (const [a, z] of [[1.0, 5.15], [11.0, 15.4]]) balustradeRun(t, f.f, a, z, 15.62, {open: true, h: 1.1, col: C.stone, out: 0.02, depth: 0.3, bays: 2, pitch: 0.3}); for (const [s, q] of [[0.55, 0.9], [5.6, 0.9], [10.5, 0.9], [L - 0.5, 0.9]]) slab(t, f.f, s, 15.6, q, 1.15, 0.42, C.stone, -0.06); longBand(t, f, 6.05, 10.05, 15.6, 16.7, 0.3, C.stone);
        poly(t, f.f, m, 15.6, [[1.42, 0], [1.42, 1.45], [1.2, 1.5], ...dome(1.12, 1.35).map(([x, v]): P2 => [x, v + 1.5]).slice(1, -1), [-1.2, 1.5], [-1.42, 1.45], [-1.42, 0]], 0.4, C.stone, 0); poly(t, f.f, m, 16.05, [...dome(0.42, 0.56, 10).map(([x, v]): P2 => [x, v + 0.56]), ...dome(0.42, 0.56, 10).map(([x, v]): P2 => [-x, 0.56 - v]).slice(1, -1)], 0.05, C.wood, 0.4);
        lumps(t, f.f, m, 16.0, 0.38, [[-0.7, 0.3, 0.16], [0.7, 0.3, 0.16], [-0.68, 0.95, 0.15], [0.68, 0.95, 0.15], [0, 1.42, 0.2, 1.6, 0.7, 0.8], [-0.4, 0.05, 0.13], [0.4, 0.05, 0.13]], C.stone); for (const s of [0.55, 2.95, 5.6, 10.5, 13.2, L - 0.5]) crest(t, f.f, s, 16.72, 1.0, 'vase', C.stone, 0.12);
        for (const s of [2.85, 13.4]) { slab(t, f.f, s, 3.9, 0.3, 0.5, 0.26, C.iron, 0.3); slab(t, f.f, s, 4.1, 0.05, 0.05, 0.34, C.iron, 0); }
      }});
  }
  { // ---- 444: white cases and a white attic
    const F = front(1), L = F.L, c = [2.25, 5.45, 8.65], w = 1.32, y: [number, number, number] = [14.62, 15.2, 15.68], rows: P2[] = [[4.05, 7.65], [8.95, 11.5], [12.9, 14.25]];
    houses.push({k: 1, tag, at: F, wall: C.stone, layers: [[3.7, C.hard], [15.4, C.red]],
      wins: [...cells(c, w, [rows[0]], SASH(1, 1, {...DF, bars: [2.35]})), ...cells(c, w, [rows[1]], SASH(1, 1, {...DF, bars: [1.55]})), ...cells(c, w, [rows[2]], SASH(2, 1, DF)), ...cells(c, 1.36, [[15.92, 16.72]], SASH(2, 1, DF)), ...cells([c[0], c[2]], 1.2, [[1.05, 3.1]], SASH(3, 2, DF), 0.1), at(c[1], 1.24, [0.15, 3.1], DOOR(), {head: {spring: 2.55, segmental: true}})],
      shell: {ridge: 19.6, eaves: 17.1, run: 2.6, depth: 12.3}, cornice: {y, proj: 0.55},
      extra: (t, f) => {
        foot(t, f, 3.75); for (const [a, z] of rows) for (const s of c) { for (const e of [-1, 1]) { slab(t, f.f, s + e * (w / 2 + 0.13), a - 0.05, 0.26, z - a + 0.1, 0.1, C.stone, 0); slab(t, f.f, s + e * (w / 2 + 0.2), a - 0.22, 0.24, 0.3, 0.15, C.stone, 0); slab(t, f.f, s + e * (w / 2 + 0.2), z - 0.02, 0.26, 0.34, 0.15, C.stone, 0); } slab(t, f.f, s, z, w + 0.4, 0.27, 0.11, C.stone, 0); slab(t, f.f, s, a - 0.17, w + 0.2, 0.16, 0.12, C.stone, 0); }
        longBand(t, f, 0, L, 12.12, 12.32, 0.12, C.stone); longBand(t, f, 0, L, 16.92, 17.08, 0.16, C.stone); slab(t, f.f, 6.9, 2.9, 0.62, 0.8, 0.06, C.stone, 0); leafDoor(t, f, c[1], 1.24, [0.15, 2.5], C.door, 0.2);
        for (const s of c) for (let k = -3; k <= 3; k++) { const a = k * 0.36; slab(t, f.f, s + Math.sin(a) * 0.74, 2.62 + Math.cos(a) * 0.52, 0.17, 0.24, 0.06, C.hard, 0); }
      }});
  }
  { // ---- 442: grey brick with a bow
    const F = front(2), L = F.L, side = [1.15, 9.62], rows: P2[] = [[4.05, 6.9], [8.35, 10.65], [12.2, 14.35]], plan = {t: 5.45, base: 6.9, front: 2.5, out: 0.62};
    const canted = (o: number): P2[] => [[plan.t - 3.45 - o, 0], [plan.t - 1.25 - o * 0.4, plan.out + o], [plan.t + 1.25 + o * 0.4, plan.out + o], [plan.t + 3.45 + o, 0]];
    houses.push({k: 2, tag, at: F, wall: C.sand, layers: [[3.55, C.sand], [15.95, C.grey]],
      wins: [...rows.map(r => cells(side, 1.0, [r], SASH(1, 1, {...WF, bars: [(r[1] - r[0]) * 0.62]}))).flat(), at(side[1], 0.95, [0.3, 2.75], {...DOOR(), frame: C.wood}), at(side[0], 1.0, [1.0, 2.75], SASH(2, 1, WF))],
      shell: {ridge: 17.4, eaves: 17.1, run: 1.5, depth: 12.1},
      extra: (t, f) => {
        const colours = {wall: C.grey, trim: C.sand, glass: C.glass, frame: C.wood};
        cantedBayOn(t, f.f, {plan, body: [3.6, 16.0], colours, windows: rows.map(([y0, y1]) => ({y0, y1, cols: 1, rows: 2, sideCols: 1, margin: 0.42, out: 0.02, rowWeights: [0.62, 0.38]})),
          bands: [{y: 3.6, h: 0.22, d: 0.1}, {y: 6.94, h: 0.3, d: 0.05}, {y: 7.32, h: 0.86, d: 0.09}, {y: 10.7, h: 0.32, d: 0.05}, {y: 11.95, h: 0.12, d: 0.08, colour: C.hard}, {y: 14.4, h: 0.32, d: 0.05}]});
        cantedBayOn(t, f.f, {plan, body: [0, 3.6], colours: {...colours, wall: C.sand}, windows: [{y0: 1.0, y1: 2.75, cols: 2, rows: 1, sideCols: 2, margin: 0.42, out: 0.02}], bands: [{y: 0, h: 0.6, d: 0.08, colour: C.hard}]});
        cantedBayOn(t, f.f, {plan, body: [16.0, 17.35], colours: {...colours, wall: C.sand}, windows: [], bands: [{y: 17.35, h: 0.18, d: 0.08, colour: C.hard}]});
        // the parapet swells over the bow
        poly(t, f.f, plan.t, 17.5, dome(1.55, 0.42, 14), 0.3, C.sand, plan.out - 0.26); longBand(t, f, 0, L, 17.0, 17.16, 0.12, C.hard); for (const s of [0.2, L - 0.2]) { slab(t, f.f, s, 3.6, 0.36, 13.75, 0.17, C.grey, 0); slab(t, f.f, s, 17.16, 0.46, 0.3, 0.4, C.sand, -0.2); }
        lids(t, f, side, 1.0, rows.map(r => r[1]), C.sand); sill(t, f, side, 1.0, rows.map(r => r[0]), C.hard); foot(t, f, 3.62, C.sand); longBand(t, f, 0, 1.95, 11.95, 12.07, 0.08, C.hard); longBand(t, f, 8.95, L, 11.95, 12.07, 0.08, C.hard);
        leafDoor(t, f, side[1], 0.95, [0.3, 2.75], C.wood, 0.2); slab(t, f.f, side[1], 0, 1.3, 0.28, 0.4, C.hard, 0); slab(t, f.f, side[1], 3.0, 1.1, 0.26, 0.06, C.wood, 0); slab(t, f.f, plan.t, 7.5, 0.3, 0.46, 0.05, C.wood, canted(0)[1][1] + 0.09);
      }});
  }
  { // ---- 440: the brown double house with its stone porch
    const F = front(3), L = F.L, c = [2.32, 8.98], m = 5.62, w = 1.42, y: [number, number, number] = [13.2, 13.72, 14.12], rows: P2[] = [[7.35, 9.9], [11.05, 12.55]];
    houses.push({k: 3, tag, at: F, wall: C.stone, layers: [[2.85, C.hard], [13.9, C.brown]],
      wins: [at(c[0], w, [2.95, 6.25], SASH(1, 1, {...DF, bars: [2.15]}), {head: {spring: 6.0, segmental: true}}), at(c[1], w, [2.95, 6.25], SASH(1, 1, {...DF, bars: [2.15]}), {head: {spring: 6.0, segmental: true}}), ...cells([c[0], m, c[1]], w, [rows[0]], SASH(2, 1, {...DF, bars: [1.55]})), ...cells([c[0], m, c[1]], w, [rows[1]], SASH(2, 1, DF)), ...cells([c[0], m, c[1]], 1.5, [[14.32, 15.2]], SASH(2, 1, DF)), at(m, 1.24, [2.4, 4.85], DOOR()), at(m, 1.24, [5.0, 6.35], SASH(1, 1, S), {head: {spring: 6.1, segmental: true}}), ...cells(c, 1.3, [[0.7, 1.9]], SASH(2, 1, DF)), at(m, 1.1, [0.1, 1.95], DOOR())],
      shell: {ridge: 16.4, eaves: 15.6, run: 3, depth: 11.8}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        foot(t, f, 2.85); cased(t, f, [c[0], m, c[1]], w, rows); for (const [a, z] of rows) for (const s of [c[0], m, c[1]]) { slab(t, f.f, s, z, w + 0.24, 0.13, 0.07, C.stone, 0); slab(t, f.f, s, a - 0.13, w + 0.24, 0.13, 0.1, C.stone, 0); }
        for (const s of c) { for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.11), 2.95, 0.22, 3.35, 0.1, C.stone, 0); poly(t, f.f, s, 6.05, [[0.93, 0.15], [0.93, 0.3], ...[0.5, 0, -0.5].map((x): P2 => [x, 0.44 - x * x * 0.3]), [-0.93, 0.3], [-0.93, 0.15], [-0.71, 0], ...[-0.45, 0, 0.45].map((x): P2 => [x, 0.22 - x * x * 0.45]), [0.71, 0]], 0.13, C.stone, 0); }
        // the porch: quoined posts, an arched head, a door under its light
        for (const e of [-1, 1]) for (let k = 0; k < 8; k++) slab(t, f.f, m + e * (k % 2 ? 0.98 : 1.03), 2.42 + k * 0.49, k % 2 ? 0.6 : 0.7, 0.46, 0.18, C.sand, 0); poly(t, f.f, m, 6.34, [[1.4, 0], [1.4, 0.28], [0.75, 0.6], [0, 0.72], [-0.75, 0.6], [-1.4, 0.28], [-1.4, 0], [-0.6, 0.04], [0, 0.12], [0.6, 0.04]], 0.16, C.sand, 0); poly(t, f.f, m, 6.98, [[1.5, -0.32], [1.5, -0.2], [0.75, 0.12], [0, 0.24], [-0.75, 0.12], [-1.5, -0.2], [-1.5, -0.32], [-0.75, 0], [0, 0.12], [0.75, 0]], 0.3, C.sand, 0);
        slab(t, f.f, m, 4.85, 1.34, 0.15, 0.12, C.stone, 0); leafDoor(t, f, m, 1.24, [2.4, 4.8], C.door, 0.2); leafDoor(t, f, m, 1.1, [0.1, 1.95], C.door, 0.2); landing(t, f, 4.35, 6.9, 2.35, 7); for (const s of [3.75, 7.5]) { slab(t, f.f, s, 5.05, 0.28, 0.5, 0.26, C.iron, 0.2); slab(t, f.f, s, 4.8, 0.05, 0.3, 0.28, C.iron, 0); } longBand(t, f, 0, L, 15.52, 15.66, 0.12, C.stone);
      }});
  }
  { // ---- 438: four bays, dentils and a balustrade
    const F = front(4), L = F.L, c = [1.35, 4.1, 6.9, 9.7], w = 1.38, y: [number, number, number] = [15.45, 16.35, 16.95], rows: P2[] = [[3.35, 7.15], [8.55, 11.55], [12.5, 14.7]];
    houses.push({k: 4, tag, at: F, wall: C.bank, pui: [3.2, C.hard],
      wins: [...cells(c, w, [rows[0]], SASH(3, 4, S)), ...cells(c, w, [rows[1]], SASH(2, 1, {...S, bars: [1.9]})), ...cells(c, w, [rows[2]], SASH(2, 1, {...S, bars: [1.1]})), ...cells(c, 1.3, [[0.75, 2.05]], SASH(3, 1, DF))],
      shell: {ridge: 21.6, eaves: y[2] - 0.05, run: 6, depth: 12.4}, cornice: {y, proj: 0.7, dentils: 0.42},
      extra: (t, f) => {
        foot(t, f, 3.1); longBand(t, f, 0, L, 2.35, 2.5, 0.1, C.hard); longBand(t, f, 0, L, 8.24, 8.44, 0.14, C.hard); sill(t, f, c, w, [12.5], C.hard); for (const s of c) windowRail(t, f, s, w - 0.05, 8.58, 0.5, C.iron, {out: 0.05, rings: true});
        for (const s of [1.4, L - 1.4]) { longBand(t, f, s - 1.05, s + 1.05, 16.95, 18.0, 0.3, C.stone); for (const e of [-0.42, 0.42]) { slab(t, f.f, s + e, 17.12, 0.72, 0.46, 0.05, C.dark, 0.3); } } for (const [a, z] of [[2.5, 4.75], [6.4, 8.65]]) balustradeRun(t, f.f, a, z, 16.95, {open: true, h: 1.05, col: C.stone, out: 0, depth: 0.28, pitch: 0.24}); longBand(t, f, 4.75, 6.4, 16.95, 18.0, 0.3, C.stone); for (const s of [0.2, L - 0.2]) { slab(t, f.f, s, 16.95, 0.44, 1.2, 0.4, C.stone, 0); lumps(t, f.f, s, 18.15, -0.1, [[0, 0.18, 0.2], [0, 0.02, 0.24, 1, 0.4, 1]], C.stone); }
        poly(t, f.f, 5.58, 17.9, [[0.8, 0], [0.75, 0.2], [0.4, 0.3], [0.2, 0.5], [-0.2, 0.5], [-0.4, 0.3], [-0.75, 0.2], [-0.8, 0]], 0.26, C.stone, 0.02); lumps(t, f.f, 5.58, 17.4, 0.28, [[0, 0.3, 0.3, 0.9, 1.2, 0.5], [-0.55, 0.45, 0.16], [0.55, 0.45, 0.16], [0, 0.85, 0.14], [-0.4, 0.05, 0.12], [0.4, 0.05, 0.12]], C.stone);
      }});
  }
  { // ---- 436: the bank with its portal and its eagle
    const F = front(5), L = F.L, c = [3.1, 11.65], m = 7.4, w = 1.72, y: [number, number, number] = [15.2, 16.3, 16.85], rows: P2[] = [[3.1, 6.8], [8.2, 11.15], [12.35, 14.45]];
    houses.push({k: 5, tag, at: F, wall: C.bank, pui: [2.65, C.hard],
      wins: [...cells(c, w, [rows[0]], SASH(2, 1, {...DF, bar: 0.1, bars: [2.6]})), ...cells(c, w, [rows[1]], SASH(2, 1, {...DF, bar: 0.1, bars: [1.95]})), ...cells([...c, m], w, [rows[2]], SASH(2, 1, {...DF, bar: 0.1, bars: [1.1]})), at(m, 1.76, [8.2, 11.1], SASH(2, 1, {...DF, bar: 0.1, bars: [1.95]})), at(m, 1.76, [2.75, 5.45], {...DOOR(), cols: 2}), at(m, 1.76, [5.7, 6.85], SASH(1, 1, DF)), ...cells(c, 1.6, [[0.5, 2.15]], SASH(3, 1, DF)), at(m, 1.8, [0.1, 2.2], {...DOOR(), cols: 2})],
      shell: {ridge: 21.7, eaves: y[2] - 0.05, run: 6, depth: 12.7}, cornice: {y, proj: 0.7, dentils: 0.34, colour: C.sand},
      extra: (t, f) => {
        foot(t, f, 2.65); sill(t, f, c, w, [3.1, 8.2, 12.35], C.sand); sill(t, f, [m], w, [12.35], C.sand); for (const s of [0.56, L - 0.56]) { for (let k = 0; k < 13; k++) slab(t, f.f, s, 2.73 + k * 0.955, 1.08, 0.93, 0.2, C.sand, 0); slab(t, f.f, s, 15.12, 1.2, 1.2, 0.26, C.sand, 0); }
        for (const s of [c[0], m, c[1]]) for (const e of [-0.5, 0.5]) slab(t, f.f, s + e, 15.55, 0.8, 0.4, 0.05, C.dark, 0.06);
        // the portal: broad stone piers, a deep balcony on them, a cased window with scrolled sides over it
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 1.72, 2.65, 1.2, 4.6, 0.3, C.sand, 0); slab(t, f.f, m + e * 1.0, 2.65, 0.26, 4.4, 0.2, C.sand, 0); slab(t, f.f, m + e * 1.72, 4.1, 0.4, 0.62, 0.04, C.wood, 0.3); slab(t, f.f, m + e * 1.72, 6.6, 0.7, 0.65, 0.72, C.sand, 0.02); }
        slab(t, f.f, m, 6.95, 2.3, 0.35, 0.26, C.sand, 0); slab(t, f.f, m, 7.25, 5.0, 0.32, 1.12, C.sand, 0); slab(t, f.f, m, 7.57, 5.4, 0.18, 1.3, C.sand, 0); balustradeRun(t, f.f, m - 1.75, m + 1.75, 7.75, {open: true, h: 0.9, col: C.sand, out: 0.88, depth: 0.26, pitch: 0.26}); for (const e of [-1, 1]) { slab(t, f.f, m + e * 2.05, 7.75, 0.66, 0.95, 0.3, C.sand, 0.86); slab(t, f.f, m + e * 2.25, 7.75, 0.24, 0.9, 0.88, C.sand, 0); }
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 1.12, 7.75, 0.46, 3.6, 0.16, C.sand, 0); poly(t, f.f, m + e * 1.35, 8.65, ([[0, 0], [0.75, 0], [0.72, 0.2], [0.32, 0.55], [0.18, 1.3], [0, 2.3]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.12, C.sand, 0); } slab(t, f.f, m, 11.2, 2.7, 0.42, 0.18, C.sand, 0); slab(t, f.f, m, 11.62, 3.15, 0.17, 0.42, C.sand, 0);
        slab(t, f.f, m, 5.45, 1.8, 0.25, 0.14, C.stone, 0); poly(t, f.f, m, 5.74, dome(0.72, 0.86), 0.03, C.iron, -0.06); for (const e of [-1, 1]) for (const v of [2.95, 4.2]) slab(t, f.f, m + e * 0.42, v, 0.56, v < 3 ? 1.05 : 0.95, 0.05, C.iron, -0.1); landing(t, f, 4.2, 10.6, 2.62, 8);
        // the parapet: carved panels between piers, the arms and the eagle in the middle
        longBand(t, f, 0, L, 16.85, 18.0, 0.3, C.sand); longBand(t, f, 0, L, 18.0, 18.14, 0.42, C.sand); for (const [a, z] of [[1.3, 4.5], [10.3, 13.5]]) for (let k = 0; k < 8; k++) { const s = a + (z - a) * (k + 0.5) / 8; lumps(t, f.f, s, 17.42, 0.3, [[0, k % 2 ? 0.14 : -0.14, 0.17, 1.2, 0.7, 0.45]], C.sand); }
        for (const s of [0.56, 5.1, 9.7, L - 0.56]) slab(t, f.f, s, 16.85, 0.95, 1.35, 0.4, C.sand, 0); for (const s of [5.1, 9.7]) crest(t, f.f, s, 18.2, 0.95, 'vase', C.sand, 0.16);
        poly(t, f.f, m, 16.85, [[1.6, 0], [1.62, 0.8], [1.45, 1.7], [1.05, 2.3], [0.6, 2.65], [0.3, 3.0], [-0.3, 3.0], [-0.6, 2.65], [-1.05, 2.3], [-1.45, 1.7], [-1.62, 0.8], [-1.6, 0]], 0.42, C.sand, 0); lumps(t, f.f, m, 16.9, 0.42, [[0, 1.0, 0.66, 0.9, 1.15, 0.35], [-0.95, 0.4, 0.28], [0.95, 0.4, 0.28], [-1.05, 1.2, 0.25], [1.05, 1.2, 0.25], [-0.62, 2.0, 0.24], [0.62, 2.0, 0.24], [0, 2.3, 0.28, 1.3, 0.7, 0.8], [-0.35, 0.2, 0.2], [0.35, 0.2, 0.2]], C.sand);
        lumps(t, f.f, m, 19.8, 0, [[0, 0.42, 0.3, 0.8, 1.5, 0.8], [0, 1.0, 0.15], [0.12, 0.98, 0.08, 1.4, 0.6, 0.6]], C.sand); for (const e of [-1, 1]) poly(t, f.f, m, 19.95, ([[0.1, 0], [0.42, -0.1], [0.66, 0.35], [0.6, 0.85], [0.36, 0.72], [0.1, 0.5]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.14, C.sand, 0.06);
        for (const s of c) drawHoistBeam(t, f, s, 17.05, {c: C.sand, hookC: C.dark, reach: 1.3, out: 0.3, hook: {}});
      }});
  }
  { // ---- 434: narrow sandstone with a round pediment
    const F = front(6), L = F.L, m = L / 2, c = [1.02, m, L - 1.02], w = 1.18, y: [number, number, number] = [16.05, 16.75, 17.12], rows: P2[] = [[3.4, 7.1], [8.4, 10.2], [11.4, 12.8], [13.8, 15.05]];
    houses.push({k: 6, tag, at: F, wall: C.sand,
      wins: [...cells(c, w, [rows[0]], SASH(3, 5, S)), ...cells(c, w, [rows[1]], SASH(3, 3, S)), ...cells(c, w, [rows[2]], SASH(3, 2, S)), ...cells([c[0], c[2]], w, [rows[3]], SASH(3, 2, S)), at(m, w, rows[3], SASH(2, 1, DF)), at(m, 1.9, [0.15, 2.25], {...DOOR(), cols: 2}), ...cells([c[0] - 0.22, c[2] + 0.22], 0.8, [[0.9, 2.2]], SASH(1, 1, DF))],
      shell: {ridge: 18.6, eaves: y[2] - 0.05, run: 2, depth: 11.9}, cornice: {y, proj: 0.5, colour: C.sand},
      extra: (t, f) => {
        longBand(t, f, 0, L, 2.75, 3.0, 0.2, C.sand); sill(t, f, c, w, rows.map(r => r[0]), C.sand); longBand(t, f, 0, L, 7.3, 7.42, 0.08, C.sand); for (const s of [0.14, L - 0.14]) for (let k = 0; k < 26; k++) slab(t, f.f, s, 3.1 + k * 0.49, 0.24, 0.42, 0.07, C.sand, 0); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.98, 7.42, 0.36, 8.6, 0.06, C.sand, 0); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.98, 3.1, 0.36, 4.1, 0.06, C.sand, 0);
        const r = 1.75; poly(t, f.f, m, 16.95, dome(r - 0.2, 1.32, 16), 0.24, C.sand, 0); poly(t, f.f, m, 16.95, [...dome(r, 1.6, 16), ...[...dome(r - 0.24, 1.36, 16)].reverse()], 0.55, C.sand, 0); lumps(t, f.f, m, 17.15, 0.24, [[-0.95, 0.15, 0.2], [-0.5, 0.35, 0.24], [0.5, 0.35, 0.24], [0.95, 0.15, 0.2], [0, 0.15, 0.26], [-0.65, 0.8, 0.16], [0.65, 0.8, 0.16]], C.sand); drawHoistBeam(t, f, m, 17.85, {c: C.stone, hookC: C.dark, reach: 1.3, out: 0.3, hook: {}});
        for (const e of [-1, 1]) slab(t, f.f, m + e * 0.45, 0.2, 0.76, 1.95, 0.05, C.iron, -0.1);
      }});
  }
  // ---- the backs on the garden, a plain sash every 3.4 m or so
  const back = (k: number, a: P2, z: P2, ends: [number, number] = [0, 1e3]) => {
    const all = line(a, z), F = stretch(all, Math.max(0, ends[0]), Math.min(all.L, ends[1])), n = Math.max(1, Math.round(F.L / 3.4)), c = Array.from({length: n}, (_, i) => F.L * (i + 0.5) / n);
    houses.push({k, tag: `back-${houses.length}`, at: F, wall: k === 1 || k === 3 ? C.brown : houses.find(h => h.k === k)!.wall, shell: null, wins: cells(c, 1.35, [[2.9, 5.6], [7.9, 10.4], [12.2, 13.8]], SASH(1, 2, S))});
  };
  const R0: P2 = [-34.669, -4.907], R1: P2 = [7.648, 35.012], R = line(R0, R1), onR = (s: number) => { const p = stretch(A, s, s + 1).A; return (p[0] - R.A[0]) * R.U[0] + (p[1] - R.A[1]) * R.U[1]; };
  for (let k = 2; k < 7; k++) back(k, R0, R1, [k < 6 ? onR(CUTS[k]) : 0, onR(CUTS[k - 1])]);
  back(1, R1, [15.769, 42.672]); back(1, [23.316, 34.669], [27.172, 38.306]); back(0, [21.875, 44.651], [25.239, 47.824]); back(0, [31.263, 42.165], [35.118, 45.802]);
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
