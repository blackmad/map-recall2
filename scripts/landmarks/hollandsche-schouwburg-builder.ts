/**
 * HOLLANDSCHE SCHOUWBURG, Plantage Middenlaan 24 (BAG pand 0363100012180950): the grey-green stucco theatre front of 1892 before the
 * open memorial court where the auditorium stood.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the BAG line: b_20241210_1246_Track19_Sphere_00088 (bare trees)
 * and recording_2025-06-19_04-38-42_01216 (sunlit, the true colour). Heights are fitted to the 3DBAG eave (12.4 m) and widths to the
 * BAG front (15.9 m, its middle 9 m stepping forward). Side galleries, court and roofs are the 3DBAG shell (CC BY 4.0) behind the front.
 *
 * Native frame: metres east and south of the anchor. Along the front, `d` runs from the middle, the viewer's right positive.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {backFace, letters, slabWall, solid} from './shell-front-kit';
import source from './hollandsche-schouwburg-footprints.json';

const src = source as unknown as {nativeRing: number[][]; surfaces: Surface[]};
const WALL: Col = 'concrete', TRIM: Col = 'sandstone', RELIEF: Col = 'pink', DOOR: Col = 'ochre', BASE: Col = 'stone', INK: Col = 'bronze', SASH: Col = 'frame';
const A: P2 = [15.43, -11.03], E: P2 = [1.57, -18.86];
/** The middle nine metres stand this far forward, and are this thick. */
const MID = 0.3, HALF = 4.5;
const BAYS = [-2.63, 0, 2.63], COLUMNS = [-3.95, -1.32, 1.32, 3.95], SIDES = [-5.6, 5.6];

export function buildHollandscheSchouwburg(b: BuildingTools) {
  const f = new Front(b, A, E), c = f.len / 2, X = (d: number) => c + d;
  addShell(b, {...src, facadeRing: src.nativeRing, surfaces: src.surfaces.map(s => ({...s, rings: s.rings.map(r => r.map(p => behind(f, p)))}))} as never, {wall: 'concrete', roof: 'slate'});
  groundStorey(f, X); upperStoreys(f, X); balcony(f, X); columns(f, X); entablature(f, X); court(b);
}

/** Shell corners near the street line all brought to 0.4 m behind it: the front stands there as a wall of its own. */
function behind(f: Front, p: number[]): number[] {
  const tx = (E[0] - A[0]) / f.len, tz = (E[1] - A[1]) / f.len, x = p[0] - A[0], z = p[2] - A[1], s = x * tx + z * tz, o = z * tx - x * tz;
  if (s < -0.4 || s > f.len + 0.4 || Math.abs(o) > 0.7) return p;
  const [nx, nz] = f.at(Math.min(f.len, Math.max(0, s)), -0.4); return [nx, p[1], nz];
}
/** A side profile [o, y] run from t0 to t1 as a closed solid. */
function profile(p: P2[], t0: number, t1: number) {
  const g = new T.ExtrudeGeometry(new T.Shape(p.map(q => new T.Vector2(...q))), {depth: t1 - t0, bevelEnabled: false, curveSegments: 1});
  return g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0))).translate(t1, 0, 0);
}
type At = (d: number) => number;
const win = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});

const DOORS = (X: At) => [round(X(-2.63), 1.5, 0.04, 2.8), win(X(0), 1.72, 0.04, 3.05), round(X(2.63), 1.5, 0.04, 2.8)];
const GATES = (X: At) => SIDES.map(d => round(X(d), 1.55, 0.04, 2.8));
const TALL = (X: At) => BAYS.map(d => win(X(d), 1.08, 4.12, 6.6));
const PAIRS = (X: At) => BAYS.flatMap(d => [-0.33, 0.33].map(s => win(X(d + s), 0.48, 8.6, 10.2)));
const ARCHED = (X: At) => SIDES.map(d => round(X(d), 0.95, 4.75, 6.5));
const TRIPLES = (X: At) => SIDES.flatMap(d => [-0.65, 0, 0.65].map(s => win(X(d + s), 0.48, 8.6, 10.2)));

function groundStorey(f: Front, X: At) {
  // the middle: a slab 0.65 m thick, so the three entrances are deep
  const mid = rect(X(-HALF), X(HALF), -0.3, 12.5), holes = [...DOORS(X), ...TALL(X), ...PAIRS(X)];
  f.face(mid, holes.map(h => outline(h)), MID, WALL); f.rim(mid, -0.35, MID, WALL); backFace(f, mid, -0.35, WALL);
  for (const h of holes) f.rim(outline(h), MID - (h.y0 < 1 ? 0.52 : 0.3), MID, WALL, true);
  for (const [a, e, s] of [[0, X(-HALF), 0], [X(HALF), f.len, 1]]) slabWall(f, rect(a, e, -0.3, 12.4), [GATES(X)[s], ARCHED(X)[s], ...TRIPLES(X).slice(s * 3, s * 3 + 3)], WALL, 0.24);
  // entrances: dark glass doors far back
  DOORS(X).forEach((h, i) => f.glaze(h, {frame: 'dark', depth: 0.5, lights: i === 1 ? 1 : 2, transoms: [2.15], bar: 0.08, rail: true}, MID));
  letters(f, 'Hollandsche', X(0), 2.62, 0.17, 1.15, MID - 0.47, MID - 0.42, RELIEF); letters(f, 'Schouwburg', X(-0.02), 2.38, 0.17, 1.1, MID - 0.47, MID - 0.42, RELIEF);
  // blocks of stucco between them on a blue stone foot, and the posters
  const spans: [number, number, number][] = [[-HALF, -3.44, MID], [-1.82, -0.92, MID], [0.92, 1.82, MID], [3.44, HALF, MID], [-7.75, -6.95, 0.1], [6.95, 7.75, 0.1]];
  const art: Col[] = ['greyBrick', 'green', 'gold', 'greyBrick', 'red', 'red'];
  spans.forEach(([a, e, o], i) => {
    f.box(X(a), X(e), -0.3, 0.7, o - 0.1, o + 0.1, BASE); for (let k = 0; k < 5; k++) if (k > 3 || i > 3) f.box(X(a) + 0.01, X(e) - 0.01, 0.76 + k * 0.46, 1.17 + k * 0.46, o, o + 0.05, TRIM);
    f.box(X(a) + 0.07, X(e) - 0.07, 0.92, 2.42, o, o + 0.09, RELIEF); f.box(X(a) + 0.12, X(e) - 0.12, 1.2, 2.36, o + 0.09, o + 0.13, art[i]);
    const m = X((a + e) / 2); f.box(m - 0.2, m + 0.2, 1.72, 2.2, o + 0.13, o + 0.165, i % 2 ? 'gold' : 'stone'); f.box(m - 0.24, m + 0.24, 1.34, 1.5, o + 0.13, o + 0.165, i % 2 ? 'stone' : 'red');
  });
  for (const d of [-2.63, 2.63]) { const h = DOORS(X)[d < 0 ? 0 : 2]; f.voussoirs(h, TRIM, 9, 0.02, 0.42, 0.07, MID); f.keystone(h, TRIM, 0.3, -0.06, 0.42, 0.2, MID); }
  // side gates: panelled doors under a fanlight in a carved surround
  for (const h of GATES(X)) {
    f.glaze({...h, y0: 1.98}, {frame: DOOR, depth: 0.22, lights: 2, bar: 0.1, rail: true}); f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, 1.98), [], -0.22, DOOR); f.box(h.t - 0.7, h.t + 0.7, 0.06, 1.98, -0.22, -0.13, DOOR);
    for (const s of [-1, 1]) for (const [y0, y1] of [[0.16, 0.72], [0.84, 1.86]]) { f.box(h.t + s * 0.36 - 0.25, h.t + s * 0.36 + 0.25, y0, y1, -0.13, -0.09, DOOR); f.box(h.t + s * 0.36 - 0.13, h.t + s * 0.36 + 0.13, y0 + 0.13, y1 - 0.13, -0.09, -0.05, DOOR); }
    f.hood(h, TRIM, 0.22, 0.1, 0.02); f.keystone(h, TRIM, 0.26, 0.0, 0.4, 0.18); for (const s of [-1, 1]) { f.box(h.t + s * 0.89 - 0.12, h.t + s * 0.89 + 0.12, 0, 1.95, 0, 0.09, TRIM); f.box(h.t + s * 0.89 - 0.15, h.t + s * 0.89 + 0.15, 1.92, 2.06, 0, 0.13, TRIM); f.disc(h.t + s * 0.83, 2.74, 0.17, 0.04, RELIEF, 8); }
  }
  // the band and the moulding under the balcony
  f.band(X(-HALF) - 0.05, X(HALF) + 0.05, 3.12, 3.3, 0.09, TRIM, MID); f.put(profile([[0.1, 3.66], [MID + 0.08, 3.66], [MID + 0.2, 3.84], [MID + 0.62, 3.9], [MID + 0.62, 4.0], [0.1, 4.04]], X(-HALF) - 0.2, X(HALF) + 0.2), TRIM);
  for (const [a, e] of [[-0.05, X(-HALF) - 0.2], [X(HALF) + 0.2, f.len + 0.05]]) { f.band(a, e, 3.12, 3.28, 0.08, TRIM); f.put(profile([[-0.1, 3.66], [0.08, 3.66], [0.18, 3.84], [0.36, 3.9], [0.36, 4.0], [-0.1, 4.04]], a, e), TRIM); }
}

function balcony(f: Front, X: At) {
  const o = MID + 0.32, baluster = (t: number) => { f.put(new T.CylinderGeometry(0.05, 0.095, 0.26, 7).translate(t, 4.33, o), TRIM); f.put(new T.CylinderGeometry(0.07, 0.045, 0.22, 7).translate(t, 4.57, o), TRIM); };
  for (const d of BAYS) { solid(f, X(d) - 0.88, X(d) + 0.88, 4.02, 4.2, o - 0.14, o + 0.14, TRIM); solid(f, X(d) - 0.88, X(d) + 0.88, 4.68, 4.84, o - 0.15, o + 0.15, TRIM); for (let k = 0; k < 8; k++) baluster(X(d) - 0.73 + k * 0.208); }
  // under the arched windows: a panelled parapet on two brackets
  for (const d of SIDES) {
    f.box(X(d) - 1.0, X(d) + 1.0, 4.04, 4.66, 0, 0.14, WALL); f.box(X(d) - 1.05, X(d) + 1.05, 4.62, 4.76, 0, 0.26, TRIM);
    for (const s of [-0.38, 0, 0.38]) f.box(X(d) + s - 0.14, X(d) + s + 0.14, 4.2, 4.46, 0.14, 0.18, TRIM); for (const s of [-0.8, 0.8]) f.put(profile([[0.1, 4.1], [0.17, 4.1], [0.3, 4.5], [0.3, 4.64], [0.1, 4.64]], X(d + s) - 0.13, X(d + s) + 0.13), TRIM);
  }
}

function upperStoreys(f: Front, X: At) {
  for (const h of TALL(X)) {
    f.glaze(h, {frame: SASH, depth: 0.28, lights: 2, transoms: [5.75], bar: 0.09, rail: true}, MID);
    for (const s of [-1, 1]) { const m = h.t + s * 0.27, bar = (a: P2, e: P2) => { const n = Math.hypot(e[0] - a[0], e[1] - a[1]), u = -(e[1] - a[1]) / n * 0.02, v = (e[0] - a[0]) / n * 0.02; f.face([[a[0] - u, a[1] - v], [e[0] - u, e[1] - v], [e[0] + u, e[1] + v], [a[0] + u, a[1] + v]], [], MID - 0.225, SASH); }; bar([m - 0.18, 5.82], [m + 0.18, 6.48]); bar([m - 0.18, 6.48], [m + 0.18, 5.82]); }
    f.surround(h, TRIM, 0.13, 0.06, MID); f.box(h.t - 0.72, h.t + 0.72, 6.76, 6.92, MID, MID + 0.12, TRIM);
    // pediment on two consoles
    for (const s of [-0.68, 0.68]) f.put(profile([[MID, 6.98], [MID + 0.08, 6.98], [MID + 0.3, 7.3], [MID + 0.3, 7.42], [MID, 7.42]], h.t + s - 0.1, h.t + s + 0.1), TRIM);
    f.box(h.t - 0.95, h.t + 0.95, 7.4, 7.54, MID, MID + 0.4, TRIM); f.slab([[h.t - 0.8, 7.54], [h.t + 0.8, 7.54], [h.t, 7.98]], MID, MID + 0.2, WALL); gable(f, h.t, 0.97, 7.52, 8.1, MID, MID + 0.42, 0.13);
  }
  const upper = (h: Hole, o: number) => f.glaze(h, {frame: SASH, depth: 0.24, lights: 1, transoms: [9.55], bar: 0.055, rail: true}, o);
  for (const h of PAIRS(X)) upper(h, MID); for (const h of TRIPLES(X)) upper(h, 0);
  const consoles = (t: number, o: number) => { f.box(t - 0.07, t + 0.07, 8.7, 10.2, o, o + 0.07, TRIM); f.put(profile([[o, 9.0], [o + 0.08, 9.0], [o + 0.24, 9.45], [o + 0.24, 9.6], [o, 9.6]], t - 0.075, t + 0.075), TRIM); };
  for (const d of BAYS) { consoles(X(d), MID); frame(f, X(d), 0.62, MID); } for (const d of SIDES) { for (const s of [-0.325, 0.325]) consoles(X(d + s), 0); frame(f, X(d), 0.94, 0); }
  f.band(X(-HALF), X(HALF), 8.36, 8.52, 0.12, TRIM, MID); for (const [a, e] of [[0, X(-HALF)], [X(HALF), f.len]]) f.band(a, e, 8.36, 8.52, 0.12, TRIM);
  // arched windows of the side bays between little columns, under a curved pediment
  for (const h of ARCHED(X)) {
    f.glaze(h, {frame: SASH, depth: 0.22, lights: 2, transoms: [5.95], bar: 0.07, rail: true}); f.hood(h, TRIM, 0.16, 0.08, 0.02); f.keystone(h, TRIM, 0.2, -0.02, 0.3, 0.16);
    for (const s of [-0.8, 0.8]) { f.column(h.t + s, 0.14, 4.76, 6.85, 0.1, TRIM, 8); f.box(h.t + s - 0.14, h.t + s + 0.14, 4.76, 5.3, 0, 0.27, TRIM); f.box(h.t + s - 0.14, h.t + s + 0.14, 6.8, 6.98, 0, 0.28, TRIM); }
    f.box(h.t - 1.0, h.t + 1.0, 6.98, 7.2, 0, 0.3, TRIM); f.dentils(h.t - 1.0, h.t + 1.0, 7.36, 7.48, 0.16, 0.55, 0.36, TRIM); f.box(h.t - 1.12, h.t + 1.12, 7.48, 7.6, 0, 0.44, TRIM);
    const arc = (r: number, y: number): P2[] => Array.from({length: 11}, (_, k) => { const a = Math.PI * (k / 10); return [h.t + r * Math.cos(a), y + 0.68 * (r / 1.12) * Math.sin(a)] as P2; });
    f.slab(arc(0.98, 7.6), 0, 0.2, WALL); f.slab([...arc(1.14, 7.58), ...arc(0.96, 7.6).reverse()], 0.02, 0.46, TRIM);
  }
  // corner piers
  for (const d of [-7.35, 7.35]) {
    for (const [y0, y1, w, o] of [[3.98, 5.1, 0.9, 0.3], [5.1, 5.24, 0.98, 0.36], [5.24, 6.7, 0.66, 0.16], [6.7, 6.86, 0.78, 0.24], [6.86, 10.05, 0.62, 0.13], [10.05, 10.25, 0.74, 0.22], [10.25, 10.8, 0.62, 0.13], [10.8, 10.95, 0.8, 0.26]] as const) f.box(X(d) - w / 2, X(d) + w / 2, y0, y1, 0, o, y1 - y0 > 1 ? WALL : TRIM);
    f.box(X(d) - 0.22, X(d) + 0.22, 4.2, 4.85, 0.3, 0.34, TRIM); f.box(X(d) - 0.2, X(d) + 0.2, 5.5, 6.45, 0.16, 0.2, TRIM);
  }
}
const frame = (f: Front, t: number, half: number, o: number) => { for (const s of [-1, 1]) { f.box(t + s * (half + 0.07) - 0.07, t + s * (half + 0.07) + 0.07, 8.52, 10.24, o, o + 0.08, TRIM); f.box(t + s * (half + 0.07) - 0.12, t + s * (half + 0.07) + 0.12, 9.5, 9.64, o, o + 0.12, TRIM); } f.box(t - half - 0.2, t + half + 0.2, 10.24, 10.4, o, o + 0.14, TRIM); };
/** The two sloping mouldings of a pediment. */
function gable(f: Front, t: number, half: number, y0: number, y1: number, o0: number, o1: number, th: number) {
  for (const s of [-1, 1]) { const r: P2[] = [[t + s * half, y0], [t, y1 - th], [t, y1], [t + s * half, y0 + th]]; f.slab(s < 0 ? r : r.reverse(), o0, o1, TRIM); }
}

function columns(f: Front, X: At) {
  const o = MID + 0.42, ring = (r: number, y0: number, y1: number, t: number, c: Col = TRIM, r2 = r) => f.put(new T.CylinderGeometry(r2, r, y1 - y0, 14).translate(t, (y0 + y1) / 2, o), c);
  for (const d of COLUMNS) {
    const t = X(d); solid(f, t - 0.46, t + 0.46, 3.98, 5.02, MID - 0.02, MID + 0.86, WALL); solid(f, t - 0.52, t + 0.52, 5.02, 5.16, MID - 0.02, MID + 0.92, TRIM); f.box(t - 0.28, t + 0.28, 4.2, 4.82, MID + 0.86, MID + 0.9, TRIM);
    ring(0.43, 5.16, 5.3, t); ring(0.38, 5.3, 5.42, t); fluted(f, t, o, 0.34, 0.34, 5.42, 6.78); ring(0.39, 6.78, 6.92, t); fluted(f, t, o, 0.33, 0.28, 6.92, 10.12); ring(0.31, 10.12, 10.2, t);
    // leafy capital: a flaring bell with two rows of leaves and corner scrolls
    ring(0.27, 10.2, 10.78, t, TRIM, 0.4); for (let k = 0; k < 8; k++) for (const [y, r] of [[10.32, 0.33], [10.52, 0.38]]) { const a = (k + (y > 10.4 ? 0.5 : 0)) * Math.PI / 4; f.put(new T.BoxGeometry(0.16, 0.2, 0.07).rotateX(0.35).rotateY(a).translate(t + r * Math.sin(a), y, o + r * Math.cos(a)), TRIM); }
    for (const [a, e] of [[-1, 1], [1, 1]]) f.put(new T.CylinderGeometry(0.1, 0.1, 0.12, 8).rotateX(Math.PI / 2).rotateY(a * Math.PI / 4).translate(t + a * 0.36, 10.68, o + e * 0.36), TRIM); solid(f, t - 0.46, t + 0.46, 10.78, 10.92, o - 0.44, o + 0.46, TRIM);
  }
}
/** A shaft with sixteen flutes. */
function fluted(f: Front, t: number, o: number, r0: number, r1: number, y0: number, y1: number) {
  const n = 32, g = new T.CylinderGeometry(r1, r0, y1 - y0, n, 1, true), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) if ((i % (n + 1)) % 2) p.setXYZ(i, p.getX(i) * 0.86, p.getY(i), p.getZ(i) * 0.86);
  f.put(g.translate(t, (y0 + y1) / 2, o), TRIM);
}

/** A person in relief: gown, chest, head, an arm. */
function figure(f: Front, t: number, y: number, h: number, o: number, lean: number) {
  const at = (g: T.BufferGeometry, dy: number, dt = 0, dz = 0.02) => f.put(g.translate(t + dt * h, y + dy * h, o + dz), RELIEF);
  at(new T.CylinderGeometry(0.11 * h, 0.2 * h, 0.6 * h, 6).scale(1, 1, 0.6), 0.3); at(new T.CylinderGeometry(0.09 * h, 0.12 * h, 0.25 * h, 6).scale(1, 1, 0.7), 0.68, lean * 0.03); at(new T.IcosahedronGeometry(0.095 * h, 0), 0.9, lean * 0.06, 0.05);
  at(new T.BoxGeometry(0.34 * h, 0.07 * h, 0.08).rotateZ(lean * 0.6), 0.66, lean * 0.16, 0.05);
}

function entablature(f: Front, X: At) {
  const o1 = MID + 0.86, face = X(-HALF) + 0.06, end = X(HALF) - 0.06;
  // architrave and frieze over the columns, with the name in dark letters
  solid(f, face, end, 10.92, 11.14, MID - 0.02, o1 - 0.04, TRIM); solid(f, face + 0.04, end - 0.04, 11.14, 11.86, MID - 0.02, o1 - 0.1, WALL); letters(f, 'HOLLANDSCHE SCHOUWBURG', X(0), 11.28, 0.45, 7.5, o1 - 0.1, o1 + 0.02, INK);
  f.put(profile([[0, 11.86], [o1, 11.86], [o1 + 0.1, 12.02], [o1 + 0.12, 12.24], [o1 + 0.55, 12.28], [o1 + 0.62, 12.5], [0, 12.56]], face - 0.3, end + 0.3), TRIM); for (let k = 0; k < 24; k++) solid(f, face - 0.16 + k * 0.394, face + 0.02 + k * 0.394, 12.06, 12.27, o1, o1 + 0.46, TRIM);
  // pediment with its figures
  const half = 4.95, y0 = 12.56, top = 15.25; f.slab([[X(-half) + 0.2, y0], [X(half) - 0.2, y0], [X(0), top - 0.2]], -0.42, o1 - 0.12, WALL); gable(f, X(0), half, y0 - 0.02, top + 0.12, -0.44, o1 + 0.62, 0.34); gable(f, X(0), half - 0.75, y0 + 0.04, top - 0.3, o1 - 0.14, o1 + 0.16, 0.14);
  for (let k = 0; k < 15; k++) { const d = -3.36 + k * 0.48, room = (1 - Math.abs(d) / 4.0) * 2.02; figure(f, X(d), y0 + (k % 2 ? 0 : 0.02), Math.min(1.75, Math.max(0.4, room * (k % 2 ? 0.86 : 1))), o1 - 0.12, d < 0 ? 1 : -1); }
  for (const s of [-1, 1]) for (let k = 1; k < 13; k++) { const d = s * k * 0.36, y = top - 0.52 - Math.abs(d) * (top - y0) / half; f.put(new T.BoxGeometry(0.17, 0.16, 0.42).rotateZ(-s * 0.49).translate(X(d), y + 0.1, o1 + 0.18), TRIM); }
  // side bays: carved frieze, brackets and cornice, breaking forward over the corner piers
  for (const s of [-1, 1]) {
    const a = s < 0 ? 0 : X(HALF), e = s < 0 ? X(-HALF) : f.len, m = X(s * 5.6), pier = X(s * 7.35);
    f.band(a, e, 10.78, 10.92, 0.1, TRIM); f.band(a, e, 11.62, 11.76, 0.12, TRIM); for (let k = 0; k < 8; k++) figure(f, m - 1.05 + k * 0.3, 10.92, k % 3 ? 0.6 : 0.68, 0, k % 2 ? 1 : -1);
    const run = (t0: number, t1: number, up: number) => f.put(profile([[-0.36, 11.76], [0.14 + up, 11.76], [0.2 + up, 12.0], [0.62 + up, 12.05], [0.7 + up, 12.3], [-0.36, 12.5]], t0, t1), TRIM);
    if (s < 0) { run(-0.3, pier + 0.5, 0.16); run(pier + 0.5, e, 0); } else { run(pier - 0.5, e + 0.3, 0.16); run(a, pier - 0.5, 0); }
    for (let k = 0; k < 7; k++) f.box(m - 1.0 + k * 0.33, m - 0.84 + k * 0.33, 11.8, 12.0, 0.1, 0.56, TRIM); for (const d of [-0.36, 0, 0.36]) f.box(pier + d - 0.08, pier + d + 0.08, 11.8, 12.0, 0.2, 0.72, TRIM); f.box(pier - 0.36, pier + 0.36, 10.92, 11.62, 0, 0.13, WALL);
  }
  // the flagpole leaning out from the balcony
  const p = new T.Vector3(X(-0.1), 4.7, MID + 0.36), q = new T.Vector3(X(-0.7), 11.0, MID + 3.4), v = q.clone().sub(p); f.put(new T.CylinderGeometry(0.035, 0.05, v.length(), 6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize())).translate(...p.clone().add(v.multiplyScalar(0.5)).toArray()), DOOR);
}

/** The memorial in the open court: a tall pylon on a stepped base at the far end. */
function court(b: BuildingTools) {
  const [x, z] = [-5.6, 9.6], put = (g: T.BufferGeometry, y: number) => b.add(g.rotateY(-0.51), BASE, x, y, z);
  put(new T.BoxGeometry(3.4, 0.3, 3.4), 0.15); put(new T.BoxGeometry(2.4, 0.3, 2.4), 0.45); put(new T.CylinderGeometry(0.22, 0.5, 6.8, 4), 4.6 - 0.6);
}
