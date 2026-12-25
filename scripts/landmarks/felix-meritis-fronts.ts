/**
 * The two street fronts of Felix Meritis's pand (felix-meritis-builder.ts holds the measured plan and the round hall).
 *
 * Keizersgracht 324: TMX7316010203-001975_pano_0000_000177 (from the water, January 2021, square on) straightened on the front line and
 * fitted to its 18.6 m; close detail from b_20241121_1354_Track03_Sphere_00890. Prinsengracht 471 and 473:
 * b_20241121_1354_Track03_Sphere_00393, recording_2025-06-16_04-42-37_02289 and, for the heights, TMX7316010203-001974_pano_0000_000775
 * (all Gemeente Amsterdam, CC BY 4.0). Both fronts are drawn in the model frame; `t` runs from the viewer's left.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {backFace, letters, slabWall, solid} from './shell-front-kit';

const STONE: Col = 'stone', CARVED: Col = 'sandstone', FOOT: Col = 'concrete', SASH: Col = 'frame', IRON: Col = 'bronze', BLACK: Col = 'green', PANEL: Col = 'pink', RENDER: Col = 'ochre', BLUE: Col = 'blue', BRICK: Col = 'greyBrick';
const win = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});

/** A side profile [o, y] run from t0 to t1 as a closed solid. */
function profile(p: P2[], t0: number, t1: number) {
  const g = new T.ExtrudeGeometry(new T.Shape(p.map(q => new T.Vector2(...q))), {depth: t1 - t0, bevelEnabled: false, curveSegments: 1});
  return g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0))).translate(t1, 0, 0);
}
/** Many-paned sashes: `cols` panes wide, a thick bar in the middle, thin ones between, rows about `pitch` high. */
function sashes(f: Front, h: Hole, depth: number, cols: number, pitch: number, thick: number[]) {
  f.glaze(h, {frame: SASH, depth, lights: 2, transoms: thick, bar: 0.09, rail: true});
  const top = h.y1 - (h.rise ?? 0), z = -depth + 0.055, a = h.t - h.w / 2 + 0.09, e = h.t + h.w / 2 - 0.09, n = Math.round((top - h.y0) / pitch);
  for (let k = 1; k < cols; k++) if (k !== cols / 2) { const t = h.t - h.w / 2 + h.w * k / cols; f.face(rect(t - 0.016, t + 0.016, h.y0 + 0.09, top - 0.02), [], z, SASH); }
  for (let k = 1; k < n; k++) { const y = h.y0 + (top - h.y0) * k / n; if (thick.every(q => Math.abs(q - y) > 0.12)) f.face(rect(a, e, y - 0.016, y + 0.016), [], z, SASH); }
  if (h.rise) for (const q of [0.25, 0.5, 0.75]) { const u = Math.cos(q * Math.PI), v = Math.sin(q * Math.PI), r = h.w / 2 - 0.08, s = 0.24; f.face([[h.t + u * s + v * 0.02, top + v * s - u * 0.02], [h.t + u * r + v * 0.02, top + v * r - u * 0.02], [h.t + u * r - v * 0.02, top + v * r + u * 0.02], [h.t + u * s - v * 0.02, top + v * s + u * 0.02]], [], z, SASH); }
}

const M = 9.3, BAYS = [-6.47, -3.24, 0, 3.24, 6.47], COLUMNS = [-5.0, -1.67, 1.67, 5.0], TOP = 20.12;

export function keizersgracht(b: BuildingTools, a: P2, e: P2) {
  const f = new Front(b, a, e), L = f.len, X = (d: number) => M + d;
  const ground = BAYS.filter(d => d).map(d => win(X(d * 1.02), 1.68, 1.24, 4.76)), door = round(X(0), 1.6, 0.42, 4.86), arched = BAYS.map(d => round(X(d), 1.46, 6.62, 10.95)), upper = BAYS.map(d => win(X(d), 1.48, 13.36, 16.02));
  slabWall(f, rect(0, L, -0.3, TOP), [...ground, door, ...arched, ...upper], STONE, 0.28);
  // ground storey: grooved blocks, windows in a sunk frame under splayed lintels with carved consoles
  const gaps: [number, number][] = [[0.03, X(-7.72)], [X(-5.48), X(-4.42)], [X(-2.18), X(-1.25)], [X(1.25), X(2.18)], [X(4.42), X(5.48)], [X(7.72), L - 0.03]];
  f.box(0, X(-1.25), -0.3, 1.02, 0, 0.13, FOOT); f.box(X(1.25), L, -0.3, 1.02, 0, 0.13, FOOT);
  for (const [t0, t1] of gaps) for (let k = 0; k < 8; k++) f.box(t0, t1, 1.12 + k * 0.505, 1.58 + k * 0.505, 0, 0.09, STONE);
  for (const h of ground) {
    sashes(f, h, 0.26, 4, 0.46, [3.55]); f.box(h.t - 1.12, h.t + 1.12, 1.02, 1.14, 0, 0.2, FOOT);
    for (const [u0, u1, w0, w1] of [[-1.1, -0.66, -1.5, -0.92], [-0.62, -0.26, -0.88, -0.28], [0.26, 0.62, 0.28, 0.88], [0.66, 1.1, 0.92, 1.5]]) f.slab([[h.t + u0, 5.08], [h.t + u1, 5.08], [h.t + w1, 5.86], [h.t + w0, 5.86]], 0, 0.09, STONE);
    carvedConsole(f, h.t, 5.02, 5.94);
  }
  entrance(f, door);
  for (const [t0, t1] of [[0.03, X(-7.7)], [X(-5.0), X(-4.3)], [X(-2.1), X(-1.75)], [X(1.75), X(2.1)], [X(4.3), X(5.0)], [X(7.7), L - 0.03]]) f.box(t0, t1, 5.2, 5.86, 0, 0.09, STONE);
  f.put(profile([[-0.1, 5.96], [0.12, 5.96], [0.2, 6.08], [0.44, 6.14], [0.44, 6.26], [-0.1, 6.32]], -0.08, L + 0.08), STONE);
  // the two upper storeys: iron rails, reliefs, sills
  arched.forEach((h, i) => {
    sashes(f, h, 0.26, 4, 0.55, [h.y1 - 0.73]); f.surround(h, STONE, 0.12, 0.05);
    const o = 0.16; for (const y of [6.72, 7.2]) solid(f, h.t - 0.82, h.t + 0.82, y, y + 0.045, o - 0.02, o + 0.03, IRON); for (let k = 0; k < 9; k++) { const t = h.t - 0.78 + k * 0.195; solid(f, t - 0.015, t + 0.015, 6.34, 7.2, o - 0.01, o + 0.02, IRON); } for (let k = 0; k < 4; k++) f.put(new T.TorusGeometry(0.12, 0.018, 4, 8).translate(h.t - 0.585 + k * 0.39, 6.98, o), IRON);
    relief(f, h.t, 11.86, 12.76, i); const u = upper[i]; sashes(f, u, 0.24, 4, 0.44, [15.0]); f.box(u.t - 0.86, u.t + 0.86, 13.16, 13.3, 0, 0.13, STONE); f.surround(u, STONE, 0.1, 0.04);
  });
  // rusticated end piers, columns, the temple front
  for (const [t0, t1] of [[0, 1.5], [L - 1.5, L]]) { f.box(t0, t1, 6.32, 17.6, 0, 0.16, STONE); for (let k = 0; k < 20; k++) f.box(t0 + 0.02, t1 - 0.02, 6.5 + k * 0.555, 7.0 + k * 0.555, 0.16, 0.21, STONE); }
  for (const d of COLUMNS) column(f, X(d));
  sideEntablature(f, 0, X(-6.05), true); sideEntablature(f, X(6.05), L, false);
  temple(f, X);
  for (const [t0, t1] of [[0.0, X(-4.6)], [X(4.6), L]] as const) attic(f, t0, t1, t0 < 1);
}

/** Bracket carved with a leaf over a window or on a keystone. */
function carvedConsole(f: Front, t: number, y0: number, y1: number, w = 0.42) {
  f.put(profile([[0, y0], [0.12, y0], [0.17, y0 + 0.3], [0.34, y1 - 0.12], [0.34, y1], [0, y1]], t - w / 2, t + w / 2), STONE);
  f.box(t - w * 0.28, t + w * 0.28, y1 - 0.42, y1 - 0.12, 0.2, 0.39, CARVED); f.put(new T.ConeGeometry(0.12, 0.42, 5).rotateX(Math.PI).scale(1, 1, 0.5).translate(t, y0 + 0.32, 0.2), CARVED);
}

function entrance(f: Front, h: Hole) {
  f.glaze({...h, y0: 3.72}, {frame: SASH, depth: 0.27, lights: 1, bar: 0.07, rail: true}); for (const q of [0.2, 0.4, 0.6, 0.8]) { const u = Math.cos(q * Math.PI), v = Math.sin(q * Math.PI), s = 4.06; f.face([[h.t + v * 0.02, s - u * 0.02], [h.t + u * 0.74 + v * 0.02, s + v * 0.74 - u * 0.02], [h.t + u * 0.74 - v * 0.02, s + v * 0.74 + u * 0.02], [h.t - v * 0.02, s + u * 0.02]], [], -0.21, SASH); }
  f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, 3.72), [], -0.27, 'dark'); f.box(h.t - 0.8, h.t + 0.8, 3.62, 3.78, -0.27, -0.1, STONE);
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.55, 1.15], [1.3, 2.35], [2.5, 3.5]]) { f.box(h.t + s * 0.38 - 0.31, h.t + s * 0.38 + 0.31, y0, y1, -0.27, -0.2, 'dark'); f.box(h.t + s * 0.38 - 0.16, h.t + s * 0.38 + 0.16, y0 + 0.14, y1 - 0.14, -0.2, -0.16, 'dark'); }
  f.surround(h, STONE, 0.2, 0.12); const big: Hole = {...h, w: h.w + 0.44, y1: h.y1 + 0.22, rise: h.w / 2 + 0.22}; f.surround(big, STONE, 0.2, 0.06); for (const s of [-1, 1]) f.box(h.t + s * 0.93 - 0.16, h.t + s * 0.93 + 0.16, 3.72, 4.02, 0, 0.2, STONE);
  f.box(h.t - 1.3, h.t + 1.3, -0.3, 0.2, 0, 0.75, FOOT); f.box(h.t - 1.05, h.t + 1.05, 0.2, 0.46, -0.24, 0.42, FOOT);
  // cartouche in a scrolled frame, garlands of leaves swung to two hooks and hanging down
  f.put(new T.IcosahedronGeometry(0.34, 1).scale(1, 1.15, 0.55).translate(h.t, 5.5, 0.18), STONE); f.put(new T.TorusGeometry(0.33, 0.08, 5, 10).scale(1, 1.25, 1).translate(h.t, 5.5, 0.2), CARVED); f.put(new T.ConeGeometry(0.22, 0.4, 6).rotateX(Math.PI).scale(1, 1, 0.6).translate(h.t, 4.98, 0.18), CARVED);
  const leaf = (t: number, y: number, r: number) => f.put(new T.IcosahedronGeometry(r, 0).scale(1, 1, 0.8).rotateZ(t * 7).translate(t, y, 0.1), CARVED);
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 8; k++) { const q = k / 8; leaf(h.t + s * (0.4 + 1.38 * q), 5.42 - 0.42 * Math.sin(q * Math.PI) + 0.12 * q, 0.085 + 0.04 * Math.sin(q * Math.PI)); }
    for (let k = 0; k < 8; k++) leaf(h.t + s * (1.8 + 0.03 * (k % 2 ? 1 : -1)), 5.3 - k * 0.17, 0.13 - k * 0.008); f.box(h.t + s * 1.8 - 0.17, h.t + s * 1.8 + 0.17, 5.5, 5.72, 0, 0.17, CARVED);
  }
}

/** A sunk panel with crossed attributes of the arts and sciences: globe, lyre, torch, palette, scrolls. */
function relief(f: Front, t: number, y0: number, y1: number, i: number) {
  const m = (y0 + y1) / 2, o = 0.05; f.box(t - 0.73, t + 0.73, y0, y1, 0, 0.05, CARVED); for (const [a0, a1, b0, b1] of [[-0.8, 0.8, y0 - 0.07, y0], [-0.8, 0.8, y1, y1 + 0.07], [-0.8, -0.73, y0, y1], [0.73, 0.8, y0, y1]]) f.box(t + a0, t + a1, b0, b1, 0, 0.1, STONE);
  const rod = (x: number, y: number, len: number, turn: number, r = 0.035) => f.put(new T.CylinderGeometry(r, r * 1.5, len, 5).rotateZ(turn).translate(t + x, m + y, o + 0.04), STONE);
  rod(-0.05, 0, 1.05, 1.15); rod(0.05, 0, 1.05, -1.15); rod(0.3 * (i % 2 ? 1 : -1), 0.03, 0.7, 0.35 * (i % 2 ? 1 : -1), 0.05);
  f.put((i % 2 ? new T.TorusGeometry(0.2, 0.055, 5, 9) : new T.IcosahedronGeometry(0.23, 1).scale(1, 1, 0.5)).translate(t, m, o + 0.05), STONE); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) f.put(new T.IcosahedronGeometry(0.085, 0).scale(1.3, 1, 0.6).translate(t + s * (0.33 + k * 0.1), m + (k % 2 ? 0.16 : -0.18) * (i % 3 ? 1 : -1), o + 0.03), STONE);
}

function column(f: Front, t: number) {
  const o = 0.62, ring = (r0: number, r1: number, y0: number, y1: number, c: Col = STONE, n = 18) => f.put(new T.CylinderGeometry(r1, r0, y1 - y0, n).translate(t, (y0 + y1) / 2, o), c);
  solid(f, t - 0.7, t + 0.7, 6.26, 7.02, -0.02, 1.28, STONE); ring(0.6, 0.6, 7.02, 7.14); ring(0.6, 0.54, 7.14, 7.3); ring(0.5, 0.485, 7.3, 11.5); ring(0.485, 0.42, 11.5, 16.0); ring(0.47, 0.47, 16.0, 16.1);
  // Corinthian capital, weathered dark: a bell, two rows of leaves bending out, scrolls at the corners, a hollow-sided top
  ring(0.4, 0.5, 16.1, 17.42, CARVED, 12);
  for (const [n, y, r, h, bend, shift] of [[8, 16.38, 0.47, 0.52, 0.28, 0], [8, 16.76, 0.52, 0.5, 0.36, 0.5]]) for (let k = 0; k < n; k++) { const a = (k + shift) * 2 * Math.PI / n; f.put(new T.BoxGeometry(0.25, h, 0.08).rotateX(bend).rotateY(a).translate(t + r * Math.sin(a), y, o + r * Math.cos(a)), CARVED); f.put(new T.BoxGeometry(0.2, 0.1, 0.17).rotateY(a).translate(t + (r + 0.12) * Math.sin(a), y + h / 2 - 0.03, o + (r + 0.12) * Math.cos(a)), CARVED); }
  for (const s of [-1, 1]) for (const q of [-1, 1]) f.put(new T.CylinderGeometry(0.14, 0.14, 0.14, 8).rotateX(Math.PI / 2).rotateY(s * q * Math.PI / 4).translate(t + s * 0.52, 17.26, o + q * 0.52), CARVED);
  solid(f, t - 0.68, t + 0.68, 17.42, 17.62, o - 0.66, o + 0.68, STONE);
}

/** Mouldings, frieze and bracketed cornice over the piers and outer bays. */
function sideEntablature(f: Front, t0: number, t1: number, left: boolean) {
  const [p0, p1] = left ? [0, 1.5] : [t1 - 1.5, t1], run = (a: number, e: number, up: number) => {
    f.put(profile([[-0.1, 17.6], [0.12 + up, 17.6], [0.12 + up, 17.9], [0.2 + up, 17.95], [0.2 + up, 18.2], [0.3 + up, 18.3], [0.06 + up, 18.36], [0.06 + up, 19.0], [0.24 + up, 19.18], [0.3 + up, 19.45], [0.62 + up, 19.56], [0.7 + up, 19.86], [-0.34, 20.14]], a, e), STONE);
  };
  if (left) { run(p0 - 0.02, p1 + 0.06, 0.16); run(p1 + 0.06, t1, 0); } else { run(p0 - 0.06, p1 + 0.02, 0.16); run(t0, p0 - 0.06, 0); }
}

function temple(f: Front, X: (d: number) => number) {
  const half = 5.75, o = 1.18, [t0, t1] = [X(-half), X(half)];
  solid(f, t0, t1, 17.6, 17.9, -0.02, o, STONE); solid(f, t0 - 0.05, t1 + 0.05, 17.9, 18.22, -0.02, o + 0.07, STONE); solid(f, t0 - 0.12, t1 + 0.12, 18.22, 18.34, -0.02, o + 0.17, STONE); solid(f, t0, t1, 18.34, 19.02, -0.02, o, STONE);
  letters(f, 'F E L I X', X(-2.35), 18.48, 0.42, 2.7, o, o + 0.045, IRON); letters(f, 'M E R I T I S', X(1.95), 18.48, 0.42, 4.0, o, o + 0.045, IRON);
  const e0 = X(-half - 0.62), e1 = X(half + 0.62), modillion = (t: number, y: number, tilt = 0) => f.put(new T.BoxGeometry(0.24, 0.26, 0.62).rotateZ(tilt).translate(t, y, o + 0.36), STONE);
  f.put(profile([[0, 19.02], [o + 0.05, 19.02], [o + 0.14, 19.2], [o + 0.16, 19.52], [0, 19.52]], t0 - 0.1, t1 + 0.1), STONE); for (let k = 0; k < 21; k++) modillion(t0 + 0.02 + k * (t1 - t0 - 0.04) / 20, 19.38);
  f.put(profile([[-0.3, 19.52], [o + 0.72, 19.52], [o + 0.74, 19.74], [o + 0.86, 19.94], [-0.3, 20.04]], e0, e1), STONE);
  // pediment: a set-back field, sloping cornices with their own brackets, a crowned oval shield between branches
  const y0 = 20.04, top = 22.95, slope = (top - y0) / (half + 0.62); f.slab([[e0 + 0.3, y0], [e1 - 0.3, y0], [X(0), top - 0.25]], -0.36, o - 0.02, STONE);
  for (const s of [-1, 1]) {
    const bar = (dy: number, th: number, out: number, inset: number) => { const r: P2[] = [[X(s * (half + 0.62 - inset)), y0 + dy * 0.2], [X(0), top - dy - th], [X(0), top - dy], [X(s * (half + 0.62 - inset)), y0 + dy * 0.2 + th * 0.6]]; f.slab(s < 0 ? r : r.reverse(), -0.38, out, STONE); };
    bar(0, 0.3, o + 0.84, 0); bar(0.32, 0.18, o + 0.2, 0.9); for (let k = 1; k < 10; k++) { const d = k * 0.56; modillion(X(s * d), top - 0.44 - d * slope, -s * Math.atan(slope)); }
    for (let k = 0; k < 13; k++) { const d = 0.72 + k * 0.17, h = Math.max(0.1, (1 - d / 5.0) * 1.35); f.put(new T.IcosahedronGeometry(0.17 - k * 0.005, 0).scale(1.25, 1, 0.8).rotateZ(k).translate(X(s * d), y0 + 0.16 + h * (k % 3) / 2.6, o + 0.05), CARVED); }
  }
  f.put(new T.CylinderGeometry(0.56, 0.56, 0.16, 16).rotateX(Math.PI / 2).scale(0.9, 1.08, 1).translate(X(0), 20.78, o + 0.06), STONE); f.put(new T.TorusGeometry(0.56, 0.085, 6, 16).scale(0.92, 1.1, 1).translate(X(0), 20.78, o + 0.12), CARVED); f.put(new T.CylinderGeometry(0.22, 0.13, 0.26, 7).translate(X(0), 21.55, o + 0.12), CARVED);
}

/** Pedestals and balustrade on the roof edge beside the pediment. */
function attic(f: Front, t0: number, t1: number, left: boolean) {
  const o = 0.12, end = left ? [t0, t0 + 1.4] : [t1 - 1.4, t1], inner = left ? [t0 + 2.75, t1] : [t0, t1 - 2.75], a = left ? end[1] : inner[1], e = left ? inner[0] : end[0];
  for (const [p, q, h] of [[end[0], end[1], 21.75], [inner[0], inner[1], 21.75]]) { solid(f, p, q, 20.05, h - 0.14, -0.32, 0.26, STONE); solid(f, p - 0.05, q + 0.05, h - 0.14, h, -0.36, 0.32, STONE); }
  f.box(end[0] + 0.4, end[1] - 0.4, 20.75, 21.35, 0.26, 0.3, CARVED); solid(f, a, e, 20.05, 20.45, o - 0.2, o + 0.12, STONE); solid(f, a, e, 21.2, 21.4, o - 0.22, o + 0.14, STONE);
  for (let k = 0; k < 5; k++) { const t = a + 0.16 + k * (e - a - 0.32) / 4; f.put(new T.CylinderGeometry(0.06, 0.11, 0.42, 7).translate(t, 20.66, o - 0.04), STONE); f.put(new T.CylinderGeometry(0.09, 0.05, 0.35, 7).translate(t, 21.03, o - 0.04), STONE); }
}

/** Prinsengracht 473: dark brick, twelve wide windows, a white shopfront with its open doorway, a tall white cornice. */
export function prinsengracht473(b: BuildingTools, a: P2, e: P2, top: number) {
  const f = new Front(b, a, e), L = f.len, xs = [1.1, 2.95, 4.72], rows: [number, number][] = [[4.62, 6.72], [7.92, 10.02], [11.24, 13.3], [14.5, 15.95]];
  const holes = rows.flatMap(([y0, y1]) => xs.map(t => win(t, 1.36, y0, y1))), way = win(1.12, 1.42, 0.02, 3.26), shop = win(3.92, 2.9, 0.75, 3.26);
  slabWall(f, rect(0, L, 3.4, top - 0.2), holes, BRICK, 0.2); slabWall(f, rect(0, L, -0.3, 3.4), [way, shop], RENDER, 0.28);
  for (const h of holes) {
    f.glaze(h, {frame: BLACK, depth: 0.18, lights: 2, transoms: h.y0 > 14 ? [] : [h.y1 - 0.72], bar: 0.09, rail: true}); f.surround(h, SASH, 0.075, 0.035); f.box(h.t - 0.8, h.t + 0.8, h.y0 - 0.13, h.y0, 0, 0.13, SASH);
  }
  f.glaze(shop, {frame: SASH, depth: 0.24, lights: 1, bar: 0.09, rail: true}); for (const y of [1.55, 2.35]) f.face(rect(2.6, 5.24, y - 0.02, y + 0.02), [], -0.19, BLACK); f.glaze(way, {frame: SASH, depth: 0.27, lights: 1, transoms: [2.3], bar: 0.12, rail: true}); f.box(0.5, 1.74, 0.02, 0.9, -0.27, -0.16, RENDER);
  for (const [t0, t1] of [[0.02, 0.4], [1.84, 2.44], [L - 0.33, L - 0.02]]) f.box(t0, t1, -0.3, 3.3, 0, 0.09, RENDER); f.box(2.46, L - 0.35, -0.3, 0.62, 0, 0.06, FOOT);
  f.put(profile([[-0.1, 3.4], [0.12, 3.4], [0.12, 3.72], [0.3, 3.84], [0.3, 3.96], [-0.1, 4.0]], -0.03, L + 0.03), RENDER);
  // cornice: white panels between posts under a deep gutter
  f.box(0, L, 16.12, top - 0.52, 0, 0.1, RENDER); for (const t of [0.12, 1.98, 3.84, L - 0.12]) f.box(t - 0.12, t + 0.12, 16.18, top - 0.52, 0.1, 0.19, RENDER); for (const y of [16.18, top - 0.72]) f.box(0, L, y, y + 0.14, 0.1, 0.17, RENDER);
  f.put(profile([[-0.42, top - 0.52], [0.22, top - 0.52], [0.34, top - 0.3], [0.62, top - 0.2], [0.62, top], [-0.42, top + 0.05]], -0.05, L + 0.05), RENDER);
}

/** Prinsengracht 471 (1980s): a grey panel front over a dark two-storey opening with a white corner room, a blue balcony and a blue column. */
export function prinsengracht471(b: BuildingTools, a: P2, e: P2, top: number) {
  const f = new Front(b, a, e), L = f.len, p0 = 0.72, p1 = 4.92, xs = [1.42, 2.84, 4.24], holes: Hole[] = [], strips: Hole[] = [], open = win((p0 + p1) / 2, p1 - p0, 0.0, 6.45);
  for (const y of [8.2, 11.5]) { xs.forEach((t, i) => { holes.push(win(t, i === 1 ? 0.96 : 1.05, i === 1 ? y - 0.62 : y, y + 1.32)); strips.push(win(t, i === 1 ? 0.96 : 1.05, y + 1.56, y + 1.84)); }); }
  slabWall(f, rect(0, L, 7.1, top), [...holes, ...strips], RENDER, 0.2);
  f.face([[0, -0.3], [L, -0.3], [L, 7.1], [0, 7.1]], [outline(open)], 0, BLACK); f.rim(rect(0, L, -0.3, 7.1), -0.35, 0, BLACK); f.rim(outline(open), -0.35, 0, BLACK, true);
  for (const [t0, t1, y0, y1] of [[0, p0, -0.3, 7.1], [p1, L, -0.3, 7.1], [p0, p1, 6.45, 7.1]]) backFace(f, rect(t0, t1, y0, y1), -0.35, BLACK);
  // the grey concrete field: joints round panels, small square vents, french windows behind rails
  f.face(rect(p0, p1, 6.9, 14.0), [...holes, ...strips].map(h => outline(h, 0.02)), 0.06, PANEL); f.rim(rect(p0, p1, 6.9, 14.0), 0, 0.06, PANEL);
  for (const h of holes) f.glaze(h, {frame: SASH, depth: 0.16, lights: 2, bar: 0.07, rail: true}); for (const h of strips) f.glaze(h, {frame: SASH, depth: 0.16, lights: 1, bar: 0.05, rail: true});
  for (const y of [8.2, 11.5]) { solid(f, 2.24, 3.44, y - 0.66, y - 0.6, 0.06, 0.2, BLACK); solid(f, 2.24, 3.44, y + 0.3, y + 0.35, 0.14, 0.2, BLACK); for (let k = 0; k < 13; k++) solid(f, 2.25 + k * 0.0975, 2.27 + k * 0.0975, y - 0.62, y + 0.32, 0.15, 0.18, BLACK); for (const t of [1.42, 4.24]) f.box(t - 0.16, t + 0.16, y - 0.62, y - 0.32, 0.06, 0.1, RENDER); }
  // inside the opening: the white corner room, doors, the balcony with its column
  const D = -1.72, ceil = 6.45;
  f.quad([p0, ceil, 0], [p1, ceil, 0], [p1, ceil, D], [p0, ceil, D], RENDER); f.quad([p0, 0, D], [p1, 0, D], [p1, 0, 0], [p0, 0, 0], FOOT);
  // the windows in here stand in their own openings, 0.12 m deep, like the ones on the street
  const cut = (t0: number, t1: number, y0: number, y1: number): Hole => win((t0 + t1) / 2, t1 - t0, y0, y1), back = [cut(3.05, 3.85, 2.15, 2.75), cut(3.05, 3.85, 3.5, 5.4)], corner = [cut(0.95, 1.8, 2.25, 2.85), cut(0.95, 1.8, 4.55, 5.85)], REC = 0.12;
  f.face(rect(p0, p1, 0, ceil), back.map(h => outline(h)), D, RENDER);
  f.face(rect(p0, 1.98, 0, ceil), corner.map(h => outline(h)), -0.16, RENDER); f.quad([1.98, 0, -0.16], [1.98, 0, -0.24 - REC], [1.98, ceil, -0.24 - REC], [1.98, ceil, -0.16], RENDER);
  for (const [list, o] of [[back, D], [corner, -0.16]] as const) for (const h of list) {
    const [t0, t1] = [h.t - h.w / 2, h.t + h.w / 2]; f.rim(outline(h), o - REC, o, RENDER, true); f.box(t0, t1, h.y0, h.y1, o - REC - 0.02, o - REC + 0.02, 'glass');
    for (const [a0, a1, b0, b1] of [[t0, t0 + 0.03, h.y0, h.y1], [t1 - 0.03, t1, h.y0, h.y1], [t0 + 0.03, t1 - 0.03, h.y0, h.y0 + 0.03], [t0 + 0.03, t1 - 0.03, h.y1 - 0.03, h.y1]]) f.box(a0, a1, b0, b1, o - REC, o - REC + 0.06, SASH);
  }
  solid(f, 0.02, p0, 0, ceil, D - 0.02, -0.34, RENDER); solid(f, p1, L - 0.02, 0, ceil, D - 0.02, -0.34, RENDER);
  const room: P2[] = [[p0, 0], [1.98, 0], [2.6, 1.55], [p0, 1.55]], g = new T.ExtrudeGeometry(new T.Shape(room.map(q => new T.Vector2(...q))), {depth: ceil, bevelEnabled: false}); f.put(g.rotateX(-Math.PI / 2).translate(0, 0, -0.24 - REC), RENDER);
  const pane = (t0: number, t1: number, y0: number, y1: number, o: number, c: Col) => { f.box(t0, t1, y0, y1, o, o + 0.05, SASH); f.box(t0 + 0.06, t1 - 0.06, y0 + 0.06, y1 - 0.06, o + 0.05, o + 0.09, c); };
  pane(0.95, 1.8, 0.05, 2.2, -0.16, BLUE); pane(3.05, 3.85, 0.05, 2.1, D, BLUE);
  f.box(4.1, 4.86, 0.95, 1.75, D, D + 0.14, SASH); for (let k = 1; k < 5; k++) f.box(4.12, 4.84, 0.94 + k * 0.16, 0.96 + k * 0.16, D + 0.14, D + 0.16, BLACK);
  f.slab([[2.3, 3.28], [p1 - 0.02, 3.28], [p1 - 0.02, 3.48], [2.3, 3.48]], D + 0.02, -0.3, BLUE); solid(f, 2.35, p1 - 0.02, 4.42, 4.48, -0.38, -0.32, BLUE); for (let k = 0; k < 19; k++) solid(f, 2.37 + k * 0.14, 2.392 + k * 0.14, 3.48, 4.44, -0.365, -0.335, BLUE); f.column(3.2, -0.2, 0, ceil, 0.11, BLUE, 10);
  for (const t of [L - 0.62, L - 0.3]) f.box(t - 0.13, t + 0.13, 1.85, 2.15, 0, 0.04, SASH);
  // roof terrace rail, white coping, downpipe
  f.box(-0.02, L + 0.02, top - 0.14, top, 0, 0.09, RENDER); solid(f, 0.9, 4.7, top + 0.62, top + 0.67, -0.2, -0.15, BLUE); for (let k = 0; k < 20; k++) solid(f, 0.9 + k * 0.199, 0.92 + k * 0.199, top - 0.02, top + 0.64, -0.19, -0.16, BLUE); f.column(0.3, 0.1, 0, 13.4, 0.05, SASH, 6);
}
