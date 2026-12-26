/**
 * Houthavenkade 45-51 (BAG panden 0363100012243793, 243795, 243797 and 243799, 2015): the quay side of Het Pakhuis, three brown-brick
 * gabled houses with cream portals, French windows and balconies, and a low studio beside them. Read off straightened Gemeente
 * Amsterdam panoramas (2021-2025, CC BY 4.0); heights 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys} from './modern-front-kit';
import {beginParts, box, buildMass, dress, endParts, frontOf, gableWall, placer, plot, rail, saddle, slab, type Design, type Item} from './newbuild-kit';
import source from './houthavenkade-45-51-footprints.json';

const M = 4.77, T0 = 5.6, C = [0, 1, 2].map(k => M * (k + 0.5)), UP = 13.05, E = 14.7, R = 17.9;
const W = (t0: number, t1: number, y0: number, y1: number, cols: number, more: Partial<Item> = {}): Item => ({t: (t0 + t1) / 2, w: t1 - t0, y: [y0, y1], cols, ...more});
/** a cream portal: shop glass and a taupe door under a panel, French windows over it */
const portal = (c: number): Item[] => [W(c - 1.35, c + 0.35, 0.2, 3.1, 1, {bars: [0.18]}), W(c + 0.45, c + 1.35, 0.04, 2.3, 1, {kind: 'door', c: 'copper'}), W(c + 0.45, c + 1.35, 2.45, 3.1, 1),
  W(c - 1.35, c + 1.35, 3.25, 3.75, 1, {kind: 'panel', c: 'copper'}), W(c - 1.35, c + 1.35, 3.85, 6.1, 1, {mull: [0.26, 0.5, 0.74]})];
const FRONT: Design = {wall: 'brick', floors: [0], cols: [], frame: 'copper', base: [2, 'greyBrick'], items: [...C.flatMap(portal), ...C.map(c => W(c - 1.65, c + 1.65, 7.55, 9.35, 4, {frame: 'white'})), ...C.map((c, k) => W(c - 1.65, c + 1.65, k ? 10.1 : 9.85, 12.3, 1, {frame: 'white', mull: [0.26, 0.5, 0.74]}))],
  boxes: C.flatMap(c => [[c - 1.7, c - 1.38, 0, 6.45, 0.08, 'white'], [c + 1.38, c + 1.7, 0, 6.45, 0.08, 'white'], [c - 1.38, c + 1.38, 6.15, 6.45, 0.08, 'white']] as NonNullable<Design['boxes']>)};
const BACK: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: C.flatMap(c => [W(c - 1.4, c + 1.4, 3.4, 5.9, 3, {frame: 'copper'}), W(c - 1.4, c + 1.4, 7.3, 9.4, 3), W(c - 1.4, c + 1.4, 10.1, 12.3, 3), W(c - 1, c + 1, 0.3, 2.6, 2)])};
const SIDE: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [W(3, 4.4, 11.6, 12.3, 1), W(5.4, 6.2, 9, 11.2, 1), W(5, 7, 4.3, 6.4, 2, {frame: 'copper'})]};
const STUDIO: Design = {wall: 'brick', floors: [0], cols: [], frame: 'copper', base: [1.9, 'greyBrick'], items: [W(0.95, 2.85, 0.2, 2.75, 1), W(3, 3.95, 0.04, 2.1, 1, {kind: 'door', c: 'copper'}), W(3, 3.95, 2.2, 2.75, 1)], coping: [0.12, 0.05, 'bronze']};

export function buildHouthavenkade45(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), q = plot([-462.59, 88.78], [-447.3, 101.79]), L = M * 3, deep = 10;
  const p = (t: number, v: number) => q(T0 + t, v);
  beginParts();
  const F = frontOf(at, p(0, 0), p(L, 0)), K = frontOf(at, p(L, deep), p(0, deep));
  buildMass(b, at, {ring: slab(p, 0, L, 0, deep), top: UP, c: 'brick', walls: ['none', 'plain', BACK, SIDE]});
  dress(b, F, FRONT, 0, UP);
  for (const k of [0, 1, 2]) {
    const c = C[k], t0 = M * k, t1 = t0 + M;
    gableWall(b, F, t0, t1, UP, E, R, 'brick', {a: c - 1.65, z: c + 1.65, y0: 13.25, sh: 14.35, tip: 16.2, frame: 'white', cols: 1, bars: [0.45]});
    gableWall(b, K, t0, t1, UP, E, R, 'brick', {a: c - 1.4, z: c + 1.4, y0: 13.25, sh: 14.4, tip: 16, frame: 'white', cols: 2});
    // the pair of taupe doors in every French window
    const doors = (y: number, h: number) => { for (const s of [-1, 1]) for (const [a, e, y0, y1] of [[0.04, 0.24, y, y + h], [0.48, 0.66, y, y + h], [0.24, 0.48, y, y + 0.35], [0.24, 0.48, y + h - 0.2, y + h]]) addPolys(b, F.f, [{pts: s > 0 ? [[c + a, y0, -0.08], [c + e, y0, -0.08], [c + e, y1, -0.08], [c + a, y1, -0.08]] : [[c - e, y0, -0.08], [c - a, y0, -0.08], [c - a, y1, -0.08], [c - e, y1, -0.08]]}], 'copper'); };
    doors(3.95, 2.05); rail(b, F, c - 0.95, c + 0.95, 3.9, 0.14, 'bars', 'copper', false, 0.95); doors(13.35, 1.75);
    if (k) { for (const y of [10.05, 13.2]) { box(b, F, c - 1.95, c + 1.95, y - 0.25, y - 0.03, 0, 1.4, 'concrete'); rail(b, F, c - 1.9, c + 1.9, y - 0.03, 1.33, 'bars', 'copper'); } }
    doors(10.2, 1.95);
    if (!k) { rail(b, F, c - 0.9, c + 0.9, 13.3, 0.14, 'bars', 'copper', false, 1); }
    saddle(b, F, t0, t1, deep, E, R, 'slate');
  }
  // the first house: French windows in one tall cream frame
  const c = C[0];
  for (const S of [frontOf(at, p(0, deep), p(0, 0)), frontOf(at, p(L, 0), p(L, deep))]) addPolys(b, S.f, [{pts: [[0, UP, 0], [S.len, UP, 0], [S.len, E, 0], [0, E, 0]]}], 'brick');
  rail(b, F, c - 0.9, c + 0.9, 10.15, 0.14, 'bars', 'copper', false, 1);
  // the studio, a terrace on its roof, running back beside the houses
  buildMass(b, at, {ring: [q(1.15, 0), q(T0, 0), q(T0, 14.6), q(1.15, 14.6)], top: 3.6, c: 'brick', roof: 'green', walls: [STUDIO, 'plain', 'plain', {wall: 'brick', floors: [0], cols: [], frame: 'copper', items: [W(3, 4.6, 0.8, 2.6, 2), W(9.5, 11.5, 0.8, 2.6, 2)]}]});
  rail(b, frontOf(at, q(1.15, 0), q(T0, 0)), 0.1, T0 - 1.25, 3.6, -0.1, 'bars', 'copper', false);
  endParts(b);
}
