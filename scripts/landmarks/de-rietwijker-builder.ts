import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './de-rietwijker-footprints.json';

/**
 * De Rietwijker, a community hall in Amsterdam-Noord (1981): a low building of brick painted white over a dark grey foot, under a deep dark red edge, with its
 * name in thin lines beside the door; behind it a higher sports hall clad in orange sheet over painted panels, and at the park end a brown brick gable.
 * Measured on panoramas laid flat (2 July 2019, 31 July 2018, 19 July 2016, 15 September 2025) and the national height scan. The school buildings on the
 * south side lean against it: those walls are plain.
 *
 * Axes: `u` along the street front towards the park, `v` out of that front; y = 0 is the paving of the square.
 */
const C = {wall: 'concrete', foot: 'greyBrick', edge: 'red', orange: 'ochre', brick: 'brick', post: 'blue', frame: 'white', glass: 'glass', door: 'bronze', panel: 'pink', cream: 'sandstone', rim: 'stone', roof: 'slate', line: 'dark'} as const;
const E = 20, W = -20, N = 16.5, S = -16.5, YARD = -2.9, HALL = 4, HW = -17.6, BACK = -8.6, TOP = 4.1, EAVE = 6.95, RIDGE = 8.4, WING = 5.5;

export function buildDeRietwijker(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, sheet, flat, plain} = hallKit(tools, source.anchorRD, [123383.65, 491562.773], 36.7, C.wall);
  /** A painted wall with its foot, windows and the red edge; `deep` is the underside of that edge. */
  const painted = (f: Front, t0: number, t1: number, foot: number, deep: number, holes: Hole[]) => {
    for (const [y0, y1, c] of [[0, foot, C.foot], [foot, deep, C.wall]] as const) {
      const cuts = holes.flatMap(h => { const a = Math.max(h.y0, y0), b = Math.min(h.y1, y1); return b - a > 0.02 ? [opening(h.t - h.w / 2, h.t + h.w / 2, a, b)] : []; });
      let ring: P2[] = [[t0, y0]];
      const top: P2[] = [];
      for (const h of [...cuts].sort((p, q) => p.t - q.t)) if (h.y0 <= y0 + 0.01) ring.push([h.t - h.w / 2, y0], [h.t - h.w / 2, h.y1], [h.t + h.w / 2, h.y1], [h.t + h.w / 2, y0]); else if (h.y1 >= y1 - 0.01) top.unshift([h.t + h.w / 2, y1], [h.t + h.w / 2, h.y0], [h.t - h.w / 2, h.y0], [h.t - h.w / 2, y1]);
      ring.push([t1, y0], [t1, y1], ...top, [t0, y1]);
      const inside = cuts.filter(h => h.y0 > y0 + 0.01 && h.y1 < y1 - 0.01);
      ring = ring.filter((p, i, r) => { const q = r[(i + 1) % r.length]; return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 1e-4; });
      cut(f, ring, inside, c, 0.16);
    }
    holes.forEach(h => { const l = h.t - h.w / 2, r = h.t + h.w / 2; f.rim(rect(l, r, h.y0, h.y1), -0.16, 0, C.wall, true); });
  };
  const edge = (f: Front, t0: number, t1: number, deep: number, top = TOP) => { f.wall(rect(Math.max(0, t0), Math.min(f.len, t1), deep, top), [], C.wall); solidBox(f, t0, t1, deep, top, -0.3, 0.07, C.edge); solidBox(f, t0 - 0.02, t1 + 0.02, top - 0.02, top + 0.07, -0.3, 0.1, C.rim); };
  const pier = (f: Front, t: number, top = TOP + 0.08) => solidBox(f, t - 0.12, t + 0.12, 0, top, -0.05, 0.13, C.post);
  const lit = (f: Front, h: Hole, lights: number, vent?: number) => pane(f, h, {frame: C.frame, glass: C.glass, depth: 0.12, lights, transoms: vent ? [vent] : [], bar: 0.1});

  // ==== Street front: windows, the name, the door up three steps
  const front = wall([E, N], [YARD, N]), P1 = 5.2, P2T = 14.9, low = [opening(0.5, 2.7, 1.85, 3.15), opening(2.8, 5, 1.85, 3.15)], side = opening(17.25, 19.4, 2, 2.75), door = opening(15.15, 17.05, 0.45, 2.75);
  painted(front, 0, P2T, 1.8, 3.15, low); low.forEach(h => lit(front, h, 2, 2.85)); edge(front, -0.07, P2T, 3.15);
  painted(front, P2T, front.len, 1.8, 2.75, [door, side]); lit(front, side, 2); edge(front, P2T, front.len + 0.07, 2.75); pier(front, P1); pier(front, P2T);
  pane(front, door, {frame: C.line, glass: C.door, depth: 0.14, lights: 2, bar: 0.07}); for (const [a, b] of [[[15.3, 0.9], [16, 2.5]], [[16.2, 2.5], [16.9, 0.9]], [[15.3, 2], [16, 1.2]], [[16.2, 1.2], [16.9, 2]]] as P2[][]) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / d * 0.04, y = (b[0] - a[0]) / d * 0.04; front.face([[a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]], [], -0.03, C.post); }
  [0.15, 0.3, 0.45].forEach((y, k) => solidBox(front, 14.6, 17.6, 0, y, -0.2, 1.3 - k * 0.35, C.rim));
  // The name, as the painter drew it: each letter is a few separate lines, on a field one unit high. The first I is a little tree.
  const E3: P2[][] = [[[0, 1], [0.66, 1]], [[0.12, 0.5], [0.66, 0.5]], [[0, 0], [0.66, 0]]], R: P2[][] = [[[0, 0], [0, 0.72]], [[0, 1], [0.5, 1], [0.62, 0.86], [0.62, 0.62], [0.5, 0.5], [0.2, 0.5]], [[0.3, 0.36], [0.62, 0]]], T: P2[][] = [[[0, 1], [0.66, 1]], [[0.33, 0.84], [0.33, 0]]];
  const NAME: [number, P2[][]][] = [[0, R], [0.95, [[[0.15, 1], [0.15, 0]], ...[0.75, 0.45, 0.18].map((y): P2[] => [[0, y - 0.1], [0.15, y], [0.3, y - 0.1]])]], [1.5, E3], [2.4, T], [3.2, [[[0, 1], [0.24, 0], [0.45, 0.8], [0.66, 0], [0.9, 1]], [[0.2, 1], [0.7, 1]]]], [4.25, [[[0.12, 0.8], [0.12, 0]], [[0, 1], [0.24, 1]]]], [4.65, [[[0.45, 1], [0.45, 0.15], [0.3, 0], [0, 0]], [[0, 1], [0.3, 1]]]], [5.3, [[[0, 1], [0, 0]], [[0.7, 1], [0.16, 0.5], [0.7, 0]], [[0.52, 1], [0.16, 0.66]]]], [6.2, E3], [7.1, R]];
  for (const [x, lines] of NAME) for (const line of lines) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]].map(([t, y]): P2 => [5.5 + (x + t) * 0.79, 1.98 + y * 0.84]), n = Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.028, dx = (b[0] - a[0]) / n, dy = (b[1] - a[1]) / n; front.prism([[a[0] - dx + dy, a[1] - dy - dx], [b[0] + dx + dy, b[1] + dy - dx], [b[0] + dx - dy, b[1] + dy + dx], [a[0] - dx - dy, a[1] - dy + dx]], -0.02, 0.03 + (i % 2) * 0.004, C.line); }
  strokeLetters(front, '9', 16.3, 3.5, 0.1, 0.3, C.rim, 0.4, 0.05);

  // ==== The side on the yard, and the sports hall behind it
  const yard = wall([YARD, N], [YARD, HALL]), gate = opening(2.75, 5.3, 0.06, 2.75), strip = [opening(8.25, 9.85, 2, 2.75), opening(9.95, 11.55, 2, 2.75)];
  painted(yard, 0, yard.len, 1.2, 2.75, [gate, ...strip]); strip.forEach(h => lit(yard, h, 2)); pane(yard, gate, {frame: C.post, glass: C.post, depth: 0.1, lights: 2, transoms: [2.3], bar: 0.04}); edge(yard, -0.07, yard.len, 2.75); pier(yard, 7.95);
  solidBox(yard, 3.6, 4.1, 3.15, 3.6, 0.05, 0.11, C.post); yard.disc(1.05, 2.4, 0.27, 0.03, C.panel);
  const hall = wall([YARD, HALL], [HW, HALL]), H = hall.len, red = opening(3.85, 6.1, 0.05, 2.4), hatch = opening(7.75, 8.55, 1, 2.6);
  painted(hall, 0, H, 0.95, 3.1, [red, hatch]); hall.wall(rect(0, H, 3.1, 4.2), [], C.cream);
  for (const [a, b] of [[0, 3.85], [6.1, 7.75], [8.55, H]]) { solidBox(hall, a + 0.02, b - 0.02, 0.02, 3.1, -0.02, 0.045, C.panel); } solidBox(hall, 3.8, 6.15, 2.42, 3.1, -0.02, 0.045, C.panel); for (const [y0, y1] of [[0.02, 0.98], [2.62, 3.1]]) solidBox(hall, 7.73, 8.57, y0, y1, -0.02, 0.045, C.panel);
  pane(hall, red, {frame: C.line, glass: C.edge, depth: 0.1, lights: 2, bar: 0.05}); pane(hall, hatch, {frame: C.line, glass: C.line, depth: 0.1, lights: 1, bar: 0.05}); for (const t of [0.05, 3.8, 6.16, 8.65, 11.1, H - 0.06]) solidBox(hall, t - 0.05, t + 0.05, 0, 4.2, -0.02, 0.11, C.line);
  const clad = (p: P2, q: P2, y0: number, y1: number, ribs = true) => { const f = wall(p, q); solidBox(f, 0, f.len, y0, y1, -0.15, 0.1, C.orange); if (ribs) for (let t = 0.6; t < f.len - 0.2; t += 0.9) solidBox(f, t - 0.05, t + 0.05, y0 + 0.02, y1 - 0.02, 0.05, 0.15, C.orange); return f; };
  const boards = clad([YARD, HALL], [HW, HALL], 4.2, EAVE); solidBox(boards, -0.05, H + 0.05, EAVE - 0.05, EAVE + 0.08, -0.2, 0.16, C.rim); clad([HW, BACK], [YARD, BACK], 3, EAVE, false);
  const profile: P2[] = [[-HALL, 0], [-BACK, 0], [-BACK, EAVE], [5.6, RIDGE], [-2.2, RIDGE], [-HALL, EAVE]];
  for (const [u, dir] of [[YARD, 1], [HW, -1]]) { const f = dir > 0 ? wall([u, BACK], [u, HALL]) : wall([u, HALL], [u, BACK]), g = profile.map(([d, y]): P2 => [dir > 0 ? -d - BACK : d + HALL, y]); f.wall(dir > 0 ? g.reverse() : g, [], C.orange); }
  const hr = (_u: number, v: number) => Math.min(RIDGE, EAVE + (RIDGE - EAVE) * (HALL - v) / 1.8, EAVE + (RIDGE - EAVE) * (v - BACK) / 3) + 0.05, o = 0.1;
  sheet([[HW - o, HALL], [HW - o, 2.2], [YARD + o, 2.2], [YARD + o, HALL]], hr, C.roof); sheet([[HW - o, 2.2], [HW - o, -5.6], [YARD + o, -5.6], [YARD + o, 2.2]], hr, C.roof); sheet([[HW - o, -5.6], [HW - o, BACK], [YARD + o, BACK], [YARD + o, -5.6]], hr, C.roof);
  const link = wall([HW, HALL], [W, HALL]), both = opening(0.12, 2.3, 0.06, 2.65); painted(link, 0, link.len, 1.2, 2.7, [both]); pane(link, both, {frame: C.post, glass: C.post, depth: 0.1, lights: 2, transoms: [2.1], bar: 0.04}); clad([HW, HALL], [W, HALL], 2.7, 4, false); plain([W, HALL], [W, BACK], 0, 4, C.brick); plain([W, BACK], [E, BACK], 0, TOP, C.brick); flat([[W, BACK], [HW, BACK], [HW, HALL], [W, HALL]], 4.05, 0.1, C.rim, C.roof, [1], 0.04);

  // ==== The side towards the park: brown gable, a barred gate with half a disc, two bands of windows
  const park = wall([E, S], [E, N]), bars = opening(10.25, 14.2, 0.5, 3.15), big = [14.75, 17.1, 19.75, 22.1].map(t => opening(t, t + 2.25, 1.9, 3.15)), last = opening(30.3, 31.3, 2.1, 3.15), exit = opening(31.45, 32.35, 0.5, 3.15);
  painted(park, 0, park.len, 1.75, 3.15, [bars, ...big, last, exit]); big.forEach(h => lit(park, h, 2, 2.85)); lit(park, last, 1, 2.85); pane(park, exit, {frame: C.frame, glass: C.glass, depth: 0.12, lights: 1, transoms: [1.3], bar: 0.12});
  pane(park, bars, {frame: C.line, glass: C.line, depth: 0.14, lights: 1, bar: 0.06}); for (let t = 11.1; t < 14.15; t += 0.23) solidBox(park, t - 0.025, t + 0.025, 0.55, 3.1, -0.05, 0.02, C.cream); park.prism(Array.from({length: 11}, (_, k): P2 => [10.27 + 0.8 * Math.sin(k * Math.PI / 10), 1.75 - 0.8 * Math.cos(k * Math.PI / 10)]), -0.06, 0.03, C.cream);
  const G0 = 0.3, G1 = 7.8; edge(park, G1, park.len + 0.07, 3.15); edge(park, -0.07, G0, 3.15); park.wall([[G0, 3.15], [G1, 3.15], [G1, WING], [2.3, WING], [G0, TOP]], [], C.brick); pier(park, 14.5); pier(park, 24.55);
  const wing = wall([14.8, S], [E, S]), wide = opening(1.2, 4.9, 1.2, 3.15); painted(wing, 0, wing.len, 1.15, 3.15, [wide]); lit(wing, wide, 3, 2.5); edge(wing, 0, wing.len + 0.07, 3.15); pier(wing, 0.6);
  const wy = (_u: number, v: number) => Math.min(WING, TOP + (WING - TOP) * (v - S - G0) / 2) + 0.05, back = E - 0.02; plain([14.8, -13.5], [14.8, S], 0, TOP, C.brick); wall([12.3, BACK], [12.3, -13.5]).wall(rect(0, 4.9, 0, WING), [], C.brick); plain([12.3, -13.5], [14.8, -13.5], 0, WING, C.brick); wall([E, S + G1], [12.3, S + G1]).wall(rect(0, 7.7, 3, WING), [], C.brick); plain([12.3, S + G1], [12.3, BACK], 0, WING, C.brick);
  sheet([[14.8, S], [E, S], [back, S + 2.3], [14.8, S + 2.3]], wy, C.roof); sheet([[12.3, S + 2.98], [14.8, S + 2.98], [14.8, S + 2.3], [E + 0.05, S + 2.3], [E + 0.05, S + G1 + 0.05], [12.3, S + G1 + 0.05]], wy, C.roof); wall([14.8, -13.5], [14.8, S + 2.3]).wall(rect(0, 0.7, TOP - 0.2, WING), [], C.brick);

  // ==== The flat roof with its raised middle
  flat([[YARD, BACK], [E, BACK], [E, N], [YARD, N]], TOP, 0.1, C.rim, C.roof, [0, 1, 2, 3]);
  const box: P2[] = [[-0.1, -2.1], [10, -2.1], [10, 9], [-0.1, 9]]; box.forEach((p, i) => clad(p, box[(i + 1) % 4], TOP - 0.1, 5.5, false)); flat(box, 5.58, 0.12, C.rim, C.roof, [], 0.12);
}
