/**
 * ARCHANGELKADE 22, MOERMANSKKADE 73-79 (BAG pand 0363100012239306, 2012): a long white block that steps up from west to east over an open car park, with
 * balcony slabs and glass on the north and at both ends, a south wall with rows of square windows, and a low glass-fronted hall at the back. Read from
 * straightened Gemeente Amsterdam panoramas of 2024-2025 (CC BY 4.0) with 3DBAG heights. Tenants' names are left out.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, deck, endParts, front, placer, plot, slab, type Item} from './newbuild-kit';
import {posts, sheet, spread, strip, ventStrip} from './glass-office-parts';
import source from './archangelkade-22-footprints.json';

/** t along the south wall from the west, v behind it. */
const Q = plot([-935.48, 475.34], [-863.84, 497.55]), T = 75, V = 21.1;
/** The floors: foot, top and where each begins on the west. */
const FLOORS: [number, number, number][] = [[5.3, 9.3, 0], [9.3, 13.1, 6.3], [13.1, 16.9, 13], [16.9, 20.7, 19.5]];

export function buildArchangelkade22(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), R = {rail: 'bars' as const, railC: 'bronze' as const, h: 1, step: 0.35}; beginParts();
  for (const [k, [y0, y1, t0]] of FLOORS.entries()) {
    const south: Item[] = []; for (let t = 7.2; t < T - 3; t += 2.95) if (t > t0 + (k ? 5 : 0)) south.push({t: t - t0, w: 1.35, y: [y0 + 1, y0 + 2.75], cols: 1});
    const end = 2.2, L = T - t0 - end;
    buildMass(b, at, {ring: slab(Q, t0 + (k ? 0 : 2.4), T - end, 0, V - 2), y0: y0 - 0.02, top: y1 - 0.5, c: 'stone', soffit: 'concrete', walls: [
      sheet('stone', south.map(i => ({...i, t: i.t - (k ? 0 : 2.4)}))), sheet('stone', strip(1.6, V - 2.3, y0 + 0.15, y1 - 0.75, 1.5)), sheet('stone', ventStrip(0.4, L - (k ? 0.3 : 2.7), y0 + 0.15, y1 - 0.75, 1.5, 6.5, 'dark')), sheet('stone', ventStrip(0.4, V - 2.4, y0 + 0.15, y1 - 0.75, 1.6, 6.5, 'dark'))]});
    // the slab over the floor runs out as a balcony on the north, east and west
    deck(b, at, slab(Q, t0 - (k ? 1.4 : 0), T + 0.2, -0.05, V + 0.2), y1 - 0.5, y1, 'concrete', {roof: k === 3 ? 'slate' : 'concrete', ...(k < 3 ? {...R, edges: [1, 2, 3]} : {})});
  }
  deck(b, at, slab(Q, 0, T + 0.2, -0.05, V + 0.2), 4.7, 5.3, 'concrete', {...R, edges: [2, 3]});
  // the south wall closes the west end of every floor with a slanted cheek
  const S = front(at, Q(0, 0), Q(T, 0)); for (const [y0, y1, t0] of FLOORS) box(b, S, t0, t0 + 2.6, y0 - 0.02, y1 - 0.5, -0.3, -0.02, 'stone');
  // under it: columns over the car park on the west, a closed foot and a glass front on the east
  for (const v of [1, 7.4, 13.8, 20]) posts(b, S, spread(1.5, 33, 6), -v, 0.45, 0, 4.72, 'concrete');
  buildMass(b, at, {ring: slab(Q, 35, T - 1.6, 0.15, 36.4), top: 4.72, c: 'stone', walls: [sheet('stone', [{t: 6, w: 3, y: [0.06, 2.6], kind: 'gate'}, {t: 30, w: 1.2, y: [0.06, 2.4], kind: 'door'}], {gate: 'dark'}), sheet('concrete', [...strip(1, 12, 0.35, 4.3, 1.7, {bars: [0.68]}), {t: 13.4, w: 2.2, y: [0.35, 4.3], cols: 2}, ...strip(15, 35.6, 0.35, 4.3, 1.7, {bars: [0.68]})]), sheet('stone', [{t: 24, w: 4, y: [0.06, 3], kind: 'gate'}], {gate: 'dark'}), sheet('stone', [{t: 24, w: 1.2, y: [0.06, 2.4], kind: 'door'}])]});
  // the canopy of the hall: a white band on the street side, a closed end wall at the north
  deck(b, at, slab(Q, 39.6, T, V + 0.25, 37), 4.7, 6.2, 'stone', {roof: 'slate'}); buildMass(b, at, {ring: slab(Q, 62, T, 36.42, 37), top: 4.72, c: 'stone', walls: ['none', 'plain', 'plain', 'plain']});
  buildMass(b, at, {ring: slab(Q, 26, 34, 3, 8), y0: 20.65, top: 21.9, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
