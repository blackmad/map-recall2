/**
 * Haparandaweg 870-900 with Houthavenkade 37-43 (BAG pand 0363100012243309, 2016): a dark concrete frame on the street, glass walls
 * on both sides of a stack of deep balconies, a roof terrace with a pool, a raised garden and a taupe house with black window
 * groups on the quay. Read off straightened Gemeente Amsterdam panoramas (2021-2025, CC BY 4.0), the garden side from across the
 * water (2022); heights 3DBAG, the pool from the PDOK aerial photo.
 */
import type {BuildingTools} from './cultural-builders';
import type {Col} from './modern-front-kit';
import {beginParts, buildMass, endParts, frontOf, grid, placer, plot, rail, slab, storeys, type Design, type Item} from './newbuild-kit';
import {group, surround} from './haparandaweg-grid';
import source from './haparandaweg-870-900-footprints.json';

type Box = [number, number, number, number, number, Col];
const W = (t0: number, t1: number, y0: number, y1: number, cols: number, more: Partial<Item> = {}): Item => ({t: (t0 + t1) / 2, w: t1 - t0, y: [y0, y1], cols, ...more});
const ROWS: [number, number][] = [[2.45, 4.75], [4.95, 7.1], [7.85, 9.9], [10.3, 12.5], [13.2, 15.3], [15.8, 18], [18.9, 21], [21.9, 24.1], [25, 27.4]];
const LOGGIA = ROWS.slice(1).map(([a], k): [number, number] => [a, k === 7 ? 27.6 : a + 2.25]);
const bars = [0, 6.45, 13.05, 19.8].map((t): Box => [t, t + 0.28, 0, 28.9, 0.16, 'concrete']);
const STREET: Design = {wall: 'concrete', floors: [0], cols: [], frame: 'dark', rail: 'bars', railC: 'bronze', items: [
  ...ROWS.flatMap(([a, z], k) => [W(0.4, 6.3, a, z, 1, {mull: k % 3 ? [0.17, 0.4, 0.6, 0.8] : [0.2, 0.42, 0.7]}), W(13.45, 19.7, a, z, 1, {mull: k % 3 === 1 ? [0.16, 0.34, 0.56, 0.78] : [0.25, 0.5, 0.75]})]),
  ...LOGGIA.map(y => W(6.85, 12.95, y[0], y[1], 4, {kind: 'loggia', deep: 2, c: 'slate'})),
  // black ground floor: the timber garage gate, the glazed hall two storeys high, the shop and its doors
  W(0.5, 2.9, 0.05, 1.75, 4, {kind: 'door', c: 'ochre'}), W(6.95, 12.8, 0.08, 4.3, 5, {bars: [0.68]}), W(13.55, 14.5, 0.05, 2.1, 1, {kind: 'door', c: 'glass'}), W(14.8, 18.3, 0.15, 2.1, 3), W(18.6, 19.6, 0.05, 2.1, 1, {kind: 'door', c: 'iron'})],
  base: [2.25, 'iron'], boxes: [...bars, ...[7.3, 12.75, 18.3, 24.3].map((y): Box => [0, 20.1, y, y + 0.42, 0.22, 'concrete']), ...[10, 15.45, 21.25].map((y): Box => [6.5, 13.2, y, y + 0.28, 0.2, 'concrete'])]};
/** The garden side: three glazed bays, broad concrete bands. */
const G3: [number, number][] = [[3.5, 6], [10.05, 6], [16.6, 6]];
const LOW: Design = {wall: 'concrete', floors: [0], cols: [], frame: 'dark', items: grid(G3, storeys(4.1, 6.4, 2.95, 6), {cols: 5}), boxes: storeys(6.55, 6.85, 2.95, 6).map(([a, z]): Box => [0, 20.1, a, z, 0.12, 'concrete'])};
const HIGH: Design = {wall: 'concrete', floors: [0], cols: [], frame: 'dark', items: [W(0.5, 6.5, 22.65, 28.2, 4, {bars: [0.42]}), ...grid(G3.slice(1), [[22.65, 24.85], [25.75, 28.2]], {cols: 6})]};

const TAUPE: Design = {wall: 'sandstone', floors: [0], cols: [], frame: 'dark', items: [...group(0.45, 6.5, 5.5, 10.5, 2), ...group(8.55, 14.4, 5.6, 10.5, 2), W(0.45, 4.4, 0.1, 2.35, 2, {edge: 0.12}), W(0.45, 6.5, 2.5, 4.65, 4, {edge: 0.12}), W(8.7, 14.4, 2.5, 4.85, 4, {edge: 0.12}), W(10.1, 14.4, 0.1, 2.3, 3, {edge: 0.12}),
  W(4.6, 6.4, 0.05, 2.2, 2, {kind: 'door', c: 'iron'}), W(6.95, 7.95, 0.05, 2.35, 1, {kind: 'door', c: 'iron'}), W(8.8, 9.8, 0.05, 2.2, 1, {kind: 'door', c: 'iron'})],
  boxes: [...surround(0.45, 6.5, 5.5, 10.5, 'dark'), ...surround(8.55, 14.4, 5.6, 10.5, 'dark'), [0, 15.2, 11.75, 11.9, 0.05, 'dark']]};
const BACK: Design = {wall: 'sandstone', floors: [0], cols: [], frame: 'dark', items: [...group(0.8, 6.6, 6.2, 11, 2), ...group(8.6, 14.4, 6.2, 11, 2), W(0.8, 6.6, 3.6, 5.6, 4), W(8.6, 14.4, 3.6, 5.6, 4)]};
const SIDE: Design = {wall: 'sandstone', floors: [0], cols: [], frame: 'dark', items: [W(1.4, 2.6, 5.8, 10.4, 1, {bars: [0.5]}), W(7.2, 8.4, 5.8, 8, 1)]};
const PENT = (L: number): Design => ({wall: 'sandstone', floors: [0], cols: [], frame: 'dark', items: [W(0.6, L - 0.6, 12.1, 14.3, Math.round(L / 1.6))]});
const GATE: Design = {wall: 'iron', floors: [0], cols: [], frame: 'dark', items: [W(0.4, 1.4, 0.05, 2.4, 1, {kind: 'door', c: 'sandstone'}), W(2.2, 3.7, 0.05, 2.5, 2, {kind: 'gate'})]};

export function buildHaparandaweg870(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), s = plot([-489.01, 120.05], [-504.48, 107.21]), q = plot([-477.88, 75.84], [-462.59, 88.78]), L = 20.1;
  beginParts();
  buildMass(b, at, {ring: slab(s, 0, L, 0, 16.3), top: 28.9, c: 'concrete', walls: [STREET, 'plain', {d: HIGH, from: 22.2}, 'plain']});
  buildMass(b, at, {ring: slab(s, 0, L, 16.3, 17.9), top: 22.2, c: 'concrete', walls: ['none', 'plain', LOW, 'plain']});
  const R = frontOf(at, s(L, 17.9), s(0, 17.9));
  rail(b, R, 0.1, L - 0.1, 22.2, -0.1, 'bars', 'bronze', false);
  // the roof: a pale deck with a pool, and the lift house
  buildMass(b, at, {ring: slab(s, 13.4, 19.5, 3, 13.5), y0: 28.88, top: 29.05, c: 'white', roof: 'white', walls: ['plain', 'plain', 'plain', 'plain']});
  buildMass(b, at, {ring: slab(s, 16.3, 18.8, 4.6, 11.5), y0: 29.04, top: 29.12, c: 'white', roof: 'blue', walls: ['plain', 'plain', 'plain', 'plain']});
  buildMass(b, at, {ring: slab(s, 8.5, 12.4, 4, 9), y0: 28.88, top: 31.9, c: 'white', walls: [{...PENT(3.9), wall: 'white', items: [W(0.8, 3.1, 29.2, 31.3, 2)]}, 'plain', 'plain', 'plain']});
  // the raised garden, its low gate wall on the quay, and the taupe house
  buildMass(b, at, {ring: [q(15.2, 0.3), q(20, 0.3), q(20, 23.05), q(0, 23.05), q(0, 10.9), q(15.2, 10.9)], top: 3.4, c: 'iron', roof: 'green', walls: [GATE, 'plain', 'none', 'plain', 'none', 'none']});
  rail(b, frontOf(at, q(15.2, 0.3), q(20, 0.3)), 0.05, 4.7, 3.4, -0.1, 'bars', 'bronze', false);
  buildMass(b, at, {ring: slab(q, 0, 15.2, 0, 10.9), top: 11.9, c: 'sandstone', walls: [TAUPE, SIDE, {d: BACK, from: 3.4}, 'plain']});
  buildMass(b, at, {ring: slab(q, 4.7, 11, 3, 10.8), y0: 11.89, top: 14.8, c: 'sandstone', walls: [PENT(6.3), PENT(7.8), 'plain', 'plain']});
  rail(b, frontOf(at, q(0, 0), q(15.2, 0)), 0.1, 15.1, 11.9, -0.3, 'bars', 'bronze', false, 0.9);
  endParts(b);
}
