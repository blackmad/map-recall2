import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, planarPolygon, type Surface} from './worship-shell';
import {Front, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './sportstraat-gratama-oost-footprints.json';

/**
 * H.A.G.A. complex, Olympiaweg and Sportstraat east (J. Gratama, 1925; gemeentelijk monument 222149, twenty BAG panden).
 *
 * Olympiaweg: five storeys of brown brick over a ground storey painted near-black under a white lintel, red stair lights between white
 * cubes, a gate building with a round arch, a sculpted keystone and stacked white bays over the Simsonstraat; at the Turnerstraat a canted
 * corner over a shop with a brick balcony. Simsonstraat and Sportstraat: three storeys, the top one of dark purple brick with thin yellow
 * courses under white eaves and a red pantile roof, each house door in a black flared surround under a stepped white canopy, a red fluted
 * strip with two stair lights over it. Where the two streets meet, a taller block stands back over a low brick prow with swept-up sides.
 *
 * Outline, roofs and court walls: 3DBAG LoD2.2 of the panden (sportstraat-gratama-oost-footprints.json, native metres x east, z south). The
 * gate building is drawn whole: its scan has a roof sheet falling through the passage. Fronts read from Gemeente Amsterdam panoramas (CC BY
 * 4.0), places and heights by casting each bearing onto the outline: TMX7316010203-002460_pano_0003_000882, _885, _888 and
 * TMX7316010203-002459_pano_0003_000309 (Olympiaweg, 2022), _895, _897, _898 (Simsonstraat), _920, _922, _924 (corner), _929, _937, _939
 * (Sportstraat), TMX7316010203-001707_pano_0000_000460, _462, _464, _891 (Turnerstraat corner, 2020), b_20241217_0841_Track66_Sphere_00029.
 * The court sides have no public view: plain windows, inferred.
 */
type Src = {surfaces: Surface[]; surfacePand: number[]; nativeRing: number[][]};
type P3 = [number, number, number];
const src = source as unknown as Src;

const C = {brick: 'brick', black: 'greyBrick', purple: 'pink', yellow: 'ochre', white: 'stone', frame: 'frame', door: 'bronze', red: 'gold', tile: 'red', flat: 'slate', grey: 'concrete', dark: 'dark'} as const satisfies Record<string, Col>;

// street lines, viewer's left to right
const OA: P2 = [-5.56, 92.17], OE: P2 = [46.646, 13.03];
const TA: P2 = [-30.2, 75.3], TE: P2 = [-14.8, 86.3], UA: P2 = [-15.347, 86.98], UE: P2 = [-7.4, 92.6];
const SA: P2 = [42.768, 6.51], SE: P2 = [16.3, -11.0], WA: P2 = [14.0, -10.6], WE: P2 = [-36.4, 58.6];
const GA: P2 = [47.259, 10.871], GE: P2 = [55.704, -1.997], IA: P2 = [49.898, -4.359], IE: P2 = [42.768, 6.51];
const LINES: [P2, P2][] = [[OA, OE], [TA, TE], [UA, UE], [UE, [-5.5, 92.2]], [[-5.5, 92.2], [-5.2, 91.7]], [[40.43, 4.97], SE], [SE, [15.1, -10.8]], [[15.1, -10.8], WA], [WA, WE], [[11.7, -7.4], [15.75, -7.3]], [[15.85, -6.7], [20.3, -8.3]]];

function off(p: number[], a: P2, q: P2) {
  const dx = q[0] - a[0], dz = q[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p[0] - a[0] - k * dx, p[2] - a[1] - k * dz);
}
const onLine = (s: Surface) => LINES.some(([a, q]) => s.rings[0].every(p => off(p, a, q) < 0.3));

/** Storey rows: Olympiaweg and its corner; the inner streets; the Turnerstraat side; the gate. */
const OUT: [number, number][] = [[4.0, 5.45], [7.0, 8.5], [9.95, 11.45]], INNER = {ground: [1.12, 2.65], first: [3.95, 5.55], top: [7.1, 8.5]} as const;
const TURN: [number, number][] = [[3.8, 5.35], [6.6, 8.15]], GATE: [number, number][] = [[5.6, 6.6], [8.6, 9.6], [11.6, 12.6]];
const LINTEL: [number, number] = [2.6, 2.84], EAVE = 9.0, PURPLE = 6.86;

type Sash = 'two' | 'three' | 'four' | 'panes' | 'slats' | 'small';
/** A white wooden window set in its opening: `three` has narrow side lights, `panes` a grid, `slats` the leaded bars of the top storey. */
function sash(f: Front, h: Hole, kind: Sash, sill = true, o = 0) {
  const d = 0.15, a = h.t - h.w / 2, c = h.t + h.w / 2, z = o - d + 0.065, head = h.y1 - (h.y1 - h.y0) * 0.27;
  const v = (t: number, w: number, y0 = h.y0 + 0.08, y1 = h.y1 - 0.08) => f.patch(t - w / 2, t + w / 2, y0, y1, z + 0.005, C.frame), l = (y: number, w = 0.05) => f.patch(a + 0.08, c - 0.08, y - w / 2, y + w / 2, z + 0.01, C.frame);
  f.glaze(h, {frame: C.frame, depth: d, lights: 1, bar: kind === 'small' ? 0.08 : 0.11}, o);
  if (kind === 'two') { v(h.t, 0.11); l(head, 0.07); }
  if (kind === 'three') { for (const s of [-1, 1]) { v(h.t + s * h.w * 0.32, 0.12); v(h.t + s * h.w * 0.11, 0.05); } l(head, 0.07); }
  if (kind === 'four') { v(h.t, 0.1); for (const s of [-1, 1]) v(h.t + s * h.w * 0.25, 0.08); l(head, 0.07); }
  if (kind === 'panes') { v(h.t, 0.06); for (let k = 1; k < 4; k++) l(h.y0 + (h.y1 - h.y0) * k / 4); }
  if (kind === 'slats') { v(h.t, 0.11); for (let k = 1; k < 4; k++) l(h.y0 + (h.y1 - h.y0) * k / 4, 0.04); }
  if (kind === 'small') { v(h.t, 0.05); for (let k = 1; k < 3; k++) l(h.y0 + (h.y1 - h.y0) * k / 3, 0.045); }
  if (sill) f.box(a - 0.06, c + 0.06, h.y0 - 0.1, h.y0, o, o + 0.1, C.black);
}
/** The four upright red bricks over a window. */
const teeth = (f: Front, t: number, y: number, o = 0) => { for (let k = 0; k < 4; k++) f.patch(t - 0.24 + k * 0.14, t - 0.18 + k * 0.14, y + 0.14, y + 0.34, o + 0.05, C.red); };
/** A red panelled door in its white frame. */
function door(f: Front, h: Hole) {
  const d = 0.22, a = h.t - h.w / 2, c = h.t + h.w / 2;
  f.face(rect(a, c, h.y0, h.y1), [], -d, C.door); f.surround(h, C.white, 0.1, 0.05);
  for (const s of [-1, 0, 1]) f.box(h.t + s * h.w * 0.27 - 0.1, h.t + s * h.w * 0.27 + 0.1, h.y1 - 0.75, h.y1 - 0.2, -d, -d + 0.05, 'glass');
  for (const s of [-1, 1]) f.box(h.t + s * h.w * 0.17 - 0.03, h.t + s * h.w * 0.17 + 0.03, h.y0 + 0.2, h.y1 - 0.85, -d, -d + 0.06, C.red);
}
/** The hole a stair light needs in the wall and in every strip on it: 5 cm wider than its opening, so that only the red reveal shows. */
const lightHole = (t: number, y0: number, y1: number, w = 0.62): Hole => ({t, w: w - 0.08, y0: y0 + 0.04, y1: y1 - 0.04});
/** Glass 9 cm behind the wall in its `lightHole`, in a red frame standing on a wall or strip at depth `o`. */
function stairLight(f: Front, t: number, y0: number, y1: number, o: number, w = 0.62) {
  const h: Hole = {t, w: w - 0.18, y0: y0 + 0.09, y1: y1 - 0.09}, n = outline(h), a = h.t - h.w / 2, c = h.t + h.w / 2, z = -0.09;
  f.slab(rect(t - w / 2, t + w / 2, y0, y1), o, o + 0.13, C.red, [n]); f.rim(n, z, o, C.red, true); f.patch(a, c, h.y0, h.y1, z, 'glass');
  f.patch(t - 0.03, t + 0.03, h.y0, h.y1, z + 0.05, C.frame); for (let k = 1; k < 3; k++) { const y = y0 + (y1 - y0) * k / 3; f.patch(a, c, y - 0.025, y + 0.025, z + 0.055, C.frame); }
}
/** The red fluted timber strip that ties the stair lights together, open at the `lights`. */
function flutes(f: Front, t: number, y0: number, y1: number, o: number, w = 0.62, lights: Hole[] = []) {
  f.slab(rect(t - w / 2, t + w / 2, y0, y1), o, o + 0.06, C.red, lights.map(h => outline(h)));
  const e = [y0, ...lights.flatMap(h => [h.y0 - 0.04, h.y1 + 0.04]), y1];
  for (let i = 0; i < e.length; i += 2) if (e[i + 1] - e[i] > 0.02) for (const s of [-1, 0, 1]) f.patch(t + s * w * 0.27 - 0.03, t + s * w * 0.27 + 0.03, e[i], e[i + 1], o + 0.1, C.yellow);
}
/** White attic hatch with its dark diamond. */
function hatch(f: Front, t: number, y0: number, w = 0.82) {
  f.box(t - w / 2, t + w / 2, y0, y0 + w, 0, 0.07, C.white); const y = y0 + w / 2, r = w * 0.3;
  f.slab([[t, y - r], [t + r, y], [t, y + r], [t - r, y]], 0.07, 0.12, C.dark); f.patch(t - r, t + r, y - 0.025, y + 0.025, 0.17, C.white); f.patch(t - 0.025, t + 0.025, y - r, y + r, 0.175, C.white);
}
const pipe = (f: Front, t: number, top: number, o = 0) => f.box(t - 0.055, t + 0.055, 0, top, o + 0.05, o + 0.16, C.grey);

/** Wall split at `y`: `low` colour under it. */
function twoTone(f: Front, t0: number, t1: number, y: number, top: number, holes: Hole[], low: Col, high: Col) {
  f.wall(rect(t0, t1, 0, y), holes.filter(h => h.y1 <= y), low, 0, 0.25); f.wall(rect(t0, t1, y, top), holes.filter(h => h.y0 >= y), high, 0, 0.2);
}

/** A white bay with canted ends over several storeys; `l` and `r` say which ends slant back to the wall. */
function bay(b: BuildingTools, f: Front, t0: number, t1: number, rows: [number, number][], y0: number, y1: number, l: boolean, r: boolean, out = 0.55) {
  const c = 0.42, p: P2[] = [[t0, 0], [l ? t0 + c : t0, out], [r ? t1 - c : t1, out], [t1, 0]];
  p.slice(1).forEach((q, i) => {
    const a = p[i], g = new Front(b, f.at(a[0], a[1]), f.at(q[0], q[1])), w = g.len, holes = rows.map(([u, v]): Hole => ({t: w / 2, w: w - 0.06, y0: u, y1: v}));
    const straight = i !== 1 && Math.abs(a[0] - q[0]) < 0.01;
    g.wall(rect(0, w, y0, y1), straight ? [] : holes, C.brick, 0, 0.12);
    if (!straight) for (const h of holes) {
      g.glaze(h, {frame: C.frame, depth: 0.1, lights: i === 1 ? 3 : 1, transoms: [h.y1 - 0.38], bar: 0.08});
      g.box(-0.03, w + 0.03, h.y0 - 0.16, h.y0, 0, 0.09, C.white); g.box(-0.03, w + 0.03, h.y1, h.y1 + 0.14, 0, 0.06, C.white);
    }
  });
  const at = (q: P2, y: number): P3 => { const [x, z] = f.at(q[0], q[1]); return [x, y, z]; };
  roof(b, p.map(q => at(q, y1)), C.white); // capped, and closed below
  const k = p.map((q): P3 => [q[0], y0, q[1]]); f.tris([k[0], k[3], k[2], k[0], k[2], k[1]], C.white);
}

/** A grey tiled coping, with its row of studs. */
function coping(f: Front, t0: number, t1: number, y: number, studs = true) {
  f.prism(rect(t0, t1, y, y + 0.16), -0.3, 0.12, C.grey); if (studs) for (let t = t0 + 1; t < t1 - 0.3; t += 1.97) f.box(t - 0.09, t + 0.09, y + 0.16, y + 0.32, -0.1, 0.1, C.grey);
}

export function buildSportstraatGratamaOost(_w: number, _d: number, b: BuildingTools) {
  // pand 0 is the gate building, drawn below; pand 7 (the Turnerstraat corner) gets a roof cut to its canted corner
  const skipRoof = (s: Surface, i: number) => src.surfacePand[i] === 0 || s.type === 'RoofSurface' && (src.surfacePand[i] === 7 || i === 239); // 239: the prow's low roof, drawn level in prow()
  const eaves = (p: number[]) => p[1] > 9.2 && p[1] < 10.3 && [[SA, SE], [WA, WE]].some(([a, q]) => off(p, a as P2, q as P2) < 0.35);
  const surfaces = src.surfaces.map(s => ({...s, rings: s.rings.map(r => r.map(p => p[1] < 0.35 ? [p[0], 0, p[2]] : s.type === 'RoofSurface' && eaves(p) ? [p[0], EAVE + 0.45, p[2]] : s.type === 'RoofSurface' && p[1] > 14.3 && off(p, OA, OE) < 0.3 ? [p[0], p[1] > 17 ? 18.3 : 14.62, p[2]] : p))}));
  const slope = (s: Surface) => { const ys = s.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys); };
  addShell(b, {...src, surfaces}, {wall: C.brick, roof: C.flat, skip: (s, i) => skipRoof(s, i) || s.type === 'WallSurface' && onLine(s), roofFor: s => slope(s) > 0.75 ? C.tile : C.flat});
  olympiaweg(b);
  turnerCorner(b);
  gate(b);
  simsonstraat(b);
  sportstraat(b);
  prow(b);
  courts(b, surfaces);
}

/** A level sheet over a ground outline. */
function deck(b: BuildingTools, ring: P2[], y: number, c: Col, up = true) {
  const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), r = (area < 0) === up ? ring : [...ring].reverse();
  const g = planarPolygon([r.map(p => [p[0], y, p[1]])]); if (g) b.add(g, c);
}

function olympiaweg(b: BuildingTools) {
  const f = new Front(b, OA, OE), L = f.len, HI = 89.9, stairs = [0, 1, 2, 3, 4, 5].map(k => 15.15 + 14.76 * k), T0 = 1.7;
  const ups: Hole[] = [], wide: Hole[] = [], thin: Hole[] = [], doors: Hole[] = [], slits: Hole[] = [];
  for (const [i, c] of stairs.entries()) {
    for (const s of [-1, 1]) for (const [k, u] of [2.45, 4.45, 6.4].entries()) {
      const t = c + s * u; if (t > L - 0.9 || t < 12.2) continue;
      for (const r of OUT) ups.push({t, w: 1.42, y0: r[0], y1: r[1]});
      if (k === 0) thin.push({t: c + s * 2.05, w: 0.95, y0: 0.95, y1: 2.42}); else if (k === 1 && !(i === 5 && s === 1)) wide.push({t: c + s * 5.35, w: 2.35, y0: 0.75, y1: 2.42});
    }
    doors.push({t: c, w: 1.2, y0: 0.08, y1: 2.42}); slits.push({t: c, w: 1.5, y0: 12.0, y1: 12.38});
  }
  wide.push({t: L - 1.7, w: 1.9, y0: 0.75, y1: 2.42}, {t: 10.3, w: 2.2, y0: 0.75, y1: 2.42});
  // the corner house: two columns of small lights, its own door, a shop window under the balcony
  const flat = OUT.map((r): Hole => ({t: 4.9, w: 0.95, y0: r[0] + 0.45, y1: r[0] + 1.15})), tall = OUT.map((r): Hole => ({t: 7.75, w: 0.8, y0: r[0] + 0.05, y1: r[1] - 0.05})), shop: Hole = {t: 3.4, w: 2.1, y0: 0.6, y1: 2.45}, own: Hole = {t: 6.95, w: 1.15, y0: 0.08, y1: 2.42};
  const shields = stairs.map((t): Hole => ({t, w: 0.36, y0: 3.59, y1: 3.89})), dark = shields.map((h): Hole => ({...h, w: h.w + 0.1, y0: h.y0 - 0.05, y1: h.y1 + 0.05})), lights = stairs.flatMap(t => [5.35, 8.35].map(y => lightHole(t, y, y + 1.3))), back: Hole[] = [{t: 10.225, w: 1.5, y0: 3.6, y1: 11.6}];
  const all = [...dark, ...lights, ...back, ...ups, ...wide, ...thin, ...doors, ...slits, ...flat, ...tall, shop, own];
  twoTone(f, T0, L, LINTEL[0], 14.62, all, C.black, C.brick);
  f.patch(HI, L, 14.62, 18.3, 0, C.brick);
  ups.forEach(h => { sash(f, h, 'two'); }); wide.forEach(h => sash(f, h, 'four')); thin.forEach(h => sash(f, h, 'panes')); tall.forEach(h => sash(f, h, 'small')); flat.forEach(h => f.glaze(h, {frame: C.frame, depth: 0.15, lights: 1, bar: 0.1})); [...doors, own].forEach(h => door(f, h));
  slits.forEach(h => f.glaze(h, {frame: C.frame, depth: 0.12, lights: 7, bar: 0.07})); sash(f, shop, 'four', false);
  f.box(T0, L, LINTEL[0], LINTEL[1], 0, 0.14, C.white);
  for (const h of ups.filter(h => h.y0 < 5)) teeth(f, h.t, 5.45);
  for (const c of stairs) {
    for (const r of OUT) for (const s of [-1, 1]) f.box(c + s * 1.55 - 0.16, c + s * 1.55 + 0.16, r[0] - 0.38, r[0] - 0.06, 0, 0.3, C.white);
    // the shield over the door, two stair lights
    f.slab([[c - 0.34, 3.55], [c, 3.3], [c + 0.34, 3.55], [c + 0.34, 4.05], [c - 0.34, 4.05]], 0, 0.1, C.red, [outline(shields[stairs.indexOf(c)])]); f.rim(outline(shields[stairs.indexOf(c)]), -0.09, 0.1, C.red, true); f.patch(c - 0.18, c + 0.18, 3.59, 3.89, -0.09, 'glass'); f.patch(c - 0.03, c + 0.03, 3.59, 3.89, -0.04, C.frame);
    for (const y of [5.35, 8.35]) { stairLight(f, c, y, y + 1.3, 0, 0.62); f.box(c - 0.4, c + 0.4, y + 1.3, y + 1.4, 0, 0.18, C.black); }
    for (const s of [-1, 1]) f.box(c + s * 0.75 - 0.12, c + s * 0.75 + 0.12, 2.42, 2.6, 0, 0.24, C.white);
  }
  // thin dark courses at the sills, from stair to stair
  for (const r of OUT) for (let k = 0; k < 5; k++) f.patch(stairs[k] + 1.75, stairs[k + 1] - 1.75, r[0] - 0.27, r[0] - 0.2, 0.05, C.purple);
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) hatch(f, (stairs[k] + stairs[k + 1]) / 2 + s * 1.0, 13.35);
  hatch(f, 7.7, 13.35);
  bay(b, f, 9.0, 11.45, OUT, 3.45, 11.75, true, true);
  coping(f, T0, HI, 14.6); coping(f, HI, L, 18.3, false);
}

/** Turnerstraat: the four-storey side with its purple top storey, then the corner block over the shop. */
function turnerCorner(b: BuildingTools) {
  const f = new Front(b, TA, TE), c = 7.7, L = f.len, top = 12.45;
  const mains = [c - 4.35, c + 4.25, c + 8.45].flatMap(t => TURN.map(([y0, y1]): Hole => ({t, w: 2.05, y0, y1}))), tops = [-5.4, -3.3, 3.25, 5.35, 7.5, 9.6].map((d): Hole => ({t: c + d, w: 1.5, y0: 9.5, y1: 10.95})), low = [-5.4, -3.3, 3.25, 5.35, 7.5, 9.6].map((d): Hole => ({t: c + d, w: 1.55, y0: 0.75, y1: 2.42})), d0: Hole = {t: c, w: 1.2, y0: 0.08, y1: 2.42};
  const LS: [number, number][] = [[3.25, 4.4], [5.65, 6.8], [7.75, 8.9]], lights = LS.map(([y0, y1]) => lightHole(c, y0, y1, 0.66));
  f.wall(rect(0, L, 0, LINTEL[0]), [...low, d0], C.black, 0, 0.25); f.wall(rect(0, L, LINTEL[0], 9.05), [...mains, ...lights], C.brick, 0, 0.2); f.wall(rect(0, L, 9.05, top), tops, C.purple, 0, 0.2);
  mains.forEach(h => { sash(f, h, 'three'); teeth(f, h.t, h.y1); }); tops.forEach(h => sash(f, h, 'slats', false)); low.forEach(h => sash(f, h, 'two')); door(f, d0);
  f.box(0, L, LINTEL[0], LINTEL[1], 0, 0.14, C.white);
  for (const [a, e] of [[0, c - 1.5], [c + 1.5, L]]) f.box(a, e, 9.0, 9.2, 0, 0.12, C.white);
  yellow(f, 0, c - 1.4, tops, [9.6, 10.0, 10.4, 10.8, 11.2]); yellow(f, c + 1.4, L, tops, [9.6, 10.0, 10.4, 10.8, 11.2]);
  f.slab(rect(c - 1.4, c + 1.4, LINTEL[1], 11.85), 0, 0.14, C.brick, lights.map(h => outline(h))); flutes(f, c, LINTEL[1], 11.6, 0.14, 0.62, lights); for (const [y0, y1] of LS) stairLight(f, c, y0, y1, 0.2, 0.66);
  for (const s of [-1, 1]) { f.box(c + s * 1.45 - 0.2, c + s * 1.45 + 0.2, 8.95, 9.3, 0, 0.34, C.white); f.box(c + s * 1.0 - 0.3, c + s * 1.0 + 0.3, 2.3, 2.6, 0, 0.34, C.white); }
  f.prism(rect(0, L, 11.85, top + 0.02), -0.05, 0.5, C.white); f.box(c - 0.9, c + 0.9, 11.7, 12.9, 0, 0.62, C.white);
  for (const t of [1.0, 14.15]) pipe(f, t, 11.85);

  // corner block: two wide columns, then three canted faces above the shop
  const u = new Front(b, UA, UE), A: P2 = u.at(7.9), D: P2 = new Front(b, OA, OE).at(1.7), B: P2 = [-7.7, 91.87], E: P2 = [-5.6, 91.46];
  const hs = OUT.flatMap(([y0, y1]): Hole[] => [{t: 1.95, w: 1.6, y0, y1}, {t: 4.4, w: 2.1, y0, y1}]), gs: Hole[] = [{t: 1.95, w: 1.6, y0: 0.6, y1: 2.45}, {t: 4.4, w: 2.1, y0: 0.6, y1: 2.45}], sh: Hole = {t: 6.7, w: 2.0, y0: 0.6, y1: 2.45};
  twoTone(u, 0, 7.9, LINTEL[0], 14.62, [...hs, ...gs, sh], C.black, C.brick);
  hs.forEach(h => { sash(u, h, h.w > 2 ? 'four' : 'two'); teeth(u, h.t, h.y1); }); gs.forEach(h => sash(u, h, h.w > 2 ? 'four' : 'two')); sash(u, sh, 'four', false);
  u.box(0, 6.5, LINTEL[0], LINTEL[1], 0, 0.14, C.white); coping(u, 0, 7.9, 14.6); hatch(u, 3.2, 13.35);
  for (const [i, [p, q]] of ([[A, B], [B, E], [E, D]] as [P2, P2][]).entries()) {
    const g = new Front(b, p, q), m = g.len / 2, w = i === 1 ? 1.65 : 0.78, up = OUT.map(([y0, y1]): Hole => ({t: m, w, y0, y1})), d: Hole = {t: m, w: 1.1, y0: 0.08, y1: 2.42};
    twoTone(g, 0, g.len, LINTEL[0], 14.62, [...up, ...(i === 1 ? [d] : [])], C.black, C.brick);
    up.forEach(h => sash(g, h, 'two')); if (i === 1) { door(g, d); hatch(g, m, 13.35, 0.7); } coping(g, 0, g.len, 14.6, false);
  }
  deck(b, [UA, A, B, E, D, [-1.1, 85.4], [-8, 80.9], [-9.3, 82.8], [-11.2, 83.2], [-13.3, 81.7], [-14.4, 83.2], [-13.2, 84]], 14.62, C.flat);
  // the brick balcony round the corner on its white slab
  const o = new Front(b, OA, OE), rim: P2[] = [u.at(6.5, 0), u.at(6.95, 0.62), [-7.75, 93.05], [-5.1, 92.65], o.at(3.55, 0.62), o.at(4.0, 0)];
  for (let i = 1; i < rim.length; i++) {
    const g = new Front(b, rim[i - 1], rim[i]); g.patch(0, g.len, 2.85, 3.95, 0, C.brick); g.box(0, g.len, LINTEL[0], 2.86, 0, 0.1, C.white); g.box(0, g.len, 3.95, 4.08, 0, 0.05, C.black);
    g.dentils(0.1, g.len - 0.1, 3.7, 3.95, 0.3, 0.45, 0.06, C.black); const k = new Front(b, rim[i], rim[i - 1]); k.patch(0, k.len, 2.9, 4.08, 0.12, C.brick);
  }
  deck(b, [...rim, D, E, B, A], 2.9, C.flat); deck(b, [...rim, D, E, B, A], LINTEL[0], C.white, false);
}

/** Thin yellow courses in the purple storey, between its windows. */
function yellow(f: Front, t0: number, t1: number, windows: Hole[], ys: number[]) {
  const w = windows.filter(h => h.t > t0 && h.t < t1).sort((p, q) => p.t - q.t), edges = [t0, ...w.flatMap(h => [h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05]), t1];
  for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.1) for (const y of ys) f.patch(edges[i], edges[i + 1], y, y + 0.055, 0.05, C.yellow);
}

/** The gate building over the Simsonstraat. */
function gate(b: BuildingTools) {
  const f = new Front(b, GA, GE), g = new Front(b, IA, IE), W = 4.4, T1 = 4.15, TOP = 17.95, ac = 7.85;
  const [px, pz] = f.at(ac), dep = (px - IA[0]) * 0.8362 + (pz - IA[1]) * 0.5484, gc = -(px - 0.8362 * dep - IA[0]) * 0.5485 + (pz - 0.5484 * dep - IA[1]) * 0.8362;
  const arch: Hole = {t: ac, w: W, y0: 0, y1: T1, rise: 2.05}, back: Hole = {...arch, t: gc};
  const eyes = GATE.flatMap(([y0, y1]) => [1.0, 4.65, 10.95, 14.45].map((t): Hole => ({t, w: 0.72, y0, y1}))), low: Hole[] = [1.55, 13.9].map(t => ({t, w: 1.05, y0: 0.9, y1: 2.45}));
  const behind: Hole[] = [-1, 1].map(s => ({t: ac + s * 1.28, w: 1.6, y0: 5.3, y1: 12.7}));
  f.wall(rect(0, f.len, 0, TOP), [arch, ...eyes, ...low, ...behind], C.brick, 0, 0.18);
  eyes.forEach(h => sash(f, h, 'small')); low.forEach(h => sash(f, h, 'panes'));
  coping(f, 0, f.len, TOP, false);
  // toothed brick ring, sculpted keystone, the pier between the two stacks of white bays
  f.voussoirs(arch, C.red, 24, 0.02, 0.3, 0.1); f.hood(arch, C.black, 0.07, 0.07, 0.32);
  const key: Hole = {t: ac, w: 1, y0: 0, y1: T1}; f.keystone(key, C.white, 0.85, -0.1, 0.95, 0.35); f.box(ac - 0.5, ac + 0.5, T1 + 0.95, T1 + 1.15, 0, 0.5, C.white); f.slab([[ac - 0.13, T1], [ac + 0.13, T1], [ac + 0.2, T1 + 0.55], [ac + 0.09, T1 + 0.88], [ac - 0.09, T1 + 0.88], [ac - 0.2, T1 + 0.55]], 0.35, 0.45, C.white);
  f.box(ac - 0.26, ac + 0.26, T1 + 1.15, 13.3, 0, 0.72, C.brick); f.box(ac - 0.32, ac + 0.32, 13.3, 13.5, 0, 0.8, C.white);
  const rows: [number, number][] = [[5.4, 6.8], [8.15, 9.6], [11.1, 12.6]];
  bay(b, f, ac - 2.3, ac - 0.26, rows, 5.15, 12.85, true, false); bay(b, f, ac + 0.26, ac + 2.3, rows, 5.15, 12.85, false, true);
  // the passage: dark to the springing, cream vault
  const ring = outline(arch, 0, 12), low2 = (p: P2, q: P2) => Math.max(p[1], q[1]) > T1 - 2.05 + 0.01;
  f.rim(ring, 0.18 - dep, -0.18, C.black, true, (p, q) => low2(p, q) || (p[1] < 0.01 && q[1] < 0.01)); f.rim(ring, 0.18 - dep, -0.18, C.white, true, (p, q) => !low2(p, q));

  // stair bays either side, standing forward
  for (const [k, [a, e]] of ([[OE, [47.818, 11.25]], [[56.28, -1.618], [57.417, -3.345]]] as [P2, P2][]).entries()) {
    const s = new Front(b, a, e), c = s.len / 2, d: Hole = {t: c, w: 1.15, y0: 0.08, y1: 2.42};
    const LS: [number, number][] = [[3.3, 4.4], [5.5, 7.7], [8.8, 10.9]], lights = LS.map(([y0, y1]) => lightHole(c, y0, y1, 0.76)), caps = [-0.5, 0, 0.5].map((u): Hole => ({t: c + u, w: 0.4, y0: 12.35, y1: 13.1})), wells = caps.map((h): Hole => ({...h, w: 0.48, y0: 12.3, y1: 13.15}));
    twoTone(s, 0, s.len, LINTEL[0], 18.3, [d, ...lights, ...wells], C.black, C.brick); door(s, d); s.box(-0.02, s.len + 0.02, LINTEL[0], LINTEL[1], 0, 0.14, C.white);
    flutes(s, c, LINTEL[1], 12.0, 0, 0.72, lights); for (const [y0, y1] of LS) stairLight(s, c, y0, y1, 0.06, 0.76);
    s.box(0.05, s.len - 0.05, 12.0, 12.2, 0, 0.35, C.white); s.slab(rect(0.22, s.len - 0.22, 12.2, 13.25), 0, 0.18, C.red, caps.map(h => outline(h))); caps.forEach(h => { s.rim(outline(h), -0.09, 0, C.red, true); s.patch(h.t - 0.2, h.t + 0.2, h.y0, h.y1, -0.09, 'glass'); }); s.box(0, s.len, 13.25, 13.75, 0, 0.42, C.white);
    for (const u of [-0.5, 0, 0.5]) { const m = c + u, y = 12.72, r = 0.27; s.slab([[m, y - r - 0.12], [m + 0.24, y], [m, y + r + 0.12], [m - 0.24, y]], 0.18, 0.23, C.frame, [[[m, y - r], [m + 0.17, y], [m, y + r], [m - 0.17, y]]]); }
    coping(s, 0, s.len, 18.3, false);
    const r = k === 0 ? new Front(b, e, GA) : new Front(b, GE, a); r.patch(0, r.len, 0, 18.3, 0, C.brick);
  }
  // Simsonstraat side
  const i = (t: number, w: number, [y0, y1]: [number, number]): Hole => ({t, w, y0, y1}), inR: [number, number][] = [[5.0, 6.25], [7.4, 8.65], [9.75, 11.0]];
  const three = inR.flatMap(r => [gc - 4.55, gc + 4.0].map(t => i(t, 1.75, r))), two = inR.flatMap(r => [-0.85, 0.85].map(d => i(gc + d, 1.15, r))), gl = [gc - 4.2, gc + 4.2].map(t => i(t, 1.2, [1.1, 2.6]));
  g.wall(rect(0, g.len, 0, TOP), [back, ...three, ...two, ...gl], C.brick, 0, 0.18); three.forEach(h => sash(g, h, 'four')); [...two, ...gl].forEach(h => sash(g, h, 'two'));
  g.voussoirs(back, C.purple, 24, 0.02, 0.3, 0.1); g.keystone({...key, t: gc}, C.white, 0.6, -0.1, 0.8, 0.2); g.box(gc - 0.17, gc + 0.17, T1 + 0.8, 12.0, 0, 0.2, C.brick); g.box(gc - 0.22, gc + 0.22, 12.0, 12.2, 0, 0.26, C.white); coping(g, 0, g.len, TOP, false);
  // lower stair bays closing the street, white-capped
  const N1: P2 = [47.974, -5.63], N2: P2 = [49.506, -7.953], CAP = 13.8;
  for (const [a, e] of [[N1, IA], [N2, N1]] as [P2, P2][]) {
    const s = new Front(b, a, e), hs = [[1.15, 2.6] as [number, number], ...inR].map(r => i(s.len / 2, 0.8, r)); s.wall(rect(0, s.len, 0, CAP), hs, C.brick, 0, 0.18); hs.forEach(h => sash(s, h, 'small')); s.box(-0.05, s.len + 0.05, CAP - 0.3, CAP + 0.05, 0, 0.22, C.white);
  }
  const z = new Front(b, SA, [40.433, 4.97]), hs = [[1.15, 2.6] as [number, number], ...inR].map(r => i(1.3, 0.8, r)); z.wall(rect(0, z.len, 0, CAP), hs, C.brick, 0, 0.18); hs.forEach(h => sash(z, h, 'small')); z.box(-0.05, z.len, CAP - 0.3, CAP + 0.05, 0, 0.22, C.white);
  const zs = new Front(b, [40.433, 4.97], [38.889, 7.313]); zs.patch(0, zs.len, 0, CAP, 0, C.brick);
  { const s = new Front(b, [38.889, 7.313], [37.97, 8.69]); s.patch(0, s.len, 0, 13.7, 0, C.brick); }
  deck(b, [SA, [40.433, 4.97], [38.889, 7.313], [41.3, 8.95]], CAP, C.flat); deck(b, [IA, N1, N2, [51.5, -6.7]], CAP, C.flat);
  // upper walls over those, the party side towards the next model, the flat roof
  for (const [a, e] of [[IE, [41.3, 8.95]], [[51.5, -6.7], IA]] as [P2, P2][]) { const s = new Front(b, a, e); s.patch(0, s.len, CAP - 0.05, TOP, 0, C.brick); }
  const party: P2[] = [[57.417, -3.345], [53.768, -5.746], [53.494, -5.329], N2]; party.slice(1).forEach((q, k) => { const s = new Front(b, party[k], q); s.patch(0, s.len, 0, k < 2 ? TOP : CAP, 0, C.brick); });
  { const s = new Front(b, [53.494, -5.329], [51.5, -6.7]); s.patch(0, s.len, CAP - 0.05, TOP, 0, C.brick); }
  deck(b, [OE, [47.818, 11.25], GA, GE, [56.28, -1.618], [57.417, -3.345], [53.768, -5.746], [53.494, -5.329], [51.5, -6.7], IA, IE, [41.3, 8.95], [43.2, 10.2], [43, 10.6]], TOP, C.flat);
}

/** The two stair lights over a house entrance and the small lights at its door, as holes in the wall. */
const ENTRY: [number, number][] = [[3.5, 4.75], [5.6, 6.85]];
const entranceLights = (c: number): Hole[] => [...ENTRY.map(([y0, y1]) => lightHole(c, y0, y1, 0.76)), ...[-1, 1].map(s => lightHole(c + s * 2.05, 1.85, 2.66, 0.44))];
/** One house entrance of the inner streets, from the pavement to the white box over the eaves. */
function entrance(f: Front, c: number) {
  const P = 0.2;
  const hs = entranceLights(c);
  f.slab(rect(c - 1.75, c + 1.75, 3.05, PURPLE + 0.25), 0, P, C.brick, hs.slice(0, 2).map(h => outline(h))); f.box(c - 1.75, c + 1.75, PURPLE + 0.25, EAVE, 0, P, C.purple);  f.box(c - 1.8, c + 1.8, PURPLE + 0.14, PURPLE + 0.25, 0, P + 0.1, C.purple);
  flutes(f, c, 3.05, EAVE, P, 0.74, hs.slice(0, 2)); for (const [y0, y1] of ENTRY) stairLight(f, c, y0, y1, P + 0.06, 0.76);
  // stepped canopy, white blocks under it, black flared surround
  f.prism(rect(c - 2.35, c + 2.35, 2.74, 2.92), 0, 0.72, C.white); f.prism(rect(c - 1.75, c + 1.75, 2.92, 3.08), 0, 0.95, C.white);
  const fl = (s: number): P2[] => [[0.68, 0], [1.75, 0], [1.75, 0.35], [1.45, 0.5], [1.2, 0.85], [1.08, 1.35], [1.05, 2.45], [0.68, 2.45]].map(([x, y]) => [c + s * x, y] as P2);
  f.slab(fl(1), 0, 0.12, C.black); f.slab(fl(-1).reverse(), 0, 0.12, C.black);
  for (const s of [-1, 1]) { f.box(c + s * 0.95 - 0.3, c + s * 0.95 + 0.3, 2.45, 2.74, 0, 0.5, C.white); stairLight(f, c + s * 2.05, 1.85, 2.66, 0, 0.44); }
  // the box over the eaves with its diamond
  f.prism(rect(c - 0.75, c + 0.75, EAVE - 0.35, 10.05), -0.9, 0.62, C.white); f.prism(rect(c - 0.95, c + 0.95, 10.05, 10.17), -1.0, 0.75, C.white);
  const y = 9.45, r = 0.27; f.slab([[c, y - r], [c + r, y], [c, y + r], [c - r, y]], 0.62, 0.67, C.dark); f.patch(c - 0.02, c + 0.02, y - r, y + r, 0.72, C.white);
}

interface Row {t0: number; t1: number; stairs: number[]; singles: number[]; pipes: number[]; doorHoles?: Hole[]}
/** A stretch of three-storey inner street. */
function terrace(f: Front, o: Row) {
  const mains = o.stairs.flatMap(c => [c - 4.45, c + 4.45]), tops = [...o.stairs.flatMap(c => [-5.55, -3.45, 3.45, 5.55].map(d => c + d)), ...o.singles];
  const h = (t: number, w: number, [y0, y1]: readonly [number, number]): Hole => ({t, w, y0, y1}), big = mains.flatMap(t => [h(t, 2.1, INNER.ground), h(t, 2.1, INNER.first)]), one = o.singles.flatMap(t => [h(t, 1.6, INNER.ground), h(t, 1.6, INNER.first)]), up = tops.map(t => h(t, 1.55, INNER.top)), doors = o.stairs.map(c => h(c, 1.15, [0.12, 2.42]));
  f.wall(rect(o.t0, o.t1, 0, PURPLE), [...big, ...one, ...doors, ...o.stairs.flatMap(entranceLights)], C.brick, 0, 0.22); f.wall(rect(o.t0, o.t1, PURPLE, EAVE + 0.45), up, C.purple, 0, 0.2);
  big.forEach(w => { sash(f, w, 'three'); teeth(f, w.t, w.y1); }); one.forEach(w => { sash(f, w, 'two'); teeth(f, w.t, w.y1); }); up.forEach(w => sash(f, w, 'slats', false)); doors.forEach(d => door(f, d)); o.stairs.forEach(c => entrance(f, c));
  const cuts = [o.t0, ...o.stairs.flatMap(c => [c - 1.8, c + 1.8]), o.t1];
  for (let i = 0; i < cuts.length; i += 2) { const [a, e] = [cuts[i], cuts[i + 1]]; f.box(a, e, PURPLE - 0.02, PURPLE + 0.14, 0, 0.08, C.purple); yellow(f, a, e, up, [7.25, 7.6, 7.95, 8.3, 8.65]); }
  const base = [o.t0, ...o.stairs.flatMap(c => [c - 1.75, c + 1.75]), o.t1]; for (let i = 0; i < base.length; i += 2) f.box(base[i], base[i + 1], 0, 0.42, 0, 0.07, C.black);
  // white eaves with their boarded underside
  f.prism(rect(o.t0, o.t1, EAVE, EAVE + 0.16), -0.02, 0.42, C.white); f.prism(rect(o.t0, o.t1, EAVE + 0.16, EAVE + 0.47), -0.02, 0.58, C.white);
  o.pipes.forEach(t => pipe(f, t, EAVE));
}

/** The taller house beside the corner: two storeys of windows, red stair lights over the door, a low attic light. */
function tallHouse(f: Front, t0: number, t1: number, pier: [number, number], win: number[], grounds: number[], doorAt: number) {
  const up = [[3.95, 5.55], [6.95, 8.75]].map(([y0, y1]): Hole => ({t: win[0], w: 1.55, y0, y1})), low = grounds.map((t): Hole => ({t, w: 1.35, y0: 1.05, y1: 2.65})), d: Hole = {t: doorAt, w: 1.15, y0: 0.12, y1: 2.42}, slit: Hole = {t: win[0], w: 1.0, y0: 11.7, y1: 12.25};
  const LS: [number, number][] = [[3.4, 4.45], [5.95, 7.05], [8.7, 9.6]];
  f.wall(rect(t0, t1, 0, 13.3), [...up, ...low, d, slit, ...LS.map(([y0, y1]) => lightHole(doorAt, y0, y1, 0.72))], C.brick, 0, 0.22);
  up.forEach(h => { sash(f, h, 'two'); teeth(f, h.t, h.y1); }); low.forEach(h => { sash(f, h, 'two'); teeth(f, h.t, h.y1); }); door(f, d); f.glaze(slit, {frame: C.frame, depth: 0.12, lights: 3, bar: 0.08});
  for (const [y0, y1] of LS) { stairLight(f, doorAt, y0, y1, 0, 0.72); f.box(doorAt - 0.45, doorAt + 0.45, y0 - 0.1, y0, 0, 0.16, C.black); }
  f.box(t0, t1, 0, 0.42, 0, 0.07, C.black); hatch(f, (pier[0] + pier[1]) / 2, 12.1, 0.75);
  f.prism(rect(pier[0], pier[1], 13.3, 13.9), -0.5, 0, C.brick); coping(f, t0, t1, 13.3, false); coping(f, pier[0], pier[1], 13.9, false);
}

const S_CORNER = 27.7, W_CORNER = 3.4;
function simsonstraat(b: BuildingTools) {
  const f = new Front(b, SA, SE), o = 2.8; // the gate's stair bay takes the first 2.8 m
  terrace(f, {t0: o, t1: 18.98 + o, stairs: [9.1 + o], singles: [16.95 + o], pipes: [15.8 + o]});
  tallHouse(f, 18.98 + o, S_CORNER, [18.98 + o, 21.1 + o], [23.45 + o], [21.8 + o, 23.85 + o], 19.95 + o);
}
function sportstraat(b: BuildingTools) {
  const f = new Front(b, WA, WE), stairs = [0, 1, 2, 3, 4].map(k => 19.8 + 13.55 * k);
  tallHouse(f, W_CORNER, 10.35, [7.9, 10.35], [4.65], [4.75, 6.8], 9.0);
  terrace(f, {t0: 10.35, t1: f.len, stairs, singles: [11.95, 82.1], pipes: [13.1, 26.6, 40.1, 53.7, 67.2, 80.8]});
}

/** The corner of the two streets: a low brick prow, swept up at both sides to the taller block standing back. */
function prow(b: BuildingTools) {
  const s = new Front(b, SA, SE), w = new Front(b, WA, WE), LOW = 4.25, n = new Front(b, SE, WA);
  const sweep = (t: number, u: number): P2[] => Array.from({length: 7}, (_, k) => { const a = k * Math.PI / 12; return [t + (u - t) * Math.sin(a), 7.5 - (7.5 - LOW) * Math.cos(a)] as P2; });
  const thin = (t: number): Hole => ({t, w: 0.72, y0: 0.75, y1: 2.85});
  // the street faces of the prow; their tops curve up to the block's corners
  const wr: P2[] = [[0, 0], [W_CORNER, 0], ...sweep(0.8, W_CORNER).reverse(), [0, LOW]], sl = s.len, sr: P2[] = [[S_CORNER, 0], [sl, 0], [sl, LOW], ...sweep(sl - 0.8, S_CORNER)];
  w.wall(wr, [thin(2.0)], C.brick, 0, 0.2); sash(w, thin(2.0), 'two'); s.wall(sr, [thin(sl - 2.0)], C.brick, 0, 0.2); sash(s, thin(sl - 2.0), 'two');
  // backs of the swept parapets, their brick-on-edge tops
  for (const [f, c] of [[w, sweep(0.8, W_CORNER)], [s, sweep(sl - 0.8, S_CORNER)]] as [Front, P2[]][]) for (let i = 1; i < c.length; i++) {
    const [p, q] = f === w ? [c[i - 1], c[i]] : [c[i], c[i - 1]]; f.quad([p[0], p[1], 0.05], [q[0], q[1], 0.05], [q[0], q[1], -0.35], [p[0], p[1], -0.35], C.black); f.quad([q[0], 3.2, -0.35], [p[0], 3.2, -0.35], [p[0], p[1], -0.35], [q[0], q[1], -0.35], C.brick);
  }
  const two = [0.62, 1.72].map(thin); n.wall(rect(0, n.len, 0, LOW), two, C.brick, 0, 0.2); two.forEach(h => sash(n, h, 'two')); pipe(n, n.len / 2, 3.4);
  for (const [f, a, e] of [[n, 0, n.len], [w, 0, 0.8], [s, sl - 0.8, sl]] as [Front, number, number][]) f.prism(rect(a, e, LOW, LOW + 0.1), -0.35, 0.05, C.black);
  for (const [f, a, e] of [[n, 0, n.len], [w, 0, W_CORNER], [s, S_CORNER, sl]] as [Front, number, number][]) f.box(a, e, 0, 0.42, 0, 0.07, C.black);
  const M: P2 = [15.85, -7.55], a = s.at(S_CORNER), e = w.at(W_CORNER);
  deck(b, [a, SE, WA, e, M], 3.4, C.flat);
  // the block above: slightly hollow, windows turning both corners
  for (const [k, [p, q]] of ([[a, M], [M, e]] as [P2, P2][]).entries()) {
    const g = new Front(b, p, q), t = k ? g.len - 1.05 : 1.05, up = [[4.3, 5.75], [6.95, 8.75]].map(([y0, y1]): Hole => ({t, w: 1.4, y0, y1})), slit: Hole = {t, w: 0.95, y0: 11.7, y1: 12.25};
    g.wall(rect(0, g.len, 3.35, 13.3), [...up, slit], C.brick, 0, 0.22); up.forEach(h => sash(g, h, 'two')); g.glaze(slit, {frame: C.frame, depth: 0.12, lights: 3, bar: 0.08}); coping(g, 0, g.len, 13.3, false);
  }
  deck(b, [a, M, e, [11.7, -7.35], [15.7, -7.25], [15.9, -6.65], [20.3, -8.25]], 12.6, C.flat);
}

/** Court walls of the shell: plain white windows under each storey, inferred. */
function courts(b: BuildingTools, surfaces: Surface[]) {
  surfaces.forEach((s, i) => {
    if (s.type !== 'WallSurface' || src.surfacePand[i] === 0 || onLine(s)) return;
    const r = s.rings[0], ys = r.map(p => p[1]), y1 = Math.max(...ys); if (Math.min(...ys) > 0.4 || y1 < 6 || new Set(ys.map(y => Math.round(y * 2))).size > 2) return;
    // outward direction from the polygon's own winding
    const n = new T.Vector3(); r.forEach((p, k) => { const q = r[(k + 1) % r.length]; n.x += (p[1] - q[1]) * (p[2] + q[2]); n.z += (p[0] - q[0]) * (p[1] + q[1]); });
    let a: P2 = [r[0][0], r[0][2]], e = a, best = 0; for (const p of r) for (const q of r) { const d = Math.hypot(p[0] - q[0], p[2] - q[2]); if (d > best) { best = d; a = [p[0], p[2]]; e = [q[0], q[2]]; } }
    if (best < 6.5) return;
    if (-(e[1] - a[1]) * n.x + (e[0] - a[0]) * n.z < 0) [a, e] = [e, a];
    const f = new Front(b, a, e), k = Math.floor((f.len - 1.6) / 3.1);
    // a 13 cm brick skin over the shell wall, so that the windows sit in a real reveal
    const holes = Array.from({length: Math.max(0, k)}, (_, j) => f.len / 2 + (j - (k - 1) / 2) * 3.1).flatMap(t => [1.2, 4.2, 7.1, 10.0].filter(y0 => y0 + 1.4 < y1 - 0.6).map((y0): Hole => ({t, w: 1.5, y0, y1: y0 + 1.4})));
    if (!holes.length) return;
    f.slab(rect(0, f.len, Math.min(...ys), y1 - 0.03), 0, 0.13, C.brick, holes.map(h => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1)));
    holes.forEach(h => f.glaze(h, {frame: C.frame, depth: 0.09, lights: 2, bar: 0.1}, 0.13));
  });
}
