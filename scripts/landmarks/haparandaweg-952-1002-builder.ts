/**
 * Haparandaweg 952-1002 with Houthavenkade 69-75 (BAG panden 0363100012244592 and 0363100012242809, 2016): a wine-red and a grey metal
 * grid house on the street, a garden deck, and a beige, a white and a taupe house on the quay. Read off straightened Gemeente
 * Amsterdam panoramas (2021-2025, CC BY 4.0), the garden side from across the water (2022); heights 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, buildMass, endParts, frontOf, placer, plot, rail, slab, type Design} from './newbuild-kit';
import {gridHouse, group, surround} from './haparandaweg-grid';
import source from './haparandaweg-952-1002-footprints.json';

const W = (t0: number, t1: number, y0: number, y1: number, cols: number) => ({t: (t0 + t1) / 2, w: t1 - t0, y: [y0, y1] as [number, number], cols});
const D = (t: number, w: number, c: 'red' | 'dark' | 'greyBrick' | 'stone' | 'glass') => ({t, w, y: [0.04, 2.5] as [number, number], kind: 'door' as const, c});
/** the beige house, 69-71 */
const BEIGE: Design = {wall: 'stone', floors: [0, 5], cols: [], frame: 'dark', base: [2, 'slate'], items: [...group(3.2, 8.9, 5.7, 10.8, 2), ...group(3.2, 8.9, 0.25, 4.75, 2), D(1, 1.2, 'dark')], boxes: [...surround(3.2, 8.9, 5.7, 10.8, 'dark'), ...surround(3.2, 8.9, 0.25, 4.75, 'dark'), [0, 9.2, 12.1, 12.3, 0.05, 'dark']]};
/** the white house, 75 */
const WHITE: Design = {wall: 'white', floors: [0, 5], cols: [], frame: 'dark', items: [...group(1.95, 7.3, 5.7, 10.6, 2), ...group(1.95, 7.3, 0.4, 4.7, 2)], boxes: [...surround(1.95, 7.3, 5.7, 10.6, 'dark'), ...surround(1.95, 7.3, 0.4, 4.7, 'dark')]};
/** the taupe corner house: its lower glazing turns the corner to the square */
const TAUPE: Design = {wall: 'sandstone', floors: [0, 5], cols: [], frame: 'dark', base: [1.85, 'slate'], items: [...group(2.2, 5, 5.2, 10, 1), ...group(3.6, 5.9, 0.1, 4.5, 1, 0.45), {...D(0.75, 1.1, 'stone')}], boxes: surround(2.2, 5, 5.2, 10, 'dark')};
const CORNER: Design = {wall: 'sandstone', floors: [0, 5], cols: [], frame: 'dark', base: [1.85, 'slate'], items: [...group(0.25, 2.9, 0.1, 4.5, 1, 0.45), W(6.2, 7.2, 5.6, 7.8, 1), W(8, 9.2, 2.4, 4.4, 1)]};
const SLOT: Design = {wall: 'white', floors: [0], cols: [], frame: 'dark', items: [W(5.4, 6.5, 3.6, 9.4, 1)].map(i => ({...i, bars: [0.45]}))};
const back = (c: 'stone' | 'white' | 'sandstone', L: number): Design => ({wall: c, floors: [0], cols: [], frame: 'dark', items: [...group(L / 2 - 2, L / 2 + 2, 6.6, 11, 2), W(L / 2 - 1.8, L / 2 + 1.8, 4, 6, 3)]});
const GARDEN: Design = {wall: 'slate', floors: [0], cols: [], frame: 'dark', items: [{t: 0.75, w: 1.05, y: [0.05, 2.3], kind: 'door', c: 'dark'}, {t: 3.75, w: 1.2, y: [0.05, 2.6], kind: 'gate'}, {t: 5.9, w: 1.3, y: [0.05, 2.3], kind: 'door', c: 'stone'}]};

export function buildHaparandaweg952(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), s = plot([-432.48, 168.17], [-455.49, 148.61]), q = plot([-429.06, 117.3], [-405.99, 136.93]), deep = 17;
  beginParts();
  gridHouse(b, at, s, deep, {t0: 0, t1: 18.05, bays: [[0.3, 5.75], [6.3, 11.75], [12.3, 17.75]], c: 'red', frame: 'red', ledge: 'red', out: 0.5, pier: 0.26, cols: 'vent', rail: 'bars', railC: 'red', solidTop: 'red',
    ground: [W(0.4, 4.1, 0.15, 2.55, 3), D(4.95, 0.95, 'red'), W(6.4, 9.6, 0.1, 2.55, 3), {t: 10.8, w: 1.5, y: [0.6, 2.4], kind: 'panel', c: 'red'}, D(12.8, 0.95, 'red'), W(13.7, 17.4, 0.15, 2.55, 3)]});
  gridHouse(b, at, s, deep, {t0: 18.05, t1: 30.2, bays: [[18.4, 23.95], [24.4, 29.95]], c: 'greyBrick', frame: 'greyBrick', ledge: 'concrete', out: 0.42, pier: 0.24, cols: 'vent', rail: 'glass', railC: 'concrete',
    ground: [{t: 1.85, w: 2.6, y: [0.05, 2.45], kind: 'gate'}, D(3.95, 1, 'glass'), {t: 5.2, w: 0.9, y: [0.9, 2.2], kind: 'panel', c: 'concrete'}, D(7.05, 0.95, 'greyBrick'), W(7.9, 11.8, 0.15, 2.55, 3)]});
  for (const [t, v] of [[7.8, 6], [21, 6]]) buildMass(b, at, {ring: slab(s, t, t + 3, v, v + 3), y0: 28.79, top: 30.2, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  // the raised garden from the street houses to the quay, with its low wall and gates between the houses
  buildMass(b, at, {ring: [q(9.25, 0.35), q(16.5, 0.35), q(16.5, 10), q(18.35, 10), q(18.35, 24), q(0, 24), q(0, 10.5), q(9.25, 10.5)], top: 3.3, c: 'slate', roof: 'green', walls: [GARDEN, 'none', 'none', 'plain', 'none', 'plain', 'none', 'none']});
  // the neighbour garden on the square (BAG 242809): one storey, planted
  buildMass(b, at, {ring: [q(18.4, 10.05), q(30.3, 10.05), q(30.3, 23.96), q(18.4, 23.96)], top: 3.6, c: 'slate', roof: 'green', walls: ['plain', {wall: 'slate', floors: [0], cols: [], frame: 'dark', items: [W(1.5, 4, 0.9, 2.9, 2), W(6, 8.5, 0.9, 2.9, 2), D(10.5, 1.1, 'dark')]}, 'plain', 'plain']});
  const N = frontOf(at, q(30.3, 10.05), q(30.3, 24)); rail(b, N, 0.1, N.len - 0.1, 3.6, -0.1, 'bars', 'bronze', false);
  rail(b, frontOf(at, q(9.25, 0.35), q(16.5, 0.35)), 0.05, 7.2, 3.3, -0.1, 'bars', 'bronze', false);
  buildMass(b, at, {ring: slab(q, 0, 9.25, 0, 10.5), top: 12.3, c: 'stone', walls: [BEIGE, {...SLOT, wall: 'stone', items: [W(3, 4, 5.6, 7.8, 1)]}, {d: back('stone', 9.25), from: 3.3}, 'plain']});
  buildMass(b, at, {ring: slab(q, 16.5, 24.15, 0, 10), top: 12.3, c: 'white', walls: [WHITE, 'plain', {d: back('white', 7.65), from: 3.3}, SLOT]});
  buildMass(b, at, {ring: slab(q, 24.15, 30.3, 0, 10), top: 11.7, c: 'sandstone', walls: [TAUPE, CORNER, {d: back('sandstone', 6.15), from: 3.6}, 'none']});
  endParts(b);
}
