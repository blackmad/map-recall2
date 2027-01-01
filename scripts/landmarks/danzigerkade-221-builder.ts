/**
 * DANZIGERKADE 221-227 (BAG pand 0363100012238939, 2013): three storeys of tall windows between narrow recessed brown panels on a concrete ground floor,
 * dark ribbed bands at the floors, terraces cut out of the corners. The north side is a plain grey wall with rows of square windows. Read from
 * straightened Gemeente Amsterdam panoramas of 2021-2025 (CC BY 4.0) with 3DBAG heights.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, buildMass, endParts, placer, type Item} from './newbuild-kit';
import {sheet, type Gap} from './glass-office-parts';
import source from './danzigerkade-221-footprints.json';

const RING: P2[] = [[-674.92, 712.81], [-638.08, 723.59], [-645.58, 749.29], [-651.41, 747.6], [-657.1, 743.68], [-657.67, 745.76], [-674.14, 740.94], [-673.57, 738.85], [-680.43, 739.09], [-682.44, 738.51]];
const ROWS: Gap[] = [[4.45, 7.75], [8.45, 11.55], [12.15, 15.35]];
/** Tall windows and brown panels in turn: two windows, a panel, one window, a panel, shifted a bay on the middle floor. */
const FULL = (L: number, loggias: [number, number, number][]): Item[] => ROWS.flatMap((y, k) => {
  const out: Item[] = [], cut = loggias.filter(l => l[0] === k); let t = 0.35 - (k === 1 ? 0.9 : 0), i = k;
  while (t < L - 0.4) {
    const w = i % 5 === 1 || i % 5 === 3 ? 0.85 : 1.95, a = Math.max(0.35, t), z = Math.min(L - 0.35, t + w); i++; t += w + 0.12;
    if (z - a < 0.45 || cut.some(c => z > c[1] - 0.1 && a < c[2] + 0.1)) continue;
    out.push(w < 1 ? {t: (a + z) / 2, w: z - a, y, kind: 'hollow', deep: 0.3, c: 'red'} : {t: (a + z) / 2, w: z - a, y});
  }
  for (const c of cut) out.push({t: (c[1] + c[2]) / 2, w: c[2] - c[1], y, kind: 'loggia', deep: 2.4, rail: 'bars', railC: 'bronze', c: 'red'});
  return out;
});
const bands = (L: number): [number, number, number, number, number, 'bronze'][] => [[7.85, 8.35], [11.65, 12.05]].map(([a, z]) => [0, L, a, z, 0.08, 'bronze']);
const wall = (L: number, ground: Item[], log: [number, number, number][]) => sheet('stone', [...ground, ...FULL(L, log)], {gate: 'red', zones: [[4.3, 15.45, 'bronze']], boxes: bands(L), coping: [0.45, 0.06, 'stone'], copingBack: true, railStep: 0.25});
const glass = (t: number, w: number): Item => ({t, w, y: [0.12, 3.4], cols: Math.round(w / 1.3)});
const SOUTH = wall(38.4, [glass(5.2, 3.8), glass(16.5, 3.4), glass(21.6, 3.6), glass(30, 2.6), {t: 36, w: 3.6, y: [0.08, 3.6], kind: 'hollow', deep: 2.6, c: 'dark'}], [[1, 12.8, 17.4], [0, 34.6, 38], [2, 33, 38]]);
const EAST = wall(26.8, [{t: 5, w: 8.6, y: [0.08, 3.6], kind: 'hollow', deep: 2.6, c: 'dark'}, glass(13, 4), glass(18.5, 4), glass(23.6, 3)], [[0, 0.5, 5.4], [1, 17.5, 25.6]]);
const WEST = wall(26.8, [glass(2.4, 3.6), glass(8.5, 3.4), {t: 14.8, w: 6.4, y: [0.1, 3.4], kind: 'gate'}, glass(23.4, 3)], [[0, 0.8, 6], [2, 12.6, 19]]);
const squares = (L: number, n: number) => sheet('greyBrick', [[1, 2.4], [5.2, 6.6], [9, 10.4], [12.8, 14.2]].flatMap(([a, z]) => Array.from({length: n}, (_, k): Item => ({t: L * (k + 0.5) / n, w: 3, y: [a, z], cols: 2}))));

export function buildDanzigerkade221(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor); beginParts();
  buildMass(b, at, {ring: RING, top: 16, c: 'greyBrick', walls: [SOUTH, EAST, sheet('greyBrick', [{t: 3, w: 3.4, y: [1.6, 3.4], cols: 2}]), sheet('greyBrick', [{t: 3.6, w: 3.2, y: [0.06, 6.9], kind: 'hollow', deep: 0.5, c: 'dark'}]), 'plain', squares(17.16, 4), 'plain', 'plain', 'plain', WEST]});
  buildMass(b, at, {ring: [[-655, 729], [-668, 725.2], [-666, 718.6], [-653, 722.4]], y0: 15.95, top: 18, c: 'greyBrick', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
