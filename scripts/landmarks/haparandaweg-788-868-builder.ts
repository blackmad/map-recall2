/**
 * Haparandaweg 788-868 (BAG pand 0363100012243162, 2015): an orange-red brick house with three stacks of glazed bay boxes on the
 * street, balconies over a raised garden, an outside stair to that garden and a brick house with glass balconies on the
 * Houthavenkade. Read off straightened Gemeente Amsterdam panoramas (2021-2025, CC BY 4.0); heights 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, endParts, frontOf, grid, placer, plot, rail, slab, storeys, type Design, type Item} from './newbuild-kit';
import source from './haparandaweg-788-868-footprints.json';

const W = (t0: number, t1: number, y0: number, y1: number, cols: number, more: Partial<Item> = {}): Item => ({t: (t0 + t1) / 2, w: t1 - t0, y: [y0, y1], cols, ...more});
const BOX = storeys(3.55, 6.4, 3.13, 8), BAYS: [number, number][] = [[2.8, 2.05], [5.9, 2.05], [10.95, 2.05]];
const NARROW: [number, number][] = [[7.2, 8.7], [9.4, 11.4], [12.8, 14.3], [15, 17], [18.5, 19.9], [20.9, 22.9], [24.3, 25.6]];
const WIDE: [number, number][] = [[7.2, 8.7], [10.1, 11.5], [12.4, 14.3], [15.3, 17.3], [18.8, 20.1], [21, 22.9], [24, 25.8]];
const STREET: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [
  ...grid(BAYS, BOX, {kind: 'bay', deep: 0.6, c: 'white', cols: 2, bars: [0.36]}),
  ...NARROW.map(y => W(0.72, 1.68, y[0], y[1], 2)), ...WIDE.map(y => W(7.05, 8.95, y[0], y[1], 3)), ...NARROW.map(y => W(12.1, 13.15, y[0], y[1], 2)),
  // the plinth storeys: tall dark-framed bays, the garage grille and the entrance
  {t: 2, w: 2.5, y: [0.05, 1.9], kind: 'gate'}, W(0.75, 3.85, 2.05, 3, 1, {kind: 'panel', c: 'bronze'}), W(3.4, 3.85, 0.05, 1.9, 1, {kind: 'panel', c: 'bronze'}), W(0.75, 1.65, 3.2, 5.9, 1, {frame: 'bronze'}),
  W(4.45, 5.6, 0.1, 3, 1, {frame: 'bronze', bars: [0.5]}), W(5.7, 6.65, 0.04, 3, 1, {kind: 'door', c: 'glass', frame: 'bronze'}),
  W(7.3, 9.4, 0.1, 2.95, 3, {frame: 'bronze'}), W(7.3, 9.4, 3.1, 5.95, 3, {frame: 'bronze', bars: [0.42]}), W(9.95, 13.1, 0.1, 3, 4, {frame: 'bronze'}), W(12.1, 13.1, 3.2, 5.95, 1, {frame: 'bronze', bars: [0.42]}),
], boxes: [[0, 14.07, 6.55, 6.65, 0.04, 'brick']]};
/** The garden side: glass balconies at both ends, two narrow windows a floor between them. */
const FL = storeys(4.25, 6.45, 2.98, 8);
const REAR: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', rail: 'glass', railC: 'white', slab: 'concrete', items: [
  ...grid([[2.5, 2.5], [11.6, 2.5]], FL, {kind: 'balcony', bw: 3, deep: 1.3, cols: 2}), ...grid([[5.7, 0.95], [7.95, 0.95]], FL.map(([a, z]) => [a + 0.4, z] as [number, number]), {cols: 1, bars: [0.3]})]};
/** The quay house: balconies change place floor by floor. */
const F3: [number, number][] = [[3.75, 6.35], [6.95, 9.45], [10.05, 12.5]];
const slim = (t: number, w: number) => F3.map(([a, z]): Item => ({t, w, y: [a + 0.1, z], cols: 1, bars: [0.27]}));
const QUAY: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', rail: 'glass', railC: 'white', slab: 'concrete', items: [
  ...[2.12, 8.62].flatMap((t): Item[] => F3.map(([a, z], k): Item => ({t, w: 2.5, y: [a, z], cols: 2, ...(k === 1 ? {} : {kind: 'balcony' as const, bw: 3.05, deep: 1.3})}))), ...slim(4.55, 1), ...slim(6.2, 1),
  W(0.85, 3.4, 0.08, 3.25, 3, {bars: [0.62]}), W(4.5, 6.2, 0.08, 3.2, 3, {bars: [0.62]}), W(7.4, 9.9, 0.08, 3.25, 3, {bars: [0.62]})], boxes: [[0, 10.57, 13.3, 13.6, 0.06, 'brick'], [0, 10.57, 12.95, 13.05, 0.04, 'brick']]};
const SIDE: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [...grid([[7.1, 0.75], [8.6, 0.75]], [[0.9, 3.3], [4.1, 6.5], [7.2, 9.5], [10.2, 12.5]], {bars: [0.3]}), ...grid([[2.6, 0.75]], [[4.4, 6.5], [7.2, 9.5], [10.2, 12.5]], {bars: [0.3]})]};
const BACK: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [...grid([[2, 2.4], [8.5, 2.4]], [[4.1, 6.4], [7.1, 9.4], [10.1, 12.4]], {cols: 2}), ...grid([[5.25, 1]], [[4.4, 6.4], [7.4, 9.4], [10.4, 12.4]], {bars: [0.3]})]};

export function buildHaparandaweg788(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), s = plot([-504.48, 107.21], [-515.1, 97.97]), q = plot([-485.93, 68.98], [-477.88, 75.84]), L = 14.07, H = 10.57;
  beginParts();
  buildMass(b, at, {ring: slab(s, 0, L, 0, 17.8), top: 28.4, c: 'brick', walls: [STREET, 'plain', REAR, 'plain']});
  buildMass(b, at, {ring: slab(s, 5, 8, 7, 10.5), y0: 28.39, top: 29.6, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  buildMass(b, at, {ring: slab(q, 0, H, 0, 10.1), top: 13.6, c: 'brick', walls: [QUAY, 'plain', {d: BACK, from: 3.9}, SIDE]});
  // the long balcony of the second floor
  const F = frontOf(at, q(0, 0), q(H, 0)); box(b, F, 1.95, 8.6, 6.72, 6.92, 0, 1.3, 'concrete'); rail(b, F, 2, 8.55, 6.92, 1.24, 'glass', 'white');
  // the raised garden, reached by a straight stair in the alley beside the quay house
  buildMass(b, at, {ring: [q(-3.5, 10.1), q(H, 10.1), q(H, 23.15), q(-3.5, 23.15)], top: 3.9, c: 'brick', roof: 'green', walls: ['plain', 'plain', 'plain', 'plain']});
  const N = 13; for (let i = 0; i < N; i++) buildMass(b, at, {ring: slab(q, -2.1, -0.06, 1.6 + i * 0.65, 1.6 + (i + 1) * 0.65), top: 3.9 * (i + 1) / N, c: 'concrete', roof: 'concrete', walls: [{d: 'plain', from: 3.9 * i / N}, 'none', 'none', 'plain']});
  rail(b, frontOf(at, q(-3.4, 1.3), q(-0.05, 1.3)), 0, 3.35, 0, 0, 'bars', 'bronze', false, 2.1);
  rail(b, frontOf(at, q(-3.4, 10.1), q(-2.15, 10.1)), 0, 1.25, 3.9, -0.1, 'bars', 'bronze', false);
  endParts(b);
}
