import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './emir-sultan-moskee-footprints.json';

/**
 * Emir Sultan mosque at Spelderholt 167 in Amsterdam-Noord (1968): a low former school in two arms under one flat white roof that stands out over red posts. Walls of small panes in
 * white frames with a wide grey glass panel in every second bay, and beside the entrance white walls over a black foot.
 * Measured on panoramas laid flat (15 November 2019, 29 May 2020, 24 September 2025) and the national height scan. The two sides on the inner yard are on no street photo; they
 * are drawn like the outer ones.
 *
 * Axes: `v` towards the Spelderholt path on the north-north-east, `u` away from the main road; y = 0 is the paving at the entrance.
 */
const C = {wall: 'concrete', foot: 'dark', post: 'red', frame: 'white', glass: 'glass', panel: 'greyBrick', roof: 'slate', rim: 'stone', sign: 'sandstone', blue: 'blue'} as const;
const ROOF: P2[] = [[-12.44, -19.76], [-1.07, -19.76], [-1.07, 4.4], [15.15, 4.4], [15.15, 15.75], [-1, 15.75], [-1, 11.44], [-12.44, 11.44]], IN = 0.9, SOFFIT = 3.3, TOP = 3.75, FOOT = 0.75;
const WALL: P2[] = [[-12.44 + IN, -19.76 + IN], [-1.07 - IN, -19.76 + IN], [-1.07 - IN, 4.4 + IN], [15.15 - IN, 4.4 + IN], [15.15 - IN, 15.75 - IN], [-1 + IN, 15.75 - IN], [-1 + IN, 11.44 - IN], [-12.44 + IN, 11.44 - IN]];

export function buildEmirSultanMoskee(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, sheet, flat} = hallKit(tools, source.anchorRD, [124837.5, 490383.4], 33.35, C.wall);
  /** Two or three rows of small panes over a boarded foot, `a` to `b` along the wall. */
  const panes = (a: number, b: number, rows = 2): Hole[] => { const n = Math.max(1, Math.round((b - a) / 0.8)), w = (b - a) / n; return Array.from({length: n}, (_, j) => ([[2.4, 3.1], [1.55, 2.25], [0.85, 1.4]] as P2[]).slice(0, rows).map(([y0, y1]) => opening(a + j * w + 0.07, a + (j + 1) * w - 0.07, y0, y1))).flat(); };
  const wide = (a: number): Hole => opening(a, a + 2.2, 0.8, 3.1);
  /** Bays of 8.2 m: a wide panel, then small panes. */
  const school = (f: Front, start: number, marks: number[] = [], rows = 2) => {
    const big: Hole[] = [], small: Hole[] = [];
    for (let s = start; s < f.len; s += 8.2) { if (s > 0.2 && s + 2.4 < f.len) big.push(wide(s)); const a = Math.max(0.25, s + 2.5), b = Math.min(f.len - 0.25, s + 7.9); if (b - a > 0.7) small.push(...panes(a, b, rows)); }
    if (start > 1.2) small.push(...panes(0.25, start - 0.3));
    cut(f, rect(0, f.len, FOOT, SOFFIT), [...big, ...small], C.wall, 0.12); f.wall(rect(0, f.len, 0, FOOT), [], C.foot);
    small.forEach(h => pane(f, h, {frame: C.frame, glass: C.glass, depth: 0.08, lights: 1, bar: 0.05}));
    big.forEach((h, i) => { pane(f, h, {frame: C.frame, glass: C.glass, depth: 0.1, lights: 1, transoms: [2.55], bar: 0.07}); solidBox(f, h.t - 1.02, h.t + 1.02, 0.9, 2.5, -0.09, -0.045, C.panel); if (marks.includes(i)) { f.disc(h.t, 2, 0.36, 0.02, C.sign); f.disc(h.t, 2, 0.28, 0.05, C.post); } });
  };
  school(wall(WALL[0], WALL[1]), -5.5); school(wall(WALL[1], WALL[2]), 1.4); school(wall(WALL[2], WALL[3]), 2.6); school(wall(WALL[3], WALL[4]), 0.6, [0]);
  school(wall(WALL[4], WALL[5]), 0.45, [0, 1], 3); school(wall(WALL[7], WALL[0]), 3.25, [1, 2]);

  // ==== The corner at the entrance: panes round the door, then the white wall over its black foot with the two boards
  { const f = wall(WALL[5], WALL[6]), door = opening(f.len - 1.35, f.len - 0.3, 0.06, 2.35), small = panes(0.25, f.len - 1.7, 3); cut(f, rect(0, f.len, 0, SOFFIT), [door, ...small], C.wall, 0.12); small.forEach(h => pane(f, h, {frame: C.frame, glass: C.glass, depth: 0.08, lights: 1, bar: 0.05})); pane(f, door, {frame: C.frame, glass: C.glass, depth: 0.1, lights: 1, transoms: [1], bar: 0.1}); }
  { const f = wall(WALL[6], WALL[7]), L = f.len, hole = [opening(1.6, 2.1, 2.72, 2.95), opening(6.3, 7, 2.35, 2.75)], y = 1.45; cut(f, rect(0, L, y, SOFFIT), hole, C.wall, 0.12); f.wall(rect(0, L, 0, y), [], C.foot); hole.forEach(h => pane(f, h, {frame: C.foot, glass: C.glass, depth: 0.1, lights: 1, bar: 0.05}));
    for (const t of [1, 9]) { solidBox(f, t, t + 1.6, 2.05, 2.55, 0, 0.05, C.sign); solidBox(f, t, t + 0.4, 2.05, 2.55, 0.04, 0.07, C.post); solidBox(f, t + 1.25, t + 1.6, 2.38, 2.55, 0.04, 0.07, C.post); solidBox(f, t + 1.25, t + 1.6, 2.05, 2.21, 0.04, 0.07, C.blue); }
    solidBox(f, 4.9, 5.2, 1.5, 1.85, 0, 0.18, C.post); }

  // ==== The roof, and the red posts just inside its edge
  sheet(ROOF, () => SOFFIT + 0.06, C.rim, []); flat(ROOF, TOP, TOP - SOFFIT, C.rim, C.roof, [], 0);
  const posts = (p: P2, q: P2, from: number, n: number) => { const f = wall(p, q); for (let j = 0; j < n; j++) solidBox(f, from + j * 4.07 - 0.1, from + j * 4.07 + 0.1, 0, SOFFIT + 0.02, -0.4, -0.2, C.post); };
  posts(ROOF[7], ROOF[0], 3.35, 7); posts(ROOF[4], ROOF[5], 3.3, 4); posts(ROOF[6], ROOF[7], 3.4, 3); posts(ROOF[1], ROOF[2], 3.5, 5); posts(ROOF[2], ROOF[3], 3.5, 3);
}
