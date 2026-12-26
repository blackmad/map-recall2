/**
 * KOIVISTOKADE 56 (BAG pand 0363100012241970, 2013): dark offices on columns over an open car park, three storeys of glass that lean out from a planted ledge
 * to the floor above, a framed glass storey on top and a red ribbed wall on the west side. Read from straightened Gemeente Amsterdam panoramas of 2024-2025
 * (CC BY 4.0) with 3DBAG heights.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, deck, endParts, front, placer, plot, ribs, slab, type Item} from './newbuild-kit';
import {panel, posts, sheet, strip, strips, type Gap} from './glass-office-parts';
import source from './koivistokade-56-footprints.json';

/** t along the kade front from the east, v behind it. */
const Q = plot([-797.18, 367.13], [-823.35, 351.97]), T = 30.24, V = 25;
const LEAN: Gap[] = [[5.5, 8.3], [9.1, 11.9], [12.7, 15.3]];

export function buildKoivistokade56(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), F = front(at, Q(0, 0), Q(T, 0)); beginParts();
  const yard = sheet('bronze', strips(0.8, T - 0.8, [[5.8, 8], [9.4, 11.6], [13, 15.2]], 1.6)), side = (flip: boolean) => sheet('bronze', [[6, 7.8], [9.6, 11.4], [13.2, 15]].flatMap((y): Item[] => [18.5, 21.5].map(v => ({t: flip ? V - 1.3 - v : v, w: 1.5, y: [y[0], y[1]] as [number, number]}))));
  buildMass(b, at, {ring: slab(Q, 0, T, 1.3, V), y0: 4.9, top: 17.6, c: 'bronze', soffit: 'red', walls: [sheet('bronze', []), side(false), yard, side(true)]});
  // the leaning storeys: a ledge, the glass from it out to the floor above, closed wedges at both ends
  for (const [k, [y0, y1]] of LEAN.entries()) {
    deck(b, at, slab(Q, 0, T, -0.05, 1.32), y0 - (k ? 0.8 : 0.6), y0, 'bronze');
    const n = 22, w = (T - 0.6) / n, a = 0.3, quad = (t0: number, t1: number, lift: number): [number, number, number][] => [[t0, y0, -1 + lift], [t1, y0, -1 + lift], [t1, y1 + 0.02, -0.12 + lift], [t0, y1 + 0.02, -0.12 + lift]];
    addPolys(b, F.f, [{pts: quad(a, T - a, 0)}], 'glass'); addPolys(b, F.f, Array.from({length: n + 1}, (_, i) => ({pts: quad(a + w * i - 0.035, a + w * i + 0.035, 0.05)})), 'dark');
    for (const t of [0.02, T - 0.32]) box(b, F, t, t + 0.3, y0, y1 + 0.02, -1.3, -1, 'bronze');
    for (let j = 0; j < 12; j++) { const t = 0.8 + ((j * 2.55 + k * 0.9) % 28); box(b, F, t, t + 1.2, y0, y0 + 0.34, -0.5, -0.18, 'green'); }
  }
  // the framed top storey
  deck(b, at, slab(Q, 0, T, -0.05, 1.32), 15.3, 15.7, 'bronze'); deck(b, at, slab(Q, 0, T, -0.05, 1.32), 17, 17.62, 'bronze', {roof: 'slate'});
  for (const t of [0.01, T - 0.46]) box(b, F, t, t + 0.45, 15.7, 17, -1.31, 0.05, 'bronze');
  for (const i of strip(0.6, T - 0.6, 15.75, 16.95, 1.5)) { const p = i.t - i.w / 2; panel(b, F, [[p, 15.72], [p + i.w, 15.72], [p + i.w, 16.98], [p, 16.98]], -0.5, 0.06, 'glass'); }
  // under it: columns, the glass entrance and concrete cores
  for (const v of [1.4, 9, 16.6, 24.2]) posts(b, F, [0.6, 6, 11.9, 18.2, 24, 29.6], -v, 0.42, 0, 4.92, 'concrete');
  buildMass(b, at, {ring: slab(Q, 12.3, 17.9, 2, 9), top: 4.92, c: 'concrete', walls: [sheet('concrete', [{t: 1.7, w: 2, y: [0.08, 3.1], cols: 2, bars: [0.75]}, {t: 3.9, w: 2, y: [0.08, 3.1], cols: 2, bars: [0.75]}]), 'plain', 'plain', 'plain']});
  buildMass(b, at, {ring: slab(Q, 19, 25, 12, 18), top: 4.92, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  // the red ribbed wall
  const W = front(at, Q(T, 0), Q(T, V)); ribs(b, W, 1.4, 6.6, 0.1, 9.9, 0.34, 0.2, 0.16, 'red'); ribs(b, W, 1.4, 6.6, 9.96, 17.5, 0.34, 0.2, 0.16, 'red');
  const corner: P2[] = slab(Q, 11, 24, 8, 17); buildMass(b, at, {ring: corner, y0: 17.55, top: 20.4, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
