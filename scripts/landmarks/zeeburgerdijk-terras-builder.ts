/**
 * The terrace of 1927 on the Zeeburgerdijk, twelve panden of one design in 172 metres: a low part with a ribbon of sash windows under the
 * gutter, a higher part with three-light windows, two towers with hipped roofs where they meet, and a raised roof at each end. The whole
 * front is one list of places along it (`T`, metres from the west end), read from a flat strip of 2022-2024 city panoramas (CC BY 4.0)
 * at one metre a square; two models take a half each.
 * Panden 0363100012: 100806, 090264, 103933, 107029, 125663, 136055 (west); 073872, 091468, 080525, 147732, 105497, 119753 (east).
 *
 * Plan and roof heights: BAG and 3DBAG (steep front slope, flat top). Heights are over the pavement. The garden side is plain.
 */
import type {BuildingTools} from './cultural-builders';
import {face, flushFaces, opening, resetFaces, slab, type Col, type P2} from './modern-front-kit';
import {solid} from './timber-front-kit';
import {archHead, each, extrude, frontFrame, plain, span, type Light} from './plain-front-kit';

type G = ReturnType<typeof frontFrame>['G'];
type Slab = [number, number, number, number, number, Col];
const DEPTH = 11.9, LOW = 5.85, HIGH = 6.6, RIDGE = 9.9, TOWERS: P2[] = [[25.4, 33.9], [115.4, 123.9]], END = 172.25;
const steps = (t0: number, d: number, n: number) => Array.from({length: n}, (_, i) => t0 + i * d);
/** The ribbon's sashes, the wide windows, the ground floor's windows and its paired front doors. */
const RIBBON = [0.72, ...steps(2.1, 1.68, 14), ...steps(125.6, 1.67, 28)], WIDE = steps(27.2, 4.995, 20);
const LOWER = [2.9, 4.05, 5.2, 6.35, 10.5, 11.6, 12.7, 16.6, 17.75, 18.9, 23.3, 24.45, 26.2, 33.0, 34.15, 35.3, 40.8, 42.0, 43.2, 47.0, 48.1, 49.2, 53.2, 54.3, 55.4, 56.5, 63.2, 64.3, 65.45, 66.6, 70.9, 72.05, 73.2, 76.7, 77.85, 79.0, 83.1, 84.25, 85.35, 86.5, 92.85, 94.0, 95.1, 96.3, 100.4, 101.5, 102.6, 106.5, 107.65, 108.8, 113.2, 114.35, 116.7, 122.9, 124.55, 125.7, 126.8, 131.1, 132.6, 136.6, 137.75, 138.9, 143.0, 144.1, 145.2, 146.3, 153.2, 154.3, 155.4, 156.5, 160.5, 161.6, 162.75, 166.6, 167.75, 168.85];
const DOORS = [8.65, 14.8, 21.15, 38.8, 45.0, 51.2, 58.75, 60.95, 68.9, 74.95, 81.0, 88.5, 90.95, 98.5, 104.6, 110.9, 128.9, 134.6, 141.0, 148.65, 150.8, 158.4, 164.75, 170.9];
/** Dormers: from, to, and the middles of their windows. */
const DORMERS: [number, number, number[]][] = [[2.0, 4.8, [3.4]], [6.9, 17.4, [8.3, 10.9, 13.4, 16.0]], [19.3, 22.6, [20.95]], [33.95, 38.7, [34.9, 36.3, 37.7]], ...steps(41.2, 9.98, 7).map((t): [number, number, number[]] => [t, t + 7.5, [1.3, 2.95, 4.55, 6.2].map(k => t + k)]), [111.1, 115.36, [112.4, 114.0]], [127.1, 132.8, [128.6, 131.2]], [137.0, 147.6, [138.5, 141.0, 143.6, 146.1]], [152.1, 162.3, [153.6, 156.0, 158.4, 160.8]], [164.6, 168.0, [166.3]]];

/** One stretch of the front between two places, with its wall, its roof and everything that stands in it. */
function stretch(b: BuildingTools, g: G, t0: number, t1: number, kind: 'low' | 'high' | 'tower', roofTo = t1) {
  const inside = (m: number, w: number) => m - w / 2 > t0 + 0.05 && m + w / 2 < t1 - 0.05, top = kind === 'low' ? LOW : kind === 'high' ? HIGH : 9.55, L = t1 - t0;
  const lights: Light[] = [...LOWER.filter(t => inside(t, 0.9)).map(t => ({t: t - t0, y: 0.8, w: 0.88, h: 1.45, edge: 0.12, bars: [1.12]})),
    ...DOORS.filter(t => inside(t, 1.5)).map(t => ({t: t - t0, y: 0.03, w: 1.45, h: 2.25, cols: 2, bar: 0.22, edge: 0.07, depth: 0.32, back: 'blue' as Col})),
    ...(kind === 'low' ? RIBBON.filter(t => inside(t, 1.1)).map(t => ({t: t - t0, y: 3.98, w: 1.14, h: 1.42, edge: 0.1, bars: [0.72]})) : WIDE.filter(t => inside(t, 3.1)).map(t => ({t: t - t0, y: 3.82, w: 3.12, h: 1.58, edge: 0.11, at: [0.85, 2.27], bars: [0.85]})))];
  if (kind === 'tower') lights.push(...each([-2.75, -0.95, 0.95, 2.75].map(k => L / 2 + k), [6.92], {w: 1.12, h: 1.02}), span(L / 2 - 1.5, L / 2 + 1.5, 0.03, 2.3, {back: 'blue', cols: 4, bar: 0.12, depth: 0.5}));
  const strip: Slab[] = kind === 'low' ? [[L / 2, 3.78, L - 0.5, 0.18, 0.1, 'stone'], [L / 2, 5.68, L, 0.24, 0.5, 'stone']] : kind === 'high' ? [[L / 2, 6.4, L, 0.22, 0.42, 'stone']] : [[L / 2, 6.42, L - 0.3, 0.2, 0.42, 'stone'], [L / 2, 8.12, L - 0.3, 0.22, 0.42, 'stone'], [L / 2, 9.28, L + 1.0, 0.36, 0.55, 'stone'], ...[-3.62, -1.85, 0, 1.85, 3.62].map(k => [L / 2 + k, 6.62, Math.abs(k) > 3 ? 0.35 : 0.6, 1.5, 0.08, 'stone'] as Slab)];
  const h = plain(b, {a: g.A(t0, 0), c: g.A(t1, 0), depth: DEPTH, top, wall: 'brick', roofing: 'slate', front: lights, back: each(steps(1.8, 3.2, Math.floor((L - 1.5) / 3.2)), [0.9, 3.7], {w: 1.6, h: 1.4, cols: 2}), slabs: strip, ...(kind === 'tower' ? {roof: {kind: 'pitched', ridge: 14.1, c: 'copper', hipL: L / 2 - 0.1, hipR: L / 2 - 0.1, over: 0.5}} : {})});
  if (kind === 'tower') {
    // the brick arch over the doors: its corners stand in the opening
    archHead(b, h.F, L / 2, 3, 2.33, 1.33, 'brick');
    return;
  }
  extrude(b, g, [[-0.28, top], [2.2, RIDGE], [8.3, RIDGE], [DEPTH + 0.2, top]], 'u', t0, roofTo, 'copper');
  const y0 = kind === 'low' ? 6.45 : 6.74, v = kind === 'low' ? 0 : -0.15;
  for (const [p, q, ws] of DORMERS) {
    const d0 = Math.max(p, t0 + 0.02), d1 = Math.min(q, t1 - 0.02); if (d1 - d0 < 0.8) continue;
    resetFaces();
    const ring: P2[] = [[d0, v], [d1, v], [d1, 2.15], [d0, 2.15]], f = ring.map((a, i) => face(g.fr(a, ring[(i + 1) % 4]), y0, y0 + 1.5, 'stone'))[0], w = kind === 'low' ? 2.1 : 1.12;
    for (const m of ws) if (m - w / 2 > d0 + 0.08 && m + w / 2 < d1 - 0.08) opening(b, f, m - d0, y0 + 0.22, w, 1.05, {depth: 0.09, frame: 'frame', edge: 0.08, cols: kind === 'low' ? 3 : 2, bar: 0.07});
    flushFaces(b); g.capUp(b, ring, y0 + 1.5, 'slate'); g.capDown(b, ring, y0, 'stone');
    slab(b, f.f, (d1 - d0) / 2, y0 + 1.4, d1 - d0 + (d0 === p && d1 === q ? 0.5 : 0), 0.2, 0.36, 'stone', -0.04);
  }
}
/** The raised roof over an end house. */
const crown = (b: BuildingTools, g: G, foot: P2, ridge: P2, y: number, top: number) => {
  const at = ([u, v]: P2, h: number): [number, number, number] => { const p = g.A(u, v); return [p[0], h, p[1]]; }, ring = (u: P2, v: P2, h: number) => [at([u[0], v[0]], h), at([u[1], v[0]], h), at([u[1], v[1]], h), at([u[0], v[1]], h)];
  solid(b, ring(foot, [-0.3, DEPTH + 0.22], y), ring(ridge, [4.3, 7.6], top), 'copper');
};
/** The terrace's west end in a model's own frame. */
const line = (base: P2): G => { const p = (x: number, y: number): P2 => [124000 + x - base[0], base[1] - 486500 - y]; return frontFrame(p(546.4, 79.93), p(718.7, 80.43)).G; };
/** Where the two models meet (a party wall), and each model's origin in RD. */
const BREAK = 89.72, WEST: P2 = [124598.234, 486589.275], EAST: P2 = [124674.1, 486589.492];

export function buildZeeburgerdijkTerrasWest(b: BuildingTools) {
  const g = line(WEST);
  stretch(b, g, 0, TOWERS[0][0] - 0.03, 'low'); stretch(b, g, ...TOWERS[0] as [number, number], 'tower'); stretch(b, g, TOWERS[0][1] + 0.03, BREAK, 'high');
  crown(b, g, [0.02, 7.9], [0.05, 3.6], LOW + 0.03, 13.3);
}
export function buildZeeburgerdijkTerrasOost(b: BuildingTools) {
  const g = line(EAST);
  stretch(b, g, BREAK + 0.03, TOWERS[1][0] - 0.03, 'high'); stretch(b, g, ...TOWERS[1] as [number, number], 'tower'); stretch(b, g, TOWERS[1][1] + 0.03, END, 'low', 166.55);
  crown(b, g, [162.7, END + 0.2], [166.4, 166.7], LOW + 0.03, 12.7);
}
