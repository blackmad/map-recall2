import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {letters, slabWall, solid} from './shell-front-kit';
import source from './batavia-prins-hendrikkade-footprints.json';

/**
 * GEBOUW BATAVIA (BAG pand 0363100012171926, BAG year 1703, rijksmonument 518460): a narrow Amsterdam School office of very
 * dark purple-brown brick, with one front on the Prins Hendrikkade and one standing in the water of the Oudezijds Kolk.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts), set back 0.4 m behind the two fronts, which are
 * walls of their own with the windows cut in. The 0.48 m set-back of the entrance bay in the BAG outline is only the porch.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the BAG lines: recording_2025-06-17_08-04-10_03815 and
 * b_20250114_1026_Track01_Sphere_00083 for the Prins Hendrikkade (scaled 1.06 so the ridge meets the 3DBAG roof),
 * b_20250108_1349_Track19_Sphere_00446 and TMX7316010203-003009_pano_0003_000036 for the Kolk,
 * TMX7316010203-001981_pano_0000_000399 (from the water) for its foot. `t` runs from the viewer's left.
 */
type Src = {nativeRing: number[][]; facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const BRICK: Col = 'brick', RIB: Col = 'red', CARVED: Col = 'sandstone', FRAME: Col = 'frame', IRON: Col = 'bronze', TILES: Col = 'copper', CREAM: Col = 'pink', GILT: Col = 'gold';
const KADE: P2[] = [[-1.361, -10.794], [-9.46, -9.097]], KOLK: P2[] = [[10.91, 19.06], [15.93, 14.86]];
const win = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
const axes = (first: number, pitch: number) => Array.from({length: 5}, (_, k) => first + k * pitch);

export function buildBataviaPrinsHendrikkade(_w: number, _d: number, b: BuildingTools) {
  addShell(b, {...src, surfaces: src.surfaces.map(q => ({...q, rings: q.rings.map(r => r.map(behind))}))} as never, {wall: 'brick', roof: 'slate'});
  kade(b, new Front(b, KADE[0], KADE[1]));
  kolk(new Front(b, KOLK[0], KOLK[1]));
}

/** Shell corners up to 0.6 m behind a front (the porch, the crooked corners) all brought to 0.4 m behind it. */
function behind(p: number[]): number[] {
  for (const [[ax, az], [ex, ez]] of [KADE, KOLK]) {
    const l = Math.hypot(ex - ax, ez - az), tx = (ex - ax) / l, tz = (ez - az) / l, s = (p[0] - ax) * tx + (p[2] - az) * tz, o = (p[2] - az) * tx - (p[0] - ax) * tz;
    if (s < -0.2 || s > l + 0.2 || o < -0.6 || o > 0.2) continue;
    return [ax + tx * s + tz * 0.4, p[1], az + tz * s - tx * 0.4];
  }
  return p;
}

/** A side profile [o, y] run from t0 to t1 as a closed solid. */
function profile(p: P2[], t0: number, t1: number) {
  const g = new T.ExtrudeGeometry(new T.Shape(p.map(q => new T.Vector2(...q))), {depth: t1 - t0, bevelEnabled: false, curveSegments: 1});
  return g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0))).translate(t1, 0, 0);
}

interface Grid {xs: number[]; w: number; rows: [number, number][]; bar: number[]; heads: [number, number]; ribs: [number, number]; figures: [number, number]}

/** The three lower storeys both fronts share: windows in tall bays between slender piers, carved brick below them, pleated heads above. */
function bays(f: Front, g: Grid) {
  const p = g.xs[1] - g.xs[0], half = (p - g.w) / 2 - 0.02, y0 = g.rows[0][0], top = g.heads[1];
  g.rows.forEach(([a, e], i) => { for (const t of g.xs) f.glaze(win(t, g.w, a, e), {frame: FRAME, depth: 0.22, lights: 1, transoms: [g.bar[i]], bar: 0.05, rail: true}); });
  for (let k = 0; k <= 5; k++) {
    const t = g.xs[0] - p / 2 + k * p, s0 = k === 0 ? t : t - half, s1 = k === 5 ? t : t + half;
    f.box(s0, s1, y0, g.heads[0] + 0.12, 0, 0.12, BRICK);
    f.put(profile([[0, g.heads[0] - 0.15], [0.12, g.heads[0] - 0.15], [0.24, g.heads[0] + 0.15], [0.24, top], [0, top]], s0, s1), BRICK);
  }
  for (const t of g.xs) {
    // under the second storey: stacked, stepped brick ornament
    const [r0, r1] = g.ribs, step = (r1 - r0 - 0.16) / 6;
    f.box(t - 0.06, t + 0.06, r0 + 0.08, r1 - 0.08, 0, 0.1, RIB);
    for (let k = 0; k < 6; k++) { const w = k % 2 ? 0.13 : 0.21; f.box(t - w, t + w, r0 + 0.08 + k * step, r0 + 0.08 + (k + 0.55) * step, 0, 0.065, CARVED); }
    // under the third storey: a head on its shoulders below a hanging of ribs
    const [q0, q1] = g.figures, h = q1 - q0;
    f.box(t - 0.2, t + 0.2, q0 + 0.05, q0 + 0.22 * h, 0, 0.1, CARVED); f.box(t - 0.12, t + 0.12, q0 + 0.22 * h, q0 + 0.52 * h, 0, 0.15, CARVED); f.box(t - 0.16, t + 0.16, q0 + 0.52 * h, q0 + 0.62 * h, 0, 0.1, RIB);
    for (const s of [-0.19, -0.065, 0.065, 0.19]) f.box(t + s - 0.035, t + s + 0.035, q0 + 0.68 * h, q1 - 0.05, 0, 0.07, RIB);
    // pleated brick over the top windows, each course further out
    for (const s of [-0.24, -0.12, 0, 0.12, 0.24]) f.put(profile([[0, g.heads[0] + 0.04], [0.05, g.heads[0] + 0.04], [0.2, top - 0.06], [0, top - 0.06]], t + s - 0.04, t + s + 0.04), RIB);
  }
  f.box(g.xs[0] - p / 2, g.xs[4] + p / 2, top, top + 0.08, 0, 0.3, RIB);
}

/** Leaded, coloured upper lights on the water side: strips of green and yellow glass. */
function leaded(f: Front, t: number, w: number, y0: number, y1: number) {
  for (const [s, c] of [[-0.18, 'ochre'], [0, 'green'], [0.18, 'ochre']] as [number, Col][]) f.face(rect(t + s - w * 0.1, t + s + w * 0.1, y0, y1), [], -0.155, c);
}

function kade(b: BuildingTools, f: Front) {
  const L = f.len, xs = axes(1.02, 0.884), W = 0.64, top = axes(1.1, 0.83);
  const rows: [number, number][] = [[5.3, 7.3], [9.15, 11.3], [12.95, 15.1]], attic: [number, number] = [16.75, 18.7];
  const door = win(2.75, 2.4, 0.02, 2.95), slits = [win(1.12, 0.3, 0.9, 2.7), win(4.42, 0.3, 0.9, 2.7)];
  slabWall(f, rect(0, L, -0.3, 20.2), [door, ...slits, ...rows.flatMap(([a, e]) => xs.map(t => win(t, W, a, e))), ...top.map(t => win(t, 0.55, ...attic))], BRICK, 0.22);
  bays(f, {xs, w: W, rows, bar: [6.2, 10.1, 13.95], heads: [15.12, 15.75], ribs: [7.5, 9.0], figures: [11.5, 12.8]});
  for (const t of top) f.glaze(win(t, 0.55, ...attic), {frame: FRAME, depth: 0.2, lights: 1, transoms: [17.35], bar: 0.05, rail: true});
  f.box(0.62, 4.9, 16.6, 16.72, 0, 0.06, RIB);
  // the row of round brick tongues under the tiled eave, and the steep tiled roof edge behind it
  for (let k = 0; k < 11; k++) { const t = 0.82 + k * 0.42; f.put(new T.CylinderGeometry(0.17, 0.12, 0.62, 8).translate(t, 19.72, 0.03), RIB); }
  f.box(0.6, 5.3, 20.03, 20.16, 0, 0.22, RIB);
  f.put(profile([[-0.42, 20.2], [0.1, 20.17], [0.1, 20.2], [-0.42, 21.56]], 0.56, 7.4), TILES);
  for (const y of [20.45, 20.75, 21.05, 21.33]) { const o = 0.1 - 0.52 * (y - 20.2) / 1.36; f.put(profile([[o - 0.08, y], [o + 0.045, y - 0.04], [o + 0.0, y + 0.06]], 0.56, 7.4), TILES); }
  // the corner pier rising to a rounded head, and the step in the wall right of the windows
  solid(f, 0.02, 0.54, 20.0, 21.35, -0.38, 0.12, BRICK); f.put(new T.CylinderGeometry(0.26, 0.26, 0.54, 10).rotateX(Math.PI / 2).translate(0.28, 21.35, -0.15), BRICK); f.box(0.02, 0.4, 16, 20.0, 0, 0.12, BRICK);
  f.box(5.32, 5.56, 3.2, 20.2, 0, 0.12, BRICK); f.box(5.56, 5.76, 3.2, 20.2, 0, 0.06, BRICK);
  entrance(f, door, slits); shaft(f, 6.87);
  f.box(5.74, L - 0.02, 20.1, 20.24, 0, 0.08, RIB); void b;
}

/** Oak doors, iron grilles, and the ribbed brick hood with its two lions and gilt name. */
function entrance(f: Front, door: Hole, slits: Hole[]) {
  f.glaze({...door, w: 2.38}, {frame: 'ochre', depth: 0.2, lights: 2, transoms: [2.62], bar: 0.16, rail: true});
  for (const s of [-1, 1]) {
    const c = door.t + s * 0.58; f.box(c - 0.58, c + 0.58, 0.14, 1.2, -0.2, -0.1, 'ochre'); f.box(c - 0.34, c + 0.34, 0.3, 1.05, -0.1, -0.06, 'ochre');
    for (const y of [1.65, 2.1]) f.box(c - 0.46, c + 0.46, y - 0.025, y + 0.025, -0.2, -0.12, 'ochre'); f.box(c - 0.025, c + 0.025, 1.2, 2.56, -0.2, -0.12, 'ochre');
  }
  for (const h of slits) { f.glaze(h, {frame: IRON, depth: 0.2, lights: 1, bar: 0.03, rail: true}); for (let y = h.y0 + 0.15; y < h.y1; y += 0.3) f.slab([[h.t - 0.13, y], [h.t, y - 0.1], [h.t + 0.13, y], [h.t, y + 0.1]], -0.02, 0.06, IRON); }
  const y0 = 3.18, y1 = 5.15, m = 2.75;
  f.box(0.42, 5.1, y0, y1, 0, 0.2, BRICK); f.box(m - 1.15, m + 1.15, y0 + 0.12, y1 - 0.02, 0.2, 0.3, CARVED);
  for (const [a, e] of [[0.36, m - 1.2], [m + 1.2, 5.16]]) for (let k = 0; k < 9; k++) f.box(a, e, y0 + 0.1 + k * 0.2, y0 + 0.21 + k * 0.2, 0.2, 0.34 + 0.12 * Math.sin((k + 0.5) / 9 * Math.PI), RIB);
  f.dentils(0.45, 5.07, y0 - 0.14, y0, 0.2, 0.55, 0.24, RIB);
  letters(f, 'GEBOUW', m, 4.36, 0.4, 1.85, 0.3, 0.36, GILT); letters(f, 'BATAVIA', m, 3.72, 0.4, 1.9, 0.3, 0.36, GILT);
  // lions sitting on the ribbed ends: haunches, chest, maned head, muzzle
  for (const t of [0.86, 4.64]) {
    f.put(new T.BoxGeometry(0.62, 0.36, 0.34).translate(t, y1 + 0.18, 0.2), CARVED); f.put(new T.CylinderGeometry(0.17, 0.27, 0.5, 8).translate(t, y1 + 0.42, 0.22), CARVED);
    f.put(new T.IcosahedronGeometry(0.27, 1).translate(t, y1 + 0.72, 0.26), RIB); f.put(new T.BoxGeometry(0.2, 0.17, 0.2).translate(t, y1 + 0.67, 0.5), CARVED);
    for (const s of [-1, 1]) f.put(new T.BoxGeometry(0.12, 0.3, 0.16).translate(t + s * 0.2, y1 + 0.15, 0.4), CARVED);
  }
}

/** The stair: a round bay of curved glass and ribbed brick by turns, over a stepped black gateway. */
function shaft(f: Front, t: number) {
  const r = 0.36, out = 0.3, lights: [number, number][] = [[5.25, 7.4], [9.3, 11.55], [13.25, 15.5], [16.95, 19.2]];
  const drum = (rad: number, y0: number, y1: number, d: number, c: Col) => f.put(new T.CylinderGeometry(rad, rad, y1 - y0, 12, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, d / rad).translate(t, (y0 + y1) / 2, 0), c);
  for (const [y0, y1] of lights) {
    drum(r - 0.02, y0, y1, out - 0.02, 'glass');
    for (const y of [y0, (y0 + y1) / 2, y1 - 0.06]) drum(r + 0.02, y, y + 0.06, out + 0.02, FRAME);
    for (const s of [-1, 1]) f.box(t + s * r - 0.045, t + s * r + 0.045, y0, y1, 0, 0.09, FRAME);
  }
  const spans: [number, number][] = [[2.7, 5.25], [7.46, 9.3], [11.61, 13.25], [15.56, 16.95]];
  for (const [y0, y1] of spans) { drum(r, y0, y1, out, BRICK); for (let y = y0 + 0.08; y < y1 - 0.08; y += 0.2) drum(r + 0.045, y, y + 0.1, out + 0.045, RIB); }
  // the zinc box over the stair, with its light
  f.box(t - 0.4, t + 0.4, 19.26, 19.9, 0, 0.36, 'greyBrick'); f.box(t - 0.46, t + 0.46, 19.9, 19.97, 0, 0.44, 'greyBrick');
  // gateway: brick stepping inward over black iron doors
  f.box(t - 0.6, t + 0.6, 0, 1.75, 0, 0.05, IRON); for (let k = 0; k < 5; k++) f.box(t - 0.78 + k * 0.1, t + 0.78 - k * 0.1, 1.75 + k * 0.19, 1.94 + k * 0.19, 0, 0.16, k % 2 ? BRICK : RIB);
  for (const s of [-1, 1]) f.box(t + s * 0.7 - 0.08, t + s * 0.7 + 0.08, -0.3, 1.75, 0, 0.16, RIB); for (let k = 0; k < 6; k++) f.box(t - 0.5 + k * 0.2 - 0.02, t - 0.5 + k * 0.2 + 0.02, 0.1, 1.7, 0.05, 0.09, IRON);
}

function kolk(f: Front) {
  const L = f.len, xs = axes(1.38, 0.853), W = 0.6, top = axes(1.45, 0.805), FOOT = -3.0;
  const rows: [number, number][] = [[5.07, 7.1], [8.78, 10.87], [12.47, 14.48]], bar = [6.07, 9.85, 13.45], attic: [number, number] = [16.23, 18.0];
  const side = [win(1.46, 0.76, 1.28, 2.9), win(4.62, 0.76, 1.28, 2.9)], cafe = win(3.03, 1.86, 0.62, 2.95), cellar = [win(1.46, 0.76, -1.6, -0.45), win(3.03, 1.86, -1.6, -0.5)];
  slabWall(f, rect(0, L, FOOT, 19.15), [...side, cafe, ...cellar, ...rows.flatMap(([a, e]) => xs.map(t => win(t, W, a, e))), ...top.map(t => win(t, 0.53, ...attic))], BRICK, 0.22);
  bays(f, {xs, w: W, rows, bar, heads: [14.52, 15.25], ribs: [7.45, 8.7], figures: [11.1, 12.3]});
  rows.forEach(([, e], i) => { for (const t of xs) leaded(f, t, W - 0.1, bar[i] + 0.05, e - 0.06); });
  for (const t of top) f.glaze(win(t, 0.53, ...attic), {frame: FRAME, depth: 0.2, lights: 1, transoms: [16.9], bar: 0.05, rail: true});
  // the ribbed brick band with the gilt name
  f.box(0.8, 5.24, 3.35, 4.95, 0, 0.16, BRICK); f.box(0.74, 5.3, 4.83, 4.98, 0.16, 0.26, RIB); f.dentils(0.8, 5.24, 3.36, 3.72, 0.13, 0.55, 0.06, RIB, 0.16); f.dentils(0.8, 5.24, 4.5, 4.83, 0.13, 0.55, 0.06, RIB, 0.16); f.box(0.74, 5.3, 3.24, 3.36, 0, 0.26, RIB);
  letters(f, 'GEBOUW BATAVIA', 3.02, 3.9, 0.43, 3.6, 0.16, 0.22, GILT);
  // cafe: cream frames in the brick, a dark name board over the window and the green sign below it
  for (const h of [...side, cellar[0]]) { f.glaze(h, {frame: CREAM, depth: 0.2, lights: 1, bar: 0.09, rail: true}); f.surround(h, CREAM, 0.05, 0.05); }
  f.glaze({...cafe, y1: 2.1}, {frame: CREAM, depth: 0.2, lights: 1, bar: 0.08, rail: true}); f.face(rect(2.68, 2.76, 0.7, 2.02), [], -0.13, CREAM); f.surround(cafe, CREAM, 0.05, 0.05);
  f.box(cafe.t - 0.93, cafe.t + 0.93, 2.1, 2.95, -0.22, -0.04, IRON); letters(f, 'CAFE BATAVIA 1920', cafe.t, 2.62, 0.17, 1.5, -0.04, 0.0, CREAM); letters(f, 'PRINS HENDRIKKADE 85', cafe.t, 2.3, 0.13, 1.4, -0.04, 0.0, CREAM);
  f.box(cafe.t - 0.95, cafe.t + 0.95, -0.46, 0.55, 0, 0.09, IRON); letters(f, 'Grolsch', cafe.t, -0.14, 0.5, 1.4, 0.09, 0.14, 'green');
  f.glaze(cellar[1], {frame: CREAM, depth: 0.2, lights: 3, bar: 0.07, rail: true}); f.box(4.28, 5.0, -1.6, -0.45, 0, 0.3, CREAM);
  for (const t of [0.93, 5.12]) f.box(t - 0.05, t + 0.05, -1.7, 3.24, 0, 0.1, RIB);
  // roof edge, the white gutter with its two hoppers and long pipe, the wooden fenders in the water
  f.box(-0.04, L + 0.04, 18.92, 19.05, 0, 0.08, RIB);
  f.put(new T.CylinderGeometry(0.055, 0.055, 5.1, 6).rotateZ(Math.PI / 2 + 0.035).translate(3.0, 18.4, 0.09), CREAM);
  for (const [t, y] of [[0.46, 18.55], [5.56, 18.75]]) f.box(t - 0.1, t + 0.1, y - 0.14, y + 0.14, 0, 0.18, CREAM); f.column(0.46, 0.09, -2.6, 18.45, 0.055, CREAM, 6);
  for (let k = 0; k < 6; k++) f.box(0.3 + k * 1.05, 0.55 + k * 1.05, FOOT, -1.75, 0, 0.24, RIB); f.box(0, L, -2.2, -2.02, 0, 0.12, RIB);
}
