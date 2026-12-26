/**
 * MOERMANSKKADE 600-616 (BAG pand 0363100012251311, 2020): offices in dark metal whose east front leans out over an open forecourt on two slanting legs;
 * thin-edged slabs between bands of glass that widen floor by floor towards the west, a raised car park and steps under them. Read from straightened
 * Gemeente Amsterdam panoramas of 2024-2025 (CC BY 4.0) with 3DBAG heights.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, box, buildMass, deck, endParts, front, offset, placer, plot, slab} from './newbuild-kit';
import {glassFloor, lengths, panel, sheet, strip} from './glass-office-parts';
import source from './moermanskkade-600-footprints.json';

/** t along the east front from the south, v behind it. */
const Q = plot([-991.85, 571.42], [-998.93, 592.83]), T = 22.55, S = 18.2;
/** Every slab: its underside and top, how far the front stands back, how far the west half widens to the south and north, where it ends. */
const SLABS: [number, number, number, number, number, number][] = [[6, 6.9, 4.7, 6.7, 6.9, 48.3], [9.8, 10.7, 3.5, 5.4, 6, 48], [13.7, 14.6, 2.4, 3.6, 4.4, 47], [17.5, 18.4, 1.2, 2.5, 2.9, 46], [21.6, 22.5, 0, 0, 0, 42]];
const ring = ([, , v0, a, c, v1]: number[]): P2[] => [Q(0, v0), Q(T, v0), Q(T, S - 6), Q(T + c, S), Q(T + c, v1), Q(-a, v1), Q(-a, S), Q(0, S - 6)];

export function buildMoermanskkade600(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), g = {frame: 'dark' as const, max: 5}; beginParts();
  SLABS.forEach((s, k) => {
    const r = ring(s); deck(b, at, r, s[0], s[1], 'brick', {roof: k === 4 ? 'slate' : 'bronze', soffit: 'brick'});
    r.forEach((p, i) => { const F = front(at, p, r[(i + 1) % 8]); box(b, F, 0, F.len, s[1] - 0.05, s[1] + 0.1, -0.05, 0.05, 'stone'); });
    if (k === 4) return;
    const n = SLABS[k + 1], y0 = s[1] - 0.02, y1 = n[0] + 0.02, inner = offset(ring([0, 0, n[2] + 0.35, n[3], n[4], n[5]]), -0.95), L = lengths(inner);
    // on both sides of the head the glass begins behind the leg
    const from = 4.8 + 5 * (1 - y0 / 22.45) - n[2] - 1.3, side = (a: number, z: number) => sheet('slate', strip(a, z, y0 + 0.12, y1 - 0.12, 1.5, g));
    glassFloor(b, at, inner, y0, y1, 1.5, 'slate', {1: side(from, L[1] - 0.08), 7: side(0.08, L[7] - from)}, {g});
  });
  // the raised ground floor: a dark car park wall and a glass hall on it
  const base = [Q(1.5, 15), Q(T - 1.5, 15), Q(T + 6.2, 20), Q(T + 6.2, 47.6), Q(-6, 47.6), Q(-6, 20)];
  buildMass(b, at, {ring: base, top: 2.6, c: 'brick', walls: [sheet('brick', [{t: 6, w: 5, y: [0.08, 2.4], kind: 'gate'}, {t: 14, w: 4.4, y: [0.08, 2.4], cols: 3}], {gate: 'dark'}), ...[0, 1, 2, 3, 4].map((i): 'plain' | ReturnType<typeof sheet> => i % 2 ? sheet('brick', strip(1, [27, 0, 27][i - 1] ? 26 : 33, 1.2, 2.2, 1.5)) : 'plain')]});
  glassFloor(b, at, offset(base, -0.8), 2.58, 6.02, 1.6, 'slate', {}, {g});
  // steps up to the hall on the north and south side of the forecourt
  for (const [t0, t1] of [[T - 5, T + 1.5], [-1.5, 5]]) for (let k = 0; k < 7; k++) buildMass(b, at, {ring: slab(Q, t0, t1, 10.4 + k * 0.62, 14.98), y0: k * 0.37, top: (k + 1) * 0.37, ...(k ? {} : {sink: 0}), c: 'concrete', roof: 'concrete', walls: ['plain', 'plain', 'none', 'plain']});
  // the two slanting legs, standing back at the ground and carrying the roof corner
  const N = front(at, Q(T, 0), Q(T, S)), Z = front(at, Q(0, S), Q(0, 0));
  panel(b, N, [[6.7, 0], [9.4, 0], [4.4, 22.45], [0.02, 22.45]], 0.12, 0.98, 'brick'); panel(b, Z, [[S - 9.4, 0], [S - 6.7, 0], [S - 0.02, 22.45], [S - 4.4, 22.45]], 0.12, 0.98, 'brick');
  buildMass(b, at, {ring: slab(Q, 6, 17, 10, 25), y0: 22.45, top: 25, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
