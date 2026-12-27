/**
 * De Clercqstraat 95-109 (1905): eight houses of one builder in three designs, and their two corners with the side streets.
 * Built from amsterdam-1900/pieces.ts; the storeys are those of nos. 24-40 across the street within 0.2 m.
 *
 * Sizes were read off rectified panoramas of 2025-06-18 and 2025-07-31 (Gemeente Amsterdam, CC BY 4.0). y = 0 is the pavement.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archedDoor, archedLight, balcony, balconyDoors, bands, blockBody, brickEaves, brickFront, dormer, downpipe, flatDoor, gable, liveBay, mansard, Pen, railing, rect, sashWindow,
  shopBay, springers, zigzag, type Col, type HouseFrame, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import source from './clercq-95-109-footprints.json';

const K: Look = {wall: 'brick', arch: 'greyBrick', frame: 'frame', sash: 'frame', sill: 'concrete', iron: 'dark', trim: 'white', roof: 'red', glass: 'glass'};
const STONE: Col = 'stone', BAND: Col = 'blue', TILE: Col = 'gold', PAINT: Col = 'white', DOOR: Col = 'green';
const MAIN = 'De Clercqstraat';

export const S = [{sill: 4.5, head: 6.62, floor: 4.08}, {sill: 7.74, head: 9.94, floor: 7.38}, {sill: 11.04, head: 13.14, floor: 10.84}];
const BANDS = [4.4, 5.86, 7.64, 9.22, 10.92, 12.55];
export const FOOT = 4.0, E = 14.45, ROOF: Slope = {eaves: E, roof: 16.15, lean: 0.95};
export const length = (f: HouseFrame) => Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);

/** One column of windows: arched over a tiled field on the first two floors, straight-headed on the third. */
function windows(p: Pen, holes: Pt[][], t: number, w = 1.1, floors = S) {
  for (const [i, s] of floors.entries()) {
    if (i === 2) { sashWindow(p, holes, K, {t, w, ...s, rise: 0.03, ring: {th: 0.3, reach: w / 2 + 0.02}}); continue; }
    sashWindow(p, holes, K, {t, w, ...s, rise: 0.34, fill: TILE, ring: {th: 0.16}});
    zigzag(p, t, w - 0.1, s.head + 0.06, BAND);
    springers(p, {t, w, sill: s.sill, spring: s.head + 0.04, crown: s.head + 0.38}, STONE);
  }
}
/** One column of balcony doors, each under the slab of the next. */
export function doors(p: Pen, holes: Pt[][], t: number, w = 1.12, wide = 1.8, floors = S, corbel: 'brick' | 'bracket' = 'bracket', k: Look = {...K, sill: STONE}) {
  for (const s of floors) {
    balconyDoors(p, holes, K, {t, w, foot: s.floor + 0.02, head: s.head, rise: 0.03, ring: {th: 0.2, reach: w / 2 + 0.02}});
    balcony(p, k, {t, w: wide, top: s.floor, corbel});
  }
}

interface Shop {t0: number; t1: number; y0: number; y1: number; col: Col; fascia?: number; blocks?: boolean; tenantPand?: string}
interface Door {t0: number; t1: number; hood?: boolean; leaf?: Col; /** square-headed, a light over the leaf, no arch */ flat?: boolean; /** the top of its frame, 3.05 by default */ h?: number}
export interface Ground {paint?: Pt[]; col?: Col; shops?: Shop[]; doors?: Door[]; windows?: {t: number; w: number; sill: number; head: number; arch?: boolean; /** square-headed under a flat brick course, in few triangles */ flat?: boolean}[]; street?: string; /** openings drawn elsewhere, such as a stair porch */ open?: Pt[][]; /** arched lights over the doors and shops, drawn elsewhere */ above?: Pt[][]; /** the brick, where the house is not in the row's own */ wall?: Col; /** the top of the ground storey, FOOT by default */ foot?: number; /** real piers of wall stand beside the shop's glass on the photo: leave its width as written */ piers?: boolean}
/**
 * A shop runs the whole width of its house, as the photos show: its glass ends 0.3 m from the next door, window or stair and 0.4 m from
 * the edge of the house, and never reaches into one; two panes keep a post of 0.4 m between them. Gaps over 1.3 m hold something else and stay.
 */
export function fitShops(W: number, g: Ground, t0 = 0): Ground {
  if (g.piers || !g.shops?.length) return g;
  const solid: Pt[] = [...(g.doors ?? []).map((d): Pt => [d.t0, d.t1]), ...(g.windows ?? []).map((w): Pt => [w.t - w.w / 2, w.t + w.w / 2]), ...(g.open ?? []).map((h): Pt => [Math.min(...h.map(q => q[0])), Math.max(...h.map(q => q[0]))])];
  const shops = g.shops.map(s => {
    const m = (s.t0 + s.t1) / 2, inside = solid.some(([a, z]) => a > s.t0 && z < s.t1);
    if (inside) return s; // a door drawn within the glass, or a cellar light under it
    const l = Math.max(t0, ...solid.filter(q => (q[0] + q[1]) / 2 < m).map(q => q[1])), r = Math.min(W, ...solid.filter(q => (q[0] + q[1]) / 2 > m).map(q => q[0]));
    const before = Math.max(...g.shops!.filter(q => q !== s && q.t1 <= s.t0 + 0.1).map(q => q.t1), t0 - 1), after = Math.min(...g.shops!.filter(q => q !== s && q.t0 >= s.t1 - 0.1).map(q => q.t0), W + 1);
    const side = (gap: number, to: 'post' | 'edge' | 'door') => gap > 1.3 ? 0 : to === 'post' ? Math.max(0, gap / 2 - 0.2) : to === 'edge' ? Math.max(0, gap - 0.4) : Math.max(-0.2, gap - 0.3);
    return {...s, t0: s.t0 - side(s.t0 - Math.max(l, before), before > l ? 'post' : l === t0 ? 'edge' : 'door'), t1: s.t1 + side(Math.min(r, after) - s.t1, after < r ? 'post' : r === W ? 'edge' : 'door')};
  });
  // the painted front goes with the glass
  const paint = g.paint?.map(([a, z]): Pt => { const on = shops.filter((_, i) => g.shops![i].t1 > a && g.shops![i].t0 < z); return [Math.max(t0, Math.min(a, ...on.map(q => q.t0 - 0.15))), Math.min(W, Math.max(z, ...on.map(q => q.t1 + 0.15)))]; });
  return {...g, shops, ...(paint ? {paint} : {})};
}

/** The ground storey: brick, painted where the photos show paint, a dark plinth, the shop's opening and the arched house doors. */
export function ground(p: Pen, W: number, given: Ground, t0 = 0) {
  const g = fitShops(W, given, t0);
  const holes: Pt[][] = [];
  const wall = g.wall ?? K.wall, foot = g.foot ?? FOOT;
  for (const d of g.doors ?? []) if (d.flat) flatDoor(p, holes, K, {t0: d.t0, t1: d.t1, leaf: d.leaf ?? DOOR, h: d.h}); else archedDoor(p, holes, K, {t0: d.t0, t1: d.t1, hood: d.hood, leaf: d.leaf ?? DOOR, tile: TILE, stone: STONE});
  for (const w of g.windows ?? []) if (w.flat) { sashWindow(p, holes, K, {...w, rise: 0}); p.face(rect(w.t - w.w / 2 - 0.06, w.t + w.w / 2 + 0.06, w.head + 0.05, w.head + 0.27), [], 0.014, K.arch); } else { sashWindow(p, holes, K, {...w, rise: w.arch === false ? 0.03 : 0.3, fill: TILE, ring: {th: 0.16}}); if (w.arch !== false) springers(p, {t: w.t, w: w.w, sill: w.sill, spring: w.head + 0.04, crown: w.head + 0.34}, STONE); }
  const doorsAndWindows = [...holes];
  holes.push(...g.open ?? [], ...g.above ?? []);
  const lights = (g.windows ?? []).map(w => rect(w.t - w.w / 2, w.t + w.w / 2, w.sill, w.head)), doorways = (g.doors ?? []).map(d => rect(d.t0, d.t1, 0, d.h ?? 3.05));
  // a board under 0.3 m on the photo means that something else starts there: an awning, a lid, a raised floor
  const shops = (g.shops ?? []).map(s => ({...s, glass: s.y1, ...liveBay(s, (s.fascia ?? 0.35) < 0.3 ? s.y1 + s.fascia! : foot - 0.45, [...lights, ...doorways, ...g.open ?? [], ...g.above ?? []])}));
  for (const s of shops) holes.push(rect(s.t0, s.t1, s.y0, s.y1));
  p.face(rect(t0, W, 0, foot), holes, 0, wall);
  for (const h of doorsAndWindows) cheeks(p, h, wall);
  // paint from behind the top of the plinth up, beside and over each shop
  for (const [a, z] of g.paint ?? []) {
    const low = 0.55, top = foot - 0.38, others = holes.slice(0, holes.length - shops.length), sheet = (l: number, r: number, y0: number, y1: number) => { if (r - l > 0.12 && y1 - y0 > 0.15) p.face(rect(l, r, y0, y1), y0 === low && y1 === top ? clip(others, l, r, top, low) : [], 0.012, g.col ?? PAINT); };
    let at = a;
    for (const s of shops.filter(q => q.t1 > a && q.t0 < z).sort((q, r) => q.t0 - r.t0)) {
      const l = Math.max(a, s.t0 - 0.1), r = Math.min(z, s.t1 + 0.1); // the shop's own frame is 0.1 m wide
      sheet(at, Math.max(at, l), low, top); sheet(l, r, low, s.y0); if (r - l > 0.12 && top - s.y1 > 0.15) p.face(rect(l, r, s.y1, top), clip(g.above ?? [], l, r, top, s.y1), 0.012, g.col ?? PAINT);
      at = r;
    }
    sheet(at, z, low, top);
  }
  plinth(p, t0, W, holes);
  for (const s of shops) {
    const board = s.glass + (s.fascia ?? 0.35);
    shopBay(p, s, s.y0, s.y1, g.street ?? MAIN, s.col);
    for (const [a, z] of [[s.t0 - 0.1, s.t0], [s.t1, s.t1 + 0.1]] as Pt[]) p.box(a, z, s.y0, s.y1, 0, 0.05, s.col);
    if (s.y0 > 0.2) p.box(s.t0 - 0.1, s.t1 + 0.1, s.y0 - 0.1, s.y0, 0, 0.09, s.col);
    p.box(s.t0 - 0.1, s.t1 + 0.1, s.y1, Math.max(board, s.y1 + 0.1), 0, 0.07, s.col);
    if (s.blocks) for (const x of [s.t0 - 0.24, s.t1 + 0.02]) p.box(x, x + 0.22, s.glass + 0.02, s.glass + 0.5, 0, 0.16, STONE);
  }
}
/** Holes that fall inside a painted panel; the panels are drawn between openings or right round them. */
export const clip = (holes: Pt[][], a: number, z: number, top: number, low = 0) => holes.filter(h => h.some(q => q[0] > a) && h.some(q => q[0] < z)).map(h => h.map(([t, y]) => [Math.max(a + 0.001, Math.min(z - 0.001, t)), Math.max(low + 0.001, Math.min(top - 0.001, y))] as Pt));
/** The dark foot of the wall, broken at the doors only. */
export const plinth = (p: Pen, t0: number, t1: number, holes: Pt[][]) => bands(p, 'concrete', [0], t0, t1, holes.filter(h => Math.min(...h.map(q => q[1])) < 0.4), 0.58, 0.04);
export const cheeks = (p: Pen, ring: Pt[], wall: Col = K.wall) => ring.forEach((q, i) => { const r = ring[(i + 1) % ring.length]; p.quad([q[0], q[1], 0], [q[0], q[1], -0.24], [r[0], r[1], -0.24], [r[0], r[1], 0], wall); });

/** The common house: a window, balcony doors, a window; a white dormer or a narrow brick gable over the doors. */
function plain(b: BuildingTools, f: HouseFrame, o: {c: [number, number, number]; top: 'dormer' | 'gable'; g: Ground; pipe?: 'left' | 'right'}) {
  const p = new Pen(b, f), W = length(f), holes: Pt[][] = [], [l, m, r] = o.c, slim = o.top === 'gable', h = 0.92, top: Pt[] = [[m - h, E - 0.3], [m - h, 17.1], [m, 17.45], [m + h, 17.1], [m + h, E - 0.3]];
  windows(p, holes, l); doors(p, holes, m); windows(p, holes, r);
  const attic: Pt[][] = [];
  if (slim) {
    archedLight(p, attic, K, {t: m, w: 1.12, sill: 14.35, spring: 15.75, crown: 16.02}, {bars: 'post'});
    gable(p, K, {top, foot: E - 0.3, holes: attic, coping: STONE, hoist: {t: m, y: 16.6}});
    for (const s of [-1, 1]) { const t = m + s * h, u = s > 0 ? 0 : -1.4, v = s > 0 ? -1.4 : 0; p.quad([t, E - 0.3, u], [t, E - 0.3, v], [t, 17.1, v], [t, 17.1, u], K.wall); }
    p.quad([m - h, 17.1, 0], [m, 17.45, 0], [m, 17.45, -1.4], [m - h, 17.1, -1.4], K.roof); p.quad([m, 17.45, 0], [m + h, 17.1, 0], [m + h, 17.1, -1.4], [m, 17.45, -1.4], K.roof);
  }
  front(p, W, holes, slim ? top : null, attic);
  const spans: Pt[] = slim ? [[0, m - h], [m + h, W]] : [[0, W]];
  for (const [t0, t1] of spans) brickEaves(p, K, t0, t1, E);
  mansard(p, K, ROOF, spans);
  if (!slim) dormer(p, K, ROOF, {t: m, w: 1.2, y0: 14.5, y1: 16.05});
  ground(p, W, o.g);
  if (o.pipe) downpipe(p, {...K, sill: STONE}, o.pipe === 'left' ? 0.1 : W - 0.1, 0.3, E - 0.4);
}
/** Upper brickwork with its dark bands, and the gable's own sheet on top. */
function front(p: Pen, W: number, holes: Pt[][], top: Pt[] | null, attic: Pt[][], t0 = 0, brick: Look = K) {
  brickFront(p, brick, top ? [[t0, FOOT], [W, FOOT], [W, E], [top[top.length - 1][0], E], ...top.slice(1, -1).reverse(), [top[0][0], E], [t0, E]] : rect(t0, W, FOOT, E), [...holes, ...attic]);
  bands(p, BAND, BANDS, t0, W, holes);
}

/** The wide house: balcony doors between two narrow lights under a broad pointed gable, one window beside them. */
function wide(b: BuildingTools, f: HouseFrame, o: {m: number; win: number; g: Ground; peak?: boolean}) {
  const p = new Pen(b, f), W = length(f), holes: Pt[][] = [], m = o.m, h = 1.95, top: Pt[] = [[m - h, E - 0.3], [m - h, 17.05], ...(o.peak ? [[m - 0.25, 17.75], [m + 0.25, 17.75]] : [[m, 17.6]]) as Pt[], [m + h, 17.05], [m + h, E - 0.3]], attic: Pt[][] = [];
  windows(p, holes, o.win); doors(p, holes, m, 1.04, 1.75);
  for (const [i, s] of S.entries()) {
    for (const e of [-1, 1]) sashWindow(p, holes, K, {t: m + e * 0.98, w: 0.52, ...s, rise: 0.02, ring: {th: 0.1, reach: 0.27}});
    p.box(m - 1.5, m + 1.5, s.head + 0.27, s.head + 0.4, 0, 0.03, STONE);
    if (i < 2) for (const e of [-1, 1]) p.box(m + e * 1.4 - 0.12, m + e * 1.4 + 0.12, s.head + 0.4, s.head + 0.62, 0, 0.03, STONE);
  }
  archedLight(p, attic, K, {t: m, w: 1.12, sill: 14.25, spring: 15.85, crown: 16.15}, {bars: 'post'});
  for (const e of [-1, 1]) archedLight(p, attic, K, {t: m + e * 1.08, w: 0.56, sill: 14.25, spring: 15.6, crown: 15.8}, {bars: 'transom', ring: {th: 0.12}});
  gable(p, K, {top, foot: E - 0.3, holes: attic, coping: STONE, hoist: {t: m, y: 16.7}});
  for (const s of [-1, 1]) { const t = m + s * h, u = s > 0 ? 0 : -1.5, v = s > 0 ? -1.5 : 0; p.quad([t, E - 0.3, u], [t, E - 0.3, v], [t, 17.05, v], [t, 17.05, u], K.wall); }
  p.quad([m - h, 17.05, 0], [m, 17.6, 0], [m, 17.6, -1.5], [m - h, 17.05, -1.5], K.roof); p.quad([m, 17.6, 0], [m + h, 17.05, 0], [m + h, 17.05, -1.5], [m, 17.6, -1.5], K.roof);
  front(p, W, holes, top, attic);
  const spans = ([[0, m - h], [m + h, W]] as Pt[]).filter(([a, z]) => z - a > 0.15);
  for (const [t0, t1] of spans) brickEaves(p, K, t0, t1, E);
  mansard(p, K, ROOF, spans);
  ground(p, W, o.g);
}

/** The cut-off corner: balcony doors on every floor, a gable of its own. */
function chamfer(b: BuildingTools, f: HouseFrame, o: {horns: boolean; leaf: Col; paint: Col}) {
  const p = new Pen(b, f), W = length(f), t = W / 2, holes: Pt[][] = [], attic: Pt[][] = [];
  // ironwork in the door green: in frame black the openings check takes balcony and doors for one window, wider than this narrow wall
  doors(p, holes, t, 1.02, W - 0.04, S, 'bracket', {...K, iron: DOOR, sill: DOOR});
  const top: Pt[] = o.horns ? [[0, E - 0.3], [0, 17.15], [0.18, 17.15], [0.3, 16.75], [t, 17.45], [W - 0.3, 16.75], [W - 0.18, 17.15], [W, 17.15], [W, E - 0.3]] : [[0, E - 0.3], [0, 16.75], [t, 17.1], [W, 16.75], [W, E - 0.3]];
  archedLight(p, attic, K, {t, w: 1.0, sill: 14.3, spring: 15.5, crown: 15.8}, {bars: 'post'});
  front(p, W, holes, top, attic);
  gable(p, K, {top, foot: E - 0.3, holes: attic, coping: STONE, hoist: {t, y: 16.2}});
  p.quad([0, 14, 0], [0, 14, -1.6], [0, 16.75, -1.6], [0, 16.75, 0], K.wall); p.quad([W, 14, -1.6], [W, 14, 0], [W, 16.75, 0], [W, 16.75, -1.6], K.wall);
  p.quad([0, 16.75, 0], [W, 16.75, 0], [W, 16.75, -1.6], [0, 16.75, -1.6], K.roof);
  const door = rect(t - 0.5, t + 0.5, 0.2, 3.1), g = [door];
  p.face(rect(0, W, 0, FOOT), g, 0, K.wall);
  p.face(rect(0.08, W - 0.08, 0, 3.5), g, 0.012, o.paint);
  cheeks(p, door);
  p.slab(door, -0.24, -0.14, o.leaf, [rect(t - 0.36, t + 0.36, 0.95, 2.2), rect(t - 0.4, t + 0.4, 2.42, 3.0)]);
  for (const [y0, y1] of [[0.93, 2.22], [2.4, 3.02]]) p.face(rect(t - 0.42, t + 0.42, y0, y1), [], -0.2, K.glass);
  p.box(0, W, 0, 0.2, 0, 0.12, STONE);
}

export const point = (a: P2, z: P2, t: number): P2 => { const l = Math.hypot(z[0] - a[0], z[1] - a[1]); return [a[0] + (z[0] - a[0]) * t / l, a[1] + (z[1] - a[1]) * t / l]; };

/** A side front between t0 and the frame's end: eaves, tiled slope, blank end wall where the corner room is. */
function sideFront(p: Pen, t0: number, t1: number, cols: number[], g: Ground, dorm: number) {
  const holes: Pt[][] = [];
  for (const t of cols) windows(p, holes, t, 1.06);
  front(p, t1, holes, null, [], t0);
  brickEaves(p, K, t0, t1, E);
  mansard(p, K, ROOF, [[t0, t1]]);
  dormer(p, K, ROOF, {t: dorm, w: 1.3, y0: 14.5, y1: 16.05});
  ground(p, t1, g, t0);
}
export const chimney = (p: Pen, t0: number, t1: number) => { p.box(t0, t1, 14.5, 17.6, -1.5, -0.75, K.wall); p.box(t0 - 0.06, t1 + 0.06, 17.6, 17.75, -1.56, -0.69, STONE); };

export function buildClercq95Row(_w: number, _d: number, b: BuildingTools) {
  const R = source.nativeRings as unknown as P2[][];
  const slope = {eaves: E, roof: ROOF.roof, lean: ROOF.lean};
  // no. 95 and its corner with Elisabeth Wolffstraat
  {
    const q0: P2 = [0.96, -6.66], q1: P2 = [-0.66, -7.42], q2: P2 = [-5.07, -5.82], back: P2 = [6.54, 11.14], cut = point(back, q0, 5.17), rear: P2 = [2.27, 7.04];
    const p = new Pen(b, {a: q1, b: q2}), W = length(p.f), holes: Pt[][] = [];
    for (const t of [1.41, 3.75]) windows(p, holes, t);
    front(p, W, holes, null, []);
    brickEaves(p, K, 0, W, E); mansard(p, K, ROOF, [[0.3, W]]);
    ground(p, W, {paint: [[0, 3.55]], col: 'sandstone', piers: true, shops: [{t0: 0.98, t1: 3.05, y0: 0.7, y1: 3.4, col: 'sandstone', fascia: 0.3, blocks: true}], doors: [{t0: 3.8, t1: 4.48}]});
    chamfer(b, {a: q0, b: q1}, {horns: false, leaf: 'sandstone', paint: 'sandstone'});
    const s = new Pen(b, {a: back, b: q0}), L = length(s.f);
    sideFront(s, 5.17, L, [7.1, 8.85, 11.58, 13.87], {paint: [[5.17, L]], col: 'sandstone', street: 'Elisabeth Wolffstraat', shops: [{t0: 14.5, t1: 17.2, y0: 0.7, y1: 3.4, col: 'sandstone', fascia: 0.3}], doors: [{t0: 8.35, t1: 9.35, leaf: 'sandstone'}],
      windows: [{t: 7.1, w: 1.06, sill: 1.05, head: 3.15}, {t: 11.58, w: 1.06, sill: 1.05, head: 3.15}]}, 11.4);
    chimney(s, 16.2, 18.0);
    blockBody(b, [q0, q1, q2, [-0.08, 7.89], rear, cut], [0, 1, 5], slope, K.wall, 'copper');
    // the low wing with its brick parapet, and the long awning over the terrace
    const h: Pt[][] = [];
    for (const t of [1.7, 4.2]) sashWindow(s, h, K, {t, w: 1.0, sill: 1.05, head: 3.15, rise: 0.3, fill: TILE, ring: {th: 0.16}});
    brickFront(s, K, rect(0, 5.17, 0, 4.7), h); s.face(rect(0, 5.17, 0, 3.62), clip(h, 0, 5.17, 3.62), 0.012, 'sandstone'); plinth(s, 0, 5.17, h); s.box(0, 5.17, 4.7, 4.8, -0.25, 0.05, STONE);
    blockBody(b, [back, cut, rear, [4.04, 11.91]], [0], {eaves: 4.3, roof: 4.3, lean: 0.01}, K.wall, 'copper');
    s.run([[0, 3.72], [1.6, 3.42], [1.6, 3.25], [1.56, 3.25], [1.56, 3.38], [0, 3.66]], 0.2, L - 0.2, 'concrete');
  }
  const f = (i: number, a: number, z: number): HouseFrame => ({a: R[i][a], b: R[i][z]});
  const door = (t0: number, t1: number, hood = false): Door => ({t0, t1, hood});
  plain(b, f(1, 1, 2), {c: [1.32, 3.24, 4.99], top: 'dormer', pipe: 'right', g: {paint: [[2.2, 6]], doors: [door(0.78, 2.05, true)], windows: [{t: 3.25, w: 1.02, sill: 1.05, head: 3.2, arch: false}, {t: 4.95, w: 0.95, sill: 1.05, head: 3.2, arch: false}]}});
  wide(b, f(2, 0, 1), {m: 2.1, win: 5.1, g: {paint: [[0, 6]], piers: true, shops: [{t0: 0.72, t1: 3.8, y0: 0.7, y1: 2.72, col: PAINT, fascia: 0.7, blocks: true}], doors: [door(4.6, 5.75)]}});
  plain(b, f(3, 1, 2), {c: [1.34, 3.3, 5.0], top: 'gable', pipe: 'right', g: {paint: [[0, 6]], piers: true, shops: [{t0: 2.75, t1: 5.4, y0: 1.0, y1: 2.85, col: 'concrete', fascia: 0.45}], doors: [door(0.55, 1.95)]}});
  plain(b, f(4, 0, 1), {c: [1.28, 2.98, 4.92], top: 'gable', pipe: 'left', g: {paint: [[0, 6]], piers: true, shops: [{t0: 0.65, t1: 3.5, y0: 0.8, y1: 2.65, col: 'concrete', fascia: 0.65}], doors: [door(4.15, 5.6)]}});
  wide(b, f(5, 1, 2), {m: 3.98, win: 1.26, peak: true, g: {paint: [[0, 2.65], [5.6, 5.95]], piers: true, shops: [{t0: 2.85, t1: 5.42, y0: 0.6, y1: 3.35, col: 'green', fascia: 0.3, blocks: true}], doors: [door(0.6, 1.95, true)]}});
  plain(b, f(6, 0, 1), {c: [1.4, 3.12, 5.02], top: 'dormer', pipe: 'left', g: {paint: [[0, 5.98]], piers: true, shops: [{t0: 0.9, t1: 3.6, y0: 0.75, y1: 2.9, col: PAINT, fascia: 0.05}], doors: [door(4.4, 5.7, true)]}});
  for (const [i, a, z] of [[1, 1, 2], [2, 0, 1], [3, 1, 2], [4, 0, 1], [5, 1, 2], [6, 0, 1]] as const) {
    const q = R[i][a], r = R[i][z], l = Math.hypot(r[0] - q[0], r[1] - q[1]), n: P2 = [-(r[1] - q[1]) / l * 13.3, (r[0] - q[0]) / l * 13.3];
    blockBody(b, [q, r, [r[0] - n[0], r[1] - n[1]], [q[0] - n[0], q[1] - n[1]]], [0], slope, K.wall, 'copper');
  }
  // no. 109, its corner, the low link and the house behind it on the side street
  {
    const q0: P2 = [-38.97, 6.37], q1: P2 = [-43.35, 7.88], q2: P2 = [-44.27, 9.47], q3: P2 = [-40.5, 21.07], q4: P2 = [-39.1, 25.25], q5: P2 = [-37.12, 31.41], side = 'Agatha Dekenstraat';
    const p = new Pen(b, {a: q0, b: q1}), W = length(p.f), holes: Pt[][] = [];
    for (const t of [1.27, 3.45]) windows(p, holes, t);
    front(p, W, holes, null, []);
    brickEaves(p, K, 0, W, E); mansard(p, K, ROOF, [[0, W - 0.3]]);
    ground(p, W, {piers: true, shops: [{t0: 2.05, t1: 4.02, y0: 0.6, y1: 3.3, col: PAINT, fascia: 0.3, blocks: true}], doors: [door(0.42, 1.25)]});
    chamfer(b, {a: q1, b: q2}, {horns: true, leaf: PAINT, paint: PAINT});
    const s = new Pen(b, {a: q2, b: q3}), L = length(s.f);
    sideFront(s, 0, L, [4.62, 6.78, 9.4, 11.1], {street: side, piers: true, shops: [{t0: 1.15, t1: 3.85, y0: 0.6, y1: 3.3, col: PAINT, fascia: 0.3, blocks: true}], windows: [6.78, 9.4, 11.1].map(t => ({t, w: 1.06, sill: 1.0, head: 3.25}))}, 7.4);
    chimney(s, 1.2, 2.8);
    blockBody(b, [q0, q1, q2, q3, [-34.82, 19.11]], [0, 1, 2], slope, K.wall, 'copper');
    const l = new Pen(b, {a: q3, b: q4}), LW = length(l.f), h: Pt[][] = [];
    for (const t of [1.1, 3.05]) { sashWindow(l, h, K, {t, w: 1.0, sill: 1.0, head: 3.25, rise: 0.3, fill: TILE, ring: {th: 0.16}}); springers(l, {t, w: 1.0, sill: 1, spring: 3.29, crown: 3.59}, STONE); }
    brickFront(l, K, rect(0, LW, 0, 4.2), h); plinth(l, 0, LW, h); bands(l, BAND, [3.7], 0, LW, h);
    railing(l, {...K, iron: DOOR}, 0.1, LW - 0.1, 4.2, 0.75, 0.1);
    blockBody(b, [q3, q4, [-33.4, 23.48], [-34.7, 19.5]], [0], {eaves: 4.2, roof: 4.2, lean: 0.01}, K.wall, 'copper');
    const r = new Pen(b, {a: q4, b: q5}), RW = length(r.f), v: Pt[][] = [];
    windows(r, v, 1.4, 0.98); doors(r, v, 3.3, 1.04, 2.5, S, 'brick'); windows(r, v, 5.15, 0.98);
    front(r, RW, v, null, []);
    brickEaves(r, K, 0, RW, E); mansard(r, K, ROOF, [[0, RW]]); dormer(r, K, ROOF, {t: 3.2, w: 1.3, y0: 14.5, y1: 16.05});
    ground(r, RW, {windows: [{t: 1.4, w: 0.98, sill: 1.0, head: 3.15}, {t: 3.0, w: 0.9, sill: 1.0, head: 3.15}], doors: [{t0: 4.45, t1: 5.7}]});
    blockBody(b, [q4, q5, [-31.46, 29.44], [-24.46, 27.18], [-26.42, 21.33], [-33.4, 23.48]], [0], slope, K.wall, 'copper');
  }
}
