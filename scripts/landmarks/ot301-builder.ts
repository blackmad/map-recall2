/**
 * Overtoom 295-303 (BAG 0363100012138646): the seven-storey block of flats of the sixties over glazed shops, the narrow banded house of
 * 1896 that is the way in to OT301, and the left half of the house beside it. Outline BAG, heights 3DBAG (flats 21.3 m, house 14.4 m,
 * its neighbour 13.0 m, rear 10.4 m, roof room 24.3 m).
 *
 * Fronts measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0): recording_2025-07-31_07-49-05_00151 and _00154 (Overtoom),
 * TMX7316010203-002921_pano_0006_000330 and recording_2025-07-31_06-59-14_01560/_01562 (east end), TMX7316060226-000477_pano_0001_001024
 * (west end over the houses). The court side can't be seen from any street: it repeats the front's windows.
 *
 * Native metres: x from the viewer's left along the Overtoom, z towards the street.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

const E = -19.14, S = 10.35, N = -5.8, TALL = 21.2, HOUSE = 14.3, SIDE = 13.0, REAR = 10.4;
const hole = (t0: number, t1: number, y0: number, y1: number, rise = 0): Hole => ({t: (t0 + t1) / 2, w: t1 - t0, y0, y1, rise});
/** Sill heights of the six floors of flats. */
const FLOORS = [0, 1, 2, 3, 4, 5].map(k => 4.42 + 2.815 * k);

export function buildOt301(b: BuildingTools) {
  const flat = (pts: P2[], y: number, c: Col) => roof(b, pts.map(([x, z]) => [x, y, z]), c);

  /** A picture window: one large light, a narrow one beside it (`left`: on the viewer's left) and low lights under both. */
  const picture = (f: Front, h: Hole, left: boolean) => {
    const z = -0.14, t0 = h.t - h.w / 2, t1 = h.t + h.w / 2, m = left ? t0 + 0.52 : t1 - 0.52;
    f.glaze(h, {frame: 'frame', depth: 0.14, lights: 1, transoms: [h.y0 + 0.46], bar: 0.09});
    f.box(m - 0.05, m + 0.05, h.y0, h.y1, z, z + 0.09, 'frame');
    f.surround(h, 'frame', 0.07, 0.055); f.box(t0 - 0.09, t1 + 0.09, h.y0 - 0.07, h.y0, 0, 0.09, 'frame');
  };
  /** Zinc edge along a flat roof. */
  const zinc = (f: Front, y: number) => f.run([[0, y - 0.24], [0.09, y - 0.24], [0.09, y], [0, y]], 0, f.len, 'copper');

  // --- flats: Overtoom front ---------------------------------------------------------------------------------------------------------------
  const front = new Front(b, [E, S], [0, S]), W = -E;
  const wins = [[0.82, 2.96], [5.22, 7.38], [8.88, 11.04], [12.55, 14.71], [16.2, 18.36]], TOP = 3.36, SILL = 0.62;
  const upper = FLOORS.flatMap(y => wins.map(([a, c]) => hole(a, c, y, y + 2.0)));
  const shops = {left: hole(0.12, 7.75, SILL, TOP), entry: hole(7.9, 11.0, 0.12, TOP), right: hole(11.15, 15.2, SILL, TOP), door: hole(15.2, 16.5, 0.12, TOP), end: hole(16.5, 18.42, SILL, TOP)};
  front.wall(rect(0, W, 3.5, TALL), upper, 'brick');
  upper.forEach((h, i) => picture(front, h, i % 5 !== 0));
  // shop storey: one white frame of glass on a low stone plinth, brick only at its right-hand end
  front.wall(rect(0, 18.5, 0, 3.5), Object.values(shops), 'frame', 0, 0.16); front.wall(rect(18.5, W, 0, 3.5), [], 'brick');
  for (const [h, n] of [[shops.left, 2], [shops.right, 1], [shops.end, 1]] as const) { front.glaze(h, {frame: 'frame', depth: 0.16, lights: n, transoms: [2.84], bar: 0.08}); front.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.05, 0, SILL - 0.04, 0, 0.05, 'concrete'); }
  front.box(-0.02, 18.5, 3.42, 3.58, 0, 0.12, 'frame');
  front.glaze(shops.door, {frame: 'frame', depth: 0.16, lights: 1, transoms: [2.7], bar: 0.14});
  // recessed entrance of the flats: letter-box panel, glazed double doors, side light
  { const z = -0.9, h = shops.entry, a = h.t - h.w / 2, c = h.t + h.w / 2;
    for (const [t, s] of [[a, 1], [c, -1]] as const) { const q: [number, number, number][] = [[t, 0.12, z], [t, 0.12, -0.15], [t, TOP, -0.15], [t, TOP, z]]; if (s > 0) q.reverse(); front.quad(q[0], q[1], q[2], q[3], 'frame'); }
    front.quad([a, 0.15, -0.02], [c, 0.15, -0.02], [c, 0.15, z], [a, 0.15, z], 'concrete'); front.quad([a, TOP, z], [c, TOP, z], [c, TOP, -0.15], [a, TOP, -0.15], 'frame');
    front.patch(a, c, 0.12, TOP, z, 'glass');
    front.box(a, a + 0.85, 0.12, 1.75, z, z + 0.08, 'frame'); front.box(a + 0.2, a + 0.65, 1.3, 1.4, z + 0.08, z + 0.11, 'paintBlack');
    for (const t of [a + 0.88, a + 1.68, a + 2.42, c - 0.05]) front.box(t - 0.06, t + 0.06, 0.12, TOP, z, z + 0.1, 'frame');
    for (const y of [0.2, 2.6]) front.box(a, c, y - 0.07, y + 0.07, z, z + 0.09, 'frame');
  }
  zinc(front, TALL);

  // --- flats: beige end walls, each with a slot between two slabs -------------------------------------------------------------------------------
  const D = S - N, G0 = 7.3, G1 = 8.9, IN = 1.2;
  /** `t` as seen on the east end: from the court (0) to the street (D); `m` mirrors it for the west end. */
  const end = (f: Front, m: boolean, y0: number) => {
    const T = (t: number) => (m ? D - t : t), span = (a: number, c: number): P2 => (m ? [T(c), T(a)] : [a, c]);
    const slits = FLOORS.filter(y => y > y0).flatMap(y => [5.5, 10.9].map(t => hole(T(t) - 0.12, T(t) + 0.12, y + 1.0, y + 1.42)));
    const low = m ? [] : [hole(11.2, 12.3, 5.0, 6.05), hole(11.25, 12.35, 0.1, 2.65), hole(14.75, D - 0.12, SILL, TOP)];
    const holes = [...slits, ...low];
    for (const [a, c] of [span(0, G0), span(G1, D)]) f.wall(rect(a, c, y0, TALL), holes.filter(h => h.t > a && h.t < c), 'ochre', 0, 0.14);
    slits.forEach(h => f.patch(h.t - 0.12, h.t + 0.12, h.y0, h.y1, -0.14, 'glass'));
    if (!m) {
      f.glaze(low[0], {frame: 'frame', depth: 0.14, lights: 1, bar: 0.1}); f.glaze(low[1], {frame: 'frame', depth: 0.14, lights: 1, transoms: [2.2], bar: 0.12});
      f.glaze(low[2], {frame: 'frame', depth: 0.14, lights: 1, transoms: [2.84], bar: 0.08}); f.surround(low[2], 'frame', 0.1, 0.05); f.box(14.65, D, 0, SILL - 0.04, 0, 0.05, 'concrete'); f.box(14.6, D + 0.02, 3.42, 3.58, 0, 0.12, 'frame');
      f.box(14.35, 14.45, 0, TALL - 0.3, 0, 0.1, 'greyBrick');
    }
    // the slot: dark brick cheeks, a small window for every floor at its back
    const [g0, g1] = span(G0, G1), wall = FLOORS.filter(y => y > y0).map(y => hole(g0 + 0.4, g0 + 1.1, y + 0.6, y + 1.5));
    const back = [...wall, ...(m ? [] : [hole(g0 + 0.12, g1 - 0.12, 0.1, 2.75)])];
    f.wall(rect(g0, g1, y0, TALL), back, 'brick', -IN, 0.14); wall.forEach(h => f.glaze(h, {frame: 'frame', depth: 0.14, lights: 1, bar: 0.1}, -IN));
    if (!m) f.glaze(back.at(-1)!, {frame: 'frame', depth: 0.14, lights: 2, transoms: [2.2], bar: 0.09}, -IN);
    f.quad([g0, y0, 0], [g0, y0, -IN], [g0, TALL, -IN], [g0, TALL, 0], 'brick'); f.quad([g1, y0, -IN], [g1, y0, 0], [g1, TALL, 0], [g1, TALL, -IN], 'brick');
    for (const [a, c] of [span(0, G0), span(G1, D)]) f.run([[0, TALL - 0.24], [0.09, TALL - 0.24], [0.09, TALL], [0, TALL]], a, c, 'copper');
  };
  const east = new Front(b, [E, N], [E, S]), west = new Front(b, [0, S], [0, N]);
  end(east, false, 0); end(west, true, HOUSE);
  // the west end below the house's roof only shows behind it
  new Front(b, [0, -1.0], [0, N]).wall(rect(0, -1.0 - N, 0, HOUSE), [], 'ochre');
  // canopy over the way in to the flats, with its name along the edge
  east.box(4.9, 10.1, 3.42, 4.02, 0, 1.35, 'concrete'); strokeLetters(east, 'EENDRACHT ANSLO', 7.5, 3.72, 1.38, 0.3, 'paintBlack', 4.3, 0.09);

  // --- flats: court side and roof
  const court = new Front(b, [0, N], [E, N]), back = [0, ...FLOORS.map((_, i) => i + 1)].flatMap(i => wins.map(([a, c]) => (i ? hole(a, c, FLOORS[i - 1], FLOORS[i - 1] + 2.0) : hole(a, c, 0.9, 2.9))));
  court.wall(rect(0, W, 0, TALL), back, 'brick'); back.forEach(h => picture(court, h, true)); zinc(court, TALL);
  const zs = N + G0, ze = N + G1; // the slots are left out of the roof
  flat([[E, ze], [0, ze], [0, S], [E, S]], TALL, 'slate'); flat([[E + IN, zs], [-IN, zs], [-IN, ze], [E + IN, ze]], TALL, 'slate'); flat([[E, N], [0, N], [0, zs], [E, zs]], TALL, 'slate');
  // roof room with the lift, and the telephone masts seen over the front
  const room: P2[] = [[-11.7, 4.85], [-7.7, 4.85], [-7.7, -4.25], [-11.7, -4.25]];
  room.forEach((p, i) => { const f = new Front(b, p, room[(i + 1) % 4]); f.wall(rect(0, f.len, TALL, 24.25), [], 'greyBrick'); f.run([[0, 24.05], [0.08, 24.05], [0.08, 24.25], [0, 24.25]], 0, f.len, 'copper'); });
  flat(room, 24.25, 'slate');
  const mast = new Front(b, [-11.0, 4.0], [-8.4, 4.0]);
  for (const [t, y] of [[0.3, 25.9], [1.3, 26.4], [2.2, 26.0]]) { mast.box(t - 0.05, t + 0.05, 24.25, y, -0.05, 0.05, 'greyBrick'); mast.prism(rect(t - 0.17, t + 0.17, y - 1.2, y), 0.05, 0.2, 'stone'); }

  // --- the banded house, Overtoom 301 --------------------------------------------------------------------------------------------------------------
  const L = 5.83, house = new Front(b, [0, S], [L, S + 0.08]), cs = [1.02, 2.83, 4.6], rows: [number, number][] = [[4.92, 7.25], [8.4, 10.72], [11.72, 13.45]];
  const arched = rows.flatMap(([y0, y1]) => cs.map(t => hole(t - 0.62, t + 0.62, y0, y1, 0.2)));
  const porch = hole(2.75, 4.35, 0.1, 3.75), slots = [1.2, 1.75].map(t => hole(t - 0.13, t + 0.13, 3.05, 3.75));
  house.wall(rect(0, L, 3.9, HOUSE), arched, 'greyBrick', 0, 0.16);
  for (const h of arched) {
    house.glaze(h, {frame: 'frame', depth: 0.16, lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.66], bar: 0.1});
    house.hood(h, 'bronze', 0.3, 0.055, 0.02);
    house.keystone(h, 'stone', 0.17, -0.02, 0.4, 0.1);
    for (const s of [-1, 1]) { const t = h.t + s * (h.w / 2 + 0.06), k = s * 0.13; house.slab([[t - 0.08, h.y1 - 0.24], [t + 0.08, h.y1 - 0.24], [t + 0.08 + k, h.y1 + 0.2], [t - 0.08 + k, h.y1 + 0.2]], 0, 0.1, 'stone'); }
  }
  // white courses at sill, transom and spring height run from window to window
  rows.forEach(([y0, y1], i) => {
    if (i) house.box(0, L, y0 - 0.14, y0, 0, 0.09, 'stone');
    const edges = [0, ...cs.flatMap(t => [t - 0.62, t + 0.62]), L];
    for (const y of [y0 + (y1 - y0) * 0.6, y1 - 0.34]) for (let k = 0; k < edges.length; k += 2) house.box(edges[k], edges[k + 1], y, y + 0.13, 0, 0.05, 'stone');
  });
  house.run([[0, HOUSE - 0.34], [0.12, HOUSE - 0.3], [0.12, HOUSE - 0.12], [0.2, HOUSE - 0.08], [0.2, HOUSE], [0, HOUSE]], 0, L, 'stone');
  // white render over a granite ground floor with the open porch under its big number
  house.box(0, L, 3.86, 4.92, 0, 0.12, 'stone');
  house.wall(rect(0, L, 0, 3.9), [porch, ...slots], 'concrete', 0, 0.2); slots.forEach(h => house.patch(h.t - 0.13, h.t + 0.13, h.y0, h.y1, -0.2, 'glass'));
  for (const y of [0.65, 1.3, 1.95, 2.6, 3.25]) for (const [a, c] of [[0, 2.7], [4.4, L]]) if (y < 3 || a > 3) house.box(a, c, y, y + 0.05, 0, 0.035, 'slate');
  { const z = -1.5, a = 2.75, c = 4.35;
    house.quad([a, 0.1, 0], [a, 0.1, z], [a, 3.75, z], [a, 3.75, 0], 'concrete'); house.quad([c, 0.1, z], [c, 0.1, 0], [c, 3.75, 0], [c, 3.75, z], 'concrete');
    house.quad([a, 0.1, 0], [c, 0.1, 0], [c, 0.1, z], [a, 0.1, z], 'concrete'); house.quad([a, 3.75, z], [c, 3.75, z], [c, 3.75, 0], [a, 3.75, 0], 'concrete');
    house.patch(a, c, 0.1, 3.75, z, 'paintBlack');
    for (const s of [0, 1]) { house.box(a + 0.08 + s * 0.74, a + 0.78 + s * 0.74, 0.12, 2.45, z, z + 0.08, 'blue'); house.box(a + 0.2 + s * 0.74, a + 0.66 + s * 0.74, 1.2, 2.25, z + 0.08, z + 0.14, 'stone'); }
    // 301 on a black board across the head of the porch
    house.prism(rect(a, c, 2.6, 3.75), -0.3, -0.22, 'paintBlack');
    const seg = (x: number, bars: [number, number, number, number][]) => bars.forEach(([p, q, r, s]) => house.box(x + p, x + r, 2.75 + q, 2.75 + s, -0.22, -0.17, 'stone'));
    seg(a + 0.2, [[0, 0.7, 0.4, 0.84], [0, 0, 0.4, 0.14], [0.08, 0.35, 0.4, 0.49], [0.26, 0.14, 0.4, 0.35], [0.26, 0.49, 0.4, 0.7]]);
    seg(a + 0.7, [[0, 0.7, 0.4, 0.84], [0, 0, 0.4, 0.14], [0, 0.14, 0.14, 0.7], [0.26, 0.14, 0.4, 0.7]]); seg(a + 1.2, [[0.1, 0, 0.24, 0.84], [0, 0.6, 0.1, 0.74]]);
  }
  // framed programme board beside the porch
  house.box(0.85, 2.05, 1.45, 2.65, 0, 0.1, 'copper'); house.box(0.93, 1.97, 1.53, 2.57, 0.1, 0.15, 'stone');
  flat([[0, -1.0], [L, -1.0], [L, S], [0, S]], HOUSE, 'slate');
  // its flank over the lower neighbour, and its court side
  new Front(b, [L, S + 0.08], [L, -1.0]).wall(rect(0, S + 1.08, SIDE, HOUSE), [], 'greyBrick');
  const hb = new Front(b, [L, -1.0], [0, -1.0]), hw = [0.3, 3.5, 6.8, 10.1].flatMap(y => [1.6, 4.2].map(t => hole(t - 0.6, t + 0.6, y + 1.0, y + 3.0)));
  hb.wall(rect(0, L, 0, HOUSE), hw, 'greyBrick', 0, 0.14); hw.forEach(h => hb.glaze(h, {frame: 'frame', depth: 0.14, transoms: [h.y0 + 1.3], bar: 0.09}));

  // --- the brown house beside it, over a black shopfront ------------------------------------------------------------------------------------------
  const R = 10.46, M = R - L, side = new Front(b, [L, S + 0.08], [R, S + 0.15]), ct = [0.84, 2.37, 3.9];
  const srows: [number, number][] = [[4.5, 6.42], [7.55, 9.42], [10.35, 11.8]], sash = srows.flatMap(([y0, y1]) => ct.map(t => hole(t - 0.5, t + 0.5, y0, y1)));
  side.wall(rect(0, M, 3.95, SIDE), sash, 'red', 0, 0.16);
  for (const h of sash) {
    side.glaze(h, {frame: 'frame', depth: 0.16, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.52], bar: 0.09});
    side.splayed(h, 'bronze', 0.26, 0.055, 0, 0.24); side.keystone(h, 'stone', 0.17, 0, 0.3, 0.08); side.box(h.t - 0.58, h.t + 0.58, h.y0 - 0.1, h.y0, 0, 0.08, 'stone');
  }
  for (const y of [7.0, 9.95]) for (const t of [0.12, 1.6, 3.14, 4.5]) { side.box(t - 0.035, t + 0.035, y - 0.3, y + 0.3, 0, 0.06, 'paintBlack'); side.box(t - 0.12, t + 0.12, y - 0.03, y + 0.03, 0, 0.06, 'paintBlack'); }
  side.run([[0, 12.05], [0.1, 12.05], [0.12, 12.5], [0.4, 12.62], [0.46, 12.8], [0.46, SIDE], [0, SIDE]], 0, M, 'stone');
  for (const t of [0.12, ...ct.slice(0, 2).map(v => v + 0.77), M - 0.12]) side.box(t - 0.1, t + 0.1, 12.02, 12.6, 0, 0.36, 'stone');
  // shop: panelled door, big window on a plinth, second door, between black pilasters
  const sh = [hole(0.35, 1.05, 0.12, 3.05), hole(1.3, 3.15, 0.75, 3.05), hole(3.35, 4.2, 0.12, 3.05)];
  side.wall(rect(0, M, 0, 3.95), sh, 'paintBlack', 0, 0.18);
  side.glaze(sh[0], {frame: 'paintBlack', depth: 0.18, lights: 1, bar: 0.12}); side.box(0.45, 0.95, 0.2, 2.45, -0.18, -0.08, 'paintBlack');
  side.glaze(sh[1], {frame: 'paintBlack', depth: 0.18, lights: 1, bar: 0.07}); side.glaze(sh[2], {frame: 'paintBlack', depth: 0.18, lights: 1, transoms: [2.5], bar: 0.1});
  for (const t of [0.17, 1.18, 3.25, M - 0.2]) { side.box(t - 0.1, t + 0.1, 0.45, 3.2, 0, 0.09, 'paintBlack'); side.box(t - 0.12, t + 0.12, 0, 0.45, 0, 0.12, 'concrete'); }
  side.box(0, M, 3.2, 3.75, 0, 0.12, 'paintBlack'); side.run([[0, 3.75], [0.14, 3.75], [0.34, 3.95], [0.34, 4.03], [0, 4.08]], 0, M, 'paintBlack');
  strokeLetters(side, 'hausing', 2.3, 3.52, 0.15, 0.36, 'stone', 1.5, 0.11);
  flat([[L, -2.42], [R, -2.42], [R, S], [L, S]], SIDE, 'slate');
  // party wall over the next house, court side and the lower rear room
  new Front(b, [R, S + 0.15], [R, -2.42]).wall(rect(0, S + 2.57, 0, SIDE), [], 'red');
  new Front(b, [L, -2.42], [L, -1.0]).wall(rect(0, 1.42, 0, SIDE), [], 'red');
  const sb = new Front(b, [R, -2.42], [L, -2.42]), sw = [hole(3.45, 4.35, 0.9, 2.8), ...[4.4, 7.5].map(y => hole(3.45, 4.35, y, y + 1.9)), ...[1.0, 3.3].map(t => hole(t - 0.5, t + 0.5, 10.75, 12.2))];
  sb.wall(rect(0, M, 0, SIDE), sw, 'red', 0, 0.14); sw.forEach(h => sb.glaze(h, {frame: 'frame', depth: 0.14, lights: 1, transoms: [(h.y0 + h.y1) / 2], bar: 0.09}));
  const X = 7.29, ZB = -4.78, rear: P2[] = [[R, -2.42], [R, ZB], [X, ZB], [X, -2.42]];
  rear.slice(0, 3).forEach((p, i) => { const f = new Front(b, p, rear[i + 1]), hs = i === 1 ? [0.9, 4.2, 7.4].map(y => hole(0.8, 2.3, y, y + 1.9)) : []; f.wall(rect(0, f.len, 0, REAR), hs, 'red', 0, 0.14); hs.forEach(h => f.glaze(h, {frame: 'frame', depth: 0.14, transoms: [h.y0 + 1.2], bar: 0.09})); });
  flat(rear, REAR, 'slate');
}
