/**
 * Haparandaweg 930-950 with Houthavenkade 61-67 (BAG pand 0363100012243479, 2016): a dark concrete grid house of four bays on the
 * street, a raised garden, a dark and a pale narrow house and the crimson house on the quay. Read off straightened Gemeente Amsterdam
 * panoramas (2021-2025, CC BY 4.0; the crimson house was scaffolded in 2025 and is read from 2021-2022); heights 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, buildMass, endParts, frontOf, placer, plot, rail, slab, type Design, type Item} from './newbuild-kit';
import {gridHouse, group, surround} from './haparandaweg-grid';
import source from './haparandaweg-930-942-footprints.json';

const W = (t0: number, t1: number, y0: number, y1: number, cols: number, more: Partial<Item> = {}): Item => ({t: (t0 + t1) / 2, w: t1 - t0, y: [y0, y1], cols, ...more});
const D = (t: number, w: number, c: Item['c']): Item => ({t, w, y: [0.04, 2.45], kind: 'door', c});
const DARK: Design = {wall: 'slate', floors: [0], cols: [], frame: 'dark', items: [D(1, 1.05, 'dark'), W(1.75, 4.2, 0.1, 2.4, 2), ...group(0.4, 4.2, 2.75, 7.75, 1), W(0.4, 4.2, 8.55, 10.55, 2, {edge: 0.12}), W(0.4, 4.2, 11.55, 13.55, 2, {edge: 0.12})],
  boxes: [...surround(0.4, 4.2, 2.75, 7.75, 'dark'), [0, 0.25, 2.5, 14.9, 0.05, 'greyBrick'], [0, 4.55, 2.45, 2.6, 0.06, 'greyBrick'], [0, 4.55, 8, 8.3, 0.06, 'greyBrick'], [0, 4.55, 10.85, 11.15, 0.06, 'greyBrick']]};
const PALE: Design = {wall: 'concrete', floors: [0], cols: [], frame: 'frame', rail: 'glass', railC: 'frame', items: [...group(0.35, 4.3, 0.1, 5.35, 1, 0.47), ...group(0.35, 4.3, 5.95, 10.65, 1), W(0.35, 4.3, 12.55, 14.45, 1, {kind: 'loggia', deep: 1.2, c: 'concrete'})], boxes: [[0, 4.6, 5.5, 5.75, 0.1, 'concrete'], [0, 4.6, 10.85, 11, 0.1, 'concrete'], [0, 4.6, 12.2, 12.4, 0.1, 'concrete']]};
const PALE_SIDE: Design = {wall: 'concrete', floors: [0], cols: [], frame: 'frame', items: [...group(0.35, 2, 0.1, 5.35, 1, 0.47), ...group(0.35, 2, 5.95, 10.65, 1), W(5.4, 6.6, 6.2, 8.4, 1), W(5.4, 6.6, 9, 11.2, 1)]};
const RED: Design = {wall: 'red', floors: [0], cols: [], frame: 'copper', items: [...group(2.1, 7, 5.6, 10.9, 2), W(2.1, 7, 0.15, 2.4, 4, {edge: 0.12}), W(2.1, 7, 2.6, 4.6, 4, {edge: 0.12}), D(7.95, 1.05, 'copper')], boxes: [...surround(2.1, 7, 5.6, 10.9, 'copper'), ...surround(2.1, 7, 0.15, 4.6, 'copper')]};
const RED_SIDE: Design = {wall: 'red', floors: [0], cols: [], frame: 'copper', items: [W(5.4, 6.1, 5.6, 10.4, 1, {bars: [0.5]}), W(1.6, 2.4, 3.8, 6.2, 1)]};
const back = (c: 'slate' | 'concrete' | 'red', L: number, top: number): Design => ({wall: c, floors: [0], cols: [], frame: 'dark', items: [...group(0.7, L - 0.7, 6.7, 11, L > 6 ? 2 : 1), W(0.7, L - 0.7, 4.1, 6, L > 6 ? 4 : 2), ...(top > 14 ? [W(0.7, L - 0.7, 11.7, 13.9, 2)] : [])]});
const GARDEN: Design = {wall: 'slate', floors: [0], cols: [], frame: 'dark', items: [{t: 1.7, w: 1.4, y: [0.05, 2.5], kind: 'gate'}, {t: 3.2, w: 1, y: [0.05, 2.4], kind: 'door', c: 'dark'}, {t: 5.2, w: 1.05, y: [0.05, 2.4], kind: 'door', c: 'copper'}]};

export function buildHaparandaweg930(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), s = plot([-455.49, 148.61], [-473.75, 133.09]), q = plot([-447.3, 101.79], [-429.06, 117.3]);
  beginParts();
  gridHouse(b, at, s, 17.2, {t0: 0, t1: 23.95, bays: [[0.3, 5.7], [6.2, 11.6], [12.15, 17.5], [18.1, 23.6]], c: 'greyBrick', frame: 'bronze', ledge: 'greyBrick', out: 0.42, pier: 0.3, cols: 5, base: 'iron', rail: 'bars', railC: 'bronze',
    ground: [W(0.25, 4.1, 0.15, 2.55, 4), D(4.9, 1, 'iron'), W(6.2, 7.4, 0.9, 2, 1, {kind: 'panel', c: 'concrete'}), D(9.4, 1, 'glass'), {t: 13.4, w: 2.4, y: [0.05, 2.4], kind: 'gate'}, D(15.6, 1, 'glass'), W(16.3, 17.3, 0.9, 2, 1, {kind: 'panel', c: 'concrete'}), W(18.2, 21.6, 0.15, 2.55, 4), D(22.6, 1, 'iron')]}, {terrace: 25.5});
  for (const t of [6.5, 17.5]) buildMass(b, at, {ring: slab(s, t, t + 3, 6, 9), y0: 28.79, top: 30, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  buildMass(b, at, {ring: [q(9.15, 0.35), q(15.1, 0.35), q(15.1, 8.9), q(23.9, 8.9), q(23.9, 23.8), q(0, 23.8), q(0, 10), q(9.15, 10)], top: 3.4, c: 'slate', roof: 'green', walls: [GARDEN, 'none', 'none', 'plain', 'none', 'plain', 'none', 'none']});
  rail(b, frontOf(at, q(9.15, 0.35), q(15.1, 0.35)), 0.05, 5.9, 3.4, -0.1, 'bars', 'bronze', false);
  buildMass(b, at, {ring: slab(q, 0, 4.55, 0, 10), top: 14.9, c: 'slate', walls: [DARK, 'none', {d: back('slate', 4.55, 14.9), from: 3.4}, 'plain']});
  buildMass(b, at, {ring: slab(q, 4.55, 9.15, 0, 10), top: 14.9, c: 'concrete', walls: [PALE, PALE_SIDE, {d: back('concrete', 4.6, 14.9), from: 3.4}, 'none']});
  buildMass(b, at, {ring: slab(q, 15.1, 23.9, 0, 8.9), top: 12.7, c: 'red', walls: [RED, 'plain', {d: back('red', 8.8, 12.7), from: 3.4}, RED_SIDE]});
  endParts(b);
}
