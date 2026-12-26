import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {geom, strut, type Col, type FR} from './modern-front-kit';
import {put, slab, poly, disc, type Pt} from './monument-front-kit';
import {lettering} from './stroke-lettering';
import footprints from './bloemenmarkt-stalls-footprints.json';

/**
 * Bloemenmarkt, Singel 600-630: the sixteen stalls of the floating flower market, one per BAG ligplaats (water plot) between the Koningsplein and
 * the Vijzelstraat. Glasshouses on barges: open shops full of bulbs and flowers on the street, and on the canal the glass gables. Most owners hung
 * a life-size photograph of a flower stall behind that glass, others have plain sheets, foil or blue panels, so every stall has its own canal side.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0), stall by stall:
 * canal side TMX7316010203-000354_pano_0001_000206 to _000224 (2017) and TMX7316010203-001975_pano_0000_001345 to _001366 (2021), from a boat;
 * street side b_20250120_0926_Track02_Sphere_00217 to _00262 (2025), all open. Roof bays (3.2 to 3.7 m) and the flat roofs of 608, 616, 622 and 628
 * from the PDOK aerial photograph (CC BY 4.0). Wall 2.75 m, gable rise 0.75 m.
 * Guessed: how the goods stand inside each shop; only the kinds of goods and the shelves along the walls are read.
 */
const WALL = 2.75, RISE = 0.75, LAND = 3.2, BACK = 6.6;
const WHITE: Col = 'white', FRAME: Col = 'brick', GLAZING: Col = 'canopyGlass', SHEET: Col = 'brick', STEEL: Col = 'slate', HULL: Col = 'greyBrick', FLOOR: Col = 'concrete', CREAM: Col = 'stone', LEAF: Col = 'green', LIGHT_LEAF: Col = 'copper',
  WOOD: Col = 'bronze', ORANGE: Col = 'ochre', INK: Col = 'paintBlack';
const BLOOMS: Col[] = ['red', 'gold', 'pink', ORANGE, CREAM, 'pink', 'red', LIGHT_LEAF];
const PACKS: Col[] = ['red', 'gold', LEAF, CREAM, ORANGE, 'pink', LIGHT_LEAF, 'red', 'gold', CREAM, 'blue'];

/** `print`: a photograph of a stall behind the glass; `sheet`: milky plastic; `cream`: painted panels; `foil`: silver sheets between dark rails;
 *  `blue`: blue panels with a pale band. 600 and 630 have real shop windows in dark frames, drawn like the photographs. */
type Canal = 'print' | 'sheet' | 'cream' | 'foil' | 'blue';
type Stall = {
  canal: Canal; /** what the photograph shows most of */ show?: 'plants' | 'bulbs'; bars?: Col; hull?: Col; /** colour between the goods of the photograph */ backing?: Col; /** hull painted with flowers */ mural?: boolean;
  /** flat roof over the glasshouse, with the gables only over the pavement */ flat?: boolean;
  fascia: Col; text?: string; ink?: Col; awning?: [Col, Col?]; /** what stands over the street front in place of the gables */ top?: 'board' | 'gables';
  trimLeft?: number; endLeft?: boolean; endRight?: boolean;
};
const STALLS: Record<string, Stall> = {
  'Singel 600': {canal: 'print', show: 'bulbs', backing: STEEL, bars: STEEL, fascia: INK, text: 'AMSTERDAM BULBS', ink: 'white', endLeft: true, endRight: true},
  // the triangular plot round the tree at the Koningsplein end: the stall stands east of the trunk
  'Singel 602': {trimLeft: 2.5, canal: 'blue', hull: WOOD, fascia: LEAF, text: 'FLOWER MARKET', awning: ['red', CREAM], endLeft: true},
  'Singel 604': {canal: 'print', show: 'plants', fascia: STEEL},
  'Singel 606': {canal: 'print', show: 'bulbs', fascia: 'blue'},
  'Singel 608': {canal: 'foil', bars: STEEL, flat: true, fascia: CREAM, text: 'FLOWERBULBS', ink: ORANGE, endRight: true},
  'Singel 610': {canal: 'sheet', fascia: 'gold', endLeft: true},
  'Singel 612': {canal: 'print', show: 'bulbs', fascia: STEEL, awning: ['blue']},
  'Singel 614': {canal: 'print', show: 'plants', fascia: STEEL, awning: [LEAF]},
  'Singel 616': {canal: 'print', show: 'plants', flat: true, fascia: 'blue', text: 'TULIP HOUSE', ink: 'red', top: 'board'},
  'Singel 618': {canal: 'print', show: 'bulbs', fascia: LEAF, endRight: true},
  'Singel 620': {canal: 'cream', fascia: LEAF, text: 'ARCA FLORA', ink: 'white', endLeft: true},
  'Singel 622': {canal: 'print', show: 'plants', bars: STEEL, fascia: LEAF},
  'Singel 624': {canal: 'cream', fascia: CREAM, top: 'gables'},
  'Singel 626': {canal: 'print', show: 'bulbs', hull: FLOOR, fascia: 'red'},
  'Singel 628': {canal: 'foil', bars: STEEL, flat: true, fascia: 'blue'},
  'Singel 630': {canal: 'print', show: 'bulbs', backing: STEEL, bars: STEEL, hull: 'blue', mural: true, fascia: STEEL, endRight: true},
};

type Plot = (typeof footprints.plots)[number];
type Rect = {c: Pt; a: Pt; n: Pt; w: number; d: number};
const CLEAR = 0.05;
/** the rectangle of a plot trimmed by `left` / `right` metres; `a` runs to the right as seen from the street, `n` towards the street */
function rectOf(p: Plot, left: number, right: number): Rect {
  const b = p.stall.frontBearing * Math.PI / 180, a: Pt = [-Math.cos(b), -Math.sin(b)], shift = (left - right) / 2;
  return {c: [p.stall.centre[0] + a[0] * shift, p.stall.centre[1] + a[1] * shift], a, n: [Math.sin(b), -Math.cos(b)], w: (p.stall.widthM - left - right) / 2, d: p.stall.depthM / 2};
}
const corners = (r: Rect) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [r.c[0] + r.a[0] * u * r.w + r.n[0] * v * r.d, r.c[1] + r.a[1] * u * r.w + r.n[1] * v * r.d]);
const outside = (r: Rect, q: number[]) => { const dx = q[0] - r.c[0], dz = q[1] - r.c[1]; return Math.max(Math.abs(dx * r.a[0] + dz * r.a[1]) - r.w, Math.abs(dx * r.n[0] + dz * r.n[1]) - r.d); };
const clearance = (r: Rect, s: Rect) => Math.min(...corners(r).map(q => outside(s, q)), ...corners(s).map(q => outside(r, q)));
/** The plots follow the canal's curve, so neighbouring rectangles overlap at a corner: trim both 5 cm at a time until they stand clear of each other. */
export const TRIMS: {left: number; right: number}[] = (() => {
  const plots = footprints.plots, t = plots.map(p => ({left: STALLS[p.address].trimLeft ?? 0, right: 0}));
  for (let i = 0; i + 1 < plots.length; i++) for (let k = 0; k < 60 && clearance(rectOf(plots[i], t[i].left, t[i].right), rectOf(plots[i + 1], t[i + 1].left, t[i + 1].right)) < CLEAR; k++) { t[i].right += 0.05; t[i + 1].left += 0.05; }
  return t;
})();

/** small repeatable random numbers */
const dice = (seed: number) => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Flat patches lying on a wall, gathered by colour so each colour is one mesh. */
class Patches {
  private pos = new Map<Col, number[]>();
  constructor(private f: FR['f']) {}
  poly(pts: Pt[], out: number, c: Col) {
    const {origin: o, tangent: t, n} = this.f, l = this.pos.get(c) ?? []; this.pos.set(c, l);
    const at = ([u, y]: Pt) => [o[0] + t[0] * u + n[0] * out, y, o[1] + t[1] * u + n[1] * out];
    for (let i = 1; i + 1 < pts.length; i++) l.push(...at(pts[0]), ...at(pts[i]), ...at(pts[i + 1]));
  }
  rect(u0: number, u1: number, y0: number, y1: number, out: number, c: Col) { this.poly([[u0, y0], [u1, y0], [u1, y1], [u0, y1]], out, c); }
  bloom(u: number, y: number, r: number, out: number, c: Col, n = 6, turn = 0) { this.poly(Array.from({length: n}, (_, i): Pt => [u + r * Math.cos(turn + i * 2 * Math.PI / n), y + r * Math.sin(turn + i * 2 * Math.PI / n)]), out, c); }
  draw(b: BuildingTools) { for (const [c, l] of this.pos) b.add(geom(l), c); }
}

/** Shelves with rows of packets along a wall. */
function shelves(b: BuildingTools, F: FR, y0: number, rows: number, rnd: () => number, t0 = 0.1, t1 = F.len - 0.1) {
  const p = new Patches(F.f), h = 0.42;
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * (h + 0.06); slab(b, F.f, (t0 + t1) / 2, y - 0.05, t1 - t0, 0.05, 0.2, WOOD, 0.001, true);
    let c = PACKS[Math.floor(rnd() * PACKS.length)];
    for (let t = t0 + 0.05; t < t1 - 0.4; t += 0.44) { if (rnd() < 0.6) c = PACKS[Math.floor(rnd() * PACKS.length)]; p.rect(t, t + 0.41, y + 0.01, y + 0.28 + rnd() * 0.1, 0.12, c); }
  }
  p.draw(b);
}

/** The photograph behind the canal glass: hanging leaves, shelves of packets, crates and flowers in front. */
function print(b: BuildingTools, F: FR, y0: number, top: (t: number) => number, show: 'plants' | 'bulbs', rnd: () => number) {
  const p = new Patches(F.f), out = 0.045;
  for (let t = 0.2; t < F.len - 0.2; t += 0.42) { const h = top(t) - 0.3; for (let y = h; y > h - (show === 'plants' ? 1.3 : 0.5); y -= 0.42) if (rnd() < 0.75) p.bloom(t + rnd() * 0.2 - 0.1, y - rnd() * 0.2, 0.14 + rnd() * 0.1, out, rnd() < 0.8 ? LIGHT_LEAF : 'pink', 5, rnd() * 3); }
  if (show === 'bulbs') {
    for (let r = 0; r < 4; r++) { const y = y0 + 0.95 + r * 0.36; let c = PACKS[Math.floor(rnd() * PACKS.length)]; for (let t = 0.12; t < F.len - 0.36; t += 0.34) { if (rnd() < 0.5) c = PACKS[Math.floor(rnd() * PACKS.length)]; if (rnd() < 0.9) p.rect(t, t + 0.3, y, y + 0.24 + rnd() * 0.07, out, c); } }
    for (let t = 0.1; t < F.len - 0.9; t += 0.92) { p.rect(t, t + 0.84, y0 + 0.12, y0 + 0.5, out, WOOD); p.rect(t + 0.04, t + 0.8, y0 + 0.5, y0 + 0.78, out, rnd() < 0.5 ? CREAM : BLOOMS[Math.floor(rnd() * 4)]); }
  } else {
    for (let r = 0; r < 3; r++) for (let t = 0.2 + r * 0.1; t < F.len - 0.2; t += 0.36) if (rnd() < 0.85) p.bloom(t, y0 + 0.36 + r * 0.33 + rnd() * 0.12, 0.15 + rnd() * 0.03, out + 0.004 * r, BLOOMS[Math.floor(t * 0.55 + r * 2.7 + rnd()) % 8], 6, rnd());
    for (let t = 0.1; t < F.len - 0.5; t += 0.55) if (rnd() < 0.7) p.rect(t, t + 0.46, y0 + 0.05, y0 + 0.2, out, rnd() < 0.5 ? INK : WOOD);
  }
  p.draw(b);
}

/** A crate or bucket stand with flowers: a sloping bench whose top is a bed of blooms. */
function bench(b: BuildingTools, F: FR, t: number, w: number, o0: number, o1: number, y1: number, body: Col, rnd: () => number) {
  const d = o1 - o0; put(b, F.f, new T.BoxGeometry(w, y1, d), t, y1 / 2 - 0.12, (o0 + o1) / 2, body);
  const nx = Math.max(2, Math.round(w / 0.48)), nz = Math.max(2, Math.round(d / 0.48)); let c = BLOOMS[Math.floor(rnd() * 8)];
  for (let i = 0; i < nx; i++) { if (i % 2 === 0) c = BLOOMS[Math.floor(rnd() * 8)]; for (let j = 0; j < nz; j++) put(b, F.f, new T.ConeGeometry(0.28, 0.18, 6, 1, true).rotateY(rnd() * 3), t - w / 2 + (i + 0.5) * w / nx, y1 + 0.02 + rnd() * 0.05, o0 + (j + 0.5) * d / nz, rnd() < 0.2 ? LIGHT_LEAF : c); }
}
/** Bucket of cut flowers. */
function bucket(b: BuildingTools, F: FR, t: number, o: number, c: Col, tall = 0.36) {
  put(b, F.f, new T.CylinderGeometry(0.17, 0.13, tall, 7, 1, true), t, tall / 2, o, INK); put(b, F.f, new T.ConeGeometry(0.27, 0.3, 7, 1, true).rotateX(Math.PI), t, tall + 0.02, o, LEAF);
  for (let i = 0; i < 3; i++) put(b, F.f, new T.OctahedronGeometry(0.17, 0), t + 0.12 * Math.cos(i * 2.1 + t), tall + 0.2 + i * 0.05, o + 0.12 * Math.sin(i * 2.1 + t), c);
}
/** Turning stand with seed packets. */
function rack(b: BuildingTools, F: FR, t: number, o: number, rnd: () => number) {
  put(b, F.f, new T.CylinderGeometry(0.05, 0.2, 1.8, 6), t, 0.9, o, STEEL);
  for (let r = 0; r < 4; r++) put(b, F.f, new T.CylinderGeometry(0.3, 0.33, 0.3, 6), t, 0.45 + r * 0.38, o, PACKS[Math.floor(rnd() * PACKS.length)]);
}

/** Boards in the shape of canal-house gables over the front of 622 and 624, each with the name of its kind: schouder, dakkapel, tuit, klok. */
function paintedGables(b: BuildingTools, F: FR) {
  const y = WALL, k = F.len / 4; const kinds: [Col, Pt[]][] = [
    ['blue', [[-1.7, 0], [1.7, 0], [1.7, 0.45], [1.25, 0.75], [0.95, 1.35], [0.5, 1.75], [-0.5, 1.75], [-0.95, 1.35], [-1.25, 0.75], [-1.7, 0.45]]],
    ['red', [[-1.7, 0], [1.7, 0], [1.7, 0.4], [1.25, 0.4], [1.05, 1.4], [0.5, 1.45], [0.35, 1.8], [-0.35, 1.8], [-0.5, 1.45], [-1.05, 1.4], [-1.25, 0.4], [-1.7, 0.4]]],
    ['gold', [[-1.7, 0], [1.7, 0], [1.7, 0.55], [1.35, 0.55], [0.32, 1.6], [0.32, 1.85], [-0.32, 1.85], [-0.32, 1.6], [-1.35, 0.55], [-1.7, 0.55]]],
    [LEAF, [[-1.7, 0], [1.7, 0], [1.7, 0.35], [1.1, 0.5], [0.8, 1], [0.65, 1.6], [0.3, 1.85], [-0.3, 1.85], [-0.65, 1.6], [-0.8, 1], [-1.1, 0.5], [-1.7, 0.35]]],
  ];
  kinds.forEach(([c, pts], i) => {
    const t = (i + 0.5) * k; poly(b, F.f, t, y, pts, 0.08, c, 0.1);
    if (i === 0) disc(b, F.f, t, y + 0.75, 0.24, 0.04, CREAM, 0.18); else for (const s of i === 2 ? [-0.38, 0.38] : [0]) slab(b, F.f, t + s, y + 0.3, 0.34, 0.55, 0.04, i === 1 ? INK : CREAM, 0.18);
    if (i === 2) lettering(b, F.f, 'TUIT', t, y + 1.0, 0.75, 0.2, 0.14, INK, 0.045);
  });
  strut(b, [...at3(F, 0.3, 2.9, 0.02)], [...at3(F, F.len - 0.3, 2.9, 0.02)], 0.04, STEEL, 5);
}
const at3 = (F: FR, t: number, y: number, o: number): [number, number, number] => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, y, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];

function stall(b: BuildingTools, p: Plot, index: number) {
  const s = STALLS[p.address], trim = TRIMS[index], r = rectOf(p, trim.left, trim.right), W = 2 * r.w, D = 2 * r.d, rnd = dice(index * 7919 + 13);
  const pt = (u: number, o: number): Pt => [r.c[0] + r.a[0] * (u - r.w) + r.n[0] * (r.d + o), r.c[1] + r.a[1] * (u - r.w) + r.n[1] * (r.d + o)];
  const line = (a: Pt, c: Pt): FR => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: Pt = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; return {f: {origin: a, tangent: t, n: [-t[1], t[0]]}, len: l}; };
  // o is 0 at the street front and runs negative towards the canal
  const F = line(pt(0, 0), pt(W, 0)), box = (u0: number, u1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => put(b, F.f, new T.BoxGeometry(u1 - u0, y1 - y0, o1 - o0), (u0 + u1) / 2, (y0 + y1) / 2, (o0 + o1) / 2, c);
  const bars = s.bars ?? FRAME, n = Math.max(1, Math.round(W / 3.6)), k = W / n, back = -Math.min(BACK, D - 2);

  // barge under the water part, floor over everything
  box(0.12, W - 0.12, -1.97, -0.12, -D + 0.1, -LAND, s.hull ?? HULL); box(0, W, -0.12, 0.05, -D - 0.06, -0.05, FLOOR);

  // shop inside: lit back wall and side walls with shelves, tables and racks between them
  box(0.08, W - 0.08, 0.05, WALL - 0.1, back - 0.08, back, CREAM);
  shelves(b, line(pt(0.1, back + 0.01), pt(W - 0.1, back + 0.01)), 0.55, 4, rnd);
  shelves(b, line(pt(0.09, -0.9), pt(0.09, back)), 0.55, 3, rnd, 0.1, -back - 1.2); shelves(b, line(pt(W - 0.09, back), pt(W - 0.09, -0.9)), 0.55, 3, rnd, 0.4, -back - 1);
  for (let i = 0; i < n; i++) {
    const m = (i + 0.5) * k; bench(b, F, m, 1.2, back + 1.3, -2.1, 0.8, i % 2 ? WOOD : LEAF, rnd);
    bench(b, F, m - 0.35, 1.5, -1.25, -0.15, 0.55, WOOD, rnd); bucket(b, F, m + 0.65, -0.35, BLOOMS[Math.floor(rnd() * 7)]); bucket(b, F, m + 1.05, -0.6, BLOOMS[Math.floor(rnd() * 7)], 0.45);
    if (i % 2 === index % 2) rack(b, F, m + 1.15, -1.5, rnd);
    if (s.show === 'plants' || i % 2) for (const q of [-0.9, 0.7]) put(b, F.f, new T.IcosahedronGeometry(0.27, 0).scale(1, 0.75, 1), m + q, 2.02, -0.5, rnd() < 0.7 ? LEAF : LIGHT_LEAF);
  }

  // posts, head beam and fascia of the street front
  for (let i = 0; i <= n; i++) { const u = Math.min(W - 0.07, Math.max(0.07, i * k)); if (i % 2 === 0 || i === n) box(u - 0.06, u + 0.06, 0.05, WALL, -0.17, -0.05, STEEL); }
  box(0.09, W - 0.09, 2.3, 2.66, -0.3, -0.2, s.fascia); if (s.text) lettering(b, F.f, s.text, W / 2, 2.38, Math.min(W * 0.55, s.text.length * 0.34), 0.2, -0.18, s.ink ?? 'white', 0.045);
  put(b, F.f, new T.CylinderGeometry(0.1, 0.1, W - 0.1, 8).rotateZ(Math.PI / 2), W / 2, WALL + 0.02, 0.02, WHITE);
  if (s.awning) {
    const m = s.awning[1] ? Math.round(W / 0.5) : 1;
    for (let i = 0; i < m; i++) { const [u0, u1] = [0.2 + i * (W - 0.4) / m, 0.2 + (i + 1) * (W - 0.4) / m], c = s.awning[i % 2] ?? s.awning[0]; put(b, F.f, new T.BoxGeometry(u1 - u0, 0.03, 1.25).rotateX(0.3), (u0 + u1) / 2, WALL - 0.24, 0.62, c); box(u0, u1, 2.12, 2.32, 1.2, 1.23, c); }
  }

  // side walls: milky sheets between bars, plain between neighbours
  for (const [end, u, a, c] of [[s.endLeft, 0, pt(0, -D), pt(0, 0)], [s.endRight, W, pt(W, 0), pt(W, -D)]] as [boolean | undefined, number, Pt, Pt][]) {
    box(u ? W - 0.07 : 0, u ? W : 0.07, 0.05, WALL, -D + 0.05, -0.2, s.canal === 'blue' ? 'blue' : s.canal === 'cream' ? CREAM : SHEET);
    if (end) { const G = line(a, c); for (let t = 0.05; t < G.len - 0.3; t += 1.15) slab(b, G.f, t + 0.05, 0.05, 0.06, WALL - 0.05, 0.05, bars, 0, 'post'); slab(b, G.f, G.len / 2, 1.35, G.len - 0.4, 0.06, 0.04, bars, 0, true); }
  }

  // roof: a row of glass gables from the street to the canal, or a flat roof with the gables over the pavement only
  const deep = s.flat ? LAND + 0.6 : D, slope = Math.atan2(RISE, k / 2), len = Math.hypot(RISE, k / 2);
  const wallTop = (t: number) => s.flat ? WALL : WALL + RISE * (1 - Math.abs((t % k) / (k / 2) - 1));
  if (s.flat) {
    box(0, W, WALL, WALL + 0.16, -D, -deep, STEEL);
    for (let u = 1; u < W - 1; u += 1.7) for (let o = -D + 1; o < -deep - 1; o += 1.7) put(b, F.f, new T.ConeGeometry(0.75, 0.35, 4, 1).rotateY(Math.PI / 4), u, WALL + 0.32, o + 0.4, SHEET);
  }
  for (let i = 0; i < n; i++) {
    const m = (i + 0.5) * k;
    for (const q of [-1, 1]) {
      put(b, F.f, new T.BoxGeometry(len - 0.02, 0.05, deep + 0.1).rotateZ(-q * slope), m + q * k / 4, WALL + RISE / 2 + 0.03, -deep / 2 + 0.05, GLAZING);
      for (let i = 1, c = Math.round(deep / 3.6); i < c; i++) put(b, F.f, new T.BoxGeometry(len - 0.06, 0.05, 0.05).rotateZ(-q * slope), m + q * k / 4, WALL + RISE / 2 + 0.075, -i * deep / c, SHEET);
    }
    box(m - 0.05, m + 0.05, WALL + RISE + 0.02, WALL + RISE + 0.12, -deep, 0.06, SHEET);
    if (i) box(i * k - 0.09, i * k + 0.09, WALL + 0.02, WALL + 0.14, -deep - 0.05, 0.1, SHEET);
    // gable ends
    const tri: Pt[] = [[-k / 2 + 0.1, 0], [k / 2 - 0.1, 0], [0, RISE - 0.05]];
    if (!s.top) { poly(b, F.f, m, WALL + 0.02, tri, 0.05, SHEET, -0.06); for (const u of [-k / 4, 0, k / 4]) slab(b, F.f, m + u, WALL + 0.05, 0.06, u ? RISE / 2 - 0.08 : RISE - 0.1, 0.05, STEEL, -0.03, 'post'); }
  }
  if (s.top === 'board') { box(0.1, W - 0.1, WALL + 0.15, WALL + 0.95, 0.02, 0.1, 'blue'); box(0.1, W - 0.1, WALL + 0.15, WALL + 0.4, 0.1, 0.15, ORANGE); lettering(b, F.f, 'TULIP HOUSE', W / 2, WALL + 0.48, 3.4, 0.36, 0.1, 'red', 0.07); }
  if (s.top === 'gables') paintedGables(b, F);

  // canal side
  const C = line(pt(W, -D), pt(0, -D)), y0 = 0.05, sheet = (c: Col) => {
    const pts: Pt[] = [[0.02, y0], [W - 0.02, y0], [W - 0.02, WALL]];
    if (!s.flat) for (let i = n - 1; i >= 0; i--) { pts.push([(i + 0.5) * k, WALL + RISE - 0.03]); if (i) pts.push([i * k, WALL + 0.02]); }
    pts.push([0.02, WALL]); poly(b, C.f, 0, 0, pts, 0.08, c, -0.08);
  };
  sheet(s.canal === 'print' ? s.backing ?? LEAF : s.canal === 'sheet' ? SHEET : s.canal === 'cream' ? CREAM : s.canal === 'foil' ? SHEET : 'blue');
  if (s.canal === 'print') print(b, C, y0, wallTop, s.show!, rnd);
  if (s.mural) { const h = new Patches({...C.f, origin: [C.f.origin[0] - C.f.n[0] * 0.1, C.f.origin[1] - C.f.n[1] * 0.1]}); for (let i = 0; i * 0.62 < W - 0.9; i++) for (const y of [-0.45, -0.95, -1.45]) h.bloom(0.5 + i * 0.62 + rnd() * 0.06, y + rnd() * 0.12, 0.16 + rnd() * 0.12, 0.04, BLOOMS[Math.floor(rnd() * 8)], rnd() < 0.5 ? 5 : 7, rnd()); h.draw(b); }
  if (s.canal === 'blue') slab(b, C.f, W / 2, 1.35, W - 0.1, 0.75, 0.045, CREAM, 0, true);
  if (s.canal === 'cream') for (let i = 0; i < n; i++) if (i !== 1) slab(b, C.f, (i + 0.5) * k, 0.65, k * 0.5, 1.3, 0.06, 'glass', 0.001);
  const m = Math.round(W / (k / 3)); for (let i = 0; i <= m; i++) { const t = Math.min(W - 0.04, Math.max(0.04, i * W / m)); slab(b, C.f, t, y0, 0.06, wallTop(t) - y0 - 0.03, 0.08, bars, 0.06, 'post'); }
  if (s.canal === 'foil') for (const y of [0.7, 1.35, 2.0]) slab(b, C.f, W / 2, y, W - 0.1, 0.06, 0.04, bars, 0.05, true);
  slab(b, C.f, W / 2, y0, W - 0.08, 0.1, 0.1, bars, 0.09, true); slab(b, C.f, W / 2, WALL - 0.05, W - 0.08, 0.07, 0.1, bars, 0.09, true);
}

/** How far each stall's floor is moved to lie just over the pavement in front of it: at its left and its right end, metres. The street climbs to a
 *  bridge at both ends of the market and lies lower in the middle; on one level the pavement covered the floors of the first two stalls and the last
 *  one, up to 0.8 m deep, and the others stood 0.2 m above it (2026-12-26). Read from the game's own ground, the highest pavement along each stall. */
export const STEPS: Record<string, [number, number]> = {
  'Singel 600': [0.78, 0.53], 'Singel 602': [0.42, 0.12], 'Singel 604': [0, -0.17], 'Singel 606': [-0.19, -0.2], 'Singel 608': [-0.18, -0.18], 'Singel 610': [-0.19, -0.19],
  'Singel 612': [-0.19, -0.17], 'Singel 614': [-0.17, -0.15], 'Singel 616': [-0.16, -0.18], 'Singel 618': [-0.19, -0.18], 'Singel 620': [-0.15, -0.12], 'Singel 622': [-0.13, -0.09],
  'Singel 624': [-0.09, -0.05], 'Singel 626': [-0.03, 0.08], 'Singel 628': [0.08, 0.26], 'Singel 630': [0.34, 0.83],
};
/** The tools, with everything they add moved to the stall's own level: the floor slopes with the street, the roof stays level, and the barge's
 *  bottom stays under the water. */
function onStreet(b: BuildingTools, p: Plot, index: number): BuildingTools {
  const r = rectOf(p, TRIMS[index].left, TRIMS[index].right), [left, right] = STEPS[p.address], add: BuildingTools['add'] = (g, c) => {
    const at = g.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i), u = Math.min(1, Math.max(0, ((at.getX(i) - r.c[0]) * r.a[0] + (at.getZ(i) - r.c[1]) * r.a[1]) / (2 * r.w) + 0.5));
      const floor = left + (right - left) * u, up = Math.min(1, Math.max(0, y / WALL)), under = Math.min(1, Math.max(0, 1 + y / 1.97));
      at.setY(i, y + (floor + ((left + right) / 2 - floor) * up) * under);
    }
    at.needsUpdate = true; b.add(g, c);
  };
  return {...b, add};
}

export function buildBloemenmarktStalls(_w: number, _d: number, b: BuildingTools) { footprints.plots.forEach((p, i) => stall(onStreet(b, p, i), p, i)); }
