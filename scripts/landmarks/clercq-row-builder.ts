/**
 * De Clercqstraat 24-40 and the corner of Da Costakade (1901): six brown houses, two red ones with a bay window, one buff one and
 * the corner block, all built from amsterdam-1900/pieces.ts.
 *
 * Sizes were read off the rectified panoramas of 2025-07-03 (Gemeente Amsterdam, CC BY 4.0; 50 px per metre). The four designs share one
 * builder's storeys: the brown, red and buff houses have the same window axes, sills and heads within 0.1 m. y = 0 is the pavement.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archedLight, archPoints, balcony, balconyDoors, bands, bayWindow, brickFront, consoleCornice, curve, downpipe, gable, hoistBeam, mansard, Pen, rect,
  roofLight, sashWindow, shopFront, type Col, type HouseFrame, type Look, type Pt, type Pui, type Slope} from './amsterdam-1900/pieces';
import source from './clercq-24-40-footprints.json';

const BROWN: Look = {wall: 'brick', arch: 'greyBrick', frame: 'frame', sash: 'green', sill: 'stone', iron: 'dark', trim: 'white', roof: 'slate', glass: 'glass'};
const RED: Look = {...BROWN, wall: 'red', arch: 'red', sash: 'frame', roof: 'copper'};
const BUFF: Look = {...BROWN, wall: 'ochre', arch: 'gold', sash: 'frame', roof: 'copper'};
const CORNER: Look = {...BROWN, wall: 'bronze', arch: 'greyBrick', sash: 'frame', roof: 'copper'};
/** Glazed dark brick: bands and arch ends of the red houses. */
const GLAZED: Col = 'blue';

const STREET = 'De Clercqstraat', DEPTH = 14.05;
const ROOF: Slope = {eaves: 14.2, roof: 16.2, lean: 0.95};
const AXES = {left: 0.99, mid: 2.74, right: 4.5}, SASH = 1.18, DOOR = 1.16;
/** Upper storeys of all nine houses: window sill and head, balcony floor. */
const STOREYS = [{sill: 4.48, head: 6.6, floor: 4.0}, {sill: 7.65, head: 9.75, floor: 7.25}, {sill: 10.82, head: 12.9, floor: 10.48}];
const PUI_TOP = 4.05;

const length = (f: HouseFrame) => Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);

/** Party walls, back wall and flat roof of a plain deep house behind its front. */
function body(p: Pen, k: Look, W: number, s: Slope, depth: number) {
  const {eaves: E, roof: R} = s, o = s.from ?? 0, l = o - s.lean;
  p.tris([[0, 0, -depth], [0, 0, 0], [0, E, 0], [0, 0, -depth], [0, E, 0], [0, E, o], [0, 0, -depth], [0, E, o], [0, R, l], [0, 0, -depth], [0, R, l], [0, R, -depth]], k.wall);
  p.tris([[W, 0, 0], [W, 0, -depth], [W, E, 0], [W, E, 0], [W, 0, -depth], [W, E, o], [W, E, o], [W, 0, -depth], [W, R, l], [W, R, l], [W, 0, -depth], [W, R, -depth]], k.wall);
  p.quad([W, 0, -depth], [0, 0, -depth], [0, R, -depth], [W, R, -depth], k.wall);
  p.quad([0, R, l], [W, R, l], [W, R, -depth], [0, R, -depth], 'copper');
}

interface Brown {sash?: Col; attic: 'round' | 'transom' | 'post'; bell?: boolean; lights: [number, number][]; roof?: Col; pui: Pui}
/** The brown house: arched windows, a balcony on each floor, the white cornice either side of a narrow gable. */
export function brownHouse(b: BuildingTools, f: HouseFrame, o: Brown) {
  const p = new Pen(b, f), W = length(f), k: Look = {...BROWN, sash: o.sash ?? 'green', roof: o.roof ?? 'slate'}, holes: Pt[][] = [], {left, mid, right} = AXES;
  for (const [i, s] of STOREYS.entries()) {
    for (const t of [left, right]) sashWindow(p, holes, k, {t, w: SASH, ...s, rail: true});
    balconyDoors(p, holes, k, {t: mid, w: DOOR, foot: i ? s.floor : 4.08, head: s.head, ring: {reach: 0.6}});
    balcony(p, k, {t: mid, w: i ? 1.82 : 2.28, top: s.floor, corbel: i ? 'brick' : 'bracket'});
  }
  const {eaves: E} = ROOF;
  const top: Pt[] = o.bell
    ? [[1.54, E], [1.54, 15.85], [1.62, 15.95], ...curve([1.62, 15.95], [2.28, 16.45], 0), [2.28, 16.45], [2.28, 17.06], [3.36, 17.06], [3.36, 16.45], ...curve([3.36, 16.45], [4.06, 15.95], 1), [4.06, 15.95], [4.14, 15.85], [4.14, E]]
    : [[1.58, E], [1.58, 16.52], [2.06, 16.52], [2.06, 17.18], [3.52, 17.18], [3.52, 16.52], [3.98, 16.52], [3.98, E]];
  archedLight(p, holes, k, {t: 2.76, w: o.bell ? 1.1 : 1.18, sill: 13.97, spring: 15.12, crown: 15.69}, {bars: o.attic === 'round' ? 'none' : o.attic});
  const attic = [holes[holes.length - 1]];
  brickFront(p, k, [[0, PUI_TOP], [W, PUI_TOP], [W, E], ...[...top].reverse(), [0, E]], holes);
  // the gable stands 1.35 m deep up to its shoulder, a free wall above it
  const sh = o.bell ? 15.85 : 16.52, [g0, g1] = [top[0][0], top[top.length - 1][0]];
  gable(p, k, {top, foot: 13.8, holes: attic, hoist: {t: 2.78, y: 16.6}});
  for (const [t, s] of [[g0, 1], [g1, -1]]) { const [u, v] = s > 0 ? [-1.35, 0] : [0, -1.35]; p.quad([t, E, u], [t, E, v], [t, sh, v], [t, sh, u], k.wall); }
  p.quad([g0, sh, 0], [g1, sh, 0], [g1, sh, -1.35], [g0, sh, -1.35], k.roof);
  consoleCornice(p, k, 0, 1.82, 14.25);
  consoleCornice(p, k, 3.74, W, 14.25);
  mansard(p, k, ROOF, [[0, g0], [g1, W]]);
  for (const [t, w] of o.lights) roofLight(p, k, ROOF, t, w);
  shopFront(p, k, W, o.pui, STREET);
  downpipe(p, k, W - 0.13, PUI_TOP, 13.5);
  body(p, k, W, ROOF, DEPTH);
}

/** The red house: dark glazed bands, a two-storey bay window under the top balcony, a shouldered gable over the whole front. */
export function redHouse(b: BuildingTools, f: HouseFrame, o: {tall: boolean; pui: Pui}) {
  const p = new Pen(b, f), W = length(f), k = RED, holes: Pt[][] = [], ring = {skew: GLAZED}, S = STOREYS.map(s => ({sill: s.sill + 0.03, head: s.head - 0.03}));
  for (const s of S) for (const t of [AXES.left, AXES.right]) sashWindow(p, holes, k, {t, w: 1.14, ...s, ring});
  balconyDoors(p, holes, k, {t: 2.76, w: 1.14, foot: 10.6, head: S[2].head, ring});
  bayWindow(p, k, {t: 2.75, w: 1.52, foot: o.tall ? 3.5 : 3.95, corbels: !o.tall, post: !o.tall, railing: 0.8, storeys: [{sill: 4.67, head: 6.72, top: 7.28}, {sill: 7.92, head: 9.93, top: 10.55}]});
  const E = 14.73, top: Pt[] = [[0.28, E], [0.28, 15.4], [0.75, 15.4], ...curve([0.75, 15.4], [1.58, 16.35], 1), [1.58, 16.35], [1.58, 16.75], [2.05, 16.75],
    ...(o.tall ? [[2.05, 17.4], [2.6, 17.4], [2.6, 17.9], [2.96, 17.9], [2.96, 17.4], [3.45, 17.4]] : [[2.05, 17.03], [3.45, 17.03]]) as Pt[],
    [3.45, 16.75], [3.92, 16.75], [3.92, 16.35], ...curve([3.92, 16.35], [4.78, 15.4], 0).map(([x, y]) => [x, y] as Pt), [4.78, 15.4], [5.25, 15.4], [5.25, E]];
  archedLight(p, holes, k, {t: 2.75, w: 2.26, sill: 13.95, spring: 15.4, crown: 15.83}, {posts: [2.27, 3.23]});
  const attic = [holes[holes.length - 1]];
  brickFront(p, k, [[0, PUI_TOP - 0.1], [W, PUI_TOP - 0.1], [W, E], ...[...top].reverse(), [0, E]], holes);
  gable(p, k, {top: [[0, E - 0.02], [0, E], ...top, [W, E], [W, E - 0.02]], foot: 13.85, holes: attic, coping: 'greyBrick', hoist: {t: 2.75, y: o.tall ? 16.75 : 16.5}});
  bands(p, GLAZED, [4.5, 6.62, 7.7, 9.78, 10.85, 12.93, 14.08], 0, W, holes);
  bands(p, GLAZED, [15.27], 0.28, 5.25, holes);
  const roof: Slope = {eaves: 14.2, roof: 16.2, lean: 0.6, from: -0.35};
  mansard(p, k, roof, [[0, W]]);
  shopFront(p, k, W, o.pui, STREET);
  downpipe(p, k, W - 0.13, PUI_TOP, 14.4);
  body(p, k, W, roof, DEPTH);
}

/** The buff house: the brown one's windows and balconies, blind round arches on top and a broad stepped gable. */
export function buffHouse(b: BuildingTools, f: HouseFrame, o: {pui: Pui}) {
  const p = new Pen(b, f), W = length(f), k = BUFF, holes: Pt[][] = [];
  for (const [i, s] of STOREYS.entries()) {
    const round = i === 2 ? {rise: SASH / 2, fill: 'pink' as Col} : {fill: 'greyBrick' as Col};
    for (const t of [AXES.left, AXES.right]) sashWindow(p, holes, k, {t, w: SASH, ...s, rail: true, ...round});
    balconyDoors(p, holes, k, {t: AXES.mid, w: DOOR, foot: i ? s.floor : 4.08, head: s.head, ...round, ...(i === 2 ? {rise: DOOR / 2} : {ring: {reach: 0.6}})});
    balcony(p, k, {t: AXES.mid, w: i ? 1.82 : 2.28, top: s.floor, corbel: i ? 'brick' : 'bracket'});
  }
  const E = 14.65, SPLIT = 13.9, top: Pt[] = [[0.33, E], [0.33, 15.5], [0.83, 15.5], [0.83, 16.25], [1.33, 16.25], [1.33, 16.97], [4.15, 16.97], [4.15, 16.25], [4.67, 16.25], [4.67, 15.5], [5.15, 15.5], [5.15, E]];
  // the upper gable is paler, weathered brick
  const pale: Look = {...k, wall: 'pink'}, up: Pt[][] = [];
  sashWindow(p, up, {...pale, arch: 'pink'}, {t: 2.72, w: 1.14, sill: 14.1, head: 15.7, rise: 0.05});
  brickFront(p, k, rect(0, W, PUI_TOP - 0.1, SPLIT), holes);
  brickFront(p, pale, [[0, SPLIT], [W, SPLIT], [W, E], ...[...top].reverse(), [0, E]], up);
  gable(p, pale, {top: [[0, E - 0.02], [0, E], ...top, [W, E], [W, E - 0.02]], foot: SPLIT, holes: up, hoist: {t: 2.72, y: 16.3}});
  bands(p, 'greyBrick', [5.95, 6.1, 9.1, 9.25, 12.3, 12.45], 0, W, holes, 0.05);
  const roof: Slope = {eaves: 14.2, roof: 16.2, lean: 0.6, from: -0.35};
  mansard(p, k, roof, [[0, W]]);
  shopFront(p, k, W, o.pui, STREET);
  body(p, k, W, roof, DEPTH);
}

/** Storeys of the corner block, half a metre lower than its neighbours'. */
const CORNER_STOREYS = [{sill: 3.95, head: 6.05, floor: 3.5}, {sill: 7.0, head: 9.12, floor: 6.55}, {sill: 10.05, head: 12.2, floor: 9.72}];
const YELLOW = [4.13, 5.2, 6.07, 7.17, 8.2, 9.15, 10.3, 11.3, 12.3, 13.55, 14.8];

/** The corner block: a balcony bay on De Clercqstraat; on Da Costakade a flat tower, a mansard range and a gabled bay with the house doors. */
export function cornerBlock(b: BuildingTools, west: P2, corner: P2, north: P2, back: P2) {
  const k = CORNER, TOP = 16.25, V = 0.3;
  {
    const p = new Pen(b, {a: west, b: corner}), W = length(p.f), t = 1.45, holes: Pt[][] = [];
    for (const [i, s] of CORNER_STOREYS.entries()) {
      balconyDoors(p, holes, k, {t, w: 1.14, foot: Math.max(s.floor, 3.62), head: s.head, ring: {reach: 0.6}, ...(i === 2 ? {rise: 0.57, ring: {}} : {})});
      balcony(p, k, {t, w: 1.9, top: s.floor, corbel: i ? 'brick' : 'bracket'});
    }
    archedLight(p, holes, k, {t, w: 1.3, sill: 13.35, spring: 14.3, crown: 14.95}, {bars: 'post'});
    const top: Pt[] = [[0, TOP], [0.95, TOP], [0.95, 16.85], [1.95, 16.85], [1.95, TOP], [W, TOP]], attic = [holes[holes.length - 1]];
    brickFront(p, k, [[0, 3.6], [W, 3.6], ...[...top].reverse()], holes);
    gable(p, k, {top, foot: 13.2, holes: attic, thick: V, hoist: {t, y: 15.7}});
    bands(p, 'gold', YELLOW, 0, W, holes, 0.14);
    shopFront(p, k, W, {col: 'concrete', fascia: 'canopyGlass', top: 3.6, y1: 2.75, shop: {t0: 0.35, t1: 2.75}, doors: []}, STREET);
  }
  const p = new Pen(b, {a: corner, b: north}), W = length(p.f), holes: Pt[][] = [], T1 = 3.65, G0 = 11.9, X = 6.55;
  for (const [i, s] of CORNER_STOREYS.entries()) {
    const top = i === 2;
    for (const t of [0.89, 2.49]) sashWindow(p, holes, k, {t, w: 1.12, ...s, ...(top ? {rise: 0.56, sill: s.sill, ring: {th: 0.2}} : {})});
    for (const t of [12.86, 14.32]) sashWindow(p, holes, k, {t, w: 1.08, ...s, ...(top ? {rise: 0.54, ring: {th: 0.16}} : {ring: {th: 0.18, reach: 0.68}})});
    for (const t of [5.43, 10.68]) sashWindow(p, holes, k, {t, w: 1.18, ...s});
    balconyDoors(p, holes, k, {t: 8.02, w: 1.16, foot: s.floor, head: s.head, ring: {reach: 0.6}});
    balcony(p, k, {t: 8.02, w: 2.2, top: s.floor, corbel: 'brick'});
  }
  for (const t of [8.02, 10.68]) sashWindow(p, holes, k, {t, w: 1.18, sill: 0.93, head: 3.0, ring: {reach: t < 9 ? 0.6 : Infinity}});
  // attic of the tower
  for (const t of [0.52, 2.78]) archedLight(p, holes, k, {t, w: 0.48, sill: 13.3, spring: 14.78, crown: 15.02}, {bars: 'transom', ring: {th: 0.12}});
  archedLight(p, holes, k, {t: 1.65, w: 1.08, sill: 13.28, spring: 14.7, crown: 15.24}, {bars: 'post'});
  // the gabled bay at the far end
  archedLight(p, holes, k, {t: 13.58, w: 1.66, sill: 13.45, spring: 14.88, crown: 15.1}, {bars: 'transom', posts: [13.1, 14.06]});
  // the two house doors in their blue-grey stone
  for (const t of [12.8, 14.35]) {
    holes.push(rect(t - 0.5, t + 0.5, 0.05, 3.3));
    p.slab(rect(t - 0.5, t + 0.5, 0.05, 3.3), -0.2, -0.1, 'concrete', [rect(t - 0.4, t + 0.4, 2.35, 2.85)]);
    p.face(rect(t - 0.42, t + 0.42, 2.33, 2.87), [], -0.18, k.glass);
    p.box(t - 0.04, t + 0.04, 2.35, 2.85, -0.17, -0.08, 'canopyGlass');
    p.box(t - 0.42, t + 0.42, 0.05, 1.95, -0.1, -0.05, 'canopyGlass');
    for (const e of [-0.6, 0.6]) p.box(t + e - 0.1, t + e + 0.1, 0, 3.4, 0, 0.09, 'canopyGlass');
    p.box(t - 0.5, t + 0.5, 2.1, 2.28, -0.1, 0.05, 'canopyGlass');
  }
  const E = 13.45, R = 15.9, gt: Pt[] = [[12.1, E], [12.1, 13.95], [12.35, 14.05], [12.35, 15.7], [12.65, 15.8], [13.05, 16.35], [13.05, 16.95], [14.15, 16.95], [14.15, 16.35], [14.55, 15.8], [14.95, 15.7], [14.95, 14.05], [15.2, 13.95], [15.2, E]];
  const shopTop = 3.6;
  brickFront(p, k, [[0, shopTop], [X, shopTop], [X, 0], [W, 0], [W, E], ...[...gt].reverse(), [T1, E], [T1, TOP], [0, TOP]], holes);
  gable(p, k, {top: gt, foot: 13.2, holes: [holes[holes.length - 3]], thick: 0.4});
  bands(p, 'gold', YELLOW.slice(0, 9), 0, W, holes, 0.14);
  bands(p, 'gold', [0.6, 1.6, 2.55], X, W, holes, 0.14);
  bands(p, 'gold', [14.75], 0, T1, holes, 0.14);
  p.box(-0.05, T1 + 0.05, TOP, TOP + 0.1, -0.35, 0.06, k.trim);
  // white gutter and mansard between tower and gable, and past the gable
  const roof: Slope = {eaves: E, roof: R, lean: 1.1};
  for (const [t0, t1] of [[T1, 12.05], [15.25, W]] as Pt[]) p.box(t0, t1, E - 0.18, E, 0, 0.35, k.trim);
  p.box(T1, 11.9, E - 0.4, E - 0.18, 0, 0.07, 'gold');
  mansard(p, k, roof, [[T1, 12.35], [14.95, W]]);
  // the small pointed dormer
  p.slab([[7.42, 14.1], [8.62, 14.1], [8.02, 14.95]], -0.9, 0, k.trim, [[[7.66, 14.17], [8.38, 14.17], ...archPoints(8.02, 0.72, 14.17, 14.52).reverse()]]);
  p.face([[7.6, 14.15], [8.44, 14.15], [8.02, 14.62]], [], -0.08, k.glass);
  // sides of the tower and the gable above the mansard, roofs
  p.quad([T1, E, 0], [T1, E, -4], [T1, TOP, -4], [T1, TOP, 0], k.wall);
  p.quad([0, TOP, 0], [T1, TOP, 0], [T1, TOP, -4], [0, TOP, -4], k.roof);
  p.quad([T1, TOP, -4], [T1, R, -4], [0, R, -4], [0, TOP, -4], k.wall);
  for (const [t, s] of [[12.35, 1], [14.95, -1]]) { const [u, v] = s > 0 ? [-1.1, 0] : [0, -1.1]; p.quad([t, E, u], [t, E, v], [t, 15.7, v], [t, 15.7, u], k.wall); }
  shopFrontCanal(p, k, X, shopTop);
  downpipe(p, k, 11.78, 0.3, E - 0.2);
  // party side, back and flat roof on the block's own outline
  const wall = (q: P2, r: P2, y1: number) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([q[0], 0, q[1], r[0], 0, r[1], r[0], y1, r[1], q[0], 0, q[1], r[0], y1, r[1], q[0], y1, q[1]], 3)); g.computeVertexNormals(); b.add(g, k.wall); };
  wall(back, west, R); wall(north, back, R);
  const in1 = [north, corner].map(q => [q[0] - 1.1 * 0.929, q[1] - 1.1 * 0.369] as P2);
  const flat = new T.ShapeGeometry(new T.Shape([west, in1[1], in1[0], back].map(q => new T.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2).translate(0, R, 0).toNonIndexed();
  flat.deleteAttribute('uv');
  b.add(flat, 'copper');
}

/** Bilderdijkstraat 29, the same builder's front round the block: a flat tower and a mansard range (its left half read past a tree). */
function bilderdijk29(b: BuildingTools, f: HouseFrame) {
  const p = new Pen(b, f), W = length(f), k = CORNER, holes: Pt[][] = [], T1 = 4.55, E = 13.27, TOP = 15.8;
  for (const [i, s] of CORNER_STOREYS.entries()) {
    sashWindow(p, holes, k, {t: 6.3, w: 1.16, ...s});
    if (!i) for (const t of [2.28, 3.62]) sashWindow(p, holes, k, {t, w: 1.12, ...s, ring: {reach: 0.62}});
    else {
      balconyDoors(p, holes, k, {t: 2.95, w: 1.16, foot: s.floor, head: s.head, ring: {reach: 0.6}});
      balcony(p, k, {t: 2.95, w: 3.2, top: s.floor, corbel: 'brick'});
    }
  }
  archedLight(p, holes, k, {t: 2.95, w: 1.08, sill: 13.28, spring: 14.5, crown: 15.04}, {bars: 'post'});
  brickFront(p, k, [[0, 3.6], [W, 3.6], [W, E], [T1, E], [T1, TOP], [0, TOP]], holes);
  bands(p, 'gold', YELLOW.slice(0, 9), 0, W, holes, 0.14);
  p.box(-0.02, T1 + 0.05, TOP, TOP + 0.1, -0.35, 0.06, k.trim);
  p.box(T1, W, E - 0.18, E, 0, 0.35, k.trim);
  const roof: Slope = {eaves: E, roof: 14.9, lean: 0.7};
  mansard(p, k, roof, [[T1, W]]);
  p.quad([T1, E, 0], [T1, E, -3], [T1, TOP, -3], [T1, TOP, 0], k.wall);
  p.quad([0, TOP, 0], [T1, TOP, 0], [T1, TOP, -3], [0, TOP, -3], 'copper');
  p.quad([T1, TOP, -3], [T1, 14.8, -3], [0, 14.8, -3], [0, TOP, -3], k.wall);
  p.quad([0, 0, -0.75], [0, 0, 0], [0, TOP, 0], [0, TOP, -0.75], k.wall);
  p.quad([W, 0, 0], [W, 0, -0.75], [W, E, -0.75], [W, E, 0], k.wall);
  shopFront(p, k, W, {col: 'concrete', fascia: 'concrete', top: 3.6, y1: 2.75, shop: {t0: 0.4, t1: 5.4}, doors: [{t0: 6.0, t1: 6.95, c: 'green'}]}, 'Bilderdijkstraat');
}

/** The ice-cream shop's canal side: the same pale blue fascia, doors and a window. */
function shopFrontCanal(p: Pen, k: Look, w: number, top: number) {
  shopFront(p, k, w, {col: 'concrete', fascia: 'canopyGlass', top, y1: 2.75, shop: {t0: 0.45, t1: 6.1}, doors: []}, 'Da Costakade');
}

const pui = (col: Col, fascia: Col, shop: Pt, doors: [number, number, Col][]): Pui => ({col, fascia, top: PUI_TOP, shop: {t0: shop[0], t1: shop[1]}, doors: doors.map(([t0, t1, c]) => ({t0, t1, c}))});

export function buildClercqRow(_w: number, _d: number, b: BuildingTools) {
  const R = source.nativeRings as unknown as P2[][];
  const f = (pand: number, a: number, z: number): HouseFrame => ({a: R[pand][a], b: R[pand][z]});
  redHouse(b, f(0, 4, 5), {tall: false, pui: pui('red', 'red', [1.35, 4.25], [[0.3, 1.1, 'green'], [4.5, 5.35, 'red']])});
  brownHouse(b, f(1, 10, 11), {attic: 'round', lights: [[0.83, 0.66], [4.74, 0.66]], pui: pui('concrete', 'white', [0.3, 4.0], [[4.3, 5.2, 'white']])});
  brownHouse(b, f(2, 2, 3), {attic: 'round', lights: [[0.85, 0.6], [4.5, 0.6]], pui: pui('concrete', 'white', [1.6, 4.05], [[0.45, 1.35, 'white'], [4.3, 5.2, 'white']])});
  buffHouse(b, f(3, 4, 5), {pui: pui('concrete', 'concrete', [0.45, 4.15], [[4.4, 5.25, 'concrete']])});
  brownHouse(b, f(4, 2, 3), {sash: 'frame', attic: 'round', lights: [[0.85, 1.15]], pui: pui('concrete', 'concrete', [0.5, 4.3], [[4.5, 5.35, 'ochre']])});
  brownHouse(b, f(5, 2, 3), {sash: 'frame', attic: 'transom', lights: [[0.82, 1.15], [4.8, 1.15]], pui: pui('red', 'red', [1.25, 4.25], [[0.35, 1.1, 'red'], [4.5, 5.35, 'red']])});
  redHouse(b, f(6, 2, 5), {tall: true, pui: pui('concrete', 'concrete', [1.3, 4.35], [[0.3, 1.05, 'concrete'], [4.5, 5.3, 'concrete']])});
  brownHouse(b, f(7, 0, 1), {sash: 'frame', attic: 'post', bell: true, roof: 'copper', lights: [[0.85, 0.95], [4.75, 0.95]], pui: pui('brick', 'concrete', [1.25, 4.3], [[0.4, 1.05, 'concrete'], [4.5, 5.25, 'white']])});
  brownHouse(b, f(8, 3, 4), {attic: 'post', bell: true, roof: 'copper', lights: [], pui: pui('concrete', 'brick', [1.3, 4.5], [[0.45, 1.15, 'green'], [4.65, 5.35, 'green']])});
  const c = R[9];
  cornerBlock(b, c[2], c[3], c[0], c[1]);
  rear(b, R);
}

/** What stands behind the fronts: low extensions, and Bilderdijkstraat 29, which the register files under no. 34. */
function rear(b: BuildingTools, R: P2[][]) {
  const prism = (ring: P2[], h: number, c: Col, y0 = 0) => {
    const g = new T.ExtrudeGeometry(new T.Shape(ring.map(q => new T.Vector2(q[0], -q[1]))), {depth: h - y0, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, y0, 0), n = g.index ? g.toNonIndexed() : g;
    n.deleteAttribute('uv');
    b.add(n, c);
  };
  // each plot from the house's back wall to its end
  for (const [i, a, z] of [[0, 4, 5], [1, 10, 11], [3, 4, 5]] as const) {
    const q = R[i][a], r = R[i][z], l = Math.hypot(r[0] - q[0], r[1] - q[1]), n: P2 = [(r[1] - q[1]) / l, -(r[0] - q[0]) / l], at = (s: P2, d: number): P2 => [s[0] + n[0] * d, s[1] + n[1] * d];
    prism([at(q, 14), at(r, 14), at(r, 18.2), at(q, 18.2)], 3.2, 'brick');
  }
  const p = R[3], back: P2 = p[1];
  // the front's own depth (0.75 m, and the shop's void) is left in front of the block
  bilderdijk29(b, {a: p[12], b: p[13]});
  const inset = (q: P2, d: number): P2 => [q[0] + 0.953 * d, q[1] + 0.303 * d];
  prism([inset(p[13], 0.72), p[14], back, [-24.0, -7.6], p[10], inset(p[12], 0.72)], 14.9, 'brick', 3.3);
  prism([inset(p[13], 3.5), p[14], back, [-24.0, -7.6], p[10], inset(p[12], 3.5)], 3.3, 'brick');
}
