/**
 * De Clercqstraat 1-77 and 2-6, the older half (1898-1905): forty-odd fronts of one kind. Three windows wide, balcony doors on one of them, a brick
 * gable or a dormer over the doors. What differs per house is where the columns stand, the heads over the windows, the gable's outline and the shop.
 * `house` below draws one; the pieces are those of amsterdam-1900/pieces.ts and clercq-84-builder.ts.
 *
 * Read off rectified panoramas of 2025-06-18 to 2025-07-31; nos. 29-43 and 69 stood in scaffolding or behind a tram then and are from 2021 to 2023
 * (Gemeente Amsterdam, CC BY 4.0). On the south side the numbers rise from left to right, seen from the street.
 * Not measured, repeated from their neighbours: the bays behind the trees in the Bilderdijkstraat, no. 2's side front above the first floor.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archedLight, balcony, balconyDoors, bayWindow, blockBody, consoleCornice, curve, Pen, rect, sashWindow, tripleDoors, type Col, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {length, point as along, type Ground} from './clercq-95-builder';
import {eaves} from './clercq-79-builder';
import {arched, body, crown, finish, point, type Floor, type Gable, type Rest} from './clercq-84-builder';
import {flatDormer} from './clercq-even-builder';

const RED: Look = {wall: 'brick', arch: 'greyBrick', frame: 'frame', sash: 'frame', sill: 'stone', iron: 'dark', trim: 'white', roof: 'slate', glass: 'glass'};
const STONE: Col = 'stone', PAINT: Col = 'white', GREY: Col = 'concrete', TRIM: Col = 'ochre', WOOD: Col = 'bronze', TERRA: Col = 'red', BARE = {rise: 0.03, ring: {th: 0.02}};
/** `t` along the front; `door` the lowest floor with balcony doors (0 the first), a plain window below it. */
interface Column {t: number; w?: number; door?: number; wide?: number; /** a small french balcony on the first floor */ slim?: boolean}
interface House extends Omit<Rest, 'k' | 'gables'> {k?: Look; S: Floor[]; cols: Column[]; heads: 'ears' | 'keys' | 'tiles' | 'plain'; gables?: Gable[]; party?: number[]; bare?: boolean; /** wider bars on the balconies of a side street */ bars?: number}
function house(b: BuildingTools, a: P2, z: P2, o: House, more?: (p: Pen, W: number) => void) {
  const p = new Pen(b, {a, b: z}), W = length(p.f), holes: Pt[][] = [], k = o.k ?? RED;
  for (const c of o.cols) for (const [i, s] of o.S.entries()) {
    const w = c.w ?? 1.1, square = o.heads !== 'tiles' && (i === o.S.length - 1 || o.heads === 'keys');
    if (c.door !== undefined && i >= c.door) {
      if (w > 1.6) tripleDoors(p, holes, k, {t: c.t, w, foot: s.floor + 0.05, head: s.head}); else balconyDoors(p, holes, k, {t: c.t, w, foot: s.floor + 0.02, head: s.head, ...BARE});
      balcony(p, k, {t: c.t, w: c.wide ?? (w > 1.6 ? w + 0.7 : c.slim && !i ? w + 0.25 : 1.85), top: s.floor, corbel: 'bracket', gap: o.bars});
    } else if (o.heads === 'ears' || o.heads === 'tiles') { arched(p, holes, k, c.t, w, s, {square, ears: o.heads === 'tiles' ? TERRA : STONE}); continue; } else sashWindow(p, holes, k, {t: c.t, w, sill: s.sill, head: s.head, ...BARE});
    if (o.heads === 'keys') key(p, k, c.t, w, s.head); else if (o.heads === 'plain') p.face(rect(c.t - w / 2 - 0.04, c.t + w / 2 + 0.04, s.head + 0.08, s.head + 0.34), [], 0.014, k.arch); else crown(p, k, c.t, w, s.head, square || w > 1.6, o.heads === 'tiles' ? TERRA : STONE);
  }
  more?.(p, W);
  finish(p, holes, {...o, k, slope: o.slope, gables: o.gables});
  if (!o.bare) body(b, p.f, k, o.party ?? [], o.slope);
}
/** A flat brick head with a white keystone. */
function key(p: Pen, k: Look, t: number, w: number, y: number) { p.face(rect(t - w / 2 - 0.05, t + w / 2 + 0.05, y + 0.08, y + 0.3), [], 0.014, k.arch); p.face([[t - 0.09, y + 0.05], [t + 0.09, y + 0.05], [t + 0.14, y + 0.42], [t - 0.14, y + 0.42]], [], 0.03, TRIM); }
const light = (p: Pen, k: Look, t: number, w: number, sill: number, head: number, n = 1) => (attic: Pt[][]) => { for (let i = 0; i < n; i++) sashWindow(p, attic, k, {t: t - w / 2 + w / n * (i + 0.5), w: w / n - 0.02, sill, head, ...BARE}); };
type Lights = (p: Pen, k: Look) => (attic: Pt[][]) => void;
/** The gables need the front they stand on: they are given as makers and bound here. */
interface Top {l: number; r: number; top: number; shape: 'column' | 'steps' | 'point' | 'volutes' | 'crown'; sh?: number; lights: Lights; hoist?: boolean}
function outline(g: Top, e: number): Pt[] {
  const {l, r, top} = g, m = (l + r) / 2, sh = g.sh ?? top - 0.45;
  if (g.shape === 'point') return point(l, r, sh, top, e);
  if (g.shape === 'column') return [[l, e], [l, top - 0.4], [l + 0.28, top - 0.4], [l + 0.28, top], [r - 0.28, top], [r - 0.28, top - 0.4], [r, top - 0.4], [r, e]];
  if (g.shape === 'crown') { const q = (r - l) * 0.29; return [[l, e], [l, sh], [m - q - 0.18, top - 1.1], [m - q - 0.18, top - 0.55], [m - q * 0.55, top - 0.55], [m - q * 0.55, top], [m + q * 0.55, top], [m + q * 0.55, top - 0.55], [m + q + 0.18, top - 0.55], [m + q + 0.18, top - 1.1], [r, sh], [r, e]]; }
  if (g.shape === 'volutes') return [[l - 0.75, e], [l - 0.75, e + 0.12], ...curve([l - 0.75, e + 0.12], [l, sh], 0), [l, sh], [l, top], [r, top], [r, sh], ...curve([r, sh], [r + 0.75, e + 0.12], 1), [r + 0.75, e + 0.12], [r + 0.75, e]];
  const n = 4, L: Pt[] = [], R: Pt[] = [], w = (r - l) / 2, h = (top - sh) / (n - 1);
  for (let i = 0; i < n; i++) { const x = w * (1 - i / n), y = sh + h * i; L.push([m - x, i ? y - h : e], [m - x, y]); R.unshift([m + x, y], [m + x, i ? y - h : e]); }
  return [...L, ...R];
}
const gab = (b: BuildingTools, a: P2, z: P2, e: number, k: Look, g: Top[], coping: Col = STONE): Gable[] => { const p = new Pen(b, {a, b: z}); return g.map(v => { const line = outline(v, e); return {l: line[0][0], r: line[line.length - 1][0], shoulder: line[1][1], line, coping, lights: v.lights(p, k), ...(v.hoist === false ? {} : {hoist: v.top - 0.75})}; }); };
const flat = (t: number, w: number, sill: number, head: number, n = 1): Lights => (p, k) => light(p, k, t, w, sill, head, n);
const round = (t: number, w: number, sill: number, spring: number): Lights => (p, k) => attic => archedLight(p, attic, k, {t, w, sill, spring, crown: spring + w * 0.42}, {bars: 'post'});
const shop = (t0: number, t1: number, col: Col = GREY, y0 = 0.5, y1 = 2.8, fascia = 0.45) => ({t0, t1, y0, y1, col, fascia});
const at = (t0: number, leaf?: Col, w = 0.8) => ({t0, t1: t0 + w, ...(leaf ? {leaf} : {})});

/** Nos. 59 to 77. */
export function buildClercq59Row(_w: number, _d: number, b: BuildingTools) {
  const S: Floor[] = [{sill: 4.42, head: 6.5, floor: 4.06}, {sill: 7.55, head: 9.68, floor: 7.1}, {sill: 10.75, head: 12.85, floor: 10.35}], slope: Slope = {eaves: 14.35, roof: 15.6, lean: 0.9}, e = slope.eaves;
  const lip = (p: Pen, t0: number, t1: number) => { p.box(t0, t1, e - 0.32, e, 0, 0.34, TRIM); const n = Math.max(1, Math.round((t1 - t0) / 0.42)), w = (t1 - t0) / n; for (let i = 0; i < n; i++) p.face([[t0 + w * i, e - 0.32], [t0 + w * (i + 0.5), e - 0.72], [t0 + w * (i + 1), e - 0.32]], [], 0.05, TERRA); };
  const DARK: Look = {...RED, wall: 'greyBrick'}, PALE: Look = {...RED, wall: 'sandstone', sash: 'bronze'}, F: P2[] = [[-1.19, -13.38], [-6.73, -11.4], [-12.4, -9.37], [-18.05, -7.35], [-23.7, -5.33], [-29.35, -3.31], [-35.11, -1.25], [-40.8, 0.78], [-46.38, 2.78], [-52.11, 4.82], [-62.97, 8.7]];
  const one = (i: number, cols: Column[], tops: Top[], g: Ground, o: Partial<House> = {}) => house(b, F[i], F[i + 1], {S, cols, heads: 'tiles', slope, lip, g, gables: gab(b, F[i], F[i + 1], e, o.k ?? RED, tops), ...o});
  one(0, [{t: 1.2, w: 1.05}, {t: 3.0, w: 1.05, door: 0, slim: true}, {t: 4.85, w: 1.05}], [{l: 0.35, r: 3.95, sh: 14.95, top: 17.4, shape: 'crown', lights: flat(2.12, 1.7, 13.95, 15.0, 3)}], {col: WOOD, shops: [shop(0.7, 4.4, WOOD, 0.5, 2.7, 0.7)], doors: [at(4.85, WOOD)]}, {pipe: 4.25});
  one(1, [{t: 1.45, w: 1.12}, {t: 4.15, w: 2.45, door: 0}], [{l: 2.75, r: 5.5, sh: 15.3, top: 16.85, shape: 'crown', lights: flat(4.12, 0.9, 14.7, 16.0)}], {paint: [[1.6, 5.7]], shops: [shop(1.85, 5.5, PAINT, 0.6, 2.9, 0.6)], doors: [at(0.12, WOOD, 0.7), at(0.88, WOOD, 0.65)]}, {dormers: [{t: 1.0, w: 0.75}]});
  one(2, [{t: 1.22, w: 1.15}, {t: 3.1, door: 0, slim: true, w: 1.1}, {t: 4.95, w: 1.15}], [{l: 2.3, r: 3.95, top: 16.75, shape: 'column', lights: flat(3.12, 0.85, 14.5, 15.9)}], {col: GREY, paint: [[0, 6]], shops: [shop(0.2, 4.1, GREY, 0.45, 2.7, 0.8)], doors: [at(4.5), at(5.3, undefined, 0.6)]}, {pipe: 0.12});
  one(3, [{t: 1.32, w: 1.15}, {t: 3.2, w: 1.1, door: 0, slim: true}, {t: 5.05, w: 1.15}], [{l: 2.4, r: 4.05, top: 16.75, shape: 'column', lights: flat(3.22, 0.85, 14.5, 15.85)}], {col: GREY, paint: [[0, 6]], shops: [shop(2.6, 5.6, GREY, 0.45, 2.8, 0.6)], doors: [at(0.7, undefined, 1.2)]});
  one(4, [{t: 2.32, w: 2.45, door: 0}, {t: 4.98, w: 1.05}], [{l: 0.3, r: 4.4, sh: 14.7, top: 16.95, shape: 'crown', lights: flat(2.35, 0.85, 14.1, 15.25)}], {shops: [shop(1.0, 3.6, PAINT, 0.75, 3.1, 0.1)], doors: [at(4.4, undefined, 1.1)]}, {pipe: 5.88});
  one(5, [{t: 1.15, w: 1.12}, {t: 3.05, w: 1.12, door: 0, slim: true}, {t: 4.9, w: 1.12}], [{l: 1.95, r: 6.05, sh: 15.1, top: 17.45, shape: 'crown', lights: flat(4.0, 1.8, 14.25, 15.45, 3)}], {paint: [[0.05, 6.0]], shops: [shop(2.35, 5.7, PAINT, 0.6, 2.9, 0.5)], doors: [at(0.4, PAINT), at(1.4, PAINT, 0.7)]}, {pipe: 0.1});
  const P: Partial<House> = {k: PALE, heads: 'ears', lip: (p, t0, t1) => eaves(p, t0, t1, e)};
  one(6, [{t: 1.3, w: 1.15}, {t: 3.05, door: 0}, {t: 5.05, w: 1.15}], [{l: 2.05, r: 4.1, top: 17.0, shape: 'crown', sh: 15.9, lights: round(3.08, 1.0, 14.2, 15.2)}], {col: GREY, paint: [[0, 6.04]], shops: [shop(0.4, 3.5, GREY)], doors: [at(3.8, PAINT, 0.7), at(4.95, 'red')]}, P);
  one(7, [{t: 1.4, w: 1.15}, {t: 3.4, door: 0}, {t: 5.25, w: 1.1}], [{l: 1.65, r: 5.2, sh: 15.05, top: 17.4, shape: 'crown', lights: (p, k) => attic => { for (const [t, w, h] of [[2.45, 0.55, 15.0], [3.42, 0.9, 15.35], [4.4, 0.55, 15.0]]) light(p, k, t, w, 14.1, h)(attic); }}], {col: GREY, paint: [[0, 5.93]], shops: [shop(2.6, 5.6, GREY)], doors: [at(0.1, 'red', 0.7), at(1.1, 'red', 0.7)]}, P);
  one(8, [{t: 1.45, w: 1.15}, {t: 3.4, door: 0}, {t: 5.2, w: 1.15}], [{l: 2.75, r: 4.05, top: 16.85, shape: 'column', lights: round(3.4, 0.95, 14.0, 15.1)}], {col: GREY, paint: [[0, 6.08]], shops: [shop(1.6, 5.8, GREY)], doors: [at(0.3)]}, P);
  // no. 77, the corner with its stepped gables
  {
    const c0 = F[10], c1: P2 = [-63.92, 10.89], end: P2 = [-62.3, 14.93], k = DARK, corner = (p: Pen, t0: number, t1: number) => { eaves(p, t0, t1, e); };
    house(b, F[9], c0, {k, S, slope, heads: 'ears', lip: corner, bare: true, ends: [0, slope.lean], cols: [{t: 1.45}, {t: 3.35}, {t: 6.55, w: 1.2}, {t: 9.9, w: 1.15}], dormers: [{t: 3.5, w: 0.85}, {t: 9.5, w: 0.85}], gables: gab(b, F[9], c0, e, k, [{l: 5.4, r: 7.75, sh: 15.7, top: 18.0, shape: 'steps', lights: round(6.58, 1.0, 14.35, 15.3)}]),
      g: {col: TRIM, paint: [[0, 11.53]], shops: [shop(0.7, 4.1, TRIM, 0.45, 2.65, 0.95), shop(4.7, 7.6, TRIM, 0.45, 2.65, 0.95), shop(8.2, 11.1, TRIM, 0.45, 2.65, 0.95)]}});
    const c = length({a: c0, b: c1});
    house(b, c0, c1, {k: {...k, iron: 'green', sill: 'green'}, S, slope, heads: 'ears', bare: true, cols: [{t: c / 2, w: 1.15, door: 0, wide: c - 0.1}], gables: gab(b, c0, c1, e, k, [{l: 0, r: c, sh: 15.6, top: 18.2, shape: 'steps', lights: round(c / 2, 0.95, 14.35, 15.3)}]), g: {col: TRIM, paint: [[0, c]], doors: [at(c / 2 - 0.5, undefined, 1.0)]}});
    house(b, c1, end, {k, S, slope, heads: 'ears', lip: corner, bare: true, ends: [slope.lean, 0], cols: [{t: 0.85, w: 1.15}, {t: 2.85, w: 1.15}], g: {street: 'Bilderdijkkade', col: TRIM, paint: [[0, 2.95]], shops: [shop(0.35, 2.7, TRIM, 0.6, 2.65, 0.95)], doors: [at(3.2)]}});
    blockBody(b, [F[9], c0, c1, end, [-52.99, 11.59]], [0, 1, 2], {eaves: e, roof: slope.roof, lean: slope.lean}, k.wall, 'copper');
  }
}

/** What nos. 35 to 51 share: grey shop fronts, balustraded white bands, one arched attic window in a brick column. */
function common(b: BuildingTools) {
  const HIGH: Floor[] = [{sill: 4.88, head: 6.85, floor: 4.3}, {sill: 7.9, head: 9.85, floor: 7.4}, {sill: 10.85, head: 12.85, floor: 10.4}], LOW: Floor[] = [{sill: 4.55, head: 6.4, floor: 4.1}, {sill: 7.2, head: 9.1, floor: 6.8}, {sill: 10.1, head: 12.0, floor: 9.65}];
  const hi: Slope = {eaves: 14.2, roof: 15.5, lean: 0.9}, lo: Slope = {eaves: 13.3, roof: 14.7, lean: 0.9};
  const band = (e: number) => (p: Pen, t0: number, t1: number) => { p.box(t0, t1, e - 0.62, e, 0, 0.12, TRIM); p.box(t0, t1, e - 0.12, e, 0, 0.36, TRIM); p.box(t0, t1, e - 0.8, e - 0.62, 0, 0.05, 'greyBrick'); };
  const F: P2[] = [[-13.27, 2.08], [-18.55, 3.96], [-24.47, 6.05], [-30.39, 8.21], [-35.78, 10.15], [-41.17, 12.11], [-46.55, 14.07], [-51.94, 16.03]];
  const grey = (o: Partial<Ground>): Ground => ({col: GREY, paint: [[0, 6.3]], ...o});
  const col = (m: number, high: boolean): Top => ({l: m - 1.05, r: m + 1.05, top: high ? 16.3 : 15.35, shape: 'column', lights: round(m, 1.05, high ? 13.75 : 12.8, high ? 14.95 : 14.0)});
  const one = (a: P2, z: P2, m: [number, number, number], high: boolean, g: Ground, o: Partial<House> = {}, from = 1) => { const s = high ? hi : lo; house(b, a, z, {S: high ? HIGH : LOW, slope: s, lip: band(s.eaves), heads: 'ears', bars: high ? undefined : 0.21, cols: [{t: m[0], w: 1.12}, {t: m[1], door: from}, {t: m[2], w: 1.12}], gables: gab(b, a, z, s.eaves, RED, [col(m[1], high)]), g: {...g, paint: [[0, length({a, b: z})]]}, ...o}); };
  return {hi, lo, HIGH, LOW, band, F, grey, col, one};
}
/** Nos. 29 to 41. */
export function buildClercq29Row(_w: number, _d: number, b: BuildingTools) {
  const {hi, HIGH, one, F, grey, band} = common(b);
  // nos. 29 to 33, dark brick, the corner with the Da Costakade
  {
    const k: Look = {...RED, wall: 'sandstone'}, q0: P2 = [1.02, 6.29], c0: P2 = [2.87, -0.86], c1: P2 = [2.09, -2.38], c2: P2 = [0.53, -3.07], end: P2 = [-13.26, 2.03], s: Slope = {eaves: 14.8, roof: 16.0, lean: 0.9}, S: Floor[] = [{sill: 5.4, head: 7.3, floor: 4.95}, {sill: 8.2, head: 10.2, floor: 7.75}, {sill: 11.15, head: 13.1, floor: 10.7}];
    const peak = (l: number, r: number): Pt[] => { const m = (l + r) / 2; return [[l, s.eaves], [l, 16.8], [l + 0.45, 16.8], [m - 0.18, 18.4], [m + 0.18, 18.4], [r - 0.45, 16.8], [r, 16.8], [r, s.eaves]]; };
    const G = (a: P2, z: P2, l: number, r: number): Gable[] => [{l, r, shoulder: 16.8, line: peak(l, r), coping: 'stone', hoist: 17.3, lights: light(new Pen(b, {a, b: z}), k, (l + r) / 2, 1.9, 14.1, 15.85, 2)}], lip = (p: Pen, t0: number, t1: number) => { p.box(t0, t1, 14.35, 14.8, 0, 0.3, TRIM); p.box(t0, t1, 13.8, 14.35, 0, 0.07, 'greyBrick'); };
    const g = (o: Ground): Ground => ({paint: [], ...o});
    house(b, q0, c0, {k, S, slope: s, lip, heads: 'ears', bare: true, ends: [0, s.lean], cols: [{t: 1.6}, {t: 3.55}, {t: 5.35}], gables: G(q0, c0, 2.9, 6.05), g: g({street: 'Da Costakade', paint: [[0.1, 7.39]], shops: [shop(2.75, 6.4, PAINT, 0.6, 2.75, 0.8)], doors: [at(0.8)]})});
    for (const [a, z] of [[c0, c1], [c1, c2]] as [P2, P2][]) { const c = length({a, b: z}); house(b, a, z, {k: {...k, iron: 'green', sill: 'green'}, S, slope: s, heads: 'ears', bare: true, cols: [{t: c / 2, w: 1.05, door: 0, wide: c - 0.08}], gables: [{l: 0, r: c, shoulder: 17.2, line: [[0, s.eaves], [0, 17.2], [c, 17.2], [c, s.eaves]], hoist: 16.7, lights: light(new Pen(b, {a, b: z}), k, c / 2, 1.0, 14.0, 15.7)}], g: g({paint: [[0, c]], shops: [shop(0.2, c - 0.2, PAINT, 0.6, 2.75, 0.8)]})}); }
    house(b, c2, end, {k, S, slope: s, lip, heads: 'ears', bare: true, ends: [s.lean, 0], cols: [{t: 1.25, w: 1.15}, {t: 8.05, w: 1.15}, {t: 9.92, w: 1.15}, {t: 13.1, w: 1.15}], gables: G(c2, end, 7.45, 10.6), g: g({paint: [[0, 14.7]], shops: [shop(0.7, 4.0, PAINT, 0.6, 2.75, 0.8), shop(6.2, 9.0, PAINT, 0.6, 2.75, 0.8), shop(11.4, 14.3, PAINT, 0.6, 2.75, 0.8)], doors: [at(4.5, undefined, 1.1), at(10.0, PAINT)]})});
    blockBody(b, [q0, c0, c1, c2, end, [-10.53, 9.53], [-5.2, 5.6]], [0, 1, 2, 3], {eaves: s.eaves, roof: s.roof, lean: s.lean}, k.wall, 'copper');
  }
  one(F[0], F[1], [1.4, 3.15, 5.0], true, grey({shops: [shop(1.0, 4.4)], doors: [at(4.75)]}), {pipe: 0.15}, 0);
  one(F[1], F[2], [1.72, 3.45, 5.25], true, grey({shops: [shop(1.7, 5.0)], doors: [at(5.3), at(0.6)]}), {}, 0);
  one(F[2], F[3], [1.75, 3.25, 5.0], true, grey({shops: [shop(0.7, 4.7)], doors: [at(4.95)]}), {pipe: 6.05}, 0);
  // no. 41, white blocks, checked brick under round heads and a broad stepped gable
  { const m = 2.88, g: Top = {l: 0.75, r: 5.0, sh: 14.9, top: 17.0, shape: 'steps', lights: round(m, 1.9, 14.05, 15.35)};
    house(b, F[3], F[4], {S: HIGH, slope: hi, lip: band(hi.eaves), heads: 'ears', cols: [{t: 1.12, w: 1.15}, {t: m, door: 0}, {t: 4.62, w: 1.15}], gables: gab(b, F[3], F[4], hi.eaves, RED, [g]), g: grey({paint: [[0, 5.73]], shops: [shop(1.6, 4.4)], doors: [at(0.5), at(4.7)]})}, (p, W) => { for (const s of HIGH) { p.box(0, W, s.sill - 0.42, s.sill - 0.28, 0, 0.02, TRIM); for (const t of [1.12, 4.62]) p.face([[t - 0.12, s.head + 0.18], [t + 0.12, s.head + 0.18], [t + 0.16, s.head + 0.58], [t - 0.16, s.head + 0.58]], [], 0.035, TRIM); } }); }
}

/** Nos. 43 to 51 and the pand's run down the Bilderdijkstraat, in no. 43's own frame. */
export function buildClercq43Row(_w: number, _d: number, b: BuildingTools) {
  const {lo, LOW, band, F: G, grey, col, one} = common(b), F = G.map(([x, z]): P2 => [x + 33.758, z - 24.08]);
  one(F[4], F[5], [1.25, 3.05, 4.8], false, grey({shops: [shop(1.7, 5.3)], doors: [at(0.5)]}));
  one(F[5], F[6], [1.5, 3.3, 5.05], false, grey({shops: [shop(0.7, 4.6)], doors: [at(4.8)]}), {pipe: 5.6});
  one(F[6], F[7], [1.7, 3.45, 5.12], false, grey({shops: [shop(1.9, 4.9)], doors: [at(0.2), at(1.0, undefined, 0.7)]}));
  // nos. 49 and 51, the corner of the Bilderdijkstraat, and three more houses of the same design down that street
  {
    const c0: P2 = [-28.88, -4.14], c1: P2 = [-30.36, -2.41], s1: P2 = [-32.01, 11.96], s2: P2 = [-32.88, 24.03], s3: P2 = [-33.39, 39.35], s4: P2 = [-33.18, 57.47], side = 'Bilderdijkstraat', c = length({a: c0, b: c1}), lip = band(lo.eaves);
    house(b, F[7], c0, {S: LOW, slope: lo, lip, heads: 'ears', bare: true, ends: [0, lo.lean], cols: [{t: 1.9, w: 1.12}, {t: 3.72, door: 1}, {t: 5.5, w: 1.12}, {t: 7.7, w: 0.95}, {t: 9.1, w: 0.95}, {t: 10.45, w: 0.95}], gables: gab(b, F[7], c0, lo.eaves, RED, [col(3.72, false)]), dormers: [{t: 9.1, w: 1.15}], g: grey({paint: [[0, 11.4]], shops: [shop(1.1, 4.9), shop(7.8, 10.8)], doors: [at(5.35), at(6.75)]})});
    house(b, c0, c1, {k: {...RED, iron: 'green', sill: 'green'}, S: LOW, slope: lo, heads: 'ears', bare: true, cols: [{t: c / 2, door: 1, wide: c - 0.2}], gables: [{l: 0, r: c, shoulder: 16.2, line: [[0, lo.eaves], [0, 16.2], [c, 16.2], [c, lo.eaves]], coping: 'stone', hoist: 15.8, lights: round(c / 2, 1.05, 13.0, 14.6)(new Pen(b, {a: c0, b: c1}), RED)}], g: grey({paint: [[0, c]], shops: [shop(0.3, c - 0.3)]})});
    const run = (a: P2, z: P2, cols: Column[], tops: Top[], g: Partial<Ground>, o: Partial<House> = {}) => house(b, a, z, {S: LOW, slope: lo, lip, heads: 'plain', bare: true, bars: 0.3, cols, gables: gab(b, a, z, lo.eaves, RED, tops), g: grey({street: side, paint: [[0, length({a, b: z})]], ...g}), ...o});
    run(c1, s1, [{t: 4.1, w: 0.95}, {t: 5.42, w: 0.95}, {t: 7.3, w: 1.12}, {t: 9.05, door: 1}, {t: 10.9, w: 1.12}, {t: 13.25, w: 1.12}], [col(9.05, false)], {shops: [shop(0.8, 5.8), shop(6.6, 10.6)], doors: [at(10.85), at(12.45)]}, {ends: [lo.lean, 0], pipe: 12.05});
    run(s1, s2, [{t: 0.62, door: 1, w: 1.05, wide: 1.2}, {t: 2.35, w: 1.12}, {t: 4.75, w: 1.12}, {t: 6.55, door: 1}, {t: 8.4, w: 1.12}, {t: 10.75, w: 1.12}], [{l: 0.02, r: 1.65, top: 15.35, shape: 'column', lights: flat(0.82, 0.95, 12.9, 14.4)}, {l: 4.0, r: 9.1, sh: 14.5, top: 16.6, shape: 'crown', lights: round(6.55, 1.05, 13.0, 14.3)}], {shops: [shop(0.4, 2.9), shop(5.0, 8.9), shop(9.6, 11.9)], doors: [at(3.95)]});
    run(s2, s3, [{t: 0.62, door: 1, w: 1.05, wide: 1.2}, {t: 2.25, w: 1.12}, {t: 4.65, w: 1.12}, {t: 6.42, door: 1}, {t: 8.3, w: 1.12}, {t: 10.65, w: 1.12}, {t: 12.45, door: 1}, {t: 14.25, w: 1.12}], [col(6.42, false)], {shops: [shop(4.7, 9.0), shop(9.8, 13.8)], doors: [at(2.1), at(3.7), at(14.2)]}, {dormers: [{t: 0.95, w: 1.15}, {t: 12.45, w: 1.15}], pipe: 3.35});
    run(s3, s4, [{t: 1.25, w: 1.12}, {t: 3.05, door: 1}, {t: 4.85, w: 1.12}, {t: 7.3, w: 1.12}, {t: 9.15, door: 1}, {t: 11.0, w: 1.12}, {t: 13.3, w: 1.12}, {t: 15.2, door: 1}, {t: 17.0, w: 1.12}], [col(3.05, false), col(9.15, false)], {shops: [shop(1.4, 5.6), shop(6.6, 11.2), shop(13.7, 17.6)], doors: [at(0.4), at(12.6)]}, {dormers: [{t: 15.2, w: 1.15}], pipe: 12.1});
    const roof = {eaves: lo.eaves, roof: lo.roof, lean: lo.lean};
    blockBody(b, [F[7], c0, c1, s1, s2, s3, s4, [-21.24, 56.97], [-19.84, 23.92], [-18.24, 10.52], [-11.72, 9.69]], [0, 1, 2, 3, 4, 5], roof, 'brick', 'copper');
    blockBody(b, [[-19.84, 23.92], [-21.24, 56.97], [-4.08, 55.9], [8.92, 53.77], [9.09, 34.34], [0.57, 34.08], [-1.74, 27.99], [-1.29, 13.53], [-11.72, 9.82], [-18.24, 10.62]], [], {eaves: 4, roof: 4, lean: 0.01}, 'brick', 'copper');
  }
}

/** Nos. 17 to 27. */
export function buildClercq17Row(_w: number, _d: number, b: BuildingTools) {
  const S: Floor[] = [{sill: 4.3, head: 6.15, floor: 4.04}, {sill: 7.2, head: 9.1, floor: 6.75}, {sill: 10.15, head: 12.1, floor: 9.8}], slope: Slope = {eaves: 13.95, roof: 14.95, lean: 0.9}, e = slope.eaves, F: P2[] = [[2.02, -6.88], [-6.54, -3.79], [-12.23, -1.74], [-17.93, 0.31], [-23.53, 2.48], [-29.21, 4.48], [-35.01, 6.53]];
  const lip = (p: Pen, t0: number, t1: number) => eaves(p, t0, t1, e), base = {S, slope, lip, heads: 'ears' as const, plainDormers: true}, east: P2 = [4.08, 4.08], c0: P2 = [3.67, -5.67], c = length({a: c0, b: F[0]});
  // no. 17: the corner wall stands up square, its flanks slope down on both sides
  const flank = (l: number, r: number, up: boolean): Gable => ({l, r, shoulder: 15, line: up ? [[l, e], [l, e + 0.4], [r, 16.45], [r, e]] : [[l, e], [l, 16.45], [r, e + 0.4], [r, e]], coping: STONE, lights: () => {}}), white = (o: Ground, W: number): Ground => ({paint: [[0, W]], ...o});
  house(b, east, c0, {...base, bare: true, cols: [{t: 2.55}, {t: 5.35}, {t: 7.65}], gables: [flank(7.6, 9.75, true)], dormers: [{t: 3.9, w: 0.9}, {t: 6.4, w: 0.9}], pipe: 1.0, g: {street: 'Da Costakade', paint: [[2.9, 9.76]], shops: [shop(6.6, 9.2, PAINT, 0.7, 2.9, 0.2)], windows: [{t: 3.85, w: 1.0, sill: 1.1, head: 3.05, arch: false}, {t: 5.35, w: 1.0, sill: 1.1, head: 3.05, arch: false}], doors: [at(2.0)]}});
  house(b, c0, F[0], {...base, k: {...RED, iron: 'green', sill: 'green'}, bare: true, cols: [{t: c / 2, w: 1.0, door: 0, wide: 1.4}], gables: [{l: 0, r: c, shoulder: 16.45, line: [[0, e], [0, 16.45], [c, 16.45], [c, e]], coping: STONE, hoist: 15.9, lights: light(new Pen(b, {a: c0, b: F[0]}), RED, c / 2, 1.0, 13.35, 14.75)}], g: white({doors: [at(c / 2 - 0.5, 'blue', 1.0)]}, c)});
  house(b, F[0], F[1], {...base, bare: true, cols: [{t: 2.45}, {t: 5.7}, {t: 7.75}], gables: [flank(0, 2.5, false)], dormers: [{t: 3.85, w: 1.5}, {t: 7.75, w: 0.95}], pipe: 8.95, g: white({shops: [shop(0.7, 4.3, PAINT, 0.7, 2.9, 0.2)], windows: [5.7, 7.7].map(t => ({t, w: 1.0, sill: 1.1, head: 3.05, arch: false}))}, 9.1)});
  blockBody(b, [east, c0, F[0], F[1], [-2.87, 6.58]], [0, 1, 2], {eaves: e, roof: slope.roof, lean: slope.lean}, 'brick', 'copper');
  const one = (i: number, cols: Column[], tops: Top[], g: Ground, o: Partial<House> = {}) => house(b, F[i], F[i + 1], {...base, cols, gables: gab(b, F[i], F[i + 1], e, RED, tops), g, ...o});
  one(1, [{t: 1.5, w: 1.08}, {t: 2.9, w: 1.08}, {t: 5.05, w: 1.0, door: 0, wide: 1.7}], [{l: 0.75, r: 3.75, sh: 14.35, top: 16.2, shape: 'point', lights: flat(2.22, 1.0, 12.6, 14.1)}], white({shops: [shop(1.0, 3.4, PAINT, 0.4, 2.7, 0.6)], doors: [at(4.2, undefined, 0.75), at(5.1, undefined, 0.75)]}, 6.05));
  one(2, [{t: 1.45}, {t: 3.2, door: 0, wide: 1.65}, {t: 5.0}], [], white({windows: [3.2, 5.0].map(t => ({t, w: 1.0, sill: 1.0, head: 2.95, arch: false})), doors: [at(0.8, 'blue', 0.95)]}, 6.06), {dormers: [{t: 3.15, w: 1.5}], pipe: 0.15});
  const wood = (o: Ground): Ground => ({col: WOOD, paint: [[0, 6.2]], ...o});
  one(3, [{t: 1.52}, {t: 3.3, door: 1, wide: 1.55}, {t: 5.1}], [{l: 0.9, r: 5.6, sh: 14.35, top: 16.45, shape: 'point', lights: flat(3.3, 1.05, 13.3, 14.7)}], wood({shops: [shop(1.85, 4.6, WOOD, 0.75, 2.7, 0.8)], doors: [at(0.65, WOOD), at(4.95, WOOD)]}), {pipe: 5.9});
  one(4, [{t: 1.35}, {t: 3.2, door: 1, wide: 1.55}, {t: 5.1}], [], wood({shops: [shop(2.0, 4.4, WOOD, 0.75, 2.7, 0.8)], doors: [at(0.8, WOOD), at(4.8, WOOD)]}), {dormers: [{t: 3.2, w: 1.5}]});
  one(5, [{t: 1.42, door: 1, wide: 1.7}, {t: 3.4}, {t: 4.98}], [{l: 2.25, r: 6.1, sh: 14.25, top: 16.4, shape: 'point', lights: flat(4.22, 1.05, 12.75, 14.2)}], wood({shops: [shop(2.0, 4.5, WOOD, 0.75, 2.7, 0.8)], doors: [at(0.6, WOOD), at(4.9, WOOD)]}));
}

/** Nos. 1 to 15: a storey lower, a balustrade or a full top storey instead of the third floor. */
export function buildClercq1Row(_w: number, _d: number, b: BuildingTools) {
  const S: Floor[] = [{sill: 4.6, head: 6.58, floor: 4.1}, {sill: 7.72, head: 9.65, floor: 7.2}], FULL: Floor[] = [...S, {sill: 10.88, head: 12.75, floor: 10.4}], s: Slope = {eaves: 11.0, roof: 12.55, lean: 0.9}, e = s.eaves, high: Slope = {eaves: 13.7, roof: 13.72, lean: 0.02};
  const cap = (p: Pen, t0: number, t1: number) => { p.box(t0, t1, 13.62, 13.76, -0.25, 0.08, STONE); };
  /** a brick balustrade on a stone band */
  const rail = (p: Pen, t0: number, t1: number) => { p.box(t0, t1, e - 0.14, e, 0, 0.14, STONE); p.box(t0, t1, e + 0.58, e + 0.7, -0.28, 0.06, STONE); p.box(t0, t1, e, e + 0.12, -0.24, 0, 'brick'); const n = Math.max(1, Math.round((t1 - t0) / 0.36)); for (let i = 0; i <= n; i++) { const t = t0 + 0.08 + (t1 - t0 - 0.16) * i / n; p.box(t - 0.08, t + 0.08, e + 0.12, e + 0.58, -0.2, -0.02, 'greyBrick'); } };
  const white = (p: Pen, t0: number, t1: number) => { p.box(t0, t1, e - 0.3, e, 0, 0.32, TRIM); };
  const dormer = (p: Pen, t: number) => { flatDormer(p, RED, t, 1.55, 2, e + 0.05, e + 1.75); p.box(t - 0.62, t + 0.62, e + 1.85, e + 2.2, -0.9, 0.04, TRIM); };
  const TILE: Partial<Ground> = {}, tile = (W: number, o: Ground): Ground => ({...TILE, paint: [[0, W]], ...o});
  const f0: P2 = [8.25, 4.35], f1: P2 = [6.33, -3.07], c0: P2 = [4.83, -8.83], c1: P2 = [3.16, -9.76], end: P2 = [-12.47, -4.01], A = along(c1, end, 5.3), B = along(c1, end, 10.9), side = 'Nassaukade', c = length({a: c0, b: c1});
  // no. 1, the quay side: a white bay with a balcony on it, a round-headed gable
  house(b, f0, f1, {S, slope: s, lip: rail, heads: 'keys', bare: true, cols: [{t: 2.05}], gables: gab(b, f0, f1, e, RED, [{l: 3.45, r: 7.0, sh: 12.7, top: 13.9, shape: 'crown', lights: round(5.22, 0.95, e + 0.05, 12.3)}]), dormers: [{t: 2.05, w: 0.95}], pipe: 0.15,
    g: tile(7.66, {street: side, shops: [shop(0.5, 2.2, PAINT, 0.6, 2.6, 0.5), shop(3.9, 6.8, PAINT, 0.7, 2.6, 0.5)], doors: [at(2.4, PAINT, 0.75)]})}, p => { bayWindow(p, {...RED, trim: TRIM}, {t: 5.22, w: 2.9, foot: 4.0, depth: 0.7, storeys: [{sill: 4.95, head: 6.9, top: 7.35}]}); for (const t of [4.35, 6.05]) { p.box(t - 0.52, t + 0.52, 7.7, 9.65, -0.02, 0.03, 'frame'); p.face(rect(t - 0.42, t + 0.42, 7.8, 9.05), [], 0.04, 'glass'); p.face(rect(t - 0.42, t + 0.42, 9.13, 9.55), [], 0.04, 'glass'); } });
  // the corner, with a full top storey
  const U = {S: FULL, slope: high, lip: cap, heads: 'keys' as const, bare: true};
  house(b, f1, c0, {...U, cols: [{t: 1.6}], g: tile(5.95, {street: side, shops: [shop(0.4, 2.9, PAINT, 0.6, 2.6, 0.5), shop(3.4, 5.6, PAINT, 0.6, 2.6, 0.5)]})});
  house(b, c0, c1, {...U, k: {...RED, iron: 'green', sill: 'green'}, cols: [{t: c / 2, w: 1.05, door: 0, wide: c - 0.1}], g: tile(c, {doors: [at(c / 2 - 0.5, undefined, 1.0)]})});
  house(b, c1, A, {...U, cols: [{t: 1.2}, {t: 2.7}, {t: 4.2}], g: tile(5.3, {shops: [shop(0.7, 4.7, PAINT, 0.6, 2.6, 0.5)]})});
  house(b, A, B, {S, slope: s, lip: rail, heads: 'keys', cols: [{t: 0.95}, {t: 2.85, door: 0, wide: 1.6}, {t: 4.65}], gables: gab(b, A, B, e, RED, [{l: 1.65, r: 4.05, top: 13.5, shape: 'column', lights: round(2.85, 1.05, e + 0.05, 12.2)}]), g: tile(5.6, {shops: [shop(1.45, 5.3, PAINT, 0.4, 2.6, 0.5)], doors: [at(0.3, PAINT)]})});
  house(b, B, end, {S, slope: s, lip: white, heads: 'keys', cols: [{t: 1.05}, {t: 3.0, door: 0, wide: 1.55}, {t: 4.8}], pipe: 0.15, g: tile(5.75, {shops: [shop(1.75, 5.45, PAINT, 0.4, 2.6, 0.5)], doors: [at(0.45, PAINT)]})}, p => dormer(p, 3.0));
  blockBody(b, [f1, c0, c1, A, [0.9, -2.4]], [0, 1, 2], {eaves: 13.7, roof: 13.7, lean: 0.01}, 'brick', 'copper');
  blockBody(b, [f0, f1, [0.9, -2.4], [-3.71, 7.49]], [0], {eaves: e, roof: s.roof, lean: s.lean}, 'brick', 'copper');
  const F: P2[] = [end, [-17.91, -2.01], [-23.41, -0.13], [-28.81, 1.93], [-34.32, 3.9]];
  const vol = (m: number, top: number): Top => ({l: m - 1.0, r: m + 1.0, sh: 12.1, top, shape: 'volutes', lights: flat(m, 0.95, e + 0.02, 12.6)});
  house(b, F[0], F[1], {S, slope: s, lip: white, heads: 'keys', cols: [{t: 1.35}, {t: 3.15, door: 0, wide: 1.55}, {t: 5.0}], gables: gab(b, F[0], F[1], e, RED, [vol(3.17, 13.6)], TRIM), g: tile(5.8, {shops: [shop(0.6, 4.4, PAINT, 0.4, 2.6, 0.5)], doors: [at(4.8, PAINT, 0.75)]})});
  house(b, F[1], F[2], {S, slope: s, lip: white, heads: 'keys', cols: [{t: 1.32}, {t: 3.17, door: 0, wide: 1.45}, {t: 5.02}], gables: gab(b, F[1], F[2], e, RED, [vol(3.2, 13.95)], TRIM), g: tile(5.81, {shops: [shop(1.5, 5.6, PAINT, 0.4, 2.6, 0.5)], doors: [at(0.25, PAINT)]})});
  house(b, F[2], F[3], {S, slope: s, lip: white, heads: 'keys', cols: [{t: 1.3}, {t: 3.15, door: 0, wide: 1.6}, {t: 5.0}], pipe: 5.65, g: tile(5.78, {shops: [shop(1.85, 4.4, PAINT, 0.75, 2.75, 0.8)], doors: [at(0.7, PAINT), at(4.8, PAINT)]})}, p => dormer(p, 3.1));
  house(b, F[3], F[4], {...U, bare: false, cols: [{t: 1.3}, {t: 3.12, door: 0, wide: 1.5}, {t: 4.98}], pipe: 0.15, g: {col: GREY, paint: [[0, 5.85]], shops: [shop(1.7, 4.6, GREY, 0.8, 2.6, 0.9)], doors: [at(0.7, GREY), at(4.95, undefined, 0.75)]}});
  // no. 15, the corner of the Da Costastraat side; its stepped end wall runs down to the white eaves
  {
    const g0: P2 = [-37.33, 5.02], g1: P2 = [-37.92, 5.88], back: P2 = [-37.39, 18.03], street = 'Da Costakade', q = length({a: g0, b: g1});
    house(b, F[4], g0, {...U, cols: [{t: 1.05, w: 1.0}, {t: 2.55, w: 1.0}], g: tile(3.21, {shops: [shop(0.4, 3.0, PAINT, 0.7, 2.6, 0.7)]})});
    house(b, g0, g1, {...U, cols: [], g: tile(q, {})});
    const p = {a: g1, b: back};
    house(b, g1, back, {S, slope: s, lip: white, heads: 'keys', bare: true, cols: [{t: 1.45, door: 0, wide: 1.8}, {t: 5.45}, {t: 8.5}, {t: 10.1}, {t: 11.4}], gables: [{l: 0, r: 4.4, shoulder: 13.7, line: [[0, e], [0, 14.1], [2.4, 14.1], [2.4, 13.6], [3.15, 13.6], [3.5, 12.6], [4.4, e + 0.35], [4.4, e]], coping: STONE, lights: light(new Pen(b, p), RED, 0.85, 0.9, e + 0.1, 12.3)}], dormers: [{t: 9.35, w: 1.0}], g: {street, paint: [[0, 7.9]], shops: [shop(0.5, 7.6, PAINT, 0.6, 2.7, 0.7)], windows: [8.5, 10.1].map(t => ({t, w: 1.1, sill: 0.9, head: 2.8, arch: false})), doors: [at(11.25, undefined, 0.75)]}});
    blockBody(b, [F[4], g0, g1, [-37.72, 10.3], [-31.6, 10.6]], [0, 1, 2], {eaves: 13.7, roof: 13.7, lean: 0.01}, 'brick', 'copper');
    blockBody(b, [[-37.72, 10.3], back, [-29.29, 17.7], [-31.6, 10.6]], [0], {eaves: e, roof: s.roof, lean: s.lean}, 'brick', 'copper');
  }
}

/** Nos. 2 to 6: three alike under one white cornice, tall white shop fronts, arched white dormers under a hood. */
export function buildClercq2Row(_w: number, _d: number, b: BuildingTools) {
  const S: Floor[] = [{sill: 5.72, head: 7.65, floor: 5.42}, {sill: 8.72, head: 10.6, floor: 8.4}, {sill: 11.7, head: 13.5, floor: 11.4}], s: Slope = {eaves: 15.5, roof: 16.7, lean: 0.8}, k: Look = {...RED, iron: 'stone', trim: 'ochre'};
  const lip = (p: Pen, t0: number, t1: number) => consoleCornice(p, k, t0, t1, 15.5), F: P2[] = [[-10.72, 10.64], [-5.63, 8.78], [-0.44, 6.88], [4.75, 4.98]], back: P2 = [0.44, -6.88];
  const top = (p: Pen, m: number) => { p.box(m - 0.8, m + 0.8, 15.6, 17.5, -1.4, -0.02, TRIM); p.box(m - 1.1, m + 1.1, 17.5, 17.9, -1.5, 0.3, TRIM); p.box(m - 0.5, m + 0.5, 15.85, 17.2, -0.03, 0.0, 'frame'); p.face(rect(m - 0.42, m - 0.03, 15.93, 17.1), [], 0.01, 'glass'); p.face(rect(m + 0.03, m + 0.42, 15.93, 17.1), [], 0.01, 'glass'); };
  const pui = (p: Pen, W: number) => { p.box(0, W, 3.6, 5.2, 0, 0.06, TRIM); p.box(0, W, 5.0, 5.2, 0.06, 0.22, TRIM); };
  const shops: Ground[] = [{shops: [shop(0.35, 4.0, PAINT, 0.55, 2.95, 0.5)], doors: [at(4.25, PAINT)]}, {shops: [shop(1.25, 4.85, PAINT, 0.55, 2.95, 0.5)], doors: [at(0.25, PAINT)]}, {shops: [shop(1.0, 4.5, PAINT, 0.55, 2.95, 0.5)], doors: [at(0.12, PAINT, 0.7), at(4.7, PAINT, 0.7)]}];
  ([[0.95, 2.55, 4.15], [1.05, 2.68, 4.28], [1.0, 2.6, 4.2]] as const).forEach((m, i) => house(b, F[i], F[i + 1], {k, S, slope: s, lip, heads: 'keys', bare: i === 2, ends: i === 2 ? [0, s.lean] : undefined, cols: [{t: m[0]}, {t: m[1], w: 1.05, door: 0, wide: 1.85}, {t: m[2]}], pipe: i === 1 ? 0.12 : undefined, g: {paint: [[0, 5.53]], ...shops[i]}}, (p, W) => { pui(p, W); top(p, m[1]); }));
  // no. 2's side front, with the two stone rings
  house(b, F[3], back, {k, S, slope: s, lip, heads: 'keys', bare: true, ends: [s.lean, 0], cols: [{t: 1.2}, {t: 6.4}, {t: 9.5}], pipe: 12.4, g: {street: 'Nassaukade', shops: [shop(0.7, 5.3, GREY, 0.6, 2.8, 0.4), shop(6.2, 11.0, GREY, 0.6, 2.8, 0.4)]}}, p => { for (const f of S) p.put(new T.TorusGeometry(0.72, 0.13, 6, 18).translate(3.7, (f.sill + f.head) / 2 + 0.1, 0.03), STONE); p.box(0, 11.6, 3.7, 4.2, 0, 0.3, TRIM); });
  blockBody(b, [F[2], F[3], back, [-4.75, -4.98]], [0, 1], {eaves: s.eaves, roof: s.roof, lean: s.lean}, 'brick', 'copper');
}
