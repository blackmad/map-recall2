/**
 * The school of 1984 on the Zaandijkstraat, the boat club with its round domed room on the Hobbemakade, the flats with the steel tulip on
 * the Marcantilaan and the garages with the old gabled house behind them on the Veemarkt.
 *
 * Metres read off grids over the panoramas of 2016 to 2025, CC BY 4.0, scaled on the 3DBAG roofs and the BAG outlines. Heights are game
 * heights, so each model is lifted to the ground at its origin. Guessed: walls on the inner courts, and the back of the round room.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {wordOutlines} from './letter-outlines';
import {put, type Frame} from './nearbar-kit';
import {balcony, pipe, slab, type P2} from './modern-front-kit';
import {extrude, pitched, span, sunk, type Light} from './plain-front-kit';
import {solid} from './timber-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {yard} from './antoniesbreestraat-builder';
import {each, lineAt, side} from './amsteldijk-stirumstraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.1} as const, red = {frame: 'red', edge: 0.07} as const;

/** Lower-case letters on a wall, centred on `t` with their feet at `y`; `raised` adds the sides, for letters read one by one. */
function wallWord(b: BuildingTools, f: Frame, text: string, t: number, y: number, height: number, width: number, raised: boolean) {
  const v: number[] = [], D = 0.05;
  for (const part of wordOutlines(text, height, width).parts) {
    for (const tri of part.tris) for (const p of tri) v.push(p[0], p[1], D);
    if (raised) for (const ring of part.rings) ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; v.push(...p, D, ...p, 0, ...q, 0, ...p, D, ...q, 0, ...q, D); });
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); put(b, f, g, t, y, 0, 'concrete');
}

export function buildModernZaandijkstraat(tools: BuildingTools) {
  const b = up(tools, -0.22, 0), s = lineAt(b, [-3530.498, 2414.801])([-3498.83, 2415.92], [-3508.13, 2435.19]), TOP = 12.3;
  // glass under white lintels down to the pavement, a pale board at its foot and a row of small lights on top
  const glassBays: [number, number, number, number[]][] = [[1.35, 2.95, 2, [0.72, 2.62]], [4.3, 6.55, 3, [0.72, 2.62]], [7.35, 9.65, 3, [0.72, 2.62]], [11.75, 13.6, 2, [0.72, 2.62]], [14.4, 16.95, 3, [0.72, 2.62]], [18.5, 19.75, 2, [0.72, 2.62]]];
  // the high front: three pairs of tall windows under white hoods, with a red pipe through the middle of each
  const mid = [3.5, 10.65, 17.85];
  s.body([[0, 0], [21.4, 0], [21.4, 12.4], [0, 12.5]], -9, TOP, 'brick', {
    0: [...mid.flatMap(m => [...([[m - 2.0, m - 0.25], [m + 0.3, m + 2.0]] as P2[]).map(([p, q], i) => span(p, q, 7.95, 2.95, {...red, at: [i ? 0.6 : 1.1], bars: i ? [1.8] : [1.8]})), span(m - 0.85, m - 0.25, 6.15, 1.72, dark), span(m + 0.3, m + 0.9, 6.15, 1.72, dark)]),
      ...glassBays.map(([p, q, cols, bars]) => span(p, q, 0.06, 3.3, {...pale, cols, bars, depth: 0.35, sill: false})), span(0.6, 1.3, 0.06, 3.3, {...pale, cols: 1, bars: [2.62], depth: 0.35, sill: false}), span(19.8, 20.55, 0.06, 3.3, {...pale, cols: 1, bars: [2.62], depth: 0.35, sill: false})],
    2: yard(21, [8.6]), 3: yard(12, [2.0, 5.2, 8.6])});
  for (const m of mid) {
    s.body(s.box(m - 2.15, m + 2.15, -0.62, 0.03), 11.0, 12.45, 'stone', {}, 'greyBrick'); for (let i = 1; i < 6; i++) slab(b, s.fr([m - 2.15, -0.62], [m + 2.15, -0.62]).f, 2.15, 11.0 + i * 0.24, 4.26, 0.03, 0.06, 'concrete', -0.015);
    pipe(b, s.F, m, 0.2, 10.98, 'red');
  }
  for (const [p, q] of [[0.55, 3.0], [4.15, 9.8], [11.6, 17.1], [18.4, 20.6]]) slab(b, s.F.f, (p + q) / 2, 3.5, q - p, 0.24, 0.07, 'stone', -0.02);
  for (const [p, q] of glassBays) slab(b, s.F.f, (p + q) / 2, 0.14, q - p - 0.18, 0.6, 0.04, 'stone', -0.31);
  // a red light in the top row of every bay, and the entrances at both ends of the front: pale doors beside the glass
  for (const [p, q] of [[1.44, 2.13], [5.05, 5.75], [7.45, 8.15], [11.84, 12.65], [15.3, 16.05], [18.6, 19.1]]) for (const [t, y, w, h] of [[(p + q) / 2, 2.74, q - p, 0.07], [(p + q) / 2, 3.21, q - p, 0.07], [p + 0.035, 2.74, 0.07, 0.54], [q - 0.035, 2.74, 0.07, 0.54]]) slab(b, s.F.f, t, y, w, h, 0.05, 'red', -0.29);
  for (const [p, q] of [[6.55, 7.35], [13.6, 14.4]]) slab(b, s.F.f, (p + q) / 2, 0.03, q - p, 3.36, 0.05, 'stone', -0.02);
  // low planters in front of the two wide bays
  for (const [p, q] of [[5.7, 8.6], [13.2, 15.6]]) s.body(s.box(p, q, -0.45, 0.03), -9, 0.55, 'brick', {});
  // the closed garden wall that fills the gap to the old school
  s.body([[-3.9, 0], [0.02, 0], [0.02, 0.35], [-3.9, 0.35]], -9, 7.7, 'brick', {});
  // the name of the school runs over the whole front, with loose letters of the alphabet scattered above it
  for (const [w, p, q] of [['bre', 1.6, 3.2], ['de', 3.85, 4.95], ['school', 5.55, 8.9], ['el', 9.65, 10.4], ['isabeth-pau', 11.2, 17.45], ['lus', 18.2, 19.75]] as [string, number, number][]) wallWord(b, s.F.f, w, (p + q) / 2, 4.5, 0.68, q - p, false);
  for (const [c, t, y] of [['o', 0.6, 9.0], ['d', 1.85, 6.35], ['e', 5.25, 7.15], ['h', 6.95, 10.85], ['c', 7.65, 8.05], ['s', 8.35, 6.35], ['e', 12.75, 6.3], ['l', 13.95, 10.1], ['r', 15.4, 7.3], ['o', 19.4, 6.45], ['b', 20.7, 8.1]] as [string, number, number][]) wallWord(b, s.F.f, c, t, y, 0.68, 0.7, true);
  // the low link and the long wing of classrooms behind it
  const L: P2[] = [[21.41, 1.56], [24.32, 1.55], [24.35, 13.66], [23.29, 13.67], [23.3, 16.4], [0.03, 16.67], [0.03, 12.52], [21.41, 12.42]];
  s.body(L, -9, 7.85, 'brick', {1: [span(3.0, 3.6, 1.7, 1.9, dark), span(3.95, 4.55, 1.7, 1.9, dark), span(8.6, 9.4, 5.0, 2.35, pale), span(9.8, 10.6, 5.0, 2.35, pale)], 4: yard(23, [1.4, 4.8]).filter(l => l.t > 12.5)});
  const gap = side(b, s, L[1], L[2]); for (const [c, t, y] of [['s', 1.4, 4.2], ['u', 2.2, 5.9], ['a', 5.4, 6.7], ['u', 7.0, 3.5], ['p', 9.6, 4.1]] as [string, number, number][]) wallWord(b, gap.F.f, c, t, y, 0.6, 0.7, true);
  const C: P2[] = [[23.3, 16.42], [24.36, 16.2], [24.41, 48.93], [12.6, 48.95], [12.35, 16.68]], T = 9.2;
  /** Every classroom has a pale strip with a window at both ends of its brick wall. */
  const strips: Light[] = [0, 9.0, 17.85, 26.75].flatMap(t => [0.35, 5.05].flatMap(d => [span(t + d, t + d + 0.55, 5.9, 1.75, pale), span(t + d - 0.02, t + d + 0.8, 1.5, 1.8, pale)]));
  s.body(C, -9, T, 'brick', {1: strips, 3: yard(32, [1.4, 5.6]).filter(l => l.t > 10.5)});
  const e = side(b, s, C[1], C[2]);
  for (const t of [0, 9.0, 17.85, 26.75]) for (const d of [0.35, 5.05]) { for (const [y, h] of [[7.72, 1.35], [3.45, 2.35], [0.3, 1.12]]) slab(b, e.F.f, t + d + 0.28, y, 0.6, h, 0.06, 'stone', -0.015); }
  // the white timber bays that hang out between the classrooms
  for (const v of [5.98, 14.85, 23.7]) {
    const bay = e.fr([v, -0.92], [v + 3.05, -0.92]).f;
    e.body([[v, 0.03], [v, -0.92], [v + 3.05, -0.92], [v + 3.05, 0.03]], 3.55, 10.1, 'stone', {1: [span(0.35, 2.7, 6.2, 2.3, {...red, cols: 3, bars: [1.75]})]}, 'greyBrick'); for (const y of [3.95, 4.4, 4.85, 5.3, 5.75, 8.9, 9.35, 9.8]) slab(b, bay, 1.52, y, 3.0, 0.03, 0.06, 'concrete', -0.015);
    e.body(e.box(v + 0.25, v + 2.8, -0.3, 0.03), -9, 3.5, 'greyBrick', {0: [span(0.25, 2.3, 0.15, 2.9, {...red, cols: 2, bars: [2.1]})]});
  }
  // the entrance under white boards at the far end, with red doors
  const N: P2[] = [[23.35, 48.95], [23.36, 53.97], [24.42, 54.0], [24.42, 54.32], [15.4, 54.3], [15.62, 48.97]], n = side(b, s, N[0], N[1]);
  s.body(N, -9, 8.4, 'stone', {0: [span(0.35, 4.75, 6.1, 1.75, {...red, cols: 4, bars: [1.3]}), span(0.5, 4.6, 0.1, 2.9, {...red, at: [0.95, 1.9, 2.2, 3.15], bars: [2.3]})]});
  for (const y of [4.5, 4.95, 5.4, 5.85]) slab(b, n.F.f, 2.5, y, 4.7, 0.03, 0.06, 'concrete', -0.015); slab(b, n.F.f, 2.5, 3.55, 5.0, 0.45, 0.9, 'stone', -0.03);
  s.body([[-2.04, 39.85], [12.36, 39.85], [12.58, 48.96], [15.6, 48.97], [15.38, 54.28], [-2.2, 52.7]], -9, 4.7, 'brick', {0: yard(14, [1.2]), 4: yard(17.6, [1.2])});
  s.body([[-2.06, 46.35], [-2.24, 52.68], [-16.31, 51.17], [-21.83, 47.49], [-18.56, 42.59], [-15.32, 44.76]], -9, 3.4, 'brick', {1: yard(14, [1.0]), 2: yard(6.6, [1.0]), 5: yard(13, [1.0]), 3: yard(5.8, [1.0])});
}

export function buildModernHobbemakade122(tools: BuildingTools) {
  const b = sunk(tools, 0.1, -1.3), s = lineAt(b, [-3166.281, -1850.325])([-3175.26, -1870.16], [-3140.16, -1873.44]), DECK = 2.3;
  // the workshops at the water: broad windows between white posts, under the deck
  const R: P2[] = [[0, 0], [35.25, 0], [35.25, 22.9], [-0.35, 22.36]], low = (p: number, q: number): Light => span(p, q, 0.05, 1.6, {...pale, cols: Math.round((q - p) / 0.85), bars: [0.5, 1.05]});
  s.body(R, -9, DECK, 'brick', {0: [span(1.6, 4.1, -0.95, 2.55, {frame: 'greyBrick', back: 'greyBrick', depth: 0.5}), low(6.7, 9.3), low(11.9, 14.3), low(16.8, 19.3), low(21.8, 24.2), span(25.6, 29.9, -0.95, 2.6, {...dark, cols: 4, bars: [1.8]}), low(31.7, 34.2)], 1: [low(2.6, 6.9), low(9.0, 12.4), low(13.6, 17.9)]});
  for (const [i, L, ts] of [[0, 35.25, [5.5, 10.6, 15.4, 20.4, 25.3, 30.4]], [1, 22.9, [2.0, 8.0, 13.0, 18.6]]] as [number, number, number[]][]) {
    const l = side(b, s, R[i], R[i + 1]); for (const t of ts) slab(b, l.F.f, t, -2.0, 0.32, 4.05, 0.14, 'stone', -0.02);
    slab(b, l.F.f, L / 2, DECK - 0.22, L - 0.04, 0.3, 0.32, 'stone', -0.05);
    if (i) continue; for (const y of [2.75, 3.2]) slab(b, l.F.f, L / 2, y, L - 0.2, 0.05, 0.05, 'ochre', 0.12); for (let k = 0; k < 24; k++) slab(b, l.F.f, 0.2 + k * 1.51, DECK + 0.05, 0.05, 0.9, 0.05, 'ochre', 0.12);
  }
  // the middle of the pavilion in brick, with the zinc wings that rise to both ends
  s.body([[10.35, 9.6], [25.0, 9.6], [25.0, 18.4], [10.35, 18.4]], DECK, 5.05, 'brick', {0: [span(0.6, 2.7, 2.95, 1.3, {...pale, cols: 3}), span(12.4, 14.2, 2.95, 1.3, {...pale, cols: 3})], 2: [span(0.35, 5.1, 2.4, 2.2, {...pale, cols: 4, bars: [1.45]}), span(5.5, 10.4, 2.4, 2.2, {...pale, cols: 4, bars: [1.45]}), span(11.8, 13.3, 2.8, 1.4, {...pale, cols: 1})]});
  const mid = side(b, s, [25.0, 18.4], [10.35, 18.4]); for (const t of [0.12, 5.3, 10.65]) mid.body(mid.box(t - 0.13, t + 0.13, -0.35, 0.02), DECK, 5.04, 'stone');
  s.body([[10.4, 9.35], [24.95, 9.35], [24.95, 18.65], [10.4, 18.65]], 5.03, 5.25, 'stone');
  for (const [p, q, v0, v1, hi, k] of [[1.1, 10.37, 0.75, 18.6, 6.4, 0], [24.98, 35.05, 1.95, 19.0, 6.4, 1]]) {
    const W = q - p, glassy = k ? span(2.1, W - 0.3, 2.45, 2.4, {...dark, cols: 6}) : span(0.3, W - 2.9, 2.45, 2.4, {...dark, cols: 5});
    s.body([[p, v0], [q, v0], [q, v1], [p, v1]], DECK, 5.0, 'concrete', {0: [glassy], 1: k ? [span(5.2, 6.1, 2.5, 2.3, dark), span(8.3, 10.2, 2.5, 2.3, {...dark, cols: 2}), span(13.0, 13.9, 2.5, 2.3, dark)] : [], 3: k ? [] : [span(4.0, 6.0, 2.6, 2.0, {...dark, cols: 2}), span(10.0, 12.0, 2.6, 2.0, {...dark, cols: 2})]});
    // on the street side these ends are brick
    const l = side(b, s, [q, v1], [p, v1]); l.body(l.box(k ? 0.9 : 0.05, k ? W - 0.05 : 6.1, -0.28, 0.02), DECK, 4.98, 'brick', {0: k ? [span(2.1, 2.9, 2.35, 2.1, {...pale, back: 'greyBrick'}), span(3.5, 4.4, 2.95, 1.2, pale), span(7.75, 8.1, 2.5, 1.6, pale)] : [span(1.6, 2.65, 2.9, 1.3, pale), span(3.1, 3.9, 2.35, 2.1, {...pale, back: 'greyBrick'})]});
    extrude(b, s.P, k ? [[p, 4.99], [q, 4.99], [q, hi], [p, 5.2]] : [[p, 4.99], [q, 4.99], [q, 5.2], [p, hi]], 'v', v0, v1, 'concrete');
    const f = s.fr([p, v0], [q, v0]).f; for (let i = 0; i < 6; i++) slab(b, f, k ? 0.25 + i * 0.3 : W - 2.6 + i * 0.45, DECK + 0.1, 0.06, 2.6, 0.06, 'greyBrick', -0.01);
    if (k) for (const v of [6.2, 13.0]) s.body(s.box(34.9, 35.25, v, v + 0.3), DECK, 7.2, 'concrete');
  }
  // the round room: a white ring of windows over glass doors, under a shallow dome
  const C: P2 = [20.1, 12.3], N = 16, ringAt = (r: number): P2[] => each(N, i => [C[0] + r * Math.cos((i + 0.5) * 2 * Math.PI / N), C[1] + r * Math.sin((i + 0.5) * 2 * Math.PI / N)]), w = 2 * 5.05 * Math.sin(Math.PI / N);
  s.body(ringAt(5.05), DECK, 5.3, 'stone', Object.fromEntries(each(N, i => [i, [span(0.12, w - 0.12, 2.4, 2.35, {...pale, edge: 0.08, cols: 2, bars: [1.8]})]])));
  s.body(ringAt(5.4), 5.28, 5.5, 'stone'); s.body(ringAt(4.7), 5.48, 6.7, 'stone', Object.fromEntries(each(N, i => [i, i % 2 ? [] : [span(0.35, w - 0.5, 5.75, 0.6, {...dark, cols: 1})]])));
  const at = (r: number, y: number) => ringAt(r).map((p): [number, number, number] => { const q = s.P.A(...p); return [q[0], y, q[1]]; });
  for (const [[r0, y0], [r1, y1]] of [[[5.05, 6.68], [4.1, 7.55]], [[4.1, 7.55], [2.7, 8.3]], [[2.7, 8.3], [0.35, 8.8]]] as [P2, P2][]) solid(b, at(r0, y0), at(r1, y1), 'slate');
  // the little gabled porch and the fence along the street
  const f = side(b, s, R[2], R[3]); f.body(f.box(6.45, 8.55, 1.6, 3.9), DECK, 4.5, 'stone', {0: [span(0.4, 1.7, 2.35, 2.0, {...pale, cols: 2, back: 'greyBrick'})]}); pitched(b, f.P, [6.35, 8.65, 1.4, 3.95], 4.48, {kind: 'pitched', ridge: 5.1, c: 'concrete', across: true, over: 0.05}, 'stone');
  slab(b, f.F.f, 17.8, DECK - 0.3, 35.5, 0.22, 0.2, 'stone', -0.03); slab(b, f.F.f, 17.8, -2.0, 35.5, DECK + 1.75, 0.12, 'concrete', -0.02);
  for (const y of [2.8, 3.2]) slab(b, f.F.f, 17.8, y, 35.2, 0.05, 0.05, 'stone', -0.06); for (let k = 0; k < 24; k++) slab(b, f.F.f, 0.2 + k * 1.51, DECK - 0.02, 0.05, 0.95, 0.05, 'stone', -0.06);
}

export function buildModernMarcantilaan57(tools: BuildingTools) {
  const b = up(tools, -0.41, 0), s = lineAt(b, [-4273.546, 1012.94])([-4281.56, 1005.84], [-4267.94, 1007.82]), rows = [3.95, 6.65, 9.35], LOW = 11.7, HIGH = 14.4;
  const win = (p: number, q: number, ys = rows, h = 1.35, cols = Math.max(1, Math.round((q - p) / 0.85))): Light[] => ys.map(y => span(p, q, y, h, {...pale, cols, sill: 'stone'}));
  const R: P2[] = [[-3.29, 2.01], [0, 2.01], [0, 0], [13.76, 0], [13.77, 1.98], [17.03, 1.98], [17.04, 11.98], [9.74, 11.98], [9.74, 13.19], [6.65, 13.19], [6.65, 11.99], [-2.68, 11.99], [-2.68, 5.01], [-3.29, 5.01]], all = [1.25, ...rows];
  const faces: Record<number, Light[]> = {0: win(1.55, 2.85), 2: [...win(0.95, 2.85, all), ...win(5.75, 6.45), ...win(8.0, 8.65), ...win(11.6, 13.5, all), ...all.flatMap(y => [span(3.05, 5.5, y - 0.35, 2.05, {...pale, cols: 3}), span(8.85, 11.3, y - 0.35, 2.05, {...pale, cols: 3})])], 4: win(2.25, 2.95), 5: [...win(0.75, 2.1), ...win(5.95, 6.75), ...win(8.15, 9.4), span(0.4, 2.5, 0.1, 2.7, {frame: 'greyBrick', depth: 1.1}), span(3.2, 7.2, 0.1, 2.7, {frame: 'greyBrick', cols: 2, depth: 1.1}), span(7.9, 9.6, 0.1, 2.7, {frame: 'greyBrick', depth: 1.1})],
    6: [...win(0.45, 1.1, all), ...win(4.85, 6.65, all)], 8: win(0.9, 2.1, all), 10: [...win(1.3, 2.55, all), ...win(3.6, 5.45, all), ...win(6.75, 8.0, all)]};
  s.body(R, -9, LOW, 'brick', faces);
  // the top floor stands back behind a terrace on the street side
  const U: P2[] = [[0.2, 3.1], [13.5, 3.1], [13.6, 11.93], [0.1, 11.95]];
  s.body(U, LOW - 0.02, HIGH, 'brick', {0: [span(1.2, 3.4, 11.8, 2.05, {...pale, cols: 3}), span(9.6, 11.8, 11.8, 2.05, {...pale, cols: 3})], 1: win(3.0, 4.4, [12.0]), 2: [...win(1.0, 2.3, [12.05]), ...win(8.2, 9.5, [12.05]), ...win(10.6, 12.4, [12.05])], 3: win(3.4, 4.7, [12.05])});
  s.body(s.box(6.5, 9.45, 2.6, 7.2), LOW - 0.02, 15.75, 'brick'); s.body([[0.1, 2.95], [13.6, 2.95], [13.7, 12.05], [0.0, 12.07]], HIGH - 0.02, HIGH + 0.1, 'stone');
  for (const [e, ls] of Object.entries(faces)) { const i = Number(e), l = side(b, s, R[i], R[(i + 1) % R.length]); for (const w of ls) if (w.h < 1.5) slab(b, l.F.f, w.t, w.y + w.h + 0.02, w.w + 0.25, 0.16, 0.07, 'stone', -0.02); }
  for (const i of [0, 2, 4, 5]) { const l = side(b, s, R[i], R[i + 1]); slab(b, l.F.f, l.L / 2, LOW - 0.08, l.L - 0.02, 0.16, 0.08, 'stone', -0.03); }
  // white balconies with round corners on one pale post each
  const f = side(b, s, R[2], R[3]);
  for (const t of [2.75, 8.6]) { for (const y of rows) balcony(b, f.F, t, 2.95, 1.35, y - 0.4, {slab: 'stone', slabT: 0.42, railH: 0.98, steps: 4, rLeft: 0.6, rRight: 0.6, rail: 'stone'}); f.body(f.box(t + 1.38, t + 1.6, -1.1, -0.88), -9, 12.4, 'stone'); for (const y of [12.15, 12.5]) slab(b, f.F.f, t + 1.45, y, 2.9, 0.05, 0.05, 'stone', -0.06); }
  // the pale beam over the open ground floor, and the steel tulip that climbs three floors
  const g = side(b, s, R[5], R[6]); slab(b, g.F.f, 5.0, 2.95, 9.9, 0.42, 0.5, 'stone', -0.05); for (const t of [2.85, 7.55]) g.body(g.box(t - 0.2, t + 0.2, -0.42, -0.02), -9, 2.97, 'stone');
  const tulip: P2[][] = [[[4.02, 3.45], [4.2, 3.45], [4.28, 7.7], [4.06, 7.7]], [[4.18, 7.68], [4.55, 7.95], [4.68, 8.5], [4.62, 9.25], [4.4, 8.98], [4.15, 9.35], [3.92, 8.98], [3.66, 9.25], [3.6, 8.5], [3.75, 7.95]], [[4.02, 4.6], [4.03, 5.8], [3.72, 7.3], [3.45, 7.7], [3.52, 6.4]], [[4.24, 5.0], [4.62, 6.4], [5.3, 7.9], [5.75, 8.75], [4.85, 8.2], [4.45, 7.0]]];
  tulip.forEach((p, i) => extrude(b, g.P, p, 'v', -0.16 - i * 0.012, -0.06, 'stone'));
}

export function buildModernVeemarkt44(tools: BuildingTools) {
  const b = up(tools, -0.38, 0), s = lineAt(b, [168.785, 124.361])([191.15, 114.54], [190.84, 148.74]), TOP = 7.8;
  const hi = (p: number, q: number): Light => span(p, q, 5.55, 1.4, {...dark, cols: Math.round((q - p) / 0.95), bars: [0.95]}), tall = (p: number, q: number): Light => span(p, q, 0.45, 4.0, {...dark, cols: Math.round((q - p) / 0.95), bars: [1.0, 2.0, 3.0]}), gate = (p: number, q: number): Light => span(p, q, 0.1, 4.3, {frame: 'greyBrick', back: 'stone', depth: 0.25, cols: 1});
  const G: P2[] = [[15.3, 19.05], [19.65, 23.5], [25.2, 28.95], [29.6, 33.4]];
  s.body([[0, 0], [34.16, 0], [34.16, 10.2], [19.0, 10.2], [19.0, 6.4], [-0.08, 6.4]], -9, TOP, 'brick', {0: [...([[1.1, 2.9], [3.6, 6.5], [7.9, 10.7], [12.2, 14.1]] as P2[]).flatMap(([p, q]) => [hi(p, q), tall(p, q)]), ...G.flatMap(([p, q]) => [hi(p, q), gate(p, q)])], 1: [], 5: [span(0.9, 5.6, 5.6, 1.35, {...pale, cols: 5})]});
  // the garage doors: panel joints and a row of small lights
  for (const [p, q] of G) { for (const y of [1.0, 1.75, 3.25, 3.95]) slab(b, s.F.f, (p + q) / 2, y, q - p - 0.25, 0.03, 0.03, 'concrete', -0.24); for (let i = 0; i < 4; i++) slab(b, s.F.f, p + (i + 0.5) * (q - p) / 4, 2.45, 0.62, 0.32, 0.04, 'greyBrick', -0.24); slab(b, s.F.f, (p + q) / 2, 4.45, q - p + 0.2, 0.12, 0.06, 'greyBrick', -0.02); }
  s.body([[-0.04, -0.08], [34.2, -0.08], [34.2, 0.3], [-0.04, 0.3]], TOP - 0.02, TOP + 0.12, 'greyBrick'); for (const t of [7.15, 24.45]) pipe(b, s.F, t, 0.1, TOP - 0.1, 'concrete');
  // the long low hall behind
  const H: P2[] = [[-0.08, 6.42], [18.98, 6.42], [18.98, 10.22], [34.15, 10.22], [34.18, 29.01], [14.1, 29.02], [14.0, 18.75], [-0.14, 18.75]];
  s.body(H, -9, 5.2, 'brick', {3: [], 4: [span(1.2, 2.1, 1.5, 1.6, pale)]}); for (const y of [2.6, 3.9]) { const l = side(b, s, H[4], H[5]); slab(b, l.F.f, l.L / 2, y, l.L - 0.1, 0.14, 0.05, 'ochre', -0.012); }
  // the old house under one tiled roof, its gable to the water garden, with cream boards and dormers
  const O: P2[] = [[-0.3, 18.78], [13.95, 18.78], [13.95, 29.0], [-0.2, 29.0]], door = (l: number): Light => span(l, l + 1.6, 6.05, 2.4, {frame: 'sandstone', edge: 0.12, cols: 2, bars: [1.7]});
  s.body(O, -9, 5.9, 'red', {2: [2.6, 7.6].flatMap(t => [span(t, t + 1.35, 3.2, 1.0, {frame: 'sandstone', edge: 0.1, cols: 3, bars: [0.5]}), span(t, t + 1.35, 4.7, 0.6, {frame: 'sandstone', edge: 0.08, cols: 3})]), 3: [span(2.0, 3.2, 1.2, 1.8, {frame: 'sandstone', edge: 0.1, cols: 2}), span(6.8, 8.0, 1.2, 1.8, {frame: 'sandstone', edge: 0.1, cols: 2})]});
  pitched(b, s.P, [-0.3, 13.95, 18.78, 29.0], 5.88, {kind: 'pitched', ridge: 9.4, c: 'slate', over: 0.45}, 'red');
  const g = side(b, s, O[3], O[0]); g.body(g.box(4.3, 5.9, -0.33, 0.4), 5.95, 8.6, 'red', {0: [{...door(0.12), w: 1.3, t: 0.8}]});
  for (const k of [0, 1]) extrude(b, g.P, k ? [[10.75, 5.55], [10.75, 5.85], [5.11, 9.72], [5.11, 9.4]] : [[-0.5, 5.55], [5.11, 9.4], [5.11, 9.72], [-0.5, 5.85]], 'v', -0.48, -0.06, 'sandstone');
  const back = side(b, s, O[2], O[3]); for (const t of [2.2, 4.6, 7.0, 9.4]) { back.body(back.box(t, t + 1.5, 0.75, 3.2), 6.0, 7.5, 'sandstone', {0: [span(0.14, 1.36, 6.45, 0.85, {frame: 'sandstone', edge: 0.08, cols: 2})]}, 'slate'); }
  slab(b, back.F.f, back.L / 2, 5.6, back.L + 0.2, 0.22, 0.4, 'sandstone', -0.03);
  s.body(s.box(12.9, 13.5, 23.6, 24.2), 8.9, 10.2, 'red');
  // the terrace at the water
  s.body([[1.79, 29.02], [12.7, 29.02], [12.7, 33.6], [1.79, 33.59]], -9, 0.75, 'red', {}, 'stone');
}
