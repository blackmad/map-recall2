/**
 * De Clercqstraat 79-93 (1905): eight houses that mirror about the middle, four designs used twice. The corner house (79, 93), the house with
 * three openings under one arch (81, 91), the one with wide glazed doors (83, 89) and the arched pair under a shared gable (85, 87).
 * Built from amsterdam-1900/pieces.ts and the shop storey of clercq-95-builder.ts, whose storey heights it shares.
 *
 * Sizes were read off rectified panoramas of 2025-06-18, 2025-07-03 and 2025-07-31 (Gemeente Amsterdam, CC BY 4.0). y = 0 is the pavement.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archedLight, archRing, balcony, balconyDoors, bands, bayWindow, blockBody, brickFront, dormer, downpipe, gable, hip, mansard, Pen, railing, rect, sashWindow, springers, tripleDoors,
  type Col, type HouseFrame, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {cheeks, clip, doors, FOOT, ground, length, plinth, point, S, type Ground} from './clercq-95-builder';
import source from './clercq-79-93-footprints.json';

const K: Look = {wall: 'brick', arch: 'greyBrick', frame: 'frame', sash: 'frame', sill: 'stone', iron: 'dark', trim: 'white', roof: 'slate', glass: 'glass'};
const RED: Look = {...K, roof: 'red'};
const STONE: Col = 'stone', PAINT: Col = 'white', GREY: Col = 'concrete', DOOR: Col = 'green';
const BANDS = [4.42, 6.05, 7.7, 9.35, 10.95, 12.55];
const EAVES = 14.4, E = EAVES, ROOF: Slope = {eaves: E, roof: 16.15, lean: 0.95};

/** A plain window under a flat brick lintel. */
const flat = (p: Pen, holes: Pt[][], t: number, w = 0.98, floors = S) => floors.forEach(s => sashWindow(p, holes, K, {t, w, ...s, rise: 0.03, ring: {th: 0.24, reach: w / 2 + 0.02}}));
/** A small window low under a round brick arch with grey springers. */
function blind(p: Pen, holes: Pt[][], t: number, w = 0.9) {
  for (const s of S) {
    const head = s.head - 0.35;
    sashWindow(p, holes, K, {t, w, sill: s.sill + 0.12, head, gap: 0.16, rise: 0.4, ring: {th: 0.2}});
    springers(p, {t, w, sill: s.sill, spring: head + 0.2, crown: head + 0.56}, STONE);
  }
}
// 'ochre' is the off-white of eaves and dormers: 'white' and 'frame' are read as windows by the openings check
/** The white eaves of this row: a deep gutter on small white blocks, a toothed brick course under it. */
export function eaves(p: Pen, t0: number, t1: number, E = EAVES) {
  p.run([[0, E - 0.34], [0.3, E - 0.34], [0.44, E - 0.12], [0.44, E], [0, E]], t0, t1, 'ochre');
  for (let i = 0, n = Math.max(1, Math.round((t1 - t0) / 1.0)); i < n; i++) { const x = t0 + (t1 - t0) * (i + 0.5) / n; p.box(x - 0.05, x + 0.05, E - 0.46, E - 0.34, 0, 0.3, 'ochre'); }
  p.box(t0, t1, E - 0.62, E - 0.34, 0, 0.07, K.arch);
}
interface Top {outline: Pt[]; attic: Pt[][]}
/** The front's brick sheet up to the eaves, or with a gable's outline standing on it. */
function sheet(p: Pen, t0: number, W: number, holes: Pt[][], top?: Top) {
  const o = top?.outline;
  brickFront(p, K, o ? [[t0, FOOT], [W, FOOT], [W, E], ...(o[o.length - 1][0] < W - 0.02 ? [[o[o.length - 1][0], E] as Pt] : []), ...[...o].reverse(), ...(o[0][0] > t0 + 0.02 ? [[o[0][0], E] as Pt] : []), [t0, E]] : rect(t0, W, FOOT, E), [...holes, ...(top?.attic ?? [])]);
  bands(p, STONE, BANDS, t0, W, holes);
}
const HOUSE = {eaves: E, roof: ROOF.roof, lean: ROOF.lean};
function body(b: BuildingTools, f: HouseFrame, depth = 13.45) {
  const l = length(f), n: P2 = [-(f.b[1] - f.a[1]) / l * depth, (f.b[0] - f.a[0]) / l * depth];
  blockBody(b, [f.a, f.b, [f.b[0] - n[0], f.b[1] - n[1]], [f.a[0] - n[0], f.a[1] - n[1]]], [0], HOUSE, K.wall, 'copper');
}

/** Nos. 81 and 91: doors between two side lights under one broad arch, a flat brick attic with two windows over them. */
function arched(b: BuildingTools, f: HouseFrame, o: {m: number; win: number; bay?: boolean; look: Look; g: Ground; pipe?: number}) {
  const p = new Pen(b, f), W = length(f), holes: Pt[][] = [], m = o.m, attic: Pt[][] = [];
  blind(p, holes, o.win);
  for (const [i, s] of S.entries()) {
    if (o.bay && !i) { bayWindow(p, {...K, trim: 'ochre'}, {t: m, w: 3.0, foot: 4.05, depth: 0.6, storeys: [{sill: 4.75, head: 6.45, top: 7.0}]}); continue; }
    balconyDoors(p, holes, K, {t: m, w: 1.04, foot: s.floor + 0.02, head: s.head, rise: 0.14, ring: {th: 0.02}});
    for (const e of [-1, 1]) sashWindow(p, holes, K, {t: m + e * 1.06, w: 0.56, sill: s.sill, head: s.head - 0.2, rise: 0.05, ring: {th: 0.02}});
    const h = {t: m, w: 2.75, sill: s.sill, spring: s.head - 0.12, crown: s.head + 0.24};
    archRing(p, h, K.arch, {th: 0.26}); springers(p, h, STONE);
    balcony(p, K, {t: m, w: 3.7, top: s.floor, corbel: 'bracket'});
  }
  const [l, r] = [Math.max(0, m - 1.88), Math.min(W, m + 1.88)], outline: Pt[] = [[l, E], [l, 16.85], [l + 0.34, 16.85], [l + 0.34, 16.6], [r - 0.34, 16.6], [r - 0.34, 16.85], [r, 16.85], [r, E]];
  for (const e of [-0.75, 0.75]) sashWindow(p, attic, K, {t: m + e, w: 0.86, sill: 14.3, head: 15.6, rise: 0.03, ring: {th: 0.22, reach: 0.45}});
  sheet(p, 0, W, holes, {outline, attic});
  gable(p, K, {top: outline, foot: E - 0.2, holes: attic, coping: STONE, hoist: {t: m, y: 15.95}});
  attics(p, l, r, 16.6);
  for (const [t0, t1] of ([[0, l], [r, W]] as Pt[]).filter(([a, z]) => z - a > 0.15)) { eaves(p, t0, t1); mansard(p, o.look, ROOF, [[t0, t1]]); }
  ground(p, W, o.g);
  if (o.pipe !== undefined) downpipe(p, K, o.pipe, 0.3, E - 0.4);
  body(b, f);
}
/** The cheeks and flat roof of a brick attic standing on the front. */
export function attics(p: Pen, l: number, r: number, y: number, E = EAVES, wall: Col = K.wall) {
  p.quad([l, E - 0.2, -2.2], [l, E - 0.2, 0], [l, y, 0], [l, y, -2.2], wall);
  p.quad([r, E - 0.2, 0], [r, E - 0.2, -2.2], [r, y, -2.2], [r, y, 0], wall);
  p.quad([l, y - 0.05, 0], [r, y - 0.05, 0], [r, y - 0.05, -2.2], [l, y - 0.05, -2.2], 'copper');
}

/** Nos. 83 and 89: wide glazed doors behind a small balcony, a plain window, a white dormer over the doors. */
function glazed(b: BuildingTools, f: HouseFrame, o: {m: number; win: number; g: Ground; pipe?: number}) {
  const p = new Pen(b, f), W = length(f), holes: Pt[][] = [];
  flat(p, holes, o.win, 1.0);
  for (const s of S) { tripleDoors(p, holes, K, {t: o.m, w: 2.18, foot: s.floor + 0.28, head: s.head}); balcony(p, K, {t: o.m, w: 1.6, top: s.floor + 0.1, corbel: 'bracket'}); }
  sheet(p, 0, W, holes);
  eaves(p, 0, W); mansard(p, K, ROOF, [[0, W]]);
  dormer(p, {...K, trim: 'ochre'}, ROOF, {t: o.m, w: 1.25, y0: 14.45, y1: 15.95});
  ground(p, W, o.g);
  if (o.pipe !== undefined) downpipe(p, K, o.pipe, 0.3, E - 0.4);
  body(b, f);
}

/** Nos. 85 and 87: three arched columns, and the brick attic the two share, pointed over the left house. */
function pair(b: BuildingTools, f: HouseFrame, o: {c: [number, number, number]; round: number; square: number; peak?: number; g: Ground; pipe?: number}) {
  const p = new Pen(b, f), W = length(f), holes: Pt[][] = [], attic: Pt[][] = [], [l, m, r] = o.c, TOP = 16.55;
  blind(p, holes, l); blind(p, holes, r);
  for (const s of S) {
    balconyDoors(p, holes, K, {t: m, w: 1.02, foot: s.floor + 0.02, head: s.head - 0.05, rise: 0.42, ring: {th: 0.2}});
    springers(p, {t: m, w: 1.02, sill: s.sill, spring: s.head + 0.08, crown: s.head + 0.4}, STONE);
    balcony(p, K, {t: m, w: 1.95, top: s.floor, corbel: 'bracket'});
  }
  const outline: Pt[] = o.peak ? [[0, E], [0, 16.95], [0.3, 16.95], [o.peak, 18.1], [3.35, 16.6], [3.6, TOP], [W, TOP], [W, E]] : [[0, E], [0, TOP], [W, TOP], [W, E]];
  archedLight(p, attic, K, {t: o.round, w: 0.98, sill: 13.95, spring: 15.35, crown: 15.8}, {bars: 'post'});
  sashWindow(p, attic, K, {t: o.square, w: 0.86, sill: 13.95, head: 15.3, rise: 0.03, ring: {th: 0.22, reach: 0.45}});
  sheet(p, 0, W, holes, {outline, attic});
  bands(p, STONE, [13.8], 0, W, attic); for (const e of [-1, 1]) p.box(o.square + e * 0.62 - 0.12, o.square + e * 0.62 + 0.12, 15.3, 15.55, 0, 0.03, STONE);
  gable(p, K, {top: outline, foot: 13.6, holes: attic, coping: STONE, hoist: {t: o.square, y: 15.85}});
  attics(p, 0, W, TOP);
  ground(p, W, o.g);
  if (o.pipe !== undefined) downpipe(p, K, o.pipe, 0.3, 16);
  body(b, f);
}

/** Where two street lines meet. */
const meet = (a: P2, b: P2, c: P2, d: P2): P2 => { const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]], k = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / (u[0] * v[1] - u[1] * v[0]); return [a[0] + u[0] * k, a[1] + u[1] * k]; };
/** The corner: a cut-off shop door, a two-storey brick bay across it, the sharp corner of the walls above. */
function oriel(b: BuildingTools, f: HouseFrame, reach: number, o: {paint: Col; leaf: Col}) {
  const p = new Pen(b, f), W = length(f), t = W / 2, h = 1.0, top = 10.95, door = rect(t - 0.48, t + 0.48, 0.12, 2.75), holes: Pt[][] = [];
  p.face(rect(0, W, 0, FOOT), [door], 0, o.paint); cheeks(p, door);
  p.slab(door, -0.24, -0.14, o.leaf, [rect(t - 0.34, t + 0.34, 0.7, 2.05), rect(t - 0.38, t + 0.38, 2.25, 2.65)]);
  for (const [y0, y1] of [[0.68, 2.07], [2.23, 2.67]]) p.face(rect(t - 0.4, t + 0.4, y0, y1), [], -0.2, K.glass);
  const q = (x: number): P2 => { const l = W; return [f.a[0] + (f.b[0] - f.a[0]) * x / l, f.a[1] + (f.b[1] - f.a[1]) * x / l]; }, n: P2 = [-(f.b[1] - f.a[1]) / W * reach, (f.b[0] - f.a[0]) / W * reach], [u, v] = [q(t - h), q(t + h)];
  const face = new Pen(b, {a: [u[0] + n[0], u[1] + n[1]], b: [v[0] + n[0], v[1] + n[1]]});
  for (const s of S.slice(0, 2)) sashWindow(face, holes, K, {t: h, w: 1.0, sill: s.sill + 0.05, head: s.head, rise: 0.03, ring: {th: 0.2, reach: 0.52}});
  brickFront(face, K, rect(0, 2 * h, FOOT - 0.1, top), holes);
  bands(face, STONE, BANDS.slice(0, 5), 0, 2 * h, holes);
  for (const x of [t - h, t + h]) { const s = x < t; p.quad([x, FOOT - 0.1, s ? 0 : reach], [x, FOOT - 0.1, s ? reach : 0], [x, top, s ? reach : 0], [x, top, s ? 0 : reach], K.wall); }
  p.box(t - h - 0.06, t + h + 0.06, top, top + 0.14, 0, reach + 0.08, STONE);
  p.box(t - h, t + h, FOOT - 0.3, FOOT - 0.1, 0, reach + 0.03, STONE);
  p.box(t - h + 0.12, t + h - 0.12, FOOT - 0.5, FOOT - 0.3, 0, reach - 0.15, STONE);
}
/** Chimney stacks standing flush in a side front. */
const stack = (p: Pen, t0: number, t1: number, top = 17.1) => { p.box(t0, t1, E - 0.6, top, -0.75, 0.03, K.wall); p.box(t0 - 0.05, t1 + 0.05, top, top + 0.14, -0.8, 0.08, STONE); };

export function buildClercq79Row(_w: number, _d: number, b: BuildingTools) {
  const R = source.nativeRings as unknown as P2[][];
  const at: P2[] = [[-2.06, -11.77], [-6.91, -9.99], [-12.53, -8.01], [-18.13, -6.01], [-23.66, -4.05], [-29.17, -2.05], [-34.76, -0.03], [-40.15, 1.8], [-44.7, 3.45]];
  const f = (i: number): HouseFrame => ({a: at[i], b: at[i + 1]});
  // no. 79 and the Bilderdijkkade
  {
    const back: P2 = R[0][7], cut0: P2 = R[0][10], P = meet(at[0], at[1], back, cut0), p = new Pen(b, {a: P, b: at[1]}), W = length(p.f), d = W - length(f(0)), holes: Pt[][] = [];
    flat(p, holes, d + 0.5, 0.98, [S[2]]); doors(p, holes, d + 2.42, 1.0, 2.15); flat(p, holes, d + 4.27, 0.96);
    sheet(p, 0, W, holes); eaves(p, 0, W); mansard(p, K, ROOF, [[ROOF.lean, W]]); hip(p, K, ROOF, 0, ROOF.lean); dormer(p, {...K, trim: 'ochre'}, ROOF, {t: d + 3.3, w: 1.25, y0: 14.45, y1: 15.95});
    ground(p, W, {paint: [[d, W]], shops: [{t0: d + 1.2, t1: d + 3.62, y0: 0.75, y1: 3.0, col: PAINT, fascia: 0.55}], doors: [{t0: d + 4.15, t1: d + 4.95, leaf: PAINT}]}, d);
    oriel(b, {a: cut0, b: at[0]}, 0.85, {paint: 'ochre', leaf: PAINT});
    const s = new Pen(b, {a: back, b: P}), L = length(s.f), T = 6.15, v: Pt[][] = [], main = point(back, P, T), rear: P2 = [-1.55, 3.9];
    for (const t of [7.2, 9.9, 12.5, 14.8]) flat(s, v, t);
    sheet(s, T, L, v); eaves(s, T, L); mansard(s, K, ROOF, [[T, L - ROOF.lean]]); hip(s, K, ROOF, L, L - ROOF.lean);
    stack(s, 7.95, 9.15); stack(s, 17.1, 18.5, 17.3);
    const side = L - length({a: cut0, b: P});
    ground(s, side, {street: 'Bilderdijkkade', paint: [[T, side]], shops: [{t0: 12.9, t1: 15.0, y0: 0.6, y1: 2.75, col: PAINT, fascia: 0.2}, {t0: 16.6, t1: 18.8, y0: 0.6, y1: 2.75, col: PAINT, fascia: 0.2}],
      windows: [[7.0, 0.75], [9.05, 1.3], [11.05, 0.75]].map(([t, w]) => ({t, w, sill: 0.85, head: 2.85, arch: false}))}, T);
    const h: Pt[][] = [rect(4.3, 5.15, 0.1, 2.6)];
    sashWindow(s, h, K, {t: 2.4, w: 1.1, sill: 0.85, head: 2.85, rise: 0.03, ring: {th: 0.16}});
    brickFront(s, K, rect(0, T, 0, 4.1), h); s.face(rect(0, T, 0, 3.55), clip(h, 0, T, 3.55), 0.012, PAINT); plinth(s, 0, T, h); s.face(rect(4.3, 5.15, 0.1, 2.6), [], -0.2, DOOR);
    railing(s, {...K, iron: 'stone'}, 0.1, T - 0.1, 4.1, 0.7, 0.12, 0.3);
    blockBody(b, [back, main, rear, R[0][4], R[0][5], R[0][6]], [0], {eaves: 4.1, roof: 4.1, lean: 0.01}, K.wall, 'copper');
    // the terrace awning
    s.run([[0, 3.62], [1.5, 3.25], [1.5, 3.0], [1.46, 3.0], [1.46, 3.2], [0, 3.55]], 0.2, side - 0.3, 'sandstone');
    blockBody(b, [P, at[1], rear, main], [0, 3], HOUSE, K.wall, 'copper');
  }
  const paint = (W = 5.96): Pt[] => [[0, W]];
  // the corner's cafe runs on into no. 81
  arched(b, f(1), {m: 4.08, win: 1.4, look: K, pipe: 0.28, g: {paint: paint(), shops: [{t0: 1.82, t1: 4.35, y0: 0.7, y1: 2.72, col: PAINT, fascia: 0.95, tenantPand: '0363100012086076'}], doors: [{t0: 0.75, t1: 1.6, leaf: PAINT}, {t0: 4.68, t1: 5.5, leaf: PAINT}]}});
  glazed(b, f(2), {m: 2.02, win: 4.78, g: {shops: [{t0: 0.45, t1: 3.55, y0: 0.5, y1: 2.65, col: GREY, fascia: 0.8}], doors: [{t0: 3.95, t1: 4.65}, {t0: 4.85, t1: 5.55}]}, pipe: 5.85});
  pair(b, f(3), {c: [1.38, 3.2, 4.8], round: 1.97, square: 4.55, peak: 1.95, g: {paint: paint(5.86), shops: [{t0: 1.7, t1: 5.1, y0: 0.75, y1: 2.55, col: PAINT, fascia: 0.95}], doors: [{t0: 0.8, t1: 1.52}]}});
  pair(b, f(4), {c: [1.2, 2.86, 4.65], round: 4.1, square: 1.6, pipe: 0.1, g: {paint: paint(5.86), col: GREY, shops: [{t0: 0.95, t1: 4.25, y0: 0.5, y1: 2.9, col: GREY, fascia: 0.7}], doors: [{t0: 4.55, t1: 5.35}]}});
  glazed(b, f(5), {m: 4.08, win: 1.3, pipe: 0.12, g: {shops: [{t0: 2.66, t1: 5.56, y0: 0.8, y1: 2.8, col: GREY, fascia: 0.75}], doors: [{t0: 0.6, t1: 1.95}]}});
  arched(b, f(6), {m: 1.98, win: 4.72, bay: true, look: RED, g: {paint: paint(5.69), col: GREY, shops: [{t0: 0.6, t1: 3.55, y0: 0.7, y1: 2.85, col: GREY, fascia: 0.75}], doors: [{t0: 3.85, t1: 4.9}]}});
  // no. 93 and Elisabeth Wolffstraat
  {
    const cut1: P2 = R[7][2], end: P2 = R[7][3], P = meet(at[7], at[8], end, cut1), p = new Pen(b, {a: at[7], b: P}), W = length(p.f), w0 = length(f(7)), holes: Pt[][] = [];
    flat(p, holes, 1.4, 0.92); doors(p, holes, 3.2, 1.02, 2.15); flat(p, holes, 5.08, 0.96, [S[2]]);
    sheet(p, 0, W, holes); eaves(p, 0, W); mansard(p, RED, ROOF, [[0, W - ROOF.lean]]); hip(p, RED, ROOF, W, W - ROOF.lean); dormer(p, {...RED, trim: 'ochre'}, ROOF, {t: 2.4, w: 1.25, y0: 14.45, y1: 15.95});
    ground(p, w0, {paint: [[0, w0]], col: GREY, shops: [{t0: 1.05, t1: 4.1, y0: 0.7, y1: 2.85, col: GREY, fascia: 0.75}]});
    oriel(b, {a: at[8], b: cut1}, 1.15, {paint: GREY, leaf: GREY});
    const s = new Pen(b, {a: P, b: end}), L = length(s.f), d = length({a: P, b: cut1}), v: Pt[][] = [];
    for (const t of [5.0, 7.4, 10.2]) flat(s, v, d + t);
    sheet(s, 0, L, v); eaves(s, 0, L); mansard(s, RED, ROOF, [[ROOF.lean, L]]); hip(s, RED, ROOF, 0, ROOF.lean); stack(s, d + 1.05, d + 2.4, 17.4);
    ground(s, L, {street: 'Elisabeth Wolffstraat', paint: [[d, L]], col: GREY, shops: [{t0: d + 1.2, t1: d + 5.3, y0: 0.7, y1: 3.0, col: GREY, fascia: 0.5}, {t0: d + 6.7, t1: d + 9.7, y0: 0.7, y1: 3.0, col: GREY, fascia: 0.5}]}, d);
    s.run([[0, 3.6], [1.3, 3.4], [1.3, 3.25], [0, 3.45]], d + 0.8, L - 0.2, 'dark');
    blockBody(b, [at[7], P, end, R[7][4]], [0, 1], HOUSE, K.wall, 'copper');
  }
}
