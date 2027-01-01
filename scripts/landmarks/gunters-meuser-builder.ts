/**
 * Gunters & Meuser, Egelantiersgracht 2-6: BAG pand 0363100012172993, 1917-1918, P. Vorkink and Jac. Ph. Wormser, rijksmonument 518321.
 * Ironmongers' shop, warehouse and offices in Amsterdam School brick: a broad middle of small pointed windows that stand out of the wall, a strip
 * of hoisting doors on either side with iron rods running down it, a stepped top, and the names of the firm and its trade in bent iron.
 *
 * Drawn from Gemeente Amsterdam panoramas (CC BY 4.0) of 16 June 2025, recording_2025-06-16_03-46-32_01926 and _01927, laid flat on the BAG
 * front; heights are read there and stretched a little (`UP`) to the roof of the AHN surface model (17.2 m NAP, pavement 1.15 m; CC0).
 * t runs from the west corner. INFERRED: the windows to the courtyard, which no street photo shows.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {ironWord} from './iron-letters';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {backFace, solid} from './shell-front-kit';
import footprint from './gunters-meuser-footprints.json';

const BRICK: Col = 'brick', DARK: Col = 'greyBrick', WHITE: Col = 'frame', BOARD: Col = 'stone', IRON: Col = 'slate', GRANITE: Col = 'concrete', RODS: Col = 'sandstone', DOOR: Col = 'bronze', ROOF: Col = 'ochre', COPING: Col = 'copper';
const FOOT = -0.42, UP = (y: number) => (y - FOOT) * 1.02;
const ring = footprint.rings[0] as P2[];
const hole = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
const span = (a: number, e: number, y0: number, y1: number) => hole((a + e) / 2, e - a, y0, y1);
/** A front of its own between two points of `f`. */
const part = (b: BuildingTools, f: Front, p: P2, q: P2) => new Front(b, f.at(...p), f.at(...q));
/** The two hoisting strips mirror each other round the middle of the front. */
const MID = 6.68, STRIPS = [1.585, 2 * MID - 1.585];

/** A pointed block of brick under or between the windows: a triangle in plan. */
function prow(f: Front, t: number, w: number, y0: number, y1: number, out: number, c: Col) {
  f.tris([[t - w / 2, y0, 0], [t, y0, out], [t, y1, out], [t - w / 2, y0, 0], [t, y1, out], [t - w / 2, y1, 0], [t, y0, out], [t + w / 2, y0, 0], [t + w / 2, y1, 0], [t, y0, out], [t + w / 2, y1, 0], [t, y1, out],
    [t - w / 2, y1, 0], [t, y1, out], [t + w / 2, y1, 0], [t - w / 2, y0, 0], [t + w / 2, y0, 0], [t, y0, out]], c);
}

/** A white window that comes to a point: one narrow light on either side of the middle post, `rows` panes high. */
function pointed(b: BuildingTools, f: Front, h: Hole, rows: number, out: number) {
  const a: P2 = [h.t - h.w / 2, 0.01], m: P2 = [h.t, out], e: P2 = [h.t + h.w / 2, 0.01], H = h.y1 - h.y0;
  for (const [p, q] of [[a, m], [m, e]]) {
    const s = part(b, f, p, q), w = s.len, x0 = p === a ? 0.075 : 0.035, x1 = w - (p === a ? 0.035 : 0.075), step = (H - 0.13) / rows, panes = Array.from({length: rows}, (_, i) => rect(x0, x1, h.y0 + 0.09 + i * step, h.y0 + 0.09 + (i + 1) * step - 0.05));
    s.face(rect(0, w, h.y0, h.y1), panes, 0, WHITE); for (const r of panes) s.rim(r, -0.05, 0, WHITE, true); s.face(rect(x0 - 0.02, x1 + 0.02, h.y0 + 0.07, h.y1 - 0.07), [], -0.05, 'glass');
  }
  const cap = (y: number, up: boolean) => { const c = [a, e, m].map(([t, o]) => [t, y, o] as [number, number, number]); f.tris(up ? [c[0], c[2], c[1]] : [c[0], c[1], c[2]], WHITE); };
  cap(h.y1, true); cap(h.y0, false);
}

/** One hoisting strip: door, slanted white light over it, a barred window, three loading doors with white blinds, the rods, the beam house. */
function strip(b: BuildingTools, f: Front, t: number) {
  const doors: [number, number][] = [[5.65, 7.52], [8.6, 10.42], [11.35, 13.07]], low = hole(t, 1.12, 3.2, 4.65), door = hole(t, 1.38, FOOT + 0.02, 1.62);
  for (const [y0, y1] of doors) {
    const h = hole(t, 1.12, y0, y1); f.glaze(h, {frame: WHITE, depth: 0.12, bar: 0.1, lights: 1, rail: true});
    const H = y1 - y0 - 0.24, at = (r: number) => y0 + 0.12 + H * r;
    for (const [p, q] of [[0, 0.24], [0.8, 1]]) f.box(t - 0.42, t + 0.42, at(p), at(q), -0.06, -0.02, BOARD);
    for (const s of [-1, 1]) f.box(t + s * 0.25 - 0.17, t + s * 0.25 + 0.17, at(0.29), at(0.75), -0.06, -0.02, BOARD);
    for (const r of [0.265, 0.44, 0.6, 0.775]) f.box(t - 0.45, t + 0.45, at(r) - 0.02, at(r) + 0.02, -0.02, 0.02, IRON);
    solid(f, t - 0.6, t + 0.6, y0 - 0.09, y0, 0, 0.09, WHITE); solid(f, t - 0.58, t + 0.58, y1 + 0.02, y1 + 0.13, 0, 0.1, IRON);
  }
  f.glaze(low, {frame: WHITE, depth: 0.12, bar: 0.09, lights: 3, transoms: [3.68, 4.16], rail: true}); solid(f, t - 0.6, t + 0.6, 3.11, 3.2, 0, 0.07, WHITE);
  for (const y of [3.27, 3.68, 4.1, 4.53]) solid(f, t - 0.6, t + 0.6, y, y + 0.045, 0.02, 0.1, IRON);
  // rods: past the barred window down to the door, and between the loading doors
  for (let k = 0; k < 6; k++) { const x = t - 0.44 + k * 0.176; for (const [p, q] of [[1.68, 5.55], [7.66, 8.5], [10.56, 11.24], [13.21, 13.5]]) f.box(x - 0.014, x + 0.014, p, q, 0.1, 0.128, IRON); }
  // white light over the door, wider at its foot, divided in points
  const L: P2[] = [[t - 0.87, 1.64], [t + 0.87, 1.64], [t + 0.53, 2.55], [t - 0.53, 2.55]], field: P2[] = [[t - 0.74, 1.75], [t + 0.74, 1.75], [t + 0.46, 2.47], [t - 0.46, 2.47]];
  f.slab(L, 0, 0.12, BOARD, [field]); f.face(field, [], 0.05, IRON);
  const zig: P2[] = [[t - 0.44, 2.45], [t - 0.23, 1.77], [t, 2.45], [t + 0.23, 1.77], [t + 0.44, 2.45]]; zig.slice(1).forEach((q, k) => { const p = zig[k]; f.prism(q[1] > p[1] ? [[p[0] - 0.045, p[1]], [p[0] + 0.045, p[1]], [q[0] + 0.045, q[1]], [q[0] - 0.045, q[1]]] : [[q[0] - 0.045, q[1]], [q[0] + 0.045, q[1]], [p[0] + 0.045, p[1]], [p[0] - 0.045, p[1]]], 0.06, 0.1, BOARD); });
  // black double door with small barred lights
  f.glaze(door, {frame: IRON, glass: DOOR, depth: 0.2, bar: 0.08, lights: 2}); for (const s of [-1, 1]) for (const y of [0.55, 0.98]) f.box(t + s * 0.34 - 0.2, t + s * 0.34 + 0.2, y, y + 0.36, -0.13, -0.1, IRON);
  for (const s of [-1, 1]) solid(f, t + s * 0.74 - 0.05, t + s * 0.74 + 0.05, 0.35, 1.64, 0, 0.05, IRON);
  // the beam house: a steep black roof over the beam, ANNO 1917 on its sides, the floodlight above
  const R: P2[] = [[t - 0.62, 13.55], [t + 0.62, 13.55], [t + 0.06, 14.5], [t - 0.06, 14.5]]; f.prism(R, 0.09, 0.75, IRON); solid(f, t - 0.06, t + 0.06, 13.72, 13.92, 0.75, 1.05, IRON);
  ironWord(f, 'ANNO', t - 0.62, t - 0.2, 14.24, 0.24, 0.12, RODS, 0.03); ironWord(f, '1917', t + 0.2, t + 0.62, 14.24, 0.24, 0.12, RODS, 0.03);
  const s = t < MID ? -1 : 1, pole = part(b, f, [t, 0.3], [t + 1, 0.3]); pole.prism([[-0.02, 14.4], [0.03, 14.4], [0.03 + s * 0.72, 16.05], [-0.02 + s * 0.72, 16.05]], -0.03, 0.03, IRON); solid(pole, s * 0.72 - 0.15, s * 0.72 + 0.15, 16, 16.5, -0.06, 0.14, GRANITE);
}

/** The white shop: windows and doors under a name board, and the long window of the floor above it. */
function shop(f: Front) {
  const A = 2.83, E = 2 * MID - A, posts: P2[] = [[A, 3.16], [5.57, 5.92], [7.44, 7.79], [2 * MID - 3.16, E]], groups: [number, number, number][] = [[3.12, 5.7, 6], [5.82, 7.54, 4], [7.66, 2 * MID - 3.12, 6]];
  // upper window: white posts, three rows of panes
  for (const [a, e, n] of groups) { const h = span(a, e, 2.96, 4.74); f.glaze(h, {frame: WHITE, depth: 0.1, bar: 0.07, lights: n, transoms: [3.55, 4.13], rail: true}); for (let i = 1; i < n; i++) { const t = a + (e - a) * i / n; f.box(t - 0.05, t + 0.05, 3.02, 4.68, -0.03, 0.04, WHITE); } }
  for (const [a, e] of [[A, 3.12], [5.7, 5.82], [7.54, 7.66], [2 * MID - 3.12, E]]) solid(f, a, e, 2.96, 4.74, 0, 0.06, WHITE); solid(f, 5.87, 7.49, 2.05, 2.2, 0, 0.06, BOARD);
  solid(f, A, E, 4.74, 5, 0, 0.12, WHITE); solid(f, A, E, 2.88, 2.96, 0, 0.1, WHITE); solid(f, A, E, 2.3, 2.88, 0, 0.06, BOARD);
  ironWord(f, 'GUNTERS & MEUSER', 4.62, 8.74, 2.42, 0.34, 0.095, IRON, 0.04); for (const t of [3.12, 2 * MID - 3.12]) solid(f, t - 0.02, t + 0.02, 2.3, 2.88, 0.06, 0.1, IRON);
  solid(f, A - 0.02, E + 0.02, 2.2, 2.3, 0, 0.1, IRON);
  // shop windows with the open grille behind the glass
  for (const [a, e] of [[3.2, 5.53], [2 * MID - 5.53, 2 * MID - 3.2]]) {
    const h = span(a, e, 0.44, 2.18); f.glaze(h, {frame: IRON, depth: 0.14, bar: 0.08, lights: 1, rail: true}); f.box(a + 0.1, e - 0.1, 1.86, 2.08, -0.13, -0.05, IRON); for (let y = 0.7; y < 1.8; y += 0.145) f.box(a + 0.1, e - 0.1, y, y + 0.018, -0.13, -0.1, RODS);
    solid(f, a, e, 0.35, 0.44, 0, 0.08, IRON);
  }
  for (const [a, e] of posts) { solid(f, a, e, 0.35, 2.2, 0, 0.06, BOARD); solid(f, a, e, 1.24, 1.38, 0.06, 0.1, IRON); solid(f, a, e, 0.35, 0.5, 0.06, 0.1, IRON); }
  // double door in a white frame that widens to its foot
  const d = span(5.93, 7.43, FOOT + 0.02, 1.95); f.glaze(d, {frame: WHITE, depth: 0.16, bar: 0.1, lights: 2, rail: true}); f.box(6.03, 7.33, FOOT + 0.12, 0.5, -0.1, -0.06, BOARD); f.box(MID - 0.04, MID + 0.04, FOOT + 0.02, 1.85, -0.06, -0.02, IRON);
  for (const s of [-1, 1]) { for (const y of [0.5, 0.88, 1.24, 1.6]) f.box(MID + s * 0.34 - 0.25, MID + s * 0.34 + 0.25, y, y + 0.05, -0.1, -0.03, IRON); for (const k of [0, 1, 2]) { const x = MID + s * (0.16 + k * 0.17); f.box(x - 0.03, x + 0.03, FOOT + 0.35, 0.5, -0.06, -0.02, IRON); } }
  f.box(6.03, 7.33, FOOT + 0.02, FOOT + 0.33, -0.06, -0.02, IRON); solid(f, 5.87, 7.49, 1.95, 2.05, 0, 0.08, IRON);
}

function front(b: BuildingTools) {
  const f = new Front(b, ring[7], ring[9]), W = f.len, t7 = Array.from({length: 7}, (_, i) => MID + (i - 3) * 1.09), t11 = Array.from({length: 11}, (_, i) => MID + (i - 5) * 0.733);
  // stepped top, rising a little to the middle
  const top: P2[] = [[W - 0.01, 14.66], [W - 0.62, 14.66], [W - 0.62, 14.96], [W - 1.97, 14.96], [W - 1.97, 15.2], [MID, 15.58], [1.97, 15.2], [1.97, 14.96], [0.62, 14.96], [0.62, 14.66], [0.01, 14.66]];
  const big = t7.flatMap(t => [hole(t, 0.7, 6.5, 8), hole(t, 0.7, 9.33, 10.8)]), small = t11.map(t => hole(t, 0.53, 12.2, 13.03));
  const doors = STRIPS.flatMap(t => [hole(t, 1.12, 5.65, 7.52), hole(t, 1.12, 8.6, 10.42), hole(t, 1.12, 11.35, 13.07), hole(t, 1.12, 3.2, 4.65), hole(t, 1.38, FOOT + 0.02, 1.62)]);
  const shopHoles = [span(3.12, 5.7, 2.96, 4.74), span(5.82, 7.54, 2.96, 4.74), span(7.66, 2 * MID - 3.12, 2.96, 4.74), span(3.2, 5.53, 0.44, 2.18), span(2 * MID - 5.53, 2 * MID - 3.2, 0.44, 2.18), span(5.93, 7.43, FOOT + 0.02, 1.95)];
  const wall: P2[] = [[0.01, FOOT], [W - 0.01, FOOT], ...top];
  f.wall(wall, [...big, ...small, ...doors, ...shopHoles], BRICK, 0, 0.2); f.rim(wall, -0.35, 0, BRICK); backFace(f, wall, -0.35, BRICK);
  for (const h of big) { pointed(b, f, h, 3, 0.17); prow(f, h.t, 0.78, h.y1, h.y1 + 0.09, 0.2, IRON); }
  for (const h of small) { pointed(b, f, h, 2, 0.13); prow(f, h.t, 0.44, h.y0 - 0.29, h.y0, 0.12, DARK); prow(f, h.t, 0.58, h.y1, h.y1 + 0.08, 0.16, IRON); }
  // brick folded into points under the windows, stepped ribs between them, a band of standing bricks above
  for (const t of t7) { prow(f, t, 0.7, 8.09, 9.33, 0.15, DARK); prow(f, t, 0.7, 6.0, 6.5, 0.13, DARK); }
  for (let i = 0; i < 8; i++) { const t = MID + (i - 3.5) * 1.09; f.box(t - 0.15, t + 0.15, 6.0, 10.85, 0, 0.05, BRICK); f.box(t - 0.07, t + 0.07, 6.0, 10.85, 0.05, 0.1, DARK); }
  f.box(2.76, 2 * MID - 2.76, 10.89, 11.45, 0, 0.11, DARK);
  // the top stands out over a moulding
  for (const [a, e] of [[0.01, 1], [2.17, 11.19], [12.36, W - 0.01]]) { solid(f, a, e, 13.2, 13.32, 0, 0.05, DARK); solid(f, a, e, 13.32, 13.42, 0, 0.1, DARK); }
  f.box(2.2, 2 * MID - 2.2, 13.5, 14.52, 0, 0.04, DARK); f.box(2.0, 2 * MID - 2.0, 14.56, 15.1, 0, 0.05, DARK);
  // the firm's name in iron on two dark rails, and the trade over the shop
  for (const y of [13.5, 14.5]) solid(f, 2.2, 2 * MID - 2.2, y, y + 0.07, 0.04, 0.24, IRON); ironWord(f, 'GUNTERS & MEUSER', 2.32, 2 * MID - 2.32, 13.63, 0.8, 0.28, RODS, 0.036, 0.034);
  f.box(2.76, 2 * MID - 2.76, 5.22, 5.94, 0, 0.05, DARK); solid(f, 2.7, 2 * MID - 2.7, 5.08, 5.2, 0, 0.26, IRON); solid(f, 2.7, 2 * MID - 2.7, 5.91, 5.96, 0.05, 0.22, IRON); ironWord(f, 'HANDEL IN IJZERWAREN', 2.84, 2 * MID - 2.84, 5.3, 0.55, 0.26, RODS, 0.03, 0.026);
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) solid(f, MID + s * 4.02 - 0.06, MID + s * 4.02 + 0.06, 5.0 + k * 0.14, 5.07 + k * 0.14, 0, 0.12, IRON);
  STRIPS.forEach(t => strip(b, f, t)); shop(f);
  // granite foot with cellar gratings
  for (const [a, e] of [[0.02, 0.79], [2.38, 5.87], [7.49, 2 * MID - 2.38], [2 * MID - 0.79, W - 0.02]]) solid(f, a, e, FOOT, 0.35, 0, 0.09, GRANITE);
  for (const m of [3.55, 4.35, 5.15]) for (const t of [m, 2 * MID - m]) f.box(t - 0.25, t + 0.25, FOOT + 0.04, 0.02, 0.09, 0.12, IRON);
  // dark brick coping along the steps
  const line = [...top].reverse(); for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]]; if (q[0] - p[0] > 0.1) f.prism([[p[0] - 0.03, p[1]], [q[0] + 0.03, q[1]], [q[0] + 0.03, q[1] + 0.1], [p[0] - 0.03, p[1] + 0.1]], -0.4, 0.1, COPING); }
}

/** The other walls: against the neighbours up to the roof, and to the court behind with plain windows (inferred). */
function rest(b: BuildingTools) {
  const TOP = 14.75, n = ring.length;
  for (let i = 0; i < n; i++) {
    const p = ring[i], q = ring[(i + 1) % n]; if (i === 7 || i === 8) continue;
    const f = new Front(b, p, q), W = f.len, court = i === 1 || i === 4, holes = court ? [0.27, 0.73].flatMap(r => [[6.5, 8], [9.33, 10.8], [12, 13.3]].map(([y0, y1]) => hole(W * r, 1.1, y0, y1))) : [];
    f.wall(rect(0, W, FOOT, TOP), holes, BRICK, 0, 0.18); holes.forEach(h => f.glaze(h, {frame: WHITE, depth: 0.14, bar: 0.07, lights: 2, transoms: [(h.y0 + h.y1) / 2], rail: true}));
  }
  const s = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z))); b.add(new T.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, TOP, 0), ROOF);
}

/** Heights are written as read on the photo, whose zero lies 0.42 m above the pavement. */
export function buildGuntersMeuser(tools: BuildingTools) {
  const b: BuildingTools = {...tools, add(g, c) {
    const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setY(i, UP(p.getY(i)));
    p.needsUpdate = true; g.computeVertexNormals(); tools.add(g, c);
  }};
  front(b); rest(b);
}
