/**
 * MOERMANSKKADE 500-516 (BAG pand 0363100012245742, 2020): white-framed glass boxes stacked with every other one pushed out over the one below, terraces
 * between them, and a closed white south wall with rows of small square windows. Read from straightened Gemeente Amsterdam panoramas of 2024-2025
 * (CC BY 4.0) with 3DBAG heights. Tenants' names are left out.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, endParts, front, placer, plot, rail, slab, type Item} from './newbuild-kit';
import {sheet, strip, ventStrip} from './glass-office-parts';
import source from './moermanskkade-500-footprints.json';

/** t along the east side from the south, v behind it. */
const Q = plot([-1008.66, 610.98], [-1016.4, 634.26]);
/** The stacked floors: t from, to, v from, to, foot, top. */
const BOXES: [number, number, number, number, number, number][] = [[0, 22.6, 0.6, 41.6, 0, 5.1], [0, 26.2, 2.4, 42.4, 5.1, 9], [0, 23.4, 0, 42.6, 9, 12.65], [0, 22, 3, 40, 12.65, 16.1], [0, 27.4, 1, 41, 16.1, 19.8]];

export function buildMoermanskkade500(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor); beginParts();
  BOXES.forEach(([t0, t1, v0, v1, y0, y1], k) => {
    const lo = y0 + (k === 0 ? 0.6 : 0.55), hi = y1 - (k === 0 ? 0.45 : 0.55), W = t1 - t0, D = v1 - v0;
    const glass = (len: number) => sheet('stone', k === 0 ? strip(0.3, len - 0.3, lo, hi, 0.95) : ventStrip(0.3, len - 0.3, lo, hi, 1.7, 5.4, 'concrete'));
    // the closed south wall runs from the back to the front; its windows stand in one grid
    const south: Item[] = []; for (let v = 3.2; v < 40; v += 1.95) if (k && D - (v1 - v) > 1 && v1 - v > 1 && !(k === 1 && v < 6)) south.push({t: v1 - v, w: 0.85, y: [y0 + 1.15, y0 + 2.5], cols: 1});
    buildMass(b, at, {ring: slab(Q, t0, t1, v0, v1), y0, top: y1, c: 'stone', roof: 'slate', soffit: 'concrete', walls: [glass(W), glass(D), glass(W), k ? sheet('stone', south) : sheet('stone', [{t: 30, w: 1.4, y: [0.06, 2.4], kind: 'door'}, {t: 12, w: 1.2, y: [3, 3.9], kind: 'panel', c: 'dark'}])]});
    if (k < 4) { // a rail along the terrace in front of the next, set-back floor
      const n = BOXES[k + 1], E = front(at, Q(t0, v0), Q(t1, v0)); if (n[2] > v0 + 1) for (let s = 0.2; s < W - 1; s += (W - 0.4) / 3) rail(b, E, s, s + (W - 0.4) / 3 - 0.08, y1, -0.2, 'bars', 'bronze', false, 1, 0.35);
    }
  });
  for (const [t, v] of [[25.4, 6], [25.4, 16], [25.4, 26], [25.4, 36]]) { const F = front(at, Q(0, v), Q(27, v)); box(b, F, t, t + 0.3, 0, 5.12, 0, 0.3, 'stone'); }
  // the ramp to the entrance on the north side
  buildMass(b, at, {ring: slab(Q, 22.62, 25, 3, 20), top: 0.6, sink: 0, c: 'stone', roof: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  buildMass(b, at, {ring: slab(Q, 8, 15, 18, 29), y0: 19.75, top: 23.2, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']}); buildMass(b, at, {ring: slab(Q, 4, 12, 30, 35), y0: 19.75, top: 21.2, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
