/**
 * DANZIGERKADE 9 (BAG pand 0363100012159057, 2008): concrete offices with long balconies on brackets that turn the north corner, glass from floor to
 * ceiling behind them, a car park behind slats on the ground, a double-height entrance and a set-back glass storey on the roof. Read from straightened
 * Gemeente Amsterdam panoramas of 2021-2025 (CC BY 4.0) with 3DBAG heights. Tenants' names are left out, the house number stays.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, box, buildMass, deck, endParts, front, placer, plot, slab, spacedLetters, type Item} from './newbuild-kit';
import {glassFloor, sheet, strip, strips} from './glass-office-parts';
import source from './danzigerkade-9-footprints.json';

/** t along the kade front from the south, v behind it. */
const Q = plot([-500.99, 415.98], [-514.23, 461.57]), T = 47.47, V = 17.8, g = {frame: 'concrete' as const};
const EAST = sheet('stone', [
  {t: 3.2, w: 1.1, y: [0.06, 2.3], kind: 'door'}, {t: 8.5, w: 4.8, y: [0.06, 3.3], kind: 'gate'}, {t: 15.3, w: 8.4, y: [0.5, 3.5], kind: 'gate'}, {t: 23.8, w: 8.2, y: [0.5, 3.5], kind: 'gate'},
  ...strips(5.9, 34.9, [[4.7, 7.5]], 1.25, g), ...strip(35.1, 47.3, 0.5, 7.5, 1.35, {bars: [0.45], ...g}), ...strips(5.9, 47.3, [[8.4, 10.95], [11.75, 17.3]], 1.25, {bars: [0.62], ...g})], {gate: 'dark'});
const NORTH = sheet('stone', [...strips(0.15, 11.8, [[1.6, 7.5]], 1.3, {bars: [0.5], ...g}), ...strips(0.15, 11.8, [[8.4, 10.95], [11.75, 17.3]], 1.3, {bars: [0.62], ...g})], {base: [1.4, 'concrete']});
const slits: Item[] = [[5.3, 7.5], [8.7, 11.1], [12.4, 14.4], [15.4, 17.3]].flatMap(([a, z]) => [1.6, 3.2, 4.9, 6.6, 9.4, 11, 12.7, 14.4, 16].map((t): Item => ({t, w: 0.72, y: [a, z]})));
const WEST = sheet('stone', [...slits, {t: 3, w: 1.1, y: [0.06, 2.3], kind: 'door'}, ...strips(18.5, 46.5, [[4.6, 7.6], [8.4, 11.2], [12, 14.6], [15.2, 17.3]], 1.3)]);
const SOUTH = sheet('stone', [8.2, 9.3].flatMap(t => [[13, 15], [16.2, 18]].map(([a, z]): Item => ({t, w: 0.42, y: [a, z - 0.5]}))), {boxes: [4.4, 8.1, 11.9, 15.6].map((y): [number, number, number, number, number, 'concrete'] => [0.05, V - 0.05, y, y + 0.05, 0.045, 'concrete'])});

export function buildDanzigerkade9(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), E = front(at, Q(0, 0), Q(T, 0)), N = front(at, Q(T, 0), Q(T, V)); beginParts();
  buildMass(b, at, {ring: slab(Q, 0, T, 0, V), top: 17.7, c: 'stone', walls: [EAST, NORTH, WEST, SOUTH]});
  const R = {rail: 'bars' as const, railC: 'bronze' as const, h: 1, step: 0.3};
  deck(b, at, slab(Q, 5.8, 35, -1.6, -0.01), 4.1, 4.6, 'concrete', {...R, edges: [0, 1, 3]});
  for (const y of [7.7, 11.1]) { // the slab turns the corner: an L
    const L: P2[] = [Q(5.8, -1.6), Q(T + 1.6, -1.6), Q(T + 1.6, 12), Q(T + 0.01, 12), Q(T + 0.01, -0.01), Q(5.8, -0.01)];
    deck(b, at, L, y, y + 0.5, 'concrete', {...R, edges: [0, 1, 2, 5]});
    for (const t of [11.6, 17.6, 23.6, 29.6, 35.6, 41.6]) box(b, E, t, t + 0.35, y - 0.45, y, 0, 1.3, 'concrete');
    for (const t of [3, 8.6]) box(b, N, t, t + 0.35, y - 0.45, y, 0, 1.3, 'concrete');
  }
  for (const t of [11.6, 17.6, 23.6, 29.6]) box(b, E, t, t + 0.35, 3.65, 4.1, 0, 1.3, 'concrete');
  deck(b, at, slab(Q, -0.07, T + 2, -2, V + 0.07), 17.6, 18.6, 'concrete', {roof: 'slate', rail: 'bars', railC: 'bronze', edges: [0], h: 0.9, step: 0.4});
  glassFloor(b, at, slab(Q, 7, T - 0.6, 3.4, V - 0.4), 18.55, 21.8, 1.4, 'concrete'); deck(b, at, slab(Q, 6.2, T, 2.4, V), 21.8, 22.3, 'concrete', {roof: 'slate'});
  // the low concrete annex at the back
  buildMass(b, at, {ring: [[-528.9, 449.1], [-532.65, 447.6], [-529.46, 436.61], [-525.7, 437.7]], top: 4.4, c: 'concrete', walls: ['plain', sheet('concrete', [{t: 3.2, w: 3.6, y: [0.06, 3.2], kind: 'gate'}, {t: 8, w: 3.6, y: [0.06, 3.2], kind: 'gate'}], {gate: 'dark'}), 'plain', 'none']});
  spacedLetters(b, E, '9', 34.4, 1.5, 1.1, 1, 1, 'gold', 0.03);
  endParts(b);
}
