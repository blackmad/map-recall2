/**
 * DANZIGERKADE 13 (BAG pand 0363100012246426, 2010): concrete workshops and offices, 52 metres deep, with a glass front on the kade behind steel
 * balconies and a loose screen of upright wooden poles, an open ground floor with the car park ramp and a glass box on the roof. Read from straightened
 * Gemeente Amsterdam panoramas of 2021-2025 (CC BY 4.0) with 3DBAG heights.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, deck, endParts, front, placer, plot, slab, type Item} from './newbuild-kit';
import {glassFloor, posts, sheet, strip, strips} from './glass-office-parts';
import source from './danzigerkade-13-footprints.json';

/** t along the kade front from the south, v behind it. */
const Q = plot([-528.8, 511.82], [-534.15, 530.3]), T = 19.24, V = 52.1;
const FRONT = sheet('concrete', [{t: 3.5, w: 6.2, y: [0.05, 4.3], kind: 'hollow', deep: 3.6, c: 'dark'}, {t: 9.9, w: 5.4, y: [0.05, 4.3], kind: 'hollow', deep: 3.6, c: 'dark'}, {t: 16, w: 5.9, y: [0.05, 4.3], kind: 'hollow', deep: 3, c: 'dark'},
  ...strips(0.15, T - 0.15, [[5.1, 8.9], [9.5, 13.1]], 1.5, {bars: [0.68]})]);
const BACK = sheet('concrete', [{t: 3.3, w: 6, y: [0.06, 10], kind: 'hollow', deep: 4, c: 'concrete'}, ...strip(0.2, 11.8, 11.4, 17.2, 1.5, {bars: [0.5]}), {t: 17.2, w: 2.6, y: [0.5, 14.2], cols: 2, bars: [0.33, 0.66]}, ...strip(12.4, 18.6, 14.8, 17.2, 1.5)]);
/** Heights and leans of the poles, irregular on purpose. */
const POLES: [number, number, number][] = [[0.5, 4.9, 13.4], [1.9, 9, 14.6], [2.6, 5.2, 13.2], [4.4, 5, 14.8], [5, 9.2, 15.2], [7.3, 4.8, 13.6], [8.1, 5.4, 15], [8.8, 5, 13.2], [10.4, 9.1, 15.4], [11.3, 5, 14.6], [12.6, 5, 17.8], [13.6, 9, 17.4], [14.2, 5.2, 18], [15.9, 9.2, 17.8], [16.6, 5, 13.4], [17.6, 9, 18], [18.7, 5, 17.8]];

export function buildDanzigerkade13(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), F = front(at, Q(0, 0), Q(T, 0)); beginParts();
  const side = (y: number): Item[] => [5, 12, 19].map((t): Item => ({t, w: 1.4, y: [y, y + 2]}));
  buildMass(b, at, {ring: slab(Q, 0, T, 0, 30), top: 13.6, c: 'concrete', walls: [FRONT, 'plain', 'none', 'plain']});
  buildMass(b, at, {ring: slab(Q, 0, T, 30, V), top: 17.6, c: 'concrete', walls: [{d: 'plain', from: 13.6}, sheet('concrete', side(14.6)), BACK, sheet('concrete', side(14.6))]});
  // the glass storeys on the roof: on the south half along the kade, and across the middle
  glassFloor(b, at, slab(Q, 0.4, 12.2, 2.6, 22), 13.58, 17.4, 1.5, 'concrete', {}, {g: {bars: [0.7]}}); glassFloor(b, at, slab(Q, 0.4, 12.2, 2.6, 22), 17.38, 21.2, 1.5, 'concrete', {}, {roof: 'slate', g: {bars: [0.7]}});
  deck(b, at, slab(Q, 0.2, 12.4, 2.4, 22.2), 21.2, 21.45, 'bronze', {roof: 'slate'});
  glassFloor(b, at, slab(Q, 12.6, T - 0.4, 8, 22), 13.58, 17.2, 1.5, 'concrete', {}, {roof: 'slate'});
  for (const y of [4.9, 9.15, 13.4]) deck(b, at, slab(Q, 0.1, T - 0.1, -1.5, -0.01), y - 0.2, y, 'bronze', {rail: 'bars', railC: 'bronze', h: 1, step: 0.35, edges: [0, 1, 3]});
  for (const [t, y0, y1] of POLES) box(b, F, t, t + 0.13, y0, y1, 1.52, 1.65, 'red');
  // the open steel frame round the roof terrace on the north half, and the columns under the front
  for (const t of [12.8, 15.8, 18.9]) box(b, F, t, t + 0.14, 13.4, 18, 1.2, 1.34, 'bronze'); box(b, F, 12.8, 19.04, 17.86, 18, 1.2, 1.34, 'bronze');
  for (const t of [12.8, 18.9]) box(b, F, t, t + 0.14, 17.86, 18, -8, 1.2, 'bronze');
  posts(b, F, [0.4, 6.9, 13, 18.8], 0.9, 0.35, 0, 4.7, 'concrete');
  box(b, F, 13.1, 13.35, 0.1, 4.6, 1.2, 1.4, 'bronze');
  endParts(b);
}
