import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, opening, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Tweede Hugo de Grootstraat 58-80, on the corner of the Gillis van Ledenberchstraat: BAG pand 0363100012236745, 1933. Four storeys of
 * dark red-brown brick over shops in a slow curve, in four sections that each step down towards the corner: a white eave far over the
 * street, a frieze of light and dark bricks set like a chess board between the attic windows, brick bays through three storeys at the
 * ends of each section, and open stairs behind iron grilles. Kringloop West, Koffie Bar Prut and Cafe Marktzicht hold the shops.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement at the
 * corner (0.53 m NAP); the street climbs 1.6 m towards the bridge, and the walls run down into it.
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 7 January 2019 (bare trees), each stretch of the curve laid flat on the BAG
 * outline, the shops on those of 17 June 2025. Eaves and roofs from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: the courtyard side, the depth of the stairs, the 3rd and 4th window of the west section (seen past the next one).
 */
const {fr, capUp, capDown} = planFrame([0, 0], [1, 0], [0, -1]);
type Side = 1 | -1;

// ---- the street line --------------------------------------------------------------------------------------------------
/** Corners of the stretches the photos were laid flat on. */
const V: P2[] = [[-27.333, 12.272], [-19.623, 8.191], [-19.946, 6.126], [-11.908, 1.924], [-3.685, -2.117], [4.55, -5.9], [13.149, -9.563], [23.307, -13.698], [29.197, 0.488]];
const at = (i: number, t: number): P2 => { const [p, q] = [V[i], V[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * t / l, p[1] + (q[1] - p[1]) * t / l]; };
const WEST: P2 = [-21.8, 22.58], A_END = at(0, 12.1), S2 = at(2, 3), J = at(5, 1.1), CORNER = V[7], EAST = V[8];
/** The three sections' roof heights; every storey of a section hangs from its own roof. */
const ROOF = {a: 17, b: 16.6, c: 15.9}, LIFT = {a: 0.4, b: 0, c: -0.7};
/** Sills over y = 0 in the middle section. */
const Y1 = 5.35, Y2 = 8.42, Y3 = 11.45, ATTIC = 15, H = 1.98;

// ---- parts ---------------------------------------------------------------------------------------------------------------
const plan = (F: FR, t: number, o: number): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, -(F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o)];
const pane = {depth: 0.16, edge: 0.12};
const sash = (b: BuildingTools, F: Face, t: number, y: number, w = 1.38) => { opening(b, F, t, y, w, H, pane); slab(b, F.f, t, y - 0.09, w + 0.08, 0.09, 0.09, 'concrete'); };
const attic = (b: BuildingTools, F: Face, t: number, y: number, w = 1.38) => opening(b, F, t, y, w, 1.05, {depth: 0.16, edge: 0.1, cols: 2, bar: 0.2});
/** The open stairs' window: a dark opening behind an iron grille that stands out of the wall. */
function grille(b: BuildingTools, F: Face, t: number, y: number) {
  opening(b, F, t, y - 0.08, 1.14, H + 0.1, {depth: 0.3, edge: 0, back: 'copper'});
  for (let k = 0; k < 6; k++) ledgeStrip(b, F.f, t - 0.6 + k * 0.24, y - 0.15, 0.035, H + 0.25, 0.035, 'green', 0.08);
  for (let k = 0; k < 7; k++) ledgeStrip(b, F.f, t, y - 0.05 + k * 0.33, 1.24, 0.035, 0.035, 'green', 0.05);
}
/** A brick bay with canted sides through the three storeys, white below and capped under the attic. */
function oriel(b: BuildingTools, F: FR, t0: number, t1: number, lift: number) {
  const S = 0.47, O = 0.52, foot = 4.62 + lift, top = 14.72 + lift;
  const ring = (g: number): P2[] => [plan(F, t0 - g, 0), plan(F, t0 + S - g * 0.6, O + g), plan(F, t1 - S + g * 0.6, O + g), plan(F, t1 + g, 0)], r = ring(0);
  r.slice(0, 3).forEach((p, i) => {
    const X = face(fr(p, r[i + 1]), foot, top, 'brick'), w = X.len;
    for (const y of [Y1, Y2, Y3]) opening(b, X, w / 2, y + lift, w - (i === 1 ? 0.06 : 0.1), H + 0.05, {depth: 0.12, edge: i === 1 ? 0.13 : 0.12});
  });
  for (const [g, y0, y1, c] of [[0.07, foot - 0.2, foot, 'stone'], [0.05, top, top + 0.1, 'concrete']] as [number, number, number, Col][]) {
    const q = ring(g); q.slice(0, 3).forEach((p, i) => wall(b, fr(p, q[i + 1]), y0, y1, c)); capUp(b, q, y1, c); capDown(b, q, y0, c);
  }
  opening(b, F as Face, (t0 + t1) / 2, top + 0.2, 1.25, 0.42, {depth: 0.16, edge: 0.07, cols: 2, bar: 0.1});
}
/** The chess-board frieze from the attic sills to the eave, clear of the windows at `win`, over a plain light strip between them. */
function frieze(b: BuildingTools, F: FR, t0: number, t1: number, lift: number, win: number[], half = 0.72) {
  const y0 = ATTIC + lift - 0.1, C = 0.21, free = (a: number, c: number) => win.every(w => c < w - half || a > w + half), quads: {pts: [number, number, number][]}[] = [];
  if (win.length) { const s = [t0, ...win, t1], lo = Math.max(t0, Math.min(...win) - half - 0.25), hi = Math.min(t1, Math.max(...win) + half + 0.25);
    for (let i = 0; i + 1 < s.length; i++) { const a = Math.max(lo, i ? s[i] + half : t0), c = Math.min(hi, i + 2 < s.length ? s[i + 1] - half : t1); if (c - a > 0.1) slab(b, F.f, (a + c) / 2, y0, c - a, 0.38, 0.05, 'sandstone'); } }
  for (let r = 2; r < 6; r++) for (let k = 0; t0 + (k + 1) * C <= t1; k++) { const a = t0 + k * C, y = y0 + r * C - 0.02; if ((r + k) % 2 && free(a, a + C)) quads.push({pts: [[a, y, 0.036], [a + C, y, 0.036], [a + C, y + C, 0.036], [a, y + C, 0.036]]}); }
  addPolys(b, F.f, quads, 'ochre');
}
/** The eave over the wall line `line`: 1 m out, white edge, light underside. */
function eave(b: BuildingTools, line: P2[], roof: number) {
  const O = 1, y0 = roof - 0.42, y1 = roof + 0.06, n = line.slice(1).map((q, i) => { const p = line[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l] as P2; });
  const out = line.map((p, i): P2 => { const a = n[Math.max(0, i - 1)], c = n[Math.min(n.length - 1, i)], k = O / (1 + a[0] * c[0] + a[1] * c[1]); return [p[0] + (a[0] + c[0]) * k, p[1] + (a[1] + c[1]) * k]; });
  const back = line.map((p, i): P2 => { const a = n[Math.min(n.length - 1, i)]; return [p[0] - a[0] * 0.3, p[1] - a[1] * 0.3]; });
  for (let i = 0; i + 1 < line.length; i++) {
    wall(b, fr(out[i], out[i + 1]), y0, y1, 'stone');
    capDown(b, [out[i], out[i + 1], line[i + 1], line[i]], y0, 'concrete'); capUp(b, [out[i], out[i + 1], back[i + 1], back[i]], y1, 'concrete');
    wall(b, fr(back[i + 1], back[i]), roof - 0.1, y1, 'stone');
  }
  const m = line.length - 1; wall(b, fr(back[0], out[0]), y0, y1, 'stone'); wall(b, fr(out[m], back[m]), y0, y1, 'stone');
}
/** A brick end wall that stands over the eave, flush with the front. */
function pier(b: BuildingTools, F: FR, t0: number, t1: number, roof: number, up = 0.62, deep = 0.9) {
  const q: P2[] = [plan(F, t0, 0), plan(F, t1, 0), plan(F, t1, -deep), plan(F, t0, -deep)];
  q.forEach((p, i) => wall(b, fr(p, q[(i + 1) % 4]), roof - (i ? 0.1 : 0), roof + up, 'brick')); capUp(b, q, roof + up, 'concrete');
}
/** A front door over a step, a light in its top. */
function door(b: BuildingTools, F: Face, t: number, y: number, w = 0.95, c: Col = 'red', h = 2.25) {
  opening(b, F, t, y, w, h, {depth: 0.28, edge: 0.08, frame: c, back: c}); slab(b, F.f, t, y + 1.35, w * 0.42, 0.42, 0.03, 'concrete', -0.26); slab(b, F.f, t, y - 0.16, w + 0.2, 0.16, 0.3, 'sandstone');
}
/** The open stairs up to the flats between two brick piers with pale stone heads. */
function stairs(b: BuildingTools, F: Face, t: number, y: number, top: number, w = 1.22) {
  F.holes.push({t0: t - w / 2, t1: t + w / 2, y0: y, y1: top, depth: 2.3, back: 'copper'});
  for (let k = 0; k < 8; k++) slab(b, F.f, t, y + k * 0.2, w - 0.06, 0.2, 0.27, k % 2 ? 'sandstone' : 'ochre', -0.36 - k * 0.24);
  for (const s of [-1, 1] as Side[]) slab(b, F.f, t + s * (w / 2 + 0.3), top - 0.42, 0.6, 0.38, 0.07, 'sandstone');
  slab(b, F.f, t, y - 0.14, w + 0.5, 0.14, 0.35, 'sandstone');
}
const HEAD = (b: BuildingTools, F: FR, t0: number, t1: number, y: number, h = 0.24, out = 0.32) => band(b, F, t0, t1, y, y + h, out, 'stone');
const PLINTH = (b: BuildingTools, F: FR, y: number, gaps: [number, number][] = []) => { let t = 0; for (const [a, c] of [...gaps, [F.len, F.len] as [number, number]]) { if (a - t > 0.05) wall(b, sub(F, 0, F.len, 0.04), -0.3, y, 'gold', t, a); t = c; } };

// ---- the four sections, upper floors ---------------------------------------------------------------------------------------
function upper(b: BuildingTools) {
  // the bridge side
  const lw = LIFT.a, W = fr(WEST, V[0]); let F = face(sub(W, 0, 3.77), -0.3, 14.3, 'brick');
  for (const y of [2.1, 5.3, 8.5, 11.6]) opening(b, F, 2.1, y, 1.4, 1.95, pane);
  F = face(sub(W, 3.77, W.len - 3.77), -0.3, ROOF.a, 'brick');
  for (const y of [9.4, 12.5]) opening(b, F, 1.8, y, 0.6, 0.7, {depth: 0.16, edge: 0.09});
  oriel(b, F, 4.53, 7.23, lw); pier(b, W, 3.8, 7.5, ROOF.a, 0.75); frieze(b, W, 7.6, 11.6, lw, [9.65], 0.7);
  // west section, set back over a shop-high wing
  F = face(fr(V[0], A_END), 4.7, ROOF.a, 'brick');
  oriel(b, F, 0.6, 3.3, lw);
  for (const t of [5.25, 7.4, 9.7, 11.2]) { sash(b, F, t, Y2 + lw, t > 11 ? 1.1 : 1.38); sash(b, F, t, Y3 + lw, t > 11 ? 1.1 : 1.38); attic(b, F, t, ATTIC + lw, t > 11 ? 1.1 : 1.38); }
  opening(b, F, 4.95, Y1 + lw, 0.78, H, pane); grille(b, F, 6.37, Y1 + lw); opening(b, F, 7.72, Y1 + lw, 0.76, H, pane);
  for (const t of [9.7, 11.2]) opening(b, F, t, Y1 + lw, 1.2, H, {...pane, cols: 2, bar: 0.12});
  frieze(b, F, 0.15, 12, lw, [1.95, 5.25, 7.4, 9.7, 11.2]);
  eave(b, [plan(W, 7.6, 0), V[0], A_END], ROOF.a);
  // middle section, in three stretches
  const lb = LIFT.b, row = (X: Face, ts: number[], lift: number) => { for (const t of ts) { sash(b, X, t, Y2 + lift); sash(b, X, t, Y3 + lift); attic(b, X, t, ATTIC + lift); } };
  const ja = at(3, 2.35), jb = at(4, 1.4), jc = at(6, 1.75);
  let X = face(fr(S2, ja), 4, ROOF.b, 'brick');
  oriel(b, X, 0.7, 3.35, lb); row(X, [5.27, 7.4], lb); opening(b, X, 4.97, Y1, 0.76, H, pane); grille(b, X, 6.4, Y1); opening(b, X, 7.7, Y1, 0.76, H, pane);
  frieze(b, X, 0.3, X.len, lb, [2.03, 5.27, 7.4]); pier(b, X, 0, 1.25, ROOF.b);
  X = face(fr(ja, jb), 4, ROOF.b, 'brick');
  row(X, [1.07, 3.05, 5.18, 7.2], lb); for (const t of [1.07, 3.05, 5.18, 7.2]) sash(b, X, t, Y1);
  frieze(b, X, 0, X.len, lb, [1.07, 3.05, 5.18, 7.2]);
  X = face(fr(jb, J), 4, ROOF.b, 'brick');
  row(X, [1.05, 3.2], lb); opening(b, X, 0.73, Y1, 0.76, H, pane); grille(b, X, 2.12, Y1); opening(b, X, 3.52, Y1, 0.76, H, pane); oriel(b, X, 5.1, 7.75, lb);
  frieze(b, X, 0, 8.3, lb, [1.05, 3.2, 6.43]); pier(b, X, 7.5, X.len, ROOF.b);
  eave(b, [plan(fr(S2, ja), 0.55, 0), ja, jb, plan(fr(jb, J), 8, 0)], ROOF.b);
  // corner section, in two stretches
  const lc = LIFT.c;
  X = face(fr(J, jc), 3.2, ROOF.c, 'brick');
  oriel(b, X, 0.15, 2.78, lc); row(X, [4.7, 6.8, 9.05], lc); opening(b, X, 4.38, Y1 + lc, 0.76, H, pane); grille(b, X, 5.78, Y1 + lc); opening(b, X, 7.15, Y1 + lc, 0.76, H, pane); sash(b, X, 9.05, Y1 + lc);
  frieze(b, X, 0.1, X.len, lc, [1.47, 4.7, 6.8, 9.05]);
  X = face(fr(jc, CORNER), 3.2, ROOF.c, 'brick');
  row(X, [1.05, 3.1], lc); for (const t of [1.05, 3.1]) sash(b, X, t, Y1 + lc); oriel(b, X, 5.75, 8.35, lc);
  frieze(b, X, 0, 8.6, lc, [1.05, 3.1, 7.05]); pier(b, X, 8.4, X.len, ROOF.c, 0.65);
  eave(b, [J, jc, plan(X, 8.4, 0)], ROOF.c);
  // Gillis van Ledenberchstraat
  X = face(fr(CORNER, EAST), -0.3, ROOF.c, 'brick'); const e = [6.55, 8.75, 10.7, 12.88];
  row(X, e, lc); for (const t of [7.07, 12.35]) opening(b, X, t, Y1 + lc, 2.42, H, {...pane, cols: 2, bar: 0.24}); grille(b, X, 9.78, Y1 + lc); oriel(b, X, 1.12, 3.78, lc);
  frieze(b, X, 0.95, X.len, lc, [2.45, ...e]); pier(b, X, 0, 0.92, ROOF.c, 0.65); eave(b, [plan(X, 0.7, 0), EAST], ROOF.c);
  // its ground floor
  for (const y of [3.45]) { HEAD(b, X, 1, 4.05, y); HEAD(b, X, 5.75, 13.75, y); }
  faceRetailBay(b, X, 1.25, 3.72, [1.1, 3.05], {front: 'gillis', paint: '#6b4a3a', door: false, signs: {}});
  slab(b, X.f, 2.48, 0.92, 2.7, 0.16, 0.08, 'sandstone'); slab(b, X.f, 2.48, 3.08, 2.6, 0.3, 0.2, 'concrete');
  opening(b, X, 6.7, 1.3, 1.6, 2.05, {depth: 0.14, edge: 0.06, frame: 'concrete', back: 'concrete'}); for (let y = 1.45; y < 3.2; y += 0.2) ledgeStrip(b, X.f, 6.7, y, 1.46, 0.03, 0.05, 'copper', -0.14);
  door(b, X, 8.12, 0.1, 0.98, 'pink'); slab(b, X.f, 8.12, 2.5, 1.0, 0.75, 0.06, 'stone'); stairs(b, X, 9.78, 0.12, 3.4, 1.2);
  opening(b, X, 12.25, 1.3, 2.5, 2.0, {...pane, colsAt: [0.45, 2.05], bars: [1.45]}); opening(b, X, 14.82, 2.6, 0.55, 0.65, {depth: 0.16, edge: 0.08}); door(b, X, 14.78, 0.1, 0.75, 'red', 1.95);
  PLINTH(b, X, 1.0, [[1.1, 3.85], [7.55, 8.7], [9.1, 10.46], [14.3, 15.36]]);
}

// ---- the street's ground floors ---------------------------------------------------------------------------------------------
function ground(b: BuildingTools, decal: Decal) {
  const name = (F: FR, key: string, t: number, y: number, w: number, o = 0.11) => storeSign(decal, key, '#efece2', F.f, t, y, w, o, 0.02);
  const kringloop = {front: 'hugo', paint: '#5b2e22', signs: {}};
  // west section
  const A = face(fr(V[0], A_END), -0.3, 4.7, 'brick');
  opening(b, A, 2.3, 2.75, 3.3, 1.75, {...pane, colsAt: [0.5, 2.7]}); door(b, A, 4.75, 2.1); stairs(b, A, 6.35, 2.05, 4.65); door(b, A, 8.0, 2.1);
  HEAD(b, A, 3.0, 9.0, 4.72, 0.5, 0.2); HEAD(b, A, 0.55, 3.2, 4.72, 0.14, 0.25); PLINTH(b, A, 2.55, [[4.2, 8.55]]);
  // the wing before it, a balcony on its roof
  const w: P2[] = [V[1], [-20.245, 7.017], V[2], S2]; let X: Face = face(fr(w[0], w[1]), -0.3, 5.07, 'brick'); X = face(fr(w[1], w[2]), -0.3, 5.07, 'brick');
  X = face(fr(w[2], w[3]), -0.3, 5.07, 'brick'); opening(b, X, 1.4, 2.7, 2.35, 1.75, {...pane, colsAt: [1.65]}); HEAD(b, X, 0.05, 2.85, 4.6, 0.2, 0.2); PLINTH(b, X, 2.5);
  capUp(b, [...w, A_END], 5.07, 'slate');
  for (const y of [5.35, 5.6, 5.95]) ledgeStrip(b, X.f, 1.5, y, 2.95, 0.04, 0.04, 'green', -0.1); for (let t = 0.1; t < 3; t += 0.2) ledgeStrip(b, X.f, t, 5.07, 0.025, 0.88, 0.025, 'green', -0.09);
  // middle section
  const ga = at(3, 2.72), gb = at(4, 1.05), gd = at(6, 3.5);
  X = face(fr(S2, ga), -0.3, 4.3, 'brick');
  opening(b, X, 2.3, 2.35, 3.2, 1.75, {...pane, colsAt: [0.5, 2.6]}); door(b, X, 4.6, 1.6); stairs(b, X, 6.38, 1.55, 3.95); door(b, X, 8.25, 1.55); HEAD(b, X, 0.4, X.len, 4.1); PLINTH(b, X, 2.2, [[4.05, 8.79]]);
  X = face(fr(ga, gb), -0.3, 4.3, 'brick');
  opening(b, X, 1.75, 2.3, 3, 1.75, {...pane, colsAt: [0.75, 2.45]}); HEAD(b, X, 0, 3.4, 4.1); HEAD(b, X, 4.15, X.len, 4.1); slab(b, X.f, 4.0, 1.2, 0.09, 3.1, 0.09, 'concrete');
  faceRetailBay(b, X, 4.45, 7.42, [1.75, 4.0], {...kringloop, pavementM: 1.2, door: false}); PLINTH(b, X, 2.1, [[4.2, 7.49]]); name(X, 'kringloop', 5.94, 3.25, 2.3); slab(b, X.f, 5.94, 1.0, 3.05, 0.74, 0.06, 'sandstone');
  X = face(fr(gb, J), -0.3, 4.3, 'brick');
  door(b, X, 0.62, 1.35, 0.9, 'pink'); stairs(b, X, 2.47, 1.3, 3.95); faceRetailBay(b, X, 3.75, 8.65, [1.15, 3.95], {...kringloop, pavementM: 1}); HEAD(b, X, 0, 8.7, 4.1); name(X, 'kringloop', 5.6, 3.1, 2.5);
  // corner section
  X = face(fr(J, gd), -0.3, 3.35, 'brick');
  faceRetailBay(b, X, 0.2, 3.55, [1.05, 3.1], {...kringloop, pavementM: 0.75, door: false}); slab(b, X.f, 1.88, 0.4, 3.4, 0.62, 0.06, 'sandstone'); name(X, 'kringloop', 1.88, 2.4, 2.4);
  door(b, X, 4.1, 0.95, 0.85, 'pink', 2.1); stairs(b, X, 5.75, 0.9, 3.12); faceRetailBay(b, X, 7.05, 11.6, [0.7, 3.1], {front: 'hugo', paint: '#5b2e22', pavementM: 0.6, signs: {}}); HEAD(b, X, 0.1, X.len, 3.2, 0.22); name(X, 'koffie-bar-prut', 9.0, 2.35, 2.5);
  X = face(fr(gd, CORNER), -0.3, 3.35, 'brick');
  faceRetailBay(b, X, 0.8, 6.05, [0.45, 3.0], {front: 'hugo', paint: '#6b4a3a', pavementM: 0.35, signs: {}});
  slab(b, X.f, 7.0, 0, 0.85, 1.0, 0.05, 'sandstone');
  // the cafe's red awning
  const [t0, t1] = [0.35, 6.45]; addPolys(b, X.f, [{pts: [[t0, 3.05, 0.8], [t1, 3.05, 0.8], [t1, 3.4, 0.06], [t0, 3.4, 0.06]]}, {pts: [[t0, 2.86, 0.8], [t1, 2.86, 0.8], [t1, 3.05, 0.8], [t0, 3.05, 0.8]]}, {pts: [[t0, 3.4, 0.05], [t1, 3.4, 0.05], [t1, 3.04, 0.79], [t0, 3.04, 0.79]]},
    {pts: [[t1, 3.05, 0.8], [t1, 3.05, 0.06], [t1, 3.4, 0.06]]}, {pts: [[t0, 3.05, 0.06], [t0, 3.05, 0.8], [t0, 3.4, 0.06]]}], 'blue');
  name(X, 'marktzicht', 3.4, 2.88, 1.35, 0.81);
}

// ---- roofs and the courtyard side --------------------------------------------------------------------------------------------
function behind(b: BuildingTools) {
  const m: P2 = [-13.5, 11.4], k: P2 = [-12.5, 13.4], s: P2 = [9, 1.2], r: P2 = [10.12, 4.46], w2: P2 = [-23.57, 19.28], ja = at(3, 2.35), jb = at(4, 1.4), jc = at(6, 1.75);
  capUp(b, [V[0], A_END, m, k, w2], ROOF.a, 'slate'); capUp(b, [w2, k, [-10.76, 16.75], WEST], 14.3, 'slate'); capUp(b, [S2, ja, jb, J, s, m, A_END], ROOF.b, 'slate');
  capUp(b, [m, s, r, [-0.88, 10.03], [-6.48, 12.36], [-11.69, 14.98], k], 14, 'slate');
  const inner: P2[] = [[26.1, 5.9], [24.2, 1.7], [22.4, 2.6], [19, -3.5], s];
  capUp(b, [J, jc, CORNER, EAST, [25.53, 2.01], [26.99, 5.52], ...inner], ROOF.c, 'slate');
  capUp(b, [...inner.slice().reverse(), [24.3, 6.76], [18.26, 9.22], [16.51, 5.02], [20.3, 0.16], r], 13.3, 'slate');
  for (const [p, q, y0, y1] of [[A_END, m, ROOF.b, ROOF.a], [k, w2, 14.3, ROOF.a], [m, k, 14, ROOF.a], [s, m, 14, ROOF.b], [J, s, ROOF.c, ROOF.b], [s, r, 13.3, 14], ...inner.slice(1).map((q, i) => [inner[i], q, 13.3, ROOF.c])] as [P2, P2, number, number][]) wall(b, fr(p, q), y0, y1, 'brick');
  wall(b, fr(A_END, S2), 5.07, ROOF.b, 'brick');
  const back: [P2, number][] = [[EAST, ROOF.c], [[25.53, 2.01], ROOF.c], [[26.99, 5.52], ROOF.c], [[26.1, 5.9], 13.3], [[24.3, 6.76], 13.3], [[18.26, 9.22], 13.3], [[16.51, 5.02], 13.3], [[20.3, 0.16], 13.3], [r, 14], [[-0.88, 10.03], 14], [[-6.48, 12.36], 14], [[-11.69, 14.98], 14.3], [[-10.76, 16.75], 14.3], [WEST, 0]];
  for (let i = 0; i + 1 < back.length; i++) {
    const X = face(fr(back[i][0], back[i + 1][0]), -0.3, back[i][1], 'brick'), n = Math.floor(X.len / 2.6);
    if (X.len > 5) for (let f = 0; f < 4; f++) for (let j = 0; j < n; j++) opening(b, X, X.len / n * (j + 0.5), 1.4 + f * 3.05, j % 2 ? 0.95 : 1.4, j % 2 ? 2.1 : 1.6, {...pane, ...(j % 2 ? {} : {cols: 2})});
  }
}

export function buildHugoDeGroot68(b: BuildingTools, decal: Decal) { resetFaces(); upper(b); ground(b, decal); behind(b); flushFaces(b); }
