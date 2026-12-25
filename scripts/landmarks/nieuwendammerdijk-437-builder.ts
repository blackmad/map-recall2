import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {opening, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './nieuwendammerdijk-437-footprints.json';

/**
 * Nieuwendammerdijk 437, former church (1921), now homes and offices: steep tiled roofs that cross, brown brick gables with three tall
 * windows each, and a square bell tower with a green copper needle in the corner towards the dike. The dike gable, the street gable
 * and the wall beside the tower are measured on panoramas laid flat on them (2019, 2022, 2025); roofs and tower on the national height
 * scan. The garden side is on no photo: its cross gable repeats the street one.
 *
 * Axes: `u` to the right and `v` away from the dike; y = 0 is the lowest street, by the apse. The dike lies 1.1 m higher.
 */
const C = {brick: 'brick', tile: 'copper', frame: 'frame', glass: 'glass', dark: 'dark', white: 'white', green: 'green', coping: 'bronze', stone: 'stone'} as const;
const RIDGE = 16.6, MID = 0.1, CROSS = 14.8, VX = 3.2;

export function buildNieuwendammerdijk437(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, [124878.5, 489123], 52.5);
  const slot = (f: Front, holes: Hole[], transoms: number, lights = 1) => { for (const h of holes) f.glaze(h, {frame: C.frame, glass: C.glass, depth: 0.22, bar: 0.05, lights, rail: true, transoms: Array.from({length: transoms}, (_, i) => h.y0 + (h.y1 - h.y0) * (i + 1) / (transoms + 1))}); };
  /** Brick set on edge under the point of a gable, in rows that follow its slope. */
  const lattice = (f: Front, c: number, y0: number, y1: number, half: number) => { for (let k = 0; k < 7; k++) { const y = y0 + (y1 - y0) * k / 7, w = half * (1 - k / 7.6), n = Math.max(2, Math.round(w / 0.17)); for (let i = 0; i < n; i++) { const t = c - w + (i + 0.5) * 2 * w / n; f.box(t - 0.045, t + 0.045, y, y + 0.17, 0, 0.05, C.coping); } } };
  const verge = (f: Front, a: P2, z: P2) => { const s = Math.sign(z[0] - a[0]), up: P2[] = [a, z, [z[0], z[1] + 0.2], [a[0] - s * 0.1, a[1] + 0.2]]; f.slab(s > 0 ? up : up.reverse(), -0.12, 0.09, C.coping); };
  /** A gable wall 0.3 m thick, closed at the back and along its slopes, so the roofs can end behind it. */
  const gable = (f: Front, ring: P2[], holes: Hole[]) => {
    f.wall(ring, holes, C.brick); f.rim(ring, -0.3, 0, C.brick, false, (p, q) => p[0] === q[0] || p[1] + q[1] === 0);
    for (let i = 1; i + 1 < ring.length; i++) f.tris([ring[0], ring[i + 1], ring[i]].map(p => [p[0], p[1], -0.3]), C.brick);
  };
  const plain = (a: P2, z: P2, y0: number, y1: number) => { const f = wall(a, z); solidBox(f, 0, f.len, y0, y1, -0.2, 0, C.brick); return f; };

  // ---- Dike gable: an arched door behind a low terrace, three tall windows over it
  const W = -5.3, E = 5.5, S = -11.6, N = 12.7, D = 1.1, EAVE = 6.65, dike = wall([W, S], [E, S]), y = (v: number) => v + D, c = MID - W;
  const tall = [[4.4, 4.95], [5.1, 5.7], [5.86, 6.41]].map(([p, q]) => opening(p, q, y(5.65), y(10.2))), small = [0, 1].flatMap(g => Array.from({length: 6}, (_, i) => opening((g ? 7.3 : 1.05) + i * 0.44, (g ? 7.3 : 1.05) + i * 0.44 + 0.32, y(2.25), y(3.1))));
  const door: Hole = {t: c, w: 1.95, y0: y(1.35), y1: y(4.05), rise: 0.97};
  gable(dike, [[0, 0], [dike.len, 0], [dike.len, EAVE + 0.1], [c, RIDGE + 0.12], [0, EAVE + 0.1]], [...tall, ...small, door]);
  slot(dike, tall, 6); slot(dike, small, 0); lattice(dike, c, y(11.4), y(13.6), 1.5);
  dike.glaze(door, {frame: C.dark, glass: C.glass, depth: 0.24, lights: 2, transoms: [y(3), y(2.1)], bar: 0.12, rail: true}); dike.hood(door, C.coping, 0.24, 0.04);
  verge(dike, [0, EAVE + 0.1], [c, RIDGE + 0.1]); verge(dike, [dike.len, EAVE + 0.1], [c, RIDGE + 0.1]);
  for (const t of [0.3, dike.len - 0.3]) solidBox(dike, t - 0.34, t + 0.34, EAVE - 0.1, y(6.05), -0.35, 0.03, C.brick);
  dike.box(c - 3.4, c + 3.4, 0, y(1.35), 0, 1.3, C.brick); dike.box(c - 3.4, c + 3.4, y(1.35), y(2.1), 1.06, 1.3, C.brick); dike.box(c - 3.5, c + 3.5, y(2.1), y(2.18), 1, 1.36, C.stone);
  for (const g of [-1, 1]) dike.box(c + g * 3.28 - 0.12, c + g * 3.28 + 0.12, y(1.35), y(2.1), 0, 1.06, C.brick);

  // ---- Walls along the nave: beside the tower three tall windows light the stair hall
  const east = wall([E, S], [E, -4.7]), hall = [[3.65, 4.26], [4.55, 5.15], [5.42, 6]].map(([p, q]) => opening(p, q, 1 + 2.6, 1 + 5.4)), low = opening(1, 1.5, 1.9, 2.75);
  east.wall([[0, 0], [east.len, 0], [east.len, EAVE], [0, EAVE]], [...hall, low], C.brick); slot(east, hall, 3); slot(east, [low], 0); east.band(0, east.len, EAVE - 0.12, EAVE + 0.1, 0.22, C.white);
  const west = plain([W, -1.9], [W, S], 0, EAVE); west.band(0, west.len, EAVE - 0.12, EAVE + 0.1, 0.22, C.white);

  // ---- Cross gables
  const V0 = -1.8, V1 = 8.2, CE = 6.75, R = 8.8, L = -8.6;
  for (const f of [wall([R, V0], [R, V1]), wall([L, V1], [L, V0 - 0.1])]) {
    const m = f.len / 2, up = (v: number) => v + 0.4, big = [-1, 0, 1].map(k => opening(m + k * 1.02 - 0.34, m + k * 1.02 + 0.34, up(4.4), up(9.7))), mid = [-2, -1, 0, 1, 2].map(k => opening(m + k * 0.54 - 0.15, m + k * 0.54 + 0.15, up(2.8), up(3.9)));
    const foot = Array.from({length: 11}, (_, k) => opening(m + (k - 5) * 0.54 - 0.15, m + (k - 5) * 0.54 + 0.15, up(0.75), up(1.7)));
    gable(f, [[0, 0], [f.len, 0], [f.len, CE], [m, CROSS + 0.12], [0, CE]], [...big, ...mid, ...foot]); slot(f, big, 7); slot(f, mid, 0); slot(f, foot, 0);
    lattice(f, m, up(11.5), up(13.5), 1.05); verge(f, [0, CE], [m, CROSS + 0.1]); verge(f, [f.len, CE], [m, CROSS + 0.1]);
  }
  plain([L, V0 - 0.1], [W, V0 - 0.1], 0, CE); plain([W, V1], [L, V1], 0, CE); plain([R, V1], [E, V1], 0, CE); plain([E, V0], [R, V0], 0, CE);
  for (const [u0, u1] of [[L + 0.3, MID], [MID, R - 0.3]]) for (const ve of [V0 - 0.2, V1 + 0.2]) sheet([[u0, ve, CE - 0.1], [u1, ve, CE - 0.1], [u1, VX, CROSS], [u0, VX, CROSS]], C.tile, 0.14);

  // ---- North end with its round stair
  const NE = 6.5, NW = -6.4, LOW = 5.05, north = wall([NE, N], [NW, N]), nc = NE - MID;
  gable(north, [[0, 0], [north.len, 0], [north.len, LOW], [nc, RIDGE + 0.12], [0, LOW]], []); lattice(north, nc, 12.2, 14.6, 1.5); verge(north, [0, LOW], [nc, RIDGE + 0.1]); verge(north, [north.len, LOW], [nc, RIDGE + 0.1]);
  for (const [u, g] of [[NE, 1], [NW, -1]] as const) {
    const f = g > 0 ? wall([u, V1], [u, N]) : wall([u, N], [u, V1]), h = [0.28, 0.72].map(k => opening(f.len * k - 0.45, f.len * k + 0.45, 1.4, 3.1));
    f.wall([[0, 0], [f.len, 0], [f.len, LOW], [0, LOW]], h, C.brick); slot(f, h, 1, 2); f.band(0, f.len, LOW - 0.48, LOW - 0.26, 0.22, C.white);
  }
  const arc = Array.from({length: 9}, (_, i): P2 => { const a = Math.PI * i / 8; return [MID + 2.15 * Math.cos(a), N + 1.5 * Math.sin(a)]; });
  arc.slice(0, -1).forEach((p, i) => {
    const f = wall(p, arc[i + 1]), m = f.len / 2, h = i > 0 && i < 7 ? [opening(m - 0.2, m + 0.2, 0.7, 2.6), opening(m - 0.2, m + 0.2, 3, 4.95)] : [];
    f.wall([[0, 0], [f.len, 0], [f.len, 6.75], [0, 6.75]], h, C.brick); slot(f, h, 1); f.band(-0.02, f.len + 0.02, 6.6, 6.85, 0.1, C.stone);
  });
  sheet(arc.map(([u, v]): [number, number, number] => [u, v, 6.8]), C.dark);

  // ---- Main roof: one ridge, the eaves lower where the north end is wider
  const slope = (RIDGE - LOW) / (NE - MID), yAt = (u: number) => RIDGE - Math.abs(u - MID) * slope;
  for (const [u0, u1, g] of [[E, NE, 1], [W, NW, -1]]) {
    sheet([[u0 + g * 0.15, S + 0.3, yAt(u0 + g * 0.15)], [u0 + g * 0.15, V1, yAt(u0 + g * 0.15)], [MID, V1, RIDGE], [MID, S + 0.3, RIDGE]], C.tile, 0.14);
    sheet([[u1 + g * 0.15, V1 - 0.1, yAt(u1 + g * 0.15)], [u1 + g * 0.15, N - 0.3, yAt(u1 + g * 0.15)], [MID, N - 0.3, RIDGE], [MID, V1 - 0.1, RIDGE]], C.tile, 0.14);
  }
  // roof windows over the stair hall: a frame and its glass, lying on the tiles
  const light = (v0: number, v1: number, y0: number, y1: number) => { const u = (h: number) => MID + (RIDGE - h) / slope; for (const [o, m, c] of [[0.05, 0, C.dark], [0.1, 0.08, C.glass]] as const) sheet([[u(y0 + m) + o, v0 + m, y0 + m], [u(y0 + m) + o, v1 - m, y0 + m], [u(y1 - m) + o, v1 - m, y1 - m], [u(y1 - m) + o, v0 + m, y1 - m]], c); };
  for (const v of [-7.8, -6.7]) { light(v, v + 1, 7.3, 8.9); light(v, v + 1, 9.2, 10); } light(-9.9, -9.3, 10.6, 11.2);

  // ---- Bell tower with its needle, and the side door on a landing
  const T0 = 5.52, T1 = 8.42, TV0 = -4.7, TV1 = -1.82, TOP = 18.7, sides = [wall([T0, TV0], [T1, TV0]), wall([T1, TV0], [T1, TV1]), wall([T1, TV1], [T0, TV1]), wall([T0, TV1], [T0, TV0])];
  sides.forEach((f, i) => {
    const holes: Hole[] = i === 0 ? [{t: 1.2, w: 1.3, y0: 2.6, y1: 5, rise: 0.65}] : i === 1 ? [opening(1.3, 1.5, 4.6, 6)] : [];
    f.wall([[0, i === 3 ? 7 : 0], [f.len, i === 3 ? 7 : 0], [f.len, TOP], [0, TOP]], holes, C.brick); f.band(-0.06, f.len + 0.06, TOP - 0.7, TOP - 0.6, 0.08, C.coping); f.band(-0.12, f.len + 0.12, TOP - 0.14, TOP + 0.04, 0.14, C.stone);
    if (i === 0) { f.glaze(holes[0], {frame: C.dark, glass: C.glass, depth: 0.24, lights: 2, bar: 0.1, transoms: [4.3], rail: true}); f.hood(holes[0], C.coping, 0.22, 0.04); } if (i === 1) slot(f, holes, 0);
  });
  sheet([[T0, TV0, TOP + 0.03], [T1, TV0, TOP + 0.03], [T1, TV1, TOP + 0.03], [T0, TV1, TOP + 0.03]], C.dark);
  const top = at((T0 + T1) / 2, (TV0 + TV1) / 2), cone = (r0: number, r1: number, y0: number, y1: number, c: 'green' | 'stone' | 'dark') => b.add(new T.CylinderGeometry(r1, r0, y1 - y0, 8, 1, true), c, top[0], (y0 + y1) / 2, top[1]);
  cone(1.15, 0.72, TOP, TOP + 0.5, C.green); cone(0.72, 0.03, TOP + 0.5, TOP + 7, C.green); cone(0.03, 0.03, TOP + 6.9, TOP + 7.8, C.dark);
  const step = wall([E, -8.2], [T1, -8.2]), n = 6; for (let i = 0; i < n; i++) solidBox(step, 0.02, 1.4, 0, 1.1 + 0.25 * (i + 1), -0.3 * (i + 1), -0.3 * i, C.stone);
  solidBox(step, 0.02, 2.86, 0, 2.58, -3.46, -1.82, C.brick); solidBox(step, 1.45, 2.86, 0, 3.4, -3.46, -1.6, C.brick); solidBox(step, 1.4, 2.92, 3.4, 3.48, -3.46, -1.54, C.stone);
}
