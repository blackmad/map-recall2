/**
 * RIGAKADE 20 (BAG pand 0363100012249741, 2018): four open floors on a bank, each under a deep brown-grey concrete edge that runs right round,
 * carried by light concrete columns with brackets, dark glass set back behind them, and two light panels at the south corner. Read from
 * straightened Gemeente Amsterdam panoramas of 2022-2024 (CC BY 4.0) with 3DBAG heights; replaces a shell. It stands 1.9 m over the street on a
 * grass bank along the two public sides, with the steps and the wall with the number on the south-east side. The square building is the same on the two sides no public camera sees.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, deck, endParts, front, offset, placer, spacedLetters, type Design, type Item} from './newbuild-kit';
import source from './rigakade-20-footprints.json';

const RING: P2[] = [[-784.07, 220.89], [-757, 190.45], [-726.16, 217.87], [-753.4, 248.45]], SLAB = [5.85, 10.05, 14.25, 18.4], TOP = [7.1, 11.3, 15.5, 19.7], FOOT = 2.65;
const POSTS = [6.6, 15.4, 24.2, 33];
/** Glass from column to column on every floor; the corner bay beside the entrance is a light panel with one window. */
const side = (panel: boolean): Design => {
  const e = [0.35, ...POSTS.flatMap(t => [t - 0.5, t + 0.5]), 40.4], items: Item[] = [], boxes: NonNullable<Design['boxes']> = [];
  SLAB.forEach((top, k) => {
    const y: [number, number] = [k ? TOP[k - 1] + 0.1 : FOOT + 0.12, top - 0.1];
    for (let i = 0; i < 5; i++) {
      let a = e[i * 2], z = e[i * 2 + 1];
      if (panel && i === 4) { z = a + 1.5; items.push({t: 37.7, w: 2.6, y: [y[0] + 0.8, y[1] - 0.5], cols: 2}); boxes.push([35.2, 40.3, y[1], y[1] + 0.1, 0.06, 'stone']); }
      items.push({t: (a + z) / 2, w: z - a, y, cols: Math.max(1, Math.round((z - a) / 1.25)), bars: [0.68]});
    }
  });
  return {wall: 'stone', floors: [0], cols: [], frame: 'dark', edge: 0.08, depth: 0.45, items, boxes, extra: (b, F) => {
    for (const t of POSTS) SLAB.forEach((top, k) => { const y = k ? TOP[k - 1] : FOOT; box(b, F, t - 0.42, t + 0.42, y, top, 0, 0.75, 'stone'); box(b, F, t - 0.28, t + 0.28, top - 0.45, top, 0.75, 1.5, 'stone'); });
  }};
};

export function buildRigakade20(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor); beginParts();
  buildMass(b, at, {ring: RING, top: 19.6, c: 'stone', walls: [side(true), side(false), side(false), side(false)].map(d => ({d, from: FOOT}))});
  // the plinth: a light ledge over a strip of air grilles, open to view on the two yard sides
  deck(b, at, offset(RING, 0.5), 2.25, FOOT, 'stone');
  const foot = offset(RING, 0.25), grilles: Design = {wall: 'stone', floors: [0], cols: [], frame: 'dark', items: [4.6, 12.6, 20.6, 28.6, 36.6].map((t): Item => ({t, w: 6.6, y: [0.9, 2.05], kind: 'panel', c: 'dark'}))};
  buildMass(b, at, {ring: foot, top: 2.26, c: 'stone', walls: [{...grilles, wall: 'dark', items: []}, {...grilles, wall: 'dark', items: []}, grilles, grilles]});
  // the grass bank round the south corner, cut by the steps up to the entrance
  const low = offset(RING, 4.6), hi = offset(RING, 0.3), F = front(at, RING[1], RING[2]), flat = {origin: [0, 0], tangent: [1, 0], n: [0, 1]} as typeof F.f;
  const mix = (p: P2, q: P2, u: number): P2 => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  const bank = (p0: P2, p1: P2, q0: P2, q1: P2) => { const [a, c, d, e] = [p0, p1, q0, q1].map(at); addPolys(b, flat, [{pts: [[a[0], 0, a[1]], [c[0], 0, c[1]], [e[0], 1.9, e[1]], [d[0], 1.9, d[1]]]}, {pts: [[e[0], 0, e[1]], [d[0], 0, d[1]], [d[0], 1.9, d[1]], [e[0], 1.9, e[1]]]}, {pts: [[a[0], 0, a[1]], [d[0], 0, d[1]], [e[0], 0, e[1]], [c[0], 0, c[1]]]}], 'green'); for (const [m, n] of [[a, d], [c, e]]) addPolys(b, flat, [{pts: [[m[0], 0, m[1]], [n[0], 0, n[1]], [n[0], 1.9, n[1]]]}], 'green'); };
  bank(low[0], low[1], hi[0], hi[1]); bank(low[1], mix(low[1], low[2], 0.32), hi[1], mix(hi[1], hi[2], 0.32)); bank(mix(low[1], low[2], 0.52), low[2], mix(hi[1], hi[2], 0.52), hi[2]);
  for (let k = 0; k < 11; k++) box(b, F, 15.4, 20.6, 0, 2.6 - k * 0.235, 0.5 + k * 0.36, 0.86 + k * 0.36, 'stone');
  box(b, F, 13.6, 15.3, 0, 3.4, 0.55, 4.6, 'concrete'); box(b, F, 7.2, 14.6, 0, 2.3, 4.65, 4.95, 'stone'); spacedLetters(b, F, '20', 12, 1.05, 0.8, 0.75, 1, 'bronze', 4.95);
  SLAB.forEach((y, k) => deck(b, at, offset(RING, 1.95), y, TOP[k], 'concrete', k < 3 ? {rail: 'bars', railC: 'frame', h: 0.5, step: 0.9} : {roof: 'slate'}));
  endParts(b);
}
