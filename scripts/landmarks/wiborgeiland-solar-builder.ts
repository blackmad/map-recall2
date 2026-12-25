/**
 * WIBORGEILAND, the solar house at the head of the island (BAG pand 0363100012247676, 2018, 17 homes): cream walls hung with tall strips
 * of near-black solar panels between white French windows, a yellow brick foot, a timber front door, boxed-out balconies, and a tilted
 * roof with a flaring green underside over the north half. Read from Gemeente Amsterdam panoramas (2021-2022, CC BY 4.0); heights
 * 3DBAG less the street (its ground is 3.1 m lower).
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, type Col, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, endParts, front, grid, placer, prow, type Design, type Item} from './newbuild-kit';
import source from './wiborgeiland-solar-footprints.json';

type Y2 = [number, number];
type Box = [number, number, number, number, number, Col];
const N: P2 = [-372.12, 87.62], W: P2 = [-381.6, 79.57], S: P2 = [-375.45, 58.54], E: P2 = [-359.19, 72.38];
const mix = (a: P2, c: P2, m: number): P2 => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]); return [a[0] + (c[0] - a[0]) * m / L, a[1] + (c[1] - a[1]) * m / L]; };
/** the ends of the upper storey on the two long walls */
const UE = mix(E, N, 7.8), US = mix(W, S, 16.4);
const FOOT = 14.05, WALL = 16.95;
const Y: Y2[] = [[0.55, 3.05], [3.75, 6.35], [7.1, 9.6], [10.4, 12.95]], TOP: Y2 = [14.25, 16.35];
const col = (t: number, w: number, ys: Y2[] = Y, more: Partial<Item> = {}): Item[] => grid([[t, w]], ys, {cols: w > 1.9 ? 3 : w > 1.1 ? 2 : 1, bars: [0.8], ...more});
/** solar panels from t0 to t1, up y0..y1, in rows with a pale joint */
const pv = (t0: number, t1: number, y0 = 2.05, y1 = 13.35): Box[] => { const n = Math.round((y1 - y0) / 1.62), h = (y1 - y0) / n; return Array.from({length: n}, (_, k) => [t0, t1, y0 + k * h, y0 + (k + 1) * h - 0.05, 0.07, 'blue'] as Box); };
const D = (items: Item[], boxes: Box[], base = 1.95): Design => ({wall: 'sandstone', floors: [0, 4], cols: [], frame: 'white', railC: 'concrete', slab: 'concrete', door: 'pink', edge: 0.1, items, boxes, base: [base, 'ochre']} as Design);
const both = (lo: Item[], loB: Box[], up: Item[], upB: Box[], base?: number): [Design, Design] => [D(lo, loB, base), {...D(up, upB), base: undefined}];

const [NE, NE_UP] = both([...col(3, 2.3), ...col(6.75, 0.75), ...col(13, 0.75), {t: 10.2, w: 3, y: [0.05, 2.95], kind: 'door', c: 'pink', cols: 4, bars: [0.33, 0.66]}, ...Y.slice(0, 2).map((y): Item => ({t: 16.5, w: 2.3, y: [y[0] - 0.4, y[1]], kind: 'loggia', deep: 1.3, c: 'sandstone', rail: 'none'})), ...col(16.5, 2.3, Y.slice(2))],
  [...pv(0.4, 1.6), ...pv(4.35, 6.2), ...pv(7.3, 12.45, 3.55), ...pv(13.55, 15.1), ...pv(17.85, 19.5)], [{t: 1.6, w: 2.1, y: [14.35, 16.1], cols: 2, bars: [0.5]}, {t: 5.2, w: 0.75, y: TOP}, {t: 10.7, w: 2.7, y: TOP, cols: 2, bars: [0.33, 0.66]}], [...pv(3.75, 4.65, 14.1, 16.6), ...pv(5.75, 7.3, 14.1, 16.6)]);
const YG: Y2[] = [[0.1, 3.3], ...Y.slice(1)];
const [NW, NW_UP] = both([...col(2.3, 1.65, YG), ...col(6.1, 1.65, YG), ...col(10, 1.65, YG)], [...pv(0.35, 1.3), ...pv(3.3, 5.1), ...pv(7.1, 9), ...pv(11, 12.1)], [...col(2.45, 1.45, [TOP]), ...col(6.1, 1.65, [TOP]), ...col(9.95, 1.45, [TOP]), {t: 0.8, w: 1.3, y: [14.4, 16.1], bars: [0.33, 0.66]}, {t: 11.65, w: 1.25, y: [14.4, 16.1], bars: [0.33, 0.66]}], [...pv(3.4, 5.1, 14.1, 16.6), ...pv(7.1, 8.95, 14.1, 16.6)]);
const LOG = (t: number, w: number): Item[] => Y.map(y => ({t, w, y: [y[0] - 0.25, y[1]], kind: 'loggia', deep: 1.3, c: 'sandstone', rail: 'glass', railC: 'concrete'}));
const [SW, SW_UP] = both([...col(1.75, 0.8, YG), ...col(6, 1.25, YG), ...LOG(10.75, 1.4), ...col(14.2, 0.8), ...col(18.2, 0.8)], [...pv(0.3, 1.2), ...pv(2.3, 5.2), ...pv(6.8, 9.85), ...pv(11.65, 13.65), ...pv(14.75, 17.65), ...pv(18.75, 21.5)],
  [{t: 1, w: 1.7, y: [14.4, 16.1], cols: 2, bars: [0.33, 0.66]}, {t: 6, w: 1.25, y: TOP, cols: 2, bars: [0.8]}, {t: 10.75, w: 1.4, y: TOP, cols: 2, bars: [0.8]}, {t: 14.2, w: 1.8, y: [14.4, 16.1], cols: 2, bars: [0.5]}], [...pv(2.3, 5.2, 14.1, 16.6), ...pv(6.8, 9.85, 14.1, 16.6)]);
const SE = D([...col(1.6, 0.7), ...col(5.7, 0.7), ...LOG(10.15, 1.45), ...col(12.75, 1.5), ...col(17.4, 0.8), ...col(19.45, 0.8)], [...pv(0.35, 1.05, 0.6), ...pv(2.15, 5.15, 0.6), ...pv(6.25, 9.2, 0.6), ...pv(11.1, 11.8, 0.6), ...pv(13.65, 16.85, 0.6), ...pv(17.95, 18.9, 0.6), ...pv(20, 21.05, 0.6)], 0.5);
const UPSE = {...D([...col(3, 2.4, [[14.3, 16.3]]), ...col(8, 2.4, [[14.3, 16.3]]), ...col(13.5, 2.4, [[14.3, 16.3]])], []), base: undefined};

export function buildWiborgeilandSolar(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor);
  beginParts();
  buildMass(b, at, {ring: [N, W, S, E], top: FOOT, c: 'sandstone', roof: 'stone', walls: [NW, SW, SE, NE]});
  buildMass(b, at, {ring: [N, W, US, UE], y0: FOOT - 0.01, top: WALL, c: 'sandstone', walls: [NW_UP, SW_UP, UPSE, NE_UP]});
  // the tilted roof: walls run up to it, its green underside flares out, the edge stands 1.3 m off the wall
  const ring = [N, W, US, UE], out: P2[] = ring.map((p, i) => { const l = ring[(i + 3) % 4], r = ring[(i + 1) % 4], nrm = (a: P2, c: P2): P2 => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / L, -(c[0] - a[0]) / L]; }, m = nrm(l, p), k = nrm(p, r), d = 1.3 / (1 + m[0] * k[0] + m[1] * k[1]); return [p[0] + (m[0] + k[0]) * d, p[1] + (m[1] + k[1]) * d]; });
  const dir: P2 = [(E[1] - S[1]) / 21.35, -(E[0] - S[0]) / 21.35], rise = (p: P2) => WALL + 0.05 + 0.115 * Math.max(0, -((p[0] - US[0]) * dir[0] + (p[1] - US[1]) * dir[1]));
  const f = {origin: [0, 0], tangent: [1, 0], n: [0, 1]} as Parameters<typeof addPolys>[1], v = (p: P2, y: number): [number, number, number] => { const a = at(p); return [a[0], y, a[1]]; };
  const top: P2[] = [];
  ring.forEach((p, i) => {
    const r = ring[(i + 1) % 4], o = out[i], s = out[(i + 1) % 4], edge = (x: P2) => rise(x) + 0.95;
        const n = Math.max(2, Math.round(Math.hypot(r[0] - p[0], r[1] - p[1]) / 6)), mid = (a: P2, c: P2, k: number): P2 => [a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n];
    const cut = (a: P2, c: P2) => Array.from({length: n}, (_, k) => mid(a, c, k)); top.push(...cut(o, s)); addPolys(b, f, [{pts: [v(p, WALL), v(r, WALL), v(r, rise(r)), ...cut(p, r).reverse().map(x => v(x, rise(x)))]}], 'sandstone');
    for (let k = 0; k < n; k++) { const a = mid(p, r, k), c = mid(p, r, k + 1), g = mid(o, s, k), h = mid(o, s, k + 1); addPolys(b, f, [{pts: [v(a, rise(a)), v(c, rise(c)), v(h, edge(h)), v(g, edge(g))]}], 'green'); addPolys(b, f, [{pts: [v(g, edge(g)), v(h, edge(h)), v(h, edge(h) + 0.28), v(g, edge(g) + 0.28)]}], 'copper'); }
  });
  addPolys(b, f, [{pts: top.map(p => v(p, rise(p) + 1.23))}], 'slate');
  // balconies boxed out on the street corners
  const F = front(at, E, N), Q = front(at, N, W);
  for (const [H, t, h, ys, d] of [[F, 3, 1.6, [7.1, 10.4], 1.7], [F, 16.5, 1.6, [7.1, 10.4], 1.7], [Q, 2.3, 1.15, [7.1, 10.4, 14.25], 1.35], [Q, 10, 1.15, [7.1, 10.4, 14.25], 1.35]] as [typeof F, number, number, number[], number][]) for (const y of ys) prow(b, H, [[t - h, 0], [t - h, d], [t + h, d], [t + h, 0]], y - 0.42, y - 0.06, 'concrete', {rail: 'glass', railC: 'concrete'});
  // the solar strip along the terrace over the water
  const G = front(at, S, E); for (const t of [1, 7, 14, 20.3]) box(b, G, t - 0.06, t + 0.06, FOOT, FOOT + 0.52, -0.6, -0.48, 'concrete');
  box(b, G, 0.1, 10.65, FOOT + 0.5, FOOT + 0.62, -1.3, 0.25, 'blue'); box(b, G, 10.7, 21.25, FOOT + 0.5, FOOT + 0.62, -1.3, 0.25, 'blue');
  endParts(b);
}
