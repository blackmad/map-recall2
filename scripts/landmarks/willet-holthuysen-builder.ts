/**
 * Huis Willet-Holthuysen, Herengracht 605 (1687, front of about 1740), BAG 0363100012171562.
 *
 * The front is read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the BAG line: b_20250120_0926_Track30_Sphere_00022 from
 * across the canal (42 m, so hardly any parallax) and b_20241203_0939_Track01_Sphere_00050 from the street for the door case, the stoop and
 * the banners. Roof and rear follow 3DBAG (CC BY 4.0), redrawn as plain solids. The garden side is read through the fence
 * on the Amstelstraat, 50 m away: TMX7316010203-002042_pano_0000_000443 and TMX7316010203-002865_pano_0002_000159, straightened.
 *
 * Native frame: x east, z south, y up from the pavement; `t` runs from the viewer's left (west).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {hull, letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];
const BRICK: Col = 'brick', STONE: Col = 'sandstone', TRIM: Col = 'stone', FRAME: Col = 'white', IRON: Col = 'copper', DOOR: Col = 'green', TILE: Col = 'slate', STEP: Col = 'greyBrick', RED: Col = 'red', PINK: Col = 'pink', VERDI: Col = 'bronze';
const WEST: P2 = [-3.2, 14.36], EAST: P2 = [11.05, 10.12], FOOT = -0.3, BASE = 2.2, TOP = 14.0, EAVE = 14.65, MID = 7.42;
const DEEP = 17.95;
const AXES = [1.56, 4.48, MID, 10.34, 13.24];

export function buildWilletHolthuysen(b: BuildingTools) { const f = new Front(b, WEST, EAST); front(f); doorCase(f); stoop(f); banners(b, f); roofs(b, f); garden(b, f); }

/** A sash in a deep white frame, five panes wide. */
function sash(f: Front, h: Hole, rows: [number, number], cols = 5) {
  const split = h.y0 + 0.14 + (h.y1 - h.y0 - 0.28) * rows[0] / (rows[0] + rows[1]), half = h.w / 2 - 0.17;
  f.glaze(h, {frame: FRAME, depth: 0.2, lights: 1, transoms: [split], bar: 0.17, rail: true});
  const span = (y0: number, y1: number, n: number, o: number) => { for (let k = 1; k < n; k++) { const y = y0 + (y1 - y0) * k / n; f.face(rect(h.t - half, h.t + half, y - 0.013, y + 0.013), [], o, FRAME); } };
  span(h.y0 + 0.17, split - 0.08, rows[0], -0.16); span(split + 0.08, h.y1 - 0.17, rows[1], -0.16);
  for (let k = 1; k < cols; k++) { const t = h.t - half + 2 * half * k / cols; f.face(rect(t - 0.013, t + 0.013, h.y0 + 0.17, h.y1 - 0.17), [], -0.165, FRAME); }
}
/** A stone sill with the carved garland hanging under it. */
function garland(f: Front, t: number, y: number) {
  f.box(t - 0.9, t + 0.9, y - 0.12, y, 0, 0.16, STONE);
  const low = Array.from({length: 11}, (_, k) => { const u = -1 + k / 5; return [t + u * 0.78, y - 0.16 - 0.2 * (1 - u * u) - (k % 2 ? 0.05 : 0)] as P2; }); f.slab([...low, [t + 0.78, y - 0.12], [t - 0.78, y - 0.12]], 0, 0.09, STONE);
  f.put(new T.IcosahedronGeometry(0.11, 0).translate(t, y - 0.24, 0.08), STONE);
}

function front(f: Front) {
  const L = f.len, W = 1.65, win = (t: number, y0: number, y1: number, w = W): Hole => ({t, w, y0, y1}), sides = AXES.filter(t => t !== MID);
  const low = sides.map(t => win(t, 2.4, 6.2)), mid = sides.map(t => win(t, 7.42, 10.57)), top = AXES.map(t => win(t, 11.55, 13.38));
  const balcony: Hole = {t: MID, w: 1.62, y0: 7.3, y1: 10.6, rise: 0.7}, entry: Hole = {t: MID, w: 1.42, y0: 1.72, y1: 6.12, rise: 0.4};
  const coach = win(1.6, 0.0, 1.5, 1.75), grates = [4.48, 10.34, 13.24].map(t => win(t, 0.55, 1.5, 1.6));
  // the doorway is a notch in both walls, so no sill runs across it where they meet
  const [lb, rb, ...arch] = outline({...entry, y0: BASE});
  slabWall(f, [[0, BASE], lb, ...arch.reverse(), rb, [L, BASE], [L, TOP], [0, TOP]], [...low, ...mid, ...top, balcony], BRICK, 0.28);
  slabWall(f, [[0, FOOT], [L, FOOT], [L, BASE], rb, [rb[0], entry.y0], [lb[0], entry.y0], lb, [0, BASE]], [coach, ...grates], STONE, 0.28);
  for (const h of low) sash(f, h, [5, 4]); for (const h of mid) sash(f, h, [4, 4]); for (const h of top) sash(f, h, [2, 2]);
  for (const t of sides) { garland(f, t, 7.42); garland(f, t, 11.55); }
  // plinth moulding and the stone strips up both edges
  for (const [t0, t1] of [[0, 5.9], [8.95, L]]) { f.box(t0, t1, BASE - 0.04, BASE + 0.1, 0, 0.12, STONE); f.box(t0, t1, BASE + 0.1, BASE + 0.16, 0, 0.18, STONE); }
  for (const [t0, t1] of [[0, 0.58], [L - 0.58, L]]) { f.box(t0, t1, BASE + 0.16, 13.62, 0, 0.1, STONE); for (let y = 3.6; y < 13; y += 1.55) f.box(t0 + 0.02, t1 - 0.02, y, y + 0.025, 0.1, 0.115, STEP); }
  // basement: the coach door, barred windows, notice boards
  f.face(rect(coach.t - 0.875, coach.t + 0.875, 0, 1.5), [], -0.24, DOOR); f.box(coach.t - 0.015, coach.t + 0.015, 0, 1.5, -0.24, -0.2, IRON); for (const s of [-1, 1]) f.box(coach.t + s * 0.44 - 0.2, coach.t + s * 0.44 + 0.2, 0.75, 1.35, -0.24, -0.2, DOOR);
  for (const h of grates) { f.glaze(h, {frame: 'dark', depth: 0.26, lights: 2, bar: 0.06, rail: true}); for (let k = 0; k < 8; k++) { const t = h.t - 0.7 + k * 0.2; f.box(t - 0.02, t + 0.02, h.y0, h.y1, -0.06, -0.02, IRON); } }
  for (const t of [3.05, 11.75]) { f.box(t - 0.28, t + 0.28, 0.62, 1.5, 0, 0.08, IRON); f.box(t - 0.22, t + 0.22, 0.68, 0.98, 0.08, 0.13, FRAME); f.box(t - 0.22, t + 0.22, 1.0, 1.44, 0.08, 0.13, RED); }
  // entablature: architrave in three steps, frieze, modillions, and a cornice that breaks forward at the corners
  const E = L + 0.02;
  f.run([[0, 13.5], [0.08, 13.5], [0.08, 13.62], [0.12, 13.64], [0.12, 13.78], [0.2, 13.84], [0.08, 13.88], [0.08, 14.12], [0, 14.12]], -0.02, E, TRIM);
  for (let k = 0, n = 44; k < n; k++) { const t = 0.12 + (L - 0.24) * k / (n - 1); f.box(t - 0.075, t + 0.075, 14.12, 14.32, 0, 0.56, TRIM); }
  f.run([[-0.35, 14.1], [0.1, 14.1], [0.1, 14.32], [0.62, 14.34], [0.64, 14.46], [0.74, 14.54], [0.78, EAVE], [-0.35, EAVE + 0.02]], -0.02, E, TRIM);
  for (const [t0, t1] of [[-0.05, 0.62], [L - 0.62, L + 0.05]]) solid(f, t0, t1, 13.52, EAVE + 0.04, -0.3, 0.3, TRIM);
  for (const [t0, t1] of [[-0.05, 0.75], [L - 0.75, L + 0.05]]) solid(f, t0, t1, 14.33, EAVE + 0.035, 0.0, 0.9, TRIM);
  // lanterns on iron arms at both ends
  for (const t of [0.35, L - 0.35]) { const box = (y0: number, y1: number, r0: number, r1: number, c: Col) => f.put(new T.CylinderGeometry(r1, r0, y1 - y0, 4).rotateY(Math.PI / 4).translate(t, (y0 + y1) / 2, 0.72), c); f.box(t - 0.02, t + 0.02, 2.5, 2.55, 0, 0.75, IRON); f.box(t - 0.02, t + 0.02, 2.5, 2.75, 0.68, 0.74, IRON); box(2.72, 3.12, 0.13, 0.22, 'glass'); box(3.12, 3.32, 0.27, 0.06, VERDI); f.put(new T.IcosahedronGeometry(0.06, 0).translate(t, 3.36, 0.72), VERDI); }
  // balcony window
  f.glaze(balcony, {frame: FRAME, depth: 0.24, lights: 2, transoms: [9.12], bar: 0.12, rail: true});
  for (const s of [-1, 1]) for (const k of [1, 2]) f.face(rect(MID + s * k * 0.23 - 0.012, MID + s * k * 0.23 + 0.012, 7.45, 10.2), [], -0.17, FRAME);
  for (let y = 7.75; y < 10.2; y += 0.34) f.face(rect(MID - 0.68, MID + 0.68, y - 0.012, y + 0.012), [], -0.172, FRAME);
}

/** A curved stone hood: the line rises in an ogee to the middle. `half` wide each side, `up` high, `th` thick. */
function hoodLine(f: Front, y: number, half: number, up: number, th: number, o0: number, o1: number) {
  const line = Array.from({length: 17}, (_, k) => { const u = -1 + k / 8, a = Math.min(1, Math.max(0, (0.82 - Math.abs(u)) / 0.55)); return [MID + u * half, y + up * a * a * (3 - 2 * a)] as P2; });
  f.slab([...line, ...[...line].reverse().map(([t, v]) => [t, v + th] as P2)], o0, o1, STONE); return line;
}
/** Leaf-like scrolls: two rings and a tapering stem. */
function scroll(f: Front, t: number, y: number, tall: number, s: number, o: number) {
  f.put(new T.TorusGeometry(0.13, 0.05, 5, 9).translate(t, y + tall - 0.16, o), STONE); f.put(new T.TorusGeometry(0.09, 0.045, 5, 8).translate(t - s * 0.08, y + 0.12, o), STONE);
  f.slab(s > 0 ? [[t - 0.08, y + 0.1], [t + 0.02, y + 0.1], [t + 0.16, y + tall - 0.3], [t - 0.02, y + tall - 0.3]] : [[t - 0.02, y + 0.1], [t + 0.08, y + 0.1], [t + 0.02, y + tall - 0.3], [t - 0.16, y + tall - 0.3]], o - 0.06, o + 0.05, STONE);
}

function doorCase(f: Front) {
  const light: Hole = {t: MID, w: 1.42, y0: 4.45, y1: 6.12, rise: 0.4}, all: Hole = {...light, y0: 1.72};
  f.face(rect(MID - 0.71, MID + 0.71, 1.72, 4.22), [], -0.24, DOOR); f.box(MID - 0.02, MID + 0.02, 1.72, 4.22, -0.24, -0.18, DOOR); f.box(MID - 0.71, MID + 0.71, 4.22, 4.45, -0.24, 0.06, STONE);
  for (const s of [-1, 1]) for (const [y0, y1] of [[1.9, 2.7], [2.85, 3.7], [3.8, 4.1]]) f.box(MID + s * 0.36 - 0.23, MID + s * 0.36 + 0.23, y0, y1, -0.24, -0.19, DOOR);
  f.face(outline(light), [], -0.24, 'glass'); f.face(outline(light), [outline({...light, w: 1.22, y0: 4.55, y1: 6.02, rise: 0.34})], -0.18, IRON);
  f.put(new T.TorusGeometry(0.33, 0.035, 4, 12).scale(1, 1.35, 1).translate(MID, 5.3, -0.14), IRON); f.box(MID - 0.025, MID + 0.025, 4.5, 6.0, -0.17, -0.12, IRON); for (const s of [-1, 1]) { f.put(new T.TorusGeometry(0.15, 0.03, 4, 9).translate(MID + s * 0.44, 4.85, -0.14), IRON); f.put(new T.TorusGeometry(0.13, 0.03, 4, 9).translate(MID + s * 0.44, 5.62, -0.14), IRON); }
  // pale stone case in two steps, its scrolls, and the curved hood
  const case_ = (g: number, o: number, y1: number, out: number) => { const ring: P2[] = [[MID - 0.71 - g, 1.72], [MID + 0.71 + g, 1.72], [MID + 0.71 + g, y1], [MID - 0.71 - g, y1]]; f.slab(ring, o, out, STONE, [outline(all)]); };
  case_(0.82, 0, 6.35, 0.14); for (const s of [-1, 1]) { f.box(MID + s * 0.86 - 0.11, MID + s * 0.86 + 0.11, 1.72, 5.9, 0.14, 0.24, STONE); f.box(MID + s * 1.3 - 0.2, MID + s * 1.3 + 0.2, 1.72, 2.5, 0.14, 0.26, STONE); scroll(f, MID + s * 1.28, 4.6, 1.6, s, 0.24); scroll(f, MID + s * 1.28, 3.0, 1.2, s, 0.2); }
  f.hood(all, STONE, 0.16, 0.3, 0.02); hoodLine(f, 6.3, 1.72, 0.5, 0.14, 0, 0.42); hoodLine(f, 6.44, 1.8, 0.5, 0.13, 0, 0.6); hoodLine(f, 6.12, 1.55, 0.5, 0.2, 0, 0.28);
  for (const [t, y, r] of [[0, 6.72, 0.24], [-0.3, 6.6, 0.17], [0.3, 6.6, 0.17], [-0.55, 6.5, 0.11], [0.55, 6.5, 0.11]]) f.put(new T.IcosahedronGeometry(r, 0).scale(1, 1, 0.6).translate(MID + t, y, 0.32), STONE);
  // balcony slab and railing
  f.slab([[MID - 1.4, 6.5], [MID + 1.4, 6.5], [MID + 1.4, 7.12], [MID - 1.4, 7.12]], 0, 0.1, STONE); solid(f, MID - 1.25, MID + 1.25, 7.12, 7.28, 0.02, 0.72, STONE);
  const rail = (y: number, r: number) => { solid(f, MID - 1.02, MID + 1.02, y, y + r, 0.6, 0.6 + r, IRON); for (const s of [-1, 1]) solid(f, MID + s * 1.0 - r / 2, MID + s * 1.0 + r / 2, y, y + r, 0, 0.6 + r, IRON); };
  rail(7.32, 0.035); rail(7.78, 0.045); for (let k = 0; k < 7; k++) { f.put(new T.TorusGeometry(0.13, 0.022, 4, 8).translate(MID - 0.84 + k * 0.28, 7.56, 0.62), IRON); f.box(MID - 0.99 + k * 0.33 - 0.012, MID - 0.99 + k * 0.33 + 0.012, 7.28, 7.8, 0.6, 0.63, IRON); }
  // stone round the balcony window
  const window_: Hole = {t: MID, w: 1.62, y0: 7.3, y1: 10.6, rise: 0.7}; f.slab([[MID - 1.06, 7.28], [MID + 1.06, 7.28], [MID + 1.06, 10.75], [MID - 1.06, 10.75]], 0, 0.12, STONE, [outline(window_)]); f.surround(window_, STONE, 0.12, 0.2);
  for (const s of [-1, 1]) { scroll(f, MID + s * 1.12, 9.3, 1.3, s, 0.14); scroll(f, MID + s * 1.16, 7.35, 0.9, s, 0.14); for (let y = 8.4; y < 9.3; y += 0.22) f.put(new T.IcosahedronGeometry(0.09, 0).translate(MID + s * 1.12, y, 0.1), STONE); }
  hoodLine(f, 10.62, 1.32, 0.42, 0.18, 0, 0.3); hoodLine(f, 10.8, 1.42, 0.42, 0.13, 0, 0.46);
  for (const [t, y, r] of [[0, 11.42, 0.22], [0, 11.68, 0.12], [-0.3, 11.32, 0.18], [0.3, 11.32, 0.18], [-0.62, 11.18, 0.14], [0.62, 11.18, 0.14]]) f.put(new T.IcosahedronGeometry(r, 0).scale(1, 1.1, 0.7).translate(MID + t, y, 0.34), STONE);
}

/** The double stoop: a landing over the basement door, eight steps down to either side, iron balusters. */
function stoop(f: Front) {
  const A = MID - 1.32, B = MID + 1.32, OUT = 1.5, H = 1.66, N = 8, RUN = 0.29;
  solid(f, A, B, H - 0.14, H + 0.02, 0.02, OUT + 0.06, STEP); solid(f, A, MID - 0.62, FOOT, H - 0.14, 0.02, OUT, STEP); solid(f, MID + 0.62, B, FOOT, H - 0.14, 0.02, OUT, STEP);
  solid(f, MID - 0.62, MID + 0.62, FOOT, 1.42, 0.02, 0.9, DOOR); f.box(MID - 0.02, MID + 0.02, 0, 1.4, 0.9, 0.94, IRON); solid(f, MID - 0.62, MID + 0.62, 1.36, H - 0.14, 0.02, OUT - 0.02, STEP);
  for (const s of [-1, 1]) {
    const e = s < 0 ? A : B;
    for (let k = 0; k < N - 1; k++) { const t0 = e + s * RUN * k, t1 = e + s * RUN * (k + 1), y = H - H / N * (k + 1); solid(f, Math.min(t0, t1), Math.max(t0, t1), FOOT, y - 0.05, 0.02, OUT - 0.02, STEP); solid(f, Math.min(t0, t1 + s * 0.04), Math.max(t0, t1 + s * 0.04), y - 0.05, y + 0.012, 0.015, OUT + 0.05, STONE); }
    const m = MID + s * 0.97; f.box(m - 0.17, m + 0.17, 0.62, 1.12, OUT, OUT + 0.04, FRAME);
    const post = (t: number, y: number) => { const o = OUT - 0.12, c = (r0: number, r1: number, y0: number, y1: number) => f.put(new T.CylinderGeometry(r1, r0, y1 - y0, 7).translate(t, y + (y0 + y1) / 2, o), IRON); c(0.11, 0.11, 0, 0.1); c(0.06, 0.12, 0.1, 0.4); c(0.12, 0.05, 0.4, 0.68); c(0.09, 0.09, 0.68, 0.86); };
    const top = [MID + s * 0.82, H + 0.02] as P2, corner = [e, H + 0.02] as P2, end = [e + s * (RUN * 7 - 0.1), 0.22] as P2; post(...top); post(...corner); post(...end);
    const bar = (p: P2, q: P2, dy: number, r: number) => { const len = Math.hypot(q[0] - p[0], q[1] - p[1]); f.put(new T.BoxGeometry(len, r, r).rotateZ(Math.atan2(q[1] - p[1], q[0] - p[0])).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + dy, OUT - 0.12), IRON); };
    bar(corner, end, 0.88, 0.07); bar(corner, end, 0.42, 0.035);
  }
  solid(f, A, B, H + 0.86, H + 0.93, OUT - 0.155, OUT - 0.085, IRON); solid(f, A, B, H + 0.42, H + 0.455, OUT - 0.14, OUT - 0.1, IRON);
}

/** The museum's upright banner and its two flags. */
function banners(b: BuildingTools, f: Front) {
  const t = 11.83; solid(f, t - 0.02, t + 0.02, 6.42, 6.46, 0, 1.25, IRON); solid(f, t - 0.02, t + 0.02, 2.72, 2.76, 0, 1.25, IRON); solid(f, t - 0.015, t + 0.015, 2.76, 6.42, 0.3, 1.2, RED);
  for (const s of [-1, 1]) { const side = new Front(b, f.at(t + s * 0.015, s < 0 ? 0.3 : 1.2), f.at(t + s * 0.015, s < 0 ? 1.2 : 0.3)); letters(side, 'Huis Willet-Holthuysen', 0.6, 4.6, 0.26, 2.95, -0.005, 0.012, FRAME, {up: true}); }
  for (const [x, c] of [[5.72, RED], [9.12, PINK]] as [number, Col][]) {
    const p = (o: number, y: number): P3 => [x, y, o], pole: [P2, P2] = [[0.05, 3.1], [1.75, 4.95]], cloth: P3[] = [p(1.7, 4.88), p(0.45, 3.52), p(0.62, 3.15), p(1.5, 3.3)], low: P3[] = [p(0.62, 3.15), p(0.7, 2.9), p(1.44, 3.05), p(1.5, 3.3)];
    f.put(new T.BoxGeometry(0.045, 0.045, Math.hypot(pole[1][0] - pole[0][0], pole[1][1] - pole[0][1])).rotateX(-Math.atan2(pole[1][1] - pole[0][1], pole[1][0] - pole[0][0])).translate(x, (pole[0][1] + pole[1][1]) / 2, (pole[0][0] + pole[1][0]) / 2), IRON);
    for (const [q, k] of [[cloth, c], [low, TRIM]] as [P3[], Col][]) { const back = q.map(([u, y, o]) => [u + 0.02, y, o] as P3); f.quad(q[0], q[1], q[2], q[3], k); f.quad(back[3], back[2], back[1], back[0], k); q.forEach((_, i) => { const j = (i + 1) % 4; f.quad(q[j], q[i], back[i], back[j], k); }); }
  }
}

function roofs(b: BuildingTools, f: Front) {
  const L = f.len, up = ([x, z]: P2, y: number): P3 => [x, y, z], prism = (r0: P2[], y0: number, r1: P2[], y1: number, wall: Col, top: Col) => { const lo = r0.map(p => up(p, y0)), hi = r1.map(p => up(p, y1)); hull(b, [[lo, wall], [hi, top], ...lo.map((_, i) => { const j = (i + 1) % lo.length; return [[lo[i], lo[j], hi[j], hi[i]], wall] as [P3[], Col]; })]); };
  const D = DEEP, ring = (g: number, o = g): P2[] => [f.at(g, -o), f.at(L - g, -o), f.at(L - g, -D + Math.max(g, 0.37)), f.at(g, -D + Math.max(g, 0.37))];
  prism(ring(0.02, 0.4), FOOT, ring(0.02, 0.4), EAVE - 0.02, BRICK, TILE); prism(ring(0.02, 0.34), EAVE - 0.02, ring(5.3), 19.8, TILE, TILE);
  solid(f, 6.1, 9.3, 19.7, 20.5, -11.6, -8.0, TRIM);
  // service wing and the low passage at the back
  prism([[3.82, -6.4], [1.77, -14.13], [3.59, -14.67], [5.95, -6.9]], FOOT, [[3.82, -6.4], [1.77, -14.13], [3.59, -14.67], [5.95, -6.9]], 9.4, BRICK, TILE);
  prism([[-8.6, -2.7], [-10.69, -10.43], [-8.97, -10.94], [-6.92, -3.2]], FOOT, [[-8.6, -2.7], [-10.69, -10.43], [-8.97, -10.94], [-6.92, -3.2]], 2.35, BRICK, TILE);
  // two dormers with scrolled sides, a curved head and a white hoisting beam
  for (const t of [4.55, 10.45]) {
    const O = -0.5, h: Hole = {t, w: 1.3, y0: 14.95, y1: 16.45}; f.wall(rect(t - 0.8, t + 0.8, 14.5, 16.72), [h], TRIM, O, 0.14); sash(new Shift(f, O + 0.06), h, [2, 2], 6);
    f.box(t - 0.05, t + 0.05, 14.95, 16.45, O - 0.12, O + 0.03, FRAME); solid(f, t - 0.8, t + 0.8, 14.5, 16.72, -3.0, O - 0.3, TILE);
    for (const s of [-1, 1]) { const curve = Array.from({length: 7}, (_, k) => { const a = k / 6 * Math.PI / 2; return [t + s * (1.3 - 0.5 * Math.sin(a)), 14.8 + 1.1 * (1 - Math.cos(a))] as P2; }), r: P2[] = [[t + s * 0.78, 14.5], [t + s * 1.3, 14.5], ...curve]; f.slab(s > 0 ? r : [...r].reverse(), O - 0.18, O + 0.02, TRIM); }
    const head = Array.from({length: 9}, (_, k) => { const u = -1 + k / 4; return [t - u * 0.98, 16.86 + 0.42 * (1 - u * u)] as P2; }); f.slab([[t - 0.98, 16.72], [t + 0.98, 16.72], ...head], -3.0, O + 0.2, TRIM);
    solid(f, t - 0.1, t + 0.1, 17.05, 17.32, O - 0.4, O + 1.35, TRIM); solid(f, t - 0.13, t + 0.13, 17.32, 17.38, O - 0.4, O + 1.4, TRIM); f.put(new T.IcosahedronGeometry(0.1, 0).translate(t, 16.95, O + 1.2), IRON);
  }
  // chimneys at both ends of the front ridge, each under a slate hood with a ball
  for (const t of [4.4, 10.35]) { solid(f, t - 0.42, t + 0.42, 17.6, 21.6, -6.5, -5.6, BRICK); solid(f, t - 0.55, t + 0.55, 21.45, 21.62, -6.62, -5.48, TRIM); f.put(new T.CylinderGeometry(0.1, 0.8, 0.8, 4).rotateY(Math.PI / 4).translate(t, 22.02, -6.05), TILE); f.put(new T.IcosahedronGeometry(0.12, 0).translate(t, 22.5, -6.05), VERDI); }
}
/** The garden side: five casements under the eaves, tall windows either side of a three-sided garden room of two storeys. */
function garden(b: BuildingTools, f: Front) {
  const g = new Front(b, f.at(f.len, -DEEP), f.at(0, -DEEP)), L = g.len, win = (t0: number, t1: number, y0: number, y1: number): Hole => ({t: (t0 + t1) / 2, w: t1 - t0, y0, y1});
  const top = [[1.9, 3.4], [4.2, 5.7], [7.1, 8.6], [10.0, 11.5], [12.2, 13.7]].map(([a, e]) => win(a, e, 11.9, 13.5)), tall = [[2.7, 4.95], [11.6, 13.4]].flatMap(([a, e]) => [win(a, e, 7.9, 10.9), win(a, e, 2.6, 6.6)]), low = [[3.2, 4.6], [12.1, 13.4]].map(([a, e]) => win(a, e, 0.6, 1.7));
  slabWall(g, rect(0.02, L - 0.02, FOOT, EAVE - 0.35), [...top, ...tall, ...low], BRICK, 0.26);
  for (const h of [...top, ...low]) sash(g, h, [2, 2], 6); for (const h of tall) sash(g, h, [3, 3], 6);
  for (const h of [...top, ...tall, ...low]) g.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.1, h.y0, 0, 0.1, STONE);
  g.run([[-0.34, EAVE - 0.36], [0, EAVE - 0.36], [0.06, EAVE - 0.3], [0.3, EAVE - 0.12], [0.32, EAVE + 0.02], [-0.34, EAVE + 0.04]], 0, L, TRIM);
  for (const t of [4.75, 10.75]) {
    const O = -0.42, h = win(t - 0.62, t + 0.62, 14.95, 16.3); g.wall(rect(t - 0.75, t + 0.75, 14.5, 16.5), [h], TRIM, O, 0.14); sash(new Shift(g, O + 0.06), h, [2, 2], 6);
    solid(g, t - 0.75, t + 0.75, 14.5, 16.5, -3.0, O - 0.3, TILE); for (const s of [-1, 1]) solid(g, t + s * 0.72 - 0.03, t + s * 0.72 + 0.03, 14.5, 16.5, O - 0.31, O - 0.01, TRIM); solid(g, t - 0.88, t + 0.88, 16.5, 16.64, -3.0, O + 0.14, TRIM);
  }
  // the garden room: brick, three faces of windows, a lead roof
  const face: P2[] = [[-0.02, -8.35], [-0.33, -10.85], [-2.15, -11.66], [-4.63, -10.81], [-5.6, -9.2], [-4.5, -7.6]], root: P2[] = [[-3.6, -5.4], [0.6, -6.5]], mid: P2 = [-2.3, -8.4], TOP_Y = 9.45;
  const move = (k: number) => ([x, z]: P2): P2 => { const d = Math.hypot(x - mid[0], z - mid[1]); return [x + (x - mid[0]) / d * k, z + (z - mid[1]) / d * k]; }, up = (r: P2[], y: number) => r.map(([x, z]) => [x, y, z] as P3);
  const block = (r0: P2[], y0: number, r1: P2[], y1: number, wall: Col, cap: Col) => { const lo = up(r0, y0), hi = up(r1, y1); hull(b, [[lo, wall], [hi, cap], ...lo.map((_, i) => { const j = (i + 1) % lo.length; return [[lo[i], lo[j], hi[j], hi[i]], wall] as [P3[], Col]; })]); };
  const core = [...face.map(move(-0.42)), ...root]; block(core, FOOT, core, TOP_Y, BRICK, TILE);
  const lid = [...face.map(move(0.16)), ...root]; block(lid, TOP_Y, lid, TOP_Y + 0.16, TRIM, TRIM); block([...face.map(move(0.06)), ...root], TOP_Y + 0.16, [...face.map(move(-1.3)), ...root], 10.2, TILE, TILE);
  face.slice(1).forEach((q, i) => {
    const w = new Front(b, face[i], q), n = w.len, blind = i === 0 || i === 4, m = Math.min(0.42, n * 0.18);
    const holes = blind ? [] : [win(m, n - m, 7.6, 9.2), win(m, n - m, 2.7, 6.15), i === 2 ? win(m, n - m, -0.1, 1.85) : win(m + 0.15, n - m - 0.15, 0.6, 1.6)];
    slabWall(w, rect(0, n, FOOT, TOP_Y), holes, BRICK, 0.26); for (const h of holes) sash(w, h, [2, 3], i === 2 ? 4 : 3);
    w.box(0, n, 7.0, 7.14, 0, 0.06, STONE); if (i === 2) { solid(w, 0.15, n - 0.15, 2.2, 2.32, 0.02, 0.7, STONE); solid(w, 0.15, n - 0.15, 3.05, 3.1, 0.62, 0.67, IRON); for (let k = 0; k < 12; k++) { const t = 0.17 + k * (n - 0.36) / 11; solid(w, t, t + 0.025, 2.33, 3.04, 0.63, 0.66, IRON); } }
  });
}
/** The same front seen from a plane set `o` metres back. */
class Shift extends Front {
  constructor(private readonly base: Front, private readonly o: number) { super((base as unknown as {b: BuildingTools}).b, base.a, base.e); }
  put(g: T.BufferGeometry, c: Col) { this.base.put(g.translate(0, 0, this.o), c); }
}
