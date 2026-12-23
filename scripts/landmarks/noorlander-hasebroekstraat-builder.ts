/**
 * W. Noorlander's 1915 housing on the Hasebroekstraat (Kinkerbuurt; 11 BAG panden, gemeentelijk monument 224012): the Tweede Kostverlorenkade
 * end, the row round the bend and along the square, and the corner house number 90. The other half of the block on the Bellamystraat has the same
 * fronts, so the parts come from its builder (`streetFront`: gables, boxed eaves, sashes, stair lights with glazed tiles, doors, dormers).
 *
 * Its own piece is the symmetric middle on the square: higher eaves, a taller bay over an arched passage with a stone panel, and a hipped
 * roof with a chimney. Outline and heights: BAG and 3DBAG LoD2.2. Positions read off rectified Gemeente Amsterdam panoramas (CC BY 4.0), metres
 * from the left end of each front: recording_2025-07-31_10-03-10_01315 (kade), TMX7316010203-002921_pano_0012_000102 and
 * recording_2025-07-31_10-03-10_01322 (west of the bend), TMX7316010203-000789_pano_0000_000457, _000458, _000459 and
 * TMX7316010203-000053_pano_0000_001761 (east of it), b_20241211_0838_Track49_Sphere_00016 and TMX7316010203-000789_pano_0000_000463 (the
 * square), Track49_Sphere_00019 (east end), Track49_Sphere_00024 and Track41_Sphere_00361 (number 90). The court side is not visible from any
 * street: a plain window rhythm.
 *
 * Native metres from the anchor, x east, z south.
 */
import {ConeGeometry} from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Hole, type P2} from './masonry-front-kit';
import {EAVE, flat, HALF, inset, ROWS, sash, SLOPE, slopeAt, streetFront, TOP, type Row} from './noorlander-bellamystraat-builder';

type P3 = [number, number, number];
const v = (p: P2, y: number): P3 => [p[0], y, p[1]];
const COURT = 12.9, COURT_SLOPE = 2.8, PITCH = (TOP - EAVE) / SLOPE;

const KADE: P2 = [-41.52, 16.41], CORNER: P2 = [-45.83, 24.39], BEND: P2 = [-29.1, 33.42], W1: P2 = [-0.97, 22.48], M0: P2 = [-1.34, 21.57], M1: P2 = [23.33, 12.0], E0: P2 = [23.69, 12.95], E1: P2 = [29.26, 10.8];
/** The middle on the square: raised eaves from T[0] to T[3], the tall bay from T[1] to T[2]. */
const T = [7.85, 11.6, 14.83, 18.6], RISE = 0.75, BAY = 0.2;
const M = new Front(null as unknown as BuildingTools, M0, M1);

const blank = {gables: [], flush: [], big: [], small: [], pairs: [], doors: [], dormers: [], hoists: [], pipes: []};
const KADE_ROW: Row = {...blank, a: KADE, e: CORNER, flush: [[0, 9.1]], big: [1.4, 3.3, 6.15], hoists: [3.25], over: [-0.56, 0.55]};
const WEST: Row = {...blank, a: CORNER, e: BEND, gables: [9.8], flush: [[0, 7.9], [16.4, 19.1]], big: [2.15, 5.1, 7.0, 8.9, 10.75, 17.85], small: [13.0, 15.4], pairs: [7.05, 13.0, 15.4], dormers: [13.0, 15.2], hoists: [5.1], pipes: [3.75, 16.45], over: [0.55, 0.3]};
const BENDED: Row = {...blank, a: BEND, e: W1, gables: [7.9, 16.4, 20.6, 28.3], flush: [[0, 6]], big: [1.2, 4.1, 6.95, 8.9, 15.5, 17.4, 19.65, 21.55, 27.4, 29.2], small: [11.25, 13.7, 23.55, 25.6], pairs: [11.25, 13.7, 23.5, 25.55],
  dormers: [11.35, 13.65, 23.55, 25.6], hoists: [4.8], pipes: [5.75, 12.5, 18.5, 24.55], over: [0.3, 0]};
const LEFT: Row = {...blank, a: M0, e: M.at(T[0]), flush: [[0, 3.65]], big: [1.05, 2.95], small: [4.65, 6.9], pairs: [4.65, 6.9], dormers: [1.35, 4.85, 7.0], pipes: [5.75], over: [0, 0]};
const MID_L: Row = {...blank, a: M.at(T[0]), e: M.at(T[1]), flush: [[0, 4]], big: [1.05, 2.8], dormers: [2.8], pipes: [3.62], rise: RISE, over: [0, 0]};
const MID_R: Row = {...blank, a: M.at(T[2]), e: M.at(T[3]), flush: [[0, 4]], big: [1.0, 2.8], hoists: [1.05], pipes: [0.14], rise: RISE, over: [0, 0]};
const RIGHT: Row = {...blank, a: M.at(T[3]), e: M1, flush: [[4.2, 8]], big: [5.2, 6.85], small: [1.05, 3.25], pairs: [1.05, 3.25], dormers: [1.0, 3.2], hoists: [6.7], pipes: [2.15], over: [0, 0]};
const EAST: Row = {...blank, a: E0, e: E1, gables: [1.94], big: [0.95, 2.9], small: [4.9], pairs: [4.95], dormers: [4.95], over: [0, 0]};
/** Number 90: two plain fronts round the Van Effenstraat corner. */
const N90: P2[] = [[46.32, 4.21], [55.04, 0.85], [52.01, -6.9]];
const N90_ROWS: Row[] = [
  {...blank, a: N90[0], e: N90[1], flush: [[0, 10]], big: [1.5, 3.5, 6.4], hoists: [3.4], pipes: [0.35], over: [0, 0.55]},
  {...blank, a: N90[1], e: N90[2], flush: [[0, 9]], big: [2.6, 5.45, 7.35], pairs: [7.3], hoists: [5.3], pipes: [4.0], over: [0.55, 0]},
];

/** The tiles behind one front: `ends` are the ridge points at its two ends (a mitre at a corner, else straight back). */
function tiles(b: BuildingTools, r: Row, ends: [P2 | null, P2 | null]) {
  const rise = r.rise ?? 0, f = new Front(b, r.a, r.e), at = (t: number, d: number) => v(f.at(t, -d), slopeAt(d) + rise), depth = SLOPE - rise / PITCH, foot = (13.72 - EAVE) / PITCH;
  const edge = [0, ...r.gables.flatMap(g => [Math.max(0, g - HALF), Math.min(f.len, g + HALF)]), f.len], last = edge.length - 1;
  for (let k = 1; k <= last; k++) {
    const [p, q] = [edge[k - 1], edge[k]], d = k % 2 ? 0 : foot; if (q - p < 0.02) continue;
    roof(b, [at(p, d), at(q, d), k === last && ends[1] ? v(ends[1], TOP) : at(q, depth), k === 1 && ends[0] ? v(ends[0], TOP) : at(p, depth)], 'red');
  }
}

/** A brick sheet seen from both sides, for a wall between two roofs. */
function party(b: BuildingTools, a: P2, e: P2, ring: P2[]) {
  new Front(b, a, e).face(ring, [], 0, 'brick');
  const g = new Front(b, e, a); g.face(ring.map(([t, y]) => [g.len - t, y] as P2).reverse(), [], 0, 'brick');
}

/** A plain court wall with its windows; `slope`: tiles up to the flat roof, else it stands to the top. Returns its roof edge. */
function court(b: BuildingTools, p: P2, q: P2, slope: boolean, windows = true): P2[] {
  const f = new Front(b, p, q), L = f.len, top = slope ? COURT : TOP, n = windows && L > 3 ? Math.round(L / 2.9) : 0;
  const holes: Hole[] = Array.from({length: n}, (_, k) => ROWS.map(([y0, y1]) => ({t: (k + 0.5) * L / n, w: 1.1, y0, y1}))).flat();
  f.wall(rect(0, L, 0, top), holes, 'brick', 0, 0.2); holes.forEach(h => sash(f, h, 0, true));
  if (windows) f.box(0, L, top - 0.2, top + 0.02, 0, 0.12, 'stone');
  if (!slope) return [p, q];
  const back = [f.at(0, -COURT_SLOPE), f.at(L, -COURT_SLOPE)];
  roof(b, [v(p, COURT), v(q, COURT), v(back[1], TOP), v(back[0], TOP)], 'red');
  party(b, p, back[0], [[0, COURT], [COURT_SLOPE, COURT], [COURT_SLOPE, TOP]]);
  party(b, q, back[1], [[0, COURT], [COURT_SLOPE, COURT], [COURT_SLOPE, TOP]]);
  return back;
}

/** The tall middle bay and the hipped roof behind it. */
function middle(b: BuildingTools) {
  const a = M.at(T[1], BAY), e = M.at(T[2], BAY), f = new Front(b, a, e), L = f.len, c = L / 2, top = 15.1, base = EAVE + RISE;
  const wins: Hole[] = [...ROWS.slice(1), [13.35, 14.45] as P2].map(([y0, y1]) => ({t: c, w: 1.24, y0: Math.max(y0, 4.2), y1})), arch = round(c, 1.5, 0, 2.85), panel: Hole = {t: c, w: 1.9, y0: 4.1, y1: 14.7};
  // piers either side of a panel set back a little, the passage below
  f.wall(rect(0, L, 0, top), [panel, arch], 'brick', 0, 0.1); f.wall(outline(panel), wins, 'brick', -0.1, 0.2);
  for (const h of wins) sash(f, h, -0.1);
  // arched passage with its gate
  f.rim(outline(arch), -0.75, -0.1, 'brick', true); f.face(outline(arch), [], -0.75, 'green');
  for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) f.box(c + k * 1.3 - 0.025, c + k * 1.3 + 0.025, 0.1, 2.1, -0.75, -0.7, 'pink');
  f.box(c - 0.72, c + 0.72, 2.05, 2.15, -0.75, -0.68, 'pink');
  f.box(c - 0.75, c + 0.75, 0, 0.1, -0.75, 0, 'greyBrick');
  f.hood(arch, 'greyBrick', 0.24, 0.05);
  f.box(0.12, L - 0.12, 3.3, 3.42, 0, 0.12, 'stone'); f.box(0.2, L - 0.2, 3.42, 3.98, 0, 0.06, 'sandstone'); f.box(0.12, L - 0.12, 3.98, 4.1, 0, 0.14, 'stone');
  for (const [p, q] of [[0, c - 0.75], [c + 0.75, L]]) f.band(p, q, 0, 0.42, 0.05, 'greyBrick');
  // sides, up to the slope they stand in
  const d = (top - base) / PITCH + BAY;
  party(b, f.at(0, -d), f.at(0), [[d - BAY, 0], [d, 0], [d, top], [0, top], [d - BAY, base]]);
  party(b, f.at(L, -d), f.at(L), [[d - BAY, 0], [d, 0], [d, top], [0, top], [d - BAY, base]]);
  // eaves on small blocks
  f.box(-0.4, L + 0.4, top - 0.16, top + 0.12, -0.2, 0.42, 'stone'); f.dentils(0.05, L - 0.05, top - 0.36, top - 0.16, 0.36, 0.4, 0.3, 'stone');
  for (const s of [0, 1]) f.box(s ? L : -0.4, s ? L + 0.4 : 0, top - 0.16, top + 0.12, -d, -0.2, 'stone');
  // its hip, running back into the main slope
  const up = top + 0.12, h = L / 2 + 0.4, ry = up + h * PITCH, ridge = (ry - base) / PITCH + BAY, p = (t: number, y: number, o: number) => v(f.at(t, o), y);
  const [l0, r0, k] = [p(-0.4, up, 0.42), p(L + 0.4, up, 0.42), p(c, ry, 0.42 - h)], hit = (up - base) / PITCH + BAY;
  roof(b, [l0, r0, k], 'red'); roof(b, [l0, k, p(c, ry, -ridge), p(-0.4, up, -hit)], 'red'); roof(b, [r0, k, p(c, ry, -ridge), p(L + 0.4, up, -hit)], 'red');
  f.put(new ConeGeometry(0.13, 0.6, 6).translate(c, ry + 0.2, 0.42 - h), 'stone');
  // the big hipped roof over the raised part, with its chimney
  const g = new Front(b, M.at(T[0]), M.at(T[3])), W = g.len, dep = 4.4, peak = base + dep * PITCH, m = W / 2, q = (t: number, y: number, o: number) => v(g.at(t, o), y);
  const l = q(0, base, 0), r = q(W, base, 0), lb = q(0, base, -2 * dep), rb = q(W, base, -2 * dep), k0 = q(m - 0.6, peak, -dep), k1 = q(m + 0.6, peak, -dep);
  roof(b, [l, k0, lb], 'red'); roof(b, [r, k1, rb], 'red'); roof(b, [lb, rb, k1, k0], 'red');
  // front slope, open where the tall bay stands
  const u0 = T[1] - T[0], u1 = T[2] - T[0], cut = (top - base) / PITCH, on = (t: number, o: number) => q(t, base + o * PITCH, -o);
  roof(b, [k0, l, on(u0, 0), on(u0, cut)], 'red'); roof(b, [on(u0, cut), on(u1, cut), k1, k0], 'red'); roof(b, [k1, on(u1, cut), on(u1, 0), r], 'red');
  g.box(m + 0.1, m + 1.15, peak - 0.9, peak + 1.05, -dep - 0.35, -dep + 0.35, 'brick'); g.box(m + 0.03, m + 1.22, peak + 1.05, peak + 1.17, -dep - 0.42, -dep + 0.42, 'greyBrick');
  // step between the two eaves heights
  for (const t of [0, W]) party(b, g.at(t, -RISE / PITCH), g.at(t), [[0, base], [RISE / PITCH, EAVE], [RISE / PITCH, base]]);
}

export function buildNoorlanderHasebroek(b: BuildingTools) {
  const rows = [KADE_ROW, WEST, BENDED, LEFT, MID_L, MID_R, RIGHT, EAST];
  for (const r of [...rows, ...N90_ROWS]) {
    streetFront(b, r);
    const f = new Front(b, r.a, r.e); for (const t of r.pairs) f.patch(t - 0.95, t + 0.95, 0, 0.1, 0, 'brick'); // the wall's foot behind the doorsteps
  }
  middle(b);
  const back = (p: P2, q: P2, t: number): P2 => new Front(b, p, q).at(t < 0 ? new Front(b, p, q).len : t, -SLOPE);
  const [k0, k1, k2] = inset([KADE, CORNER, BEND, W1], SLOPE, [-36.53, 19.1], M0);
  tiles(b, KADE_ROW, [k0, k1]); tiles(b, WEST, [k1, k2]); tiles(b, BENDED, [k2, null]); tiles(b, LEFT, [null, null]); tiles(b, RIGHT, [null, null]); tiles(b, EAST, [null, null]);
  // the row steps back a metre and forward again: brick returns, and the ends of the slopes above them
  const step = (p: P2, q: P2, front: boolean) => {
    const f = new Front(b, p, q), s = f.len; f.face(rect(0, s, 0, EAVE), [], 0, 'brick'); f.band(0, s, 0, 0.42, 0.05, 'greyBrick');
    const deep = f.at(front ? SLOPE + s : -SLOPE), prof: P2[] = [[0, EAVE], [s, EAVE], [SLOPE + s, TOP], [SLOPE, TOP]];
    if (front) party(b, p, deep, prof); else { const L = SLOPE + s; party(b, deep, q, prof.map(([t, y]) => [L - t, y] as P2).reverse()); }
  };
  step(W1, M0, true); step(M1, E0, false);

  const line: [P2, boolean][] = [[[25.67, 1.52], true], [[20.15, 3.65], false], [[19.9, 2.88], true], [[14.42, 5.0], true], [[0.54, 10.38], true], [[-4.95, 12.5], false], [[-4.54, 13.55], true], [[-10.2, 15.74], false], [[-10.33, 15.39], false],
    [[-13.76, 16.73], false], [[-14.49, 14.86], false], [[-18.11, 16.27], false], [[-22.42, 17.95], false], [[-23.03, 22.17], false], [[-26.7, 23.6], false], [[-27.96, 24.2], false], [[-29.38, 23.43], true], [[-33.57, 21.17], false], [[-34.84, 21.55], false],
    [[-37.03, 20.01], false], [[-36.53, 19.1], false], [KADE, false]];
  const yard = line.slice(1).flatMap(([q], i) => i === line.length - 2 ? [] : court(b, line[i][0], q, line[i][1]));
  const top = [k0, k1, k2, back(BEND, W1, -1), back(M0, M1, 0), back(M0, M1, -1), back(E0, E1, 0), back(E0, E1, -1)], g = new Front(b, [0, 0], [1, 0]);
  g.put(flat([...top, ...yard]), 'slate');
  // party walls: to the kade row, and to number 98
  const profile = (p: P2, q: P2, front: boolean, inner: number, low: number) => { const f = new Front(b, p, q), L = f.len; f.face(front ? [[0, 0], [L, 0], [L, low], [L - inner, TOP], [SLOPE, TOP], [0, EAVE]] : [[0, 0], [L, 0], [L, EAVE], [L - SLOPE, TOP], [inner, TOP], [0, low]], [], 0, 'brick'); };
  profile([-36.53, 19.1], KADE, false, 0.01, TOP - 0.01); profile(E1, [25.67, 1.52], true, COURT_SLOPE, COURT);

  // number 90
  const [c0, c1, c2] = inset(N90, SLOPE, [44.26, -1.14], [44.77, -4.07]);
  tiles(b, N90_ROWS[0], [c0, c1]); tiles(b, N90_ROWS[1], [c1, c2]);
  const rest: P2[] = [[52.01, -6.9], [44.77, -4.07], [44.45, -3.34], [45.16, -1.49], [44.26, -1.14], [46.32, 4.21]];
  g.put(flat([c0, c1, c2, ...rest.slice(1, 5)]), 'slate');
  profile(rest[0], rest[1], true, 0.01, TOP - 0.01); profile(rest[4], rest[5], false, 0.01, TOP - 0.01);
  court(b, rest[1], rest[2], false); court(b, rest[2], rest[3], false); court(b, rest[3], rest[4], false);
}
