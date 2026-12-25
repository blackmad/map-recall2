/**
 * Koninklijk Theater Tuschinski, Reguliersbreestraat 26-34 (1921, H.L. de Jong), BAG 0363100012168188, with its back on the
 * Reguliersdwarsstraat.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the BAG lines. Front: recording_2025-06-19_03-28-47_01611 and
 * TMX7316010203-002858_pano_0000_000014; the domes behind the towers from _01618 and _01602 of the 2025 run. Back:
 * b_20241203_1333_Track15_Sphere_00323, _00324 and _00328 with recording_2025-06-19_03-28-47_01693. The halls inside the block follow
 * the heights of 3DBAG (CC BY 4.0), redrawn as plain solids; no street photo shows their side walls.
 *
 * Native frame: x east, z south, y up from the pavement; `t` runs from the viewer's left along each front.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {hull, letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];
const TILE: Col = 'stone', PLINTH: Col = 'sandstone', RELIEF: Col = 'ochre', IRON: Col = 'green', CREAM: Col = 'white', BLACK: Col = 'bronze', CANOPY: Col = 'blue', GOLD: Col = 'gold', LEAD: Col = 'copper', GLOBE: Col = 'concrete';
const BRICK: Col = 'brick', PATTERN: Col = 'greyBrick', ORANGE: Col = 'red', PALE: Col = 'pink', ROOF: Col = 'slate';
const FOOT = -0.3, AXIS = 7.32, BACK = -0.34;
const win = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, rise});

export function buildTuschinski(b: BuildingTools) {
  const f = new Front(b, [19.538, -26.206], [6.27, -32.342]);
  halls(b); centre(b, f); for (const side of [-1, 1] as const) tower(b, f, side);
  rear(b, new Front(b, [-13.101, 28.991], [6.095, 33.348]));
}

/** An upright block on a plan ring, or one that narrows to a second ring. */
function block(b: BuildingTools, plan: readonly P2[], y0: number, y1: number, wall: Col, cap: Col, upper = plan) {
  const at = (r: readonly P2[], y: number) => r.map(([x, z]) => [x, y, z] as P3), lo = at(plan, y0), hi = at(upper, y1);
  hull(b, [[lo, wall], [hi, cap], ...lo.map((_, i) => { const j = (i + 1) % lo.length; return [[lo[i], lo[j], hi[j], hi[i]], wall] as [P3[], Col]; })]);
}
/** A side profile [o, y] run from t0 to t1 as a closed solid. */
function profile(p: P2[], t0: number, t1: number) {
  const g = new T.ExtrudeGeometry(new T.Shape(p.map(q => new T.Vector2(...q))), {depth: t1 - t0, bevelEnabled: false, curveSegments: 1});
  return g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0))).translate(t1, 0, 0);
}
/** A round bar between two points (t, y, o). */
function bar(f: Front, p: P3, q: P3, r: number, c: Col, r1 = r, seg = 5) {
  const a = new T.Vector3(...p), d = new T.Vector3(...q).sub(a), g = new T.CylinderGeometry(r1, r, d.length(), seg);
  f.put(g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())).translate(a.x + d.x / 2, a.y + d.y / 2, a.z + d.z / 2), c);
}

/** The halls inside the block: foyer, side wings, the great auditorium under a hipped roof, and the high stage at the back. */
function halls(b: BuildingTools) {
  block(b, [[17.86, -22.58], [4.59, -28.71], [-1.205, -17.329], [11.4, -10.9], [13.714, -14.507]], FOOT, 20.9, BRICK, ROOF);
  block(b, [[13.6, -14.4], [18.614, -11.786], [16.124, -6.527], [10.8, -8.6]], FOOT, 19.6, BRICK, ROOF);
  block(b, [[16.2, -6.6], [21.604, -4.022], [20.332, -1.389], [10.9, -3.4]], FOOT, 15.6, BRICK, ROOF);
  block(b, [[10.9, -3.6], [20.332, -1.389], [16.076, 7.417], [8, 6]], FOOT, 19.5, BRICK, ROOF);
  const hall: P2[] = [[-6.318, -19.75], [11.4, -11.0], [15.175, 6.981], [13.159, 11.174], [8.073, 21.355], [4.6, 26], [-12.3, 25], [-21.574, 10.813]], inner: P2[] = [[-4, -12], [5.5, -6.5], [9, 5], [6.5, 11], [3.5, 18], [1.5, 20], [-10, 16], [-14.5, 9]];
  block(b, hall, FOOT, 19.1, BRICK, ROOF); block(b, hall, 19.1, 22.0, ROOF, ROOF, inner);
  block(b, [[10.9, 16.9], [13.9, 11.6], [13.1, 11.2], [9.7, 16.5]], FOOT, 11.3, BRICK, ROOF);
  // the low wing at the south-west corner, closed in by the houses on the Reguliersdwarsstraat
  const wing: P2[] = [[-25.26, 21.885], [-15.8, 23.8], [-14.5, 20], [-21.8, 11.4], [-25.7, 14.9], [-26.8, 20.6]]; block(b, wing, FOOT, 15.6, BRICK, ROOF); block(b, wing, 15.6, 19.6, ROOF, ROOF, [[-22.2, 19.2], [-16.2, 20.6], [-14.9, 19], [-21.6, 12.4], [-23.8, 15.6], [-23.2, 18.6]]);
  // the stage, its back 0.34 m behind the rear front
  block(b, [[-13.02, 28.66], [3.55, 32.42], [3.4, 23.5], [-12.3, 15.0]], FOOT, 24.2, BRICK, ROOF); block(b, [[-12.7, 25.6], [-12.2, 15.0], [-19.2, 11.2], [-21.8, 16.4], [-20.6, 19.6], [-15.7, 23.2]], FOOT, 23.9, BRICK, ROOF);
  block(b, [[3.4, 32.4], [6.12, 33.0], [7.549, 24.53], [4.4, 24.0]], FOOT, 15.5, BRICK, ROOF);
}

/** A stack of toothed layers that grows outward and upward from the wall: the carved shelves of the front. */
function shelves(f: Front, t: number, y0: number, y1: number, w0: number, w1: number, o0: number, o1: number, n: number, c: Col, wave = 0.09) {
  const h = (y1 - y0) / n;
  for (let k = 0; k < n; k++) {
    const q = (k + 1) / n, w = w0 + (w1 - w0) * q, o = o0 + (o1 - o0) * q, m = 6, y = y0 + k * h;
    // a wavy underside: low in the middle, lifting to the sides, with little teeth
    const low = Array.from({length: m + 1}, (_, i) => { const u = -1 + 2 * i / m; return [t + u * w, y + Math.abs(u) * h * 0.9 + (i % 2 ? wave : 0)] as P2; });
    f.slab([...low, [t + w, y + h * 1.75], [t - w, y + h * 1.75]], 0, o, c);
  }
}
/** Pointed scale hanging from (t, y1): a wedge with a ridge down the middle. */
function scale(f: Front, t: number, w: number, y0: number, y1: number, o: number, out: number, c: Col) {
  const a: P3 = [t - w / 2, y1, o], e: P3 = [t + w / 2, y1, o], p: P3 = [t, y0, o], n: P3 = [t, y0 + (y1 - y0) * 0.45, o + out], m: P3 = [t, y1, o + out * 0.55];
  f.tris([a, p, n, p, e, n, a, n, m, n, e, m, a, m, e], c);
}

/** Glass on facets that step out from the wall: a plan [t, o] from left to right, each facet a thin wall with its own window. */
function facets(b: BuildingTools, f: Front, plan: P2[], y0: number, y1: number, glass: [number, number], mid: number, post: number, wall: Col, frame: Col, inner: Col, louvres = false) {
  for (let i = 0; i + 1 < plan.length; i++) {
    const g = new Front(b, f.at(...plan[i]), f.at(...plan[i + 1])), L = g.len;
    if (L < post * 2 + 0.15) { g.face(rect(0, L, y0, y1), [], 0, wall); continue; }
    const h = win(L / 2, L - 2 * post, glass[0], glass[1]); g.wall(rect(0, L, y0, y1), [h], wall, 0, 0.12);
    g.glaze(h, {frame, depth: 0.12, lights: 1, bar: 0.07, rail: true}); g.face(rect(h.t - h.w / 2 + 0.05, h.t + h.w / 2 - 0.05, mid - 0.07, mid + 0.07), [], -0.03, frame);
    const u0 = h.t - h.w / 2 + 0.07, u1 = h.t + h.w / 2 - 0.07;
    for (const [v0, v1] of [[glass[0] + 0.07, mid - 0.07], [mid + 0.07, glass[1] - 0.07]] as const) {
      if (louvres && v0 > mid) { for (let k = 0; k < 6; k++) { const y = v0 + (k + 0.5) * (v1 - v0) / 6; g.box(u0, u1, y - 0.035, y + 0.035, -0.12, -0.05, BLACK); } continue; }
      if (u1 - u0 < 0.24) continue;
      g.face(rect(u0, u1, v0, v1), [rect(u0 + 0.05, u1 - 0.05, v0 + 0.05, v1 - 0.05)], -0.075, inner);
      // leaded lozenge in each light
      const c = (u0 + u1) / 2, y = (v0 + v1) / 2, r = (u1 - u0) / 2 - 0.06, s = Math.min((v1 - v0) / 2 - 0.08, r * 2.2), d = (q: number): P2[] => [[c - r * q, y], [c, y - s * q], [c + r * q, y], [c, y + s * q]];
      g.face(d(1), [d(0.8)], -0.085, inner);
    }
  }
}
/** A closed prism on a plan [t, o] against the wall. */
const prism = (b: BuildingTools, f: Front, plan: P2[], y0: number, y1: number, c: Col, upper = plan) => block(b, plan.map(p => f.at(...p)), y0, y1, c, c, upper.map(p => f.at(...p)));

/** One tower: its door, the shelf, the square window, two pointed oriels, the fan of flagstaffs, the crown, and the dome behind. */
function tower(b: BuildingTools, f: Front, s: -1 | 1) {
  const at = (u: number) => AXIS + s * u, span = (u0: number, u1: number): [number, number] => s > 0 ? [at(u0), at(u1)] : [at(u1), at(u0)], U = 5.2, C = at(U), [e0, e1] = span(3.12, 7.3);
  const door = win(C, 1.62, 0, 3.05), top = win(C, 1.3, 17.7, 20.1);
  slabWall(f, rect(e0, e1, FOOT, 20.7), [{...door, y0: FOOT + 0.02}, top], TILE, 0.3);
  // steps, door leaf and the carved frame round it
  for (let k = 0; k < 4; k++) f.box(door.t - 0.81, door.t + 0.81, 0.18 * k - (k ? 0 : 0.28), 0.18 * (k + 1), -0.3, 0.1 - 0.1 * k, PLINTH);
  f.face(rect(C - 0.81, C + 0.81, 0.7, 3.05), [], -0.29, BLACK); f.box(C - 0.02, C + 0.75, 0.74, 2.7, -0.29, -0.22, IRON); for (const y of [1.0, 1.85]) f.box(C + 0.12, C + 0.62, y, y + 0.7, -0.22, -0.18, BLACK);
  for (const q of [-1, 1]) for (let k = 0; k < 7; k++) f.box(C + q * 0.93 - 0.1, C + q * 0.93 + 0.1, 0.8 + k * 0.33, 1.02 + k * 0.33, 0, 0.07 + 0.04 * (k % 2), RELIEF);
  for (const [a, e] of [span(3.12, 4.3), span(6.1, 7.3)]) { f.box(a, e, FOOT, 0.86, 0, 0.42, PLINTH); f.box(a, e, 0.86, 0.98, 0, 0.34, RELIEF); }
  // triple shafts at both edges, each under a cap of stepped scales
  for (const u of [3.6, 6.76]) {
    for (const [d, r, o] of [[-0.31, 0.16, 0.08], [0, 0.22, 0.14], [0.31, 0.16, 0.08]]) f.put(new T.CylinderGeometry(r, r, 18.4, 7).translate(at(u) + d, 10.1, o), TILE);
    const [a, e] = span(u - 0.42, u + 0.42); solid(f, a, e, 18.7, 21.7, BACK, 0.2, TILE);
    for (let k = 0; k < 5; k++) { const y = 18.5 + k * 0.66; for (const q of [-1, 1]) scale(f, at(u) + q * 0.21, 0.42, y, y + 0.72, 0.2, 0.2 + 0.03 * k, RELIEF); }
    solid(f, at(u) - 0.3, at(u) + 0.3, 21.7, 22.0, BACK + 0.1, 0.12, RELIEF); f.put(new T.ConeGeometry(0.22, 0.6, 4).rotateY(Math.PI / 4).translate(at(u), 22.3, -0.1), IRON);
  }
  // fluted parapet between the caps
  const [p0, p1] = span(4.02, 6.34); solid(f, p0, p1, 20.7, 21.35, BACK, 0, TILE);
  for (let k = 0; k < 7; k++) { const t = p0 + (k + 0.5) * (p1 - p0) / 7; f.box(t - 0.09, t + 0.09, 20.35, 21.55 + 0.12 * (k % 2), 0, 0.16, TILE); if (k % 2) f.put(new T.ConeGeometry(0.09, 0.42, 4).translate(t, 21.8, 0.02), IRON); }
  // top window under a heavy dark lintel
  f.glaze(top, {frame: IRON, depth: 0.27, lights: 2, transoms: [19.35], bar: 0.09, rail: true}); f.box(C - 0.8, C + 0.8, 20.05, 20.3, 0, 0.2, RELIEF);
  for (const q of [-1, 1]) f.box(C + q * 0.8 - 0.1, C + q * 0.8 + 0.1, 15.4, 20.1, 0, 0.24, TILE);
  // carved shelf and the square bay on it
  shelves(f, C, 3.15, 4.5, 0.62, 0.98, 0.12, 0.67, 7, RELIEF);
  const box = win(1.0, 1.06, 5.0, 6.95), front = new Front(b, f.at(C - 1.0, 0.75), f.at(C + 1.0, 0.75)); slabWall(front, rect(0, 2, 4.5, 8.2), [box], TILE, 0.22); prism(b, f, [[C - 1, -0.05], [C + 1, -0.05], [C + 1, 0.41], [C - 1, 0.41]], 4.5, 8.2, TILE);
  front.glaze(box, {frame: IRON, depth: 0.22, lights: 1, bar: 0.1, rail: true}); front.face(rect(0.57, 1.43, 5.1, 6.85), [rect(0.63, 0.97, 5.16, 6.79), rect(1.03, 1.37, 5.16, 6.79)], -0.16, CREAM); front.box(0.4, 1.6, 6.95, 7.08, 0, 0.12, RELIEF); front.box(0.42, 1.58, 4.86, 5.0, 0, 0.1, TILE);
  for (const q of [0.8, 1.2]) for (const y of [5.7, 6.35]) front.face([[q - 0.13, y], [q, y - 0.4], [q + 0.13, y], [q, y + 0.4]], [[[q - 0.1, y], [q, y - 0.31], [q + 0.1, y], [q, y + 0.31]]], -0.17, PALE);
  shelves(front, 1.0, 7.18, 8.15, 0.2, 0.86, 0.08, 0.34, 5, RELIEF, 0.05);
  // two pointed oriels with a plain parapet between them
  const plan = (g: number, k = 1): P2[] => [[C - 1.0 * k - g, -0.05], [C - 1.0 * k - g, 0.42 + g * 0.6], [C, 1.12 * k + g * 1.4], [C + 1.0 * k + g, 0.42 + g * 0.6], [C + 1.0 * k + g, -0.05]], glassPlan: P2[] = [[C - 0.92, 0], [C - 0.92, 0.4], [C, 1.04], [C + 0.92, 0.4], [C + 0.92, 0]];
  prism(b, f, plan(0), 8.15, 8.42, TILE);
  for (const [y0, y1, mid, louvre] of [[8.42, 11.1, 9.55, true], [12.7, 14.95, 13.95, false]] as const) { facets(b, f, glassPlan, y0, y1, [y0 + 0.08, y1 - 0.06], mid, 0.08, IRON, IRON, CREAM, louvre); prism(b, f, [[C - 0.7, -0.05], [C - 0.7, 0.28], [C, 0.8], [C + 0.7, 0.28], [C + 0.7, -0.05]], y0, y1, BLACK); }
  prism(b, f, plan(0.1), 11.08, 11.28, RELIEF, plan(0.16)); prism(b, f, plan(0), 11.28, 12.72, TILE); prism(b, f, plan(0.1), 14.93, 15.13, RELIEF, plan(0.16)); prism(b, f, plan(0.16), 15.13, 15.75, TILE, plan(-0.3, 0.55));
  // green staffs fanning up from the point of the upper oriel, and the flagpole over the street
  const knot: P3 = [C, 15.55, 0.95]; f.put(new T.OctahedronGeometry(0.2, 0).scale(1, 1.5, 1).translate(...knot), IRON);
  for (const q of [-1, 1]) for (let k = 0; k < 4; k++) bar(f, [C + q * (0.12 + 0.2 * k), 15.6 + 0.12 * k, 0.75 - 0.1 * k], [C + q * 0.1, 17.4 + 0.42 * k, 1.35], 0.035, IRON);
  bar(f, knot, [C, 20.6, 2.9], 0.06, GLOBE, 0.035);
  // two carved lamp standards with their poster frames
  for (const u of [3.62, 6.74]) lamp(f, at(u), u > 5 ? s : -s as 1 | -1);
  // tower body, drum, ribbed helmet dome, open lantern with amber glass, spire
  block(b, [[e0 + 0.02, BACK], [e1 - 0.02, BACK], [e1 - 0.02, -4.3], [e0 + 0.02, -4.3]].map(([t, o]) => f.at(t, o)), FOOT, 20.75, TILE, ROOF);
  const O = -2.35, lathe = (pts: P2[], seg: number, c: Col) => f.put(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg).translate(C, 0, O), c), R = 1.55;
  lathe([[R, 20.5], [R, 23.0], [R + 0.16, 23.05], [R + 0.16, 23.25], [R, 23.3]], 12, TILE);
  for (let k = 0; k < 12; k++) { const a = (k + 0.5) * Math.PI / 6; f.put(new T.BoxGeometry(0.16, 2.2, 0.14).rotateY(a).translate(C + Math.sin(a) * (R + 0.02), 21.95, O + Math.cos(a) * (R + 0.02)), RELIEF); }
  const dome: P2[] = [[R, 23.28], [1.52, 24.1], [1.36, 24.9], [1.08, 25.6], [0.7, 26.15], [0.42, 26.4]]; lathe([...dome, [0.4, 26.6]], 12, LEAD);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; for (let i = 0; i + 1 < dome.length; i++) { const p = (j: number): P3 => [C + Math.sin(a) * dome[j][0], dome[j][1], O + Math.cos(a) * dome[j][0]]; bar(f, p(i), p(i + 1), 0.055, IRON, 0.055, 4); } }
  lathe([[0, 26.55], [0.52, 26.55], [0.6, 26.75], [0.34, 26.8], [0.42, 27.6], [0.26, 28.5], [0.5, 28.52], [0.3, 28.95], [0.12, 29.3], [0.05, 31.0], [0, 31.0]], 8, GOLD);
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, p = (r: number, y: number): P3 => [C + Math.sin(a) * r, y, O + Math.cos(a) * r]; bar(f, p(0.58, 26.7), p(0.5, 27.7), 0.05, IRON); bar(f, p(0.5, 27.7), p(0.3, 28.7), 0.05, IRON); bar(f, p(0.46, 28.4), p(0.62, 29.1), 0.05, IRON, 0.01); }
}

/** A segmented stone standard on a carved foot, a green iron cone on it, and arms with bell lamps leaning over the street. */
function lamp(f: Front, t: number, away: 1 | -1) {
  const O = 0.56;
  f.box(t - 0.36, t + 0.36, 1.0, 2.12, 0, 0.42, BLACK); f.box(t - 0.29, t + 0.29, 1.62, 2.05, 0.42, 0.46, GLOBE); f.box(t - 0.29, t + 0.29, 1.07, 1.62, 0.42, 0.46, ORANGE); f.put(new T.OctahedronGeometry(0.24, 0).scale(1.2, 0.9, 0.8).translate(t, 2.3, 0.42), RELIEF);
  f.put(new T.CylinderGeometry(0.34, 0.15, 0.75, 6).translate(t, 2.8, 0.42), RELIEF);
  for (let k = 0; k < 5; k++) for (const d of [-0.18, 0.18]) f.put(new T.CylinderGeometry(0.21 - 0.012 * k, 0.17 - 0.012 * k, 0.42, 6).translate(t + d, 3.4 + k * 0.41, O - 0.08), k % 2 ? TILE : RELIEF);
  f.put(new T.CylinderGeometry(0.08, 0.36, 1.35, 6).translate(t, 6.05, O - 0.08), IRON); for (let k = 0; k < 4; k++) f.put(new T.CylinderGeometry(0.42 - 0.085 * k, 0.44 - 0.085 * k, 0.06, 6).translate(t, 5.42 + 0.33 * k, O - 0.08), BLACK);
  const head: P3 = [t, 6.55, O]; f.put(new T.ConeGeometry(0.06, 1.0, 5).translate(t, 7.1, O - 0.05), IRON);
  for (const [dt, dy, dOut, r] of [[0.42 * away, 0.55, 0.75, 0.2], [0.6 * away, 0.05, 0.2, 0.15], [-0.36 * away, 0.05, 0.35, 0.15]]) {
    const e: P3 = [t + dt, 6.75 + dy, O + dOut], m: P3 = [t + dt * 0.45, 6.95 + dy, O + dOut * 0.5]; bar(f, head, m, 0.04, BLACK); bar(f, m, e, 0.04, BLACK);
    f.put(new T.ConeGeometry(r, r * 2.1, 7).translate(e[0], e[1] - r * 0.8, e[2]), BLACK); f.put(new T.IcosahedronGeometry(r * 0.66, 0).translate(e[0], e[1] - r * 2.0, e[2]), GLOBE);
  }
}

/** Everything between the towers, on a wall set 0.3 m back. */
function centre(b: BuildingTools, f: Front) {
  const c = new Front(b, f.at(AXIS - 3.4, -0.3), f.at(AXIS + 3.4, -0.3)), M = 3.4, gate = win(M, 4.3, 0, 3.4), arch = win(M, 3.2, 11.9, 14.75, 1.15), low = [-1.18, 0, 1.18].map(d => win(M + d, 0.6, 5.0, 6.55));
  slabWall(c, rect(0.1, 6.7, FOOT, 19.3), [{...gate, y0: FOOT + 0.02}, arch, ...low], TILE, 0.29);
  block(b, [[0.1, -0.33], [6.7, -0.33], [6.7, -3.9], [0.1, -3.9]].map(([t, o]) => c.at(t, o)), FOOT, 19.24, TILE, ROOF);
  // entrance: five steps, the dark hall behind gates with gold studs
  for (let k = 0; k < 4; k++) solid(c, M - 2.14, M + 2.14, 0.18 * k - (k ? 0 : 0.28), 0.18 * (k + 1), -0.3, 0.72 - 0.26 * k, PLINTH);
  for (const s of [-1, 1]) c.box(M + s * 2.42 - 0.27, M + s * 2.42 + 0.27, FOOT, 0.98, 0, 0.2, PLINTH);
  c.face(rect(M - 2.15, M + 2.15, 0.7, 3.4), [], -0.28, BLACK);
  for (let k = 0; k < 7; k++) { const t = M - 1.95 + k * 0.65; c.box(t - 0.045, t + 0.045, 0.72, 3.4, -0.2, -0.12, BLACK); for (const y of [1.3, 2.3, 2.85]) c.box(t - 0.06, t + 0.06, y, y + 0.1, -0.12, -0.09, GOLD); } for (const y of [1.05, 1.75, 2.55]) c.box(M - 2.1, M + 2.1, y, y + 0.05, -0.2, -0.13, BLACK);
  for (const s of [-1, 1]) {
    // poster, carved strip and the big amber lantern beside the entrance
    c.box(M + s * 2.55 - 0.24, M + s * 2.55 + 0.24, 1.05, 2.15, 0, 0.1, BLACK); c.box(M + s * 2.55 - 0.18, M + s * 2.55 + 0.18, 1.12, 2.08, 0.1, 0.14, ORANGE);
    for (let k = 0; k < 8; k++) c.box(M + s * 2.22 - 0.06, M + s * 2.22 + 0.06, 0.95 + k * 0.3, 1.15 + k * 0.3, 0, 0.08 + 0.03 * (k % 2), RELIEF);
    const L = M + s * 2.62; bar(c, [L, 4.05, 0], [L, 4.05, 0.36], 0.04, IRON); for (const [r0, r1, y, h] of [[0.06, 0.2, 2.6, 0.4], [0.2, 0.27, 3.0, 0.4], [0.27, 0.12, 3.4, 0.4]]) c.put(new T.CylinderGeometry(r1, r0, h, 8).translate(L, y + h / 2, 0.36), GOLD); c.put(new T.ConeGeometry(0.17, 0.32, 8).translate(L, 3.95, 0.36), IRON); for (const y of [2.98, 3.38]) c.put(new T.CylinderGeometry(0.285, 0.285, 0.05, 8).translate(L, y, 0.36), IRON);
  }
  // three-sided canopy with its name, and the letters on a rail over it
  const lid = (g: number): P2[] => [[M - 2.45 - g, 0], [M - 2.45 - g, 0.3], [M - 1.35, 1.35 + g], [M + 1.35, 1.35 + g], [M + 2.45 + g, 0.3], [M + 2.45 + g, 0]]; prism(b, c, lid(0), 3.45, 4.02, CANOPY); prism(b, c, lid(0.05), 4.02, 4.1, BLACK); prism(b, c, lid(0.05), 3.38, 3.46, BLACK);
  letters(c, 'PATHÉ', M, 3.57, 0.34, 1.35, 1.35, 1.42, GOLD); solid(c, M - 2.4, M + 2.4, 4.22, 4.28, 0.76, 0.82, BLACK); solid(c, M - 2.4, M + 2.4, 4.68, 4.72, 0.76, 0.82, BLACK); for (const d of [-2.35, -0.8, 0.8, 2.35]) solid(c, M + d - 0.03, M + d + 0.03, 4.08, 4.72, 0.74, 0.8, BLACK);
  letters(c, 'THEATER TUSCHINSKI', M, 4.29, 0.38, 4.6, 0.83, 0.91, GOLD, {back: true});
  for (const h of low) { c.glaze(h, {frame: IRON, depth: 0.25, lights: 1, bar: 0.07, rail: true}); c.face(rect(h.t - 0.23, h.t + 0.23, h.y0 + 0.07, h.y1 - 0.07), [rect(h.t - 0.17, h.t + 0.17, h.y0 + 0.13, h.y1 - 0.13)], -0.17, CREAM); c.face([[h.t - 0.16, 5.77], [h.t, 5.2], [h.t + 0.16, 5.77], [h.t, 6.35]], [[[h.t - 0.12, 5.77], [h.t, 5.32], [h.t + 0.12, 5.77], [h.t, 6.22]]], -0.18, CREAM); }
  // four hanging consoles of overlapping scales carry the bay
  for (const d of [-1.82, -0.62, 0.62, 1.82]) for (let k = 0; k < 7; k++) { const q = k / 6, y = 4.95 + k * 0.33, reach = 0.22 + (Math.abs(d) > 1 ? 0.55 : 0.85) * q ** 1.4; prism(b, c, [[M + d - 0.17, 0], [M + d - 0.17, reach * 0.7], [M + d, reach], [M + d + 0.17, reach * 0.7], [M + d + 0.17, 0]], y, y + 0.4, k % 2 ? RELIEF : TILE, [[M + d - 0.21, 0], [M + d - 0.21, reach * 0.8 + 0.05], [M + d, reach + 0.12], [M + d + 0.21, reach * 0.8 + 0.05], [M + d + 0.21, 0]]); }
  for (const d of [-1.18, 0, 1.18]) c.put(new T.IcosahedronGeometry(0.16, 0).translate(M + d, 6.95, 0.6), GLOBE);
  // the five-sided bay with its stained glass
  const bay = (g: number): P2[] => [[M - 2.2 - g, 0], [M - 1.9 - g, 0.86 + g * 0.6], [M - 0.68, 1.2 + g], [M + 0.68, 1.2 + g], [M + 1.9 + g, 0.86 + g * 0.6], [M + 2.2 + g, 0]];
  prism(b, c, bay(-0.12), 7.12, 7.5, TILE, bay(0.05)); prism(b, c, bay(0.05), 7.5, 7.85, TILE);
  facets(b, c, bay(0), 7.85, 11.35, [7.92, 11.1], 9.3, 0.19, TILE, IRON, CREAM); prism(b, c, bay(-0.32), 7.8, 11.4, BLACK); prism(b, c, bay(0.03), 11.35, 12.1, TILE);
  for (const [t, o] of [[M - 1.95, 0.75], [M - 0.68, 1.24], [M + 0.68, 1.24], [M + 1.95, 0.75]]) { c.put(new T.CylinderGeometry(0.1, 0.13, 4.7, 6).translate(t, 9.95, o), TILE); c.put(new T.ConeGeometry(0.1, 0.3, 6).translate(t, 12.45, o), TILE); c.put(new T.OctahedronGeometry(0.16, 0).translate(t, 7.62, o), RELIEF); }
  for (const [t, o] of [[M - 1.3, 1.02], [M, 1.26], [M + 1.3, 1.02]]) for (let k = -1; k < 2; k++) scale(c, t + k * 0.24, 0.22, 11.05, 11.38, o - Math.abs(t - M) * 0 + k * (t - M) * -0.07, 0.12, RELIEF);
  // balcony: curved green rails before the arched recess
  c.face(outline(arch), [], -0.29, BLACK); for (const y of [12.25, 12.5, 12.75, 13.0]) { const p = bay(-0.16 - (y - 12.25) * 0.1).map(([t, o]) => [t, y, o] as P3); for (let i = 0; i + 1 < p.length; i++) bar(c, p[i], p[i + 1], 0.045, IRON, 0.045, 4); }
  for (const [t, o] of [[M - 1.75, 0.65], [M - 0.68, 1.06], [M, 1.06], [M + 0.68, 1.06], [M + 1.75, 0.65]]) bar(c, [t, 12.05, o], [t, t === M ? 13.4 : 13.05, o], 0.045, IRON, t === M ? 0.02 : 0.045, 4); bar(c, [M, 14.4, -0.2], [M, 14.0, 0.1], 0.03, IRON);
  // toothed arch, the masked head, and beaded cords down both sides
  c.hood(arch, TILE, 0.12, 0.1, 0); for (let k = 0; k < 15; k++) { const x = -1 + 2 * k / 14, y = 13.6 + 1.15 * Math.sqrt(Math.max(0, 1 - x * x)), t = M + x * 1.72; c.put(new T.ConeGeometry(0.13, 0.36, 4).rotateZ(-x * 1.2).translate(t, y + 0.16, 0.12), RELIEF); }
  for (const s of [-1, 1]) { const path: P2[] = [[1.75, 14.9], [1.95, 14.0], [2.12, 12.6], [2.3, 11.6], [2.4, 9.5], [2.4, 7.4], [2.55, 6.6], [2.7, 5.9], [2.85, 5.0]]; for (let i = 0; i + 1 < path.length; i++) { const [a, y0] = path[i], [e, y1] = path[i + 1], n = Math.round((y0 - y1) / 0.27); for (let k = 0; k < n; k++) { const q = k / n; c.put(new T.OctahedronGeometry(k % 2 ? 0.075 : 0.1, 0).translate(M + s * (a + (e - a) * q), y0 + (y1 - y0) * q, 0.03), RELIEF); } } }
  c.put(new T.IcosahedronGeometry(0.3, 1).scale(0.85, 1.5, 0.75).translate(M, 15.15, 0.28), RELIEF); c.put(new T.ConeGeometry(0.06, 0.34, 4).translate(M, 15.13, 0.53), RELIEF); for (const q of [-1, 1]) { c.box(M + q * 0.11 - 0.06, M + q * 0.11 + 0.06, 15.24, 15.29, 0.3, 0.52, BLACK); c.box(M + q * 0.37 - 0.07, M + q * 0.37 + 0.07, 14.75, 15.75, 0, 0.3, RELIEF); } c.box(M - 0.08, M + 0.08, 14.88, 14.93, 0.3, 0.5, BLACK); for (let k = -2; k < 3; k++) c.put(new T.ConeGeometry(0.09, 0.5, 4).rotateZ(-k * 0.28).translate(M + k * 0.15, 15.72 - Math.abs(k) * 0.05, 0.3), RELIEF);
  // the frieze of hanging scales
  solid(c, 0.02, 6.78, 15.85, 18.35, -0.02, 0.3, RELIEF); for (let r = 0; r < 4; r++) for (let k = 0; k < 16; k++) { const w = 6.7 / 16, t = 0.05 + (k + 0.5) * w; scale(c, t, w * 0.94, 15.62 + r * 0.66, 16.42 + r * 0.66, 0.3 + 0.03 * r, 0.26, (k + r) % 2 ? TILE : RELIEF); }
  for (let k = 0; k < 7; k++) scale(c, 0.5 + k * 0.967, 0.26, 15.2, 15.9, 0.16, 0.2, RELIEF); c.box(0, 6.8, 18.32, 18.46, 0, 0.42, TILE);
  // openwork railing of six fans on a rail, with gilded drops
  const y0 = 19.3; solid(c, 0.02, 6.78, y0, y0 + 0.08, -0.02, 0.08, IRON); solid(c, 0.02, 6.78, y0 + 0.78, y0 + 0.83, 0, 0.06, IRON);
  for (let k = 0; k < 6; k++) { const t = 0.57 + k * 1.132; for (let j = -3; j < 4; j++) { const a = j * 0.2, r = 1.2 - Math.abs(j) * 0.09, e: P3 = [t + Math.sin(a) * r * 0.75, y0 + 0.22 + Math.cos(a) * r, 0.03]; bar(c, [t + j * 0.05, y0 + 0.08, 0.03], e, 0.024, IRON, 0.024, 4); c.put(new T.TorusGeometry(0.085, 0.022, 3, 6).translate(e[0], e[1] + 0.06, 0.03), IRON); } for (const j of [-1, 1]) c.put(new T.TorusGeometry(0.16, 0.026, 3, 7).translate(t + j * 0.4, y0 + 0.24, 0.03), IRON); }
  for (let k = 0; k < 7; k++) { const t = 0.12 + k * 1.093; c.put(new T.ConeGeometry(0.08, 0.42, 4).rotateX(Math.PI).translate(t, y0 - 0.2, 0.08), GOLD); }
}

/** The tall brick back on the Reguliersdwarsstraat: two lettered tile diamonds, orange doors and windows, a round stair turret. */
function rear(b: BuildingTools, r: Front) {
  const L = r.len, W = 16.95, TOP = 24.35, low = [2.05, 4.55, 7.05].map(t => win(t, 0.95, 5.15, 7.0)), doors = [[13.0, 14.75], [15.15, 16.45], [17.05, 18.2], [18.35, 19.5]].map(([a, e]) => win((a + e) / 2, e - a, FOOT + 0.02, 2.15)), D = [4.6, 11.95];
  slabWall(r, rect(0, W, FOOT, TOP), [...low, ...doors.slice(0, 2)], BRICK, 0.26); slabWall(r, rect(W, L, FOOT, 15.6), doors.slice(2), BRICK, 0.26);
  const pane = (f: Front, h: Hole) => { f.glaze(h, {frame: ORANGE, depth: 0.25, lights: 2, transoms: [h.y1 - (h.y1 - h.y0) * 0.35], bar: 0.09, rail: true}); f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.14, h.y0, 0, 0.1, PATTERN); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y1, h.y1 + 0.24, 0, 0.04, PATTERN); };
  for (const h of low) pane(r, h);
  // orange plank doors, two leaves each, between grey posts
  for (const h of doors) { r.face(outline(h), [], -0.25, ORANGE); r.box(h.t - 0.015, h.t + 0.015, 0, 2.15, -0.25, -0.22, BLACK); for (const s of [-1, 1]) { r.box(h.t + s * h.w / 4 - h.w * 0.17, h.t + s * h.w / 4 + h.w * 0.17, 0.25, 1.95, -0.25, -0.215, ORANGE); r.put(new T.CircleGeometry(0.13, 3).rotateZ(Math.PI / 2).translate(h.t + s * h.w / 4, 1.55, -0.2), BLACK); } }
  for (const t of [12.86, 14.95, 16.75, 18.275]) r.box(t - 0.1, t + 0.1, FOOT, 2.45, 0, 0.06, PLINTH); r.box(12.76, L, 2.17, 2.45, 0, 0.06, PLINTH);
  // two raised brick bands, and the moulded band under the roof with small green tiles
  for (const [y, e] of [[2.55, 12.76], [3.22, W]]) r.box(0, e, y, y + 0.2, 0, 0.1, PATTERN);
  r.box(0, W, 22.1, 22.28, 0, 0.14, PATTERN); solid(r, -0.02, W + 0.06, TOP - 0.12, TOP + 0.08, -0.4, 0.2, PATTERN); r.dentils(0.1, W - 0.05, 23.95, 24.23, 0.42, 0.55, 0.12, PATTERN);
  for (let k = 0; k < 14; k++) { const t = 0.75 + k * 1.19; r.slab(rect(t - 0.3, t + 0.3, 22.75, 23.45), 0, 0.08, PATTERN, [rect(t - 0.18, t + 0.18, 22.87, 23.33)]); r.box(t - 0.13, t + 0.13, 22.92, 23.28, 0, 0.05, IRON); }
  // the ribbed field, stepped round the heads of the diamonds
  const notch = D.flatMap(c => [[c - 2.5, 12.42], [c - 1.35, 13.9], [c - 1.35, 16.2], [c + 1.35, 16.2], [c + 1.35, 13.9], [c + 2.5, 12.42]] as P2[]);
  r.slab([[1.6, 12.42], ...notch, [15.6, 12.42], [15.6, 14.2], [16.8, 14.2], [16.8, 19.6], [1.6, 19.6]], 0, 0.07, PATTERN);
  D.forEach((c, i) => {
    const y = 11.85, up = 3.2, down = 3.05, w = 1.5, half = (v: number) => v > y ? w * (1 - (v - y) / up) : w * (1 - (y - v) / down);
    const ring = (g: number): P2[] => [[c - w - g, y], [c, y - down - g * 2], [c + w + g, y], [c, y + up + g * 2]]; r.slab(ring(0.2), 0, 0.12, PATTERN, [ring(0.02)]); r.slab(ring(0), 0, 0.05, PALE);
    for (let k = 0; k < 16; k++) { const v = y - 2.7 + k * 0.36, h = half(v + 0.09) - 0.08; if (h < 0.1 || Math.abs(v + 0.09 - y) < 0.35) continue; r.box(c - h, c + h, v, v + 0.18, 0.05, 0.12, IRON); }
    r.box(c - 2.3, c + 2.3, y - 0.42, y - 0.32, 0, 0.24, PATTERN); r.box(c - 2.3, c + 2.3, y - 0.32, y + 0.33, 0, 0.18, PALE); letters(r, i ? 'TUSCHINSKI' : 'THEATER', c, y - 0.27, 0.54, i ? 4.4 : 3.3, 0.18, 0.28, BLACK);
    solid(r, c - 0.14, c + 0.14, y - down - 0.6, y - down + 0.1, 0, 0.12, PATTERN); solid(r, c - 0.14, c + 0.14, y + up - 0.1, y + up + 0.35, 0, 0.18, IRON);
  });
  // round stair turret on pale brackets, with a white coping
  const C = 18.05, R = 1.42, O = -0.75, wall: P2[] = Array.from({length: 6}, (_, k) => { const a = -1.02 + 2.04 * k / 5; return [C + R * Math.sin(a), O + R * Math.cos(a)] as P2; });
  prism(b, r, [[wall[0][0] + 0.05, -0.1], ...wall.map(([t, o]) => [C + (t - C) * 0.76, O + (o - O) * 0.74] as P2), [wall[5][0] - 0.05, -0.1]], 4.05, 15.9, BRICK);
  for (let i = 0; i < 5; i++) { const g = new Front(b, r.at(...wall[i]), r.at(...wall[i + 1])), n = g.len, holes = i === 2 ? [win(n / 2, n - 0.06, 5.0, 7.0), win(n / 2, n - 0.06, 8.1, 11.0), win(n / 2, n - 0.06, 12.95, 14.75)] : []; g.wall(rect(0, n, 4.05, 15.9), holes, BRICK, 0, 0.2); for (const h of holes) { g.glaze(h, {frame: ORANGE, depth: 0.2, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.4], bar: 0.09, rail: true}); g.box(-0.05, n + 0.05, h.y0 - 0.14, h.y0, 0, 0.08, PATTERN); } g.box(0, n, 15.0, 15.14, 0, 0.06, PATTERN); }
  const cap = (g: number): P2[] => [[wall[0][0] - g, -0.1], ...wall.map(([t, o]) => [t + (t - C) * g, o + g] as P2), [wall[5][0] + g, -0.1]]; prism(b, r, cap(0.06), 15.88, 16.08, GLOBE); prism(b, r, cap(0.02), 3.62, 4.07, GLOBE); r.box(16.8, L, 2.62, 3.05, 0, 0.12, GLOBE); for (const t of [17.35, 18.75]) r.put(profile([[0, 2.95], [0.2, 3.0], [0.24, 3.35], [0.62, 3.45], [0.62, 3.66], [0, 3.66]], t - 0.16, t + 0.16), GLOBE);
  solid(r, W - 0.02, L, 15.58, 15.72, -0.4, 0.05, GLOBE); r.box(W + 0.08, W + 0.2, 15.7, 23.6, BACK - 0.6, BACK - 0.5, GLOBE);
  // the stage's side wall over the turret, and the pub-side sign
  r.box(19.35, 19.5, 3.1, 15.4, 0, 0.12, PATTERN);
}
