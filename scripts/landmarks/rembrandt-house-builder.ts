/**
 * Museum Rembrandthuis, Jodenbreestraat 4-6: the brown brick house of 1607 with its cornice and pediment (BAG 0363100012182907), and the
 * concrete-framed museum wing of 1998 beside it, with the big banner over its middle floors (BAG 0363100012251237).
 *
 * Read from Gemeente Amsterdam panoramas of 8 January 2025 (CC BY 4.0) straightened on the two fronts: b_20250108_1349_Track02_Sphere_00025
 * and _00027 (house), _00024 and _00023 (wing). Heights count from the pavement. Roofs follow the ridges and eaves of 3DBAG (CC BY 4.0),
 * redrawn as plain hipped and gabled roofs; 3DBAG has no roofs for the wing.
 *
 * Native frame: x east, z south, y up from the pavement. `t` runs along a front from the viewer's left (south-east).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {backFace, hull, letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];
const BRICK: Col = 'brick', STONE: Col = 'stone', WORN: Col = 'sandstone', FRAME: Col = 'white', TILE: Col = 'slate', SHUTTER: Col = 'red', DOOR: Col = 'green', LEAD: Col = 'greyBrick';
const CONCRETE: Col = 'concrete', DARK: Col = 'dark', BANNER: Col = 'pink', TEAL: Col = 'bronze', PRINT: Col = 'copper';
const LEFT: P2 = [5.956, -6.673], RIGHT: P2 = [-1.679, -12.051], WING_LEFT: P2 = [11.801, -2.675], WING_RIGHT: P2 = [6.089, -6.575];
const win = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
const lerp = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

export function buildRembrandtHouse(b: BuildingTools) {
  house(new Front(b, LEFT, RIGHT)); houseRoofs(b); wing(new Front(b, WING_LEFT, WING_RIGHT)); wingBody(b);
}

/** A cross window: two lights, a crossbar where the photo has one, and leaded panes. */
function cross(f: Front, h: Hole, bars: number[]) {
  f.glaze(h, {frame: FRAME, depth: 0.16, lights: 2, transoms: bars, bar: 0.12, rail: true});
  const ys = [h.y0 + 0.06, ...bars, h.y1 - 0.06], half = h.w / 2;
  for (const s of [-1, 1]) for (const k of [1, 2]) { const t = h.t + s * (0.06 + (half - 0.18) * k / 3); f.face(rect(t - 0.012, t + 0.012, h.y0 + 0.12, h.y1 - 0.12), [], -0.12, LEAD); }
  for (let i = 0; i + 1 < ys.length; i++) { const n = Math.max(2, Math.round((ys[i + 1] - ys[i]) / 0.3)); for (let k = 1; k < n; k++) { const y = ys[i] + (ys[i + 1] - ys[i]) * k / n; f.face(rect(h.t - half + 0.12, h.t + half - 0.12, y - 0.012, y + 0.012), [], -0.125, LEAD); } }
}
/** Shutters standing open at both jambs, with their two iron straps. */
function shutters(f: Front, h: Hole, y0: number, y1: number, open = 0.95) {
  for (const s of [-1, 1]) {
    const leaf = (w: number, u: number, tall: number, y: number, thick: number, c: Col) => f.put(new T.BoxGeometry(w, tall, thick).translate(s * u, y, 0).rotateY(-s * open).translate(h.t + s * (h.w / 2 + 0.03), 0, 0.06), c);
    leaf(0.64, 0.34, y1 - y0, (y0 + y1) / 2, 0.05, SHUTTER);
    for (const y of [y0 + (y1 - y0) * 0.2, y1 - (y1 - y0) * 0.2]) leaf(0.42, 0.24, 0.05, y, 0.12, DARK);
  }
}
/** A relieving arch of brick over a window with rough stone blocks in it. */
function relief(f: Front, t: number, spring: number, r: number, full: boolean) {
  const h = round(t, 2 * r, spring - 0.05, spring + r);
  if (full) f.hood(h, WORN, 0.13, 0.05);
  for (const a of full ? [-1.25, -0.62, 0, 0.62, 1.25] : [-0.5, -0.18, 0.18, 0.5]) {
    const p = (q: number, d: number): P2 => [t + q * Math.sin(a + d), spring + q * Math.cos(a + d)], w = 0.13;
    f.slab(full ? [p(r - 0.04, w), p(r + 0.3, w), p(r + 0.3, -w), p(r - 0.04, -w)] : [[t + a * 1.5 - 0.09, spring], [t + a * 1.5 + 0.09, spring], [t + a * 1.75 + 0.1, spring + 0.32], [t + a * 1.75 - 0.1, spring + 0.32]], 0, 0.1, WORN);
  }
}

function house(f: Front) {
  const L = f.len, axes = [1.65, 3.72, 5.82, 7.93], DOOR_T = 5.84, TOP = 12.72;
  const tall = axes.map((t, i) => i === 2 ? win(t, 1.4, 4.28, 5.42) : win(t, 1.4, 2.12, 5.42)), first = axes.map(t => win(t, 1.42, 6.75, 8.74)), second = axes.map(t => win(t, 1.4, 10.03, 11.32));
  const door = round(DOOR_T, 0.94, 1.17, 3.42), hatches = [axes[0], axes[3] + 0.02].map(t => win(t, 1.24, 0.05, 0.98)), cellar = win(3.76, 1.42, 0.34, 0.98);
  slabWall(f, rect(0, L, -0.3, TOP), [...tall, ...first, ...second, door, ...hatches, cellar], BRICK, 0.24);
  tall.forEach((h, i) => { cross(f, h, i === 2 ? [] : [3.62]); if (i !== 2) shutters(f, h, 2.14, 3.56); });
  for (const h of first) { cross(f, h, [7.7]); shutters(f, h, 6.8, 7.62); }
  for (const h of second) { cross(f, h, []); shutters(f, h, 10.06, 11.26); f.box(h.t - 0.8, h.t + 0.8, 9.84, 9.98, 0, 0.1, WORN); }
  for (const h of [...first, ...tall.filter((_, i) => i !== 2)]) f.box(h.t - 0.78, h.t + 0.78, h.y0 - 0.14, h.y0, 0, 0.1, STONE);
  // relieving arches: over every ground-floor window, and in full only over the two middle ones above
  for (const t of axes) relief(f, t, 5.92, 0.68, true);
  axes.forEach((t, i) => relief(f, t, i === 1 || i === 2 ? 8.92 : 8.86, 0.62, i === 1 || i === 2));
  // storey bands, the pale band under the frieze, and the stone blocks along both edges
  for (const [y0, y1, out, c] of [[1.72, 2.02, 0.07, STONE], [1.34, 1.48, 0.05, WORN], [0.98, 1.08, 0.05, WORN], [6.5, 6.6, 0.06, WORN], [11.36, 11.74, 0.1, STONE]] as const) {
    if (y0 < 3) { f.box(0, 5.0, y0, y1, 0, out, c); f.box(6.68, L, y0, y1, 0, out, c); } else f.box(0, L, y0, y1, 0, out, c);
  }
  for (let y = 2.2, k = 0; y < 9.7; y += 0.62, k++) for (const s of [0, 1]) { const w = k % 2 ? 0.3 : 0.5, t0 = s ? L - w : 0; f.box(t0, t0 + w, y, y + 0.24, 0, 0.05, WORN); }
  for (const t of [2.69, 4.77, 6.88]) for (const y of [5.75, 8.8]) f.box(t - 0.03, t + 0.03, y, y + 0.62, 0, 0.09, DARK);
  f.box(4.6, 4.98, 9.35, 9.58, 0, 0.08, WORN); letters(f, '1606', 4.79, 9.38, 0.16, 0.34, 0.08, 0.1, 'gold');
  // cellar storey: green hatches and one window
  for (const h of hatches) { f.surround(h, FRAME, 0.09, 0.09); f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), [], -0.1, DOOR); f.box(h.t - 0.015, h.t + 0.015, h.y0, h.y1, -0.1, -0.07, DARK); }
  f.glaze(cellar, {frame: FRAME, depth: 0.12, lights: 2, bar: 0.1, rail: true});
  // door case and stoop
  f.face([[door.t - 0.47, 1.17], [door.t + 0.47, 1.17], ...Array.from({length: 11}, (_, k) => [door.t + 0.47 * Math.cos(Math.PI * k / 10), 2.95 + 0.47 * Math.sin(Math.PI * k / 10)] as P2)], [], -0.2, DOOR);
  f.surround(door, WORN, 0.2, 0.12); f.keystone(door, WORN, 0.22, 0, 0.24, 0.2);
  for (const s of [-1, 1]) { f.box(DOOR_T + s * 0.72 - 0.13, DOOR_T + s * 0.72 + 0.13, 1.17, 3.6, 0, 0.16, WORN); f.box(DOOR_T + s * 0.72 - 0.16, DOOR_T + s * 0.72 + 0.16, 2.85, 2.97, 0, 0.21, WORN); }
  f.box(DOOR_T - 0.93, DOOR_T + 0.93, 3.6, 3.74, 0, 0.28, WORN);
  f.slab([[DOOR_T - 0.93, 3.74], [DOOR_T + 0.93, 3.74], [DOOR_T, 4.24]], 0, 0.22, WORN);
  for (const s of [-1, 1]) f.slab(s < 0 ? [[DOOR_T - 0.98, 3.74], [DOOR_T - 0.8, 3.74], [DOOR_T, 4.17], [DOOR_T, 4.3]] : [[DOOR_T + 0.8, 3.74], [DOOR_T + 0.98, 3.74], [DOOR_T, 4.3], [DOOR_T, 4.17]], 0.22, 0.3, WORN);
  for (let k = 0; k < 5; k++) { const y = 1.17 - k * 0.234; solid(f, DOOR_T - 0.85 - k * 0.1, DOOR_T + 0.85 + k * 0.1, -0.1, y, 0.02 + (k ? 0.62 + (k - 1) * 0.28 : 0), 0.64 + k * 0.28, WORN); }
  for (const s of [-1, 1]) for (const [o, y] of [[0.5, 1.17], [1.35, 0.42]]) { solid(f, DOOR_T + s * 0.8 - 0.03, DOOR_T + s * 0.8 + 0.03, y, y + 0.95, o - 0.03, o + 0.03, DARK); f.put(new T.IcosahedronGeometry(0.06, 0).translate(DOOR_T + s * 0.8, y + 1, o), DARK); }
  // cornice and pediment
  f.dentils(0, L, 12.24, 12.38, 0.24, 0.5, 0.2, STONE); f.run([[0, 12.12], [0.08, 12.12], [0.1, 12.38], [0.32, 12.42], [0.36, 12.56], [0.46, 12.72], [0, 12.76]], -0.08, L + 0.08, STONE);
  const C = 4.67, HALF = 2.72, APEX = 13.98, PED = TOP + 0.02, foot: P2[] = [[C - HALF, PED], [C + HALF, PED], [C, APEX]], eye = round(C, 0.62, PED + 0.12, PED + 0.72);
  f.slab(foot, -0.35, 0.02, BRICK, []); backFace(f, foot, -0.35, BRICK);
  f.face([[eye.t - 0.31, eye.y0], [eye.t + 0.31, eye.y0], ...Array.from({length: 7}, (_, k) => [eye.t + 0.31 * Math.cos(Math.PI * k / 6), eye.y0 + 0.29 + 0.31 * Math.sin(Math.PI * k / 6)] as P2)], [], 0.08, DARK); f.surround(eye, WORN, 0.12, 0.13, 0.02); f.box(C - 0.02, C + 0.02, eye.y0, eye.y1, 0.02, 0.11, FRAME);
  for (const s of [-1, 1]) f.slab(s < 0 ? [[C - 0.95, PED + 0.1], [C - 0.45, PED + 0.1], [C - 0.45, PED + 0.55]] : [[C + 0.45, PED + 0.1], [C + 0.95, PED + 0.1], [C + 0.45, PED + 0.55]], 0.02, 0.1, WORN);
  const rise = APEX - PED, l = Math.hypot(HALF, rise), n: P2 = [rise / l, HALF / l];
  for (const s of [-1, 1]) {
    const q = (k: number, d: number): P2 => [C + s * (HALF + 0.2) * (1 - k) + s * n[0] * d, PED + rise * k + n[1] * d], ring = (d0: number, d1: number): P2[] => s < 0 ? [q(0, d0), q(1, d0), [C, APEX + d1 / n[1]], q(0, d1)] : [q(1, d0), q(0, d0), q(0, d1), [C, APEX + d1 / n[1]]];
    f.slab(ring(-0.12, 0.06), -0.35, 0.3, STONE); f.slab(ring(0.06, 0.16), -0.35, 0.42, STONE);
    for (let k = 0.08; k < 0.95; k += 0.075) { const [t, y] = q(k, -0.18); f.box(t - 0.06, t + 0.06, y - 0.06, y + 0.06, 0.02, 0.2, STONE); }
  }
  // two dormers with their hoisting beams
  for (const t of [1.25, 8.1]) {
    const h = win(t, 0.62, 12.95, 14.05), O = -0.28;
    f.wall([[t - 0.55, 12.6], [t + 0.55, 12.6], [t + 0.55, 14.2], [t - 0.55, 14.2]], [h], STONE, O, 0.12); f.glaze(h, {frame: FRAME, depth: 0.1, lights: 2, bar: 0.05, transoms: [13.3, 13.65], rail: true}, O);
    const cheek: P3[][] = [-1, 1].map(s => [[t + s * 0.55, 12.6, O], [t + s * 0.55, 12.6, O - 2.2], [t + s * 0.55, 14.2, O - 2.2], [t + s * 0.55, 14.2, O]]);
    cheek.forEach((c, i) => f.tris(i ? [c[0], c[1], c[2], c[0], c[2], c[3]] : [c[0], c[2], c[1], c[0], c[3], c[2]], WORN));
    solid(f, t - 0.7, t + 0.7, 14.2, 14.36, O - 2.2, O + 0.18, STONE);
    const gable: P2[] = [[t - 0.68, 14.36], [t + 0.68, 14.36], [t, 14.86]]; f.slab(gable, O - 2.6, O + 0.14, STONE); solid(f, t - 0.07, t + 0.07, 14.42, 14.62, O + 0.1, O + 1.0, STONE);
    shutters(new Shift(f, O), h, 12.95, 14.05, 1.1);
  }
}
/** The same front seen from a plane set `o` metres back. */
class Shift extends Front {
  constructor(private readonly base: Front, private readonly o: number) { super((base as unknown as {b: BuildingTools}).b, base.a, base.e); }
  put(g: T.BufferGeometry, c: Col) { this.base.put(g.translate(0, 0, this.o), c); }
}

function houseRoofs(b: BuildingTools) {
  const up = (p: P2, y: number): P3 => [p[0], y, p[1]];
  const block = (c: P2[], foot: number, eave: number, ridge: [P2, P2], top: number, wall: Col) => { // the ridge runs along the first side, c[0] to c[1]
    const [r0, r1] = ridge, lo = c.map(p => up(p, foot)), hi = c.map(p => up(p, eave)), A = up(r0, top), B = up(r1, top);
    hull(b, [[[lo[0], lo[1], hi[1], hi[0]], wall], [[lo[1], lo[2], hi[2], hi[1]], wall], [[lo[2], lo[3], hi[3], hi[2]], wall], [[lo[3], lo[0], hi[0], hi[3]], wall], [lo, wall], [[hi[0], hi[1], B, A], TILE], [[hi[1], hi[2], B], TILE], [[hi[2], hi[3], A, B], TILE], [[hi[3], hi[0], A], TILE]]);
  };
  const f = new Front(b, LEFT, RIGHT), D: P2 = [2.18, -1.1], C: P2 = [-5.45, -6.51], A = f.at(0, -0.3), B = f.at(f.len, -0.3);
  block([A, B, C, D], -0.3, 12.55, [[2.05, -5.75], [-1.45, -8.2]], 17.5, BRICK);
  // the house behind, and the low wing beside it
  const k = 0.02; block([lerp(D, C, 1 - k), [-11.17, 1.87], [-6.95, 4.8], lerp(D, C, 0.42)], -0.3, 11.4, [[-2.9, -5.7], [-9.0, 3.1]], 14.9, BRICK);
  block([[-1.0, -3.68], [-3.59, 0.01], [-0.28, 2.62], [2.09, -0.86]], -0.3, 5.5, [[0.6, -2.0], [-1.95, 1.3]], 9.4, BRICK);
  // chimneys at both ends of the front ridge, with their slate hoods
  for (const [x, z] of [[2.2, -5.6], [-1.6, -8.35]] as P2[]) {
    const c = new Front(b, [x + 0.45, z - 0.35], [x - 0.45, z - 0.98]), w = c.len; solid(c, 0, w, 15.4, 18.6, -0.85, 0, BRICK); for (const y of [17.6, 18.2]) solid(c, -0.05, w + 0.05, y, y + 0.14, -0.9, 0.05, WORN);
    const p = (t: number, o: number, y: number): P3 => { const [u, v] = c.at(t, o); return [u, y, v]; }, m = w / 2, lo = [p(-0.18, 0.18, 18.7), p(w + 0.18, 0.18, 18.7), p(w + 0.18, -1.03, 18.7), p(-0.18, -1.03, 18.7)], hi = [p(m - 0.12, -0.3, 19.5), p(m + 0.12, -0.3, 19.5), p(m + 0.12, -0.55, 19.5), p(m - 0.12, -0.55, 19.5)];
    hull(b, [[lo, DARK], [hi, DARK], ...lo.map((_, i) => { const j = (i + 1) % 4; return [[lo[i], lo[j], hi[j], hi[i]], DARK] as [P3[], Col]; })]); for (const t of [0.08, w - 0.08]) solid(c, t - 0.05, t + 0.05, 18.55, 18.75, -0.8, -0.05, DARK);
  }
}

function wing(f: Front) {
  const L = f.len, TOP = 17.1, cols = [[0.16, 2.12], [2.36, 4.42], [4.66, L - 0.2]], hole = ([a, e]: number[], y0: number, y1: number) => win((a + e) / 2, e - a, y0, y1);
  const cap = cols.map(c => hole(c, 16.32, 16.95)), upper = cols.map(c => hole(c, 13.2, 16.1)), light = cols.map(c => hole(c, 3.62, 4.4)), shop = hole(cols[0], 1.42, 3.42), entry = [cols[1], cols[2]].map(c => hole(c, 0.05, 3.42));
  slabWall(f, rect(0, L, -0.3, TOP), [...cap, ...upper, ...light, shop, ...entry], CONCRETE, 0.32);
  for (const h of cap) f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), [], -0.32, DARK);
  for (const h of upper) {
    const low = win(h.t, h.w, 13.2, 14.6); f.glaze(low, {frame: LEAD, depth: 0.32, lights: 2, bar: 0.06, rail: true}); f.face(rect(h.t - h.w / 2, h.t + h.w / 2, 14.6, h.y1), [], -0.32, DARK);
    for (let y = 14.72; y < 16; y += 0.34) f.box(h.t - h.w / 2, h.t + h.w / 2, y, y + 0.06, -0.32, -0.06, LEAD);
  }
  for (const h of light) f.glaze(h, {frame: LEAD, depth: 0.2, lights: 2, bar: 0.07, rail: true}); f.glaze(shop, {frame: LEAD, depth: 0.2, lights: 1, bar: 0.07, rail: true});
  f.glaze(entry[0], {frame: LEAD, depth: 0.3, lights: 2, bar: 0.09, transoms: [1.0], rail: true}); f.box(cols[1][0], entry[0].t - 0.05, 0.05, 1.0, -0.3, -0.12, CONCRETE);
  f.glaze(entry[1], {frame: LEAD, depth: 0.3, lights: 2, bar: 0.09, transoms: [1.0], rail: true});
  f.box(-0.02, L + 0.02, 3.46, 3.58, 0, 0.06, CONCRETE); solid(f, 2.3, L, -0.2, 0.05, 0.02, 0.9, CONCRETE);
  banner(f);
  // round blue sign on the house side
  f.put(new T.CylinderGeometry(0.4, 0.4, 0.22, 18).rotateZ(Math.PI / 2).translate(L - 0.2, 3.95, 0.62), 'blue'); solid(f, L - 0.23, L - 0.17, 3.92, 3.98, 0, 0.25, DARK);
}

/** The banner of 2025: "Ontmoet Rembrandt" beside a drawing after his self-portrait, in the pixels of the straightened photo. */
function banner(f: Front) {
  const p = ([x, y]: number[]): P2 => [x / 89 - 1.05, (1868 - y) / 89 + 0.75], area = (px: number[][], o: number, c: Col) => { const r = px.map(p), turn = r.reduce((s, q, i) => { const n = r[(i + 1) % r.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0); f.face(turn > 0 ? r : r.reverse(), [], o, c); };
  f.slab([p([103, 1515]), p([693, 1515]), p([693, 781]), p([103, 781])], 0.02, 0.16, BANNER);
  area([[400, 1112], [445, 1040], [500, 1000], [600, 950], [689, 925], [689, 1180], [600, 1235], [540, 1262], [505, 1190], [470, 1150]], 0.2, 'ochre');
  area([[327, 1110], [335, 1082], [385, 1060], [405, 990], [440, 910], [500, 870], [560, 810], [620, 787], [689, 792], [689, 915], [620, 938], [560, 972], [480, 1012], [420, 1062], [400, 1108], [360, 1130]], 0.24, TEAL);
  area([[392, 1118], [420, 1064], [480, 1014], [476, 1070], [482, 1130], [505, 1190], [530, 1235], [545, 1290], [470, 1310], [420, 1262], [396, 1200]], 0.24, TEAL);
  area([[170, 1512], [300, 1400], [420, 1350], [470, 1300], [555, 1288], [600, 1232], [689, 1172], [689, 1512]], 0.24, TEAL);
  for (const e of [[[488, 1062], [528, 1052], [530, 1068], [492, 1078]], [[592, 1052], [632, 1050], [630, 1068], [594, 1070]], [[482, 1046], [535, 1032], [534, 1040], [484, 1055]], [[588, 1034], [640, 1034], [640, 1042], [590, 1043]], [[552, 1060], [566, 1060], [582, 1118], [548, 1126], [556, 1112]], [[528, 1158], [592, 1152], [596, 1162], [530, 1170]]]) area(e, 0.24, TEAL);
  const word = (text: string, x0: number, x1: number, base: number, tall: number, over = false) => { const [t0, y] = p([x0, base]), [t1] = p([x1, base]); letters(f, text, (t0 + t1) / 2, y, tall, t1 - t0, 0.16, over ? 0.29 : 0.2, PRINT); };
  word('Ontmoet', 145, 460, 880, 0.58); word('Rembrandt', 148, 536, 949, 0.58, true); word('Meet', 148, 244, 1003, 0.34); word('Rembrandt', 148, 356, 1042, 0.34);
  area([[147, 1232], [162, 1212], [200, 1207], [250, 1212], [267, 1236], [262, 1275], [246, 1294], [262, 1322], [240, 1346], [205, 1338], [165, 1346], [146, 1322]], 0.2, PRINT); area([[186, 1310], [186, 1252], [206, 1234], [228, 1252], [228, 1310]], 0.24, BANNER); f.disc(...p([290, 1345]), 0.12, 0.2, PRINT, 10);
  word('museum', 158, 260, 1385, 0.2); word('Rembrandt', 158, 294, 1410, 0.2); word('huis', 158, 206, 1438, 0.2);
}

function wingBody(b: BuildingTools) {
  const f = new Front(b, WING_LEFT, WING_RIGHT), ring: P2[] = [f.at(0, -0.65), f.at(f.len, -0.65), [-0.408, 2.814], [-3.76, 7.736], [2.025, 11.677]], at = (y: number) => ring.map(([x, z]) => [x, y, z] as P3), lo = at(-0.3), hi = at(16.4);
  hull(b, [[lo, 'greyBrick'], [hi, 'greyBrick'], ...ring.map((_, i) => { const j = (i + 1) % ring.length; return [[lo[i], lo[j], hi[j], hi[i]], 'greyBrick'] as [P3[], Col]; })]);
}
