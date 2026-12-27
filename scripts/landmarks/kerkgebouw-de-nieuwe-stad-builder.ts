import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './kerkgebouw-de-nieuwe-stad-footprints.json';

/**
 * De Nieuwe Stad, church centre in the Bijlmer (1992): a fan of yellow-brown brick. The hall is a quarter ring under one roof that rises to the street, its curved wall broken into nine
 * straight pieces with a strip of glass from foot to eave between them; two low wings with wide pale eaves close the corner, one of them glass in blue frames, and between them
 * lies a flat roof with an oval drum. The bell hangs in an open steel frame before the door. Measured on panoramas laid flat (2018, 2021, 2025), the air photo and the national height scan.
 * The bell frame is not in the building register; its place comes from the air photo and the height scan.
 *
 * Axes: `v` from the parking side into the hall, `u` along that side to the street; y = 0 is the pavement.
 */
const C = {brick: 'brick', white: 'concrete', eave: 'stone', blue: 'blue', green: 'green', glass: 'glass', dark: 'dark', roof: 'slate', gravel: 'ochre', panel: 'sandstone', steel: 'greyBrick', door: 'bronze'} as const;
/** The hall is a ring round this point. */
const O: P2 = [25.4, 8.5], INNER = 14.5, OUT = 0.9;
const r = ([u, v]: P2) => Math.hypot(u - O[0], v - O[1]), hall = (u: number, v: number) => 6.7 + 0.109 * (r([u, v]) - INNER), out = (p: P2, by: number): P2 => { const k = (r(p) + by) / r(p); return [O[0] + (p[0] - O[0]) * k, O[1] + (p[1] - O[1]) * k]; };
/** Long pieces of the curved wall, from the door side round to the parking side; the short walls between them are the strips of glass. */
const PIECES: [P2, P2][] = [[[29.59, 36.69], [24.68, 36.59]], [[23.79, 37.53], [18.98, 36.85]], [[17.81, 37.52], [13.17, 35.94]], [[11.88, 36.33], [7.74, 33.76]], [[6.42, 33.88], [3.06, 30.28]], [[1.78, 30.16], [-0.45, 25.83]], [[-1.68, 25.52], [-2.73, 20.84]], [[-3.89, 20.31], [-3.89, 15.55]], [[-4.96, 14.85], [-4.01, 9.98]]];
const START: P2 = [30.27, 35.45], END: P2 = [-4.89, 9.16], STREET: [P2, P2] = [[32.16, 0], [39.23, 24.67]], LOW = 4.35;
/** The low roofs fall away from the parking side and from the street side; the valley between them runs in from the corner. */
const side = (_u: number, v: number) => LOW - 0.108 * v, street = (u: number, v: number) => LOW - 0.105 * ((32.16 - u) * 0.9613 + v * 0.2755), COURT = 3.3;

export function buildKerkgebouwDeNieuweStad(_w: number, _d: number, tools: BuildingTools) {
  const {wall, tri, pane, sheet} = hallKit(tools, source.anchorRD, [126423.144, 481320.38], 71.11, C.brick);
  /** Brick wall whose top follows a roof. */
  const brick = (p: P2, q: P2, top: (u: number, v: number) => number, holes: Hole[] = [], under = 0.365, foot = 0) => { const f = wall(p, q); f.face([[0, foot], [f.len, foot], [f.len, top(...q) - under], [0, top(...p) - under]], holes.map(h => outline(h)), 0, C.brick); holes.forEach(h => f.rim(outline(h), -0.16, 0, C.brick, true)); return f; };
  const sash = (f: Front, h: Hole, lights = 2) => { pane(f, h, {frame: C.white, glass: C.glass, depth: 0.12, lights, transoms: h.y1 - h.y0 > 1.35 && lights > 1 ? [h.y0 + 0.4] : [], bar: 0.09}); solidBox(f, h.t - h.w / 2 - 0.04, h.t + h.w / 2 + 0.04, h.y0 - 0.09, h.y0 - 0.01, -0.1, 0.06, C.dark); };
  /** A frame of one colour with three panes over each other, foot to eave. */
  const strip = (p: P2, q: P2, blind: boolean) => {
    const f = wall(p, q), a = hall(...p) - 0.36, z = hall(...q) - 0.36, h = [[0.35, 3.1], [3.22, 5.6], [5.72, Math.min(a, z) - 0.12]].map(([y0, y1]) => opening(0.13, f.len - 0.13, y0, y1));
    f.face([[0, 0], [f.len, 0], [f.len, z], [0, a]], h.map(o => outline(o)), 0, C.white); h.forEach((o, i) => { f.rim(outline(o), -0.12, 0, C.white, true); f.face(outline(o), [], -0.1, blind && i < 2 ? C.panel : C.glass); });
  };

  // ==== The curved wall of the hall, its two straight ends and the inner wall over the flat roof
  const joints: [P2, P2][] = [[START, PIECES[0][0]], ...PIECES.slice(1).map(([p], i): [P2, P2] => [PIECES[i][1], p]), [PIECES[8][1], END]];
  PIECES.forEach(([p, q]) => brick(p, q, hall, [], 0.36)); joints.slice(0, 9).forEach(([p, q], i) => strip(p, q, i === 4 || i === 5));
  // the last joint is a glass side door under the low roof, with brick above it
  { const [p, q] = joints[9], f = wall(p, q), h = opening(0.06, f.len - 0.06, 0.12, 3.1); f.face([[0, 0], [f.len, 0], [f.len, hall(...q) - 0.36], [0, hall(...p) - 0.36]], [outline(h)], 0, C.brick); f.rim(outline(h), -0.1, 0, C.white, true); pane(f, h, {frame: C.white, glass: C.glass, depth: 0.1, lights: 1, transoms: [2.4], bar: 0.09}); }
  const turn = (a: number, k: number): P2 => [O[0] + k * Math.cos(a), O[1] + k * Math.sin(a)], a0 = Math.atan2(14.4, 1.24), a1 = Math.atan2(END[1] - O[1], END[0] - O[0]), INSIDE = Array.from({length: 13}, (_, k) => turn(a1 + (a0 - a1) * k / 12, INNER));
  brick(INSIDE[12], START, hall, [], 0.36); brick(END, INSIDE[0], hall, [], 0.36);
  INSIDE.slice(1).forEach((q, k) => { const glazed = k > 1 && k < 11, h = opening(0.12, wall(INSIDE[k], q).len - 0.12, 5, 6.1), f = wall(INSIDE[k], q); f.face([[0, 3], [f.len, 3], [f.len, 6.3], [0, 6.3]], glazed ? [outline(h)] : [], 0, C.brick); if (glazed) { f.rim(outline(h), -0.12, 0, C.brick, true); pane(f, h, {frame: C.white, glass: C.glass, depth: 0.08, lights: 2, bar: 0.06}); } });

  // ==== Its roof: a ring in straight pieces, over a pale underside with a blue edge
  const corners = [START, ...PIECES.flatMap(([p, q], i) => i === 8 ? [p] : [[(q[0] + PIECES[i + 1][0][0]) / 2, (q[1] + PIECES[i + 1][0][1]) / 2] as P2]), END].filter((_, i) => i !== 9);
  const rim = corners.map((p, i) => { const q = out(p, OUT); return i === 0 ? [q[0] + 0.15, q[1]] as P2 : q; }), inner = corners.map((p, i) => i === 0 ? INSIDE[12] : i === corners.length - 1 ? INSIDE[0] : out(p, INNER - 0.25 - r(p)));
  for (let i = 0; i < rim.length - 1; i++) {
    const [p, q, s, t] = [rim[i], rim[i + 1], inner[i + 1], inner[i]]; sheet([p, q, s, t], hall, C.roof, undefined, 0.06); sheet([p, q, s, t].map(c => out(c, -0.02)), (u, v) => hall(u, v) - 0.075, C.eave, undefined, 0.3);
    const f = wall(p, q), y = (c: P2) => hall(...c); f.prism([[0, y(p) - 0.2], [f.len, y(q) - 0.2], [f.len, y(q) - 0.01], [0, y(p) - 0.01]], 0, 0.05, C.blue);
  }

  // ==== Parking side: a wall of glass in blue frames on a brick foot, then two windows; the short end with one window
  const park = wall([-1.44, 0], STREET[0]), G = 20.3, bay = (G - 0.3) / 12, lights = Array.from({length: 12}, (_, k) => opening(0.3 + k * bay + 0.06, 0.3 + (k + 1) * bay - 0.06, 1.2, 3.8)), wide = [opening(22.3, 24.7, 1.9, 2.9), opening(29.3, 32.2, 1.35, 2.8)], TOP = LOW - 0.365;
  park.face(rect(0, 21.3, 0, TOP), [rect(0.3, G, 1.14, 3.86)], 0, C.brick); park.face(rect(21.3, park.len, 0, TOP), wide.map(h => outline(h)), 0, C.brick); park.rim(rect(0.3, G, 1.14, 3.86), -0.1, 0, C.blue, true); wide.forEach(h => { park.rim(outline(h), -0.16, 0, C.brick, true); sash(park, h); });
  lights.forEach((h, k) => pane(park, h, {frame: C.blue, glass: C.glass, depth: 0.08, lights: 1, transoms: k % 3 ? [1.5, 2.5, 3.2] : [1.5, 2.4, 3.2], bar: 0.07})); for (let k = 0; k <= 12; k++) solidBox(park, 0.3 + k * bay - 0.06, 0.3 + k * bay + 0.06, 1.14, 3.86, -0.12, k % 3 ? 0.02 : 0.1, C.blue);
  const short = opening(4.2, 5.7, 1.05, 2.3); sash(brick(END, [-1.44, 0], side, [short]), short);

  // ==== Street side and the round end by the door
  const homes = [opening(1.2, 4, 1.1, 2.6), opening(11.2, 13.5, 1.6, 2.65), opening(18.4, 19.6, 2.4, 3.6), opening(21.3, 24.2, 1.2, 2.7)], front = brick(STREET[0], STREET[1], street, homes, 0.44); homes.forEach((h, i) => sash(front, h, i === 2 ? 1 : 2));
  solidBox(front, 0.25, 1.2, 2.9, 3.2, 0.005, 0.06, C.green);
  const ROUND: P2[] = [STREET[1], [39.44, 26.1], [39.17, 27.57], [38.42, 28.84], [37.34, 29.78], [35.87, 30.39], [34.14, 30.45], [32.62, 29.87], [31.42, 28.82], [30.67, 27.46]], DOOR: [P2, P2] = [[30.2, 25.95], [27.73, 26.68]];
  ROUND.slice(1).forEach((q, k) => { const w = wall(ROUND[k], q).len, h = k === 1 ? [opening(w / 2 - 0.6, w / 2 + 0.6, 2.2, 3.4)] : k === 3 ? [opening(w / 2 - 0.55, w / 2 + 0.55, 1, 2.3)] : [], f = brick(ROUND[k], q, () => LOW, h, 0.4); h.forEach(o => sash(f, o, 1)); if (k === 6) solidBox(f, w / 2 - 0.7, w / 2 + 0.7, 1, 2.3, 0.005, 0.08, C.white); });
  brick(ROUND[9], DOOR[0], () => LOW); { const m = wall(DOOR[0], DOOR[1]), leaf = opening(0.5, m.len - 0.3, 0.1, 2.5); m.face(rect(0, m.len, 0, COURT), [outline(leaf)], 0, C.door); m.rim(outline(leaf), -0.2, 0, C.door, true); pane(m, leaf, {frame: C.dark, glass: C.glass, depth: 0.14, lights: 3, transoms: [2.1], bar: 0.09}); solidBox(m, 0.05, m.len - 0.05, COURT - 0.35, COURT, -0.1, 0.8, C.door); }

  // ==== The low roofs with their wide pale eaves and green edge, the flat roof between them and the oval drum
  const A: P2[] = [[-1.44 - 1, -0.8], [32.16 + 0.55, -0.8], [25.76, 8.5], [END[0] - 0.8, 8.9]], lane = STREET.map(([u, v]): P2 => [u + 0.77, v - 0.22]), curve = ROUND.slice(1, 9).map(([u, v]): P2 => { const k = 0.8 / Math.hypot(u - 34.9, v - 26); return [u + (u - 34.9) * k, v + (v - 26) * k]; });
  const B: P2[] = [[32.16 + 0.55, -0.8], lane[1], ...curve, [30.55, 27.5], [30.2, 25.95], [28.9, 24.2], [24.2, 8.5], [25.76, 8.5]], flatEnd = (u: number, v: number) => Math.min(LOW, street(u, v));
  sheet(A, side, C.roof, undefined, 0.06); sheet(A, (u, v) => side(u, v) - 0.075, C.eave, undefined, 0.28); sheet(B, flatEnd, C.roof, undefined, 0.06); sheet(B, (u, v) => flatEnd(u, v) - 0.075, C.eave, undefined, 0.28);
  const edge = (p: P2, q: P2, y: (u: number, v: number) => number) => { const f = wall(p, q); f.prism([[0, y(...p) - 0.16], [f.len, y(...q) - 0.16], [f.len, y(...q) - 0.01], [0, y(...p) - 0.01]], 0, 0.05, C.green); };
  edge(A[3], A[0], side); edge(A[0], A[1], side); [B[0], lane[1], ...curve, B[10]].forEach((p, i, l) => { if (i) edge(l[i - 1], p, flatEnd); });
  sheet([[24.2, 8.5], [28.9, 24.2], [30.2, 25.95], DOOR[1], ...INSIDE.slice().reverse()], () => COURT + 0.02, C.gravel, undefined, 0.12);
  const drum = Array.from({length: 24}, (_, k): P2 => { const a = k * Math.PI / 12, x = 5.1 * Math.cos(a), y = 3.9 * Math.sin(a); return [20.4 + x * 0.9 - y * 0.44, 14.4 + x * 0.44 + y * 0.9]; }); drum.forEach((p, k) => brick(p, drum[(k + 1) % 24], () => 4.6, [], 0.16, 3.2)); sheet(drum, () => 4.55, C.green, undefined, 0.1);

  // ==== The bell in its steel frame
  const B0: P2 = [40.5, 33.5], s = 1.45, m = wall([B0[0] - s, B0[1] - s], [B0[0] + s, B0[1] - s]), beam = (y: number, h: number) => { for (const [t0, t1, o0, o1] of [[-0.08, 2 * s + 0.08, -0.08, 0.08], [-0.08, 2 * s + 0.08, -2 * s - 0.08, -2 * s + 0.08], [-0.08, 0.08, -2 * s, 0], [2 * s - 0.08, 2 * s + 0.08, -2 * s, 0]]) solidBox(m, t0, t1, y, y + h, o0, o1, C.steel); };
  for (const t of [0, 2 * s]) for (const o of [0, -2 * s]) solidBox(m, t - 0.09, t + 0.09, 0, 6.35, o - 0.09, o + 0.09, C.steel); beam(4.7, 0.3); beam(6.1, 0.22); solidBox(m, s - 0.08, s + 0.08, 6.1, 6.3, -2 * s, 0, C.steel); strokeLetters(m, 'DE NIEUWE STAD', s, 4.85, 0.11, 0.18, C.dark, 2.4, 0.11, 0.05);
  const hoop = (a: number): P2 => [B0[0] + 2.1 * Math.cos(a), B0[1] + 2.1 * Math.sin(a)]; for (const y of [6.35, 6.6]) for (let k = 0; k < 20; k++) { const f = wall(hoop(k * Math.PI / 10), hoop((k + 1) * Math.PI / 10)); solidBox(f, -0.01, f.len + 0.01, y - 0.05, y, -0.05, 0, C.steel); if (y > 6.5 && k % 2) solidBox(f, 0, 0.04, 6.3, 6.6, -0.045, -0.005, C.steel); }
  const bell = Array.from({length: 10}, (_, k) => k * Math.PI / 5), ring = [[0.45, 5.1], [0.36, 5.3], [0.27, 5.65], [0.2, 5.85]], at3 = (a: number, [k, y]: number[]): [number, number, number] => [B0[0] + k * Math.cos(a), B0[1] + k * Math.sin(a), y];
  bell.forEach((a, k) => { const z = bell[(k + 1) % 10]; ring.slice(1).forEach((hi, i) => { const lo = ring[i]; tri([at3(a, lo), at3(z, lo), at3(z, hi)], C.dark); tri([at3(a, lo), at3(z, hi), at3(a, hi)], C.dark); }); tri([at3(a, ring[3]), at3(z, ring[3]), [B0[0], B0[1], 6.1]], C.dark); tri([at3(z, ring[0]), at3(a, ring[0]), [B0[0], B0[1], 5.1]], C.dark); });
}
