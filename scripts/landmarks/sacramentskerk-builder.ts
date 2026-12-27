import type {BuildingTools} from './cultural-builders';
import {opening, rect, round, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './sacramentskerk-footprints.json';

/**
 * Sacramentskerk, in Amsterdam-Noord (1939): a long brown brick church under one low tiled roof that runs down to the aisle on the dike side, with a row
 * of small round-headed windows under the eave on the street side, two gabled porches there, a porch at the front and a little brick bell turret over the
 * back gable. Measured on winter panoramas (27 December 2022), the air photo and the national height scan. Trees and the neighbours' garden hide the
 * wall behind the choir from every street: its windows are drawn like those of the aisle.
 *
 * Axes: `u` from the choir to the front, `v` from the street to the dike; y = 0 is the pavement of the street.
 */
const C = {brick: 'brick', dark: 'greyBrick', tile: 'slate', gutter: 'concrete', frame: 'white', glass: 'glass', door: 'bronze', step: 'ochre', iron: 'dark'} as const;
const W = -21.1, E = 18, S = -10.8, N = 11.7, BACK = -16, CLEAR = -8.2, NAVE = 7, RIDGE = -0.5, TOP = 11.4, LOW = 3.5, FALL = 0.56, LEAN = 0.5, OUT = 0.25;
const main = (_u: number, v: number) => TOP - FALL * Math.abs(v - RIDGE), NORTH = main(0, N);
const south = (_u: number, v: number) => LOW + LEAN * (v - S), west = (u: number) => LOW + LEAN * (u - W), southHip = (u: number) => LOW + LEAN * (E - u), northHip = (u: number) => NORTH + LEAN * (E - u);

export function buildSacramentskerk(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, sheet, tent, plain} = hallKit(tools, source.anchorRD, [121070.335, 492031.414], -13.2, C.brick);
  const lit = (f: Front, h: Hole) => pane(f, h, {frame: C.frame, glass: C.glass, depth: 0.12, lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.55]});
  const leaf = (f: Front, h: Hole) => pane(f, h, {frame: C.iron, glass: C.door, depth: 0.26, lights: 2, transoms: [h.y0 + 1.05, h.y0 + 2.15], bar: 0.09});
  const eave = (f: Front, y: number, t0 = -OUT, t1 = f.len + OUT) => solidBox(f, t0, t1, y - 0.16, y + 0.02, 0.02, OUT + 0.08, C.gutter);

  // ==== Street side: the aisle, and over it the wall of the nave with its row of small windows under a stepped brick edge
  const aisle = wall([W, S], [E, S]), at = (u: number) => u - W, small = [-19.4, -16.9, -14.4, -7.2, -4.6, -2, 0.6, 3.2, 5.8, 8.4, 16.4].map(u => round(at(u), 0.85, 1.95, 3.1));
  aisle.wall(rect(0, aisle.len, 0, LOW), small, C.brick, 0, 0.2); small.forEach(h => lit(aisle, h)); solidBox(aisle, 0, aisle.len, 0, 0.35, -0.1, 0.05, C.dark); eave(aisle, LOW - 0.12);
  const nave = wall([BACK, CLEAR], [E, CLEAR]), NT = main(0, CLEAR), high = Array.from({length: 25}, (_, k) => round(1.4 + k * 1.3, 0.76, 5.2, 6.35));
  nave.wall(rect(0, nave.len, 0, NT), high, C.brick, 0, 0.18); high.forEach(h => pane(nave, h, {frame: C.frame, glass: C.glass, depth: 0.12, lights: 1, transoms: [5.85]}));
  solidBox(nave, 0, nave.len, 6.55, 6.72, -0.1, 0.05, C.brick); solidBox(nave, 0, nave.len, 6.7, NT, -0.1, 0.11, C.brick); eave(nave, NT - 0.1);

  // ==== Dike side: a low wall with round-headed windows, and the gabled bay near the front
  const dike = wall([E, N], [W, N]), up = (u: number) => E - u, arches = [16.3, ...Array.from({length: 14}, (_, k) => 9.9 - k * 2.15)].map(u => round(up(u), 0.95, 1.9, 3.35));
  dike.wall([[0, 0], [dike.len, 0], [dike.len, LOW], [up(W + (NORTH - LOW) / LEAN), NORTH], [0, NORTH]], arches, C.brick, 0, 0.2); arches.forEach(h => lit(dike, h));
  solidBox(dike, 0, dike.len, 0, 0.4, -0.1, 0.05, C.dark); eave(dike, NORTH - 0.14, -OUT, up(W + (NORTH - LOW) / LEAN));
  const gabled = (u0: number, u1: number, v0: number, v1: number, low: number, top: number, face: (f: Front, edge: P2[]) => void, flank: (f: Front) => void) => {
    const m = (u0 + u1) / 2, out = v1 > v0, y = (u: number) => top - (top - low) * Math.abs(u - m) / (m - u0), f = out ? wall([u1, v1], [u0, v1]) : wall([u0, v1], [u1, v1]), w = u1 - u0, o = out ? 0.18 : -0.18;
    face(f, [[0, 0], [w, 0], [w, low], [w / 2, top], [0, low]]); for (const g of out ? [wall([u1, v0], [u1, v1]), wall([u0, v1], [u0, v0])] : [wall([u0, v0], [u0, v1]), wall([u1, v1], [u1, v0])]) flank(g);
    for (const e of [u0 - 0.18, u1 + 0.18]) sheet([[e, v0 - o * 2], [m, v0 - o * 2], [m, v1 + o], [e, v1 + o]], u => y(u) + 0.05, C.tile);
  };
  const flank = (y: number) => (f: Front) => f.wall(rect(0, f.len, 0, y), [], C.brick);
  gabled(11.4, 14.8, N, 13, 3, 4.1, (f, edge) => f.wall(edge, [], C.brick), flank(3));
  const steps = (f: Front, t: number, w: number, top: number) => { for (let k = 0; k < 5; k++) solidBox(f, t - w / 2, t + w / 2, 0, top * (5 - k) / 5, k ? 0.02 + 0.3 * k : -0.25, 0.32 + 0.3 * k, C.step); };
  for (const u of [-12.4, 11.6]) gabled(u, u + 3, S + 1.2, -13.1, LOW, 5.1, (f, edge) => { const door = round(1.5, 1.8, 0.85, 4.05); cut(f, edge, [door], C.brick, 0.34); leaf(f, door); steps(f, 1.5, 2.1, 0.85); }, flank(LOW));

  // ==== Front: a wide gable over a tile-hung edge, the ends of both aisles, and a porch with arches on three sides
  const front = wall([E, S], [E, N]), v = (x: number) => x - S, a = v(CLEAR), e = v(NAVE), m = v(RIDGE), slits = [v(-6.7), v(5.4)].map(t => round(t, 0.85, 0.9, 3.4)), pair = [m - 0.65, m + 0.65].map(t => round(t, 0.8, 8.35, 9.75));
  cut(front, [[0, 0], [front.len, 0], [front.len, NORTH], [e, NORTH], [e, main(0, NAVE)], [m, TOP], [a, NT], [a, LOW], [0, LOW]], [...slits, ...pair]); [...slits, ...pair].forEach(h => lit(front, h));
  front.prism([[a - 0.2, NT + 0.02], [e + 0.2, NT + 0.02], [e + 0.2, NT + 0.16], [a - 0.2, NT + 0.16]], -0.1, 0.16, C.tile); solidBox(front, 0, front.len, 0, 0.9, -0.1, 0.06, C.dark); eave(front, LOW - 0.12, -OUT, a - 0.02); eave(front, NORTH - 0.14, e + 0.02, front.len + OUT);
  solidBox(front, m - 0.05, m + 0.05, TOP - 0.1, TOP + 1.2, -0.05, 0.05, C.iron); solidBox(front, m - 0.32, m + 0.32, TOP + 0.75, TOP + 0.85, -0.045, 0.045, C.iron);
  const P0 = -2.5, P1 = 1, OUTER = 21.1, pm = (P0 + P1) / 2, PL = 4.6, PT = 6, py = (_u: number, x: number) => PT - (PT - PL) * Math.abs(x - pm) / (P1 - pm), porch = wall([OUTER, P0], [OUTER, P1]), way = round(1.75, 1.7, 0.6, 3.75);
  cut(porch, [[0, 0], [3.5, 0], [3.5, PL], [1.75, PT], [0, PL]], [way], C.brick, 0.34); leaf(porch, way); porch.disc(1.75, 4.75, 0.36, 0.03, C.dark); steps(porch, 1.75, 2.1, 0.6);
  for (const f of [wall([E, P0], [OUTER, P0]), wall([OUTER, P1], [E, P1])]) { const h = round(1.6, 1.7, 0.6, 3.6); f.wall(rect(0, f.len, 0, PL), [h], C.brick, 0, 0.34); leaf(f, h); }
  for (const x of [P0 - 0.18, P1 + 0.18]) sheet([[E, x], [OUTER + 0.18, x], [OUTER + 0.18, pm], [E, pm]], (p, q) => py(p, q) + 0.05, C.tile);

  // ==== Behind the choir: the end gable over a lean-to, the round choir, the turret and the pier at the corner
  const back = wall([W, N], [W, S]), bw = [3, 6, 9, 13.5, 16.5, 19.5].map(t => round(t, 0.85, 1.6, 2.75)); back.wall(rect(0, back.len, 0, LOW), bw, C.brick, 0, 0.2); bw.forEach(h => lit(back, h)); eave(back, LOW - 0.12);
  const NB = RIDGE + (TOP - west(BACK)) / FALL, end = wall([BACK, NB], [BACK, CLEAR]); end.face([[0, west(BACK) - 0.4], [end.len, west(BACK) - 0.4], [end.len, NT], [NB - RIDGE, TOP], [0, west(BACK)]], [], 0, C.brick);
  const step = wall([W + (CLEAR - S), CLEAR], [BACK, CLEAR]); step.face([[0, 0], [step.len, 0], [step.len, west(BACK)], [0, west(W + CLEAR - S)]], [], 0, C.brick);
  const choir = Array.from({length: 11}, (_, k): P2 => [BACK - 3.3 * Math.sin(k * Math.PI / 10), -1 + 3.7 * Math.cos(k * Math.PI / 10)]); choir.slice(1).forEach((q, k) => plain(choir[k], q, 3.9, 7)); tent(choir.map(([p, q]): P2 => [p - (p < BACK - 0.01 ? 0.15 : 0), -1 + (q + 1) * 1.04]), 6.98, [BACK, -1, 8.7], C.iron);
  const bell = wall([BACK - 0.02, RIDGE + 0.65], [BACK - 0.02, RIDGE - 0.65]); for (const [t0, t1, y0, y1] of [[0, 1.3, 10.2, 11.6], [0, 0.36, 11.58, 12.5], [0.94, 1.3, 11.58, 12.5], [0, 1.3, 12.48, 13]]) solidBox(bell, t0, t1, y0, y1, -0.9, 0.02, C.brick); solidBox(bell, -0.1, 1.4, 12.98, 13.14, -1, 0.12, C.dark);
  solidBox(end, end.len - 0.75, end.len + 0.12, 4.2, 8, -0.75, 0.12, C.brick); solidBox(end, end.len - 0.8, end.len + 0.17, 7.98, 8.12, -0.8, 0.17, C.dark);
  const over = wall([E, NAVE], [E - (main(0, NAVE) - NORTH) / LEAN, NAVE]); over.face([[0, NORTH - 0.2], [over.len, main(0, NAVE)], [0, main(0, NAVE)]], [], 0, C.brick);

  // ==== The roof: two long slopes, hips at both ends of the aisles, the lean-to
  const o = OUT, he = E - (main(0, NAVE + 0.05) - NORTH) / LEAN, nw = W + (main(0, N + o) - LOW) / LEAN;
  sheet([[BACK - 0.15, CLEAR - o], [E + o, CLEAR - o], [E + o, RIDGE], [BACK - 0.15, RIDGE]], main, C.tile, [0, 1, 3]);
  sheet([[E + o, RIDGE], [E + o, NAVE + 0.05], [he, NAVE + 0.05], [E + o, N + o], [nw, N + o], [BACK, NB], [BACK - 0.15, NB], [BACK - 0.15, RIDGE]], main, C.tile, [0, 1, 2, 3, 4, 5, 6]);
  sheet([[E + o, N + o], [he, NAVE + 0.05], [E + o, NAVE + 0.05]], northHip, C.tile); sheet([[E + o, S - o], [E + o, CLEAR], [E - (CLEAR - S), CLEAR]], southHip, C.tile);
  sheet([[W - o, S - o], [E + o, S - o], [E - (CLEAR - S), CLEAR], [W + (CLEAR - S), CLEAR]], south, C.tile); sheet([[BACK, NB], [nw, N + o], [W - o, N + o], [W - o, S - o], [W + (CLEAR - S), CLEAR], [BACK, CLEAR]], west, C.tile);
}
