/**
 * The old houses that belong to Arti et Amicitiae's block (BAG 0363100012165109): three on the Kalverstraat, 138 to 142, and
 * three on the Spui, one of them a black warehouse with its loading doors. The society's own building (arti-et-amicitiae-builder.ts) stands behind them on the Rokin.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the BAG lines: recording_2025-06-30_05-16-46_01298 and
 * TMX7316010203-002628_pano_0000_000188 for the Kalverstraat, b_20250120_0926_Track03_Sphere_00011 and
 * TMX7316010203-002931_pano_0001_000013 for the Spui (the warehouse in Track03_Sphere_00010 and _000012). Depth, eaves and ridges follow 3DBAG (CC BY 4.0), redrawn as plain solids.
 *
 * Native frame of arti-et-amicitiae-footprints.json; `t` runs from the viewer's left along each front.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {hull, letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];
const BRICK: Col = 'brick', DARK: Col = 'greyBrick', YELLOW: Col = 'ochre', PLASTER: Col = 'concrete', TRIM: Col = 'white', TILE: Col = 'slate', BLACK: Col = 'bronze', RED: Col = 'red', STONE: Col = 'pink', INK: Col = 'green', LEAF: Col = 'dark';
const FOOT = -0.3;
const win = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, rise});
const WAREHOUSE: P2[] = [[-1.42, -8.1], [-8.6, -7.4], [-5.3, 4.0], [1.0, 2.9]];
/** Does the middle of a 3DBAG surface lie on a house drawn here? */
export function underHouses([x, z]: readonly number[]) {
  if (x < -5.75) return true;
  return WAREHOUSE.every(([ax, az], i) => { const [bx, bz] = WAREHOUSE[(i + 1) % 4]; return (bx - ax) * (z - az) - (bz - az) * (x - ax) < 0.35 * Math.hypot(bx - ax, bz - az); });
}

export function kalverstraatHouses(b: BuildingTools) {
  bodies(b);
  steakhouse(b, new Front(b, [-28.17, -0.16], [-27.22, 2.74]));
  bellGable(b, new Front(b, [-27.22, 2.74], [-25.74, 7.72]));
  smallGable(b, new Front(b, [-25.74, 7.72], [-24.68, 11.0]));
  warehouse(b, new Front(b, WAREHOUSE[0], WAREHOUSE[1]));
  spui(b, new Front(b, [-8.62, -7.52], [-19.68, -5.5]));
}

/** A house body on four ground points: the ridge runs from the middle of the side p0-p1 to the middle of p3-p2. */
function house(b: BuildingTools, p: readonly P2[], eave: number, ridge: number, wall: Col) {
  const at = (q: P2, y: number): P3 => [q[0], y, q[1]], mid = (q: P2, r: P2): P2 => [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2], a = at(mid(p[0], p[1]), ridge), z = at(mid(p[3], p[2]), ridge), lo = p.map(q => at(q, FOOT)), up = p.map(q => at(q, eave));
  hull(b, [[lo, wall], [[lo[0], lo[1], up[1], a, up[0]], wall], [[lo[1], lo[2], up[2], up[1]], wall], [[lo[2], lo[3], up[3], z, up[2]], wall], [[lo[3], lo[0], up[0], up[3]], wall], [[up[1], up[2], z, a], TILE], [[up[3], up[0], a, z], TILE]]);
}
function bodies(b: BuildingTools) {
  // each front point 0.34 m behind its slab
  house(b, [[-27.85, -0.27], [-26.9, 2.63], [-17.55, -0.5], [-18.6, -2.86]], 12.0, 13.2, BRICK);
  house(b, [[-26.9, 2.66], [-25.42, 7.6], [-9.8, 2.36], [-11.1, -2.43]], 9.9, 14.0, DARK);
  house(b, [[-25.42, 7.64], [-24.36, 10.88], [-12.6, 7.0], [-13.2, 3.9]], 9.55, 11.6, BRICK);
  house(b, [[-19.6, -5.15], [-8.56, -7.18], [-8.56, -7.18], [-19.6, -5.15]], 5.0, 5.05, BRICK);
  house(b, [[-8.56, -7.18], [-7.4, -3.7], [-18.35, -1.0], [-19.6, -5.15]], 10.0, 14.0, BRICK);
  house(b, [[-1.45, -7.76], [-8.5, -7.08], [-5.3, 4.0], [1.0, 2.9]], 8.05, 13.6, INK);
  // low roofs over the courts between the houses
  house(b, [[-11.0, -2.6], [-9.5, 2.3], [-5.5, 1.6], [-7.0, -3.6]], 6.0, 6.05, BRICK); house(b, [[-9.5, 2.0], [-8.9, 6.1], [-5.2, 4.95], [-5.6, 1.4]], 8.4, 8.45, BRICK); house(b, [[-7.0, 5.6], [-5.45, 9.6], [-3.6, 9.0], [-4.9, 4.7]], 8.9, 11.2, BRICK); house(b, [[-6.0, 10.2], [-6.65, 14.3], [-4.9, 13.8], [-5.0, 9.8]], 5.0, 6.2, BRICK);
  house(b, [[-13.0, 3.6], [-12.6, 6.9], [-8.95, 5.9], [-9.4, 2.1]], 5.0, 5.05, BRICK);
}
/** A side profile [o, y] run from t0 to t1 as a closed solid. */
function profile(p: P2[], t0: number, t1: number) {
  const g = new T.ExtrudeGeometry(new T.Shape(p.map(q => new T.Vector2(...q))), {depth: t1 - t0, bevelEnabled: false, curveSegments: 1});
  return g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0))).translate(t1, 0, 0);
}
/** White box window with sashes: `cols` panes wide, bars at `rows`, a stone sill, and a shallow brick arch over it. */
function sash(f: Front, h: Hole, cols: number, rows: number[], arch: Col | null, frame: Col = TRIM) {
  f.glaze(h, {frame, depth: 0.16, lights: cols, transoms: rows, bar: 0.075, rail: true}); f.box(h.t - h.w / 2 - 0.07, h.t + h.w / 2 + 0.07, h.y0 - 0.1, h.y0, 0, 0.09, STONE);
  if (arch) f.hood({...h, rise: 0.08}, arch, 0.24, 0.045, 0.02);
}
/** A loading beam with its hook. */
function beam(f: Front, t: number, y: number, out = 1.15) { solid(f, t - 0.08, t + 0.08, y - 0.11, y + 0.11, -0.3, out, STONE); solid(f, t - 0.02, t + 0.02, y - 0.3, y - 0.1, out - 0.14, out - 0.1, BLACK); }
/** S-shaped wall anchor. */
const anchor = (f: Front, t: number, y: number) => { f.box(t - 0.025, t + 0.025, y - 0.24, y + 0.24, 0, 0.05, BLACK); f.box(t - 0.1, t + 0.1, y + 0.1, y + 0.15, 0, 0.05, BLACK); };
/** Shop pilaster: base, panelled shaft, cap. */
function pilaster(f: Front, t: number, w: number, y1: number) { f.box(t - w / 2, t + w / 2, FOOT, y1, 0, 0.1, PLASTER); f.box(t - w / 2 - 0.03, t + w / 2 + 0.03, FOOT, 0.5, 0, 0.14, PLASTER); f.box(t - w / 2 - 0.04, t + w / 2 + 0.04, y1 - 0.3, y1 - 0.12, 0, 0.16, PLASTER); f.box(t - w * 0.28, t + w * 0.28, 0.75, y1 - 0.5, 0.1, 0.135, PLASTER); }

/** Kalverstraat 138: a narrow brick front with yellow bands, over a white two-storey shopfront. */
function steakhouse(_b: BuildingTools, f: Front) {
  const L = f.len, up = [win(1.47, 1.82, 5.85, 7.3), win(1.47, 1.82, 8.2, 9.7)], shop = win(1.0, 1.55, 0.75, 2.5), door = win(2.45, 0.78, 0, 2.5), mezz = [win(0.52, 0.72, 3.05, 4.6), win(1.47, 0.78, 3.05, 4.6), win(2.42, 0.72, 3.05, 4.6)];
  slabWall(f, rect(0, L, FOOT, 5.2), [shop, {...door, y0: FOOT + 0.02}, ...mezz], PLASTER, 0.2); slabWall(f, rect(0, L, 5.2, 12.0), up, BRICK, 0.2);
  f.glaze(shop, {frame: TRIM, depth: 0.18, lights: 1, bar: 0.06, rail: true}); f.box(0.18, 1.82, FOOT, 0.55, 0, 0.05, BLACK); f.glaze(door, {frame: BLACK, depth: 0.19, lights: 1, transoms: [2.1], bar: 0.1, rail: true}); solid(f, 2.06, 2.84, FOOT, 0.02, -0.2, 0.04, BLACK);
  for (const h of mezz) f.glaze(h, {frame: BLACK, depth: 0.18, lights: 1, bar: 0.05, rail: true});
  for (const t of [0.13, 1.0, 1.94, L - 0.13]) { f.box(t - 0.07, t + 0.07, 3.05, 4.7, 0, 0.09, TRIM); f.box(t - 0.1, t + 0.1, 4.6, 4.76, 0, 0.13, TRIM); }
  letters(f, 'RANCHO STEAKHOUSE', L / 2, 2.62, 0.26, 2.55, 0.08, 0.16, RED); solid(f, 0.12, L - 0.12, 2.56, 2.6, 0.02, 0.14, BLACK);
  f.put(profile([[-0.2, 4.8], [0.1, 4.8], [0.14, 5.05], [0.3, 5.14], [0.3, 5.26], [-0.2, 5.3]], -0.04, L + 0.04), PLASTER);
  for (const h of up) { sash(f, h, 2, [h.y0 + 0.95], null); f.box(0.42, 2.52, h.y1 + 0.02, h.y1 + 0.14, 0, 0.06, TRIM); for (const t of [0.46, 2.48]) f.box(t - 0.06, t + 0.06, h.y0, h.y1, 0, 0.06, TRIM); }
  f.put(profile([[0, 7.45], [0.1, 7.45], [0.32, 7.72], [0.34, 7.84], [0, 7.92]], 0.22, 2.72), STONE);
  for (const y of [5.75, 8.35, 9.1, 10.15]) for (const [a, e] of [[0.02, 0.36], [2.58, L - 0.02]]) f.box(a, e, y, y + 0.22, 0, 0.045, YELLOW);
  for (let k = 0; k < 11; k++) f.box(0.56 + k * 0.18 - 0.05, 0.56 + k * 0.18 + 0.05, 9.76, 10.05, 0, 0.05, k % 2 ? YELLOW : TRIM); f.box(0, L, 10.2, 10.36, 0, 0.1, YELLOW); for (let k = 0; k < 9; k++) f.box(0.1 + k * 0.32, 0.26 + k * 0.32, 10.36, 10.5, 0, 0.08, YELLOW);
  for (const t of [0.2, 1.0, 1.9, L - 0.2]) f.put(profile([[-0.1, 10.6], [0.08, 10.6], [0.16, 11.1], [0.42, 11.3], [0.42, 11.42], [-0.1, 11.42]], t - 0.08, t + 0.08), STONE);
  f.put(profile([[-0.36, 11.4], [0.42, 11.4], [0.52, 11.62], [0.62, 11.72], [0.62, 11.86], [-0.36, 12.12]], -0.05, L + 0.05), STONE);
  const c = 1.75; solid(f, c - 0.62, c + 0.62, 12.0, 12.62, -0.5, 0.18, STONE); f.slab([[c - 0.78, 12.6], [c + 0.78, 12.6], [c, 13.08]], -0.52, 0.28, STONE); beam(f, c, 12.3, 1.3);
  for (const y of [5.6, 7.9]) for (const t of [0.12, L - 0.12]) anchor(f, t, y);
}

/** Kalverstraat 140: dark brick with three window axes under a tall neck gable with scrolls and a round pediment. */
function bellGable(_b: BuildingTools, f: Front) {
  const L = f.len, X = [0.95, 2.52, 4.12], M = 2.52, W = [0.92, 1.16, 1.02];
  const rows = X.flatMap((t, i) => [win(t, W[i], 5.85, 7.8), win(t, W[i], 8.8, 10.35)]), hatch = win(M, 1.1, 11.2, 12.3), shop = win(1.88, 2.4, 0.95, 4.0), door = win(4.1, 0.94, 0.05, 4.0);
  slabWall(f, rect(0, L, FOOT, 4.95), [shop, door], PLASTER, 0.24);
  const half: P2[] = [[2.6, 11.0], [2.6, 11.25], [1.86, 11.45], [1.42, 11.95], [1.2, 12.7], [1.12, 13.35]], neck: P2[] = [[0, 4.95], [L, 4.95], ...half.map(([d, y]) => [Math.min(L, M + d), y] as P2), [M + 0.95, 14.6], [M - 0.95, 14.6], ...[...half].reverse().map(([d, y]) => [Math.max(0, M - d), y] as P2)];
  slabWall(f, neck, [...rows, hatch], DARK, 0.2);
  for (const h of rows) sash(f, h, 2, h.y0 < 8 ? [6.5, 7.15] : [9.6], DARK); sash(f, hatch, 2, [], DARK);
  // stone scrolls on the shoulders, the pediment with its hanging ends, the beam
  f.box(0, L, 10.86, 11.0, 0, 0.1, STONE);
  for (const s of [-1, 1]) { const C = (d: number) => Math.min(L, Math.max(0, M + s * d)), r: P2[] = [[C(2.6), 11.0], [C(1.62), 11.0], [C(1.3), 11.9], [C(1.02), 13.2], [C(1.22), 13.2], [C(1.48), 12.15], [C(1.85), 11.62], [C(2.3), 11.55], [C(2.6), 11.3]]; f.slab(s < 0 ? r : [...r].reverse(), 0, 0.12, STONE); f.put(new T.TorusGeometry(0.24, 0.085, 4, 9).translate(M + s * 2.12, 11.78, 0.02), STONE); f.put(new T.OctahedronGeometry(0.12, 0).translate(M + s * 2.12, 11.78, 0.05), STONE); f.slab(rect(M + s * 1.38 - 0.2, M + s * 1.38 + 0.2, 13.0, 13.5), -0.3, 0.16, STONE); f.put(new T.ConeGeometry(0.17, 0.5, 5).rotateX(Math.PI).translate(M + s * 1.38, 12.78, -0.02), STONE); }
  f.put(profile([[-0.38, 13.45], [0.12, 13.45], [0.3, 13.66], [0.3, 13.86], [-0.38, 13.9]], M - 1.68, M + 1.68), STONE);
  const arc = (r: number, y: number): P2[] => Array.from({length: 11}, (_, k) => { const a = Math.PI * k / 10; return [M + r * Math.cos(a), y + r * 0.92 * Math.sin(a)] as P2; }); f.slab(arc(1.15, 13.89), -0.36, 0.1, DARK); f.slab([...arc(1.3, 13.85), ...arc(1.08, 13.85).reverse()], -0.4, 0.26, STONE); f.put(new T.OctahedronGeometry(0.22, 0).scale(0.8, 1.7, 0.7).translate(M, 15.35, -0.06), STONE);
  beam(f, M, 13.15, 1.5); for (const y of [8.35, 10.62]) for (const t of [0.22, 1.72, 3.33, 4.82]) if (y < 9 || (t > 1 && t < 4)) anchor(f, t, y);
  // white shopfront: a wide window, a deep door and a green-black sign band, under one cornice with the house beside it
  shopWindow(f, shop); f.glaze({...door, y1: 3.0}, {frame: TRIM, depth: 0.22, lights: 1, transoms: [2.75], bar: 0.12, rail: true}); f.box(3.63, 4.57, 3.0, 4.0, -0.22, -0.06, BLACK); letters(f, 'H&B', 4.1, 3.3, 0.36, 0.72, -0.06, 0.02, STONE);
  for (const t of [0.34, 3.35, 4.86]) pilaster(f, t, t > 4.5 ? 0.24 : 0.42, 4.35); shopCornice(f, 0, L);
}
function shopWindow(f: Front, h: Hole) {
  f.glaze({...h, y1: 3.05}, {frame: TRIM, depth: 0.2, lights: 1, bar: 0.07, rail: true}); f.box(h.t - h.w / 2, h.t + h.w / 2, 3.05, 4.0, -0.22, -0.06, BLACK); letters(f, 'HOLLAND & BARRETT', h.t, 3.4, 0.24, h.w * 0.8, -0.06, 0.0, STONE);
  f.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, 0.78, 0.94, 0, 0.12, TRIM); f.box(h.t - h.w / 2, h.t + h.w / 2, FOOT, 0.55, 0, 0.06, BLACK);
}
const shopCornice = (f: Front, t0: number, t1: number) => f.put(profile([[-0.2, 4.4], [0.14, 4.4], [0.18, 4.68], [0.36, 4.78], [0.36, 4.92], [-0.2, 4.98]], t0 - 0.04, t1 + 0.04), PLASTER);

/** Kalverstraat 142: a low red-brown house with a small neck gable. */
function smallGable(_b: BuildingTools, f: Front) {
  const L = f.len, M = 1.72, low = [win(0.86, 0.9, 5.05, 6.75), win(2.45, 0.9, 5.05, 6.75)], mid = [win(0.72, 0.72, 7.65, 8.75), win(M - 0.02, 0.72, 7.35, 8.85), win(2.68, 0.72, 7.65, 8.75)], top = win(M, 0.62, 9.45, 10.2), shop = win(1.35, 2.35, 0.95, 4.0);
  slabWall(f, rect(0, L, FOOT, 4.95), [shop], PLASTER, 0.24);
  slabWall(f, [[0, 4.95], [L, 4.95], [L, 9.5], [3.1, 9.62], [2.72, 9.95], [2.5, 10.5], [2.42, 11.05], [1.02, 11.05], [0.94, 10.5], [0.72, 9.95], [0.34, 9.62], [0, 9.5]], [...low, ...mid, top], BRICK, 0.2);
  for (const h of low) sash(f, h, 2, [5.6, 6.1], BRICK); for (const h of mid) sash(f, h, 2, [8.2], BRICK); sash(f, top, 2, [9.85], null);
  f.box(0.24, 3.16, 8.92, 9.04, 0, 0.08, TRIM); f.box(0, L, 9.4, 9.52, 0, 0.09, STONE);
  for (const s of [-1, 1]) { const r: P2[] = [[M + s * 0.7, 11.05], [M + s * 0.82, 10.4], [M + s * 1.08, 9.9], [M + s * 1.5, 9.62], [M + s * 1.5, 9.8], [M + s * 1.18, 10.08], [M + s * 0.96, 10.5], [M + s * 0.86, 11.05]]; f.slab(s > 0 ? r : [...r].reverse(), -0.36, 0.1, STONE); f.put(new T.TorusGeometry(0.15, 0.06, 4, 8).translate(M + s * 1.5, 9.8, 0.02), STONE); }
  f.put(profile([[-0.38, 11.0], [0.1, 11.0], [0.24, 11.14], [0.24, 11.28], [-0.38, 11.3]], M - 1.0, M + 1.0), STONE); f.slab([[M - 0.92, 11.28], [M + 0.92, 11.28], [M + 0.4, 11.72], [M, 11.85], [M - 0.4, 11.72]], -0.36, 0.16, STONE); beam(f, M, 10.65, 1.3);
  shopWindow(f, shop); for (const t of [2.78, L - 0.18]) pilaster(f, t, 0.34, 4.35); shopCornice(f, 0, L);
}

/** The two steakhouse fronts on the Spui: a neck-gabled house and a plain one, plastered white below. */
function spui(_b: BuildingTools, f: Front) {
  const L = f.len, k = L / 10.9, X = (t: number) => (t - 0.5) * k, S = X(6.58), h = (a: number, e: number, y0: number, y1: number) => win((X(a) + X(e)) / 2, X(e) - X(a), y0, y1);
  const shops = [h(1.75, 4.3, 0.5, 2.35), h(7.3, 10.6, 0.5, 2.35)], door = h(5.25, 6.05, FOOT + 0.02, 2.3), mid = [h(1.6, 2.3, 3.05, 4.8), h(3.0, 4.4, 3.05, 4.8), h(5.15, 5.95, 3.05, 4.8), h(7.3, 9.1, 3.05, 4.8), h(9.7, 10.4, 3.05, 4.8)];
  slabWall(f, rect(0, L, FOOT, 5.95), [...shops, door, ...mid], PLASTER, 0.22);
  const low = [h(1.2, 2.1, 6.4, 8.05), h(3.05, 4.3, 6.4, 8.05), h(4.65, 5.9, 6.4, 8.05)], attic = h(3.5, 5.3, 9.1, 10.9), top = h(4.05, 4.85, 11.75, 12.8), M = X(4.45), wide = h(7.4, 9.3, 6.25, 8.1);
  slabWall(f, [[0, 5.95], [S, 5.95], [S, 11.1], [M + 1.72, 11.35], [M + 1.32, 11.9], [M + 1.08, 12.7], [M + 1.02, 13.6], [M - 1.02, 13.6], [M - 1.08, 12.7], [M - 1.32, 11.9], [M - 1.72, 11.35], [M - 2.15, 11.1], [M - 2.15, 10.1], [0, 10.1]], [...low, attic, top], BRICK, 0.2); slabWall(f, rect(S, L, 5.95, 10.1), [wide], BRICK, 0.2);
  for (const w of low) sash(f, w, 2, [6.95, 7.5], BRICK); sash(f, attic, 2, [9.7, 10.3], BRICK); sash(f, top, 1, [], null); sash(f, wide, 2, [6.9, 7.5], BRICK);
  // gable: coping down the neck, pediment, beam; white gutters over the eaves
  for (const s of [-1, 1]) { const r: P2[] = [[M + s * 1.02, 13.6], [M + s * 1.08, 12.7], [M + s * 1.32, 11.9], [M + s * 1.72, 11.35], [M + s * 1.8, 11.5], [M + s * 1.46, 11.98], [M + s * 1.2, 12.74], [M + s * 1.14, 13.6]]; f.slab(s > 0 ? r : [...r].reverse(), -0.36, 0.06, STONE); solid(f, M + s * 1.95 - 0.2, M + s * 1.95 + 0.2, 11.06, 11.36, -0.36, 0.08, STONE); }
  f.put(profile([[-0.4, 13.55], [0.1, 13.55], [0.24, 13.7], [0.24, 13.82], [-0.4, 13.84]], M - 1.35, M + 1.35), STONE); f.slab([[M - 1.35, 13.82], [M + 1.35, 13.82], [M, 14.5]], -0.38, 0.18, STONE); beam(f, M, 13.25, 1.3);
  for (const [a, e] of [[-0.02, M - 2.15], [S + 0.02, L + 0.02]]) f.put(profile([[-0.36, 9.92], [0.06, 9.92], [0.2, 10.06], [0.2, 10.2], [-0.36, 10.22]], a, e), STONE);
  for (const t of [X(0.9), X(2.6), X(5.95), X(7.0), X(10.9)]) f.box(t - 0.02, t + 0.02, 8.3, 9.0, 0, 0.05, BLACK);
  // plaster cornice on brackets, big red letters, black awnings with the name
  f.put(profile([[-0.2, 5.62], [0.1, 5.62], [0.16, 5.86], [0.3, 5.94], [0.3, 6.04], [-0.2, 6.08]], -0.04, L + 0.04), PLASTER); for (const t of [0.25, X(4.55), S - 0.2, S + 0.25, L - 0.25]) f.box(t - 0.12, t + 0.12, 5.36, 5.64, 0, 0.14, PLASTER);
  letters(f, 'RANCHO', X(4.0), 5.0, 0.5, 1.9, 0.06, 0.16, RED); letters(f, 'STEAKHOUSE', X(8.9), 5.0, 0.5, 2.95, 0.06, 0.16, RED);
  for (const w of mid) f.glaze(w, {frame: BLACK, depth: 0.18, lights: w.w > 1.2 ? 2 : 1, bar: 0.06, rail: true}); for (const w of shops) { f.glaze(w, {frame: BLACK, depth: 0.2, lights: 2, bar: 0.06, rail: true}); f.box(w.t - w.w / 2 - 0.1, w.t + w.w / 2 + 0.1, 0.38, 0.5, 0, 0.12, PLASTER); } f.glaze(door, {frame: BLACK, depth: 0.2, lights: 1, transoms: [2.05], bar: 0.12, rail: true});
  for (const [a, e] of [[0.95, 4.7], [6.8, 11.1]]) { f.put(profile([[0, 2.42], [0.72, 2.42], [0.72, 2.66], [0.06, 2.95], [0, 2.95]], X(a), X(e)), BLACK); letters(f, 'RANCHO STEAKHOUSE', (X(a) + X(e)) / 2, 2.47, 0.15, 2.0, 0.72, 0.76, STONE); }
  for (const t of [X(1.32), X(4.6), X(6.55)]) { f.box(t - 0.2, t + 0.2, 1.15, 1.95, 0, 0.09, YELLOW); f.box(t - 0.15, t + 0.15, 1.2, 1.9, 0.09, 0.13, BLACK); }
  f.box(0, X(5.2), FOOT, 0.32, 0, 0.05, BLACK); f.box(X(6.1), L, FOOT, 0.32, 0, 0.05, BLACK); f.box(S - 0.05, S + 0.05, 2.0, 9.8, 0, 0.11, BLACK);
  solid(f, S - 0.36, S - 0.28, 3.75, 4.7, 0.1, 0.66, BLACK); f.box(S - 0.42, S - 0.36, 3.9, 4.5, 0.16, 0.6, RED); 
}

/** The black warehouse on the Spui: four loading doors on the axis under a steep gable with a square top, small white windows beside them. */
function warehouse(_b: BuildingTools, f: Front) {
  const L = f.len, M = L / 2, E = 8.3;
  const small = [[1.55, 1.1, 3.0, 4.1], [5.5, 0.8, 3.0, 4.1], [1.55, 1.1, 5.6, 6.65], [5.95, 1.1, 5.6, 6.65], [1.7, 0.66, 7.9, 8.75], [5.7, 0.7, 7.9, 8.75]].map(([t, w, y0, y1]) => win(t, w, y0, y1)), foot = [win(1.6, 1.8, FOOT + 0.02, 1.85), win(3.85, 1.3, FOOT + 0.02, 1.85), win(5.95, 1.5, 0.3, 1.85)], loads = [win(M, 1.44, 2.1, 4.15), win(M, 1.4, 4.85, 6.7), win(M, 1.36, 7.25, 9.2), win(M, 0.92, 9.75, 11.6)], side = win(L - 0.5, 0.72, 2.2, 4.25);
  slabWall(f, [[0, FOOT], [L, FOOT], [L, E], [M + 0.68, 13.55], [M + 0.68, 14.2], [M - 0.68, 14.2], [M - 0.68, 13.55], [0, E]], [...small, ...foot, ...loads, side], INK, 0.2);
  for (const h of small) sash(f, h, 2, [(h.y0 * 2 + h.y1) / 3, (h.y0 + h.y1 * 2) / 3], INK);
  for (const h of foot) f.glaze(h, {frame: BLACK, depth: 0.2, lights: 2, bar: 0.06, rail: true}); f.box(0.55, 2.62, 1.85, 1.98, 0, 0.05, INK); for (const t of [0.62, 3.1]) f.box(t - 0.07, t + 0.07, 0, 1.85, 0, 0.05, STONE);
  // plank doors under white lintels, with stone stubs where the hinges sit
  for (const h of [...loads, side]) {
    f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), [], -0.12, LEAF); for (let k = 1; k < 6; k++) { const t = h.t - h.w / 2 + h.w * k / 6; f.box(t - 0.012, t + 0.012, h.y0, h.y1, -0.12, -0.08, k === 3 ? BLACK : LEAF); }
    f.slab([[h.t - h.w / 2 - 0.02, h.y1], [h.t + h.w / 2 + 0.02, h.y1], [h.t + h.w / 2 + 0.16, h.y1 + 0.38], [h.t - h.w / 2 - 0.16, h.y1 + 0.38]], 0, 0.14, TRIM); if (h === side) continue;
    for (const s of [-1, 1]) for (const y of [h.y0 + 0.02, h.y1 - 0.3]) f.box(h.t + s * (h.w / 2 + 0.2) - 0.15, h.t + s * (h.w / 2 + 0.2) + 0.15, y, y + 0.2, 0, 0.09, TRIM);
  }
  // gable edges, the ledges at their feet, the square top, beam and anchors
  for (const s of [-1, 1]) { const r: P2[] = [[M + s * (M - 0.02), E], [M + s * (M + 0.08), E + 0.12], [M + s * 0.72, 13.75], [M + s * 0.68, 13.5]]; f.slab(s > 0 ? r : [...r].reverse(), -0.38, 0.1, INK); solid(f, M + s * (M - 0.2) - 0.3, M + s * (M - 0.2) + 0.3, E - 0.12, E + 0.04, -0.36, 0.16, TRIM); f.box(M + s * 0.86 - 0.08, M + s * 0.86 + 0.08, 12.1, 12.2, 0, 0.08, TRIM); }
  solid(f, M - 0.8, M + 0.8, 14.1, 14.34, -0.42, 0.12, INK); beam(f, M, 12.4, 1.6); for (const [t, y] of [[2.55, 7.0], [4.75, 7.0], [0.35, 4.6], [2.65, 9.6], [4.65, 9.6], [2.9, 11.2], [4.4, 11.2]]) anchor(f, t, y);
  // glazed screen before the door at the west side
  solid(f, 5.3, 5.36, FOOT, 1.0, 0.1, 1.5, BLACK); solid(f, 5.32, 5.35, 1.0, 1.75, 0.14, 1.46, 'glass'); solid(f, 5.3, 5.36, 1.72, 1.8, 0.1, 1.5, BLACK);
}
