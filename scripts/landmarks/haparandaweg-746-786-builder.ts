/**
 * Haparandaweg 746-786 (BAG pand 0363100012242477, 2015): a pale stone apartment house with full-width glazed balconies on the
 * street, a garden deck, and a stone grid house on the Houthavenkade. Fronts read off straightened Gemeente Amsterdam panoramas
 * (2024-2025, CC BY 4.0), heights 3DBAG. The rear of the street house is read from across the water (2022).
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, buildMass, endParts, grid, placer, plot, slab, type Design, type Item} from './newbuild-kit';
import source from './haparandaweg-746-786-footprints.json';

const STEP = 3.13;
const deckRows = (n: number, y: number) => Array.from({length: n}, (_, k): [number, number] => [y + k * STEP, y + 2.25 + k * STEP]);
const gallery = (n: number, y: number): Item[] => grid([[4, 7.4], [12.1, 7.8]], deckRows(n, y), {kind: 'loggia', deep: 1.5, c: 'stone', rail: 'glass', cols: 6});
/** Two shadow joints in each floor band. */
const joints = (n: number, y: number, L: number) => Array.from({length: n}, (_, k) => [0, L, y + k * STEP, y + 0.12 + k * STEP, 0.12, 'stone'] as [number, number, number, number, number, 'stone']);
const STREET: Design = {wall: 'stone', floors: [0, 3], cols: [], frame: 'frame', soffit: 'stone', gate: 'bronze', items: [...gallery(8, 3.6),
  {t: 2.45, w: 3.3, y: [0.05, 2.75], kind: 'gate'}, {t: 6.4, w: 2.4, y: [0.1, 2.75], cols: 2, bars: [0.78]}, {t: 9, w: 1.6, y: [0.05, 2.75], kind: 'door', c: 'glass'}, {t: 11.7, w: 3.3, y: [0.1, 2.75], cols: 2}, {t: 14.9, w: 1.6, y: [0.05, 2.75], kind: 'gate'}],
  boxes: joints(8, 3.4, 16.2)};
const REAR: Design = {wall: 'stone', floors: [0, 3], cols: [], frame: 'frame', soffit: 'stone', items: gallery(7, 3.6 + 0.65).map(i => ({...i, y: [i.y[0], i.y[1] - 0.1] as [number, number]})), boxes: joints(7, 4.05, 16.2)};
const TOP: Design = {wall: 'stone', floors: [0], cols: [], frame: 'frame', items: grid([[2.4, 3.6], [6.3, 3.2], [10, 3.2], [13.8, 3.6]], [[25.45, 27.9]], {cols: 3})};

/** The quay house, t from its left corner: windows and loggias take turns floor by floor in one stone grid. */
const BAYS: [number, number][] = [[1.75, 2.7], [4.75, 2.35], [7.45, 2.25], [10.35, 2.6]];
const QUAY: Design = {wall: 'stone', floors: [0, 4], cols: [], frame: 'white', rail: 'glass', items: [
  ...grid(BAYS, [[4.25, 6.5], [9.9, 12.3]], {cols: 2}), ...grid(BAYS, [[7.15, 9.5], [12.95, 15.3]], {kind: 'loggia', deep: 1.6, c: 'stone'}),
  {t: 1.7, w: 2.6, y: [0.08, 3.45], cols: 3, bars: [0.76], frame: 'frame'}, {t: 4.2, w: 1.9, y: [0.08, 3.45], cols: 2, bars: [0.76], frame: 'frame'}, {t: 5.6, w: 0.7, y: [0.05, 3.45], kind: 'panel', c: 'iron'},
  {t: 6.95, w: 1, y: [0.08, 3.45], kind: 'panel', c: 'iron'}, {t: 8.6, w: 2, y: [0.08, 3.45], cols: 2, bars: [0.76], frame: 'frame'}, {t: 10.85, w: 2, y: [0.08, 3.45], cols: 1, frame: 'frame'}],
  boxes: [[0, 12.1, 3.62, 3.72, 0.05, 'stone'], [0, 12.1, 15.5, 15.6, 0.05, 'stone']]};
const BACK: Design = {wall: 'stone', floors: [0, 4], cols: [], frame: 'white', items: grid([[2, 2.7], [6, 2.7], [10.1, 2.7]], [[4.35, 6.5], [7.2, 9.4], [10.2, 12.4]], {cols: 2})};
/** The side over the garden deck: tall slots by the corner; the side on the stair alley has its own. */
const SIDE: Design = {wall: 'stone', floors: [0, 4], cols: [], frame: 'white', items: [...grid([[7.9, 1.2]], [[4.5, 6.6], [7.2, 9.5], [10, 12.3], [13, 15.2]]), ...grid([[3.2, 1.2]], [[4.5, 6.6], [10, 12.3]])]};
const ALLEY: Design = {wall: 'stone', floors: [0, 4], cols: [], frame: 'white', items: [...grid([[1.6, 1.2]], [[4.5, 6.6], [7.2, 9.5], [10, 12.3], [13, 15.2]]), ...grid([[5.6, 1.2]], [[4.5, 6.6], [7.2, 9.5], [10, 12.3]])]};
const DECK: Design = {wall: 'stone', floors: [0, 4], cols: [], frame: 'frame', gate: 'bronze', items: [{t: 0.95, w: 1.1, y: [0.15, 3.5], kind: 'gate'}, {t: 2.95, w: 2.1, y: [0.08, 3.5], cols: 2, bars: [0.78]}]};

export function buildHaparandaweg746(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), s: (t: number, v: number) => P2 = plot([-515.1, 97.97], [-527.43, 87.45]), q = plot([-500.97, 56.2], [-488.64, 66.7]), L = 16.2;
  beginParts();
  // the street house: 28.7 m at the street, the top floor set back over a terrace at the garden
  buildMass(b, at, {ring: slab(s, 0, L, 0, 14), top: 28.7, c: 'stone', walls: [STREET, 'plain', {d: TOP, from: 25.3}, 'plain']});
  buildMass(b, at, {ring: slab(s, 0, L, 14, 17.2), top: 25.3, c: 'stone', walls: ['none', 'plain', {d: REAR, from: 4.2}, 'plain']});
  buildMass(b, at, {ring: slab(s, 5.2, 9.2, 5, 9.6), y0: 28.69, top: 31, c: 'stone', walls: ['plain', 'plain', 'plain', 'plain']});
  // the garden deck with its bay on the quay
  buildMass(b, at, {ring: [q(0, 0), q(4.1, 0), q(4.1, 12), q(L, 12), q(L, 23.7), q(0, 23.7)], top: 4.2, c: 'stone', roof: 'green', walls: [DECK, 'none', 'none', 'plain', 'none', 'plain']});
  // the quay house
  buildMass(b, at, {ring: slab(q, 4.1, L, 0, 9.2), top: 16.4, c: 'stone', walls: [QUAY, ALLEY, {d: {...BACK, items: grid([[2, 2.7], [6, 2.7], [10.1, 2.7]], [[13.5, 15.7]], {cols: 2})}, from: 13.3}, {d: SIDE, from: 4.2}]});
  buildMass(b, at, {ring: slab(q, 4.1, L, 9.2, 12), top: 13.3, c: 'stone', walls: ['none', 'plain', {d: BACK, from: 4.2}, {d: 'plain', from: 4.2}]});
  endParts(b);
}
