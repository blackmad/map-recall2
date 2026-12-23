import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {balustradeRun} from './canal-front-kit';
import {crest} from './canal-gables';
import {anchors, canalRow, cutOutline, leafDoor, lidDormer, lijst, plainFronts, rowParts, stretch, weldCorners, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-508-512-footprints.json';

/**
 * Keizersgracht 512 to 508 with the corner of the Leidsestraat, one outline on the map: a white front of four french windows on a balcony lid carried by
 * three ornate posts, with the shop behind them; and the black corner house with white stepped blocks round its ground-floor windows and door, two bays and an
 * arched dormer on the Leidsestraat. Upper floors off the car on the bridge of 20 March 2023 (TMX7316010203-003004_pano_0001_000139, raised 0.95 m) and the
 * Leidsestraat of 10 January 2019 (TMX7316010203-001047_pano_0000_001050); the ground floors off the street car of 30 January 2023.
 * The black house stands square to the corner from the first floor up; the map cuts that corner off, here it is square all the way down.
 */
const C = {white: 'ochre', black: 'greyBrick', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', red: 'red'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045}, DF = {frame: C.dark, edge: 0.07}, RF = {frame: C.red, edge: 0.07};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-44', side = 'w02-322', CORNER: P2 = [-2.48, -8.27], END: P2 = [-5.73, -5.77], A = line([12.32, 5.82], CORNER), B = line(CORNER, END), CUT = 10.35;
/** the cut-off corner of the map, made square */
const near = (x: number, z: number) => x > -3.6 && x < -1.4 && z < -7.3, square = (r: number[][]) => r.flatMap(p => (near(p[0], p[1]) ? (Math.abs(p[0] + 1.54) < 0.005 ? [CORNER] : []) : [p]));
const own = source as unknown as RowSource, src = weldCorners({...own, nativeRings: own.nativeRings.map(square)}, 0.09);
const raw = cutOutline(plainFronts(src, [{k: 0, at: A}, {k: 0, at: B}], 0.5), 0, A, [CUT]);

export function buildKeizersgracht508512(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(y => y, C);
  { // ---- 512 and 510: the white front over its porch
    const F = stretch(A, 0, CUT), L = F.L, l = [1.05, 2.6, 4.2], r = [6.15, 7.7, 9.3], c = [...l, ...r], g = [1.65, 3.9, 6.65, 8.8], posts = [0.35, 5.35, L - 0.35];
    houses.push({k: 0, tag, at: F, wall: C.white,
      wins: [...cells(c, 1.1, [[12.05, 13.55], [9.7, 11.3]], SASH(2, 1, {...RF, bars: [1.0]})), ...cells(g, 1.28, [[6.5, 8.7]], SASH(2, 1, {...RF, bars: [1.65]})), ...cells(r, 1.0, [[14.22, 14.5]], SASH(2, 1, RF)), retailBay(3.85, 2.4, [0.25, 2.98], {signs: {main: {y0: 3.02, y1: 3.32, outM: 0.05}}}), retailBay(7.0, 3.0, [0.25, 2.98], {signs: {}}), ...[at(3.85, 2.4, [3.48, 4.85], SASH(8, 3, {...RF, bar: 0.03})), at(7.0, 3.0, [3.48, 4.85], SASH(10, 3, {...RF, bar: 0.03}))], at(9.2, 0.9, [0.2, 2.7], {...DOOR(), frame: C.red}), at(9.2, 0.9, [2.9, 4.8], SASH(3, 5, {...DF, bar: 0.05}))],
      shell: {ridge: 16.7, eaves: 15.3, run: 2.6, depth: 11.4}, cornice: {y: [14.02, 14.95, 15.3], proj: 0.65, t: [0, 5.3], dentils: 0.2},
      extra: (t, f) => {
        lijst(t, f, {y: [13.9, 15.05, 15.45], proj: 0.75, t: [5.3, L], consoles: [5.45, 6.92, 8.5, L - 0.15]}, C.stone); for (const s of [2.65, 7.7]) drawHoistBeam(t, f, s, 15.5, {c: C.stone, hookC: C.dark, reach: 1.2, out: 0.2, hook: {}});
        longBand(t, f, 0, L, 9.05, 9.3, 0.1, C.stone); longBand(t, f, 0, L, 9.3, 9.48, 0.3, C.stone); sill(t, f, c, 1.1, [9.7, 12.05]); for (const s of [0.18, 5.3, L - 0.18]) { slab(t, f.f, s, 6.4, 0.3, 2.65, 0.1, C.stone, 0); slab(t, f.f, s, 8.8, 0.42, 0.26, 0.2, C.stone, 0); } for (const s of g) { windowRail(t, f, s, 1.6, 6.55, 0.75, C.iron, {out: 0.5}); slab(t, f.f, s, 8.72, 1.5, 0.12, 0.08, C.stone, 0); }
        // the balcony lid on its three posts, brackets under it, a vase over each end
        longBand(t, f, 0, L, 4.98, 5.3, 0.62, C.stone); longBand(t, f, 0, L, 5.3, 5.95, 0.52, C.stone); longBand(t, f, 0, L, 5.95, 6.15, 0.72, C.stone); longBand(t, f, 0, L, 6.15, 6.38, 0.86, C.stone); for (let k = 0; k < 13; k++) slab(t, f.f, 0.55 + k * (L - 1.1) / 12, 5.55, 0.18, 0.4, 0.66, C.stone, 0);
        for (const s of posts) { slab(t, f.f, s, 0, 0.46, 1.6, 0.5, C.dark, 0.1); slab(t, f.f, s, 1.6, 0.4, 1.35, 0.44, C.stone, 0.12); slab(t, f.f, s, 2.9, 0.5, 0.14, 0.52, C.stone, 0.1); slab(t, f.f, s, 3.04, 0.3, 1.55, 0.34, C.stone, 0.18); slab(t, f.f, s, 3.75, 0.4, 0.14, 0.44, C.stone, 0.13); slab(t, f.f, s, 4.55, 0.52, 0.45, 0.56, C.stone, 0.1); } for (const s of [0.3, L - 0.3]) crest(t, f.f, s, 6.38, 0.85, 'vase', C.stone, 0.45);
        for (const [s, w] of [[3.85, 2.4], [7.0, 3.0]]) slab(t, f.f, s, 3.36, w + 0.1, 0.12, 0.14, C.red, 0); slab(t, f.f, 1.55, 0.3, 1.75, 1.15, 0.06, C.stone, 0); longBand(t, f, 0.62, 2.5, 0, 0.28, 0.1, C.dark); leafDoor(t, f, 9.2, 0.9, [0.2, 2.65], C.red, 0.2);
      }});
  }
  const rows: P2[] = [[6.4, 8.35], [9.35, 11.35], [12.1, 14.0]], crown: [number, number, number] = [14.6, 15.3, 15.78], glazed = () => SASH(1, 1, {...S, bars: [1.35]});
  /** a stepped white block at an upper corner of an opening */
  const ears = (t: BuildingTools, f: Parameters<typeof longBand>[1], s: number, w: number, y: number) => { for (const e of [-1, 1]) { slab(t, f.f, s + e * (w / 2 + 0.13), y - 0.1, 0.24, 0.5, 0.11, C.stone, 0); slab(t, f.f, s + e * (w / 2 + 0.02), y + 0.12, 0.26, 0.24, 0.13, C.stone, 0); } };
  const upper = (t: BuildingTools, f: Parameters<typeof longBand>[1], c: number[], w: number) => { for (const [a] of rows) for (const s of c) { slab(t, f.f, s, a + 0.45, w - 0.04, 0.05, 0.05, C.stone, 0.01); slab(t, f.f, s, a - 0.1, w + 0.12, 0.1, 0.12, C.stone, 0); } for (const [, z] of rows) for (const s of c) slab(t, f.f, s, z + 0.12, w + 0.2, 0.2, 0.05, C.black, 0); longBand(t, f, 0, f.len, 6.06, 6.26, 0.13, C.stone); };
  { // ---- 508: the black corner house
    const F = stretch(A, CUT, A.L), L = F.L, c = [1.55, 3.8, 8.5], w = 1.58;
    houses.push({k: 1, tag, at: F, wall: C.black,
      wins: [...rows.map(r => cells(c, w, [r], glazed(), 0.08)).flat(), at(1.4, 1.5, [0.2, 2.85], {...DOOR(), cols: 2}), at(1.4, 1.4, [4.1, 5.3], SASH(2, 1, {...S, bars: [0.75]}), {head: {spring: 5.18, segmental: true}}), retailBay(4.9, 3.7, [0.95, 3.16], {signs: {main: {y0: 3.22, y1: 3.56, outM: 0.05}}}), ...cells([3.95, 5.95], 1.35, [[4.05, 5.25]], SASH(1, 1, S), 0.1), at(7.7, 0.75, [1.3, 3.1], SASH(1, 1, S)), at(9.35, 0.72, [4.0, 5.3], SASH(1, 1, S), {head: {spring: 5.15, segmental: true}})],
      shell: {ridge: 18.9, eaves: crown[2] - 0.05, run: 1.5, hip: {left: 0, right: 1.5}, depth: 8.4}, cornice: {y: crown, proj: 0.6},
      extra: (t, f) => {
        upper(t, f, c, w); for (const [a, z] of rows) { slab(t, f.f, 6.15, a, 1.5, 0.1, 0.09, C.black, 0); slab(t, f.f, 6.15, z, 1.5, 0.1, 0.09, C.black, 0); for (const e of [-1, 1]) slab(t, f.f, 6.15 + e * 0.75, a, 0.08, z - a + 0.1, 0.07, C.black, 0); }
        ears(t, f, 1.4, 1.4, 5.3); ears(t, f, 3.95, 1.35, 5.25); ears(t, f, 5.95, 1.35, 5.25); ears(t, f, 9.35, 0.72, 5.3); slab(t, f.f, 1.4, 3.35, 1.95, 0.16, 0.42, C.stone, 0); balustradeRun(t, f.f, 0.5, 2.3, 3.5, {open: true, h: 0.6, col: C.stone, out: 0.24, depth: 0.16, pitch: 0.2, post: 0.16}); slab(t, f.f, 1.4, 2.88, 1.8, 0.45, 0.1, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, 1.4 + e * 0.35, 0.25, 0.62, 2.5, 0.05, C.door, -0.12); for (const e of [-1, 1]) slab(t, f.f, 1.4 + e * 0.86, 0.2, 0.14, 2.7, 0.1, C.stone, 0);
        slab(t, f.f, 4.95, 3.85, 3.9, 0.14, 0.26, C.stone, 0); slab(t, f.f, 4.9, 3.62, 4.0, 0.16, 0.34, C.stone, 0); slab(t, f.f, 4.9, 0.8, 3.95, 0.14, 0.2, C.stone, 0); for (const e of [-1, 1]) { slab(t, f.f, 7.7 + e * 0.47, 1.25, 0.18, 1.9, 0.1, C.stone, 0); slab(t, f.f, 7.7 + e * 0.6, 2.6, 0.3, 0.55, 0.12, C.stone, 0); } slab(t, f.f, 7.7, 3.14, 1.35, 0.28, 0.13, C.stone, 0); slab(t, f.f, 9.3, 3.62, 1.35, 0.35, 0.16, C.stone, 0); slab(t, f.f, 9.5, 2.95, 0.95, 0.68, 0.14, C.stone, 0); longBand(t, f, 0, L, 0, 0.5, 0.08, C.dark); longBand(t, f, 7.3, L, 5.72, 5.9, 0.3, C.stone);
        anchors(t, f, [0.25, 2.68, 5.05, 7.3].flatMap(s => [8.75, 11.7, 14.2].map((v): P2 => [s, v])), C.iron); lidDormer(t, f, 1.95, 15.8, 1.6, 1.15, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: -0.3, back: 1.6, rise: 0.12, foot: 0.05, beam: 1.1});
      }});
  }
  { // ---- its two bays on the Leidsestraat
    const F = B, L = F.L, c = [1.15, 3.0], w = 1.3, m = 2.05;
    houses.push({k: 1, tag: side, at: F, wall: C.black, shell: null,
      wins: [...rows.map(r => cells(c, w, [r], glazed(), 0.08)).flat(), at(0.95, 0.8, [0.3, 2.75], DOOR()), at(0.85, 0.9, [3.95, 5.3], SASH(1, 1, S), {head: {spring: 5.12, segmental: true}}), at(3.05, 1.7, [0.75, 2.9], SASH(2, 1, {...S, bar: 0.05})), at(3.1, 1.2, [4.0, 5.25], SASH(1, 1, S), {head: {spring: 5.15, segmental: true}})],
      extra: (t, f) => {
        lijst(t, f, {y: crown, proj: 0.6, t: [0, m - 0.62]}, C.stone); lijst(t, f, {y: crown, proj: 0.6, t: [m + 0.62, L]}, C.stone); upper(t, f, c, w); lidDormer(t, f, m, 15.0, 1.2, 2.2, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: 0.05, back: 1.6, rise: 0.55, foot: 0.22, bars: [2, 1]}); slab(t, f.f, m, 14.6, 1.24, 0.42, 0.06, C.black, 0);
        ears(t, f, 0.85, 0.9, 5.3); ears(t, f, 3.1, 1.2, 5.25); for (const e of [-1, 1]) { slab(t, f.f, 0.95 + e * 0.52, 0.3, 0.22, 2.55, 0.12, C.stone, 0); slab(t, f.f, 0.95 + e * 0.62, 2.2, 0.36, 0.7, 0.14, C.stone, 0); } slab(t, f.f, 0.95, 2.85, 1.65, 0.4, 0.16, C.stone, 0); slab(t, f.f, 0.9, 3.25, 1.4, 0.42, 0.14, C.stone, 0); slab(t, f.f, 0.9, 3.67, 1.1, 0.2, 0.2, C.stone, 0); slab(t, f.f, 3.05, 3.2, 1.95, 0.2, 0.3, C.stone, 0); slab(t, f.f, 3.05, 2.98, 1.75, 0.2, 0.16, C.iron, 0); slab(t, f.f, 3.05, 0.6, 1.9, 0.13, 0.18, C.stone, 0); longBand(t, f, 0, L, 0, 0.28, 0.08, C.dark); longBand(t, f, 0, 2.1, 5.72, 5.9, 0.3, C.stone);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
