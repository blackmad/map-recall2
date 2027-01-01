/**
 * What the plastered town houses of about 1870 to 1890 add to amsterdam-1870-row.ts: a stone balcony with turned balusters on two carved
 * brackets, a plastered front that leaves panels of brick round its windows, blocks of plaster with deep joints, moulded window frames,
 * a cornice that steps forward over the middle, and a ground storey of tall windows and doors under shallow arches. Each is a piece laid
 * on the finished front; a house names the ones it has.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archRing, blockBody, brickFront, downpipe, hip, holeRing, mansard, Pen, rect, reveal, type Col, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import type {Floor} from './clercq-84-builder';
import {ground, type Ground} from './clercq-95-builder';
import {STONE, TRIM} from './amsterdam-1910-row';
import type {Piece} from './amsterdam-1870-row';

/** The walls of a plastered house: trim and wall are one coat of paint, its window frames dark. */
export const PLASTER: Look = {wall: TRIM, arch: TRIM, frame: 'frame', sash: 'frame', sill: STONE, iron: 'dark', trim: TRIM, roof: 'slate', glass: 'glass'};

/** A turned baluster of five sides: foot, belly, neck, head. */
function baluster(p: Pen, t: number, o: number, y0: number, y1: number, r: number, c: Col) {
  const h = y1 - y0, ring = [[0, r * 0.75], [0.12, r * 0.45], [0.36, r], [0.72, r * 0.42], [0.9, r * 0.8], [1, r * 0.8]].map(([f, s]) => new T.Vector2(s, y0 + f * h));
  p.put(new T.LatheGeometry(ring, 5).translate(t, 0, o), c);
}
/** A run of balusters between two rails. */
const balusters = (p: Pen, t0: number, t1: number, o: number, y0: number, y1: number, c: Col) => { const n = Math.max(1, Math.round((t1 - t0) / 0.19)); for (let i = 0; i < n; i++) baluster(p, t0 + (t1 - t0) * (i + 0.5) / n, o, y0, y1, 0.062, c); };
/** A carved bracket: a scroll that swells under the slab, thins to a drop, with a raised leaf on its face. */
export const scroll = (p: Pen, t: number, y: number, h: number, out: number, w = 0.26, c: Col = TRIM) => {
  p.run([[0, y - h], [0.07, y - h], [0.12, y - h * 0.86], [0.1, y - h * 0.62], [0.2, y - h * 0.5], [out * 0.55, y - h * 0.4], [out * 0.86, y - h * 0.26], [out, y - 0.08], [out, y], [0, y]], t - w / 2, t + w / 2, c);
  p.run([[0, y - h * 0.94], [0.13, y - h * 0.94], [0.17, y - h * 0.82], [0.15, y - h * 0.66], [0.26, y - h * 0.5], [0, y - h * 0.5]], t - w * 0.28, t + w * 0.28, c);
  p.box(t - w / 2 - 0.05, t + w / 2 + 0.05, y - 0.07, y, 0, out + 0.05, c);
};
/** The stone balcony before a tall window: its floor at `y`, `h` to the top of the rail. */
export const stoneBalcony = (t: number, w: number, y: number, h = 0.72, out = 0.72): Piece => p => {
  const a = t - w / 2, z = t + w / 2, post = 0.24;
  p.run([[0, y - 0.28], [out - 0.1, y - 0.28], [out - 0.04, y - 0.2], [out + 0.04, y - 0.14], [out + 0.08, y - 0.1], [out + 0.08, y], [0, y]], a - 0.06, z + 0.06, TRIM);
  for (const s of [a + 0.36, z - 0.36]) scroll(p, s, y - 0.28, 0.84, out - 0.14);
  const lo = y + 0.12, hi = y + h - 0.12;
  p.box(a + post, z - post, y, lo, out - 0.16, out, TRIM);
  for (const s of [a, z - post]) { p.box(s, s + post, y, hi, out - 0.2, out + 0.02, TRIM); p.box(s + 0.05, s + post - 0.05, y + 0.14, hi - 0.06, out, out + 0.04, TRIM); }
  p.box(a - 0.03, z + 0.03, hi, y + h, out - 0.23, out + 0.05, TRIM);
  balusters(p, a + post + 0.04, z - post - 0.04, out - 0.09, lo, hi, TRIM);
  for (const s of [a, z - 0.14]) { p.box(s, s + 0.14, y, lo, 0, out - 0.2, TRIM); p.box(s, s + 0.14, hi, y + h, 0, out - 0.22, TRIM); for (const o of [0.12, 0.34]) baluster(p, s + 0.07, o, lo, hi, 0.062, TRIM); }
};

/** An opening a piece has to leave free. */
export type Gap = [t: number, w: number, y0: number, y1: number];
/** A panel of brick let into the plaster, cut out round its windows. */
export const brickPanel = (t0: number, t1: number, y0: number, y1: number, gaps: Gap[], c: Col = 'brick'): Piece => p => p.slab(rect(t0, t1, y0, y1), 0, 0.025, c, gaps.map(([t, w, a, z]) => rect(t - w / 2 - 0.01, t + w / 2 + 0.01, a - 0.01, z + 0.01)));
/** Plaster drawn as courses of blocks with deep joints, open round doors and windows. */
export const blocks = (t0: number, t1: number, y0: number, y1: number, gaps: Gap[] = [], step = 0.44, c: Col = TRIM, out = 0.06): Piece => p => {
  const n = Math.max(1, Math.round((y1 - y0) / step)), d = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const a = y0 + i * d + 0.035, z = y0 + (i + 1) * d - 0.035; let at = t0;
    for (const [t, w] of [...gaps.filter(g => g[2] < z && g[3] > a).sort((p, q) => p[0] - q[0]), [t1 + 0.5, 1] as const]) { const e = Math.min(t1, t - w / 2); if (e - at > 0.06) p.box(at, e, a, z, 0, out, c); at = Math.max(at, t + w / 2); } }
};
/** A moulded frame round a square window: ears at its head, a keystone, a sill on two small brackets. `lid` a straight or a pointed hood over it. */
export const framed = (ts: number[], w: number, S: {sill: number; head: number}, o: {lid?: 'flat' | 'point' | 'bow'; key?: boolean; sill?: boolean; apron?: boolean} = {}): Piece => p => { for (const t of ts) {
  const a = t - w / 2, z = t + w / 2, y = S.head;
  for (const s of [a - 0.2, z]) p.box(s, s + 0.2, S.sill, y - 0.1, 0, 0.07, TRIM);
  p.box(a - 0.27, z + 0.27, y - 0.1, y - 0.005, 0, 0.08, TRIM); p.box(a - 0.27, z + 0.27, y - 0.005, y + 0.2, 0, 0.08, TRIM);
  if (o.key !== false) p.box(t - 0.1, t + 0.1, y - 0.005, y + 0.27, 0, 0.13, TRIM);
  if (o.sill !== false) { p.box(a - 0.27, z + 0.27, S.sill - 0.12, S.sill, 0, 0.17, STONE); for (const s of [a - 0.2, z]) p.box(s, s + 0.2, S.sill - 0.3, S.sill - 0.12, 0, 0.11, TRIM); }
  if (o.apron) p.box(a + 0.08, z - 0.08, S.sill - 0.36, S.sill - 0.16, 0, 0.04, TRIM);
  if (o.lid) { const l = a - 0.36, r = z + 0.36, b = y + 0.34; for (const s of [a - 0.18, z + 0.18]) scroll(p, s, b, 0.34, 0.2, 0.14); p.box(l, r, b, b + 0.12, 0, 0.3, TRIM);
    const arc: Pt[] = o.lid === 'point' ? [[l, b + 0.12], [r, b + 0.12], [t, b + 0.46]] : [[l, b + 0.12], [r, b + 0.12], ...[0.8, 0.5, 0.2].map((f): Pt => [l + (r - l) * f, b + 0.12 + 0.34 * Math.sin(Math.PI * f)])];
    if (o.lid !== 'flat') p.slab(arc, 0, 0.26, TRIM); }
} };
/** The white cornice in its parts: `mid` steps forward over the middle of the house, `at` the pairs of carved brackets under it. */
export const crown = (e: number, h: number, o: {mid?: Pt; at?: number[]; teeth?: number; over?: Pt} = {}): Piece => (p, W) => {
  const [l, r] = o.over ?? [0, 0], strip = (a: number, z: number, d: number, up: number) => {
    p.box(a, z, e - h, e - 0.34, 0, 0.07 + d, TRIM); p.run([[0, e - h - 0.06], [0.1 + d, e - h - 0.06], [0.17 + d, e - h + 0.08], [0, e - h + 0.08]], a, z, TRIM);
    p.run([[0, e - 0.4], [0.3 + d, e - 0.36], [0.4 + d, e - 0.24], [0.52 + d, e - 0.16], [0.56 + d, e + up], [0, e + up]], a, z, TRIM); };
  strip(-l, W + r, 0, 0.03);
  if (o.mid) strip(o.mid[0], o.mid[1], 0.12, 0.09);
  for (const t of o.at ?? []) scroll(p, t, e - 0.38, Math.min(0.72, h - 0.42), 0.42, 0.18);
  if (o.teeth) { const n = Math.round(W / o.teeth); for (let i = 0; i < n; i++) { const t = W * (i + 0.5) / n; p.box(t - 0.06, t + 0.06, e - 0.56, e - 0.38, 0, 0.26, TRIM); } }
};
/** A white dormer over the cornice with the hoist beam in its top: pointed, bowed, flat, or a scrolled one of plaster. */
export const hoistDormer = (t: number, w: number, y0: number, y1: number, top: 'point' | 'bow' | 'flat' | 'scroll' = 'point', beam = true): Piece => p => {
  const a = t - w / 2, z = t + w / 2, o = 0.04, g = Math.min(w - 0.46, 1.05), rise = top === 'flat' ? 0.1 : 0.28, glass = rect(t - g / 2, t + g / 2, y0 + 0.16, y1 - 0.18);
  p.slab(rect(a, z, y0, y1), o - 0.12, o, TRIM, [glass]); p.face(rect(t - g / 2 - 0.02, t + g / 2 + 0.02, y0 + 0.14, y1 - 0.16), [], o - 0.09, 'glass');
  p.slab(glass, o - 0.09, o - 0.03, 'frame', [rect(t - g / 2 + 0.07, t - 0.03, y0 + 0.24, y1 - 0.25), rect(t + 0.03, t + g / 2 - 0.07, y0 + 0.24, y1 - 0.25)]);
  for (const x of [a, z - 0.06]) p.box(x, x + 0.06, y0 - 0.4, y1, -1.9, o - 0.12, TRIM);
  const line: Pt[] = top === 'point' ? [[a - 0.16, y1], [z + 0.16, y1], [t, y1 + rise]] : top === 'flat' ? rect(a - 0.16, z + 0.16, y1, y1 + rise) : [[a - 0.16, y1], [z + 0.16, y1], ...[0.85, 0.65, 0.35, 0.15].map((f): Pt => [a - 0.16 + (w + 0.32) * f, y1 + rise * Math.sin(Math.PI * f)])];
  p.slab(line, -1.9, o + 0.16, TRIM);
  if (top === 'scroll') for (const s of [-1, 1]) { const x = s < 0 ? a : z, q: Pt[] = [[x, y0], [x + s * 0.48, y0], [x + s * 0.44, y0 + 0.22], [x + s * 0.2, y0 + 0.4], [x + s * 0.12, y1 - 0.35], [x, y1 - 0.2]]; p.slab(s > 0 ? q : [...q].reverse(), o - 0.14, o, TRIM); }
  if (beam) p.box(t - 0.07, t + 0.07, y1 + rise - 0.24, y1 + rise - 0.06, 0, 0.95, TRIM);
};

/** A tall window as these houses have it: thin frames round large panes, a transom under the top light, two casements below it. Adds its hole. */
export function tallWindow(p: Pen, holes: Pt[][], k: Look, {t, w, sill, head, rise = 0}: {t: number; w: number; sill: number; head: number; rise?: number}) {
  const D = 0.09, a = t - w / 2, z = t + w / 2, tr = head - (head - sill) * 0.29;
  const edge = (i: number): Pt[] => rise ? holeRing({t, w: w - i * 2, sill: sill + i, spring: head, crown: head + rise - i}) : rect(a + i, z - i, sill + i, head - i);
  holes.push(edge(0)); p.slab(edge(0), -D - 0.07, -D, k.frame, [edge(0.055)], {rim: false}); p.face(edge(0.045), [], -D - 0.05, k.glass);
  p.box(a + 0.05, z - 0.05, tr - 0.035, tr + 0.035, -D - 0.06, -D + 0.015, k.frame);
  if (head - sill > 1.4) p.box(t - 0.028, t + 0.028, sill + 0.05, tr - 0.035, -D - 0.06, -D, k.frame);
  p.box(a - 0.06, z + 0.06, sill - 0.13, sill, -D, 0.07, k.sill);
}

/* The ground storey. Its openings are drawn here, not by the row kit, for their own frames, heights and arches. */
export interface Low {t: number; w?: number; y0?: number; y1?: number; /** how far its arch rises, 0 for a square one */ rise?: number; /** a door of this colour */ leaf?: Col; /** no white band round it */ plain?: boolean; k?: Look; /** the steps up to its door lie within the opening, not before it */ inside?: boolean}
/** Windows and doors under shallow arches: hand `open` on as the ground storey's `open`, `draw` as one of the pieces. */
export function lowOpenings(list: Low[], k: Look = PLASTER, wall: Col = k.wall): {open: Pt[][]; draw: Piece; gaps: Gap[]} {
  const open: Pt[][] = [], gaps = list.map(({t, w = 1.15, y0 = 2.0, y1 = 4.5}): Gap => [t, w + 0.36, y0 - 0.14, y1 + 0.3]);
  return {open, gaps, draw: p => { for (const {t, w = 1.15, y0 = 2.0, y1 = 4.5, rise = 0.17, leaf, plain, inside, k: own = k} of list) {
    const a = t - w / 2, z = t + w / 2, spring = y1 - rise, tr = y0 + (y1 - y0) * 0.76;
    if (leaf) { const light = (in_: number): Pt[] => rise ? holeRing({t, w: w - in_ * 2, sill: tr + 0.06 + in_, spring, crown: y1 - in_}) : rect(a + in_, z - in_, tr + 0.06 + in_, y1 - in_);
      p.slab(light(0), -0.22, -0.12, own.frame, [light(0.07)], {rim: false}); p.face(light(0.05), [], -0.19, own.glass); // one pane over the door, to its arch
      open.push([[a, 0], [z, 0], ...light(0).slice(2)]);
      p.slab(rect(a, z, y0, tr), -0.24, -0.12, own.frame, [rect(a + 0.07, z - 0.07, y0 + 0.02, tr - 0.06)], {rim: false}); p.face(rect(a + 0.06, z - 0.06, y0, tr - 0.05), [], -0.2, leaf);
      const m = (y0 + tr) / 2; for (const [u, v] of [[y0 + 0.22, m - 0.12], [m + 0.05, tr - 0.22]]) for (const s of w > 0.95 ? [[a + 0.16, t - 0.06], [t + 0.06, z - 0.16]] : [[a + 0.16, z - 0.16]]) p.slab(rect(s[0], s[1], u, v), -0.2, -0.165, leaf, [rect(s[0] + 0.07, s[1] - 0.07, u + 0.07, v - 0.07)]);
      p.box(a, z, tr - 0.06, tr + 0.06, -0.24, -0.06, TRIM); const n = Math.max(1, Math.round(y0 / 0.2));
      if (inside) for (let i = 0; i < n; i++) p.box(a, z, y0 * i / n, y0 * (i + 1) / n, -0.24, -0.01 - 0.2 * i / n, STONE); else for (let y = y0; y > 0.05; y -= 0.2) p.box(a, z, 0, y, -0.24, 0.02 + (y0 - y) * 1.3, STONE);
    } else { tallWindow(p, open, own, {t, w, sill: y0, head: spring, rise}); }
    reveal(p, open[open.length - 1], 0.24, wall);
    if (plain) continue;
    const foot = leaf ? y0 : y0 + 0.001; for (const s of [a - 0.16, z]) p.box(s, s + 0.16, foot, spring, 0, 0.06, TRIM);
    if (rise) { archRing(p, {t, w, sill: y0, spring, crown: y1}, TRIM, {th: 0.17}); p.box(t - 0.09, t + 0.09, y1 - 0.01, y1 + 0.24, 0, 0.11, TRIM); } else p.box(a - 0.16, z + 0.16, y1, y1 + 0.17, 0, 0.06, TRIM);
  } }};
}
/** The body behind a street corner or an odd plot, on the outline itself: which of its sides are fronts, the back walls in brick. */
export const plotBody = (b: BuildingTools, ring: P2[], fronts: number[], slope: Slope, back: Col = 'brick') => { blockBody(b, ring, fronts, slope, back, 'copper'); };
/** A window bricked up behind its frame. */
export const blind = (ts: number[], w: number, y0: number, y1: number, c: Col, panel?: Col): Piece => p => { for (const t of ts) if (panel) p.box(t - w / 2, t + w / 2, y0, y1, 0, 0.03, panel); else p.slab(rect(t - w / 2 - 0.1, t + w / 2 + 0.1, y0 - 0.1, y1 + 0.1), 0, 0.05, c, [rect(t - w / 2, t + w / 2, y0, y1)]); };

/** The arch over a live shop front: a white band with a keystone, dark wood within it. */
export const archHead = (ts: Pt[], spring: number, crownAt: number): Piece => p => { for (const [t, w] of ts) { const a = t - w / 2, z = t + w / 2, h = crownAt - spring;
  p.slab([[a, spring], [z, spring], ...[0.85, 0.7, 0.5, 0.3, 0.15].map((f): Pt => [a + w * f, spring + h * (1 - (2 * f - 1) ** 2)])], 0, 0.012, 'frame');
  archRing(p, {t, w, sill: 0.5, spring, crown: crownAt}, TRIM, {th: 0.17}); p.box(t - 0.09, t + 0.09, crownAt - 0.01, crownAt + 0.24, 0, 0.11, TRIM); for (const s of [a - 0.16, z]) p.box(s, s + 0.16, 0.5, spring, 0, 0.06, TRIM); } };

/** A house front whose ground storey has openings of its own: square windows above, the roof's slope, hips where it turns a corner. */
export interface PlasterFront {k?: Look; S: Floor[]; /** the middles of its windows, their width, and the floors they stand on */ bays: {t: number; w: number; floors?: number[]}[]; foot: number; slope: Slope; low: Low[]; /** the wall of the ground storey */ wall?: Col; /** live shop fronts, exactly as wide as given */ shops?: Ground['shops']; street?: string; pieces: Piece; pipe?: number; ends?: Pt}
export function plasterFront(b: BuildingTools, a: P2, z: P2, o: PlasterFront) {
  const p = new Pen(b, {a, b: z}), W = Math.hypot(z[0] - a[0], z[1] - a[1]), k = o.k ?? PLASTER, wall = o.wall ?? k.wall, holes: Pt[][] = [], low = lowOpenings(o.low, k, wall), e = o.slope.eaves, [e0, e1] = o.ends ?? [0, 0];
  for (const c of o.bays) for (const [i, s] of o.S.entries()) if (!c.floors || c.floors.includes(i)) tallWindow(p, holes, k, {t: c.t, w: c.w, sill: s.sill, head: s.head});
  brickFront(p, k, rect(0, W, o.foot, e), holes);
  low.draw(p, W); o.pieces(p, W);
  ground(p, W, {open: low.open, wall, foot: o.foot, ...(o.shops ? {shops: o.shops, street: o.street, piers: true} : {})});
  p.box(0, W, e - 0.02, e + 0.05, -0.25, 0.02, k.arch); mansard(p, k, o.slope, [[e0, W - e1]]);
  if (e0) hip(p, k, o.slope, 0, e0);
  if (e1) hip(p, k, o.slope, W, W - e1);
  if (o.pipe !== undefined) downpipe(p, k, o.pipe, 0.3, e - 0.4);
}

/** Under houses whose yards lie lower than the street: a foundation on their outline, `depth` below the floor, closed underneath. */
export function footings(b: BuildingTools, ring: P2[], depth: number, c: Col = 'concrete') {
  for (const [i, a] of ring.entries()) { const z = ring[(i + 1) % ring.length]; new Pen(b, {a, b: z}).box(0, Math.hypot(z[0] - a[0], z[1] - a[1]), -depth, 0.02, -0.2, 0.2, c); }
  const floor = new T.ShapeGeometry(new T.Shape(ring.map(([x, z]) => new T.Vector2(x, z)))).toNonIndexed(); floor.deleteAttribute('uv');
  b.add(floor.applyMatrix4(new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, -depth, 0, 1, 0, 0, 0, 0, 0, 1)), c);
}
