/**
 * KOIVISTOKADE 58 (BAG pand 0363100012247876, 2017): a light concrete frame filled with tall panels of shimmering channel glass over a glass ground floor, a set-back
 * glass storey with a terrace, and two more behind a deep loggia at the top. Read from straightened Gemeente Amsterdam panoramas of 2022-2025 (CC BY 4.0)
 * with 3DBAG heights.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, deck, endParts, front, placer, plot, rail, slab, type Item} from './newbuild-kit';
import {glassFloor, sheet, strip, strips} from './glass-office-parts';
import source from './koivistokade-58-footprints.json';

/** t along the kade front from the east, v behind it. */
const Q = plot([-822.69, 347.06], [-842.82, 333.75]), T = 24.13, V = 24.7;
const FRONT = sheet('stone', [...strip(1.1, 18.2, 0.45, 3.7, 1.5), {t: 20.4, w: 3, y: [0.06, 3.6], kind: 'gate'}, {t: 5.6, w: 9, y: [3.95, 9.9], kind: 'panel', c: 'white'}, {t: 11.35, w: 1.9, y: [3.95, 9.9], cols: 1, bars: [0.5]},
  {t: 14.7, w: 4.4, y: [3.95, 9.9], kind: 'panel', c: 'white'}, {t: 17.6, w: 1, y: [4.7, 7]}, {t: 20.7, w: 4.8, y: [3.95, 9.9], kind: 'panel', c: 'white'}, {t: 17.6, w: 1, y: [7.15, 9.9], kind: 'panel', c: 'white'}, {t: 17.6, w: 1, y: [3.95, 4.55], kind: 'panel', c: 'white'}], {gate: 'dark'});

export function buildKoivistokade58(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), F = front(at, Q(0, 0), Q(T, 0)); beginParts();
  const side = (flip: boolean): Item[] => [[11, 13.6], [16, 18], [19, 21.2]].flatMap(y => strip(3, V - 1, y[0], y[1], 1.6, {gaps: [[9, 10.4], [17, 18.4]]})).map(i => ({...i, t: flip ? V - i.t : i.t}));
  const mesh = (flip: boolean): Item[] => [6, 14, 21].map(v => ({t: flip ? V - v : v, w: 5.6, y: [0.6, 3.6], kind: 'gate' as const}));
  buildMass(b, at, {ring: slab(Q, 0, T, 0, V), top: 10.3, c: 'stone', roof: 'concrete', walls: [FRONT, sheet('stone', mesh(false), {gate: 'bronze'}), sheet('stone', [...strip(1, 23, 0.6, 3.6, 1.6), ...strip(1, 23, 5, 9, 1.6)]), sheet('stone', mesh(true), {gate: 'bronze'})]});
  // seams of the channel glass
  for (const [a, z] of [[1.2, 10], [12.6, 16.8], [18.4, 23]]) for (let t = a + 0.45; t < z; t += 0.46) box(b, F, t, t + 0.05, 4, 9.85, -0.075, -0.02, 'concrete');
  // the set-back glass storey, open at the west end
  glassFloor(b, at, slab(Q, 0.9, 17.8, 1.7, 5.99), 10.28, 14.42, 1.5, 'dark'); const upper = (v: number, y0: number, y1: number, own: Item[], rear: [number, number][]) => buildMass(b, at, {ring: slab(Q, 0, T, v, V), y0, top: y1, c: 'stone', walls: [sheet('stone', own), sheet('stone', side(false).filter(i => i.y[0] > y0 && i.y[1] < y1 && i.t > v + 0.5 + i.w / 2).map(i => ({...i, t: i.t - v}))), sheet('stone', strips(1, 23, rear, 1.6)), sheet('stone', side(true).filter(i => i.y[0] > y0 && i.y[1] < y1 && i.t < V - v - 0.5 - i.w / 2))]});
  upper(6, 10.28, 14.42, strip(18, T - 0.6, 10.6, 14, 1.5), [[11, 13.6]]); upper(2.4, 14.4, 22.2, [...strip(0.8, T - 0.8, 15.6, 17.9, 1.5), ...strip(0.8, T - 0.8, 18.7, 21.6, 1.5)], [[15.6, 18], [18.9, 21.5]]);
  rail(b, F, 17.9, T - 0.8, 10.3, -0.2, 'bars', 'bronze', false, 1, 0.3);
  // the frame: cheeks, a deep beam, a thin middle slab with its post, the roof
  for (const t of [0.01, T - 0.86]) { box(b, F, t, t + 0.85, 10.28, 14.45, -6, 0, 'stone'); box(b, F, t, t + 0.6, 15.4, 21.85, -2.41, -0.05, 'stone'); }
  deck(b, at, slab(Q, 0, T, 0, 2.42), 14.4, 15.4, 'stone', {rail: 'glass', railC: 'bronze', edges: [0]}); deck(b, at, slab(Q, 0.62, T - 0.62, 0.9, 2.42), 18, 18.5, 'stone', {rail: 'glass', railC: 'bronze', edges: [0]});
  deck(b, at, slab(Q, -0.05, T + 0.05, -0.05, V + 0.05), 21.8, 22.6, 'stone', {roof: 'slate'}); box(b, F, 12, 12.35, 15.4, 21.82, -0.6, -0.25, 'stone');
  endParts(b);
}
