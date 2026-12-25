/**
 * IN 'T AEPJEN, Zeedijk 1 (BAG pand 0363100012177880, BAG 1550; rijksmonument 6500): one of the two timber-fronted houses left in
 * Amsterdam. A cream shopfront with the cafe's name in script on dark glass; a tarred black timber storey leaning out over it; a
 * weathered blue-grey boarded storey further out with a row of small windows; an upright-boarded loft under a deep gutter, with its
 * hoisting hatch between two big black side boards and small dormers on the roof.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the BAG line: b_20250114_1026_Track08_Sphere_00126 (square on, close:
 * widths and the shopfront), recording_2025-06-30_05-16-46_01845 and TMX7316010203-001177_pano_0000_000216 (from 9 m: heights and the
 * loft). Sizes are corrected for how far each storey hangs forward. The eave at 12 m and the ridge at 15.8 m, running along the street, are
 * the 3DBAG shell (CC BY 4.0), which stands 0.4 m behind the front.
 *
 * `t` runs from the viewer's left along the front, `o` outward from the shopfront.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {letters, slabWall, solid} from './shell-front-kit';
import type {Frame} from './nearbar-kit';
import {signText} from './wallen-more-kit';
import source from './in-t-aepjen-footprints.json';

const src = source as unknown as {surfaces: Surface[]};
const TAR: Col = 'dark', BOARD: Col = 'pink', WORN: Col = 'green', POST: Col = 'greyBrick', CREAM: Col = 'sandstone', SASH: Col = 'frame', BLACK: Col = 'bronze', TILE: Col = 'slate';
const A: P2 = [-3.95, -2.93], E: P2 = [0.12, 2.81];
/** How far the tarred storey, the blue-grey storey and the gutter hang out. */
const ONE = 0.45, TWO = 0.95, GUTTER = 1.3;
const win = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});

export function buildInTAepjen(_w: number, _d: number, b: BuildingTools) {
  const f = new Front(b, A, E), L = f.len;
  addShell(b, {...src, facadeRing: [], surfaces: src.surfaces.map(s => ({...s, rings: s.rings.map(r => r.map(p => behind(f, p)))}))} as never, {wall: 'brick', roof: TILE});
  shopfront(b, f, L); tarredStorey(f, L); boardedStorey(f, L); loft(f, L); dormers(f); sideWalls(f, L); sign(b, f);
}

/** Shell corners near the street line all brought to 0.4 m behind it. */
function behind(f: Front, p: number[]): number[] {
  const tx = (E[0] - A[0]) / f.len, tz = (E[1] - A[1]) / f.len, x = p[0] - A[0], z = p[2] - A[1], s = x * tx + z * tz, o = z * tx - x * tz;
  if (s < -0.4 || s > f.len + 0.4 || Math.abs(o) > 0.6) return p;
  const [nx, nz] = f.at(Math.min(f.len, Math.max(0, s)), -0.4); return [nx, p[1], nz];
}
/** A side profile [o, y] run from t0 to t1 as a closed solid. */
function profile(p: P2[], t0: number, t1: number) {
  const g = new T.ExtrudeGeometry(new T.Shape(p.map(q => new T.Vector2(...q))), {depth: t1 - t0, bevelEnabled: false, curveSegments: 1});
  return g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0))).translate(t1, 0, 0);
}
const BAYS: [number, number][] = [[0.28, 1.36], [1.6, 2.72], [4.36, 5.46], [5.72, 6.72]];

/** Cream posts, dark glass with half shutters, a double door, and two grated cellar windows. */
function shopfront(b: BuildingTools, f: Front, L: number) {
  const on: Frame = {origin: [A[0], A[1]], tangent: [(E[0] - A[0]) / L, (E[1] - A[1]) / L], n: [-(E[1] - A[1]) / L, (E[0] - A[0]) / L]};
  const windows = BAYS.map(([a, e]) => win((a + e) / 2, e - a, 0.95, 4.2)), door = win(3.54, 1.12, 0.12, 4.2), cellars = [win(0.86, 0.95, 0.12, 0.66), win(2.16, 0.8, 0.12, 0.66), win(5.4, 1.1, 0.12, 0.66)];
  slabWall(f, rect(0, L, -0.3, 4.42), [...windows, door, ...cellars], CREAM, 0.24);
  windows.forEach((h, i) => {
    f.glaze(h, {frame: SASH, depth: 0.2, lights: 1, transoms: [3.02], bar: 0.075, rail: true});
    f.box(h.t - h.w / 2 + 0.03, h.t + h.w / 2 - 0.03, 0.97, 1.68, -0.2, -0.05, TAR); f.slab([[h.t - h.w / 2 + 0.05, 1.68], [h.t + h.w / 2 - 0.05, 1.68], [h.t + h.w / 2 - 0.2, 1.8], [h.t, 1.76], [h.t - h.w / 2 + 0.2, 1.8]], -0.18, -0.06, TAR);
    for (let k = 1; k < 9; k++) { const t = h.t - h.w / 2 + 0.03 + k * (h.w - 0.06) / 9; f.box(t - 0.008, t + 0.008, 1.02, 1.62, -0.05, -0.012, BLACK); }
    signText(b, on, i % 2 ? "In 't Aepjen" : 'Café', h.t, 2.02, -0.165, {width: i % 2 ? 0.86 : 0.5, height: 0.34, d: 0.02, colour: 'gold'});
    // on the shelf behind the upper light: jars, a brass pot, the monkeys the cafe is named after
    for (const [dt, r, hh] of [[-0.3, 0.1, 0.24], [0.02, 0.07, 0.34], [0.3, 0.12, 0.2]] as const) f.put(new T.CylinderGeometry(r * 0.7, r, hh, 7).scale(1, 1, 0.25).translate(h.t + dt * h.w, 3.08 + hh / 2, -0.16), dt === 0.02 ? 'greyBrick' : 'ochre');
  });
  f.glaze(door, {frame: TAR, depth: 0.22, lights: 2, transoms: [2.94], bar: 0.11, rail: true}); f.box(door.t - 0.54, door.t + 0.54, 0.14, 0.98, -0.22, -0.1, TAR); for (const s of [-1, 1]) f.box(door.t + s * 0.27 - 0.17, door.t + s * 0.27 + 0.17, 0.28, 0.84, -0.1, -0.06, TAR); f.box(door.t - 0.56, door.t + 0.56, 2.86, 3.0, -0.2, 0.03, CREAM); f.box(door.t - 0.66, door.t + 0.66, -0.3, 0.12, 0, 0.16, 'stone');
  for (const h of cellars) { f.glaze(h, {frame: TAR, depth: 0.16, lights: 1, bar: 0.05, rail: true}); for (let k = 1; k < 6; k++) f.face(rect(h.t - h.w / 2 + k * h.w / 6 - 0.012, h.t - h.w / 2 + k * h.w / 6 + 0.012, h.y0 + 0.04, h.y1 - 0.04), [], -0.08, BLACK); }
  // slim posts with a cap under the beam and a shoe on the sill
  for (const t of [0.14, 1.48, 2.85, 4.23, 5.59, 6.88]) { f.box(t - 0.09, t + 0.09, 0.8, 4.4, 0, 0.09, CREAM); f.box(t - 0.12, t + 0.12, 3.86, 3.97, 0, 0.13, CREAM); f.put(profile([[0.05, 4.0], [0.1, 4.0], [0.24, 4.34], [0.24, 4.42], [0.05, 4.42]], t - 0.07, t + 0.07), CREAM); }
  for (const [a, e] of [[0, 2.98], [4.1, L]]) f.put(profile([[0, 0.7], [0.13, 0.72], [0.16, 0.8], [0.13, 0.86], [0, 0.9]], a, e), CREAM);
}

/** A closed box storey hanging forward: front board wall with openings, floor beam below, boards at both ends. */
function storey(f: Front, L: number, o: number, y0: number, y1: number, holes: Hole[], c: Col, depth: number) {
  const ring = rect(-0.02, L + 0.02, y0, y1);
  f.wall(ring, holes, c, o, depth); f.rim(ring, o - 0.3, o, c); const back = ring.map(([t, y]) => [t, y, o - 0.3] as [number, number, number]); f.quad(back[1], back[0], back[3], back[2], c);
  solid(f, -0.02, L + 0.02, y0, y0 + 0.2, -0.36, o - 0.29, TAR); solid(f, -0.02, L + 0.02, y1 - 0.2, y1, -0.36, o - 0.29, TAR);
}

/** The tarred storey: heavy posts, small-paned sashes over panelled parapets, a sagging beam at its foot. */
function tarredStorey(f: Front, L: number) {
  const o = ONE, y0 = 4.42, y1 = 7.85, holes = [win(1.02, 0.8, 5.85, 7.45), win(2.1, 0.8, 5.85, 7.45), win(3.9, 1.5, 5.85, 7.45), win(5.95, 1.5, 5.85, 7.45)];
  storey(f, L, o, y0, y1, holes, TAR, 0.18);
  for (const h of holes) {
    f.glaze(h, {frame: SASH, depth: 0.15, lights: h.w > 1 ? 4 : 2, transoms: [6.28, 6.76], bar: 0.045, rail: true}, o); f.box(h.t - h.w / 2, h.t + h.w / 2, 6.72, 6.8, o - 0.1, o - 0.03, TAR);
  }
  f.put(profile([[0.1, 4.36], [0.36, 4.36], [o + 0.14, 4.62], [o + 0.14, 5.0], [0.1, 5.04]], -0.06, L + 0.06), TAR);
  for (const [a, e] of [[0.42, 2.66], [3.08, 4.72], [5.14, 6.76]]) {
    f.box(a, e, 5.64, 5.76, o, o + 0.2, TAR); f.box(a + 0.03, e - 0.03, 5.5, 5.56, o, o + 0.08, POST); for (const y of [5.06, 5.28]) f.box(a + 0.04, e - 0.04, y, y + 0.2, o, o + 0.05, POST);
  }
  // posts, with carved braces carrying the next storey
  for (const [t, w] of [[0.2, 0.36], [2.87, 0.34], [4.93, 0.34], [6.86, 0.32]]) {
    f.box(t - w / 2, t + w / 2, 5.0, 7.62, o, o + 0.09, TAR); f.put(profile([[o, 6.95], [o + 0.12, 6.95], [o + 0.16, 7.3], [TWO - 0.02, 7.7], [TWO - 0.02, 7.86], [o, 7.86]], t - 0.08, t + 0.08), TAR); f.box(t - 0.03, t + 0.03, 7.0, 7.62, o + 0.09, o + 0.14, POST);
  }
}

/** The boarded storey: weathered lap boards, a post at each beam, a row of small dark openings with paned lights over them. */
function boardedStorey(f: Front, L: number) {
  const o = TWO, y0 = 7.85, y1 = 10.98, cols: [number, number][] = [[1.42, 1.96], [2.08, 2.66], [2.98, 3.52], [3.66, 4.2], [4.38, 4.94], [5.2, 5.72]];
  const low = cols.map(([a, e]) => win((a + e) / 2, e - a, 9.12, 9.74)), high = cols.map(([a, e]) => win((a + e) / 2, e - a, 9.96, 10.54));
  storey(f, L, o, y0, y1, [...low, ...high], BOARD, 0.16);
  for (const h of low) f.glaze(h, {frame: SASH, depth: 0.14, lights: 1, bar: 0.04, rail: true}, o);
  for (const h of high) f.glaze(h, {frame: BOARD, depth: 0.12, lights: 2, transoms: [10.25], bar: 0.045, rail: true}, o);
  // lap boards: wedges, a little thicker at the foot, in two weathered shades
  const lap = (a: number, e: number, y: number, k: number) => f.put(profile([[o, y], [o + 0.055, y], [o + 0.012, y + 0.215], [o, y + 0.215]], a, e), (k * 7) % 3 === 1 ? WORN : BOARD);
  for (let k = 0; k < 5; k++) { for (const [a, e] of [[0.34, 2.56], [2.98, 4.86], [5.28, 6.72]]) lap(a, e, 7.93 + k * 0.215, k + Math.round(a)); }
  for (let k = 5; k < 12; k++) { lap(0.34, 1.3, 7.93 + k * 0.215, k); lap(5.86, 6.72, 7.93 + k * 0.215, k + 1); }
  for (const [t, w, top] of [[0.16, 0.34, 10.9], [2.77, 0.34, 9.0], [5.07, 0.36, 9.0], [6.88, 0.3, 10.9]]) { f.box(t - w / 2, t + w / 2, 7.88, top, o, o + 0.1, WORN); f.box(t - 0.02, t + 0.02, 7.9, top - 0.03, o + 0.1, o + 0.14, POST); }
  f.box(1.32, 5.84, 9.0, 9.1, o, o + 0.13, POST); f.box(1.32, 5.84, 9.8, 9.9, o, o + 0.09, BOARD); f.box(1.32, 5.84, 10.6, 10.68, o, o + 0.08, POST);
  f.put(profile([[o - 0.1, 10.76], [o + 0.12, 10.76], [o + 0.22, 10.92], [o + 0.22, 11.0], [o - 0.1, 11.06]], -0.08, L + 0.08), TAR); f.box(-0.04, L + 0.04, 7.8, 7.92, o - 0.1, o + 0.07, TAR);
}

/** The loft: upright boards under a deep black gutter, broken by the hoisting hatch between its two side boards. */
function loft(f: Front, L: number) {
  const o = TWO - 0.05, y0 = 10.98, y1 = 12.05, hatch = win(3.62, 0.86, 11.12, 11.98);
  storey(f, L, o, y0, y1, [hatch], BOARD, 0.2); f.face(rect(hatch.t - 0.43, hatch.t + 0.43, hatch.y0, hatch.y1), [], o - 0.18, BLACK);
  for (let k = 0; k < 28; k++) { const t = 0.1 + k * 0.252; if (Math.abs(t - 3.62) > 0.78) f.box(t - 0.1, t + 0.1, 11.06, 11.96, o, o + (k % 2 ? 0.06 : 0.035), (k * 5) % 7 < 2 ? WORN : BOARD); }
  for (const [a, e] of [[-0.16, 2.92], [4.32, L + 0.16]]) {
    f.put(profile([[-0.3, 11.98], [o + 0.05, 11.98], [o + 0.12, 12.14], [GUTTER - 0.05, 12.24], [GUTTER, 12.56], [GUTTER - 0.12, 12.6], [-0.3, 12.62]], a, e), TAR); f.box(a, e, 12.32, 12.4, GUTTER - 0.06, GUTTER + 0.035, POST);
    for (const t of [a + 0.4, (a + e) / 2, e - 0.4]) f.put(profile([[o, 11.6], [o + 0.06, 11.6], [GUTTER - 0.1, 12.16], [o, 12.16]], t - 0.05, t + 0.05), TAR);
  }
  // the hoist: side boards that kept loads off the front, a small roof with its beam and hook
  for (const s of [-1, 1]) f.put(profile([[-0.3, 11.02], [o + 0.05, 11.02], [GUTTER + 0.42, 11.9], [GUTTER + 0.42, 13.3], [-0.3, 13.75]], hatch.t + s * 0.62 - 0.045, hatch.t + s * 0.62 + 0.045), TAR);
  solid(f, hatch.t - 0.57, hatch.t + 0.57, 12.02, 13.1, -0.36, 0.55, BLACK); f.put(profile([[-0.35, 13.7], [GUTTER + 0.5, 13.25], [GUTTER + 0.5, 13.36], [-0.35, 13.84]], hatch.t - 0.76, hatch.t + 0.76), TAR);
  solid(f, hatch.t - 0.07, hatch.t + 0.07, 13.1, 13.26, 0.3, GUTTER + 0.95, TAR); solid(f, hatch.t - 0.015, hatch.t + 0.015, 12.75, 13.12, GUTTER + 0.8, GUTTER + 0.83, BLACK);
}

/** Two flat-topped dormers on the front slope. */
function dormers(f: Front) {
  for (const t of [1.35, 5.75]) {
    const h = win(t, 0.66, 13.18, 13.84); f.wall(rect(t - 0.48, t + 0.48, 12.9, 13.95), [h], BOARD, -0.62, 0.12); f.glaze(h, {frame: SASH, depth: 0.1, lights: 2, bar: 0.05, rail: true}, -0.62);
    f.put(profile([[-1.9, 12.9], [-0.62, 12.9], [-0.62, 13.95], [-1.9, 13.95]], t - 0.48, t - 0.44), BOARD); f.put(profile([[-1.9, 12.9], [-0.62, 12.9], [-0.62, 13.95], [-1.9, 13.95]], t + 0.44, t + 0.48), BOARD);
    solid(f, t - 0.6, t + 0.6, 13.95, 14.1, -2.3, -0.46, TAR);
  }
}

/** The brick party walls, corbelled out step by step beside the hanging storeys, with a downpipe on the left. */
function sideWalls(f: Front, L: number) {
  const step: P2[] = [[-0.38, 4.1], [0.05, 4.1], [ONE - 0.02, 4.9], [ONE - 0.02, 7.6], [TWO - 0.05, 8.3], [TWO - 0.05, 11.9], [GUTTER - 0.15, 12.3], [GUTTER - 0.25, 12.75], [-0.38, 13.9]];
  f.put(profile(step, -0.3, -0.09), 'brick'); f.put(profile(step, L + 0.09, L + 0.3), 'brick');
  const pipe: [number, number][] = [[TWO + 0.1, 8.4], [ONE + 0.12, 7.4], [ONE + 0.1, 5.1], [0.16, 4.1], [0.16, 0]]; let last: [number, number] = [TWO + 0.1, 11.0];
  for (const q of pipe) { const l = Math.hypot(q[0] - last[0], q[1] - last[1]), g = new T.CylinderGeometry(0.045, 0.045, l + 0.05, 6).rotateX(Math.atan2(last[0] - q[0], last[1] - q[1])); f.put(g.translate(-0.14, (q[1] + last[1]) / 2, (q[0] + last[0]) / 2), TAR); last = q; }
}

/** The round white Gulpener sign on its iron arm beside the door, lettered on both faces. */
function sign(b: BuildingTools, f: Front) {
  const t = 4.02, y = 3.95, r = 0.48, o = 0.95; f.put(new T.CylinderGeometry(r, r, 0.2, 20).rotateZ(Math.PI / 2).translate(t, y, o), BLACK); solid(f, t - 0.03, t + 0.03, y + r - 0.04, y + r + 0.03, 0.05, o + 0.1, BLACK);
  for (const s of [-1, 1]) {
    f.put(new T.CylinderGeometry(r - 0.05, r - 0.05, 0.02, 20).rotateZ(Math.PI / 2).translate(t + s * 0.13, y, o), 'stone'); f.put(new T.CylinderGeometry(0.09, 0.09, 0.02, 8).rotateZ(Math.PI / 2).translate(t + s * 0.165, y + 0.17, o), 'red');
    const c = f.at(t + s * 0.14, o + s * 0.5), e = f.at(t + s * 0.14, o - s * 0.5), g = new Front(b, c, e); letters(g, 'GULPENER', 0.5, y - 0.1, 0.16, 0.76, 0, 0.04, 'red');
  }
}
