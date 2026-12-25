/**
 * Haarlemmerpoort (Willemspoort, 1840): two plastered pavilions under one heavy cornice, with an open Corinthian passage between them, a
 * clock attic on top and a half-round bay on each short side (BAG 0363100012176980).
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the four sides: b_20241216_0911_Track51_Sphere_00047 (Haarlemmerplein),
 * TMX7316010203-002365_pano_0006_000010 (Westerpark), b_20241217_0841_Track05_Sphere_00004 and b_20241216_0911_Track51_Sphere_00053 (short
 * sides). Outline and roof heights: BAG and 3DBAG (CC BY 4.0).
 *
 * Native frame: x east, z south, y up from the pavement. `t` runs along a side from the viewer's left, `o` out of the wall.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {solid} from './shell-front-kit';

type P3 = [number, number, number];
const PLASTER: Col = 'ochre', STONE: Col = 'stone', JOINT: Col = 'sandstone', ROOF: Col = 'slate', DOOR: Col = 'green', FRAME: Col = 'dark';
const EAST: P2 = [16.802, -3.991], SOUTH: P2 = [-2.271, 16.466], WEST: P2 = [-16.457, 3.558], NORTH: P2 = [2.55, -16.965];
const FOOT = -0.3, PLINTH = 1.6, BEAM = 9.17, TOP = 12.25, OUT = 1.3, NECK = 10.5;
/** Passage: its walls and the outer faces of the square piers at its corners, along a long side; the four rows of columns, in from it. */
const GATE = [6.95, 21.02] as const, PIER = 0.95, COLUMNS = [11.0, 16.95], ROWS = [0.62, 5.6, 13.7, 18.7];
const win = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});

export function buildHaarlemmerpoort(b: BuildingTools) {
  const city = new Front(b, SOUTH, EAST), park = new Front(b, NORTH, WEST), north = new Front(b, EAST, NORTH), south = new Front(b, WEST, SOUTH), D = north.len;
  for (const f of [city, park]) { longSide(f); attic(f, D); }
  for (const f of [north, south]) { shortSide(f); bay(f, b); }
  passage(city, D, b); lid(city, D);
}

const lead = (f: Front, h: Hole, rows: number) => f.glaze(h, {frame: FRAME, depth: 0.28, lights: 2, transoms: Array.from({length: rows - 1}, (_, i) => h.y0 + (h.y1 - h.y0) * (i + 1) / rows), bar: 0.08, rail: true});
/** The tall ground-floor window: stone frame, a separate hood above, a sill on two brackets. */
function tall(f: Front, h: Hole) {
  lead(f, h, 4); f.surround(h, STONE, 0.42, 0.07); f.surround(h, STONE, 0.14, 0.11);
  f.run([[0, 4.98], [0.08, 4.98], [0.22, 5.12], [0.24, 5.2], [0, 5.24]], h.t - 1.2, h.t + 1.2, STONE); f.box(h.t - 1.05, h.t + 1.05, h.y0 - 0.16, h.y0, 0, 0.18, STONE);
  for (const s of [-1, 1]) f.box(h.t + s * 0.82 - 0.1, h.t + s * 0.82 + 0.1, h.y0 - 0.42, h.y0 - 0.16, 0, 0.14, STONE);
}
function small(f: Front, h: Hole) { lead(f, h, 1); const outer: P2[] = rect(h.t - h.w / 2 - 0.32, h.t + h.w / 2 + 0.32, h.y0 - 0.32, h.y1 + 0.32); f.slab(outer, 0, 0.08, STONE, [outline(h)]); }
/** Stone blocks up a corner of the building. */
function blocks(f: Front, t0: number, t1: number) { f.box(t0, t1, PLINTH, BEAM, 0, 0.04, JOINT); for (let y = PLINTH; y < BEAM - 0.2; y += 0.505) f.box(t0, t1, y + 0.03, Math.min(BEAM, y + 0.505), 0.04, 0.085, STONE); }
/** The stone foot of the walls, left open where a door cuts it. */
function plinth(f: Front, t0: number, t1: number, doors: Hole[] = []) {
  let a = t0; for (const d of [...doors, null]) { const e = d ? d.t - d.w / 2 - 0.3 : t1; f.box(a, e, FOOT, PLINTH, 0, 0.08, STONE); if (d) a = d.t + d.w / 2 + 0.3; }
}
/** Bed mould over the walls: the band the little top windows stand on. */
const bed: P2[] = [[0, BEAM], [0.08, BEAM], [0.08, 9.42], [0.12, 9.42], [0.12, 9.64], [0.24, 9.72], [0.24, 9.82], [0, 9.84]];

function longSide(f: Front) {
  const L = f.len, axes = [4.04, L - 4.04], low = axes.map(t => win(t, 1.16, 1.75, 4.4)), up = axes.map(t => win(t, 1.16, 6.8, 7.74)), top = axes.map(t => win(t, 1.1, 9.9, 10.4)), [G0, G1] = GATE;
  for (const [i, [t0, t1]] of ([[0, G0], [G1, L]] as const).entries()) { f.wall(rect(t0, t1, FOOT, BEAM), [low[i], up[i]], PLASTER, 0, 0.28); plinth(f, t0, t1); }
  f.wall([[0, BEAM], [G0, BEAM], [G1, BEAM], [L, BEAM], [L, NECK], [0, NECK]], top, PLASTER, 0, 0.28); for (const h of top) lead(f, h, 1);
  low.forEach(h => tall(f, h)); up.forEach(h => small(f, h)); blocks(f, 0, 0.85); blocks(f, L - 0.85, L);
  f.run(bed, -0.24, L + 0.24, STONE);
  // the entablature over the passage steps forward, with its carved scrolls, dentils and brackets
  const p0 = G0 - 0.4, p1 = G1 + 0.4, O = 0.3; solid(f, p0, p1, BEAM - 0.02, TOP - 0.05, -0.9, O, STONE);
  f.box(p0 - 0.04, p1 + 0.04, 9.42, 9.66, O, O + 0.05, STONE); f.box(p0 - 0.1, p1 + 0.1, 9.66, 9.8, O, O + 0.14, STONE);
  const n = 26, step = (p1 - p0) / n;
  for (let i = 0; i < n; i++) {
    const c = p0 + step * (i + 0.5), ring = Array.from({length: 8}, (_, k) => [c + 0.2 * Math.cos(k * Math.PI / 4), 10.16 + 0.2 * Math.sin(k * Math.PI / 4)] as P2); f.slab(ring, O, O + 0.06, PLASTER); f.disc(c, 10.16, 0.09, O + 0.1, STONE, 6);
    const s = i % 2 ? 1 : -1, x = c + step / 2; if (i < n - 1) f.slab([[x - 0.09, 10.16 - s * 0.2], [x + 0.03, 10.16 - s * 0.26], [x + 0.09, 10.16 + s * 0.2], [x - 0.03, 10.16 + s * 0.26]] as P2[], O, O + 0.05, PLASTER);
  }
  f.dentils(p0, p1, 10.66, 10.84, 0.26, 0.55, 0.14, STONE, O); f.box(p0, p1, 10.56, 10.64, O, O + 0.08, STONE); f.box(p0, p1, 10.86, 10.98, O, O + 0.22, STONE);
  f.run([[O, 10.98], [O + 0.24, 11.0], [O + 0.3, 11.3], [O + 1.12, 11.42], [O + 1.12, 11.8], [O + 1.34, 12.1], [O + 1.36, 12.36], [O - 1.8, 12.4]], p0 - 1.0, p1 + 1.0, STONE);
  f.dentils(p0 - 0.8, p1 + 0.8, 11.12, 11.34, 0.82, 0.34, 0.75, STONE, O + 0.24);
}

/** Main cornice and roof: the profile carried round the four sides with mitred corners. */
function lid(f: Front, D: number) {
  // the four BAG corners in this side's own terms: the outline is not quite a rectangle
  const u: P2 = [(EAST[0] - SOUTH[0]) / f.len, (EAST[1] - SOUTH[1]) / f.len], foot = [SOUTH, EAST, NORTH, WEST].map(([x, z]) => { const p = x - SOUTH[0], q = z - SOUTH[1]; return [p * u[0] + q * u[1], -p * u[1] + q * u[0]] as P2; });
  const L = f.len, prof: P2[] = [[0, NECK], [0.1, 10.52], [0.14, 10.8], [0.24, 10.92], [0.26, 11.2], [1.05, 11.34], [1.05, 11.72], [OUT - 0.04, 12.0], [OUT, TOP]], ring = (o: number, y: number): P3[] => foot.map(([t, z], i) => [t + (i === 1 || i === 2 ? o : -o), y, z + (i < 2 ? o : -o)]);
  const v: P3[] = []; for (let i = 0; i + 1 < prof.length; i++) { const a = ring(...prof[i]), e = ring(...prof[i + 1]); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; v.push(a[k], a[j], e[j], a[k], e[j], e[k]); } }
  f.tris(v, STONE); const r = ring(OUT, TOP); f.tris([r[0], r[1], r[2], r[0], r[2], r[3]], ROOF);
  for (const [t0, t1] of [[0, GATE[0]], [GATE[1], L]]) f.quad([t0, FOOT, -D], [t1, FOOT, -D], [t1, FOOT, 0], [t0, FOOT, 0], STONE);
}

/** The attic with its clock, set back over the passage. */
function attic(f: Front, D: number) {
  const t0 = 6.45, t1 = f.len - 6.45, o = -1.5, c = (t0 + t1) / 2, y = 13.42, H = 14.38;
  f.quad([t0, TOP - 0.1, -D / 2], [t1, TOP - 0.1, -D / 2], [t1, TOP - 0.1, o], [t0, TOP - 0.1, o], PLASTER);
  f.quad([t0, TOP - 0.1, o], [t1, TOP - 0.1, o], [t1, H, o], [t0, H, o], PLASTER); f.quad([t1, TOP - 0.1, o], [t1, TOP - 0.1, -D / 2], [t1, H, -D / 2], [t1, H, o], PLASTER); f.quad([t0, TOP - 0.1, -D / 2], [t0, TOP - 0.1, o], [t0, H, o], [t0, H, -D / 2], PLASTER);
  const p: P2[] = [[0, H], [0.08, H + 0.02], [0.12, H + 0.18], [0.3, H + 0.3], [0.34, H + 0.48]], ring = ([q, h]: P2): P3[] => [[t0 - q, h, -D / 2], [t0 - q, h, o + q], [t1 + q, h, o + q], [t1 + q, h, -D / 2]], v: P3[] = [];
  for (let i = 0; i + 1 < p.length; i++) { const a = ring(p[i]), e = ring(p[i + 1]); for (let k = 0; k < 3; k++) v.push(a[k], a[k + 1], e[k + 1], a[k], e[k + 1], e[k]); } f.tris(v, STONE);
  const r = ring(p[p.length - 1]); f.tris([r[1], r[2], r[3], r[1], r[3], r[0]], ROOF);
  // clock: stone ring, dark dial, gilt hours and hands, a scroll of leaves on either side
  const circle = (q: number, n = 20): P2[] => Array.from({length: n}, (_, k) => [c + q * Math.cos(2 * Math.PI * k / n), y + q * Math.sin(2 * Math.PI * k / n)]);
  f.slab(circle(0.82), o, o + 0.16, STONE); f.slab(circle(0.66), o + 0.16, o + 0.2, FRAME);
  const mark = (a: number, r0: number, r1: number, w: number, d: number) => { const s = Math.sin(a), k = Math.cos(a), q = (u: number, m: number): P2 => [c + s * u + k * m, y + k * u - s * m]; f.slab([q(r0, w), q(r1, w), q(r1, -w), q(r0, -w)], o + 0.2, o + d, 'gold'); };
  for (let h = 0; h < 12; h++) mark(h * Math.PI / 6, 0.44, 0.6, 0.035, 0.24); mark(1.15, -0.1, 0.36, 0.035, 0.27); mark(3.95, -0.12, 0.54, 0.025, 0.3);
  for (const s of [-1, 1]) for (const [dx, dy, q] of [[1.02, -0.12, 0.2], [1.3, -0.42, 0.24], [1.62, -0.62, 0.18], [1.05, -0.52, 0.2], [0.92, 0.22, 0.13]]) f.slab(Array.from({length: 6}, (_, k) => [c + s * dx + q * Math.cos(k * Math.PI / 3), y + dy + q * Math.sin(k * Math.PI / 3)] as P2), o, o + 0.14, STONE);
}

function shortSide(f: Front) {
  const L = f.len, axes = [3.72, L - 3.72], doors = axes.map(t => win(t, 1.36, 0.42, 3.9)), up = axes.map(t => win(t, 1.16, 6.8, 7.74)), top = [axes[0], L / 2, axes[1]].map(t => win(t, 1.3, 9.9, 10.4));
  f.wall(rect(0, L, FOOT, BEAM), [...doors, ...up], PLASTER, 0, 0.28); f.wall(rect(0, L, BEAM, NECK), top, PLASTER, 0, 0.28); for (const h of top) lead(f, h, 1);
  up.forEach(h => small(f, h)); blocks(f, 0, 0.78); blocks(f, L - 0.78, L); f.run(bed, -0.24, L + 0.24, STONE); plinth(f, 0, L, doors);
  for (const h of doors) { door(f, h); for (const k of [0, 1]) f.box(h.t - 0.95, h.t + 0.95, FOOT, 0.42 - k * 0.2, 0, 0.35 + k * 0.32, STONE); }
}
/** A dark panelled double door in a moulded stone frame. */
function door(f: Front, h: Hole, o = 0) {
  f.face(outline(h), [], o - 0.28, DOOR); f.surround(h, STONE, 0.3, 0.09, o); f.box(h.t - h.w / 2 - 0.36, h.t + h.w / 2 + 0.36, h.y1 + 0.26, h.y1 + 0.38, o, o + 0.18, STONE);
  for (const s of [-1, 1]) for (const [k0, k1] of [[0.05, 0.3], [0.34, 0.62], [0.66, 0.95]]) f.box(h.t + s * h.w / 4 - h.w * 0.19, h.t + s * h.w / 4 + h.w * 0.19, h.y0 + (h.y1 - h.y0) * k0, h.y0 + (h.y1 - h.y0) * k1, o - 0.28, o - 0.24, DOOR);
}

/** The half-round bay in the middle of a short side, with three windows. */
function bay(f: Front, b: BuildingTools) {
  const c = f.len / 2, R = 3.86, H = 6.62, rad = Math.PI / 180, cuts = [-90, -78, -42, -30, -18, 18, 30, 42, 78, 90], at = (a: number, r: number): P2 => [c + r * Math.sin(a * rad), r * Math.cos(a * rad)];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const p = at(cuts[i], R), q = at(cuts[i + 1], R), w = new Front(b, f.at(...p), f.at(...q)), wide = cuts[i + 1] - cuts[i] > 30, h = win(w.len / 2, 1.45, 1.35, 4.42);
    w.wall(rect(0, w.len, FOOT, H), wide ? [h] : [], PLASTER, 0, 0.28); w.box(0, w.len, FOOT, 0.55, 0, 0.06, STONE); if (!wide) continue;
    lead(w, h, 4); w.surround(h, STONE, 0.3, 0.09); w.box(h.t - 1.06, h.t + 1.06, h.y1 + 0.3, h.y1 + 0.42, 0, 0.16, STONE); w.box(h.t - 1.06, h.t + 1.06, h.y0 - 0.2, h.y0, 0, 0.14, STONE);
  }
  // cornice swept round the bay, on a finer curve than the wall
  const prof: P2[] = [[-0.3, 5.42], [0.1, 5.42], [0.1, 5.5], [0.06, 5.52], [0.06, 5.74], [0.14, 5.8], [0.18, 6.08], [0.5, 6.24], [0.52, 6.46], [0.6, H + 0.06]], n = 18, v: P3[] = [], lidTop: P3[] = [];
  for (let k = 0; k < n; k++) { const a = -90 + 180 * k / n, e = a + 180 / n, P = (g: number, [o, y]: P2): P3 => { const [t, z] = at(g, R + o); return [t, y, z]; };
    for (let i = 0; i + 1 < prof.length; i++) v.push(P(a, prof[i]), P(e, prof[i]), P(e, prof[i + 1]), P(a, prof[i]), P(e, prof[i + 1]), P(a, prof[i + 1]));
    const m = prof[prof.length - 1]; lidTop.push([c, H + 0.2, 0], P(a, m), P(e, m)); }
  f.tris(v, STONE); f.tris(lidTop, ROOF);
}

/** A Corinthian capital between y0 and y1 round (0, 0): bell, two rows of leaves, corner scrolls and the slab on top. */
function capital(put: (g: T.BufferGeometry, c: Col) => void, r: number, y0: number, y1: number) {
  const H = y1 - y0, box = (w: number, h: number, d: number, tilt: number, out: number, y: number, turn: number) => put(new T.BoxGeometry(w, h, d).rotateX(tilt).translate(0, y, out).rotateY(turn), STONE);
  put(new T.CylinderGeometry(r * 1.25, r * 0.98, H - 0.12, 10, 1, true).translate(0, y0 + (H - 0.12) / 2, 0), JOINT); put(new T.CylinderGeometry(r * 1.12, r * 1.12, 0.09, 12).translate(0, y0 + 0.02, 0), STONE);
  for (let k = 0; k < 8; k++) { box(r * 0.62, H * 0.38, 0.09, 0.28, r * 1.12, y0 + H * 0.26, k * Math.PI / 4); box(r * 0.55, H * 0.34, 0.09, 0.42, r * 1.3, y0 + H * 0.55, (k + 0.5) * Math.PI / 4); }
  for (let k = 0; k < 4; k++) box(0.17, 0.24, 0.4, 0, r * 1.52, y1 - 0.27, (k + 0.5) * Math.PI / 2);
  put(new T.BoxGeometry(r * 2.6, 0.13, r * 2.6).translate(0, y1 - 0.065, 0), STONE);
}

function passage(f: Front, D: number, b: BuildingTools) {
  const [G0, G1] = GATE;
  // ceiling of the passage with its beams, and the hidden tops of the pavilions
  f.quad([G0, BEAM, -D], [G1, BEAM, -D], [G1, BEAM, 0], [G0, BEAM, 0], PLASTER);
  for (const o of ROWS) solid(f, G0, G1, BEAM - 0.32, BEAM + 0.02, -o - 0.4, -o + 0.4, STONE); for (const t of COLUMNS) solid(f, t - 0.38, t + 0.38, BEAM - 0.3, BEAM + 0.02, -D + 0.25, -0.25, STONE);
  for (const t of COLUMNS) for (const o of ROWS) column((g, c) => f.put(g.translate(t, 0, -o), c), BEAM - 0.32);
  // pavilion walls along the passage: a door and a small window near each end, an arched doorway in the middle
  for (const w of [new Front(b, f.at(G0, 0), f.at(G0, -D)), new Front(b, f.at(G1, -D), f.at(G1, 0))]) {
    const doors = [3.7, D - 3.7].map(t => win(t, 1.1, 0.12, 3.35)), up = [3.7, D - 3.7].map(t => win(t, 1.1, 6.75, 7.7)), arch: Hole = {t: D / 2, w: 2.5, y0: 0.12, y1: 5.1, rise: 1.25};
    w.wall(rect(0, D, FOOT, BEAM), [...doors, ...up, arch], PLASTER, 0, 0.28); plinth(w, 0, D, [doors[0], {...arch, w: arch.w + 0.1}, doors[1]]);
    for (const h of doors) door(w, h); up.forEach(h => small(w, h)); w.surround(arch, STONE, 0.3, 0.09);
    w.face(outline(arch), [], -0.28, DOOR); w.box(arch.t - 1.25, arch.t + 1.25, 3.42, 3.6, -0.28, -0.1, STONE); for (const s of [-1, 0, 1]) w.box(arch.t + s * 0.62 - 0.04, arch.t + s * 0.62 + 0.04, 3.6, s ? 4.7 : 5, -0.28, -0.22, STONE); w.box(arch.t - 0.03, arch.t + 0.03, 0.12, 3.42, -0.28, -0.24, FRAME);
  }
  // square piers at the four corners of the passage, and half-piers behind them in line with the inner columns
  for (const s of [0, 1]) for (const [i, o] of ROWS.entries()) {
    const outer = i === 0 || i === 3, w = PIER, t = s ? G1 - w / 2 + 0.36 : G0 + w / 2 - 0.36, z = outer ? (i ? -D + w / 2 - 0.14 : -w / 2 + 0.14) : -o, put = (g: T.BufferGeometry, c: Col) => f.put(g.translate(t, 0, z), c);
    put(new T.BoxGeometry(w, 7.99 - FOOT, w).translate(0, (7.99 + FOOT) / 2, 0), STONE); put(new T.BoxGeometry(w + 0.24, 0.55, w + 0.24).translate(0, 0.02, 0), STONE); put(new T.BoxGeometry(w + 0.12, 0.16, w + 0.12).translate(0, 0.38, 0), STONE);
    capital((g, c) => put(g.scale(1.06, 1, 1.06), c), w / 2 + 0.02, 7.99, outer ? BEAM - 0.02 : BEAM - 0.3);
  }
}
function column(put: (g: T.BufferGeometry, c: Col) => void, top: number) {
  put(new T.BoxGeometry(1.14, 0.5, 1.14).translate(0, 0, 0), STONE); put(new T.CylinderGeometry(0.52, 0.55, 0.14, 14).translate(0, 0.31, 0), STONE); put(new T.CylinderGeometry(0.45, 0.5, 0.12, 14).translate(0, 0.44, 0), STONE);
  put(new T.CylinderGeometry(0.35, 0.42, 7.55, 14, 1, true).translate(0, 0.44 + 7.55 / 2, 0), STONE); capital(put, 0.36, 7.96, top);
}
