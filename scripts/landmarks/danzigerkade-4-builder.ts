/**
 * DANZIGERKADE 4 (BAG pand 0363100012246287, 2017): offices with gold metal floors that run right round, rounded at the north corners, glass set
 * back between them, open terraces at the south ends and a closed ribbed gold wall on the south side. Read from straightened Gemeente Amsterdam
 * panoramas of 2021-2025 (CC BY 4.0) with 3DBAG heights.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, box, buildMass, deck, endParts, front, offset, placer, rail, ribs, type Design} from './newbuild-kit';
import {glassFloor, lengths, posts, rounded, sheet, strip} from './glass-office-parts';
import source from './danzigerkade-4-footprints.json';

const SE: P2 = [-456.3, 287.8], NE: P2 = [-461.6, 308.5], NW: P2 = [-486.4, 301.4], SW: P2 = [-481.1, 280.7];
const SHARP: P2[] = [SE, NE, NW, SW], SLAB = rounded(SHARP, [0, 3.4, 4.2, 0]), GLASS = offset(SLAB, -0.9), FLOORS: [number, number][] = [[6.1, 9.7], [10.3, 13.9], [14.5, 18.1], [18.7, 22.4]];
const N = SLAB.length;

export function buildDanzigerkade4(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), low = rounded(offset(SHARP, -2.1), [0, 2.4, 2.4, 0], 2), len = lengths(GLASS), g = {frame: 'gold' as const}; beginParts();
  // ground floor: tall glass on a concrete plinth, solid at the back of the west side where the garage gate is
  const LL = lengths(low), M = low.length, GROUND: Record<number, Design> = {[M - 2]: sheet('concrete', [...strip(0.35, LL[M - 2] - 7, 0.95, 5.2, 1.6, {...g, max: 6}), {t: LL[M - 2] - 3.6, w: 5.4, y: [0.06, 2.6], kind: 'gate'}, {t: LL[M - 2] - 3.6, w: 5.4, y: [3, 5.1], cols: 3, frame: 'gold'}], {gate: 'gold', boxes: [[LL[M - 2] - 6.6, LL[M - 2] - 0.7, 2.66, 2.94, 0.08, 'gold'], [LL[M - 2] - 6.75, LL[M - 2] - 6.4, 0, 5.3, 0.08, 'gold']]})};
  buildMass(b, at, {ring: low, top: 5.4, c: 'concrete', walls: low.map((_, i) => GROUND[i] ?? (i === M - 1 ? 'plain' : sheet('concrete', strip(0.06, LL[i] - 0.06, 0.95, 5.2, 1.6, {...g, max: 7}))))});
  for (const [k, [y0, y1]] of FLOORS.entries()) {
    const E = len[0], W = len[N - 2], own = {
      0: sheet('gold', [{t: 3.6, w: 6.4, y: [y0 + 0.06, y1 - 0.1], kind: 'hollow' as const, deep: 2.4, c: 'dark' as const}, ...strip(7, E - 0.05, y0 + 0.1, y1 - 0.08, 1.5, g)]),
      [N - 2]: sheet('gold', [...strip(0.05, W - 7, y0 + 0.1, y1 - 0.08, 1.5, g), {t: W - 3.6, w: 6.4, y: [y0 + 0.06, y1 - 0.1], kind: 'hollow' as const, deep: 2.4, c: 'dark' as const}]), [N - 1]: 'plain' as const};
    glassFloor(b, at, GLASS, y0 - 0.02, y1 + 0.02, 1.5, 'gold', own, {sill: 0.12, head: 0.1, g});
    for (const [F, t] of [[front(at, GLASS[0], GLASS[1]), 0.45], [front(at, GLASS[N - 2], GLASS[N - 1]), W - 6.75]] as const) {
      box(b, F, t + 0.1, t + 6.2, y0 + 0.15, y1 - 0.3, -2.35, -2.2, 'glass'); for (const u of [0.1, 1.6, 3.1, 4.6, 6.1]) box(b, F, t + u, t + u + 0.1, y0 + 0.15, y1 - 0.3, -2.2, -2.12, 'gold');
      rail(b, F, t - 0.3, t + 6.2, y0 - 0.02, 0.78, 'glass', 'gold', false, 1.1);
    }
    deck(b, at, SLAB, k ? FLOORS[k - 1][1] : 5.4, y0, 'gold');
  }
  deck(b, at, SLAB, 22.4, 23.2, 'gold', {roof: 'slate'});
  // the south wall: closed, in upright gold ribs from the ground to the roof edge
  const S = front(at, SW, SE); buildMass(b, at, {ring: [[SW[0] - 0.09, SW[1] - 0.05], [SE[0] + 0.04, SE[1] - 0.09], [SE[0] - 0.22, SE[1] + 0.75], [SW[0] - 0.28, SW[1] + 0.72]], top: 23.3, sink: 0, c: 'gold', roof: 'gold', walls: ['plain', 'plain', 'plain', 'plain']});
  for (const [y0, y1] of [[0.3, 11.6], [11.66, 23.1]]) ribs(b, S, 0.2, S.len - 0.2, y0, y1, 0.52, 0.12, 0.22, 'gold');
  posts(b, front(at, SLAB[0], SLAB[1]), [9, 16.8], -0.7, 0.32, 0, 5.4, 'concrete');
  buildMass(b, at, {ring: offset(SHARP, -6), y0: 23.15, top: 24.7, soffit: 'concrete', c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
