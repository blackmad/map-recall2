import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, strokeLetters, type Front, type Glazing, type Hole, type P2} from './masonry-front-kit';
import {hallKit, type P3} from './plain-hall-kit';
import source from './augustanakerk-footprints.json';

/**
 * Augustanakerk by the Westerpark (1957), the Lutheran church that is now the Augustanahof with homes: a tall brown brick hall with groups of three deep windows in dark brick,
 * small square windows with white corner stones, a white framed entrance, an open bell tower with crosses cut through two of its walls, and two low wings along the lawn and the canal.
 * Measured on panoramas from the street and from a boat, laid flat (2018 to 2021), the air photo and the national height scan. The shutters that were down on the photo of the canal side are drawn as white boards.
 *
 * Axes: `v` to the east, `u` to the south; y = 0 is the forecourt.
 */
const C = {brick: 'brick', deep: 'sandstone', edge: 'stone', white: 'concrete', glass: 'glass', frame: 'dark', panel: 'greyBrick', roof: 'slate', door: 'bronze', balcony: 'ochre', pale: 'frame'} as const;
const N = -31.75, S = -20.07, W = -10.7, V1 = -7.4, TOP = 10.35, EAVE = 11.1, WING = 7.45, LOW = 6.45;
type Win = {t: number; w: number; y0: number; y1: number; g?: Glazing};

export function buildAugustanakerk(_w: number, _d: number, tools: BuildingTools) {
  const {wall, tri, pane, sheet, plain, flat} = hallKit(tools, source.anchorRD, [118652.187, 487770.351], 88.45, C.brick);
  const sash: Glazing = {frame: C.frame, glass: C.glass, depth: 0.16, lights: 2, bar: 0.07};
  /** Brick wall with windows, foot to `y1`. */
  const wing = (p: P2, q: P2, y1: number, wins: Win[]) => { const f = wall(p, q), h = wins.map(o => opening(o.t - o.w / 2, o.t + o.w / 2, o.y0, o.y1)); f.wall(rect(0, f.len, 0, y1), h, C.brick, 0, 0.2); h.forEach((o, i) => pane(f, o, {...sash, ...wins[i].g})); return f; };
  const rows = (ts: number[], w: number, y0: number, y1: number, g?: Glazing): Win[] => ts.map(t => ({t, w, y0, y1, g}));
  /** Pale eave: a sloping underside and a boarded edge, over corners that turn outward. */
  const cornice = (f: Front, y0: number, y1: number, y2: number, out: number, a = out, z = out) => { f.quad([0, y0, 0.01], [f.len, y0, 0.01], [f.len + z, y1, out], [-a, y1, out], C.edge); f.quad([0, y0 - 0.01, 0.01], [-a, y1, out], [f.len + z, y1, out], [f.len, y0 - 0.01, 0.01], C.edge); solidBox(f, -a, f.len + z, y1, y2, -0.3, out + 0.03, C.edge); };
  /** Small square window between white corner stones. */
  const square = (f: Front, t: number) => { const h = opening(t - 0.65, t + 0.65, 7.3, 8.6); pane(f, h, {...sash, lights: 1});
    for (const y of [7.16, 8.74]) solidBox(f, t - 0.8, t + 0.8, y - 0.13, y + 0.13, -0.05, 0.04, C.deep); for (const s of [-0.79, 0.79]) { solidBox(f, t + s - 0.13, t + s + 0.13, 7.29, 8.61, -0.05, 0.04, C.deep); for (const y of [7.12, 8.78]) solidBox(f, t + s * 1.18 - 0.13, t + s * 1.18 + 0.13, y - 0.13, y + 0.13, -0.05, 0.08, C.white); }
    return h; };
  /** Raised brickwork round the shallow panels of the hall. */
  const frame = (f: Front, piers: P2[]) => { for (const [a, z] of piers) solidBox(f, a, z, 0, 9.9, -0.1, 0.09, C.brick); solidBox(f, 0, f.len, 9.9, TOP, -0.1, 0.09, C.brick); };
  const pipe = (f: Front, t: number, y: number) => solidBox(f, t - 0.05, t + 0.05, 0.1, y, 0.02, 0.17, C.pale);
  const rail = (f: Front, t0: number, t1: number, o: number, y: number) => { solidBox(f, t0, t1, y + 1, y + 1.05, o - 0.05, o, C.frame); solidBox(f, t0, t1, y + 0.1, y + 0.13, o - 0.045, o - 0.005, C.frame); const n = Math.round((t1 - t0) / 0.42); for (let k = 0; k <= n; k++) { const t = t0 + 0.02 + (t1 - t0 - 0.04) * k / n; solidBox(f, t - 0.012, t + 0.012, y, y + 1, o - 0.04, o - 0.01, C.frame); } };

  // ==== The hall, north side: four groups of three deep windows, five small squares over them
  const north = wall([N, 18.52], [N, W]), G = [6.55, 11.45, 16.3, 21.2], Q = [6.6, 11.45, 16.3, 21.15, 25.95];
  const deep = G.flatMap(c => [-1.25, 0, 1.25].map(d => opening(c + d - 0.45, c + d + 0.45, 1, 5.5))), door = opening(1.7, 2.7, 0.55, 4.6), small = Q.map(t => square(north, t));
  north.face(rect(0, north.len, 0, TOP), [...deep, door, ...small].map(h => outline(h)), 0, C.brick); small.forEach(h => north.rim(outline(h), -0.2, 0, C.brick, true)); frame(north, [[0, 4.1], [8.75, 9.2], [13.65, 14.1], [18.5, 19], [23.4, 23.8], [28.1, north.len]]);
  for (const c of G) { const own = deep.filter(h => Math.abs(h.t - c) < 1.5); solidBox(north, c - 1.95, c + 1.95, 5.5, 5.95, -0.1, 0.06, C.deep); for (const [a, z] of [[-1.95, -1.7], [-0.8, -0.45], [0.45, 0.8], [1.7, 1.95]]) solidBox(north, c + a, c + z, 0.95, 5.5, -0.1, 0.06, C.deep);
    for (const h of own) { north.rim(outline(h), -0.5, 0, C.deep, true); for (const [y0, y1] of [[1, 2.85], [3.55, 5.5]]) pane(north, opening(h.t - 0.45, h.t + 0.45, y0, y1), {...sash, depth: 0.44, lights: 1, transoms: [y0 === 1 ? 2.35 : 4.35]}); north.patch(h.t - 0.45, h.t + 0.45, 2.85, 3.55, -0.42, C.panel); } solidBox(north, c - 1.95, c + 1.95, 0.85, 0.97, -0.1, 0.12, C.edge); }
  north.rim(outline(door), -0.2, 0, C.white, true); pane(north, opening(1.7, 2.7, 2.95, 4.6), {...sash, lights: 1}); pane(north, opening(1.7, 2.7, 0.55, 2.95), {...sash, glass: C.door, lights: 1});
  for (const [a, z, y0, y1] of [[1.5, 1.7, 0.5, 4.8], [2.7, 2.9, 0.5, 4.8], [1.7, 2.7, 4.6, 4.8]]) solidBox(north, a, z, y0, y1, -0.05, 0.13, C.white); solidBox(north, 1.2, 3.2, 0, 0.5, -0.05, 0.9, C.panel); pipe(north, 3.6, TOP); pipe(north, 23.6, TOP);

  // ==== The front: three tall windows over the white entrance
  const front = wall([N, W], [-23.1, W]), tall = [3.2, 4.43, 5.64].map(t => opening(t - 0.43, t + 0.43, 5.35, 9.05)), P = [1.2, 7.7, 0.4, 4.35], over: P2[] = [[1.5, 2.25], [2.6, 4.35], [4.65, 6.3], [6.55, 7.4]];
  front.face(rect(0, front.len, 0, TOP), [...tall.map(h => outline(h)), rect(P[0], P[1], P[2], P[3])], 0, C.brick);
  for (const h of tall) { front.rim(outline(h), -0.42, 0, C.deep, true); pane(front, h, {...sash, depth: 0.36, lights: 1, transoms: [6.75]}); } solidBox(front, 2.5, 6.34, 9.05, 9.25, -0.1, 0.06, C.deep); solidBox(front, 2.5, 6.34, 5.2, 5.35, -0.1, 0.06, C.deep); for (const [a, z] of [[2.5, 2.77], [3.63, 4], [4.86, 5.21], [6.07, 6.34]]) solidBox(front, a, z, 5.35, 9.05, -0.1, 0.06, C.deep);
  const low: P2[] = [[1.5, 2.35], [2.7, 4.2], [4.7, 6.1], [6.65, 7.35]], panes = [...over.map(([a, z]) => opening(a, z, 3.78, 4.15)), ...low.map(([a, z], i) => opening(a, z, i % 3 ? 0.5 : 1, 3.3))];
  front.face(rect(P[0], P[1], P[2], P[3]), panes.map(h => outline(h)), 0.08, C.white); front.rim(rect(P[0], P[1], P[2], P[3]), 0, 0.08, C.white); panes.forEach((h, i) => { front.rim(outline(h), -0.25, 0.08, C.white, true); pane(front, h, {...sash, depth: 0.2, lights: i === 5 || i === 6 ? 2 : 1, transoms: i > 4 && i < 7 ? [2.8] : []}); });
  solidBox(front, 1.7, 7.95, 3.5, 3.66, -0.05, 1.7, C.white);
  for (const t of [2.52, 4.45, 6.37]) { const fin = wall([N + t - 0.13, W - 1.15], [N + t - 0.13, W]); fin.prism([[0.75, 0.42], [1.13, 0.42], [1.13, 3.52], [0, 3.52]], -0.26, 0, C.white); }
  solidBox(front, 0.5, 8.55, 0.2, 0.4, -0.05, 2.1, C.panel); solidBox(front, 0.3, 8.6, 0, 0.2, -0.05, 2.5, C.panel);

  // ==== The hall, east end with its brick cross, the stair with three strips of glass, and the garden side with the long balcony
  const east = plain([-20.96, 20.36], [-31.68, 18.52], 0, TOP); frame(east, [[0, 1.7], [9.2, east.len]]); solidBox(east, 5.25, 5.55, 3, 8.7, -0.05, 0.07, C.deep); solidBox(east, 4.1, 6.7, 7.45, 7.75, -0.05, 0.072, C.deep); plain([-31.68, 18.52], [N, 18.52], 0, TOP);
  wing([-20.52, 17.58], [-20.96, 20.36], TOP, rows([0.55, 1.4, 2.25], 0.6, 1.2, 9.4, {lights: 1, transoms: [2.5, 3.85, 5.2, 6.6, 8], bar: 0.06})); plain([S, 17.58], [-20.52, 17.58], 0, TOP);
  const garden = wall([S, 0], [S, 17.58]), GV = [2.2, 4.15, 7, 8.95, 11.75, 13.85], sq = [3.1, 7.9, 12.7].map(t => square(garden, t)), glass = [...GV.map(t => opening(t - 0.72, t + 0.72, 3.8, 6.1)), ...GV.map(t => opening(t - 0.72, t + 0.72, 0.4, 3)), opening(15.85, 16.8, 0.15, 2.65)];
  garden.face(rect(0, garden.len, 0, TOP), [...sq, ...glass].map(h => outline(h)), 0, C.brick); [...sq, ...glass].forEach(h => garden.rim(outline(h), -0.2, 0, C.brick, true)); glass.forEach((h, i) => pane(garden, h, i === 12 ? {...sash, glass: C.door, lights: 1} : sash)); frame(garden, [[0, 0.7], [5.3, 5.75], [10.2, 10.7], [15, garden.len]].map(p => p as P2)); pipe(garden, 15.25, TOP);
  solidBox(garden, 0, 15.2, 3.55, 3.7, -0.05, 1.45, C.balcony); rail(garden, 0, 15.2, 1.45, 3.7); for (const t of [2, 5.5, 9, 12.5, 15.1]) solidBox(garden, t - 0.06, t + 0.06, 0, 3.55, 1.25, 1.37, C.balcony);

  const above = wall([S, V1], [S, 0]), up = square(above, 5.7); above.face(rect(0, above.len, WING - 0.35, TOP), [outline(up)], 0, C.brick); above.rim(outline(up), -0.2, 0, C.brick, true);
  // ==== The roof of the hall: very low, hipped, over a pale eave that slopes out
  const R1: P3 = [-25.9, -5, 11.85], R2: P3 = [-26.1, 13.5, 11.85], o = 0.5, ring: P2[] = [[N - o, W - o], [S + o, W - o], [S + o, 17.6], [-20.4, 20.95], [N - o, 19]], e = ring.map(([u, v]): P3 => [u, v, EAVE]);
  ([[e[0], R1, e[1]], [e[1], R1, R2], [e[1], R2, e[2]], [e[2], R2, e[3]], [e[3], R2, e[4]], [e[4], R2, R1], [e[4], R1, e[0]]] as P3[][]).forEach(p => tri(p, C.roof)); sheet(ring, () => EAVE - 0.03, C.edge, undefined, 0.3);
  for (const [p, q, a, z] of [[[N, W], [-23.1, W], o, 0], [[S, V1], [S, 17.58], 0, 0], [[-20.52, 17.58], [-20.96, 20.36], 0, o], [[-20.96, 20.36], [-31.68, 18.52], o, o], [[N, 18.52], [N, W], o, o]] as [P2, P2, number, number][]) cornice(wall(p, q), TOP, 10.75, EAVE, o, a, z);

  // ==== The bell tower: crosses cut through its west and east wall, open to the north and south
  const T0 = -23.1, T1 = -20.05, V0 = -11.48, BASE = 11.6, tw = T1 - T0, x: [number, number][] = Array.from({length: 6}, (_, k) => (k % 2 ? [-0.42, 0.42] : [-0.84, 0, 0.84]).map((d): P2 => [tw / 2 + d, 12.95 + k * 0.55])).flat();
  const plus = ([t, y]: P2, a = 0.21, c = 0.07): P2[] => [[-c, -a], [c, -a], [c, -c], [a, -c], [a, c], [c, c], [c, a], [-c, a], [-c, c], [-a, c], [-a, -c], [-c, -c]].map(([p, q]): P2 => [t + p, y + q]), TH = 16.9;
  for (const [p, q] of [[[T0, V0], [T1, V0]], [[T1, V1], [T0, V1]]] as [P2, P2][]) {
    const f = wall(p, q), holes = x.map(c => plus(c)), y = p[1] === V0 ? 0 : 7.2; f.face(rect(0, tw, y, TH), holes, 0, C.brick); f.face(rect(0, tw, BASE, TH), holes, -0.36, C.brick); const i = wall([q[0], q[1] + (y ? -0.36 : 0.36)], [p[0], p[1] + (y ? -0.36 : 0.36)]); i.face(rect(0, tw, BASE, TH), holes.map(h => h.map(([t, z]): P2 => [tw - t, z]).reverse()), 0, C.brick); holes.forEach(h => f.rim(h, -0.36, 0, C.brick, true));
    for (const t of [0, tw]) { const s = t ? wall(q, [q[0], q[1] + (y ? -0.36 : 0.36)]) : wall([p[0], p[1] + (y ? -0.36 : 0.36)], p); s.face(rect(0, s.len, y, TH), [], 0, C.brick); }
  }
  for (const [p, q] of [[[T1, V0], [T1, V1]], [[T0, V1], [T0, V0]]] as [P2, P2][]) { const f = wall(p, q), n = 6, w = (f.len - 0.72) / n; f.face(rect(0.36, f.len - 0.36, 0, BASE), [], 0, C.brick); solidBox(f, 0.36, f.len - 0.36, 15.9, TH, -0.3, 0, C.brick);
    for (const y of [BASE + 0.05, BASE + 0.85]) solidBox(f, 0.36, f.len - 0.36, y, y + 0.09, -0.16, -0.06, C.edge); for (let k = 0; k < n; k++) for (const s of [0, 1]) { const a = 0.36 + (k + s * 0.5) * w; f.prism(s ? [[a, BASE + 0.1], [a + 0.1, BASE + 0.1], [a + w / 2, BASE + 0.87], [a + w / 2 - 0.1, BASE + 0.87]] : [[a + w / 2 - 0.1, BASE + 0.1], [a + w / 2, BASE + 0.1], [a + 0.1, BASE + 0.87], [a, BASE + 0.87]], -0.14, -0.08, C.edge); } }
  sheet([[T0, V0], [T1, V0], [T1, V1], [T0, V1]], () => BASE + 0.02, C.roof, undefined, 0.1); flat([[T0, V0], [T1, V0], [T1, V1], [T0, V1]], 17.1, 0.42, C.edge, C.roof, [], 0.14);
  const bell = wall([T0, -9.44], [T1, -9.44]); for (const y of [12.7, 14.4]) solidBox(bell, 0.2, tw - 0.2, y + 0.75, y + 0.85, -0.06, 0.06, C.balcony); for (const [t, y] of [[1, 12.75], [2.05, 12.75], [1.5, 14.4]]) { solidBox(bell, t - 0.3, t + 0.3, y, y + 0.35, -0.3, 0.3, C.balcony); solidBox(bell, t - 0.2, t + 0.2, y + 0.35, y + 0.77, -0.2, 0.2, C.balcony); }
  solidBox(bell, 1.49, 1.55, 17, 19.2, -0.03, 0.03, C.balcony); solidBox(bell, 1.2, 1.84, 18.2, 18.26, -0.025, 0.025, C.balcony); solidBox(bell, 1.3, 1.85, 19.15, 19.5, -0.02, 0.02, C.balcony);
  strokeLetters(wall([T0, V0], [T1, V0]), 'AUGUSTANAHOF', tw / 2 + 0.1, 3, 0.04, 0.24, C.frame, 2.5, 0.08, 0.05);

  // ==== The middle wing: the forecourt, the canal and the garden with its balcony
  const court = wing([T1, -10], [-3.79, -10], 7, [...rows([2.35, 5.25, 8.15, 10.95, 13.9], 1.6, 4.2, 5.75), ...rows([2.35, 5.25, 8.15, 10.95, 13.9], 1.6, 0.38, 2.6, {transoms: [1.4]})]);
  const canal = wing([4.84, -10], [3.4, 0], 7, [...rows([1.3, 8.55], 0.42, 5.55, 6.4, {lights: 1}), ...rows([1.3, 8.6], 0.65, 2, 2.65, {lights: 1}), ...rows([3.7, 6.05], 1.9, 4.95, 6.8, {transoms: [5.7]}), ...rows([3.7, 6.05], 1.9, 1.4, 2.55)]); for (const t of [3.7, 6.05]) solidBox(canal, t - 1, t + 1, 2.62, 3.75, -0.05, 0.06, C.white);
  const D = [4.95, 7.6, 10.15, 12.65, 15.25, 17.8], lawn = wing([3.4, 0], [S, 0], 7, [...rows(D, 1.9, 3.85, 6.5, {transoms: [4.7]}), ...rows(D, 1.9, 0.38, 3.05), {t: 20.3, w: 0.8, y0: 3.85, y1: 6.5, g: {lights: 1}}, {t: 20.3, w: 0.8, y0: 0.38, y1: 3.05, g: {lights: 1}}]);
  solidBox(lawn, 3.7, lawn.len, 3.55, 3.7, -0.05, 1.45, C.balcony); rail(lawn, 3.7, lawn.len - 1.45, 1.45, 3.7); for (const t of [3.8, 8.9, 14, 19]) solidBox(lawn, t - 0.06, t + 0.06, 0, 3.55, 1.25, 1.37, C.balcony);
  const M: P2[] = [[T1, -10], [4.84, -10], [3.4, 0], [S, 0]]; plain([-3.79, -10], [4.84, -10], LOW - 0.3, 7); pipe(court, court.len - 0.2, 7); flat(M, WING, 0.28, C.edge, C.roof, [3], 0.4); for (const [i, a, z] of [[0, 0, 0.4], [1, 0.4, 0.4], [2, 0.4, 0]]) cornice(wall(M[i], M[i + 1]), 7, 7.2, WING - 0.05, 0.38, a, z);
  const stack = wall([1, -10.2], [2.4, -10.2]); solidBox(stack, 0, 1.4, LOW - 0.2, 9.3, -1, 0, C.brick); solidBox(stack, -0.08, 1.48, 9.3, 9.45, -1.08, 0.08, C.edge);

  // ==== The west wing: the street door and the tall stair window on the forecourt, a balcony at the end, homes over the canal
  const A: P2 = [-3.79, -10], B: P2 = [-1.03, -27.6], E: P2 = [7.38, -26.3], F: P2 = [4.84, -10], homes = [15.6, 14.4, 13.1, 11.8];
  const street = wing(A, B, 6.1, [...rows(homes, 0.95, 3.95, 5.2, {lights: 1}), ...rows(homes, 0.95, 1.25, 2.45, {lights: 1}), ...rows([17.05, 10.4], 0.35, 4.1, 5, {lights: 1}), ...rows([17.05, 10.4], 0.35, 1.5, 2.3, {lights: 1}),
    ...[-1, 0, 1].flatMap(k => rows([7.3 + k * 1.05], 0.85, 0.38, 5.7, {lights: 1, transoms: [2.6, 3.2]})), {t: 3.05, w: 2.4, y0: 3.6, y1: 5.15, g: {lights: 1}}, {t: 4.55, w: 1.3, y0: 1.75, y1: 2.5, g: {lights: 3}}, {t: 1.05, w: 1.5, y0: 1.75, y1: 2.5, g: {lights: 3}}, {t: 2.9, w: 1.05, y0: 0.12, y1: 2.4, g: {lights: 1}}]);
  for (const [t0, t1] of [[2.12, 2.36], [3.44, 3.68]]) solidBox(street, t0, t1, 0, 2.68, -0.05, 0.16, C.white); solidBox(street, 2.36, 3.44, 2.44, 2.68, -0.05, 0.16, C.white); solidBox(street, 3.72, 5.4, 0.8, 1.68, -0.05, 0.05, C.white); solidBox(street, 0.25, 1.95, 0.8, 1.68, -0.05, 0.05, C.white);
  solidBox(street, 5.55, 9.05, 5.72, 5.95, -0.05, 0.06, C.deep); for (const [a, z] of [[5.55, 5.8], [8.8, 9.05]]) solidBox(street, a, z, 0.1, 5.72, -0.05, 0.06, C.deep);
  const end = wing(B, E, 6.1, [...rows([1.7, 6.9], 1.6, 0.38, 2.6), {t: 4.3, w: 1.7, y0: 3.4, y1: 5.7}]); solidBox(end, 2.9, 5.8, 3.2, 3.36, -0.05, 1.1, C.edge); rail(end, 2.9, 5.8, 1.1, 3.36); for (const t of [2.9, 5.8]) solidBox(end, t - 0.02, t + 0.02, 4.36, 4.41, 0, 1.1, C.frame);
  wing(E, F, 6.1, [...rows([2.35, 14.4], 2.45, 4.4, 5.85), ...rows([2.35, 14.4], 2.45, 1.3, 2.85), ...rows([7.45, 11.45], 1.5, 3.8, 5.85, {transoms: [4.6]}), ...rows([5.4, 9.4], 1.5, 3.8, 5.85, {glass: C.white, lights: 1}), ...rows([5.4, 7.45, 9.4, 11.45], 1.5, 0.9, 2.85)]);
  const L: P2[] = [A, B, E, F]; flat(L, LOW, 0.2, C.edge, C.roof, [3], 0.4); for (const [i, a, z] of [[0, 0, 0.4], [1, 0.4, 0.4], [2, 0.4, 0]]) cornice(wall(L[i], L[i + 1]), 6.1, 6.27, LOW - 0.04, 0.38, a, z);
  // the canal side stands in the water
  for (const [p, q] of [[E, F], [F, [3.4, 0]]] as [P2, P2][]) { const f = wall(p, q); solidBox(f, 0, f.len, -1.5, 0.02, -0.3, 0.015, C.brick); }
}
