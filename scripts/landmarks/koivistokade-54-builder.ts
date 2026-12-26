/**
 * KOIVISTOKADE 54 (BAG pand 0363100012239974, 2013): a dark brick front with narrow upright windows between light fins, a long strip of tall glass under them
 * whose west half is a glazed box standing out of the wall, a glass ground floor and the way through to the yard. Read from straightened Gemeente
 * Amsterdam panoramas of 2024 (CC BY 4.0) with 3DBAG heights. The tenant's sign is left out. The yard side cannot be seen from any street: it repeats
 * the upper windows of the front.
 */
import type {BuildingTools} from './cultural-builders';
import {bayBox, beginParts, box, buildMass, endParts, front, placer, plot, slab, type Item} from './newbuild-kit';
import {sheet, strip} from './glass-office-parts';
import source from './koivistokade-54-footprints.json';

/** t along the kade front from the east, v behind it. */
const Q = plot([-766.5, 379.51], [-795.18, 365.37]), T = 31.97, V = 20.4;
const COLS = [1.9, 3.5, 5.1, 7, 8.6, 10.2, 11.8, 13.4, 15.2, 16.8, 18.4, 20.2, 21.8, 23.4, 25, 26.8, 28.4, 30];
const upper = (flip = false): Item[] => COLS.map((t): Item => ({t: flip ? T - t : t, w: 0.72, y: [9.1, 14.3], cols: 1, bars: [0.44, 0.52]}));
const FRONT = sheet('brick', [...upper(), ...strip(1.4, 15.6, 4.35, 7.7, 1.55, {frame: 'concrete'}), {t: 9.2, w: 9.6, y: [0.2, 3.9], cols: 6}, {t: 15.4, w: 1.2, y: [0.06, 2.6], kind: 'door'}, {t: 22.6, w: 4.8, y: [0.05, 3], kind: 'hollow', deep: 4, c: 'dark'}],
  {coping: [0.18, 0.05, 'slate'], copingBack: true, boxes: [[1.2, 15.8, 7.75, 8.05, 0.14, 'concrete'], [1.2, 15.8, 4, 4.3, 0.14, 'concrete'], [14.05, 14.35, 0.1, 4, 0.1, 'concrete'], [4.15, 4.35, 0.1, 4, 0.1, 'concrete'], ...COLS.map((t): [number, number, number, number, number, 'concrete'] => [t + (t < 16 ? -0.62 : 0.5), t + (t < 16 ? -0.5 : 0.62), 8.7, 14.9, 0.42, 'concrete'])]});
const YARD = sheet('brick', [...upper(true), ...strip(2, 14, 4.35, 7.4, 1.55), ...strip(16, 30, 4.35, 7.4, 1.55), {t: 9.4, w: 4.8, y: [0.05, 3], kind: 'hollow', deep: 4, c: 'dark'}, {t: 20, w: 1.2, y: [0.06, 2.5], kind: 'door'}], {coping: [0.18, 0.05, 'slate'], copingBack: true});

export function buildKoivistokade54(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), F = front(at, Q(0, 0), Q(T, 0)); beginParts();
  buildMass(b, at, {ring: slab(Q, 0, T, 0, V), top: 15.5, c: 'brick', walls: [FRONT, 'plain', YARD, 'plain']});
  // the glazed box: a light frame, a wide pane on every side
  bayBox(b, F, 16, 29.6, 4.1, 8.5, 1.3, 'concrete', {frame: 'dark', cols: 9});
  buildMass(b, at, {ring: slab(Q, 7, 17, 9, 18), y0: 15.45, top: 18.4, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
