/**
 * The Movies, Haarlemmerdijk 157-163 (BAG 0363100012172950, 0363100012172951, 0363100012171348) with the halls behind it, the hall's wall
 * on the back street and the house beside that (0363100012172836).
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the BAG lines: b_20241211_1256_Track12_Sphere_00583 and _00584
 * (Haarlemmerdijk, from 6 m) and b_20241216_0911_Track48_Sphere_00040 (back street). Heights of roofs and halls after 3DBAG (CC BY 4.0).
 *
 * Native frame: x east, z south, y up from the pavement of the back street; the Haarlemmerdijk is a dike, its pavement one metre higher.
 * Along each front `t` runs from the viewer's left.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {wordOutlines} from './letter-outlines';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {hull, letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];
type Box4 = readonly [number, number, number, number];
const BRICK: Col = 'brick', DARK_BRICK: Col = 'greyBrick', WARM_BRICK: Col = 'ochre', CREAM: Col = 'stone', WHITE: Col = 'white', TILE: Col = 'bronze', FLAT: Col = 'slate';
const SIGN: Col = 'red', BLACK: Col = 'copper', DOOR: Col = 'green', IVY: Col = 'blue', POSTER: Col = 'pink', LIGHT: Col = 'gold';
/** Party lines along the Haarlemmerdijk: the cornice house, the neck gable, the cinema and no. 163. */
const A = 0, B = 4.35, C = 8.05, D = 12.08;
/** Pavement and foot of the dike side. */
const P = 1, FOOT = 0.6, BACK = -0.3;
const win = (t0: number, t1: number, y0: number, y1: number, rise?: number): Hole => ({t: (t0 + t1) / 2, w: t1 - t0, y0, y1, ...(rise ? {rise} : {})});
const wins = (list: readonly Box4[]) => list.map(w => win(...w));

export function buildTheMovies(b: BuildingTools) {
  const f = new Front(b, [19.595, -7.414], [6.76, -19.461]);
  corniceHouse(f); neckGable(f); cinema(f); number163(f); roofs(b, f);
  const k = new Front(b, [-18.243, 7.665], [-14.307, 11.397]), h = new Front(b, [-13.474, 12.202], [-6.096, 19.375]);
  backHouse(b, k); hallWall(h); gate(new Front(b, k.e, h.a));
}

interface Sash {lights?: number; at?: number[]; frame?: Col; trim?: number; sill?: Col}
/** A window with its painted casing and sill. */
function sash(f: Front, h: Hole, {lights = 1, at = [0.55], frame = WHITE, trim = 0.1, sill = WHITE}: Sash = {}) {
  f.glaze(h, {frame, depth: 0.2, lights, transoms: at.map(k => h.y0 + (h.y1 - h.y0) * k), bar: 0.07, rail: true});
  if (trim) f.surround(h, WHITE, trim, 0.035);
  f.box(h.t - h.w / 2 - trim - 0.05, h.t + h.w / 2 + trim + 0.05, h.y0 - 0.1, h.y0, 0, 0.1, sill);
}
/** A panelled door, set back like the glass. */
function door(f: Front, h: Hole, c: Col = DOOR, plate = true) {
  f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), [], -0.2, c);
  const x0 = h.t - h.w / 2 + 0.1, x1 = h.t + h.w / 2 - 0.1, m = h.y0 + (h.y1 - h.y0) * 0.42;
  f.box(x0, x1, h.y0 + 0.14, m - 0.07, -0.2, -0.16, c); f.box(x0, x1, m + 0.07, h.y1 - 0.12, -0.2, -0.16, c); if (plate) f.box(h.t - 0.15, h.t + 0.15, m - 0.04, m + 0.03, -0.2, -0.15, WHITE);
}
/** Wall anchors: short dark irons. */
const irons = (f: Front, list: readonly P2[], h = 0.42) => { for (const [t, y] of list) f.box(t - 0.025, t + 0.025, y, y + h, 0, 0.045, BLACK); };
const beam = (f: Front, t: number, y: number, out: number, c: Col) => { solid(f, t - 0.07, t + 0.07, y, y + 0.2, 0.01, out, c); solid(f, t - 0.03, t + 0.03, y - 0.14, y - 0.01, out - 0.16, out - 0.1, BLACK); };
/** Flat lettering, a finger's width before the board it is on. */
function flat(f: Front, text: string, t: number, y: number, height: number, width: number, o: number, c: Col) {
  f.tris(wordOutlines(text, height, width).parts.flatMap(p => p.tris.flat()).map(([u, v]) => [t + u, y + v, o] as P3), c);
}

function corniceHouse(f: Front) {
  const e = B, shop = win(1.35, 3.25, 1.68, 4.27), light = win(3.5, 4.12, 3.21, 4.27), low = win(3.5, 4.12, 1.15, 3.08);
  slabWall(f, rect(A, e, FOOT, 4.8), [shop, light, low], CREAM, 0.24);
  f.glaze(shop, {frame: WHITE, depth: 0.22, lights: 1, bar: 0.06, rail: true}); f.glaze(light, {frame: WHITE, depth: 0.22, lights: 1, bar: 0.06, rail: true}); f.glaze(low, {frame: DOOR, depth: 0.22, lights: 1, transoms: [1.75], bar: 0.09, rail: true});
  f.run([[0, 4.4], [0.06, 4.42], [0.08, 4.66], [0.2, 4.72], [0.2, 4.82], [0, 4.86]], A + 0.02, e - 0.02, WHITE);
  for (const [t0, t1] of [[0.02, 0.3], [1.0, 1.28], [4.14, 4.33]]) f.box(t0, t1, FOOT, 4.4, 0, 0.09, WHITE);
  f.box(0.02, 3.4, FOOT, 1.12, 0, 0.05, DARK_BRICK); f.box(1.28, 3.35, 1.58, 1.68, 0, 0.12, WHITE);
  f.disc(2.25, 2.75, 0.34, -0.18, POSTER, 12); flat(f, 'ARCHIVE', 2.3, 2.05, 0.26, 1.15, -0.18, POSTER);
  const up = wins([[1.15, 1.76, 8.22, 9.15], [2.02, 3.02, 8.22, 9.15], [3.28, 3.89, 8.22, 9.15]]), mid = wins([[1.24, 2.2, 5.56, 7.15], [2.96, 3.92, 5.56, 7.15]]);
  slabWall(f, rect(A, e, 4.8, 10.75), [...up, ...mid], BRICK, 0.22);
  for (const h of up) f.glaze(h, {frame: WHITE, depth: 0.18, lights: h.w > 0.8 ? 2 : 1, bar: 0.07, rail: true});
  // one white casing round the row of three
  f.slab(rect(0.98, 4.06, 8.1, 9.3), 0, 0.05, WHITE, up.map(h => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1))); f.box(0.92, 4.12, 8.0, 8.1, 0, 0.13, WHITE);
  solid(f, 1.85, 3.2, 7.84, 7.92, 0.02, 0.3, WHITE); solid(f, 1.85, 3.2, 8.02, 8.18, 0.14, 0.3, WHITE);
  for (const h of mid) sash(f, h, {lights: 1, trim: 0.13});
  irons(f, [[0.5, 9.4], [4.15, 9.4]], 0.36);
  f.box(A + 0.01, e - 0.01, 10.02, 10.72, 0, 0.09, CREAM); f.box(A - 0.02, e + 0.01, 9.98, 10.1, 0.09, 0.15, CREAM);
  const oval = Array.from({length: 12}, (_, i) => [2.25 + 0.32 * Math.cos(i * Math.PI / 6), 10.4 + 0.15 * Math.sin(i * Math.PI / 6)] as P2); f.slab(oval, 0.09, 0.13, FLAT);
  f.run([[-0.34, 10.72], [0.09, 10.6], [0.16, 10.7], [0.4, 10.74], [0.5, 10.88], [0.5, 10.98], [-0.34, 11.04]], A - 0.05, e + 0.02, CREAM); f.face(rect(A - 0.05, e + 0.02, 10.74, 11.03), [], -0.34, CREAM);
  f.quad([e + 0.02, 10.72, -0.34], [A - 0.05, 10.72, -0.34], [A - 0.05, 11.04, -0.34], [e + 0.02, 11.04, -0.34], CREAM);
}

function neckGable(f: Front) {
  const a = B, e = C, pane = win(4.96, 6.2, 1.71, 3.08), over = win(4.96, 6.2, 3.22, 4.5), doors = wins([[6.55, 7.1, 1.12, 2.98], [7.38, 7.9, 1.12, 2.98]]), lights = wins([[6.55, 7.1, 3.12, 4.5], [7.38, 7.9, 3.12, 4.5]]);
  slabWall(f, rect(a, e, FOOT, 4.8), [pane, over, ...doors, ...lights], CREAM, 0.24);
  f.glaze(pane, {frame: BLACK, depth: 0.22, lights: 1, bar: 0.06, rail: true}); f.glaze(over, {frame: BLACK, depth: 0.22, lights: 3, transoms: [3.86], bar: 0.05, rail: true});
  for (const h of doors) door(f, h);
  for (const h of lights) f.glaze(h, {frame: BLACK, depth: 0.22, lights: 2, transoms: [3.8], bar: 0.05, rail: true});
  f.run([[0, 4.6], [0.05, 4.62], [0.07, 4.78], [0.18, 4.84], [0.18, 4.93], [0, 4.97]], a + 0.02, e - 0.02, FLAT);
  f.box(a + 0.02, e - 0.02, FOOT, 1.1, 0, 0.05, DARK_BRICK); f.box(4.8, 6.35, 1.6, 1.71, 0, 0.12, WHITE);
  flat(f, 'THE MOVIES', 5.58, 2.62, 0.26, 0.95, -0.18, SIGN);
  const low = wins([[5.0, 5.84, 5.6, 7.18], [6.5, 7.34, 5.6, 7.18]]), pair = wins([[5.62, 6.16, 8.32, 9.4], [6.4, 6.94, 8.32, 9.4]]), top = win(5.96, 6.5, 10.1, 10.92);
  // the neck: concave shoulders, a straight neck and a round top
  const gable: P2[] = [[a, 4.8], [e, 4.8], [e, 9.85], [7.78, 9.95], [7.42, 10.25], [7.18, 10.68], [7.06, 11.2], [7.04, 11.75], [6.82, 12.12], [6.56, 12.36], [6.25, 12.44], [5.94, 12.36], [5.68, 12.12], [5.46, 11.75], [5.44, 11.2], [5.32, 10.68], [5.08, 10.25], [4.72, 9.95], [a, 9.85]];
  slabWall(f, gable, [...low, ...pair, top], DARK_BRICK, 0.22);
  // its brick coping
  gable.slice(2).forEach((p, i, r) => { const q = r[i + 1]; if (!q) return; const n = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(n[0], n[1]), g = 0.07; f.slab([p, [p[0] + n[0] / l * g, p[1] + n[1] / l * g], [q[0] + n[0] / l * g, q[1] + n[1] / l * g], q], -0.38, 0.05, WARM_BRICK); });
  for (const h of low) { sash(f, h, {lights: 3, at: [0.32, 0.62], trim: 0.12}); }
  for (const h of pair) f.glaze(h, {frame: WHITE, depth: 0.18, lights: 2, transoms: [8.85], bar: 0.05, rail: true});
  f.slab(rect(5.48, 7.08, 8.2, 9.52), 0, 0.05, WHITE, pair.map(h => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1)));
  sash(f, top, {lights: 1, at: [], trim: 0.12});
  for (const t of [5.44, 6.28, 7.12]) f.slab([[t - 0.08, 9.53], [t + 0.08, 9.53], [t + 0.13, 9.78], [t - 0.13, 9.78]], 0, 0.05, WHITE);
  // two sandstone bands with blind arches over the lower windows
  f.box(a + 0.01, e - 0.01, 8.0, 8.17, 0, 0.09, WHITE);
  for (const [t0, t1] of [[a + 0.01, 4.72], [6.06, 6.28], [7.62, e - 0.01]]) f.box(t0, t1, 7.3, 7.56, 0, 0.05, WHITE);
  for (const h of low) {
    const arch: Hole = {t: h.t, w: 1.0, y0: 7.36, y1: 7.72, rise: 0.36}; f.hood(arch, WARM_BRICK, 0.2, 0.045);
    f.slab([[h.t - 0.14, 7.66], [h.t + 0.14, 7.66], [h.t + 0.19, 7.99], [h.t - 0.19, 7.99]], 0, 0.07, WHITE);
  }
  irons(f, [[6.2, 7.62], [4.6, 8.4], [7.7, 8.4], [6.23, 11.6]]); beam(f, 6.05, 11.35, 0.95, WHITE);
}

/** The sign's letters as drawn on the photo, in pixels of its enlargement: x right, y down; the words share a foot that swings down at both ends. */
const WORDS: {ring: P2[]; holes?: P2[][]}[] = [
  {ring: [[12, 68], [84, 68], [84, 92], [66, 92], [66, 232], [88, 210], [88, 68], [108, 68], [108, 125], [122, 125], [122, 68], [144, 68], [144, 208], [152, 204], [152, 68], [212, 68], [212, 108], [196, 108], [196, 90], [176, 90], [176, 130], [194, 130], [194, 150], [176, 150], [176, 196], [196, 196], [196, 172], [212, 172], [212, 216], [150, 219], [100, 252], [62, 300], [38, 362], [14, 350], [34, 280], [38, 92], [12, 92]], holes: [[[108, 145], [122, 145], [122, 203], [108, 206]]]},
  {ring: [[270, 58], [302, 58], [326, 118], [346, 58], [366, 58], [366, 212], [340, 212], [340, 130], [326, 165], [310, 128], [304, 190], [314, 190], [314, 212], [274, 212], [274, 192], [286, 190], [290, 90], [270, 82]]},
  {ring: [[373, 66], [382, 56], [414, 56], [423, 66], [423, 202], [414, 212], [382, 212], [373, 202]], holes: [[[391, 78], [405, 78], [405, 192], [391, 192]]]},
  {ring: [[430, 54], [456, 54], [468, 150], [480, 54], [504, 54], [482, 212], [454, 212]]},
  {ring: [[511, 54], [534, 54], [534, 212], [511, 212]]},
  {ring: [[541, 54], [590, 54], [590, 92], [577, 92], [577, 76], [564, 76], [564, 118], [581, 118], [581, 138], [564, 138], [564, 190], [590, 190], [590, 212], [541, 212]]},
  {ring: [[598, 60], [612, 50], [664, 50], [668, 112], [648, 112], [642, 78], [622, 80], [622, 108], [676, 172], [686, 362], [640, 285], [600, 240], [596, 212], [612, 212], [632, 250], [648, 246], [648, 190], [598, 128]]},
];
function sign(f: Front) {
  const at = ([u, v]: P2): P2 => [8.24 + (u - 12) * 0.0055, 8.12 - (v - 50) * 0.0057];
  for (const {ring, holes = []} of WORDS) {
    const r = ring.map(at).reverse(), h = holes.map(q => q.map(at).reverse()), back = new T.Shape(r.map(p => new T.Vector2(...p))); back.holes = h.map(q => new T.Path(q.map(p => new T.Vector2(...p))));
    f.face(r, h, 0.52, SIGN); f.rim(r, 0.3, 0.52, BLACK); for (const q of h) f.rim(q, 0.3, 0.52, BLACK, true);
    const g = new T.ShapeGeometry(back), i = g.index!.array, p = g.getAttribute('position'), v: P3[] = []; for (let k = 0; k < i.length; k += 3) for (const j of [i[k + 2], i[k + 1], i[k]]) v.push([p.getX(j), p.getY(j), 0.3]);
    f.tris(v, BLACK);
  }
  for (const y of [7.4, 7.82]) solid(f, 8.4, 11.8, y, y + 0.05, 0.2, 0.26, BLACK); for (const t of [8.5, 10.05, 11.7]) solid(f, t - 0.025, t + 0.025, 7.38, 7.9, 0.02, 0.2, BLACK);
}

function cinema(f: Front) {
  const a = C, e = D, lob: P2 = [8.62, 11.82];
  const top = wins([[8.45, 9.48, 10.72, 11.72], [10.2, 11.23, 10.72, 11.72]]), mid = wins([[8.62, 9.58, 8.52, 9.64], [10.34, 11.3, 8.52, 9.64]]), low = wins([[8.72, 9.66, 5.95, 7.75], [10.46, 11.4, 5.95, 7.75]]);
  slabWall(f, [[a, FOOT], [lob[0], FOOT], [lob[0], 3.3], [lob[1], 3.3], [lob[1], FOOT], [e, FOOT], [e, 12.75], [a, 12.75]], [...top, ...mid, ...low], CREAM, 0.24);
  for (const h of [...top, ...mid]) sash(f, h, {lights: 2, at: [], trim: 0.14});
  for (const h of low) { f.glaze(h, {frame: WHITE, depth: 0.2, lights: 2, transoms: [7.28], bar: 0.08, rail: true}); f.box(h.t - 0.6, h.t + 0.6, 5.83, 5.95, 0, 0.1, WHITE); }
  // shallow pilasters and bands
  for (const [t0, t1] of [[a + 0.01, 8.25], [9.72, 10.02], [11.62, e - 0.01]]) { f.box(t0, t1, 5.85, 8.1, 0, 0.06, CREAM); f.box(t0, t1, 8.3, 10.2, 0, 0.06, CREAM); f.box(t0, t1, 10.4, 12.2, 0, 0.06, CREAM); }
  for (const y of [8.14, 10.24, 12.24]) f.box(a + 0.01, e - 0.01, y, y + 0.12, 0, 0.1, CREAM);
  irons(f, [[8.15, 11.6], [9.87, 11.65], [11.9, 11.75], [8.15, 9.75], [9.87, 9.8], [11.8, 9.85]].map(([t, y]) => [t, y]));
  // the deep cornice on three brackets
  f.box(a + 0.01, e - 0.01, 12.36, 12.75, 0, 0.05, CREAM);
  for (const t of [8.2, 9.87, 11.9]) f.put(new T.ExtrudeGeometry(new T.Shape([[0.05, 12.16], [0.16, 12.16], [0.2, 12.42], [0.46, 12.7], [0.46, 12.84], [0.05, 12.84]].map(p => new T.Vector2(...p as P2))), {depth: 0.15, bevelEnabled: false}).applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0))).translate(t + 0.075, 0, 0), CREAM);
  f.dentils(a + 0.05, e - 0.05, 12.62, 12.74, 0.16, 0.55, 0.06, WHITE, 0.05);
  solid(f, a - 0.04, e + 0.03, 12.83, 12.98, -0.36, 0.55, CREAM); solid(f, a - 0.08, e + 0.06, 12.98, 13.14, -0.36, 0.64, WHITE);
  // two iron brackets that hold the sign from above
  for (const t of [8.12, 11.98]) { solid(f, t - 0.02, t + 0.02, 9.2, 9.3, 0.07, 0.5, BLACK); solid(f, t - 0.02, t + 0.02, 8.3, 9.2, 0.47, 0.51, BLACK); }
  sign(f);
  // ledge with its lamps, the title board, the black frame of the lobby
  f.run([[0, 5.3], [0.12, 5.32], [0.5, 5.52], [0.56, 5.54], [0.56, 5.64], [0, 5.68]], a + 0.02, e - 0.02, WHITE);
  for (const t of [8.45, 9.75, 10.95]) { solid(f, t - 0.03, t + 0.03, 5.69, 5.75, 0.05, 0.68, BLACK); solid(f, t - 0.09, t + 0.09, 5.62, 5.78, 0.69, 0.82, FLAT); }
  f.box(a + 0.02, e - 0.02, 3.3, 5.1, 0, 0.2, BLACK); f.box(8.2, 11.93, 3.5, 5.02, 0.2, 0.26, CREAM); for (let i = 1; i < 7; i++) f.box(8.2, 11.93, 3.5 + i * 0.217 - 0.008, 3.5 + i * 0.217 + 0.008, 0.26, 0.275, FLAT);
  // the titles on the board the day it was photographed
  ['MEGALOPOLIS', 'THE ROOM NEXT DOOR', 'LA COCINA', 'DAHOMEY', 'PARIS TEXAS', 'GLADIATOR II', 'HERE'].forEach((s, i) => flat(f, s, 10.06, 5.02 - (i + 1) * 0.217 + 0.035, 0.15, 2.4, 0.3, i % 3 === 1 ? SIGN : BLACK));
  for (const [t0, t1] of [[a + 0.01, lob[0]], [lob[1], e - 0.01]]) f.box(t0, t1, FOOT, 3.3, 0, 0.08, BLACK);
  // the open lobby: floor, side walls with posters, doors at the back under warm light
  const IN = -3.4; solid(f, a + 0.02, e - 0.02, FOOT, P, IN, -0.36, BLACK); solid(f, lob[0], lob[1], FOOT, P, -0.35, 0.02, BLACK);
  solid(f, a + 0.02, 8.6, P, 3.33, IN, -0.36, CREAM); solid(f, 11.84, e - 0.02, P, 3.33, IN, -0.36, CREAM);
  for (const o of [-1.5, -2.6]) { solid(f, 8.61, 8.66, 1.8, 2.9, o - 0.4, o + 0.4, POSTER); solid(f, 11.78, 11.83, 1.8, 2.9, o - 0.4, o + 0.4, SIGN); }
  const way = wins([[8.95, 10.0, P + 0.1, 3.0], [10.46, 11.5, P + 0.1, 3.0]]), WALL = IN + 0.26; f.wall(rect(8.61, 11.83, P, 3.33), way, BLACK, WALL, 0.2);
  for (const h of way) f.glaze(h, {frame: 'dark', depth: 0.2, lights: 2, bar: 0.07, rail: true}, WALL);
  f.box(10.08, 10.38, P + 0.2, 3.1, WALL, WALL + 0.06, LIGHT); f.box(8.7, 11.7, 3.22, 3.3, WALL + 0.06, WALL + 0.16, LIGHT);
}

function number163(f: Front) {
  const a = D, e = f.len, shop = wins([[12.52, 13.92, 1.68, 3.7], [15.2, 16.04, 1.68, 3.7]]), way = win(14.22, 14.92, 1.25, 3.62), own = win(16.5, 17.08, 1.12, 3.2), light = win(16.5, 17.08, 3.86, 4.28);
  slabWall(f, rect(a, e, FOOT, 4.9), [...shop, way, own, light], CREAM, 0.24);
  for (const h of shop) {
    f.glaze(h, {frame: WHITE, depth: 0.24, lights: 1, bar: 0.05, rail: true});
    // the panes are pasted over with film posters
    const x0 = h.t - h.w / 2 + 0.07, w = h.w - 0.14; f.face(rect(x0, x0 + w, 1.78, 3.62), [], -0.17, POSTER);
    for (let i = 0; i < 8; i++) { const k = (i * 5 % 8) / 8, l = 0.3 + (i * 3 % 5) * 0.09, t0 = x0 + 0.03 + k * (w - 0.06) * 0.6, y = 1.84 + i * 0.215; f.face(rect(t0, Math.min(x0 + w - 0.03, t0 + l), y, y + 0.12), [], -0.13, i % 4 === 2 ? SIGN : i % 4 === 1 ? BLACK : WHITE); }
  }
  door(f, way, BLACK, false); f.face(rect(14.34, 14.8, 1.95, 3.4), [], -0.11, SIGN); f.box(14.4, 14.74, 2.3, 2.75, -0.11, -0.07, IVY); f.disc(14.57, 2.95, 0.12, -0.07, LIGHT, 8);
  door(f, own); f.glaze(light, {frame: WHITE, depth: 0.2, lights: 2, bar: 0.05, rail: true}); f.box(16.54, 17.04, 3.32, 3.66, 0, 0.05, BLACK); flat(f, '163', 16.79, 3.4, 0.2, 0.4, 0.085, CREAM);
  f.run([[0, 4.3], [0.1, 4.32], [0.1, 4.78], [0.22, 4.86], [0.22, 4.95], [0, 5.0]], a + 0.02, e, WHITE);
  for (const [t0, t1] of [[a + 0.02, 12.4], [16.12, 16.4], [17.2, e]]) { f.box(t0, t1, FOOT, 4.3, 0, 0.09, WHITE); f.box(t0 - 0.0, t1, 4.12, 4.28, 0.09, 0.14, WHITE); }
  f.box(12.42, 14.1, FOOT, 1.1, 0, 0.05, DARK_BRICK); f.box(15.05, 16.1, FOOT, 1.1, 0, 0.05, DARK_BRICK); solid(f, 14.12, 15.02, FOOT, 1.13, 0.02, 0.3, FLAT);
  const cols: P2[] = [[12.5, 13.5], [14.2, 15.2], [15.88, 16.88]], third = cols.map(([l, r], i) => win(l, r, i === 1 ? 8.05 : 8.4, 10.22)), second = cols.map(([l, r], i) => win(l, r, i === 1 ? 5.22 : 5.65, 7.5));
  slabWall(f, [[a, 4.9], [e, 4.9], [e, 12.48], [17.12, 12.48], [17.12, 12.24], [15.74, 12.24], [15.74, 12.48], [15.28, 12.48], [15.28, 12.24], [14.04, 12.24], [14.04, 12.48], [13.58, 12.48], [13.58, 12.24], [12.56, 12.24], [12.56, 12.48], [a, 12.48]], [...third, ...second], WARM_BRICK, 0.22);
  [...third, ...second].forEach((h, i) => { sash(f, h, {lights: 2, at: [0.64], frame: DOOR, trim: 0.09, sill: i % 3 === 1 ? BLACK : WHITE}); f.box(h.t - 0.68, h.t + 0.68, h.y1 + 0.1, h.y1 + 0.34, 0, 0.045, BRICK); });
  for (const [t0, t1] of [[a + 0.01, 12.56], [13.58, 14.04], [15.28, 15.74], [17.12, e]]) { f.box(t0, t1, 10.75, 12.48, 0, 0.09, WARM_BRICK); solid(f, t0, t1, 12.48, 12.56, -0.36, 0.13, FLAT); }
  for (const h of [third[1], second[1]]) {
    const o = 0.42, y = h.y0; solid(f, h.t - 0.78, h.t + 0.78, y - 0.1, y - 0.02, 0.02, o, BLACK); for (const x of [-0.6, 0.6]) solid(f, h.t + x - 0.03, h.t + x + 0.03, y - 0.32, y - 0.11, 0.02, 0.24, BLACK);
    solid(f, h.t - 0.6, h.t + 0.6, y + 0.88, y + 0.93, o - 0.06, o - 0.01, BLACK); for (const s of [-1, 1]) solid(f, h.t + s * 0.58 - 0.02, h.t + s * 0.58 + 0.02, y + 0.88, y + 0.93, 0.05, o - 0.07, BLACK);
    for (let i = 0; i < 9; i++) solid(f, h.t - 0.59 + i * 0.1425, h.t - 0.55 + i * 0.1425, y - 0.01, y + 0.87, o - 0.055, o - 0.02, BLACK);
  }
  irons(f, [[12.25, 10.3], [13.83, 10.45], [15.51, 10.45], [17.3, 10.3], [12.25, 7.1], [13.83, 7.4], [15.51, 7.4], [17.3, 6.4]]); beam(f, 14.7, 11.05, 0.95, BLACK);
}

/** A gabled house body from depth d0 to d1 behind the front, its ridge at right angles to the street. */
function house(b: BuildingTools, f: Front, t0: number, t1: number, d0: number, d1: number, y0: number, eaves: P2, ridgeT: number, ridge: number, wall: Col, hip = 0) {
  const p = (t: number, d: number, y: number): P3 => { const [x, z] = f.at(t, -d); return [x, y, z]; };
  const s = (d: number, r: number) => [p(t0, d, y0), p(t1, d, y0), p(t1, d, eaves[1]), p(ridgeT, d + r, ridge), p(t0, d, eaves[0])], a = s(d0, hip), c = s(d1, 0);
  hull(b, [[[a[0], a[1], a[2], a[4]], wall], [[a[2], a[3], a[4]], hip ? TILE : wall], [c, wall], [[a[0], a[1], c[1], c[0]], wall], [[a[1], a[2], c[2], c[1]], wall], [[a[2], a[3], c[3], c[2]], TILE], [[a[3], a[4], c[4], c[3]], TILE], [[a[4], a[0], c[0], c[4]], wall]]);
}

function roofs(b: BuildingTools, f: Front) {
  const G = 0.36, block = (t0: number, t1: number, d0: number, d1: number, y0: number, y1: number, wall: Col = BRICK, top: Col = FLAT) => {
    const r = ([[t0, d0], [t1, d0], [t1, d1], [t0, d1]] as P2[]).map(([t, d]) => f.at(t, -d)), at = (y: number) => r.map(([x, z]) => [x, y, z] as P3), lo = at(y0), hi = at(y1);
    hull(b, [[lo, wall], [hi, top], ...lo.map((_, i) => { const j = (i + 1) % 4; return [[lo[i], lo[j], hi[j], hi[i]], wall] as [P3[], Col]; })]);
  };
  house(b, f, 0, B - 0.02, G, 11.2, FOOT, [9.2, 9.1], 2.2, 12.4, BRICK, 2.2);
  house(b, f, B + 0.02, C - 0.02, G, 11.3, FOOT, [9.0, 9.2], 6.2, 12.15, DARK_BRICK);
  house(b, f, C + 0.02, D - 0.02, G, 11.0, 3.34, [9.2, 8.8], 10.0, 12.7, WARM_BRICK); block(C + 0.02, D - 0.02, 4.0, 11.0, FOOT, 3.33);
  house(b, f, D + 0.02, f.len - 0.02, G, 11.0, FOOT, [8.8, 8.0], 14.8, 12.1, WARM_BRICK, 1.2);
  // chimneys on the party walls, dormers on the tiles
  for (const [t, d, y] of [[B, 5.2, 11.3], [C, 7.4, 11.4], [D, 5.6, 11.6]]) { solid(f, t - 0.28, t + 0.28, 8.7, y, -d - 0.4, -d + 0.4, BRICK); solid(f, t - 0.34, t + 0.34, y, y + 0.1, -d - 0.46, -d + 0.46, FLAT); }
  // low wings and the screening rooms behind
  block(0.05, 3.9, 11.22, 15.0, BACK, 4.1); block(4.0, 7.7, 11.32, 17.1, BACK, 4.0); block(8.05, 12.3, 11.02, 22.5, BACK, 4.4); block(12.32, 17.35, 11.02, 22.25, BACK, 5.0); block(11.4, 15.25, 22.22, 26.5, BACK, 4.9);
  block(0.55, 8.1, 20.0, 22.5, BACK, 4.15); block(3.0, 7.55, 20.6, 22.5, 4.1, 7.5);
  for (const [t, d, y] of [[9.6, 13.5, 4.4], [9.6, 17.0, 4.4], [14.6, 14.2, 5.0], [14.6, 18.6, 5.0]]) { solid(f, t - 0.8, t + 0.8, y - 0.05, y + 0.25, -d - 0.8, -d + 0.8, WHITE); solid(f, t - 0.7, t + 0.7, y + 0.2, y + 0.34, -d - 0.7, -d + 0.7, 'glass'); }
  block(1.3, 3.2, 25.8, 31.4, 8.1, 9.35); block(6.6, 7.9, 28.0, 29.6, 8.1, 9.0, FLAT);
}

function backHouse(b: BuildingTools, f: Front) {
  const L = f.len, cols: P2[] = [[0.32, 1.58], [2.06, 3.34], [3.78, 5.06]], rows: P2[] = [[4.55, 6.45], [7.1, 9.0], [9.8, 11.25]], up = rows.flatMap(([y0, y1]) => cols.map(([a, e]) => win(a, e, y0, y1))), attic = win(2.1, 3.2, 11.85, 13.0);
  const shop = win(0.65, 2.0, 0.72, 3.6), doors = wins([[2.5, 3.22, 0.12, 2.32], [4.42, 5.05, 0.12, 2.32]]), over = wins([[2.5, 3.22, 2.62, 3.6], [4.42, 5.05, 2.62, 3.6]]), pane = win(3.6, 4.12, 0.72, 3.6);
  slabWall(f, rect(0, L, BACK, 4.08), [shop, ...doors, ...over, pane], CREAM, 0.24);
  slabWall(f, [[0, 4.08], [L, 4.08], [L, 11.62], [3.75, 11.62], [3.75, 14.8], [1.62, 14.8], [1.62, 11.62], [0, 11.62]], [...up, attic], BRICK, 0.22);
  for (const h of [...up, attic]) { f.glaze(h, {frame: WHITE, depth: 0.2, lights: h === attic ? 2 : 3, transoms: [h.y0 + (h.y1 - h.y0) * 0.62], bar: 0.07, rail: true}); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.1, h.y0, 0, 0.09, FLAT); if (h !== attic) f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y1 + 0.01, h.y1 + 0.26, 0, 0.045, WARM_BRICK); }
  for (const h of [shop, pane]) f.glaze(h, {frame: 'dark', depth: 0.2, lights: h === shop ? 3 : 1, transoms: [1.6, 2.62], bar: 0.05, rail: true}); for (const h of over) f.glaze(h, {frame: 'dark', depth: 0.2, lights: 2, bar: 0.05, rail: true}); for (const h of doors) door(f, h);
  f.run([[0, 3.68], [0.06, 3.7], [0.08, 3.95], [0.2, 4.02], [0.2, 4.1], [0, 4.14]], 0, L, WHITE); for (const [a, e] of [[0.02, 0.5], [2.08, 2.42], [3.28, 3.54], [4.16, 4.38], [5.1, L]]) f.box(a, e, BACK, 3.68, 0, 0.06, WHITE); f.box(0.5, 2.08, BACK, 0.6, 0, 0.04, FLAT);
  for (const [a, e, y] of [[0, 1.62, 11.62], [3.75, L, 11.62], [1.56, 3.81, 14.8]]) solid(f, a, e, y, y + 0.09, -0.4, 0.06, FLAT);
  beam(f, 2.65, 13.75, 0.95, WHITE);
  house(b, f, 0.02, L - 0.02, 0.36, 8.1, BACK, [10.35, 10.4], 2.7, 14.65, BRICK);
}

/** The yard gate between the house and the hall. */
function gate(f: Front) { solid(f, -0.1, f.len + 0.1, BACK, 2.95, -0.75, -0.4, WARM_BRICK); solid(f, -0.1, f.len + 0.1, 2.95, 3.05, -0.8, -0.36, FLAT); f.box(0.12, f.len - 0.12, 0.05, 2.1, -0.4, -0.35, DOOR); }

function hallWall(f: Front) {
  const L = f.len, way = win(0.4, 1.68, BACK + 0.35, 2.12, 0.16);
  slabWall(f, rect(0, L, BACK, 8.2), [way], WARM_BRICK, 0.24); door(f, way, BLACK); f.hood(way, BRICK, 0.24, 0.05);
  f.run([[0, 7.72], [0.07, 7.74], [0.09, 7.95], [0.26, 8.08], [0.28, 8.24], [0, 8.28]], 0, L, WHITE); f.box(L - 0.2, L - 0.12, 0, 7.7, 0, 0.1, FLAT);
  // the hall itself: as wide as this wall, 14.4 m deep
  solid(f, 0.02, L - 0.02, BACK, 8.0, -14.4, -0.36, WARM_BRICK); solid(f, 0.02, L - 0.02, 8.0, 8.3, -14.4, -0.36, FLAT);
  // the great ivy over its left two thirds: overlapping clumps, thick at the top, hanging down the middle
  const edge: P2[] = [[-0.5, 6.6], [0.3, 4.6], [1.2, 4.0], [1.9, 2.2], [2.4, 1.1], [3.4, 1.4], [4.6, 1.8], [5.4, 3.4], [6.2, 4.6], [6.9, 6.4], [8.2, 7.4]], foot = (t: number) => { const i = Math.max(1, edge.findIndex(p => p[0] >= t)), [p, q] = [edge[i - 1], edge[i]]; return p[1] + (q[1] - p[1]) * (t - p[0]) / (q[0] - p[0]); };
  const hash = (i: number) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); }; let n = 0;
  f.slab([[-0.3, 6.5], ...edge.slice(1, -1).map(([t, y]) => [t, y + 0.25] as P2), [7.6, 7.6], [-0.3, 7.6]], 0, 0.06, IVY);
  for (let t = -0.2; t < 8.1; t += 0.5) for (let y = foot(t) + 0.25; y < 8.75 - Math.max(0, t - 4) * 0.12; y += 0.46) {
    n++; const r = 0.3 + 0.22 * hash(n), out = 0.08 + 0.24 * hash(n + 33) + (y > 7.4 ? 0.16 : 0);
    f.put(new T.OctahedronGeometry(r, 0).scale(1.25, 1.1, 0.75).rotateX(hash(n + 70) * 2).rotateZ(hash(n + 50) * 3).translate(t + (hash(n + 9) - 0.5) * 0.4, y + (hash(n + 21) - 0.5) * 0.4, out), IVY);
  }
}
