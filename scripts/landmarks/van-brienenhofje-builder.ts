/**
 * Van Brienenhofje (De Star), Prinsengracht 85-133: BAG panden 0363100012167722 (gate building), 2177254 and 2167733 (the two long rows of
 * homes), 2177325 and 2177323 (the houses at the back of the court). 1804-1806, Abraham van der Hart, rijksmonument 4268.
 * A closed brick front on the canal: the gate building with its stone gateway, the clock over the year MDCCCIV and the open bell turret
 * in the middle, the blind ends of the rows on both sides, and low walls with the two doors that are in daily use.
 *
 * Widths from the BAG outlines (CC0). The front is measured on Gemeente Amsterdam panoramas (CC BY 4.0) laid flat on it, from the other quay
 * (TMX7316010203-002961_pano_0017_000114, 6 February 2023) and from the road (TMX7316010203-002985_pano_0023_000106, 27 February 2023), the
 * turret also on David's photo of 2 January 2027; eaves and ridges from the AHN surface model (CC0). Heights in metres over the street, 0.6 m NAP.
 * INFERRED: the windows of the rows along the court behind the first three, and the houses at the back of it.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {block as solidPlan, grow, hipped, sheet} from './plan-solids';
import {letters, solid} from './shell-front-kit';
import footprint from './van-brienenhofje-footprints.json';

const BRICK: Col = 'brick', CREAM: Col = 'stone', GATE: Col = 'bronze', GRANITE: Col = 'concrete', COURSE: Col = 'greyBrick', TILES: Col = 'slate', LEAD: Col = 'copper', IRON: Col = 'green', DOOR: Col = 'red', GOLD: Col = 'gold', PALE: Col = 'pink', SASH: Col = 'frame', CLOCK: Col = 'blue', LEAF: Col = 'ochre', PANEL: Col = 'sandstone', BARREL: Col = 'iron', YEW: Col = 'paintBlack';
const FOOT = -0.3, WALL = 8.52, EAVE = 8.6, BAND: [number, number] = [4.35, 4.6], KERB = 0.28;
const [G, N, S, E1, E2] = footprint.nativeRings as P2[][];
/** Corners in walking order: left and right end of the front, then the back. */
const gate: P2[] = [G[0], G[5], G[6], G[15]];
const north: P2[] = [N[3], N[4], N[6], N[7]], south: P2[] = [S[0], S[2], S[7], S[8]], east: P2[] = [E1[2], E2[2], E2[4], E1[0]];
const walls = (b: BuildingTools, quad: P2[]) => quad.map((p, i) => new Front(b, p, quad[(i + 1) % quad.length]));

/** White board and cornice round a building; `out` says which edges may stand out (0: against a neighbour). */
function cornice(b: BuildingTools, quad: P2[], out: readonly number[]) {
  const ring = (d: number) => grow(quad, out.map(k => k * d));
  solidPlan(b, ring(0.08), 7.65, 8.16, CREAM); solidPlan(b, ring(0.12), 7.8, 7.86, CREAM); solidPlan(b, ring(0.2), 8.16, 8.3, CREAM); solidPlan(b, ring(0.42), 8.3, EAVE, CREAM);
  sheet(b, quad, WALL, BRICK); sheet(b, quad, FOOT, BRICK, {down: true});
  return ring(0.42);
}
const course = (f: Front, t0: number, t1: number, o = 0) => solid(f, t0, t1, ...BAND, o - 0.05, o + 0.06, COURSE);

/** A double door of `rows` panels a leaf at depth `o`, in its own dark frame. */
function leaves(f: Front, h: Hole, rows: number[], o: number) {
  f.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, o, DOOR);
  const H = h.y1 - h.y0; let y = h.y0 + 0.1;
  for (const r of rows) { const y1 = y + (H - 0.1 - 0.08 * rows.length) * r; for (const s of [-1, 1]) { const m = h.t + s * h.w / 4, w = h.w / 4 - 0.11; f.box(m - w, m + w, y, y1, o, o + 0.05, PANEL); } y = y1 + 0.08; }
  f.box(h.t - 0.025, h.t + 0.025, h.y0, h.y1, o, o + 0.06, IRON);
}

/** One of the two doors in the low walls between the buildings, under its stone tablet. */
function lowWall(b: BuildingTools, p: P2, q: P2, tablet: Col) {
  const f = new Front(b, p, q), W = f.len, o = -0.22, c = W / 2, h: Hole = {t: c, w: 1.35, y0: KERB + 0.06, y1: 2.9}, ring = rect(0, W, FOOT, 4.4);
  f.wall(ring, [h], BRICK, o, 0.34); leaves(f, h, [0.34, 0.33, 0.33], o - 0.34);
  new Front(b, q, p).patch(0, W, FOOT, 4.4, 0.6, BRICK);
  solid(f, 0, W, ...BAND, -0.64, o + 0.06, COURSE); solid(f, c - 0.72, c + 0.72, 3.4, 3.95, o - 0.05, o + 0.03, tablet);
  solid(f, c - 0.72, c + 0.72, KERB - 0.1, KERB + 0.06, o - 0.36, o + 0.1, GRANITE);
  for (let k = 0; k < 13; k++) { const t = c + (k - 6) * 0.125, s = (k - 6) * 0.012; f.slab([[t - 0.052, 2.9], [t + 0.052, 2.9], [t + 0.052 + s, 3.2], [t - 0.052 + s, 3.2]], o, o + 0.035, COURSE); }
}

/** The stone gateway: pilasters, arch with its relief, the founders' tablet, a heavy dark cornice. */
function gateway(b: BuildingTools, f: Front, c: number) {
  const arch: Hole = round(c, 1.7, 1.55, 5.45), door: Hole = {t: c, w: 1.7, y0: 1.62, y1: 4.33};
  const ring = rect(c - 1.25, c + 1.25, 1.5, 5.98), open: P2[] = [[c - 0.85, 1.55], [c + 0.85, 1.55], ...Array.from({length: 13}, (_, k): P2 => [c + 0.85 * Math.cos(k * Math.PI / 12), 4.6 + 0.85 * Math.sin(k * Math.PI / 12)])];
  f.face(ring, [open], 0.1, GATE); f.rim(ring, 0, 0.1, GATE); f.rim(open, -0.3, 0.1, GATE, true);
  f.hood({...arch, rise: 0.85}, GATE, 0.1, 0.16); f.hood({...arch, rise: 0.85}, GATE, 0.12, 0.2, 0.13);
  for (const s of [-1, 1]) {
    f.box(c + s * 1.02 - 0.17, c + s * 1.02 + 0.17, 4.38, 4.58, 0.1, 0.2, GATE);
    const p = c + s * 1.45, w = 0.29; // pilaster: foot, shaft, capital in three steps, block of the frieze
    solid(f, p - w - 0.08, p + w + 0.08, 1.5, 1.78, 0, 0.42, GATE); solid(f, p - w - 0.04, p + w + 0.04, 1.78, 1.88, 0, 0.38, GATE); solid(f, p - w, p + w, 1.88, 5.62, 0, 0.32, GATE);
    solid(f, p - w - 0.04, p + w + 0.04, 5.62, 5.72, 0, 0.37, GATE); solid(f, p - w, p + w, 5.72, 5.8, 0, 0.33, GATE); solid(f, p - w - 0.1, p + w + 0.1, 5.8, 5.98, 0, 0.46, GATE);
    solid(f, p - w + 0.02, p + w - 0.02, 5.98, 6.66, 0, 0.33, GATE);
    f.put(new T.CylinderGeometry(0.13, 0.13, 0.05, 14).rotateX(Math.PI / 2).translate(p, 6.34, 0.35), GATE); f.put(new T.CylinderGeometry(0.06, 0.06, 0.05, 10).rotateX(Math.PI / 2).translate(p, 6.34, 0.4), GATE);
  }
  // lintel, relief of two children holding a wreath round a cross
  solid(f, c - 0.85, c + 0.85, 4.33, 4.6, -0.3, -0.02, GATE); leaves(f, door, [0.3, 0.3, 0.4], -0.28); solid(f, c - 0.9, c + 0.9, 1.5, 1.62, -0.3, 0.16, GRANITE);
  const moon: P2[] = [[c - 0.85, 4.6], [c + 0.85, 4.6], ...Array.from({length: 11}, (_, k): P2 => [c + 0.85 * Math.cos((k + 0.5) * Math.PI / 12), 4.6 + 0.85 * Math.sin((k + 0.5) * Math.PI / 12)])]; f.face(moon, [], -0.2, GATE);
  const blob = (t: number, y: number, rx: number, ry: number, turn = 0) => f.put(new T.SphereGeometry(1, 8, 6).scale(rx, ry, 0.09).rotateZ(turn).translate(t, y, -0.17), PALE);
  for (const s of [-1, 1]) { blob(c + s * 0.36, 5.1, 0.085, 0.1); blob(c + s * 0.41, 4.9, 0.1, 0.17, s * 0.3); blob(c + s * 0.53, 4.73, 0.19, 0.075, s * -0.25); blob(c + s * 0.26, 4.98, 0.13, 0.045, s * 0.2); blob(c + s * 0.64, 4.9, 0.09, 0.06, s * -0.7); blob(c + s * 0.15, 4.7, 0.16, 0.045, s * 0.3); }
  f.put(new T.TorusGeometry(0.235, 0.05, 6, 18).translate(c, 4.95, -0.13), PALE); f.put(new T.CylinderGeometry(0.21, 0.21, 0.06, 18).rotateX(Math.PI / 2).translate(c, 4.95, -0.13), CREAM);
  f.box(c - 0.02, c + 0.02, 4.82, 5.08, -0.1, -0.07, GOLD); f.box(c - 0.075, c + 0.075, 4.98, 5.02, -0.1, -0.065, GOLD);
  // frieze behind the tablet, tablet with its seven lines and four studs
  solid(f, c - 1.18, c + 1.18, 5.98, 6.66, 0, 0.24, GATE); solid(f, c - 1.14, c + 1.14, 6.02, 6.62, 0.2, 0.36, PALE);
  [0.88, 0.96, 0.98, 0.86, 0.98, 0.94, 0.55].forEach((w, k) => f.box(c - w * 0.92, c + w * 0.92, 6.535 - k * 0.072, 6.56 - k * 0.072, 0.36, 0.366, COURSE));
  for (const s of [-1, 1]) for (const y of [6.08, 6.56]) f.box(c + s * 1.07 - 0.025, c + s * 1.07 + 0.025, y - 0.025, y + 0.025, 0.36, 0.4, IRON);
  solid(f, c - 1.85, c + 1.85, 6.66, 6.74, 0, 0.44, GATE); solid(f, c - 2, c + 2, 6.74, 6.86, 0, 0.58, COURSE); solid(f, c - 2.13, c + 2.13, 6.86, 7.0, 0, 0.72, COURSE);
}

/** The landing before the gateway with steps down on both sides, its iron railing and the two flower tubs. */
function landing(f: Front, c: number) {
  const W = 1.95, D = 1.5, TOP = 1.5, n = 7, rise = (TOP - 0.1) / n, run = 0.29;
  solid(f, c - W, c + W, FOOT, TOP - 0.14, 0, D, GRANITE); solid(f, c - W - 0.05, c + W + 0.05, TOP - 0.14, TOP, 0, D + 0.07, GRANITE);
  for (const s of [-1, 1]) {
    for (let k = 1; k < n; k++) { const a = c + s * (W + (k - 1) * run), e = c + s * (W + k * run), y = TOP - k * rise; solid(f, Math.min(a, e), Math.max(a, e), FOOT, y, 0, D, GRANITE); }
    const x0 = c + s * W, x1 = c + s * (W + (n - 1) * run + 0.1), o0 = D - 0.12, o1 = D - 0.05, post = (t: number, y0: number, y1: number, w: number) => { solid(f, t - w, t + w, y0, y1, o0 - 0.02, o1 + 0.02, IRON); solid(f, t - w * 1.4, t + w * 1.4, y1, y1 + 0.07, o0 - 0.05, o1 + 0.05, IRON); };
    post(x0, TOP, TOP + 0.95, 0.05); post(x1, 0.1, 1.15, 0.06);
    for (const [y, h] of [[0.9, 0.06], [0.48, 0.035]]) { const q: P2[] = [[x0, TOP + y], [x0, TOP + y - h], [x1, 0.1 + y + 0.08 - h], [x1, 0.1 + y + 0.08]]; f.prism(s > 0 ? q : [...q].reverse(), o0, o1, IRON); }
    for (let k = 0; k < 4; k++) { const t = x1 - s * (0.14 + k * 0.13), y = 0.1 + 0.52 + (0.14 + k * 0.13) * (TOP - 0.1) / Math.abs(x1 - x0); solid(f, t - 0.012, t + 0.012, TOP - rise * Math.min(n - 1, Math.max(1, Math.ceil((Math.abs(t - c) - W) / run))), y, o0 + 0.02, o1 - 0.02, IRON); }
    // tub with pink hydrangeas
    solid(f, c + s * 1.5 - 0.25, c + s * 1.5 + 0.25, TOP, TOP + 0.36, 0.62, 1.05, IRON);
    for (const [dt, dy, dz] of [[-0.16, 0.5, 0.8], [0.14, 0.52, 0.86], [0, 0.66, 0.82]]) f.put(new T.IcosahedronGeometry(0.22, 1).translate(c + s * 1.5 + dt, TOP + dy, dz), LEAF);
  }
  for (const [y, h] of [[0.9, 0.06], [0.48, 0.035]]) solid(f, c - W, c + W, TOP + y - h, TOP + y, D - 0.12, D - 0.05, IRON);
}

/**
 * The iron rail along the raised pavement and the two barrels with a yew, on one side of the landing. `t` runs along the front, `d` is the
 * middle of the door in the low wall, `s` the way from the landing to the neighbours, `end` where the front stops. Before the door the rail turns back to the wall.
 */
function pavement(f: Front, d: number, s: 1 | -1, end: number) {
  const o = 1.32, near = d - s * 2.6, far = d + s * 0.95, n = Math.max(1, Math.round(Math.abs(end - far) / 2.2)), posts = [near, ...Array.from({length: n + 1}, (_, k) => far + (end - s * 0.12 - far) * k / n)];
  for (const t of posts) { solid(f, t - 0.055, t + 0.055, KERB, KERB + 1, o - 0.055, o + 0.055, IRON); solid(f, t - 0.08, t + 0.08, KERB + 0.72, KERB + 0.78, o - 0.08, o + 0.08, IRON); solid(f, t - 0.075, t + 0.075, KERB + 1, KERB + 1.08, o - 0.075, o + 0.075, IRON); }
  const rod = (t0: number, o0: number, t1: number, o1: number, y: number) => { const g = new T.CylinderGeometry(0.02, 0.02, Math.hypot(t1 - t0, o1 - o0), 5).rotateZ(Math.PI / 2).rotateY(-Math.atan2(o1 - o0, t1 - t0)); f.put(g.translate((t0 + t1) / 2, y, (o0 + o1) / 2), IRON); };
  for (const y of [KERB + 0.9, KERB + 0.5]) { rod(far, o, posts[n + 1], o, y); rod(near, o, d - s * 1.15, 0.02, y); rod(far, o, d + s * 1.1, 0.02, y); }
  for (const at of [3.1, 5.2]) {
    const t = d + s * at, z = 0.62;
    f.put(new T.LatheGeometry([[0.3, 0], [0.37, 0.2], [0.39, 0.42], [0.37, 0.64], [0.31, 0.84]].map(([x, y]) => new T.Vector2(x, y)), 12).translate(t, KERB, z), BARREL); f.put(new T.CylinderGeometry(0.31, 0.31, 0.03, 12).translate(t, KERB + 0.8, z), IRON);
    for (const y of [0.16, 0.62]) f.put(new T.CylinderGeometry(0.392, 0.392, 0.04, 12, 1, true).translate(t, KERB + y, z), IRON);
    // ragged branches: each a thin stem with tufts that grow smaller and lighter towards the tip
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4 + at, lean = k ? 0.3 + (k % 3) * 0.24 : 0.05, L = 0.95 + (k * 5 % 4) * 0.13, out: P2 = [Math.cos(a) * Math.sin(lean), Math.sin(a) * Math.sin(lean) * 0.7];
      for (let m = 0; m < 7; m++) { const q = L * (0.16 + m * 0.14), r = 0.19 - m * 0.016, j = (m * 7 + k * 3) % 5 / 5; f.put(new T.IcosahedronGeometry(1, 0).scale(r * 1.1, r * 0.55, r).rotateX(j * 2).rotateY(a + j * 3).rotateZ(j - 0.5).translate(t + out[0] * q + (j - 0.5) * 0.12, KERB + 0.78 + Math.cos(lean) * q, z + 0.08 + out[1] * q), YEW); }
    }
  }
}

/** The white clock gable on the roof edge: the year, the clock between two consoles, a round top whose lead roof runs back into the tiles. */
function clockGable(f: Front, c: number) {
  const Y = EAVE, back = -3.1;
  solid(f, c - 1.45, c + 1.45, Y - 0.05, Y + 0.86, -0.9, 0.02, CREAM); solid(f, c - 1.5, c + 1.5, Y + 0.86, Y + 0.95, -0.95, 0.07, CREAM);
  letters(f, 'MDCCCIV', c, Y + 0.36, 0.26, 1.7, 0.02, 0.05, GATE);
  for (const s of [-1, 1]) { f.put(new T.TorusGeometry(0.11, 0.03, 5, 12).translate(c + s * 1.15, Y + 0.48, 0.04), CREAM); f.put(new T.CylinderGeometry(0.05, 0.05, 0.06, 8).rotateX(Math.PI / 2).translate(c + s * 1.15, Y + 0.48, 0.04), CREAM); }
  solid(f, c - 1.03, c + 1.03, Y + 0.9, Y + 2.45, back, -0.12, CREAM);
  for (const s of [-1, 1]) { // consoles beside the clock
    const m = c + s * 0.85; solid(f, m - 0.15, m + 0.15, Y + 0.95, Y + 1.62, -0.12, -0.05, CREAM); solid(f, m - 0.14, m + 0.14, Y + 1.62, Y + 1.95, -0.12, 0.02, CREAM); solid(f, m - 0.17, m + 0.17, Y + 1.95, Y + 2.35, -0.12, 0.12, CREAM);
    for (const d of [-0.06, 0, 0.06]) solid(f, m + d - 0.018, m + d + 0.018, Y + 1.66, Y + 1.92, 0.02, 0.05, CREAM);
  }
  // the dial: dark face, gold numerals and hands, moulded ring
  const y = Y + 1.64, r = 0.53, disc = (q: number, o0: number, o1: number, col: Col) => f.put(new T.CylinderGeometry(q, q, o1 - o0, 32).rotateX(Math.PI / 2).translate(c, y, (o0 + o1) / 2), col);
  disc(r, -0.12, -0.07, CLOCK); f.put(new T.TorusGeometry(r + 0.03, 0.04, 6, 32).translate(c, y, -0.07), CREAM);
  const bar = (a: number, side: number, r0: number, r1: number, w: number, o: number, lean = 0) => { // a stroke of the dial: `a` clockwise from twelve
    const u: P2 = [Math.sin(a), Math.cos(a)], v: P2 = [Math.cos(a), -Math.sin(a)], at = (q: number, k: number): P2 => [c + u[0] * q + v[0] * k, y + u[1] * q + v[1] * k];
    f.face([at(r0, side + w - lean), at(r1, side + w + lean), at(r1, side - w + lean), at(r0, side - w - lean)], [], o, GOLD);
  };
  const NUM = ['I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  NUM.forEach((word, h) => { const a = (h + 1) * Math.PI / 6, wide = [...word].map(k => k === 'I' ? 0.036 : 0.066), all = wide.reduce((p, q) => p + q, 0); let x = -all / 2; [...word].forEach((k, i) => { const m = x + wide[i] / 2; x += wide[i]; if (k === 'I') bar(a, m, 0.33, 0.47, 0.009, -0.035); else { bar(a, m + (k === 'V' ? 0.014 : 0), 0.33, 0.47, 0.009, -0.035, k === 'V' ? 0.014 : 0.02); bar(a, m - (k === 'V' ? 0.014 : 0), 0.33, 0.47, 0.007, k === 'V' ? -0.035 : -0.0345, k === 'V' ? -0.014 : -0.02); } }); });
  bar(5.27, 0, -0.06, 0.26, 0.022, -0.02); bar(0.52, 0, -0.08, 0.4, 0.015, -0.005); disc(0.04, -0.07, 0.005, GOLD);
  // round top: cornice, arch band, flat field, lead behind
  const y0 = Y + 2.45, w = 1.42, h = 0.78, R = (w * w + h * h) / (2 * h), half = Math.asin(w / R), n = 14, arc = (q: number, k: number): P2 => { const a = -half + 2 * half * k / n; return [c + q * Math.sin(a), y0 + h - R + q * Math.cos(a)]; };
  solid(f, c - 1.38, c + 1.38, y0, y0 + 0.14, -0.3, 0.2, CREAM);
  const outer = Array.from({length: n + 1}, (_, k) => arc(R, n - k)), inner = Array.from({length: n + 1}, (_, k) => arc(R - 0.17, k));
  f.prism([...outer, ...inner], -0.3, 0.26, CREAM); f.face([...inner].reverse().concat([[c - 1.2, y0 + 0.1], [c + 1.2, y0 + 0.1]]), [], -0.02, CREAM); f.box(c - 0.16, c + 0.16, y0 + 0.24, y0 + 0.5, -0.02, 0.03, COURSE);
  f.prism([...outer, [c - w, y0 - 0.02], [c + w, y0 - 0.02]], back, -0.3, LEAD);
}

/** The open bell turret: four posts on a platform with an iron rail, a domed lead cap, the iron cage and the banner vane. */
function turret(f: Front, c: number, o: number) {
  const Y = 12.25, w = 0.68, sq = (r: number, y0: number, y1: number, col: Col) => solid(f, c - r, c + r, y0, y1, o - r, o + r, col);
  sq(0.84, Y - 0.5, Y, LEAD); sq(0.94, Y, Y + 0.09, CREAM);
  for (const s of [-1, 1]) for (const q of [-1, 1]) solid(f, c + s * 0.58 - 0.1, c + s * 0.58 + 0.1, Y + 0.09, Y + 1.5, o + q * 0.58 - 0.1, o + q * 0.58 + 0.1, CREAM);
  sq(w, Y + 1.5, Y + 1.66, CREAM); sq(w + 0.09, Y + 1.66, Y + 1.74, CREAM); sq(w + 0.16, Y + 1.74, Y + 1.82, CREAM);
  // the cap is square in plan and bends over to a point
  const levels = Array.from({length: 7}, (_, k) => { const a = k * Math.PI / 12; return [Math.max(0.05, 0.8 * Math.cos(a)), Y + 1.82 + 0.8 * Math.sin(a)]; });
  levels.slice(1).forEach(([r1, y1], k) => { const [r0, y0] = levels[k], q = (r: number): P2[] => [[c - r, o + r], [c + r, o + r], [c + r, o - r], [c - r, o - r]]; q(r0).forEach((p, i) => { const e = q(r0)[(i + 1) % 4], p1 = q(r1)[i], e1 = q(r1)[(i + 1) % 4]; f.quad([p[0], y0, p[1]], [e[0], y0, e[1]], [e1[0], y1, e1[1]], [p1[0], y1, p1[1]], LEAD); }); });
  // bell on its headstock
  const bell = [[0.02, 0.34], [0.1, 0.32], [0.13, 0.2], [0.16, 0.08], [0.22, 0]].reverse().map(([x, y]) => new T.Vector2(x, y)); f.put(new T.LatheGeometry(bell, 12).translate(c, Y + 0.86, o), COURSE); solid(f, c - 0.03, c + 0.03, Y + 1.16, Y + 1.5, o - 0.03, o + 0.03, IRON); f.put(new T.SphereGeometry(0.05, 6, 5).translate(c, Y + 0.86, o), IRON);
  // rail round the platform
  const rod = (p: number[], q: number[], r: number, col: Col = IRON, sides = 5) => { const a = new T.Vector3(...p as [number, number, number]), d = new T.Vector3(...q as [number, number, number]).sub(a), g = new T.CylinderGeometry(r, r, d.length(), sides); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); const m = a.addScaledVector(d, 0.5); f.put(g.translate(m.x, m.y, m.z), col); };
  const k0 = 0.89, corners = [[-k0, -k0], [k0, -k0], [k0, k0], [-k0, k0]]; corners.forEach(([x, z], i) => { const [u, v] = corners[(i + 1) % 4]; rod([c + x, Y + 0.05, o + z], [c + x, Y + 0.62, o + z], 0.02); for (const h of [0.6, 0.34]) rod([c + x, Y + h, o + z], [c + u, Y + h, o + v], 0.015); });
  // cage of bent iron, rod, compass arm and banner
  const top = Y + 2.6; sq(0.07, top - 0.05, top + 0.12, IRON); f.put(new T.ConeGeometry(0.075, 0.85, 8).translate(c, top + 0.54, o), IRON);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, p = [[0.05, 0.1], [0.21, 0.22], [0.2, 0.42], [0.09, 0.72], [0.03, 0.98], [0.1, 1.08]].map(([r, y]) => [c + r * Math.cos(a), top + y, o + r * Math.sin(a)]); p.slice(1).forEach((q, j) => rod(p[j], q, 0.018)); }
  rod([c, top + 0.9, o], [c, top + 2.35, o], 0.022); rod([c - 0.38, top + 1.62, o + 0.05], [c + 0.38, top + 1.62, o - 0.05], 0.014); rod([c, top + 2.28, o], [c + 0.48, top + 2.28, o], 0.014); f.put(new T.SphereGeometry(0.035, 6, 5).translate(c + 0.48, top + 2.28, o), IRON);
  f.prism([[c - 0.6, top + 2.3], [c - 0.52, top + 2.2], [c - 0.6, top + 2.1], [c - 0.52, top + 2], [c - 0.6, top + 1.9], [c, top + 1.94], [c, top + 2.3]], o - 0.012, o + 0.012, GOLD);
}

/** White dormer on the hip over a blind end. */
function dormer(f: Front, c: number) {
  const h: Hole = {t: c, w: 0.78, y0: 9.28, y1: 10.1}, o = 0.02; solid(f, c - 0.5, c + 0.5, 8.95, 10.2, -1.7, o - 0.1, CREAM);
  const ring = rect(c - 0.5, c + 0.5, 8.95, 10.2); f.wall(ring, [h], CREAM, o, 0.08); f.rim(ring, o - 0.1, o, CREAM); f.glaze(h, {frame: SASH, depth: 0.07, bar: 0.07, lights: 2, transoms: [9.69], rail: true}, o);
  solid(f, c - 0.6, c + 0.6, 10.2, 10.32, -1.8, o + 0.12, CREAM);
}

/** A long row of homes: blind to the canal, windows and doors along the court. `court` is the edge that looks on it. */
function row(b: BuildingTools, quad: P2[], court: 1 | 3) {
  const w = walls(b, quad), f = w[0], out = [1, 0, 1, 0]; out[court] = 1;
  w.forEach((g, i) => {
    const L = g.len; if (i !== court) { g.patch(0, L, FOOT, WALL, 0, BRICK); return; }
    const at = (s: number) => court === 1 ? s : L - s, holes: Hole[] = [{t: at(1.25), w: 0.62, y0: 6.15, y1: 6.85}]; // s runs from the canal
    const doors: Hole[] = []; let k = 0;
    for (let s = 3.1; s < L - 1.2; s += 1.9, k++) { holes.push({t: at(s), w: 1.05, y0: 5.1, y1: 7.05}); if (k % 4 === 2) doors.push({t: at(s), w: 1.05, y0: 0.35, y1: 3.2}); else holes.push({t: at(s), w: 1.05, y0: 1.15, y1: 3.2}); }
    g.wall(rect(0, L, FOOT, WALL), [...holes, ...doors], BRICK, 0, 0.16);
    for (const h of holes) { g.glaze(h, {frame: SASH, depth: 0.13, bar: 0.07, lights: h.w < 0.8 ? 1 : 2, transoms: h.w < 0.8 ? [] : [(h.y0 + h.y1) / 2], rail: true}); solid(g, h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.1, h.y0, -0.05, 0.07, CREAM); }
    for (const h of doors) leaves(g, h, [0.4, 0.3, 0.3], -0.14);
  });
  course(f, 0, f.len + (court === 1 ? 0.06 : 0)); const eaves = cornice(b, quad, out), [r, s] = hipped(b, eaves, EAVE, 11.85, [2.85, 2.85], TILES);
  const ridge = new Front(b, r, s); solid(ridge, 0, ridge.len, 11.78, 11.95, -0.11, 0.11, LEAD); for (let t = 4; t < ridge.len; t += 7.6) { solid(ridge, t - 0.3, t + 0.3, 11.1, 12.75, 0.1, 0.6, COURSE); solid(ridge, t - 0.36, t + 0.36, 12.75, 12.85, 0.04, 0.66, GRANITE); }
  dormer(f, f.len / 2);
}

export function buildVanBrienenhofje(b: BuildingTools) {
  row(b, north, 1); row(b, south, 3);
  // gate building
  const w = walls(b, gate), f = w[0], c = f.len / 2, arch: Hole = round(c, 1.7, 1.55, 5.45);
  f.wall(rect(0, f.len, FOOT, WALL), [arch], BRICK, 0, 0.1); course(f, 0, c - 1.74); course(f, c + 1.74, f.len);
  w.slice(1).forEach(g => g.patch(0, g.len, FOOT, WALL, 0, BRICK)); // plain sides, as far as a photo from the street sees them
  const eaves = cornice(b, gate, [1, 1, 1, 1]), [r, s] = hipped(b, [eaves[3], eaves[0], eaves[1], eaves[2]], EAVE, 12.3, [2.95, 2.95], TILES), ridge = new Front(b, r, s);
  solid(ridge, 0, ridge.len, 12.22, 12.4, -0.12, 0.12, LEAD); for (const t of [0, ridge.len]) solid(ridge, t - 0.14, t + 0.14, 12.2, 12.72, -0.14, 0.14, LEAD);
  // stone corner rolls down the hips
  const hip = (p: P2, q: P2) => { const a = new T.Vector3(p[0], EAVE + 0.03, p[1]), d = new T.Vector3(q[0], 12.32, q[1]).sub(a), g = new T.CylinderGeometry(0.1, 0.1, d.length(), 6); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); const m = a.addScaledVector(d, 0.5); b.add(g.translate(m.x, m.y, m.z), LEAD); };
  hip(eaves[0], r); hip(eaves[3], r); hip(eaves[1], s); hip(eaves[2], s);
  solid(f, f.len - 1.9, f.len - 1.2, 9.5, 12.1, -5.4, -4.7, BRICK); solid(f, f.len - 1.98, f.len - 1.12, 12.1, 12.22, -5.48, -4.62, GRANITE);
  gateway(b, f, c); landing(f, c); clockGable(f, c); turret(f, c - 0.1, -2.95);
  // flat-roofed part behind the gate building
  const annex = [G[7], G[8], G[11], G[14]]; // its last edge lies on the back wall of the gate building
  solidPlan(b, annex, FOOT, 10.9, BRICK); solidPlan(b, grow(annex, [0.12, 0.12, 0.12, 0]), 10.9, 11.12, CREAM); sheet(b, annex, 11.16, LEAD);
  // low walls, raised pavement, wall lamp, the houses at the back
  lowWall(b, north[1], gate[0], COURSE); lowWall(b, gate[1], south[0], GATE);
  const p0 = new Front(b, north[0], gate[0]), p1 = new Front(b, gate[1], south[1]); solid(p0, 0, p0.len + 1.9, FOOT, KERB, -0.6, 1.45, GRANITE); solid(p1, -1.9, p1.len, FOOT, KERB, -0.6, 1.45, GRANITE);
  const gap = (p: P2, q: P2) => Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
  pavement(p0, p0.len - gap(north[1], gate[0]), -1, 0); pavement(p1, gap(gate[1], south[0]), 1, p1.len);
  const lamp = new Front(b, south[0], south[1]); solid(lamp, 0.22, 0.28, 3.1, 3.2, 0, 0.62, IRON); solid(lamp, 0.235, 0.265, 2.75, 3.15, 0, 0.06, IRON); lamp.put(new T.CylinderGeometry(0.2, 0.11, 0.42, 6).translate(0.25, 3.42, 0.6), PALE); lamp.put(new T.ConeGeometry(0.25, 0.24, 6).translate(0.25, 3.76, 0.6), IRON); lamp.put(new T.CylinderGeometry(0.12, 0.05, 0.1, 6).translate(0.25, 3.18, 0.6), IRON);
  const e = walls(b, east); e.forEach((g, i) => { const n = i === 0 ? 5 : 0, holes: Hole[] = Array.from({length: n}, (_, k) => [[1.15, 3.2], [5.1, 7.05]].map(([y0, y1]) => ({t: g.len * (k + 0.5) / n, w: 1.05, y0, y1}))).flat(); g.wall(rect(0, g.len, FOOT, WALL), holes, BRICK, 0, 0.16); holes.forEach(h => g.glaze(h, {frame: SASH, depth: 0.13, bar: 0.07, lights: 2, transoms: [(h.y0 + h.y1) / 2], rail: true})); });
  const ee = cornice(b, east, [1, 1, 1, 1]); hipped(b, [ee[3], ee[0], ee[1], ee[2]], EAVE, 11.5, [1.2, 1.2], TILES);
}
