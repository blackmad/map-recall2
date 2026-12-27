/**
 * What the streets of about 1925 to 1940 add to the row kit of amsterdam-1910-row.ts: bays with white-framed lights on every side, stairs up
 * to a stone portico, tall glazed stairs, hipped tile roofs with box dormers and small three-cornered roof windows, French windows in white
 * frames, balconies between two houses, and a flat roof on a broad overhang. Pieces laid on the finished front, as in amsterdam-1870-row.ts.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archRing, blockBody, brickFront, Pen, railing, rect, sashWindow, type Col, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {length} from './clercq-95-builder';
import {BRICK, GREY, STONE, TRIM, WOOD} from './amsterdam-1910-row';
import type {Line, Piece} from './amsterdam-1870-row';

/** Lights from their sills and heads. */
export type Light = [sill: number, head: number];
/** A bay on any plan, [along, out] from the viewer's left: brick or white between its floors, each side filled with one white-framed light. */
export const bay = (b: BuildingTools, k: Look, pts: Pt[], lights: Light[], y0: number, y1: number, o: {/** a white lid of this height */ lid?: number; /** the stone foot's top */ base?: number; /** board or brick beside the glass (0.07) */ side?: number} = {}): Piece => main => {
  const l = length(main.f), u: P2 = [(main.f.b[0] - main.f.a[0]) / l, (main.f.b[1] - main.f.a[1]) / l], at = (t: number, d: number): P2 => [main.f.a[0] + u[0] * t - u[1] * d, main.f.a[1] + u[1] * t + u[0] * d];
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = new Pen(b, {a: at(...pts[i]), b: at(...pts[i + 1])}), W = length(p.f), holes: Pt[][] = [];
    if (W > 0.45) for (const [sill, head] of lights) sashWindow(p, holes, {...k, sill: TRIM}, {t: W / 2, w: W - 2 * (o.side ?? 0.07), sill, head, rise: 0});
    brickFront(p, k, rect(0, W, y0, y1), holes);
    if (o.base) p.box(0, W, y0, o.base, -0.05, 0.04, GREY);
    if (o.lid) p.box(-0.06, W + 0.06, y1 - o.lid, y1, -0.05, 0.1, TRIM);
  }
  for (const [y, up] of [[y1, true], ...(y0 > 0.3 ? [[y0, false]] : [])] as [number, boolean][]) for (let i = 1; i + 1 < pts.length; i++) {
    const q = [pts[0], pts[i], pts[i + 1]].map(([t, d]): [number, number, number] => [t, y, d]); main.tris(up ? q : [q[0], q[2], q[1]], o.lid ? TRIM : k.sill);
  }
};
/** Plans: canted sides, or two sides meeting in a point. */
export const canted = (t: number, w: number, d = 0.6, c = 0.5): Pt[] => [[t - w / 2, 0], [t - w / 2 + c, d], [t + w / 2 - c, d], [t + w / 2, 0]];
export const pointed = (t: number, w: number, d = 0.75): Pt[] => [[t - w / 2, 0], [t, d], [t + w / 2, 0]];

/** A deep white gutter under a tile roof; `spans` where gables break it. */
export const gutter = (e: number, spans?: Pt[]): Piece => (p, W) => { for (const [a, z] of spans ?? [[-0.05, W + 0.05] as Pt]) {
  p.box(a, z, e - 0.36, e - 0.3, 0, 0.16, TRIM); p.run([[0.05, e - 0.34], [0.4, e - 0.3], [0.52, e - 0.08], [0.55, e + 0.03], [0, e + 0.03]], a, z, TRIM);
} };
/** A box dormer standing back on the slope. */
export const boxDormer = (e: number, roof: number, lean: number, t: number, w: number, n: number, y0: number, y1: number): Piece => p => {
  const o = -lean * (y0 - e) / (roof - e) + 0.08, a = t - w / 2, z = t + w / 2, g = (w - 0.08 * (n + 1)) / n;
  p.slab(rect(a, z, y0, y1), o - 0.1, o, TRIM, Array.from({length: n}, (_, i) => rect(a + 0.08 + i * (g + 0.08), a + (i + 1) * (g + 0.08), y0 + 0.12, y1 - 0.12)));
  p.face(rect(a + 0.06, z - 0.06, y0 + 0.1, y1 - 0.1), [], o - 0.07, 'glass');
  p.box(a - 0.18, z + 0.18, y1, y1 + 0.14, -lean - 1, o + 0.2, TRIM);
  for (const x of [a, z - 0.05]) p.box(x, x + 0.05, y0 - 0.1, y1, -lean - 0.6, o - 0.1, TRIM);
};
/** Small three-cornered roof windows standing on the gutter. */
export const triangles = (e: number, ts: number[], w = 1.15, h = 1.05): Piece => p => { for (const t of ts) {
  const y = e + 0.22, ring = (d: number): Pt[] => [[t - w / 2 + d * 1.5, y + d], [t + w / 2 - d * 1.5, y + d], [t, y + h - d * 1.4]];
  p.slab(ring(0), -0.12, 0.02, TRIM, [ring(0.11)]); p.face(ring(0.08), [], -0.06, 'glass');
  const q = ring(-0.05); p.quad([q[0][0], q[0][1], 0.08], [q[2][0], q[2][1], 0.08], [q[2][0], q[2][1], -1.4], [q[0][0], q[0][1], -0.5], TRIM); p.quad([q[2][0], q[2][1], 0.08], [q[1][0], q[1][1], 0.08], [q[1][0], q[1][1], -0.5], [q[2][0], q[2][1], -1.4], TRIM);
} };
/** A house whose tile roof is hipped at one end or both: the body behind it, with that slope along its side. */
export const hipped = (o: Line & {deep: number}, left: boolean, right: boolean): Line => {
  const s = o.slope ?? {eaves: o.e, roof: o.e + 2.4, lean: 2.4}, k = o.k ?? BRICK, D = -o.deep;
  return {...o, slope: s, bare: true, ends: [left ? s.lean : 0, right ? s.lean : 0], more: Object.assign((p: Pen, W: number) => {
    o.more?.(p, W);
    const l = left ? s.lean : 0, r = W - (right ? s.lean : 0), E = left || right ? s.eaves : s.roof;
    p.quad([W, 0, D], [0, 0, D], [0, E, D], [W, E, D], k.wall); p.quad([l, s.roof, -s.lean], [r, s.roof, -s.lean], [r, s.roof, D], [l, s.roof, D], 'copper');
    p.quad([0, 0, D], [0, 0, 0], [0, s.eaves, 0], [0, s.eaves, D], k.wall); p.quad([W, 0, 0], [W, 0, D], [W, s.eaves, D], [W, s.eaves, 0], k.wall);
    p.quad([0, s.eaves, D], [0, s.eaves, 0], [l, s.roof, -s.lean], [l, s.roof, D], left ? k.roof : k.wall); p.quad([W, s.eaves, 0], [W, s.eaves, D], [r, s.roof, D], [r, s.roof, -s.lean], right ? k.roof : k.wall);
    if (left !== right || left) p.quad([W, E, D], [0, E, D], [l, s.roof, D], [r, s.roof, D], k.wall);
  }, {opens: o.more?.opens})};
};
/** Stairs along the wall up to a dark recess between stone posts under a flat lid, half of it: the other half is the neighbour's. `t` is the seam, `s` the side of it this house lies on. */
export const portico = (t: number, s: 1 | -1, y = 3.0, top = 6.35): Piece => p => {
  const box = (a: number, z: number, y0: number, y1: number, o0: number, o1: number, c: Col) => p.box(Math.min(t + s * a, t + s * z), Math.max(t + s * a, t + s * z), y0, y1, o0, o1, c);
  p.face(rect(Math.min(t, t + s * 0.62), Math.max(t, t + s * 0.62), y, top - 0.1), [], 0.03, 'green');
  box(0.62, 0.95, y - 0.4, top - 0.12, 0, 0.3, STONE); box(0, 1.3, top - 0.12, top + 0.14, 0, 0.55, 'green'); box(0, 1.1, y - 0.18, y, 0, 1.05, STONE); box(0, 1.0, 0.1, y - 0.18, 0, 0.95, GREY); box(0.1, 0.85, 0.15, 1.95, 0, 0.99, WOOD);
  for (let i = 0; i < 8; i++) box(1.1 + i * 0.25, 1.35 + i * 0.25, 0, y - 0.32 * (i + 1), 0, 1.0, i % 2 ? GREY : STONE);
  const q: Pt[] = [[t + s * 1.0, y + 0.85], [t + s * 1.0, y + 0.95], [t + s * 3.1, 1.35], [t + s * 3.1, 1.25]]; p.slab(s > 0 ? [...q].reverse() : q, 0.94, 1.0, 'green');
  for (const v of [1.05, 1.75, 2.45, 3.05]) box(v - 0.02, v + 0.02, y + 0.9 - (v - 1) * 0.76 - 0.9, y + 0.9 - (v - 1) * 0.76, 0.94, 0.98, 'green');
};
/** Stone ends to the window sills. */
export const ears = (ts: number[], ys: number[], w: number): Piece => p => { for (const y of ys) for (const t of ts) p.box(t - w / 2 - 0.3, t + w / 2 + 0.3, y - 0.14, y - 0.01, 0, 0.035, STONE); };
/** A pale attic band with dark openings. */
export const attic = (y0: number, y1: number, ts: number[], w = 1.35): Piece => (p, W) => { p.box(0, W, y0, y1, 0, 0.05, STONE); for (const t of ts) p.face(rect(t - w / 2, t + w / 2, y0 + 0.12, y1 - 0.02), [], 0.06, 'green'); };
/** Upright bars before a tall stair window. */
export const stairBars = (ts: number[], y0: number, y1: number, w: number): Piece => p => { for (const t of ts) { for (const s of [-1, 1]) p.box(t + s * w / 6 - 0.03, t + s * w / 6 + 0.03, y0, y1, -0.2, -0.03, TRIM); for (let y = y0 + 1.1; y < y1 - 0.5; y += 1.1) p.box(t - w / 2, t + w / 2, y - 0.025, y + 0.025, -0.2, -0.04, TRIM); } };
/** A white frame with a deep panel over French windows, and a railing before them. */
export const french = (ts: number[], ls: Light[], w: number, k: Look = BRICK): Piece => p => { for (const t of ts) for (const [y0, y1] of ls) {
  for (const s of [-1, 1]) p.box(t + s * (w / 2 + 0.08) - 0.08, t + s * (w / 2 + 0.08) + 0.08, y0, y1, 0, 0.12, TRIM);
  p.box(t - w / 2 - 0.16, t + w / 2 + 0.16, y1, y1 + 0.38, 0, 0.14, TRIM); p.box(t - w / 2 - 0.2, t + w / 2 + 0.2, y0 - 0.12, y0, 0, 0.3, STONE); railing(p, k, t - w / 2 - 0.15, t + w / 2 + 0.15, y0, 0.95, 0.28, 0.24);
} };
/** Round windows. */
export const rounds = (ts: number[], ys: number[], r = 0.42, sides = 14): Piece => p => { const ring = (t: number, y: number, q: number): Pt[] => Array.from({length: sides}, (_, i): Pt => [t + q * Math.cos(i * 2 * Math.PI / sides), y + q * Math.sin(i * 2 * Math.PI / sides)]);
  for (const t of ts) for (const y of ys) { p.slab(ring(t, y, r + 0.1), 0, 0.07, TRIM, [ring(t, y, r - 0.04)]); p.face(ring(t, y, r), [], 0.02, 'green'); p.box(t - 0.025, t + 0.025, y - r, y + r, 0.02, 0.05, TRIM); } };
/** The broad overhang of a flat roof. */
export const overhang = (e: number, out = 1.0): Piece => (p, W) => { p.run([[0, e - 0.42], [out - 0.15, e - 0.2], [out, e - 0.2], [out, e + 0.06], [-0.3, e + 0.06], [-0.3, e - 0.42]], 0, W, TRIM); };
/** Balconies set back between two houses: brick parapets as deep as the recess, a pier between the two. */
export const loggias = (k: Look, ys: Light[], out: number, mid: number): Piece => (p, W) => { for (const [y0, y1] of ys) { p.box(0.02, W - 0.02, y0, y1, 0, out, k.wall); p.box(0.02, W - 0.02, y0 - 0.16, y0, 0, out + 0.03, TRIM); p.box(0.02, W - 0.02, y1, y1 + 0.05, out - 0.14, out + 0.03, STONE); p.box(mid - 0.14, mid + 0.14, y1, y1 + 1.75, 0, 0.5, k.wall); } };
/** An arched stone or brick rim round a narrow door. */
export const doorArch = (t: number, w: number, y: number, c: Col = STONE): Piece => p => { archRing(p, {t, w: w + 0.06, sill: 0.2, spring: y, crown: y + w * 0.42}, c, {th: 0.2}); p.face([[t - w / 2, y], [t + w / 2, y], [t + w * 0.3, y + w * 0.32], [t, y + w * 0.42], [t - w * 0.3, y + w * 0.32]], [], 0.015, 'green'); };
/** A chequered band. */
export const checks = (t0: number, t1: number, y0: number, n: number, a: Col = 'gold', c: Col = 'green'): Piece => p => { const s = 0.2; p.face(rect(t0, t1, y0, y0 + n * s), [], 0.012, a); for (let i = 0; t0 + (i + 1) * s <= t1 + 1e-6; i++) for (let j = i % 2; j < n; j += 2) p.face(rect(t0 + i * s, t0 + (i + 1) * s, y0 + j * s, y0 + (j + 1) * s), [], 0.018, c); };
/** Another colour over a stretch of wall, cut out round the windows in it. */
export const panel = (t0: number, t1: number, y0: number, y1: number, c: Col, windows: [number, number][], l: Light | Light[], out = 0.05): Piece => p => { const ls = (Array.isArray(l[0]) ? l : [l]) as Light[]; p.slab(rect(t0, t1, y0, y1), 0, out, c, windows.flatMap(([t, w]) => ls.map(([a, z]) => rect(t - w / 2 - 0.01, t + w / 2 + 0.01, a - 0.14, z + 0.01)))); };
/** One body behind fronts that turn a street corner, given their feet from the viewer's left; each of those fronts is `bare`. */
export const cornerBody = (b: BuildingTools, chain: P2[], deep: number, slope: Slope, k: Look) => {
  const n = chain.length, dir = (p: P2, q: P2): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, back = (p: P2, u: P2): P2 => [p[0] + u[1] * deep, p[1] - u[0] * deep];
  const u = dir(chain[0], chain[1]), v = dir(chain[n - 2], chain[n - 1]), first = back(chain[0], u), last = back(chain[n - 1], v), c = u[0] * v[1] - u[1] * v[0], s = ((last[0] - first[0]) * v[1] - (last[1] - first[1]) * v[0]) / c;
  blockBody(b, [...chain, last, [first[0] + u[0] * s, first[1] + u[1] * s], first], Array.from({length: n - 1}, (_, i) => i), slope, k.wall, 'copper');
};
/** Cloth awnings: middles, width, the height of the front edge, how far it climbs to the wall and stands out. */
export const awnings = (ts: number[], w: number, y: number, c: Col, h = 0.7, out = 0.75): Piece => p => { for (const t of ts) {
  const a = t - w / 2, z = t + w / 2; p.quad([a, y, out], [z, y, out], [z, y + h, 0.02], [a, y + h, 0.02], c); p.quad([z, y, out], [a, y, out], [a, y + h, 0.01], [z, y + h, 0.01], c);
  p.tris([[a, y, 0.02], [a, y, out], [a, y + h, 0.02]], c); p.tris([[z, y, out], [z, y, 0.02], [z, y + h, 0.02]], c); p.box(a, z, y - 0.18, y, out - 0.03, out, c);
} };
