/**
 * MOERMANSKKADE 401-413 (BAG pand 0363100012245506, 2019): long bands of glass between white ribbed parapets that turn the rounded corners, deep planted
 * terraces on the north and east sides and a glass ground floor. Read from straightened Gemeente Amsterdam panoramas of 2024-2025 (CC BY 4.0) with
 * 3DBAG heights.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, box, buildMass, deck, endParts, front, placer, plot, slab} from './newbuild-kit';
import {glassFloor, lengths, rounded, sheet, strip, type Gap} from './glass-office-parts';
import source from './moermanskkade-401-footprints.json';

/** t along the east side from the south, v behind it. */
const Q = plot([-961.95, 611.7], [-975.65, 651.05]), T = 41.67, V = 20.9;
const ring = (t0: number, t1: number, v0: number, v1: number, r: number): P2[] => rounded(slab(Q, t0, t1, v0, v1), [r, r, r, r], 3);
const BANDS: Gap[] = [[4.3, 5.7], [7.95, 9.25], [11.6, 12.9], [15.2, 16.5], [18.8, 20.1], [22, 22.9]];

export function buildMoermanskkade401(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), low = slab(Q, 1.2, T - 2.4, 1.6, V - 0.9), L = lengths(low); beginParts();
  buildMass(b, at, {ring: low, top: 4.35, c: 'slate', walls: low.map((_, i) => sheet('slate', [...strip(0.1, L[i] - 0.1, 0.12, 4.2, 1.5, {bars: [0.72], max: 6})]))});
  BANDS.forEach(([lo, top], k) => {
    const out = ring(0, T, 0, V, 2.2);
    // the parapet stands on the slab: a closed band outside, the terrace floor lies lower behind it
    deck(b, at, out, lo, lo + 0.45, 'stone', {soffit: 'concrete', roof: k === 5 ? 'slate' : 'concrete'});
    out.forEach((p, i) => { const F = front(at, p, out[(i + 1) % out.length]); box(b, F, 0, F.len, lo + 0.45, top, -0.16, 0, 'stone'); });
    if (k === 5) return;
    glassFloor(b, at, ring(0.35, T - 2.6, k % 2 ? 1.5 : 2, V - 0.35, 1.8), lo + 0.44, BANDS[k + 1][0] + 0.02, 1.5, 'slate', {}, {sill: 0.95, head: 0.12, g: {max: 4}});
    // planting along the east and north parapets
    const E = front(at, Q(2, 0), Q(T - 2, 0)), N = front(at, Q(T, 2), Q(T, V - 2));
    for (let j = 0; j < 9; j++) { const t = 1 + ((j * 4.1 + k * 1.7) % 34); box(b, E, t, t + 1.5, top - 0.35, top + 0.16, -0.62, -0.17, 'green'); }
    for (let j = 0; j < 4; j++) { const t = 0.6 + ((j * 4.3 + k * 2.3) % 14.4); box(b, N, t, t + 1.4, top - 0.35, top + 0.16, -0.62, -0.17, 'green'); }
  });
  buildMass(b, at, {ring: slab(Q, 12, 26, 7, 14), y0: 22.4, top: 26.7, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
