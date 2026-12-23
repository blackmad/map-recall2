/**
 * Dok, Haparandaweg (BAG pand 0363100012255140, permit 2022, built 2025-2026): a long red-brown brick slab that carries on over the
 * road to its eastern neighbour, a cream brick tower on a colonnade behind it, and a low brick block with cream window frames on
 * the park. 3DBAG has no shell. The window grid, storey heights and the underside of the bridge are read off Gemeente Amsterdam
 * panoramas of September and October 2025, when the concrete stood six storeys high (CC BY 4.0); the outline of each part off
 * the PDOK aerial photo (CC BY 4.0); colours, finished heights and the low block off the picture on the site board in those panoramas.
 */
import type {BuildingTools} from './cultural-builders';
import type {Col} from './modern-front-kit';
import {beginParts, box, buildMass, endParts, frontOf, grid, placer, plot, rail, slab, type Design, type Item} from './newbuild-kit';
import source from './haparandaweg-dok-footprints.json';

type Boxes = NonNullable<Design['boxes']>;
const W = (t0: number, t1: number, y0: number, y1: number, cols: number, more: Partial<Item> = {}): Item => ({t: (t0 + t1) / 2, w: t1 - t0, y: [y0, y1], cols, ...more});
const L = 65.37, B = 15.5, TOP = 27.6, TT = 30.6, LOW = 10.6, LINK = 7.4, UNDER = 8.2;
const S = (n: number): [number, number][] => Array.from({length: n}, (_, k) => [6.85 + 2.95 * k, 8.8 + 2.95 * k]);
const RIM: Partial<Item> = {surround: [0.13, 0.05, 'sandstone']};
const cap = (len: number, top: number, c: Col = 'brick'): Boxes => [[0, len, top - 0.35, top, 0.16, c === 'brick' ? 'sandstone' : 'ochre']];
/** The street wall, measured from the bridge's west end: doubles and singles as cast. */
const DBL = [2.9, 14.7, 18.8, 22.7, 26.7, 30.7, 35.3, 47], SGL = [6, 8.6, 10.9, 38.7, 41.2, 43.9];
const NORTH: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [
  ...grid(DBL.map(t => [t, 2.2] as [number, number]), S(7), {cols: 2}), ...grid(SGL.map(t => [t, 1.05] as [number, number]), S(7), {cols: 1}),
  ...grid([[2.9, 2.4], [14.7, 2.4], [18.8, 2.4], [22.7, 2.4], [26.7, 2.4], [30.7, 2.4], [35.3, 2.4], [40, 2.4], [43.9, 2.4], [47, 2.4]], [[3.95, 6.1]], {cols: 2, ...RIM}), ...grid([[6, 1.05], [8.6, 1.05], [10.9, 1.05]], [[3.95, 6.1]], {cols: 1, ...RIM}),
  ...grid([[2.9, 2.4], [14.7, 2.4], [18.8, 2.4], [26.7, 2.4], [30.7, 2.4], [35.3, 2.4], [40, 2.4], [47, 2.4]], [[0.2, 2.95]], {cols: 2, ...RIM}), W(7.4, 9.8, 0.05, 2.95, 2, {kind: 'door', c: 'glass'}), W(21.5, 23.9, 0.05, 2.95, 2, {kind: 'door', c: 'glass'}), W(42.8, 45, 0.05, 2.95, 2, {kind: 'door', c: 'bronze'})],
  boxes: [...cap(L - B, TOP), [0, L - B, 3.4, 3.6, 0.1, 'sandstone'], [0, L - B, 6.36, 6.56, 0.1, 'sandstone']]};
const BR = [2.3, 4.7, 6.95, 9.15, 11.35, 13.6];
const BRIDGE: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: grid(BR.map(t => [t, 1.05] as [number, number]), S(7).slice(1), {cols: 1}), boxes: [...cap(B, TOP), [0, B, UNDER, UNDER + 0.35, 0.1, 'sandstone']]};
/** Court walls with the same cast grid. */
const court = (len: number, ts: [number, number][], top: number, from: number): Design => ({wall: 'brick', floors: [0], cols: [], frame: 'white', items: [...grid(ts, [[0.9, 2.95], [3.95, 5.9], ...S(7)].filter(y => y[0] > from && y[1] < top - 0.4) as [number, number][])], boxes: cap(len, top)});
/** The slab's garden side between its wings, and its end wall under the bridge. */
const SOUTH = court(L - B, [[2.2, 1.05], [5, 2.2], [8.6, 1.05], [12.2, 2.2], [15, 1.05], [29.6, 1.05], [33, 2.2], [36.4, 1.05]], TOP, 0);
const GATE: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: grid([[2.4, 2.2], [5.8, 2.2], [9.1, 2.2]], [[0.2, 2.95], [3.95, 6.1]], {cols: 2, ...RIM}), boxes: [[0, 11.5, 3.4, 3.6, 0.1, 'sandstone']]};
/** The cream tower: paired windows in cream reveals over the tall openings of its foot. */
const tower = (len: number, ts: [number, number][], from: number): Design => ({wall: 'sandstone', floors: [0], cols: [], frame: 'bronze', items: grid(ts, S(8).filter(y => y[0] > from), {surround: [0.12, 0.05, 'ochre']}), boxes: cap(len, TT, 'sandstone')});
const foot = (n: number, len: number): Item[] => grid(Array.from({length: n}, (_, k) => [len * (k + 0.5) / n, len / n - 0.75] as [number, number]), [[0.1, 3.05], [3.5, 6.3]], {cols: 2, frame: 'bronze', depth: 0.35});
const EAST: Design = {...tower(17.8, [[2.2, 1.7], [5.6, 1.7], [9, 1.7], [12.4, 1.7], [15.7, 1.7]], 7.5)};
EAST.items = [...EAST.items!, ...foot(6, 17.8)]; EAST.boxes = [...EAST.boxes!, [0, 17.8, 6.75, 7.4, 0.12, 'sandstone']];
/** The low block: shop windows, groups of three, and a ribbon of narrow panes under the cornice. */
const low = (len: number, n: number, door?: number, clear = 0): Design => {
  const m = len / n, k = Math.round((len - 2.4) / 1.42), r = (len - 2.4) / k;
  return {wall: 'brick', floors: [0], cols: [], frame: 'white', depth: 0.25, items: [
    ...Array.from({length: n}, (_, i): Item[] => { const c = m * (i + 0.5); return c < clear ? [] : [i === door ? W(c - 1.2, c + 1.2, 0.16, 3.1, 2, {kind: 'door', c: 'glass', ...RIM}) : W(c - 1.2, c + 1.2, 0.5, 3.1, 2, RIM), W(c - 1.35, c + 1.35, 4.35, 6.65, 3, RIM)]; }).flat(),
    ...Array.from({length: k}, (_, i): Item => W(1.2 + r * i + 0.16, 1.2 + r * (i + 1) - 0.16, 7.5, 9.6, 1, {depth: 0.3}))],
  boxes: [[0, len, 3.75, 3.95, 0.12, 'sandstone'], [0, len, 7.1, 7.32, 0.12, 'sandstone'], [1.1, len - 1.1, 9.68, 9.84, 0.07, 'sandstone'], [0, len, LOW - 0.4, LOW, 0.25, 'bronze']]};
};

export function buildHaparandawegDok(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), p = plot([-639.39, 45.43], [-704.74, 47.01]), D = 11.5;
  beginParts();
  // the slab, its first fifteen metres over the road
  buildMass(b, at, {ring: slab(p, 0, B, 0, D), y0: UNDER, top: TOP, c: 'brick', soffit: 'concrete', walls: [BRIDGE, 'plain', court(B, BR.map(t => [B - t, 1.05]), TOP, UNDER + 1), 'plain']});
  buildMass(b, at, {ring: slab(p, B, L, 0, D), top: TOP, c: 'brick', walls: [NORTH, 'plain', SOUTH, GATE]});
  const T1 = 26.9, W0 = 37.8, W1 = 49, V1 = 29.3, V2 = 37.3, V3 = 56.2, X1 = 46;
  const yardSide = tower(V1 - D, [[2.2, 1.7], [5.6, 1.7], [9, 1.7], [12.4, 1.7], [15.7, 1.7]], 7.5); yardSide.items = [...yardSide.items!, ...foot(6, V1 - D)];
  // the west wing
  const WV = 21;
  buildMass(b, at, {ring: slab(p, W0, W1, D, WV), top: TOP - 0.4, c: 'brick', walls: ['plain', court(WV - D, [[2.3, 1.05], [4.75, 2.2], [7.2, 1.05]], TOP - 0.4, 0), court(W1 - W0, [[2, 2.2], [5.6, 1.05], [9.2, 2.2]], TOP - 0.4, 0), court(WV - D, [[2.3, 1.05], [4.75, 2.2], [7.2, 1.05]], TOP - 0.4, 0)]});
  // the tower on its colonnade, and the terrace link to the low block
  const tw: [number, number][] = [[2.6, 1.7], [5.7, 1.7], [8.8, 1.7]];
  buildMass(b, at, {ring: slab(p, B, T1, D, V1), top: TT, c: 'sandstone', walls: [{wall: 'sandstone', floors: [0], cols: [], frame: 'bronze', items: grid([[2.6, 1.7], [5.7, 1.7], [8.8, 1.7]], [[28.1, 29.45]], {surround: [0.12, 0.05, 'ochre']}), boxes: cap(T1 - B, TT, 'sandstone')}, yardSide, {...tower(T1 - B, tw, LINK + 1)}, EAST]});
  const lk = V2 - V1;
  buildMass(b, at, {ring: slab(p, B, T1, V1, V2), top: LINK, c: 'sandstone', roof: 'green', walls: ['plain', {wall: 'sandstone', floors: [0], cols: [], frame: 'bronze', items: foot(3, lk)}, 'plain', {wall: 'sandstone', floors: [0], cols: [], frame: 'bronze', items: foot(3, lk), boxes: [[0, lk, 6.75, 7.4, 0.12, 'sandstone']]}]});
  rail(b, frontOf(at, p(B, V1), p(B, V2)), 0.05, lk - 0.05, LINK, -0.2, 'bars', 'bronze', false);
  // the low block on the park, plant on its roof
  buildMass(b, at, {ring: slab(p, B, X1, V2, V3), top: LOW, c: 'brick', walls: [low(X1 - B, 8, undefined, T1 - B + 1.4), low(V3 - V2, 5), low(X1 - B, 8, 3), low(V3 - V2, 5)]});
  buildMass(b, at, {ring: slab(p, 28, 33, 44.5, 48), y0: LOW - 0.01, top: 12.4, c: 'iron', walls: ['plain', 'plain', 'plain', 'plain']});
  // the garden, with an open brick screen two storeys high on the park side
  buildMass(b, at, {ring: slab(p, T1, L, D, V2), top: 0.25, c: 'concrete', roof: 'green', walls: ['plain', 'plain', 'plain', 'plain']});
  buildMass(b, at, {ring: slab(p, X1, L, V2, V3 - 0.6), top: 0.25, c: 'concrete', roof: 'green', walls: ['plain', 'plain', 'plain', 'plain']});
  const G = frontOf(at, p(L, V3), p(X1, V3)), gl = L - X1, n = 6, m = gl / n;
  buildMass(b, at, {ring: slab(p, X1, L, V3 - 0.6, V3), top: 4.35, c: 'brick', roof: 'brick', walls: [{wall: 'brick', floors: [0], cols: [], frame: 'white', items: grid(Array.from({length: n}, (_, k) => [m * (k + 0.5), 2] as [number, number]), [[0.4, 3]], {kind: 'gate'})}, 'plain', {wall: 'brick', floors: [0], cols: [], frame: 'white', items: grid(Array.from({length: n}, (_, k) => [m * (k + 0.5), 2] as [number, number]), [[0.16, 3.1]], {kind: 'gate', ...RIM}), boxes: [[0, gl, 3.75, 3.95, 0.12, 'sandstone']]}, 'plain']});
  for (let k = 0; k <= n; k++) { const c = k * m, a = Math.max(0, c - 0.6), z = Math.min(gl, c + 0.6); box(b, G, a, z, 4.35, 6.6, -0.6, 0, 'brick'); }
  box(b, G, 0, gl, 6.6, 7.4, -0.6, 0, 'brick');
  endParts(b);
}
