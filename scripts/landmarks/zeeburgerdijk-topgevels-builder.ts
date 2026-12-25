/**
 * Two corner blocks of 1913 on the south side of the Zeeburgerdijk, eight panden of one mirrored design: a front block with cut corners
 * and an ochre gable on each half, and behind it, on both side streets, a low link with a balcony and a wing with two brick gables. Each
 * half and each side is drawn once and mirrored; the second block is the first, 46 metres on.
 * Panden 0363100012: 114269, 113869, 121540, 093873 (east block); 093463, 131518, 066931, 082255 (west block).
 *
 * Fronts: a flat metre grid over city panoramas (CC BY 4.0). Plan and roof heights: BAG and 3DBAG. Court sides are plain.
 */
import type {BuildingTools} from './cultural-builders';
import {face, flushFaces, opening, resetFaces, slab, type Col, type Face, type P2} from './modern-front-kit';
import {archHead, each, frontFrame, light, paint, pitched, sunk, wallGable, box as rect, type Light} from './plain-front-kit';

type G = ReturnType<typeof frontFrame>['G'];
/** Front block: length, depth, eave, ridge, cut corner; wing: from the front line, to, depth, eave, ridge. */
const L = 33.05, D = 7.6, EAVE = 7.0, RIDGE = 11, CUT = 1, WING = [10.9, 24.2], WD = 6.9, WE = 7.1, WR = 10.7, LINK = 3.8, /** the roofs start behind the gables' glass */ SET = 0.32;
/** What stands in one wall; `m` mirrors places along it. */
type Item = {k: 'win'; t0: number; t1: number; y0: number; y1: number; n?: number} | {k: 'door'; t0: number; t1: number; n?: number} | {k: 'arch'; t0: number; t1: number};
const win = (t0: number, t1: number, y0: number, y1: number, n = 1): Item => ({k: 'win', t0, t1, y0, y1, n}), door = (t0: number, t1: number, n = 1): Item => ({k: 'door', t0, t1, n});

/** Sash windows with small panes above, red plank doors under a small-paned light, and the arched corner window. */
function put(b: BuildingTools, F: Face, items: Item[], at: (t: number) => number = t => t) {
  for (const i of items) {
    const p = at(i.t0), q = at(i.t1), t = (p + q) / 2, w = Math.abs(q - p), n = i.k === 'arch' ? 2 : i.n ?? 1;
    if (i.k === 'door') {
      opening(b, F, t, 0.68, w, 1.84, {depth: 0.16, frame: 'frame', edge: 0.08, cols: n, bar: 0.12, back: 'red'});
      opening(b, F, t, 2.6, w, 0.52, {depth: 0.1, frame: 'frame', edge: 0.07, cols: n * 3, bar: 0.035});
      continue;
    }
    const [y0, y1] = i.k === 'arch' ? [1.0, 3.0] : [i.y0, i.y1], h = y1 - y0, tall = h > 1.2, split = i.k === 'arch' ? 1.32 : h * 0.56;
    opening(b, F, t, y0, w, h, {depth: 0.13, frame: 'frame', edge: 0.08, cols: n, bar: 0.11, ...(tall ? {bars: [split]} : {}), sill: 'stone'});
    // the small panes of the upper sash
    const lw = w / n, lo = tall ? y0 + split + 0.04 : y0 + 0.08, hi = y1 - 0.08;
    for (let c = 0; c < n; c++) for (const f of [1 / 3, 2 / 3]) { const x = t - w / 2 + (c + f) * lw; paint(b, F, rect(x - 0.018, x + 0.018, lo, hi), 'frame', -0.09); }
    if (i.k === 'arch') archHead(b, F, t, w, y1, 0.5, 'brick');
    else paint(b, F, rect(t - w / 2 + 0.08, t + w / 2 - 0.08, (lo + hi) / 2 - 0.018, (lo + hi) / 2 + 0.018), 'frame', -0.085);
  }
}
/** A closed body on a ring of plan corners, with what stands in each of its walls. */
function mass(b: BuildingTools, g: G, ring: P2[], top: number, c: Col, inWall: (F: Face, i: number) => void) {
  resetFaces();
  const F = ring.map((p, i) => face(g.fr(p, ring[(i + 1) % ring.length]), 0, top, c));
  F.forEach(inWall); flushFaces(b);
  g.capDown(b, ring, 0, c); g.capUp(b, ring, top, 'slate');
  return F;
}
/** A cream box dormer on a roof slope: from, to, foot, top, and how far behind the wall it stands. */
function dormer(b: BuildingTools, g: G, t0: number, t1: number, y0: number, y1: number, v: number) {
  resetFaces();
  const ring: P2[] = [[t0, v], [t1, v], [t1, v + 1.9], [t0, v + 1.9]], f = ring.map((p, i) => face(g.fr(p, ring[(i + 1) % 4]), y0, y1, 'stone'))[0];
  light(b, f, {t: (t1 - t0) / 2, y: y0 + 0.14, w: t1 - t0 - 0.34, h: y1 - y0 - 0.36, cols: 2, bars: [(y1 - y0 - 0.36) / 2], bar: 0.05, depth: 0.08, edge: 0.06});
  flushFaces(b); g.capUp(b, ring, y1, 'slate'); g.capDown(b, ring, y0, 'stone');
  slab(b, f.f, (t1 - t0) / 2, y1 - 0.12, t1 - t0 + 0.24, 0.17, 0.12, 'stone', -0.04);
}
const gutter = (b: BuildingTools, g: G, p: P2, q: P2, y: number) => { const f = g.fr(p, q); slab(b, f.f, f.len / 2, y - 0.2, f.len, 0.22, 0.34, 'stone', -0.04); };

/** Half of the front, places from the cut corner. */
const FRONT: Item[] = [win(1.4, 2.4, 4.3, 6.2), win(3.1, 4.5, 5.35, 6.2, 2), win(5.2, 6.6, 5.35, 6.2, 2), win(8.2, 9.8, 4.3, 6.2, 2), win(11, 12.8, 4.3, 6.2, 2), win(13.9, 15.3, 5.35, 6.2, 2),
  {k: 'arch', t0: 1.15, t1: 3.3}, door(3.85, 4.75), door(4.95, 5.85), win(6.0, 6.8, 1.25, 3.1), win(8.2, 9.8, 1.25, 3.1, 2), win(11, 12.8, 1.25, 3.1, 2), door(13.7, 15.5, 2)];
/** The front block's side wall and a wing's street wall, places from the south. */
const SIDE: Item[] = [win(1.35, 3.1, 4.1, 5.9, 2), win(1.3, 3.05, 1.3, 3.05, 2), {k: 'arch', t0: 3.75, t1: 5.8}];
const STREET: Item[] = [win(1.05, 2.85, 4.25, 6.0, 2), win(4.9, 5.85, 4.25, 6.0), win(6.5, 7.45, 4.25, 6.0), win(10.1, 11.95, 4.0, 5.75, 2), door(0.1, 1.65, 2), win(2.55, 3.5, 1.5, 3.25), win(4.4, 5.35, 1.5, 3.25), door(5.8, 6.55), win(7.0, 7.85, 1.5, 3.25), win(9.4, 10.4, 1.15, 2.95), door(11.35, 13.0, 2)];

/** The link and the wing along one side street, in that street's own frame; `at` mirrors the west side. */
function side(b: BuildingTools, g: G, at: (t: number) => number) {
  const u = (p: number, q: number): [number, number] => [Math.min(at(p), at(q)), Math.max(at(p), at(q))], W = WING[1] - WING[0], [w0, w1] = u(0, W), ring = (a: number, c: number, d: number): P2[] => [[a, 0], [c, 0], [c, d], [a, d]];
  mass(b, g, ring(w0, w1, WD), WE, 'brick', (F, i) => { if (i === 0) put(b, F, STREET, t => at(t) - w0); if (i === 2) each([2, 4.6, 8.6, 11.2], [0.95, 4.2], {w: 1.3, h: 1.5, cols: 2}).forEach(l => light(b, F, l)); });
  pitched(b, g, [w0, w1, SET, WD], WE, {kind: 'pitched', ridge: WR, c: 'copper', over: 0.05}, 'brick');
  for (const [p, q, y] of [[0.05, 4.25, 7.35], [9.0, 13.25, 7.15]]) { const [t0, t1] = u(p, q); wallGable(b, g, {t0, t1, y0: WE, eave: 7.95, apex: 10.15, back: 3.3, wall: 'brick', roof: 'copper', boards: 'stone', lights: [{t: (t1 - t0) / 2, y, w: 0.82, h: 1.12, cols: 2, bars: [0.56], edge: 0.07, bar: 0.05}]}); }
  const [m0, m1] = u(4.45, 8.8); gutter(b, g, [m0, 0], [m1, 0], WE + 0.05);
  const [d0, d1] = u(5.35, 6.8); dormer(b, g, d0, d1, 7.18, 8.45, 0.03);
  const [k0, k1] = u(W + 0.03, WING[1] - D - 0.03);
  const F = mass(b, g, ring(k0, k1, LINK), 4.0, 'brick', (f, i) => { if (i === 0) put(b, f, [door(0.55, 2.05, 2)], t => at(t + W + 0.03) - k0); })[0], n = 16;
  slab(b, F.f, F.len / 2, 4.0, F.len, 0.09, 0.08, 'stone', -0.1); slab(b, F.f, F.len / 2, 4.84, F.len, 0.08, 0.08, 'stone', -0.1);
  for (let i = 0; i < n; i++) slab(b, F.f, (i + 0.5) * F.len / n, 4.09, 0.09, 0.75, 0.05, 'stone', -0.06);
}

function block(tools: BuildingTools, east: P2, west: P2) {
  const b = sunk(tools, 0.62), g = frontFrame(east, west).G, both = (t: number) => [t, L - t];
  const ring: P2[] = [[CUT, 0], [L - CUT, 0], [L, CUT], [L, D], [0, D], [0, CUT]];
  mass(b, g, ring, EAVE, 'brick', (F, i) => {
    if (i === 0) for (const m of [false, true]) put(b, F, FRONT, t => (m ? L - t : t) - CUT);
    if (i === 1 || i === 5) put(b, F, [door(0.27, 1.14), win(0.3, 1.11, 4.3, 5.75)]);
    if (i === 2) put(b, F, SIDE, t => F.len - t);
    if (i === 4) put(b, F, SIDE);
    if (i === 3) each([6.2, 9.6, 13, 16.5, 20, 23.4, 26.8], [0.95, 4.2], {w: 1.4, h: 1.5, cols: 2}).forEach(l => light(b, F, l));
  });
  pitched(b, g, [0, L, SET, D], EAVE, {kind: 'pitched', ridge: RIDGE, c: 'copper', hipL: 4, hipR: 4, over: 0.05}, 'brick');
  const gables = [[7.25, 13.15], [L - 13.15, L - 7.25]];
  for (const [t0, t1] of gables) wallGable(b, g, {t0, t1, y0: EAVE, eave: 7.45, apex: 10.55, back: 3.6, wall: 'pink', roof: 'copper', boards: 'stone', lights: [2.35, 3.55].map((t): Light => ({t, y: 7.6, w: 0.95, h: 1.1, cols: 2, bars: [0.6], edge: 0.07, bar: 0.05}))});
  for (const [p, q] of [[CUT, 7.05], [13.35, L - 13.35], [L - 7.05, L - CUT]]) gutter(b, g, [p, 0], [q, 0], EAVE + 0.06);
  for (const i of [1, 2, 4, 5]) gutter(b, g, ring[i], ring[(i + 1) % 6], EAVE + 0.06);
  for (const t of both(4.1)) dormer(b, g, t - 0.72, t + 0.72, 7.5, 8.85, 0.42);
  slab(b, g.fr([0, 0], [L, 0]).f, L / 2, 3.75, 1.1, 1.2, 0.06, 'stone');
  const e = frontFrame(g.A(0, WING[1]), g.A(0, 0)).G, w = frontFrame(g.A(L, 0), g.A(L, WING[1])).G, flip = (t: number) => WING[1] - t;
  side(b, e, t => t); side(b, w, flip);
  const dt = [WING[1] - D + 2.95, WING[1] - D + 4.35];
  dormer(b, e, dt[0], dt[1], 7.12, 8.25, 0.03); dormer(b, w, flip(dt[1]), flip(dt[0]), 7.12, 8.25, 0.03);
}

export function buildZeeburgerdijkTopgevels(b: BuildingTools) {
  block(b, [6.64, -5.77], [-26.42, -5.42]);
  block(b, [52.63, -6.27], [19.56, -5.9]);
}
