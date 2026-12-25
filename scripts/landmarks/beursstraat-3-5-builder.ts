import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {clipRing, lumps} from './canal-front-kit';
import {anchors, canalRow, onOnePlane, paneKinds, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './beursstraat-3-5-footprints.json';

/**
 * Beursstraat 3 and 5, two houses that run through to the Warmoesstraat (68 and 70), with a front on each street. On the Beursstraat: 3 is low and black
 * with two storeys of joined windows in one white frame; 5 (the Frisco Inn) is cream with a deep lijst and a blue-grey storey standing on it. On the
 * Warmoesstraat: 68 is a grey stone front with rusticated corners, 70 a dark brick one. Beursstraat off the street cars of January 2019
 * (TMX7316010203-001055_pano_0000_000814) and March 2021; Warmoesstraat off the car of January 2019, five metres before the wall, its heights scaled to the
 * 3DBAG roofs, so good to about 0.3 m. The cafe and shop floors are plain glass. Ride note 3b59f783 ("these tops look way too flat").
 */
const C = {black: 'brick', cream: 'ochre', ashlar: 'sandstone', blue: 'blue', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR, SHOP} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.09};
type P2 = [number, number];
const tag = 'w03-319', S = source as unknown as RowSource, R = S.nativeRings;
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
/** the four fronts, each from its viewer's left */
const beurs3 = line(R[0][0] as P2, R[0][1] as P2), beurs5 = line(R[1][0] as P2, R[1][1] as P2), warm70 = line(R[1][2] as P2, R[1][3] as P2), warm68 = line(R[0][2] as P2, R[0][8] as P2);
/** each outline cut across, 11.8 m behind the Beursstraat, where the low house meets the tall one: 0 and 1 stand on the Beursstraat, 2 and 3 on the Warmoesstraat */
const behind = (p: number[]) => -((p[0] - beurs3.A[0]) * beurs3.N[0] + (p[1] - beurs3.A[1]) * beurs3.N[1]) - 11.8;
const halves: RowSource = {
  nativeRings: [0, 1].map(k => clipRing(R[k], p => -behind(p))).concat([0, 1].map(k => clipRing(R[k], behind))),
  surfaces: [0, 1, 0, 1].flatMap(k => S.surfaces.filter((_, i) => S.surfacePand[i] === k)), surfacePand: [0, 1, 0, 1].flatMap((k, h) => S.surfaces.filter((_, i) => S.surfacePand[i] === k).map(() => h)),
};
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
/** half an ellipse as an arched band, `w` half its width, `h` its rise, `b` its thickness */
const archBand = (t: BuildingTools, f: FR, s: number, y: number, w: number, h: number, b: number, d: number, col: Col, out: number) => {
  const q = (a: number, r: number): P2 => [(w + r) * Math.cos(a), (h + r) * Math.sin(a)], n = 16;
  poly(t, f.f, s, y, [...Array.from({length: n + 1}, (_, k) => q(Math.PI * k / n, b)), ...Array.from({length: n + 1}, (_, k) => q(Math.PI * (n - k) / n, 0))], d, col, out);
};

export function buildBeursstraat35(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- Beursstraat 3: black, two storeys of joined windows in white
    const L = beurs3.L, c = [1.78, 3.0, 4.22, 5.44], w = 1.06, m = 3.61, W = 5.1;
    houses.push({k: 0, tag, at: beurs3, wall: C.black,
      wins: [...cells(c, w, [[3.55, 6.1], [7.0, 8.4]], SASH(2, 2, {edge: 0.05})), at(1.36, 0.72, [0.12, 2.65], DOOR()), at(2.32, 0.7, [0.95, 2.65], SASH(2, 3, DF)), at(3.6, 1.5, [0.12, 2.65], DOOR()), at(4.88, 0.7, [0.95, 2.65], SASH(2, 3, DF)), at(5.84, 0.72, [0.12, 2.65], DOOR())],
      shell: {ridge: 10.15, eaves: 10.05, run: 0.4, depth: 13},
      extra: (t, f) => {
        for (const y of [[3.5, 6.2], [6.95, 8.5]] as P2[]) { for (let k = 0; k <= 4; k++) slab(t, f.f, m - W / 2 + 0.06 + (W - 0.12) * k / 4, y[0], 0.14, y[1] - y[0], 0.1, C.stone, 0); slab(t, f.f, m, y[1], W + 0.06, 0.12, 0.14, C.stone, 0); }
        slab(t, f.f, m, 2.75, W + 0.1, 0.72, 0.14, C.stone, 0); slab(t, f.f, m, 6.42, W + 0.5, 0.4, 0.3, C.stone, 0); slab(t, f.f, m, 6.82, W + 0.62, 0.09, 0.38, C.stone, 0);
        puiPosts(t, f, [[0.92, 0.12], [1.86, 0.14], [2.76, 0.16], [4.44, 0.16], [5.34, 0.14], [6.28, 0.12]], 0.05, 2.75, C.stone, 0.08);
        for (const s of [2.32, 4.88]) slab(t, f.f, s, 0.12, 0.72, 0.8, 0.08, C.stone, 0);
        for (const e of [-1, 1]) slab(t, f.f, 3.6 + e * 0.37, 0.3, 0.5, 1.2, 0.03, C.iron, -0.14);
        // the black moulding under the roof edge on its little blocks
        for (let k = 0; k < 7; k++) slab(t, f.f, 0.5 + (L - 1) * k / 6, 9.42, 0.13, 0.32, 0.2, C.iron, 0);
        longBand(t, f, 0, L, 9.74, 9.92, 0.2, C.iron); longBand(t, f, 0, L, 9.92, 10.12, 0.32, C.iron);
      }});
  }
  { // ---- Beursstraat 5: the Frisco Inn
    const L = beurs5.L, c = [1.62, 4.02], w = 1.42, m = L / 2;
    houses.push({k: 1, tag, at: beurs5, wall: C.cream,
      wins: [...cells(c, w, [[5.3, 7.55], [8.65, 9.85]], SASH(2, 2, DF)).map((v): Win => ({...v, head: {spring: v.y[1] - 0.1, segmental: true}})), at(1.95, 2.9, [0.55, 3.0], SHOP(3, [], C.dark)), at(4.25, 1.15, [0.12, 3.0], DOOR())],
      shell: {ridge: 13.45, eaves: 13.35, run: 0.4, depth: 13}, cornice: {y: [10.75, 11.55, 12.25], proj: 0.62},
      extra: (t, f) => {
        // the storey on the lijst
        slab(t, f.f, m, 12.27, L, 1.02, 0.05, C.blue, 0); longBand(t, f, 0, L, 13.29, 13.47, 0.16, C.stone);
        for (const s of c) { slab(t, f.f, s, 12.42, 1.56, 0.62, 0.1, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.37, 12.49, 0.64, 0.48, 0.05, C.glass, 0.1); }
        sills(t, f, c, w, [5.3, 8.65], C.stone); for (const s of c) for (const y of [5.42, 8.75]) windowRail(t, f, s, w - 0.1, y, 0.34, C.iron, {out: 0.05, bars: 2});
        anchors(t, f, [0.32, 2.82, 5.35].flatMap(s => [[s, 8.1], [s, 10.35]] as P2[]), C.iron); for (const s of c) drawHoistBeam(t, f, s, 11.35, {c: C.iron, hookC: C.iron, reach: 0.75, out: 0.05, hook: {}});
        // the pui: cream corner posts, a dark arched light with its white tracery, the name over it
        for (const s of [0.24, L - 0.24]) { slab(t, f.f, s, 0.05, 0.42, 4.15, 0.12, C.cream, 0); slab(t, f.f, s, 0.05, 0.5, 0.95, 0.2, C.cream, 0); lumps(t, f.f, s, 3.95, 0.14, [[0, 0, 0.17, 1, 1.5, 0.4], [0, 0.45, 0.12, 1.2, 1, 0.4]], C.iron); }
        poly(t, f.f, m, 3.32, Array.from({length: 17}, (_, k): P2 => [2.25 * Math.cos(Math.PI * k / 16), 0.92 * Math.sin(Math.PI * k / 16)]), 0.05, C.glass, 0);
        archBand(t, f, m, 3.32, 2.2, 0.88, 0.14, 0.12, C.stone, 0); for (const e of [-1, 1]) archBand(t, f, m + e * 1.25, 3.32, 0.72, 0.6, 0.07, 0.05, C.stone, 0.05); slab(t, f.f, m, 3.32, 0.08, 0.86, 0.05, C.stone, 0.05);
        slab(t, f.f, m, 3.12, 4.7, 0.2, 0.16, C.stone, 0);
        longBand(t, f, 0, L, 5.02, 5.14, 0.2, C.stone); slab(t, f.f, m, 4.42, 3.3, 0.56, 0.05, C.stone, 0); letters(t, f.f, 'FRISCO INN', m, 4.53, 0.07, 0.047, 0.04, C.blue, 0.05);
        // the awning, rolled half out
        for (let k = 0; k < 4; k++) slab(t, f.f, m, 2.98 - k * 0.07, 4.6, 0.09, 0.24, C.dark, 0.17 + k * 0.23);
      }});
  }
  { // ---- Warmoesstraat 68: grey stone with rusticated corners
    const L = warm68.L, c = [1.36, 3.42, 5.46], w = 1.34, m = c[1];
    houses.push({k: 2, tag, at: warm68, wall: C.ashlar,
      wins: [...cells(c, w, [[5.0, 7.0], [7.95, 9.75], [10.7, 12.35]], SASH(2, 2, E)), retailBay(c[0], 1.5, [0.75, 2.75], {signs: {}, door: false}), retailBay(c[2], 1.5, [0.75, 2.75], {signs: {main: {y0: 2.76, y1: 2.9, outM: 0.02}}, door: false}), ...cells([c[0], c[2]], 1.5, [[2.88, 4.05]], SASH(4, 2, E)), at(m, 1.5, [0.12, 2.75], DOOR()), at(m, 1.5, [2.88, 4.05], SASH(2, 1, E))],
      shell: {ridge: 15.6, eaves: 13.25, run: 3, depth: 11}, cornice: {y: [12.6, 12.95, 13.3], proj: 0.45},
      extra: (t, f) => {
        for (const s of [0.27, L - 0.27]) for (let k = 0; k < 27; k++) slab(t, f.f, s, 0.08 + k * 0.46, k % 2 ? 0.44 : 0.52, 0.41, 0.07, C.ashlar, 0);
        for (const s of [(c[0] + c[1]) / 2, (c[1] + c[2]) / 2]) slab(t, f.f, s, 4.75, 0.5, 7.85, 0.08, C.ashlar, 0);
        for (const y of [7.42, 10.17]) longBand(t, f, 0.55, L - 0.55, y, y + 0.16, 0.12, C.ashlar); sills(t, f, c, w, [5.0, 7.95, 10.7], C.hard);
        puiPosts(t, f, [[0.62, 0.2], [2.38, 0.3], [4.45, 0.3], [6.2, 0.2]], 0.05, 4.15, C.stone, 0.12); longBand(t, f, 0.5, L - 0.5, 4.15, 4.42, 0.12, C.stone); longBand(t, f, 0.45, L - 0.45, 4.42, 4.55, 0.32, C.stone); slab(t, f.f, m, 4.2, 2.3, 0.42, 0.4, C.stone, 0);
        lumps(t, f.f, m, 2.98, -0.12, [[0, 0.05, 0.12, 3.6, 0.7, 0.4], [0, 0.18, 0.1, 1.6, 1.3, 0.4]], C.iron); for (const [s, y] of [[(c[0] + c[1]) / 2, 7.75], [(c[1] + c[2]) / 2, 7.75], [(c[0] + c[1]) / 2, 10.5], [(c[1] + c[2]) / 2, 10.5]]) lumps(t, f.f, s, y, 0.1, [[0, 0, 0.14, 1, 1, 0.8]], C.ashlar);
      }});
  }
  { // ---- Warmoesstraat 70: dark brick
    const L = warm70.L, c = [0.95, 2.48, 4.0], w = 1.06;
    houses.push({k: 3, tag, at: warm70, wall: C.black, pui: [4.55, C.stone],
      wins: [...cells(c, w, [[5.0, 7.2], [8.1, 10.15], [11.1, 12.3]], SASH(2, 2, E)), at(0.95, 0.95, [0.12, 2.6], DOOR()), retailBay(2.55, 1.5, [0.12, 2.6], {signs: {main: {y0: 3.95, y1: 4.35, outM: 0.1}}}), at(4.12, 0.95, [0.12, 2.6], DOOR()), at(0.95, 0.95, [2.75, 3.85], SASH(1, 1, DF)), at(2.55, 1.5, [2.75, 3.85], SASH(1, 1, DF)), at(4.12, 0.95, [2.75, 3.85], SASH(1, 1, DF))],
      shell: {ridge: 15.6, eaves: 13.35, run: 2.6, depth: 11.2}, cornice: {y: [12.65, 13.0, 13.4], proj: 0.45},
      extra: (t, f) => { sills(t, f, c, w, [5.0, 8.1, 11.1], C.hard); longBand(t, f, 0, L, 4.4, 4.58, 0.2, C.stone); anchors(t, f, [0.2, 1.72, 3.24, 4.8].flatMap(s => [[s, 7.7], [s, 10.65]] as P2[]), C.iron); }});
  }
  const src = onOnePlane(halves, [{k: 0, at: beurs3}, {k: 1, at: beurs5}, {k: 2, at: warm68, tol: 0.7}, {k: 3, at: warm70}]);
  canalRow(b, src, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
