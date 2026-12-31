/**
 * MOERMANSKKADE 301-309 (BAG pand 0363100012244865, 2018): a glass office block with deep dark slabs right round at every floor, their light edges the
 * only lines on it, and narrow opening windows in light frames. Read from straightened Gemeente Amsterdam panoramas of 2024-2025 (CC BY 4.0) with
 * 3DBAG heights.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, deck, endParts, front, offset, placer, plot, slab} from './newbuild-kit';
import {glassFloor, lengths, sheet, strip, ventStrip, type Gap} from './glass-office-parts';
import source from './moermanskkade-301-footprints.json';

/** t along the east side from the south, v behind it. */
const Q = plot([-909.02, 628.43], [-923.01, 668.88]), RING = slab(Q, 0, 42.8, 0, 21.2), GLASS = offset(RING, -0.4), L = lengths(GLASS);
const TOPS = [4.9, 8.5, 12.1, 15.7, 19.3, 22.9];

export function buildMoermanskkade301(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor); beginParts();
  const wall = (i: number, y0: number, y1: number) => sheet('slate', ventStrip(0.1, L[i] - 0.1, y0, y1, 1.5, 3.6, 'stone'));
  TOPS.forEach((top, k) => {
    const y0 = k ? TOPS[k - 1] : 0, lo = top - 0.45;
    if (k) buildMass(b, at, {ring: GLASS, y0: y0 - 0.02, top: lo + 0.02, c: 'slate', walls: [0, 1, 2, 3].map(i => wall(i, y0 + 0.1, lo - 0.1))});
    else buildMass(b, at, {ring: GLASS, top: lo + 0.02, c: 'slate', walls: [0, 1, 2, 3].map(i => sheet('slate', i === 1 ? [...strip(0.1, 8, 0.12, lo - 0.1, 1.5), {t: 10, w: 3.6, y: [0.06, 2.9], cols: 3}, {t: 10, w: 3.6, y: [3.05, lo - 0.1], cols: 3}, ...strip(12, L[1] - 0.1, 0.12, lo - 0.1, 1.5)] : ventStrip(0.1, L[i] - 0.1, 0.12, lo - 0.1, 1.5, 3.6, 'stone')))});
    // the first slab stops short of the north-west corner, where the glass runs two floors high
    const ring = k ? offset(RING, 1.1) : slab(Q, -1.1, 34, -1.1, 22.3);
    deck(b, at, ring, lo, top, 'bronze', {roof: k === 5 ? 'slate' : 'bronze'});
    ring.forEach((p, i) => { const F = front(at, p, ring[(i + 1) % 4]); box(b, F, 0, F.len, top - 0.14, top + 0.03, 0, 0.05, 'concrete'); });
  });
  const R: Gap[] = [[8, 13], [14, 17]]; buildMass(b, at, {ring: slab(Q, 14, 28, R[0][0], R[0][1]), y0: 22.85, top: 26.7, c: 'bronze', walls: ['plain', 'plain', 'plain', 'plain']}); buildMass(b, at, {ring: slab(Q, 26, 32, R[1][0], R[1][1]), y0: 22.85, top: 24, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  glassFloor(b, at, slab(Q, 29, 34, 6, 11), 22.85, 25, 1.5, 'bronze');
  endParts(b);
}
