/**
 * Café-Restaurant De Kroon, Rembrandtplein 17 (1898, G. van Arkel), BAG 0363100012171127, running back to Amstel 82.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the BAG lines: b_20241211_0954_Track19_Sphere_00103 for the
 * white front and the tower, recording_2025-06-19_03-28-47_01639 for the veranda and the glazed ground floor behind it, and
 * TMX7316010203-001975_pano_0000_001164 with recording_2025-06-19_03-28-47_01174 for the Amstel front. Heights and the depth of
 * every block follow 3DBAG (CC BY 4.0), redrawn as plain solids.
 *
 * Native frame: x east, z south, y up from the pavement; `t` runs from the viewer's left along each front.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {hull, letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];
const WALL: Col = 'sandstone', BASE: Col = 'stone', FRAME: Col = 'white', IRON: Col = 'bronze', ROOF: Col = 'concrete', LEAD: Col = 'slate', BRICK: Col = 'brick', DOOR: Col = 'ochre', RED: Col = 'red', IVY: Col = 'green', TRIM: Col = 'greyBrick', TILE: Col = 'copper', LETTER: Col = 'pink';
const FOOT = -0.3, TOWER = 6.25, TOP = 17.1, DECK = 6.38, SOFFIT = 5.88, LID = 9.0;
const win = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, rise});

export function buildDeKroonRembrandtplein(_w: number, _d: number, b: BuildingTools) {
  blocks(b);
  const f = new Front(b, [-13.336, 16.84], [9.82, 15.4]);
  front(f); turret(f); towerTop(b, f); veranda(b, new Front(b, [-7.093, 20.52], [8.891, 19.471]));
  amstel(b, new Front(b, [-9.571, -47.642], [-19.921, -46.675]));
}

/** An upright block on a plan ring, or one that narrows to a second ring. */
function block(b: BuildingTools, plan: P2[], y0: number, y1: number, wall: Col, cap: Col, upper = plan) {
  const at = (r: P2[], y: number) => r.map(([x, z]) => [x, y, z] as P3), lo = at(plan, y0), hi = at(upper, y1);
  hull(b, [[lo, wall], [hi, cap], ...lo.map((_, i) => { const j = (i + 1) % lo.length; return [[lo[i], lo[j], hi[j], hi[i]], wall] as [P3[], Col]; })]);
}
function blocks(b: BuildingTools) {
  const k = 0.34;
  block(b, [[-12.4, 16.78 - k], [9.8, 15.4 - k], [9.474, 5.073], [8.3, -2.9], [-12.4, -2.1]], FOOT, TOP - 0.05, WALL, ROOF);
  block(b, [[-13.3, 16.84 - k], [-12.0, 16.72 - k], [-12.0, 8.6], [-14.32, 8.85]], FOOT, TOP - 0.05, WALL, ROOF);
  block(b, [[-14.3, 8.95], [-11.9, 8.7], [-11.9, 4.6], [-14.8, 4.9]], FOOT, 19.9, WALL, ROOF);
  block(b, [[-14.5, 5.1], [-11.9, 4.8], [-11.9, -2.2], [-15.64, -1.884]], FOOT, 12.6, BRICK, ROOF);
  block(b, [[-10.6, -1.8], [5, -2.4], [4.9, -9.6], [-6.115, -12.151], [-12.43, -11.6], [-12.163, -7.592]], FOOT, 16.0, BRICK, ROOF);
  block(b, [[4.6, -2.3], [8.15, -2.3], [6.98, -11.2], [4.6, -11]], FOOT, 13.1, BRICK, ROOF);
  block(b, [[-6.1, -9.2], [7.3, -9.6], [6.755, -13.256], [-6.115, -12.151]], FOOT, 11.3, BRICK, ROOF);
  block(b, [[-16.672, -10.581], [-6.1, -11.6], [-9.23, -44.2], [-19.59, -43.2]], FOOT, 17.2, BRICK, ROOF);
}

/** Two casements under one top light, in a deep white frame, on a sill. */
function casement(f: Front, h: Hole, transom: number, lights = 2, sill: Col = WALL) { f.glaze(h, {frame: FRAME, depth: 0.26, lights, transoms: [transom], bar: 0.12, rail: true}); f.box(h.t - h.w / 2 - 0.16, h.t + h.w / 2 + 0.16, h.y0 - 0.14, h.y0, 0, 0.14, sill); }
/** The curved hood with short level ears that every window of the front carries. */
function hood(f: Front, h: Hole, gap = 0.22) {
  f.hood(h, WALL, 0.14, 0.18, gap); f.surround(h, WALL, 0.14, 0.06);
  const y = h.y1 - (h.rise ?? 0) + gap; for (const s of [-1, 1]) { const t = h.t + s * (h.w / 2 + 0.3); f.box(t - 0.16, t + 0.16, y - 0.06, y + 0.08, 0, 0.18, WALL); }
}
const FLOOR2 = [[7.93, 1.15], [10.98, 1.68], [14.03, 1.68], [17.13, 1.68], [20.23, 1.1]].map(([t, w]) => win(t, w, 12.65, 15.05, 0.18));
const FLOOR1 = [7.93, 10.98, 14.03, 17.13, 20.23].map(t => win(t, 2.05, 9.3, 10.8, 0.45));

function front(f: Front) {
  const L = f.len, SHOP = 21.95, tw = [win(4.35, 1.62, 7.62, 10.6, 0.25), win(4.35, 1.5, 12.7, 15.25, 0.25)], door = win(4.4, 1.9, FOOT, 2.55, 0.42);
  const bays = Array.from({length: 5}, (_, k) => win(8.12 + 3.07 * k, 2.78, 0.06, 5.72));
  slabWall(f, rect(0, TOWER, FOOT, 6.2), [door], BASE, 0.3); slabWall(f, rect(TOWER, SHOP, FOOT, SOFFIT), bays, IRON, 0.2); slabWall(f, rect(SHOP, L, FOOT, SOFFIT), [], BASE, 0.2);
  slabWall(f, [[0, 6.2], [TOWER, 6.2], [TOWER, SOFFIT], [L, SOFFIT], [L, 16.55], [TOWER, 16.55], [TOWER, TOP], [0, TOP]], [...tw, ...FLOOR1, ...FLOOR2], WALL, 0.28);
  for (const h of tw) { casement(f, h, h.y1 - 1.05); hood(f, h); }
  for (const h of FLOOR2) { casement(f, h, 14.25); hood(f, h); }
  for (const h of FLOOR1) { f.glaze(h, {frame: FRAME, depth: 0.26, lights: 4, bar: 0.08, rail: true}); f.hood(h, WALL, 0.13, 0.18, 0.12); }
  // short level mouldings between the windows, at the height of the top lights
  for (const [a, e] of [[6.35, 7.05], [8.85, 9.85], [12.2, 12.9], [15.25, 15.95], [18.3, 19.4], [21.05, 21.7]]) f.box(a, e, 14.3, 14.4, 0, 0.08, WALL);
  // black glazed ground floor: two leaves under a beam, two fixed lights over it
  for (const h of bays) { f.glaze(h, {frame: IRON, depth: 0.18, lights: 2, transoms: [4.02], bar: 0.09, rail: true}); f.box(h.t - h.w / 2, h.t + h.w / 2, 3.88, 4.18, -0.12, 0.02, IRON); for (const s of [-1, 1]) f.box(h.t + s * 0.13 - 0.02, h.t + s * 0.13 + 0.02, 1.5, 2.3, -0.12, -0.05, TRIM); }
  // tower door of oak planks with iron hinges, under an arched stone head
  f.face(outline(door), [], -0.24, DOOR); f.box(4.38, 4.42, 0, 2.5, -0.24, -0.2, IRON); for (let k = -4; k < 5; k++) if (k) f.box(4.4 + k * 0.2 - 0.008, 4.4 + k * 0.2 + 0.008, 0, 2.2, -0.24, -0.2, DOOR);
  f.surround({...door, y0: 0}, BASE, 0.26, 0.12); f.hood(door, BASE, 0.1, 0.2, 0.26);
  // the advertising screen over the door, the ivy on either side, two wall lanterns
  f.box(3.35, 5.4, 2.95, 5.35, 0, 0.2, IRON);
  for (const [t0, t1, y0, y1] of [[0.7, 3.2, 3.1, 5.6], [0.9, 3.0, 2.6, 3.1], [2.4, 5.6, 5.4, 5.95], [5.5, 6.15, 1.5, 5.8]]) {
    const n = Math.max(1, Math.round((t1 - t0) / 0.42)), m = Math.max(1, Math.round((y1 - y0) / 0.5));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) f.put(new T.IcosahedronGeometry(0.3 + 0.05 * ((i * 7 + j * 5) % 3), 0).scale(1, 1, 0.45).rotateZ(i + j).translate(t0 + (i + 0.5) * (t1 - t0) / n, y0 + (j + 0.5) * (y1 - y0) / m, 0.03), IVY);
  }
  for (const t of [2.45, 5.95]) { f.box(t - 0.02, t + 0.02, 3.55, 3.6, 0, 0.4, IRON); f.put(new T.CylinderGeometry(0.17, 0.09, 0.42, 4).translate(t, 3.85, 0.4), TRIM); f.put(new T.ConeGeometry(0.21, 0.2, 4).translate(t, 4.16, 0.4), IRON); }
  // date, brewery sign, and the vertical slot and disc on the east pier
  letters(f, '1898', 4.35, 11.45, 0.42, 1.0, 0, 0.06, TRIM); f.box(3.95, 7.9, 12.0, 12.12, 0, 0.16, WALL); letters(f, 'SWINCKELS', 6.3, 12.36, 0.34, 2.3, 0.05, 0.14, TRIM); f.disc(4.72, 12.34, 0.2, 0.06, DOOR, 8);
  solid(f, 22.1, L, SOFFIT, 18.0, -0.5, 0.12, WALL); solid(f, 22.02, L + 0.06, 17.95, 18.12, -0.56, 0.2, WALL); f.box(22.6, 22.78, 12.8, 16.5, 0.12, 0.17, IRON); f.disc(22.69, 16.95, 0.24, 0.16, TRIM, 12); f.box(22.45, 22.93, 12.68, 12.8, 0.12, 0.2, WALL);
  // dark cornice on blocks
  f.put(profile([[-0.4, 16.5], [0.1, 16.5], [0.1, 16.72], [0.42, 16.78], [0.46, 16.95], [-0.4, 17.02]], TOWER, 22.1), IRON); f.dentils(TOWER + 0.1, 22.05, 16.4, 16.74, 0.76, 0.24, 0.36, IRON);
  // balcony of the second floor on four scrolled brackets
  solid(f, 9.55, 19.3, 11.88, 12.12, 0.02, 1.0, WALL); for (const t of [9.7, 12.55, 15.75, 19.1]) f.put(profile([[0, 10.55], [0.18, 10.6], [0.24, 11.1], [0.55, 11.45], [0.9, 11.6], [0.9, 11.9], [0, 11.9]], t - 0.14, t + 0.14), WALL);
  for (const t of [9.62, 19.23]) solid(f, t - 0.1, t + 0.1, 12.1, 13.45, 0.82, 1.02, WALL);
  rail(f, 9.72, 19.13, 12.14, 13.22, 0.92, 0.78); for (const t of [9.62, 19.23]) for (const y of [12.25, 13.18]) f.box(t - 0.025, t + 0.025, y, y + 0.05, 0.02, 0.84, IRON);
  // roof rail with finials round the café's name
  for (let k = 0; k <= 12; k++) { const t = 9.2 + k * 0.81; solid(f, t - 0.025, t + 0.025, 17.0, 18.05, 0.13, 0.18, IRON); f.put(new T.ConeGeometry(0.07, 0.32, 4).translate(t, 18.2, 0.155), IRON); }
  for (const y of [17.06, 17.84]) solid(f, 9.2, 18.92, y, y + 0.05, 0.13, 0.18, IRON);
  for (const [a, e] of [[6.5, 9.2], [18.92, 22.0]]) { solid(f, a, e, 17.42, 17.46, 0.13, 0.17, IRON); for (let t = a + 0.12; t < e; t += 0.34) solid(f, t - 0.015, t + 0.015, 17.0, 17.66, 0.135, 0.165, IRON); }
  letters(f, 'CAFÉ DE KROON', 14.06, 17.45, 0.7, 9.3, 0.2, 0.3, LETTER, {back: true});
  solid(f, 19.2, 19.8, 16.9, 19.4, -4.2, -3.6, WALL); solid(f, 19.25, 19.75, 19.4, 19.6, -4.15, -3.65, BRICK);
}
/** A side profile [o, y] run from t0 to t1 as a closed solid. */
function profile(p: P2[], t0: number, t1: number) {
  const g = new T.ExtrudeGeometry(new T.Shape(p.map(q => new T.Vector2(...q))), {depth: t1 - t0, bevelEnabled: false, curveSegments: 1});
  return g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0))).translate(t1, 0, 0);
}
/** Cast-iron rail: bars, posts, and a chain of diamonds between them. */
function rail(f: Front, t0: number, t1: number, y0: number, y1: number, o: number, pitch: number, foot = y0) {
  const bar = (y: number, r: number) => solid(f, t0, t1, y, y + r, o - r / 2, o + r / 2, IRON), n = Math.round((t1 - t0) / pitch), p = (t1 - t0) / n;
  bar(y0 + 0.08, 0.045); bar(y1 - 0.06, 0.07); bar(y1 - 0.3, 0.03);
  for (let k = 0; k <= n; k++) solid(f, t0 + k * p - 0.03, t0 + k * p + 0.03, foot, y1, o - 0.03, o + 0.03, IRON);
  const m = n * 3, q = (t1 - t0) / m, mid = (y0 + y1 - 0.2) / 2, half = (y1 - y0 - 0.42) / 2, d = (t: number, g: number): P2[] => [[t - q * 0.45 + g, mid], [t, mid - half + g * 2], [t + q * 0.45 - g, mid], [t, mid + half - g * 2]];
  for (let k = 0; k < m; k++) { const t = t0 + (k + 0.5) * q; f.face(d(t, 0), [d(t, 0.035)], o, IRON); }
}

/** The round corner turret on the balcony, its windows on eight sides, and the balustraded balcony under it. */
function turret(f: Front) {
  const C = 1.75, R = 0.98, ring = (r: number): P2[] => Array.from({length: 8}, (_, k) => { const a = Math.PI / 8 + k * Math.PI / 4; return [C + r * Math.sin(a) / Math.cos(Math.PI / 8), r * Math.cos(a) / Math.cos(Math.PI / 8)] as P2; });
  const native = (r: number) => ring(r).map(([t, o]) => f.at(t, o)), b = (f as unknown as {b: BuildingTools}).b;
  const rows: [number, number][] = [[7.85, 9.5], [10.05, 10.85], [11.15, 11.75], [13.25, 14.65], [15.2, 15.7], [16.2, 16.62]];
  block(b, native(R - 0.36), 7.3, 17.0, WALL, WALL);
  const pts = ring(R); for (const i of [5, 6, 7, 0, 1]) { const p = pts[i], q = pts[(i + 1) % 8]; if (p[1] < -0.1 && q[1] < -0.1) continue; const g = new Front(b, f.at(...p), f.at(...q)), n = g.len, w = n * 0.64, holes = (i === 1 || i === 5 ? [] : rows).map(([y0, y1]) => win(n / 2, w, y0, y1, y1 - y0 > 1 ? 0.06 : 0));
    slabWall(g, rect(0, n, 7.4, 17.0), holes, WALL, 0.14); for (const h of holes) g.glaze(h, {frame: FRAME, depth: 0.13, lights: h.y0 > 16 || (h.y0 > 11 && h.y0 < 12) ? 2 : 1, bar: 0.045, rail: true}); }
  for (const [y, r, h] of [[9.75, 0.1, 0.12], [10.95, 0.06, 0.1], [12.95, 0.12, 0.16], [14.85, 0.1, 0.12], [15.9, 0.06, 0.1], [16.85, 0.14, 0.2]]) block(b, native(R + r * 0.4), y, y + h, WALL, WALL, native(R + r));
  // lead dome with its ball
  let r0 = R + 0.1, y0 = 17.05; for (const [r1, y1] of [[1.02, 17.4], [0.82, 17.8], [0.5, 18.12], [0.12, 18.3]]) { block(b, native(r0), y0, y1, LEAD, LEAD, native(r1)); r0 = r1; y0 = y1; } f.put(new T.IcosahedronGeometry(0.14, 0).translate(C, 18.42, 0), LEAD);
  // balcony: a floor that follows the turret, balusters, and four corbels
  const deck = (g: number): P2[] => [[0.35 - g, -0.1], [0.35 - g, 0.55], [0.75, 1.15 + g], [1.75, 1.35 + g], [2.75, 1.15 + g], [3.2, 0.95 + g], [6.1 + g, 0.95 + g], [6.1 + g, -0.1]], plan = (g: number) => deck(g).map(([t, o]) => f.at(t, o));
  block(b, plan(0), 6.32, 6.62, WALL, WALL); block(b, plan(0.06), 6.62, 6.72, WALL, WALL);
  deck(-0.04).slice(1, 7).forEach((p, i, all) => { const q = all[i + 1]; if (!q) return; const g = new Front(b, f.at(...p), f.at(...q)), n = g.len; solid(g, 0, n, 7.42, 7.58, -0.2, 0.04, WALL); solid(g, 0, n, 6.7, 6.84, -0.18, 0.02, WALL); for (const t of [0.09, n - 0.09]) solid(g, t - 0.09, t + 0.09, 6.72, 7.44, -0.18, 0.02, WALL); const m = Math.max(1, Math.round((n - 0.3) / 0.36)); for (let k = 0; k < m; k++) { const t = 0.15 + (k + 0.5) * (n - 0.3) / m; g.put(new T.CylinderGeometry(0.05, 0.085, 0.62, 6).translate(t, 7.13, -0.08), WALL); } });
  solid(f, 5.98, 6.14, 6.7, 7.58, 0.02, 0.95, WALL);
  for (const t of [0.7, 1.95, 3.25, 5.95]) f.put(profile([[0, 5.1], [0.14, 5.15], [0.2, 5.6], [0.5, 5.9], [0.8, 6.05], [0.8, 6.34], [0, 6.34]], t - 0.13, t + 0.13), BASE);
  // flagpole leaning out over the square
  f.put(new T.CylinderGeometry(0.03, 0.045, 7.1, 6).rotateX(0.42).rotateZ(0.13).translate(3.3, 10.4, 2.35), WALL); f.box(3.65, 3.85, 6.9, 7.2, 0.9, 1.1, IRON);
}

/** The tower above the eaves: stepped lights in a pointed gable, corner posts, and the square dome behind. */
function towerTop(b: BuildingTools, f: Front) {
  const A = 1.75, B = TOWER, M = (A + B) / 2 + 0.05, H = 20.25;
  const mid = win(M, 0.8, 17.6, 19.8, 0.1), side = [-1, 1].flatMap(s => [win(M + s * 0.8, 0.46, 18.1, 18.72), win(M + s * 0.8, 0.46, 19.1, 19.78, 0.06)]), panel = win(M, 1.2, 20.02, 20.66, 0.1);
  slabWall(f, [[A, TOP], [B, TOP], [B, H], [M + 1.75, 20.45], [M, 21.95], [M - 1.75, 20.45], [A, H]], [mid, ...side, panel], WALL, 0.24);
  f.glaze(mid, {frame: FRAME, depth: 0.22, lights: 1, transoms: [18.78], bar: 0.07, rail: true}); for (const h of side) f.glaze(h, {frame: FRAME, depth: 0.22, lights: 1, bar: 0.05, rail: true}); f.blind(panel, DOOR, 0.1); for (let k = -2; k < 3; k++) f.box(M + k * 0.22 - 0.05, M + k * 0.22 + 0.05, 20.12, 20.5, -0.1, -0.03, TRIM);
  for (const [t0, t1, y] of [[M - 0.5, M + 0.5, 17.5], [M - 1.1, M - 0.5, 18.0], [M + 0.5, M + 1.1, 18.0], [M - 1.1, M + 1.1, 18.92]]) f.box(t0, t1, y - 0.02, y + 0.09, 0, 0.1, WALL);
  // coping of the gable, the little triangle under its point, and the leaf finial
  for (const s of [-1, 1]) f.slab(s < 0 ? [[M - 1.95, 20.3], [M - 1.72, 20.3], [M, 21.78], [M, 22.05]] : [[M + 1.72, 20.3], [M + 1.95, 20.3], [M, 22.05], [M, 21.78]], -0.38, 0.14, WALL); f.box(M - 0.85, M + 0.85, 20.93, 21.05, 0, 0.12, WALL);
  solid(f, M - 0.13, M + 0.13, 21.7, 22.3, -0.24, 0.02, WALL); solid(f, M - 0.3, M + 0.3, 22.1, 22.32, -0.22, 0, WALL); f.put(new T.OctahedronGeometry(0.2, 0).scale(0.8, 1.5, 0.6).translate(M, 22.5, -0.11), WALL);
  for (const t of [A + 0.2, B - 0.2]) { solid(f, t - 0.2, t + 0.2, 19.8, 20.55, -0.3, 0.12, WALL); solid(f, t - 0.13, t + 0.13, 19.5, 19.82, -0.2, 0.08, WALL); f.put(new T.CylinderGeometry(0.16, 0.24, 0.22, 8).translate(t, 20.66, -0.09), WALL); }
  // toothed frieze where the tower leaves the block, and the low parapet beside it
  f.dentils(2.9, 5.6, 16.62, 16.86, 0.36, 0.5, 0.1, WALL); f.box(2.8, B, 16.86, 16.98, 0, 0.14, WALL);
  slabWall(f, rect(0, A, TOP, 18.0), [], WALL, 0.2); solid(f, -0.04, A, 18.0, 18.12, -0.42, 0.08, WALL); solid(f, 0.02, 0.4, 18.0, 18.9, -0.36, 0.04, WALL);
  const plan = (g: number): P2[] => [[A + g, -0.3 - g], [B - g, -0.3 - g], [B - g, -5.0 + g], [A + g, -5.0 + g]].map(([t, o]) => f.at(t, o));
  block(b, plan(0.02), TOP - 0.2, H, WALL, LEAD);
  // windows of the tower's east side, over the roof
  const e = new Front(b, f.at(B, -0.35), f.at(B, -4.98)); for (const t of [1.5, 3.1]) { e.box(t - 0.42, t + 0.42, 18.1, 19.7, 0, 0.06, FRAME); e.box(t - 0.34, t + 0.34, 18.18, 19.62, 0.06, 0.1, 'glass'); }
  let g0 = -0.08, y0 = H; for (const [g1, y1] of [[0.1, 21.3], [0.42, 22.4], [0.95, 23.3], [1.6, 23.85]]) { block(b, plan(g0 + 0.02), y0, y1, LEAD, LEAD, plan(g1)); g0 = g1; y0 = y1; }
  // antenna boxes on the roof beside the tower
  for (const [t, y] of [[0.75, 18.2], [6.75, 17.0]]) { solid(f, t - 0.16, t + 0.16, y + 0.4, y + 2.4, -1.4, -1.2, WALL); solid(f, t - 0.03, t + 0.03, y - 0.2, y + 0.5, -1.5, -1.42, IRON); solid(f, t - 0.03, t + 0.03, y + 0.4, y + 0.5, -1.5, -1.38, IRON); }
}

/** The first-floor winter garden: a deck on six curved white ribs, open to the square below, glass behind a long iron rail. */
function veranda(b: BuildingTools, v: Front) {
  const L = v.len, BACK = -4.03, G = -0.42, piece = (t0: number, t1: number, o0: number, o1: number, y0: number, y1: number, c: Col) => solid(v, t0, t1, y0, y1, o0, o1, c);
  piece(0, L, BACK, 0, SOFFIT, DECK, WALL); piece(0.1, L - 0.1, BACK, G + 0.22, 8.72, LID, WALL); piece(0.16, L - 0.16, BACK, G + 0.1, LID, LID + 0.05, ROOF);
  for (let k = 0; k < 6; k++) {
    const t = 0.34 + 3.066 * k, rib: P2[] = [[-3.68, FOOT], [-3.36, FOOT], [-3.36, 3.6], [-3.28, 4.35], [-2.98, 5.0], [-2.4, 5.45], [-1.5, 5.68], [-0.12, 5.78], [-0.12, SOFFIT + 0.02], [-3.68, SOFFIT + 0.02]];
    v.put(profile(rib, t - 0.11, t + 0.11), WALL);
  }
  for (let k = 0; k < 5; k++) for (const [d, o] of [[1.2, -1.1], [1.9, -2.3]]) piece(0.34 + 3.066 * k + d - 0.16, 0.34 + 3.066 * k + d + 0.16, o - 0.05, o + 0.05, SOFFIT - 0.06, SOFFIT, 'gold');
  // glass: a front of five bays and both ends, each pane between slim white posts
  const wall = (g: Front, n: number) => { const p = g.len / n, holes = Array.from({length: n}, (_, k) => win((k + 0.5) * p, p - (k % 5 === 4 ? 0.1 : 0.09), DECK + 0.1, 8.62)); slabThin(g, rect(0, g.len, DECK, 8.74), holes, WALL); for (const h of holes) g.glaze(h, {frame: FRAME, depth: 0.08, lights: 1, bar: 0.035, rail: true}); };
  wall(new Front(b, v.at(0.15, G), v.at(L - 0.15, G)), 13); wall(new Front(b, v.at(L - 0.15, G), v.at(L - 0.15, BACK + 0.24)), 3); wall(new Front(b, v.at(0.15, BACK + 0.24), v.at(0.15, G)), 3); for (const t of [0.17, L - 0.17]) piece(t - 0.04, t + 0.04, BACK, BACK + 0.26, DECK, 8.74, WALL);
  for (let k = 1; k < 5; k++) { const t = 0.15 + (L - 0.3) * Math.round(k * 13 / 5) / 13; piece(t - 0.1, t + 0.1, G - 0.04, G + 0.06, DECK, 8.74, WALL); }
  rail(v, 0.02, L - 0.02, 6.2, 7.3, 0.06, 0.99, 5.96); for (const g of [new Front(b, v.at(0, -1.2), v.at(0, 0.06)), new Front(b, v.at(L, 0.06), v.at(L, -1.2))]) rail(g, 0.02, g.len - 0.02, 6.2, 7.3, 0.05, 0.6);
}
/** A thin wall of posts and rails: front, back and edges, 9 cm deep. */
function slabThin(f: Front, ring: P2[], holes: Hole[], c: Col) { const rings = holes.map(h => outline(h)); f.slab(ring, -0.09, 0, c, rings); const L = f.len, B = new Front((f as unknown as {b: BuildingTools}).b, f.at(L, -0.09), f.at(0, -0.09)); B.face(ring.map(([t, y]) => [L - t, y] as P2).reverse(), rings.map(r => r.map(([t, y]) => [L - t, y] as P2)), 0, c); }

/** The Amstel front: five tall doors in a pale base, two rows of arched windows, and a pointed gable of three lights. */
function amstel(b: BuildingTools, f: Front) {
  const L = f.len, X = [1.08, 3.06, 5.04, 7.0, 8.98], EAVE = 14.05, C = 5.2, STONE = TRIM;
  const doors = X.map(t => win(t, 1.08, -0.02, 5.78, 0.5)), rows = [7.2, 10.7].flatMap(y => X.map(t => win(t, 1.16, y, y + 2.36, 0.16)));
  const lights = [win(C, 0.68, 14.6, 16.1), win(C - 0.92, 0.56, 14.6, 15.6), win(C + 0.92, 0.56, 14.6, 15.6)];
  slabWall(f, rect(0, L, FOOT, 7.0), doors, BASE, 0.26);
  slabWall(f, [[0, 7.0], [L, 7.0], [L, EAVE], [7.95, EAVE], [7.95, 15.4], [7.6, 15.4], [C + 0.35, 17.9], [C - 0.35, 17.9], [2.8, 15.4], [2.45, 15.4], [2.45, EAVE], [0, EAVE]], [...rows, ...lights], BRICK, 0.26);
  for (const h of rows) { f.glaze(h, {frame: FRAME, depth: 0.2, lights: 1, transoms: [h.y1 - 0.86], bar: 0.1, rail: true}); f.box(h.t - 0.72, h.t + 0.72, h.y0 - 0.14, h.y0, 0, 0.12, STONE); f.hood(h, STONE, 0.2, 0.05); for (const s of [-1, 1]) for (const [y0, y1] of [[h.y1 - 0.5, h.y1 - 0.12], [h.y0, h.y0 + 0.4]]) f.box(h.t + s * 0.7 - 0.12, h.t + s * 0.7 + 0.12, y0, y1, 0, 0.05, STONE); }
  doors.forEach((h, k) => {
    f.glaze({...h, y0: 3.5}, {frame: FRAME, depth: 0.22, lights: 1, transoms: [4.65], bar: 0.09, rail: true});
    f.box(h.t - 0.54, h.t + 0.54, 0, 3.5, -0.24, -0.14, k === 0 ? IRON : RED); f.box(h.t - 0.54, h.t + 0.54, 2.42, 2.52, -0.14, -0.08, FRAME); f.box(h.t - 0.54, h.t + 0.54, 3.42, 3.54, -0.14, -0.06, FRAME); f.box(h.t + 0.36, h.t + 0.42, 1.0, 1.16, -0.14, -0.08, STONE);
  });
  for (let k = 0; k < 6; k++) { const t = k === 0 ? 0.26 : k === 5 ? L - 0.26 : (X[k - 1] + X[k]) / 2; f.box(t - 0.24, t + 0.24, 0, 5.7, 0, 0.1, BASE); f.box(t - 0.28, t + 0.28, -0.1, 0.35, 0, 0.16, BASE); }
  f.box(0, L, 6.0, 6.36, 0, 0.12, BASE); f.box(0, L, 6.36, 6.46, 0, 0.18, BASE); f.box(0, L, 6.94, 7.08, 0, 0.16, STONE);
  // pale tiles in a toothed band under the eaves and the lights
  for (const [t0, t1] of [[0.45, 1.6], [3.7, 5.05], [5.35, 6.7], [8.75, 9.9]]) for (let t = t0; t < t1 - 0.1; t += 0.24) f.box(t, t + 0.13, 14.0 - (t1 > 3 && t1 < 7 ? -0.1 : 0.3), 14.0 - (t1 > 3 && t1 < 7 ? -0.34 : 0.06), 0, 0.05, WALL);
  for (const h of lights) { f.glaze(h, {frame: FRAME, depth: 0.2, lights: 1, bar: 0.08, rail: true}); f.box(h.t - h.w / 2 - 0.14, h.t + h.w / 2 + 0.14, h.y1 + 0.02, h.y1 + 0.24, 0, 0.06, STONE); } f.box(C - 1.4, C + 1.4, 14.44, 14.56, 0, 0.12, STONE);
  for (const s of [-1, 1]) { const p = (d: number, y: number): P2 => [C + s * d, y], r = [p(2.75, 15.42), p(2.35, 15.42), p(0.28, 17.8), p(0.34, 18.05)]; f.slab(s > 0 ? [...r].reverse() : r, -0.38, 0.12, STONE); solid(f, C + s * 2.58 - 0.22, C + s * 2.58 + 0.22, 14.9, 15.55, -0.38, 0.12, STONE); }
  solid(f, C - 0.4, C + 0.4, 17.85, 18.08, -0.38, 0.14, STONE); f.put(new T.OctahedronGeometry(0.2, 0).scale(0.8, 1.6, 0.6).translate(C, 18.3, -0.12), STONE); f.put(new T.TorusGeometry(0.16, 0.05, 4, 8).translate(C, 17.2, 0.05), IRON);
  for (const [a, e] of [[0, 2.4], [8.0, L]]) f.put(profile([[-0.34, EAVE], [0.1, EAVE], [0.24, EAVE + 0.12], [0.24, EAVE + 0.24], [-0.34, EAVE + 0.26]], a, e), STONE);
  // body, tiled slope with its cross gable, end chimneys, downpipes, a roof light
  const D = 3.9, hullAt = (faces: [P3[], Col][]) => hull(b, faces.map(([r, c]) => [r.map(([t, y, o]) => { const [x, z] = f.at(t, o); return [x, y, z] as P3; }), c] as [P3[], Col]));
  const slab: P3[] = [[0, FOOT, -0.34], [L, FOOT, -0.34], [L, FOOT, -D], [0, FOOT, -D]], lift = (y: number) => slab.map(([t, , o]) => [t, y, o] as P3), eave = lift(EAVE), ridge: P3[] = [[0, 17.4, -2.9], [L, 17.4, -2.9], [L, 17.4, -D], [0, 17.4, -D]];
  hullAt([[slab, BRICK], [[eave[0], eave[1], ridge[1], ridge[0]], TILE], [ridge, TILE], [[slab[0], slab[1], eave[1], eave[0]], BRICK], [[slab[2], slab[3], ridge[3], ridge[2]], BRICK], [[slab[1], slab[2], ridge[2], ridge[1], eave[1]], BRICK], [[slab[3], slab[0], eave[0], ridge[0], ridge[3]], BRICK]]);
  const a: P3[] = [[2.5, 14, -0.3], [7.9, 14, -0.3], [7.9, 15.35, -0.3], [C, 17.85, -0.3], [2.5, 15.35, -0.3]], z: P3[] = a.map(([t, y]) => [t, y, -3.2]); hullAt([[a, BRICK], [z, BRICK], ...a.map((_, i) => { const j = (i + 1) % 5; return [[a[i], a[j], z[j], z[i]], i === 2 || i === 3 ? TILE : BRICK] as [P3[], Col]; })]);
  for (const t of [0.34, L - 0.34]) { solid(f, t - 0.34, t + 0.34, 16.2, 19.0, -2.7, -1.7, BRICK); solid(f, t - 0.4, t + 0.4, 18.95, 19.12, -2.76, -1.64, STONE); }
  for (const t of [0.08, L - 0.08]) f.box(t - 0.05, t + 0.05, 5.9, 13.7, 0, 0.12, WALL);
}
