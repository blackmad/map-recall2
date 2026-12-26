/**
 * DANZIGERKADE 23 (BAG pand 0363100012241048, 2010): a long body lifted off the ground on columns over open parking: weathered upright boards on both
 * long sides with a few slit windows, and at both ends a glass wall that turns the rounded corners behind upright fins. Read from straightened Gemeente
 * Amsterdam panoramas of 2024-2025 (CC BY 4.0) with 3DBAG heights.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, box, buildMass, endParts, front, offset, placer, plot, ribs, slab, type Item, type MassWall} from './newbuild-kit';
import {lengths, posts, rounded, sheet, strips, type Gap} from './glass-office-parts';
import source from './danzigerkade-23-footprints.json';

/** t along the kade front from the south, v behind it. */
const Q = plot([-572.55, 670.62], [-577.95, 690.95]), T = 20.9, V = 62.8, SPLIT = 30, FOOT = 4.6;
const FRONT = rounded([...slab(Q, 0, T, 0, SPLIT)], [2.6, 2.6, 0, 0], 4), BACK = rounded([...slab(Q, 0, T, SPLIT, V)], [0, 0, 2.6, 2.6], 4);
const SLITS: [number, number][] = [[4, 6.4], [9, 12.6], [15, 9.4], [21, 13.4], [26, 7.2]];

/** Glass in five storeys with a fin at every pane, or boards. */
function shell(b: BuildingTools, at: (p: P2) => P2, ring: P2[], top: number, boards: number[], skip: number) {
  const L = lengths(ring), n = Math.round((top - FOOT) / 4), h = (top - 0.5 - FOOT) / n, ys = Array.from({length: n}, (_, k): Gap => [FOOT + 0.3 + h * k, FOOT + 0.1 + h * (k + 1)]);
  const slit = (len: number): Item[] => SLITS.map(([t, y]) => ({t, w: 0.7, y: [y, y + 2.6]} as Item)).filter(i => i.t < len - 1 && i.y[1] < top - 1);
  buildMass(b, at, {ring, y0: FOOT, top, c: 'red', soffit: 'concrete', walls: ring.map((_, i): MassWall => i === skip ? 'none' : boards.includes(i) ? sheet('red', slit(L[i])) : L[i] < 3 ? sheet('slate', [], {zones: [[ys[0][0], ys[n - 1][1], 'glass']]}) : sheet('slate', strips(0.05, L[i] - 0.05, ys, 1.35, {bars: [0.72], joint: 0.1})))});
  ring.forEach((p, i) => {
    if (i === skip) return;
    const F = front(at, p, ring[(i + 1) % ring.length]);
    if (boards.includes(i)) { ribs(b, F, 0.1, F.len - 0.1, FOOT + 0.02, top - 0.02, 0.62, 0.2, 0.05, 'red', slit(L[i]).map(s => [s.t - 0.35, s.t + 0.35, s.y[0], s.y[1]] as [number, number, number, number])); return; }
    if (L[i] < 3) for (const [k, [y0, y1]] of ys.entries()) { if (k) box(b, F, 0, F.len, ys[k - 1][1], y0, 0, 0.06, 'slate'); box(b, F, 0, F.len, y0 + (y1 - y0) * 0.72, y0 + (y1 - y0) * 0.72 + 0.07, 0, 0.05, 'dark'); }
    const m = Math.max(1, Math.round(F.len / 1.35)); for (let k = 0; k < m; k++) { const t = F.len * k / m; box(b, F, t, t + 0.09, FOOT + 0.02, top + 0.35, 0.02, 0.3, 'bronze'); }
  });
}

export function buildDanzigerkade23(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor); beginParts();
  // rounded() turns corner 0 and 1 into five points each: the walls after them are the glass front and the north side
  shell(b, at, FRONT, 20.9, [9, 11], 10); shell(b, at, BACK, 17.2, [1, 11], 0);
  const step = front(at, Q(T, SPLIT), Q(0, SPLIT)); buildMass(b, at, {ring: slab(Q, 0, T, SPLIT - 0.02, SPLIT), y0: 17.2, top: 20.9, c: 'red', walls: ['none', 'none', 'plain', 'none']}); void step;
  // the parking under it: columns, a glass entrance and the concrete core
  const F = front(at, Q(0, 0), Q(T, 0)); for (let v = 1.4; v < V; v += 7.4) posts(b, F, [1.4, 7.4, 13.5, 19.5], -v, 0.4, 0, FOOT + 0.02, 'concrete');
  buildMass(b, at, {ring: slab(Q, 1.8, 6.4, 5, 16), top: FOOT, c: 'concrete', walls: [sheet('concrete', [{t: 2.3, w: 3.8, y: [0.1, 3.6], cols: 3}]), sheet('concrete', strips(0.3, 10.7, [[0.1, 3.6]], 1.4)), 'plain', 'plain']});
  buildMass(b, at, {ring: slab(Q, 8, 13, 34, 42), top: FOOT, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  buildMass(b, at, {ring: offset(slab(Q, 6, 15, 8, 22), 0), y0: 20.85, top: 23, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
