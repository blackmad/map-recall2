import type {BuildingTools} from './cultural-builders';
import {disc, letters, poly, slab, type Frame} from './nearbar-kit';
import {dateTabletLayout, type DateTabletOptions} from '../../src/canalRecall/landmarks/dateTablet';
import type {Col, FR, OpenOpts} from './modern-front-kit';
import {drawShutters, longBand, type Front, type P2, type Shutters, type Win} from './hand-block-kit';
import {bellCrestOutline, gableWall, rollaagBand, type BellCrestSpec, type GableOpening} from './shell-gable-fit';

/**
 * Small helpers for hand-measured canal-house rows (monument lanes): the window kinds, the front frame, a bell gable with
 * its rim or rollagen, scroll blocks, a white pui, a dormer, stone stripes between openings. First written inside
 * herengracht-155-165's builder (lane mon-herengracht-155-165-20261211), lifted here for pass 2 of ensemble 25 (lane
 * mon-herengracht-pass2-20261212) so the next rows reuse them; that builder keeps its own copies, so its GLB is unchanged.
 * Colours are passed in: each builder keeps its own palette.
 */
export type Line = {A: P2; U: P2; N: P2; L: number};
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
/** a front frame from a to b (outward normal to the left of a->b seen from above, x east, z south) */
export const line = (a: P2, b: P2): Line => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), U = norm2(b[0] - a[0], b[1] - a[1]); return {A: a, U, N: [-U[1], U[0]], L}; };
/** the point `s` m along a line */
export const along = (F: Line, s: number): P2 => [F.A[0] + F.U[0] * s, F.A[1] + F.U[1] * s];
export const front = (tag: string, F: Line, bands: [number, Col][], wins: Win[], extra: Front['extra']): Front =>
  ({tag, a: F.A, b: along(F, F.L), n: F.N, ownEdge: true, segs: [{s: [0, F.L], bands, wins}], extra});
export const pair = (a: number, b: number): [number, number] => [a, b];
/** the frame `d` m out from the wall: neckGable's solids end on the frame's plane, and the shell's gable end stands there */
export const proud = (f: Frame, d = 0.05): Frame => ({...f, origin: [f.origin[0] + f.n[0] * d, f.origin[1] + f.n[1] * d]});

/** Sash bars as the flat photos show them: 3 cm bars, one thicker meeting rail, a slim edge (Kalkmarkt 1, Brouwersgracht 86). */
export const SLIM = {edge: 0.055, bar: 0.03, mid: 0.07} as const;
/** The bars as they were before 2026-12-25, for the rows whose photo shows 4 to 5 cm (Wittenburgergracht 5-71, Prins Hendrikkade 153-156). */
export const STOUT = {edge: 0.07, bar: 0.045, mid: undefined, stile: undefined} as const;
/**
 * The bars of a small-paned sash window by its panes, read off 239 flat street photos (2026-12-25). Three or more panes across: thin
 * bars in every house but the two rows of `STOUT`. Two across: the level bars are thin, but the upright between the two is 3 cm in one
 * house and 8 to 12 cm in the next, so it keeps 4.5 cm until its photo says otherwise (`stile`). Four big lights or fewer: unchanged.
 */
export const slimSash = (cols: number, rows: number): Partial<OpenOpts> => cols < 2 || rows < 2 || cols * rows < 6 ? {} : cols === 2 ? {...SLIM, stile: 0.045} : SLIM;
/** The openings of a row. A shop window is glass (its dark back read as a black hole; David, 2026-12-25), a door stays dark: draw its
 *  leaf with `doorLeaf` (quay-row-kit). */
export const windowKinds = (frame: Col, dark: Col, sash: Partial<OpenOpts> = {}) => ({
  // a window that states its own `bar` keeps it
  SASH: (cols = 2, rows = 2, more: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.045, frame, cols, rows, ...(more.bar === undefined ? slimSash(cols, rows) : {}), ...(sash.bar ? {stile: undefined} : {}), ...sash, ...more}),
  DOOR: (transom?: number): OpenOpts => ({depth: 0.22, edge: 0.08, bar: 0.06, frame, cols: 1, bars: transom === undefined ? [] : [transom], back: dark}),
  SHOP: (cols = 2, bars: number[] = [], f: Col = frame): OpenOpts => ({depth: 0.2, edge: 0.09, bar: 0.07, frame: f, cols, rows: 1, bars}),
});
/** a grid of openings: every column `cols` at every row `ys`; `head` a segmental head that rises `head` m */
export const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: number): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head: {spring: y[1] - head, segmental: true}} : {})})));

/** a window drawn on a gable solid's face (the solid's face `out` m before the wall plane): frame, dark light */
export function faceWindow(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, out: number, c: {frame: Col; dark: Col}, sh?: Shutters) {
  slab(b, F.f, s, y0, w + 0.16, h + 0.16, 0.05, c.frame, out);
  slab(b, F.f, s, y0 + 0.08, w, h, 0.1, c.dark, out);
  if (sh) drawShutters(b, F, s, w + 0.16, [y0, y0 + h + 0.16], {...sh, out: out + 0.05});
}
/** a ring of points round an axis, counter-clockwise from the foot */
function orderRing(pts: P2[], axis: number): P2[] {
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.slice().sort((p, q) => Math.atan2(p[1] - cy, p[0] - axis) - Math.atan2(q[1] - cy, q[0] - axis))
    .filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6);
}
/**
 * A bell gable solid `out` m proud of the wall (default 5 cm). With `rim`: a rim `rim` m wide in `rimCol` round it, the brick
 * field 7 cm prouder. With `rollaag`: rollagen over the outline (`rollaagBand`), `width` wide in its colour.
 */
export function bell(b: BuildingTools, F: FR, g: BellCrestSpec, col: Col, o: {openings?: GableOpening[]; rim?: number; rimCol?: Col; rimTop?: number; out?: number;
  rollaag?: {width: number; colour: Col; joints?: {pitch: number; colour: Col}}} = {}) {
  const openings = o.openings?.map(q => ({...q, back: null})), out = o.out ?? 0.05, outline = bellCrestOutline(g);
  if (!o.rim) gableWall(b, F.f, outline, 0.35, col, out, openings);
  else {
    gableWall(b, F.f, outline, 0.35, o.rimCol ?? col, out, openings);
    const r = o.rim, inner = bellCrestOutline({...g, half: g.half - r, neckHalf: g.neckHalf - r});
    const top = o.rimTop ?? Infinity, field = inner.filter(p => p[1] <= top + 1e-6);
    if (top < Infinity) field.push([g.axis + g.neckHalf - r, top], [g.axis - g.neckHalf + r, top]);
    gableWall(b, F.f, orderRing(field, g.axis), 0.3, col, out + 0.07, openings);
  }
  if (o.rollaag) rollaagBand(b, F.f, outline, {width: o.rollaag.width, colour: o.rollaag.colour, out, joints: o.rollaag.joints});
}
/** a scroll block at a gable foot: a block and a disc on its face */
export function footScroll(b: BuildingTools, F: FR, s: number, y: number, w: number, h: number, col: Col, out = 0.05) {
  slab(b, F.f, s, y, w, h, 0.3, col, out - 0.25);
  disc(b, F.f, s, y + h * 0.55, Math.min(w, h) * 0.32, 0.12, col, out + 0.05);
}
/** a pui: piers between the openings (each [centre, width]), the cornice over them */
export function puiFront(b: BuildingTools, F: FR, piers: [number, number][], top: number, col: Col, cornice = 0.35, pierTop = top) {
  for (const [s, w] of piers) slab(b, F.f, s, 0, w, pierTop, 0.19, col, 0);
  if (pierTop < top) longBand(b, F, 0, F.len, pierTop, pierTop + 0.2, 0.19, col);
  longBand(b, F, 0, F.len, top, top + cornice, 0.16, col);
}
/** a dormer on a roof slope: its body from `back` m behind the front to 10 cm before it, a gable cap, its light */
export function dormer(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, col: Col, c: {frame: Col; dark: Col}, back = 1.5) {
  slab(b, F.f, s, y0, w, h, back + 0.1, col, -back);
  poly(b, F.f, s, y0 + h, [[-w / 2 - 0.08, 0], [w / 2 + 0.08, 0], [0, Math.min(0.6, w * 0.4)]], back + 0.2, col, -back - 0.05);
  faceWindow(b, F, s, y0 + 0.2, w - 0.5, h - 0.45, 0.1, c);
}
/** a cornice: frieze `y0..y1` (6 cm proud) and a crown `y1..y1 + h` standing `proj` out */
export function cornice(b: BuildingTools, F: FR, y0: number, y1: number, h: number, proj: number, col: Col, t0 = 0, t1 = F.len) {
  longBand(b, F, t0, t1, y0, y1, 0.06, col);
  longBand(b, F, t0, t1, y1, y1 + h, proj, col);
}
/**
 * Stone stripes (speklagen) between the openings: each band `y0..y1` drawn 2 cm proud in the piers between the openings it
 * crosses, so it never covers a light.
 */
export function stripesBetween(b: BuildingTools, F: FR, bands: [number, number][], wins: Win[], col: Col, t0 = 0, t1 = F.len) {
  for (const [y0, y1] of bands) {
    const cut = wins.filter(w => w.y[0] < y1 && w.y[1] > y0).map(w => [w.s - w.w / 2 - 0.08, w.s + w.w / 2 + 0.08] as P2).sort((p, q) => p[0] - q[0]);
    let s = t0;
    for (const [c0, c1] of cut) { if (c0 - s > 0.05) longBand(b, F, s, Math.min(c0, t1), y0, y1, 0.04, col); s = Math.max(s, c1); }
    if (t1 - s > 0.05) longBand(b, F, s, t1, y0, y1, 0.04, col);
  }
}
/** the index of the ring an outline point (x, z) lies nearest to */
export function nearestRing(rings: number[][][], x: number, z: number): number {
  let best = 0, bd = Infinity;
  rings.forEach((r, i) => r.forEach((p, k) => {
    const q = r[(k + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L2)), d = Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz);
    if (d < bd) { bd = d; best = i; }
  }));
  return best;
}
/** a wall standing on one of the fronts (same outward normal, within 0.6 m of its plane) */
export const onFront = (lines: Line[]) => (w: {n: P2; cx: number; cz: number}) =>
  lines.some(F => w.n[0] * F.N[0] + w.n[1] * F.N[1] > 0.95 && Math.abs((w.cx - F.A[0]) * F.N[0] + (w.cz - F.A[1]) * F.N[1]) < 0.6);
/** the shell's gable ends over the fronts (surfaces high up lying on a front line): the roof slopes seen end on */
export const gableEndsOn = (lines: Line[], col: Col, minY = 5) => (s: {rings: number[][][]}) => {
  const r = s.rings[0];
  if (Math.min(...r.map(p => p[1])) < minY) return undefined;
  return lines.some(F => r.every(p => Math.abs((p[0] - F.A[0]) * F.N[0] + (p[2] - F.A[1]) * F.N[1]) < 0.3)) ? col : undefined;
};

/**
 * A date stone (`dateTabletLayout`, lane mon-geldersekade-20261212): the tablet `out` m proud of the wall (default 4 cm),
 * 6 cm deep, centred at `s` with its foot at `y`, the figures in `ink` 1.5 cm proud of its face.
 */
export function dateStone(b: BuildingTools, F: FR, s: number, y: number, o: DateTabletOptions & {colour: Col; ink: Col; out?: number}) {
  const L = dateTabletLayout(o), out = o.out ?? 0.04;
  poly(b, F.f, s, y, L.outline, 0.06, o.colour, out);
  letters(b, F.f, o.text, s, y + L.glyph.y0, out + 0.06, L.glyph.px, 0.015, o.ink, L.glyph.pxY);
}
