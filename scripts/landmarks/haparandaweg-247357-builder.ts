/**
 * The block between Haparanda and Haparandadam 2 (BAG pand 0363100012247357, 2018): on the Haparandaweg two bays of the dark tile
 * grid, a pale brick house with a stack of glazed balconies and a red-brown brick house; on the Houthavenkade three narrow brick
 * houses between party walls that stand up as fins, over a stone plinth that runs on under the raised garden. Read off straightened
 * Gemeente Amsterdam panoramas (2021-2025, CC BY 4.0), the garden side from across the water (2021); heights 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import type {Col, P2} from './modern-front-kit';
import {beginParts, buildMass, endParts, frontOf, grid, placer, plot, rail, slab, storeys, type Design, type Item} from './newbuild-kit';
import {tiles} from './haparandadam-2-builder';
import source from './haparandaweg-247357-footprints.json';

const W = (t0: number, t1: number, y0: number, y1: number, cols: number, more: Partial<Item> = {}): Item => ({t: (t0 + t1) / 2, w: t1 - t0, y: [y0, y1], cols, ...more});
const D = (t: number, w = 1): Item => W(t - w / 2, t + w / 2, 0.05, 2.45, 1, {kind: 'door', c: 'white', frame: 'white'});
const ROWS = storeys(4.35, 6.5, 2.88, 8), EAVE = (L: number): NonNullable<Design['boxes']> => [[0, L, 27.35, 28.75, 0.35, 'slate'], [0, L, 3.6, 3.85, 0.1, 'stone']];
/** pale brick, viewer's left: two columns of windows */
const PALE_L: Design = {wall: 'sandstone', floors: [0], cols: [], frame: 'frame', base: [3.6, 'stone'], items: [...grid([[2.2, 1.5], [4.7, 1.5], [7.5, 1.9]], ROWS, {cols: 2, bars: [0.28]}), W(1.6, 5.4, 0.4, 3.2, 4, {frame: 'white', bars: [0.6]}), D(6.2), W(6.9, 8.6, 0.4, 3.2, 2, {frame: 'white', bars: [0.6]})], boxes: EAVE(9.1)};
/** the balcony stack: glazed fronts between concrete bands, the entrance under it */
const STACK: Design = {wall: 'concrete', floors: [0], cols: [], frame: 'frame', items: [...ROWS.map(([a]): Item => W(0.1, 6.35, a - 0.3, a + 1.95, 4, {bars: [0.42]})), W(0.5, 2.6, 0.1, 3.1, 2), W(2.8, 5.1, 0.05, 3.1, 2, {kind: 'door', c: 'glass'}), W(5.3, 6, 0.6, 2.4, 1, {kind: 'panel', c: 'frame'})], boxes: ROWS.map(([a]): [number, number, number, number, number, Col] => [0, 6.45, a - 0.85, a - 0.4, 0.14, 'concrete'])};
const PALE_R: Design = {wall: 'sandstone', floors: [0], cols: [], frame: 'frame', base: [3.6, 'stone'], items: [...grid([[1.5, 1.3], [4.2, 1.4], [6.4, 1.4]], ROWS, {cols: 2, bars: [0.28]}), W(0.6, 2.4, 0.4, 3.2, 2, {frame: 'white', bars: [0.6]}), W(3, 6.3, 0.4, 3.2, 3, {frame: 'white', bars: [0.6]}), D(7, 0.95)], boxes: EAVE(7.95)};
const REDDISH: Design = {wall: 'brick', floors: [0], cols: [], frame: 'frame', rail: 'glass', railC: 'frame', base: [3.6, 'stone'], items: [...grid([[2.4, 2.1]], ROWS, {kind: 'loggia', deep: 1.3, c: 'brick'}), ...grid([[5.6, 2.1]], ROWS, {cols: 2, bars: [0.28]}), W(0.9, 5, 0.4, 3.2, 4, {frame: 'white', bars: [0.6]}), D(5.7)], boxes: EAVE(7.8)};
/** The garden side steps back twice near the top; two stacks of balconies. */
const REAR = (L: number, c: 'sandstone' | 'brick', rows: [number, number][]): Design => {
  const n = Math.round(L / 3.6);
  return {wall: c, floors: [0], cols: [], frame: 'frame', rail: 'glass', railC: 'frame', slab: 'concrete', items: Array.from({length: n}, (_, k) => rows.map((y): Item => ({t: L * (k + 0.5) / n, w: k % 3 === 1 ? 2.4 : 2, y, cols: 2, ...(k % 3 === 1 ? {kind: 'balcony' as const, bw: 3.1, deep: 1.4} : {bars: [0.28]})}))).flat()};
};

/** The quay houses: windows two by two, the middle one with a wide loggia; each 5.9 m between fins. */
const HOUSE = 5.85;
const QUAY: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', rail: 'glass', railC: 'white', base: [4.45, 'stone'], items: [0, 1, 2].flatMap((k): Item[] => {
  const a = 0.7 + HOUSE * k;
  return [...(k === 1 ? [W(a + 0.15, a + 5, 4.7, 7, 4, {kind: 'loggia', deep: 1.8, c: 'white'})] : [W(a + 0.15, a + 2.25, 4.75, 7, 2, {bars: [0.3]}), W(a + 2.95, a + 5.05, 4.75, 7, 2, {bars: [0.3]})]),
    W(a + 0.15, a + 2.25, 7.75, 9.9, 2, {bars: [0.3]}), W(a + 2.95, a + 5.05, 7.75, 9.9, 2, {bars: [0.3]}), W(a + 0.15, a + 3.9, 0.35, 3.6, 4, {bars: [0.29]}), D(a + 4.55), W(a + 4.05, a + 5.05, 2.6, 3.6, 1)];
}), boxes: [[0, 18.25, 10.55, 10.75, 0.08, 'white']]};
const ATTIC: Design = {wall: 'white', floors: [0], cols: [], frame: 'white', items: [0, 1, 2].map(k => W(1.1 + HOUSE * k, 5.5 + HOUSE * k, 10.85, 13.1, 4))};
const BACK: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [0, 1, 2].flatMap(k => [W(1 + HOUSE * k, 5.4 + HOUSE * k, 4.6, 6.9, 4), W(1 + HOUSE * k, 2.9 + HOUSE * k, 7.7, 9.8, 2), W(3.6 + HOUSE * k, 5.5 + HOUSE * k, 7.7, 9.8, 2), W(1.6 + HOUSE * k, 4.8 + HOUSE * k, 10.8, 13, 3)])};
const CHEEK = (flip: boolean): Design => ({wall: 'brick', floors: [0], cols: [], frame: 'white', rail: 'glass', railC: 'white', items: [flip ? W(0.6, 2.6, 7.7, 9.9, 1, {kind: 'loggia', deep: 1.4, c: 'white'}) : W(8.9, 10.9, 7.7, 9.9, 1, {kind: 'loggia', deep: 1.4, c: 'white'}), W(5, 6.2, 5, 7, 1), W(5, 6.2, 7.9, 9.8, 1)]});
const PLINTH_L: Design = {wall: 'stone', floors: [0], cols: [], frame: 'white', items: [W(0.9, 4.6, 0.35, 3.6, 4, {bars: [0.29]}), D(5.3), W(4.8, 5.8, 2.6, 3.6, 1)]};
const PLINTH_R: Design = {wall: 'stone', floors: [0], cols: [], frame: 'white', items: [W(1.1, 5.3, 0.35, 3.6, 4, {bars: [0.29]}), D(6.5), W(6, 7, 2.6, 3.6, 1), W(7.2, 11.4, 0.35, 3.6, 4, {bars: [0.29]}), W(12.35, 14, 0.05, 3.4, 5, {kind: 'gate'})]};

export function buildHaparandaweg247357(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), s = plot([-362.03, 228.92], [-390.68, 203.72]), q = plot([-363.98, 172.65], [-335.46, 197.61]), E = 38.15;
  beginParts();
  // the tile grid runs on for two bays and a storey-high step, with its glass boxes floors in turn
  const X = 6.9, dark = tiles([1.7, 5.15], [0, 1, 2, 3, 4], {ground: true, out: [[0, 1], [0, 3], [1, 0], [1, 2], [1, 4]]});
  buildMass(b, at, {ring: slab(s, 0, X, 0, 15.5), top: 23.75, c: 'bronze', walls: [dark, 'none', {d: tiles([1.7, 5.15], [0, 1, 2, 3, 4]), from: 4.4}, 'plain']});
  const PATIO: Design = {wall: 'sandstone', floors: [0], cols: [], frame: 'frame', items: grid([[2.4, 2], [6.6, 2], [10.8, 2]], [[24.1, 26.4]], {cols: 2})};
  rail(b, frontOf(at, s(0, 0), s(X, 0)), 0.1, X - 0.1, 23.75, -0.15, 'glass', 'frame', false);
  const part = (t0: number, t1: number, front: Design, c: 'sandstone' | 'brick' | 'concrete', left: 'plain' | 'none' | {d: Design; from: number}, right: 'plain' | 'none', v0 = 0) => {
    const L = t1 - t0, k: 'sandstone' | 'brick' = c === 'brick' ? 'brick' : 'sandstone';
    buildMass(b, at, {ring: slab(s, t0, t1, v0, 13.6), top: 28.8, c: k, walls: [front, right, {d: REAR(L, k, [[25.65, 27.9]]), from: 25.5}, left]});
    buildMass(b, at, {ring: slab(s, t0, t1, 13.6, 15.8), top: 25.5, c: k, walls: ['none', right, {d: REAR(L, k, [[22.65, 24.9]]), from: 22.5}, left]});
    buildMass(b, at, {ring: slab(s, t0, t1, 15.8, 18.1), top: 22.5, c: k, walls: ['none', right, REAR(L, k, storeys(4.6, 6.8, 2.9, 6)), left]});
    for (const [v, y] of [[15.8, 25.5], [18.1, 22.5]]) rail(b, frontOf(at, s(t1, v), s(t0, v)), 0.05, L - 0.05, y, -0.12, 'glass', 'frame', false);
  };
  part(X, 16, PALE_L, 'sandstone', {d: PATIO, from: 23.75}, 'none'); part(16, 22.4, STACK, 'concrete', 'none', 'none'); part(22.4, 30.35, PALE_R, 'sandstone', 'none', 'none'); part(30.35, E, REDDISH, 'brick', 'none', 'plain');
  // the raised garden over the stone plinth
  const G = 41 - 18.1 - 0.02;
  buildMass(b, at, {ring: [q(0, 0), q(6, 0), q(6, 11.5), q(24.25, 11.5), q(24.25, 0), q(37.9, 0), q(37.9, G + 2.4), q(31.4, G + 2.4), q(31.4, G), q(0, G)], top: 4.45, c: 'stone', roof: 'green', walls: [PLINTH_L, 'none', 'none', 'none', PLINTH_R, 'plain', 'plain', 'none', 'plain', 'plain']});
  for (const [a, z] of [[0, 6], [24.25, 36.2]]) rail(b, frontOf(at, q(a, 0), q(z, 0)), 0.05, z - a - 0.05, 4.45, -0.06, a ? 'glass' : 'bars', a ? 'white' : 'bronze', false);
  // the quay houses: front terraces at 10.7 m between fins, the attic behind
  const h = (t: number, v: number): P2 => q(6 + t, v), L = 18.25;
  buildMass(b, at, {ring: slab(h, 0, L, 0, 3), top: 10.7, c: 'brick', walls: [QUAY, {d: {...CHEEK(true), items: [CHEEK(true).items![0]]}, from: 0}, 'none', {d: {...CHEEK(false), items: [W(0.4, 2.4, 7.7, 9.9, 1, {kind: 'loggia', deep: 1.4, c: 'white'})]}, from: 0}]});
  buildMass(b, at, {ring: slab(h, 0, L, 3, 11.5), top: 13.6, c: 'brick', walls: [{d: ATTIC, from: 10.7}, {d: {...CHEEK(true), items: [W(2.5, 3.7, 5, 7, 1), W(2.5, 3.7, 7.9, 9.8, 1), W(5.6, 7.1, 7.9, 9.8, 1)]}, from: 0}, {d: BACK, from: 4.45}, {d: {...CHEEK(false), items: [W(4.8, 6, 5, 7, 1), W(4.8, 6, 7.9, 9.8, 1), W(1.6, 2.8, 7.9, 9.8, 1)]}, from: 0}]});
  for (const k of [0, 1, 2, 3]) { const t = k === 3 ? L - 0.68 : HOUSE * k; buildMass(b, at, {ring: slab(h, t, t + 0.68, 0, 3), y0: 10.69, top: 13.6, c: 'brick', walls: ['plain', 'plain', 'none', 'plain']}); }
  endParts(b);
}
