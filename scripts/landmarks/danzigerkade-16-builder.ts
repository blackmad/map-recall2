/**
 * DANZIGERKADE 16 (BAG pand 0363100012249426, 2018): five storeys of deep concrete loggias on the kade, each with a run of sliding panels of pale
 * glass in another place, over a concrete ground floor and a strip of glass; bands of windows and a steel fire stair at the back. Read from straightened
 * Gemeente Amsterdam panoramas of 2024-2025 (CC BY 4.0) with 3DBAG heights.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, deck, endParts, front, placer, plot, rail, slab, spacedLetters, storeys, type Item} from './newbuild-kit';
import {glassFloor, sheet, strip, strips, type Gap} from './glass-office-parts';
import source from './danzigerkade-16-footprints.json';

/** t along the kade front from the south, v behind it. */
const Q = plot([-554.86, 603], [-561.75, 627.53]), T = 25.48, V = 49.5, LEVELS = [7.9, 11.9, 15.8, 19.8, 23.7];
const PANELS: Gap[][] = [[[3.7, 9.7], [16, 21.3]], [[8.3, 17.9]], [[12.9, 17], [20, 21.5]], [[3.7, 13]], [[8.3, 17.2]]];
const FRONT = sheet('concrete', [
  {t: 3.4, w: 2, y: [0.7, 2.7]}, {t: 6.6, w: 2, y: [0.06, 3.7], cols: 2}, {t: 9.9, w: 4.2, y: [0.4, 3.7], cols: 4, glass: 'green'}, {t: 16.6, w: 4.8, y: [0.06, 3.7], kind: 'gate'},
  ...strip(0.7, T - 0.7, 4.6, 7.4, 1.7), ...LEVELS.flatMap(y => strip(0.7, T - 0.7, y + 0.15, y + 3.35, 1.5))], {gate: 'dark'});
const REAR = sheet('concrete', [{t: 5.2, w: 3.4, y: [0.06, 3], kind: 'gate'}, ...strips(0.7, T - 0.7, storeys(5.4, 7.6, 3.85, 6), 1.45, {gaps: [[6, 6.6], [18.6, 19.2]]})], {gate: 'bronze'});
const END = (left: boolean) => sheet('concrete', [...storeys(9, 11, 3.95, 5).flatMap((y): Item[] => [6, 16, 26, 36, 44].map(t => ({t: left ? t : V - t, w: 1.3, y})))]);

export function buildDanzigerkade16(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), F = front(at, Q(0, -2), Q(T, -2)), B = front(at, Q(T, V), Q(0, V)); beginParts();
  buildMass(b, at, {ring: slab(Q, 0, T, 0, V), top: 28.9, c: 'concrete', walls: [FRONT, END(true), REAR, END(false)]});
  for (const [k, y] of LEVELS.entries()) {
    deck(b, at, slab(Q, 0.02, T - 0.02, -2, -0.01), y - 0.35, y, 'concrete');
    const runs = PANELS[k]; for (const [a, z] of runs) { const n = Math.round((z - a) / 1.5), w = (z - a) / n; for (let i = 0; i < n; i++) box(b, F, a + w * i + 0.03, a + w * (i + 1) - 0.03, y + 0.05, y + 3.5, -0.32, -0.26, 'stone'); }
    let s = 0.4; for (const [a, z] of [...runs, [T - 0.4, T - 0.4] as Gap]) { if (a - s > 0.4) rail(b, F, s, a - 0.05, y, -0.12, 'bars', 'bronze', false, 1, 0.3); s = z + 0.05; }
  }
  deck(b, at, slab(Q, 0.02, T - 0.02, -2, 0.3), 28.55, 29.2, 'concrete', {roof: 'slate'});
  for (const t of [0, T - 0.35]) box(b, F, t + 0.02, t + 0.33, 7.55, 28.6, -1.98, -0.02, 'concrete');
  glassFloor(b, at, slab(Q, 4, T - 4, 6, 40), 28.85, 32, 2.2, 'concrete', {}, {roof: 'slate', head: 0.4});
  // the fire stair at the back: landings, flights and posts
  for (let k = 0; k < 6; k++) { const y = 4.7 + k * 3.85; box(b, B, 9.6, 12, y - 0.12, y, 0, 1.6, 'bronze'); rail(b, B, 9.6, 12, y, 1.55, 'bars', 'bronze', true, 1, 0.3); if (k < 5) for (let i = 0; i < 12; i++) box(b, B, 12 + i * 0.32, 12.34 + i * 0.32, y + 3.7 - (i + 1) * 0.29, y + 3.78 - (i + 1) * 0.29, 0.7, 1.55, 'bronze'); }
  for (const t of [9.6, 11.88]) box(b, B, t, t + 0.12, 0, 25, 1.45, 1.57, 'bronze');
  spacedLetters(b, front(at, Q(0, 0), Q(T, 0)), '16', 20.7, 1.2, 1.5, 0.95, 1, 'bronze', 0.03);
  endParts(b);
}
