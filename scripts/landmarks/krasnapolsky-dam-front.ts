/**
 * Grand Hotel Krasnapolsky on the Dam: the old front with the Grand Café and the entrance, and the two narrow houses the hotel took in to its
 * left (one stone bay, then dark-brown brick over tall shop windows). Read from Gemeente Amsterdam panoramas (CC BY 4.0) recording_2025-07-03_03-29-47_02590,
 * _02596, _02602 and _02653; wall lengths and tops from 3DBAG (21.7 m old front, 20.3 m beside it).
 *
 * Every wall is a masonry Front with its openings cut in; `t` runs from the viewer's left.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import type {Frame} from './nearbar-kit';
import {lettering} from './venue-kit';

export const OLD_TOP = 21.72, SIDE_TOP = 20.28;
/** Window axes of the old front, metres from its left end; the fourth is the entrance with its group of three windows. */
const BAYS = [2.2, 7.4, 12.4, 22.8], DOOR = 18.0, WIN = 2.9, TRIPLE = [-1.35, 0, 1.35];

const frameAt = (f: Front): Frame => {
  const [p, q, n] = [f.at(0), f.at(1), f.at(0, 1)];
  return {origin: p, tangent: [q[0] - p[0], q[1] - p[1]], n: [n[0] - p[0], n[1] - p[1]]};
};

/** A flat shape on the ground plan (t, o), counter-clockwise seen from above the pavement side, standing from y0 to y1. */
function standing(f: Front, ring: P2[], y0: number, y1: number, c: Col) {
  const tri = T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), []), area = T.ShapeUtils.area(ring.map(p => new T.Vector2(...p)));
  const r = area > 0 ? ring : [...ring].reverse(), at = (i: number) => ring[i];
  const out: [number, number, number][] = [];
  for (const t of tri) {
    const [a, b, d] = t.map(at), up = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0, v = up ? [a, b, d] : [a, d, b];
    for (const p of v) out.push([p[0], y1, p[1]]);
    for (const p of [...v].reverse()) out.push([p[0], y0, p[1]]);
  }
  r.forEach((p, i) => { const q = r[(i + 1) % r.length]; out.push([q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y0, q[1]], [p[0], y1, p[1]], [q[0], y1, q[1]]); });
  f.tris(out, c);
}

/** The bowed balcony: a stone shelf on a thinner lip and a closed dark rail. */
function balcony(f: Front, t: number, w: number, y: number) {
  const bow = (g: number, n = 6): P2[] => Array.from({length: n + 1}, (_, k) => { const u = -1 + 2 * k / n; return [t + u * (w / 2 + g), 0.5 + 0.38 * (1 - u * u) + g] as P2; });
  const shelf = (g: number): P2[] => [[t - w / 2 - g, 0], ...bow(g), [t + w / 2 + g, 0]];
  standing(f, shelf(-0.12), y - 0.14, y, 'stone'); standing(f, shelf(0.06), y, y + 0.16, 'stone');
  const outer = bow(0), inner = bow(-0.07);
  standing(f, [[t - w / 2, 0], ...outer, [t + w / 2, 0], [t + w / 2 - 0.07, 0], ...inner.reverse(), [t - w / 2 + 0.07, 0]], y + 0.24, y + 1.1, 'green');
  for (const s of [-1, 1]) f.box(t + s * (w / 2 - 0.08) - 0.05, t + s * (w / 2 - 0.08) + 0.05, y + 0.16, y + 0.24, 0.38, 0.48, 'green');
  f.box(t - 0.05, t + 0.05, y + 0.16, y + 0.24, 0.79, 0.87, 'green');
}

export function buildDamFront(b: BuildingTools, a: P2, e: P2) {
  const f = new Front(b, a, e), L = f.len, fr = frameAt(f), H = OLD_TOP;
  const three = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
  const cafe = BAYS.map(t => three(t, WIN, 1.45, 5.2)), first = BAYS.map(t => three(t, WIN, 6.3, 9.85)), second = BAYS.map(t => three(t, WIN, 11.1, 13.7)), third = BAYS.map(t => three(t, WIN, 15.0, 17.15));
  const small = ([[6.3, 9.85], [11.1, 13.7], [15.0, 17.15]] as const).flatMap(([y0, y1]) => TRIPLE.map(d => three(DOOR + d, 0.98, y0, y1)));
  const attic = [...BAYS.map(t => three(t, 3.7, 17.95, 20.35)), three(DOOR, 4.3, 17.95, 20.35)], door = three(DOOR, 3.6, 0.95, 4.35);
  f.wall(rect(0, L, 0, H), [...cafe, ...first, ...second, ...third, ...small, ...attic, door], 'stone', 0, 0.32);

  // --- windows -------------------------------------------------------------------------------------------------------------------------------
  const white = {frame: 'white' as Col, depth: 0.3, bar: 0.1};
  for (const h of [...first, ...second, ...third]) f.glaze(h, {...white, lights: 3, transoms: [h.y0 + (h.y1 - h.y0) * 0.6]});
  for (const h of small) f.glaze(h, {...white, bar: 0.09, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.6]});
  for (const h of attic) f.glaze(h, {frame: 'white', depth: 0.3, bar: 0.09, lights: 4, transoms: [19.7]});
  for (const h of [...second, ...third]) f.box(h.t - WIN / 2 - 0.12, h.t + WIN / 2 + 0.12, h.y0 - 0.16, h.y0, 0, 0.14, 'stone');

  // --- brick piers and ornament friezes on the second and third floors ----------------------------------------------------------------------------
  const edges = [...BAYS.slice(0, 3).map(t => [t - WIN / 2 - 0.32, t + WIN / 2 + 0.32]), [DOOR - 2.2, DOOR + 2.2], [BAYS[3] - WIN / 2 - 0.32, BAYS[3] + WIN / 2 + 0.32]];
  const piers: [number, number][] = [[0.06, edges[0][0]], ...edges.slice(1).map((x, i) => [edges[i][1], x[0]] as [number, number]), [edges[4][1], L - 0.06]];
  for (const [t0, t1] of piers) {
    if (t1 - t0 < 0.25) continue;
    f.box(t0, t1, 10.95, 17.45, 0, 0.07, 'brick');
    if (t1 - t0 > 0.7) { const c = (t0 + t1) / 2; f.box(c - 0.32, c + 0.32, 17.45, 18.35, 0, 0.42, 'stone'); f.box(c - 0.24, c + 0.24, 17.1, 17.45, 0.07, 0.3, 'stone'); }
  }
  for (const [t, w] of [...BAYS.map(t => [t, WIN]), [DOOR, 3.7]]) {
    f.box(t - w / 2, t + w / 2, 14.0, 14.55, 0, 0.05, 'sandstone');
    for (let k = 0; k < 5; k++) f.disc(t + (k - 2) * w / 5.4, 14.275, k % 2 ? 0.13 : 0.19, 0.1, 'stone', 8);
  }

  // --- string courses, plinth, eave ------------------------------------------------------------------------------------------------------------
  f.run([[0, 10.15], [0.12, 10.15], [0.3, 10.45], [0.3, 10.62], [0, 10.75]], 0, L, 'stone');
  f.box(0, L, 0, 0.95, 0, 0.1, 'stone');
  f.box(0, L, 17.45, 17.62, 0, 0.16, 'stone');
  f.run([[0, 20.6], [0.35, 20.6], [1.25, 20.95], [1.25, 21.4], [0, 21.72]], 0, L, 'red');
  for (let t = 0.35; t < L; t += 1.04) f.box(t - 0.07, t + 0.07, 20.42, 20.62, 0, 0.62, 'red');
  for (const t of [...BAYS, DOOR]) {
    const w = t === DOOR ? 4.1 : 3.5; // the attic's thin railings
    f.box(t - w / 2, t + w / 2, 18.75, 18.82, 0.24, 0.3, 'green'); f.box(t - w / 2, t + w / 2, 18.02, 18.08, 0.24, 0.3, 'green'); f.box(t - w / 2 - 0.1, t + w / 2 + 0.1, 17.8, 17.92, 0, 0.34, 'stone');
    for (let k = 0; k <= 10; k++) { const x = t - w / 2 + 0.03 + (w - 0.06) * k / 10; f.box(x - 0.025, x + 0.025, 17.92, 18.8, 0.245, 0.295, 'green'); }
  }

  // --- Grand Café: timber windows under dark blinds, vents, wall lamps ------------------------------------------------------------------------------
  for (const h of cafe) {
    f.glaze({...h, y1: 3.35}, {frame: 'ochre', depth: 0.3, bar: 0.13, lights: 1});
    f.box(h.t - WIN / 2, h.t + WIN / 2, 3.3, h.y1, -0.3, -0.1, 'green');
    f.run([[-0.1, 3.36], [0.42, 2.98], [0.42, 2.86], [0.38, 2.86], [-0.1, 3.24]], h.t - WIN / 2 - 0.02, h.t + WIN / 2 + 0.02, 'green');
    lettering(b, fr, 'GRAND CAFÉ', h.t, 4.1, 0.021, 0.02, 'white', -0.02); lettering(b, fr, 'KRASNAPOLSKY', h.t, 3.75, 0.034, 0.02, 'white', -0.02);
    for (const d of [-1, 0, 1]) f.box(h.t + d * 0.95 - 0.38, h.t + d * 0.95 + 0.38, 0.2, 0.64, 0.1, 0.16, 'dark');
  }
  for (const t of [0.35, 4.8, 9.9, 14.35, 24.6]) for (const d of [-0.17, 0, 0.17]) f.box(t + d - 0.07, t + d + 0.07, 3.55, 4.35, 0, d ? 0.16 : 0.22, 'pink');
  for (const t of BAYS) balcony(f, t, 3.6, 5.95);
  balcony(f, DOOR, 4.5, 5.95);

  // --- the entrance: steps, glass doors, vaulted canopy, two lanterns on carved brackets --------------------------------------------------------------------
  for (let k = 0; k < 5; k++) f.box(DOOR - 2.3, DOOR + 2.3, k * 0.19, (k + 1) * 0.19, 0, 1.75 - k * 0.32, 'stone');
  f.glaze(door, {frame: 'dark', depth: 0.32, bar: 0.12, lights: 4, transoms: [3.4]});
  const vault: Hole = {t: DOOR, w: 4.6, y0: 3.75, y1: 5.0, rise: 0.8}, inside: Hole = {t: DOOR, w: 4.4, y0: 3.85, y1: 4.88, rise: 0.74};
  f.slab(outline(vault, 0, 8), 0, 4.2, 'green', [outline(inside, 0, 8)]); f.face(outline(inside, 0, 8), [], 4.1, 'green');
  for (const s of [-1, 1]) f.column(DOOR + s * 2.15, 4.05, 0, 3.75, 0.07, 'green', 8);
  for (const s of [-1, 1]) {
    const t = DOOR + s * 2.75;
    f.box(t - 0.3, t + 0.3, 4.55, 5.5, 0, 0.3, 'stone'); f.box(t - 0.36, t + 0.36, 5.5, 5.95, 0, 0.55, 'stone'); f.box(t - 0.44, t + 0.44, 5.95, 6.15, 0, 0.85, 'stone');
    const at = (y: number, g: T.BufferGeometry, c: Col) => f.put(g.translate(t, y, 0.42), c);
    at(6.27, new T.CylinderGeometry(0.4, 0.4, 0.24, 8), 'green'); at(6.72, new T.CylinderGeometry(0.33, 0.33, 0.66, 8), 'pink'); at(7.1, new T.CylinderGeometry(0.44, 0.44, 0.12, 8), 'green');
    at(7.15, new T.SphereGeometry(0.4, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1), 'green'); at(7.68, new T.CylinderGeometry(0.06, 0.1, 0.22, 6), 'green');
    for (const d of [-0.28, 0.28]) f.box(t + d - 0.03, t + d + 0.03, 6.39, 7.04, 0.65, 0.76, 'green');
  }

  // --- roof letters on their rail -----------------------------------------------------------------------------------------------------------------
  f.box(1.0, L - 1.0, 21.98, 22.06, 0.68, 0.76, 'green');
  for (let t = 1.2; t < L - 1; t += 2.8) f.box(t - 0.04, t + 0.04, 21.4, 21.98, 0.68, 0.76, 'green');
  lettering(b, fr, 'GRAND HOTEL KRASNAPOLSKY', L / 2, 22.1, 0.15, 0.02, 'dark', 0.8, 0.04);
}

/** One stone bay: a tall shop window and four wide dark-framed windows over it. */
export function buildStoneBay(b: BuildingTools, a: P2, e: P2) {
  const f = new Front(b, a, e), L = f.len, t = L / 2 + 0.05, w = Math.min(3.5, L - 1.1);
  const shop: Hole = {t, w, y0: 0.95, y1: 6.05}, wins = [[7.1, 9.2], [10.4, 12.5], [13.7, 15.8], [17.0, 18.9]].map(([y0, y1]) => ({t, w, y0, y1}));
  f.wall(rect(0, L, 0, SIDE_TOP), [shop, ...wins], 'stone', 0, 0.28);
  f.glaze(shop, {frame: 'dark', depth: 0.28, lights: 3, transoms: [2.6, 3.8, 5.0]});
  for (const h of wins) { f.glaze(h, {frame: 'dark', depth: 0.22, lights: 1, bar: 0.09}); for (const d of [-0.3, 0.3]) f.box(t + d * w - 0.035, t + d * w + 0.035, h.y0 + 0.09, h.y1 - 0.09, -0.22, -0.14, 'dark'); f.box(t - w / 2, t + w / 2, h.y0 - 0.1, h.y0, 0, 0.08, 'stone'); }
  f.box(0, L, 6.3, 6.5, 0, 0.14, 'stone'); f.box(0, L, 0, 0.8, 0, 0.07, 'stone'); f.box(0, L, SIDE_TOP - 0.35, SIDE_TOP, 0, 0.2, 'stone');
  for (const s of [0.28, L - 0.28]) for (const d of [-0.12, 0.05]) f.box(s + d - 0.06, s + d + 0.06, 3.55, 4.35, 0, 0.18, 'pink');
}

/** Dark-brown brick over a stone ground floor of tall shop windows; the white window frames stand proud of the brick. */
export function buildBrownWing(b: BuildingTools, a: P2, e: P2) {
  const f = new Front(b, a, e), L = f.len, cols = [L * 0.31, L * 0.7];
  const shops: Hole[] = [L * 0.27, L * 0.74].map(t => ({t, w: 3.1, y0: 0.95, y1: 6.05}));
  const wins: Hole[] = ([[7.9, 9.8], [11.0, 12.9], [14.1, 16.0]] as const).flatMap(([y0, y1]) => cols.map(t => ({t, w: 2.0, y0, y1}))), top: Hole[] = cols.map(t => ({t, w: 2.8, y0: 17.1, y1: 18.9}));
  f.wall(rect(0, L, 0, 7.1), shops, 'stone', 0, 0.28); f.wall(rect(0, L, 7.1, SIDE_TOP), [...wins, ...top], 'copper', 0, 0.2);
  for (const h of shops) f.glaze(h, {frame: 'dark', depth: 0.28, lights: 3, transoms: [2.6, 3.8, 5.0]});
  for (const h of [...wins, ...top]) { f.glaze(h, {frame: 'white', depth: 0.14, lights: 3, bar: 0.08}); f.surround(h, 'white', 0.1, 0.05); f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.12, h.y0, 0, 0.1, 'white'); }
  f.box(0, L, 6.35, 7.1, 0, 0.1, 'stone'); f.box(0, L, 6.95, 7.15, 0, 0.18, 'stone'); f.box(0, L, 0, 0.8, 0, 0.07, 'stone'); f.box(0, L, SIDE_TOP - 0.25, SIDE_TOP, 0, 0.14, 'stone');
  for (const d of [-0.12, 0.05]) f.box(L / 2 + d - 0.06, L / 2 + d + 0.06, 3.55, 4.35, 0, 0.18, 'pink');
}
