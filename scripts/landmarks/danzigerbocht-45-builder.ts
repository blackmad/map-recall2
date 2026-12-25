/**
 * DANZIGERBOCHT 45 (BAG pand 0363100012249737, 2018): the big brother of number 41. A near-black ribbed brick plinth, tall glass strips and
 * workshop doors in it, carries three glass buildings: three stepped floors with white balconies on the street corner, a five-storey one at the back, and
 * a long house of grey boards with a steel pergola. Read from straightened Gemeente Amsterdam panoramas of 2021-2024 (CC BY 4.0) with 3DBAG heights;
 * replaces a shell with blank street walls. Tenants' names are left out, the house number stays.
 */
import type {BuildingTools} from './cultural-builders';
import {glazed, plinth} from './danzigerbocht-41-builder';
import {beginParts, box, buildMass, deck, endParts, front, placer, plot, ribs, slab, spacedLetters, type Design, type Item} from './newbuild-kit';
import source from './danzigerbocht-45-footprints.json';

const Q = plot([-668.13, 262.82], [-695.59, 297.08]), T = 43.9, V = 54.7, BASE = 9.6;
const BOARDS = (L: number, y0: number, y1: number, win: [number, number][]): Design => {
  const items = win.map(([t, w]): Item => ({t, w, y: [y0 + 0.3, y1 - 0.8], cols: Math.max(1, Math.round(w / 1.3))}));
  return {wall: 'greyBrick', floors: [0], cols: [], frame: 'dark', coping: [0.2, 0.06, 'bronze'], copingBack: true, items, extra: (b, F) => ribs(b, F, 0.05, L - 0.05, y0 + 0.05, y1 - 0.22, 0.6, 0.1, 0.05, 'greyBrick', items.map(i => [i.t - i.w / 2, i.t + i.w / 2, i.y[0], i.y[1]] as [number, number, number, number]))};
};
/** The yard side: workshop doors below, a balcony with a long glass wall over them. */
const YARD: Design = (() => { const d = plinth(BASE, [], [], [...[4, 11, 18, 25, 32, 39, 46].map((t): Item => ({t, w: 3.9, y: [0.08, 3.9], cols: 4, bars: [0.25, 0.5, 0.75]})), ...[7, 16, 25, 34, 43, 50.5].map((t, k): Item => ({t, w: k === 5 ? 5 : 7.4, y: [5.3, 9.1], cols: k === 5 ? 3 : 5, bars: [0.75]}))]); return d; })();

export function buildDanzigerbocht45(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor); beginParts();
  buildMass(b, at, {ring: slab(Q, 0, T, 0, V), top: BASE, c: 'brick', walls: [
    plinth(BASE, [[9.25, 3.8], [34.6, 3.5]], [[13.3, 3.7], [30.8, 3.7]], [{t: 24.65, w: 1.5, y: [6.2, 7.6]}]), plinth(BASE, [[6, 8], [22, 5], [38, 5], [51, 5]], [[13.5, 4], [30, 4], [44.8, 4]]),
    plinth(BASE, [[4, 5], [18, 5], [30, 5], [41, 4]], [[10.5, 4], [24, 4], [36, 4]]), YARD]});
  const S = front(at, Q(0, V), Q(0, 0)), R = {rail: 'bars' as const, railC: 'stone' as const, h: 1, step: 0.3};
  box(b, S, 21, 53.6, 4.75, 5, 0, 1.7, 'bronze');
  deck(b, at, slab(Q, -1.7, -0.02, V - 53.6, V - 21), 4.98, 5.04, 'bronze', {rail: 'bars', edges: [0, 2, 3], step: 0.3});
  const floor = (t0: number, t1: number, v0: number, v1: number, y0: number, y1: number) => buildMass(b, at, {ring: slab(Q, t0, t1, v0, v1), y0: y0 - 0.02, top: y1, c: 'stone', roof: 'stone', walls: [glazed(t1 - t0, y0, y1), glazed(v1 - v0, y0, y1), glazed(t1 - t0, y0, y1), glazed(v1 - v0, y0, y1)]});
  // on the street corner: three floors, the top one shorter
  floor(22.6, 42.6, 1.3, 17.2, BASE, 12.7); floor(22.6, 42.6, 1.3, 17.2, 13.1, 16.1); floor(30.3, 42.6, 1.3, 20.2, 16.5, 19.5);
  deck(b, at, slab(Q, 21.3, T, -0.1, 18.4), 12.7, 13.1, 'stone', R); deck(b, at, slab(Q, 21.3, T, -0.1, 18.4), 16.1, 16.5, 'stone', R); deck(b, at, slab(Q, 28.8, T + 0.2, -0.4, 21.6), 19.5, 20.1, 'stone', {roof: 'slate'});
  // at the back: four floors
  for (const [k, y] of [BASE, 13.1, 16.6, 20.1].entries()) { const wide = k < 3; floor(1.4, wide ? 20.8 : 15.6, 35.8, 53, y, y + 3.1); deck(b, at, slab(Q, k === 3 ? -0.2 : 0, wide ? 22.2 : 17.2, 34.4, k === 3 ? 54.6 : 54.4), y + 3.1, y + 3.5, 'stone', k === 3 ? {roof: 'slate'} : R); }
  // the long house of boards with its pergola, and the small one behind with a planted roof
  const L = 30, side = [3.2, 9.2, 15.2, 21.2, 27].map((t): [number, number] => [t, 4.6]);
  buildMass(b, at, {ring: slab(Q, 4.6, 16.9, 0.3, 0.3 + L), y0: BASE - 0.02, top: 14, c: 'greyBrick', walls: [BOARDS(12.3, BASE, 14, []), BOARDS(L, BASE, 14, side), BOARDS(12.3, BASE, 14, [[6, 5]]), BOARDS(L, BASE, 14, side)]});
  const F = front(at, Q(0, 0), Q(T, 0));
  for (let k = 0; k <= 8; k++) { const v = 0.4 + k * 3.65; box(b, F, 1.5, 1.68, BASE, 13.55, -v - 0.18, -v, 'bronze'); box(b, F, 1.5, 4.6, 13.55, 13.75, -v - 0.18, -v, 'bronze'); }
  for (let k = 0; k < 7; k++) box(b, F, 1.5 + k * 0.45, 1.6 + k * 0.45, 13.75, 13.87, -29.8, -0.4, 'bronze');
  buildMass(b, at, {ring: slab(Q, 26.5, 39.1, 39.1, 51.2), y0: BASE - 0.02, top: 15.5, c: 'greyBrick', roof: 'green', walls: [12.6, 12.1, 12.6, 12.1].map(w => BOARDS(w, BASE, 15.5, [[w * 0.27, 4.4], [w * 0.73, 4.4]]))});
  spacedLetters(b, F, '45', 2, 6.4, 1.6, 1.15, 1, 'gold', 0.05);
  endParts(b);
}
