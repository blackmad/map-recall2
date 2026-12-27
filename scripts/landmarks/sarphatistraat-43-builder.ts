/**
 * Sarphatistraat 43-45, 54, 57-63, 70-101 and 105-125: loose town houses of about 1875 to 1890, one line each. Most are brick with white
 * frames, a white cornice, a balcony on brackets before the middle window and a door (or two under one light) beside two tall windows over a
 * barred basement; nos. 75-79 and 81-83 share a design each, nos. 92-100 another, nos. 117-125 are one plastered row.
 *
 * Sizes were read off rectified panoramas of 2025-06 (Gemeente Amsterdam, CC BY 4.0). A tree stands before no. 74 (drawn as no. 76, its
 * neighbour of the same design) and before the upper windows of nos. 78, 82 and 88 (drawn from what shows between the leaves); a tram before
 * the lower half of nos. 75 and 77 (drawn as no. 79). No photo shows the backs: plain brick with three windows a floor.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {balcony, bayWindow, Pen, rect, type Col, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, STONE, TRIM} from './amsterdam-1910-row';
import {all, basement, course, juliet, piers, quoins, storeys, type Piece} from './amsterdam-1870-row';
import {blind, blocks, crown, footings, framed, hoistDormer, plasterFront, plotBody, PLASTER, stoneBalcony, type Gap, type Low} from './amsterdam-plaster-row';

const BROWN: Col = 'brick', REDDISH: Col = 'sandstone', BLACK: Col = 'greyBrick', GREY: Col = 'concrete', DOOR: Col = 'green', OAK: Col = 'bronze', WHITE: Col = TRIM;
type S = {sill: number; head: number};
export const YARD = 1.3; // how far the foundations go down: the yards behind lie lower than the street

/** A back wall towards the yards: brick, white windows on every floor up to the gutter. */
export function rear(b: BuildingTools, a: P2, z: P2, slope: Slope) {
  const L = Math.hypot(z[0] - a[0], z[1] - a[1]), n = Math.max(0, Math.floor((slope.eaves - 4.2) / 3.4)), h = n ? (slope.eaves - 4.6) / n : 0, S = storeys(Array.from({length: n}, (_, i) => 5.1 + i * h), Array.from({length: n}, (_, i) => 5.1 + i * h + Math.min(2.1, h - 0.9)));
  const ts = L < 3 ? [L / 2] : L < 5 ? [L * 0.3, L * 0.7] : [L * 0.2, L * 0.5, L * 0.8], w = Math.min(1.1, L * 0.4);
  plasterFront(b, a, z, {k: {...PLASTER, wall: 'brick', arch: 'brick', frame: TRIM, sash: TRIM}, S, foot: 4.4, slope, bays: ts.map(t => ({t, w})), low: ts.map((t): Low => ({t, w, y0: 1.1, y1: 3.3, rise: 0, plain: true})), pieces: course([slope.eaves - 0.3], TRIM, 0.28, 0.14)});
}

/** One house, from the viewer's left. */
export interface House {
  /** its cornice: the roof edge, the depth of the white board, brackets, small blocks, the part that steps forward */
  e: number; cr: number; at?: number[]; teeth?: number; mid?: Pt;
  /** the middles of its windows, their width, the storeys above the ground floor */
  ts: number[]; w?: number; S: ReturnType<typeof storeys>; wall?: Col; dark?: boolean;
  /** its ground floor: windows, their sill and head, the door (two under one light when `pair`) */
  low: number[]; lw?: number; ly: Pt; door: {t: number; w: number; y0: number; y1: number; pair?: boolean; leaf?: Col; portal?: boolean}; lowWall?: Col;
  /** the plinth: its top and colour, the basement windows in it, or none */
  base: number; bc?: Col; vents?: Pt | null;
  /** keystones over the windows */
  keys?: boolean; more?: Piece; roof?: number; lean?: number; d?: number; /** what stands behind the main body, each [from, to, depth from, to, height] */ wings?: number[][]; /** a deeper foundation than YARD */ yard?: number;
}
const lift = (t: number, w: number): Pt => [t - w / 2, t + w / 2];
/** The white timber frame a window's sashes stand in. */
export const casing = (ts: number[], w: number, s: S, out = 0.03): Piece => p => { for (const t of ts) p.slab(rect(t - w / 2 - 0.06, t + w / 2 + 0.06, s.sill, s.head + 0.06), 0, out, TRIM, [rect(t - w / 2, t + w / 2, s.sill, s.head)]); };
const keystones = (ts: number[], y: number): Piece => p => { for (const t of ts) p.box(t - 0.1, t + 0.1, y + 0.1, y + 0.46, 0, 0.09, TRIM); };
export const iron = (t: number, w: number, y: number, stone: Col = STONE): Piece => p => { balcony(p, {...BRICK, sill: stone}, {t, w, top: y, corbel: 'bracket', gap: 0.17}); };
const pale = (t: number, w: number, y: number): Piece => p => { balcony(p, {...BRICK, sill: TRIM, iron: TRIM}, {t, w, top: y, corbel: 'bracket', gap: 0.2}); };

export function line(b: BuildingTools, a: P2, z: P2, h: House) {
  const L = Math.hypot(z[0] - a[0], z[1] - a[1]), w = h.w ?? 1.15, wall = h.wall ?? BROWN, lw = h.lw ?? w, slope: Slope = {eaves: h.e, roof: h.roof ?? h.e + 0.35, lean: h.lean ?? 1.3};
  const k: Look = {...PLASTER, wall, arch: wall, ...(h.dark ? {} : wall === TRIM ? {frame: 'white', sash: 'white'} : {frame: TRIM, sash: TRIM})}, d = h.door, half = d.w / 2, leaf = d.leaf ?? DOOR;
  const door: Low[] = d.pair ? [-1, 1].map((s): Low => ({t: d.t + s * (half / 2 + 0.03), w: half - 0.06, y0: d.y0, y1: d.y1, rise: 0, leaf, plain: true})) : [{t: d.t, w: d.w, y0: d.y0, y1: d.y1, rise: 0, leaf, plain: true}];
  const low: Low[] = [...h.low.map((t): Low => ({t, w: lw, y0: h.ly[0], y1: h.ly[1], rise: 0, plain: true})), ...door];
  const open: Gap[] = [...h.low.map((t): Gap => [t, lw, ...h.ly]), [d.t, d.w + 0.14, d.y0, d.y1 + 0.1]], up: Gap[] = h.S.flatMap(s => h.ts.map((t): Gap => [t, w, s.sill, s.head]));
  const board: Pt = [half + 0.08, half + (d.portal ? 0.32 : 0.11)], base = h.bc ?? GREY, vents = h.vents === null ? null : h.vents ?? [0.35, Math.min(h.base - 0.35, 1.25)], painted = wall === TRIM;
  plasterFront(b, a, z, {k, S: h.S, foot: h.ly[1] + 0.35, slope, bays: h.ts.map(t => ({t, w})), low, wall: h.lowWall ?? wall, pieces: all(
    crown(h.e, h.cr, {mid: h.mid, at: h.at, teeth: h.teeth}),
    // the middle of the wall one brick forward
    p => { if (h.mid) p.slab(rect(h.mid[0], h.mid[1], h.base + 0.12, h.e - h.cr), 0, 0.07, wall, [...up, ...open].filter(g => g[0] > h.mid![0] && g[0] < h.mid![1]).map(([t, q, y0, y1]) => rect(t - q / 2, t + q / 2, y0, y1))); },
    ...(painted ? [] : [casing(h.low, lw, {sill: h.ly[0], head: h.ly[1]}, 0.1), ...h.S.map(s => casing(h.ts, w, s, 0.1))]),
    ...(h.keys ? [keystones(h.low, h.ly[1]), ...h.S.map(s => keystones(h.ts, s.head))] : []),
    // the plinth, open at the door, with its own band on top
    p => { for (const [u, v] of [[0, d.t - board[1]], [d.t + board[1], L]]) if (v - u > 0.06) { p.box(u, v, 0, h.base - 0.12, 0, 0.05, base); p.box(u, v, h.base - 0.12, h.base, 0, 0.1, base); } },
    vents ? basement(h.low, Math.min(1.05, lw), vents[0], vents[1]) : () => {},
    // the frame of the door
    p => { for (const s of [-1, 1]) p.box(d.t + (s < 0 ? -board[1] : half), d.t + (s < 0 ? -half : board[1]), d.y0 - 0.02, d.y1, 0, d.portal ? 0.14 : 0.07, painted && !d.portal ? STONE : TRIM); p.box(d.t - board[1], d.t + board[1], d.y1, d.y1 + (d.portal ? 0.3 : 0.08), 0, d.portal ? 0.18 : 0.08, painted && !d.portal ? STONE : TRIM); if (d.y0 > 0.2) for (const s of [-1, 1]) p.box(d.t + (s < 0 ? -board[1] : half), d.t + (s < 0 ? -half : board[1]), 0, d.y0 - 0.02, 0, 0.05, base); if (d.pair) p.box(d.t - 0.09, d.t + 0.09, d.y0, d.y1, -0.24, 0.02, TRIM); },
    h.more ?? (() => {}))});
  const u: P2 = [(z[0] - a[0]) / L, (z[1] - a[1]) / L], q = (t: number, n: number): P2 => [a[0] + u[0] * t + u[1] * n, a[1] + u[1] * t - u[0] * n], D = h.d ?? 13.4;
  plotBody(b, [a, z, q(L, D), q(0, D)], [0, 2], slope); rear(b, q(L, D), q(0, D), slope);
  footings(b, [a, z, q(L, D), q(0, D)], h.yard ?? YARD);
  for (const [t0, t1, n0, n1, top] of h.wings ?? []) { const s: Slope = {eaves: top, roof: top + 0.05, lean: 0.3}, high = top > 7; plotBody(b, [q(t0, n0), q(t1, n0), q(t1, n1), q(t0, n1)], high ? [2] : [], s); if (high) rear(b, q(t1, n1), q(t0, n1), s); footings(b, [q(t0, n0), q(t1, n0), q(t1, n1), q(t0, n1)], h.yard ?? YARD); }
}
type Row = [P2, P2, House][];
const row = (list: Row) => (_w: number, _d: number, b: BuildingTools) => { for (const [a, z, h] of list) line(b, a, z, h); };

/** A plaster parapet over the cornice that swells up to a hoist beam in the middle, its attic window under an arch. */
const attic = (t: number, L: number, e: number): Piece => p => {
  const arc = [[0, 0.42], [t - 1.75, 0.5], [t - 1.35, 0.85], [t - 1.05, 1.0], [t - 1.0, 1.75], [t - 1.15, 1.8], [t, 2.3], [t + 1.15, 1.8], [t + 1.0, 1.75], [t + 1.05, 1.0], [t + 1.35, 0.85], [t + 1.75, 0.5], [L, 0.42]].filter(([x]) => x >= 0 && x <= L).map(([x, y]): Pt => [x, e + y]);
  p.slab([[0, e], [L, e], ...arc.reverse()], -0.18, 0.04, TRIM); p.face(rect(t - 0.45, t + 0.45, e + 0.12, e + 1.35), [], 0.045, 'glass'); p.slab(rect(t - 0.5, t + 0.5, e + 0.08, e + 1.4), 0.04, 0.08, 'frame', [rect(t - 0.42, t - 0.03, e + 0.15, e + 1.32), rect(t + 0.03, t + 0.42, e + 0.15, e + 1.32)]);
  p.slab([[t - 1.25, e + 1.78], [t + 1.25, e + 1.78], [t, e + 2.34]], 0.04, 0.2, TRIM); p.box(t - 0.07, t + 0.07, e + 1.62, e + 1.8, 0, 1.0, TRIM);
};
/** A middle window of plaster: pilasters and a hood. */
const grand = (t: number, w: number, s: S, lid: 'flat' | 'point' | 'bow'): Piece => framed([t], w, s, {lid, sill: false});

/* Nos. 70-76: 70 and 72 mirror each other under one plaster parapet, 74 and 76 have flat white dormers. */
const S70 = storeys([5.95, 9.15, 12.55], [8.35, 11.5, 14.8]), S74 = storeys([5.95, 9.3, 12.6], [8.35, 11.55, 14.75]);
const h70 = (L: number, ts: number[], low: number[], door: number): House => ({e: 17.1, cr: 1.75, ts, w: 1.2, S: S70, low, ly: [2.45, 4.75], door: {t: door, w: 1.4, y0: 0.75, y1: 4.75, pair: true}, base: 2.2, keys: true, d: door < 3 ? 12.5 : 14.7, wings: door < 3 ? [[1.5, 6.45, 12.5, 15.8, 5]] : [[0, 6.3, 14.7, 15.9, 12]],
  more: all(iron(ts[1], 2.1, 5.6, TRIM), iron(ts[1], 2.1, 9.15, TRIM), p => { for (const s of S70) for (const x of lift(ts[1], 1.62)) p.box(x - 0.12, x + 0.12, s.sill, s.head + 0.2, 0, 0.14, TRIM); }, course([11.95], TRIM, 0.5, 0.12, lift(ts[1], 1.8)), course([15.0], TRIM, 0.35, 0.14, lift(ts[1], 1.8)), attic(ts[1], L, 17.1))});
const h74 = (ts: number[]): House => ({e: 17.0, cr: 1.7, at: [0.4, 2.5, 4.5, 6.3], ts, w: 1.12, S: S74, wall: REDDISH, low: ts.slice(0, 2), ly: [2.4, 4.8], door: {t: 5.62, w: 1.4, y0: 1.0, y1: 4.8, pair: true, portal: true}, base: 2.2, d: 12, wings: [[0, 6.6, 12, 13.4, 6]],
  more: all(course([5.45], TRIM, 0.36, 0.12), iron(ts[1], 1.9, 5.5, TRIM), iron(ts[1], 2.2, 9.05), grand(ts[1], 1.12, S74[0], 'flat'), grand(ts[1], 1.12, S74[1], 'bow'), hoistDormer(ts[1], 1.45, 17.02, 18.8, 'flat'))});
export const buildSarphatistraat70Row = row([[[-1.21, -10.81], [-7.32, -8.76], h70(6.45, [1.35, 3.15, 5.25], [3.15, 5.25], 1.35)], [[4.79, -12.81], [-1.21, -10.81], h70(6.32, [1.4, 3.35, 5.3], [1.4, 3.35], 5.3)],
  [[11.08, -14.93], [4.79, -12.81], h74([1.45, 3.5, 5.55])], [[17.37, -17.04], [11.08, -14.93], h74([1.38, 3.42, 5.55])]]);

/* Nos. 78-84: a lower house of brick over grey stone, two of dark brick under one deep cornice, a plain one. */
const S78 = storeys([5.05, 9.15], [7.85, 11.75]), S80 = storeys([6.1, 9.75, 13.35], [8.65, 12.0, 14.8]), S84 = storeys([6.35, 10.3, 13.65], [8.85, 12.5, 15.2]);
export const buildSarphatistraat78Row = row([
  [[0.57, -10.81], [-6.93, -8.34], {e: 13.9, cr: 1.5, at: [0.5, 2.9, 5.3, 7.4], ts: [1.7, 4.1, 6.55], w: 1.35, S: S78, wall: BROWN, dark: true, low: [1.7, 4.1], ly: [1.35, 3.7], lw: 1.35, door: {t: 6.45, w: 1.15, y0: 0.4, y1: 3.7}, lowWall: GREY, base: 1.2, vents: null, roof: 15.4, lean: 1.4, d: 14, wings: [[0, 7.9, 14, 17.4, 5]],
    more: all(blocks(0, 7.9, 1.25, 4.02, [[1.7, 1.6, 0, 4], [4.1, 1.6, 0, 4], [6.45, 1.6, 0, 4]], 0.45, GREY, 0.05), course([4.02], GREY, 0.92, 0.062), course([4.62], GREY, 0.32, 0.2), framed([1.7, 4.1, 6.55], 1.35, S78[0], {lid: 'bow'}), framed([1.7, 4.1, 6.55], 1.35, S78[1]), iron(4.1, 2.3, 4.95))}],
  [[7.26, -13.04], [0.57, -10.81], {e: 17.9, cr: 2.2, at: [0.45, 2.5, 4.7, 6.65], ts: [1.45, 3.6, 5.8], w: 1.25, S: S80, low: [3.6, 5.75], ly: [2.45, 4.75], door: {t: 1.45, w: 1.95, y0: 0.9, y1: 4.75, pair: true}, base: 2.2, d: 13, wings: [[0, 4.3, 13, 17.4, 6]], more: all(iron(3.65, 1.95, 5.75, TRIM), p => p.box(3.7, 3.84, 17.4, 17.6, 0, 1.3, TRIM))}],
  [[13.94, -15.26], [7.26, -13.04], {e: 17.9, cr: 2.0, at: [0.45, 2.5, 4.7, 6.6], ts: [1.45, 3.65, 5.85], w: 1.25, S: storeys([6.3, 9.95, 13.4], [8.95, 12.2, 14.85]), wall: REDDISH, dark: true, low: [1.45, 3.65], ly: [2.45, 4.95], door: {t: 5.85, w: 1.6, y0: 0.9, y1: 4.95, pair: true}, base: 2.2, d: 14.4, more: iron(3.65, 1.95, 5.8, TRIM)}],
  [[20.54, -17.49], [13.94, -15.26], {e: 17.9, cr: 1.9, at: [0.45, 2.5, 4.6, 6.5], ts: [1.45, 3.6, 5.7], w: 1.2, S: S84, low: [3.6, 5.7], ly: [2.85, 4.75], door: {t: 1.35, w: 1.8, y0: 0.9, y1: 4.75, pair: true}, base: 2.4, bc: TRIM, vents: [0.45, 1.55], wings: [[0, 4.5, 13.4, 17.4, 13]], more: p => { for (const t of [1.45, 3.6, 5.7]) { p.slab(rect(t - 0.6, t + 0.6, 5.85, 6.35), 0, 0.05, TRIM, [rect(t - 0.5, t + 0.5, 5.95, 6.25)]); } }}]]);

/* Nos. 86-90. */
const S86 = storeys([4.4, 7.8, 11.3], [6.45, 9.75, 13.15]), S88 = storeys([5.9, 9.65, 13.5], [8.4, 12.2, 15.55]);
const h88 = (ts: number[], low: number[], door: number, side: number): House => ({e: 17.9, cr: 0.95, ts, w: 1.2, S: S88, wall: REDDISH, dark: true, low, ly: [2.15, 4.7], door: {t: door, w: 1.9, y0: 0.95, y1: 4.7, pair: true, leaf: OAK, portal: true}, base: 2.0, keys: true, d: 13.5,
  more: all(framed([side], 1.2, S88[0]), framed([side], 1.2, S88[1]), course([5.62], STONE, 0.14, 0.08), course([13.2], STONE, 0.14, 0.08), iron(ts[1], 2.0, 5.55, TRIM), iron(ts[1], 2.2, 9.4, TRIM), p => { for (let t = 0.3; t < 8; t += 0.5) p.box(t - 0.12, t + 0.12, 16.35, 16.95, 0, 0.12, REDDISH); })});
export const buildSarphatistraat86Row = row([
  [[0.22, -10.62], [-6.25, -8.43], {e: 15.95, cr: 2.0, at: [0.45, 2.55, 4.6, 6.4], ts: [1.6, 3.6, 5.6], w: 1.12, S: S86, dark: true, low: [1.6, 3.6], ly: [1.35, 3.3], door: {t: 5.6, w: 1.75, y0: 0.45, y1: 3.3, pair: true, leaf: OAK}, base: 1.2, vents: null, d: 12.5, wings: [[3.9, 6.84, 12.5, 17.4, 11]], more: all(iron(3.6, 2.4, 7.6, TRIM), grand(3.6, 1.12, S86[1], 'bow'), hoistDormer(3.6, 1.3, 15.97, 17.2, 'bow'))}],
  [[7.9, -13.16], [0.22, -10.62], h88([1.6, 4.4, 6.6], [4.4, 6.6], 1.75, 1.6)], [[15.57, -15.7], [7.9, -13.16], h88([1.75, 3.95, 6.5], [1.75, 3.95], 6.45, 6.5)]]);

/* Nos. 92-100: five of one design, low under zinc roofs, the middle a brick forward; no. 96 is painted black. */
const S92 = storeys([5.98, 9.45], [8.4, 11.6]);
const h92 = (ts: number[], low: number[], door: number, mid: Pt, o: Partial<House>): House => ({e: 13.2, cr: 0.9, mid, ts, w: 1.15, S: S92, low, ly: [2.6, 4.75], door: {t: door, w: 1.0, y0: 1.2, y1: 4.7}, base: 1.35, vents: [0.45, 1.1], roof: 14.3, lean: 1.5, wall: REDDISH, ...o});
export const buildSarphatistraat92Row = row([
  [[1.56, -6.42], [-5.23, -4.19], h92([1.1, 3.55, 5.95], [3.55, 5.95], 1.1, [2.05, 4.8], {e: 14.4, cr: 1.05, dark: true, d: 14, roof: 15.8, S: storeys([6.3, 10.1], [8.9, 12.3]), more: iron(3.6, 2.6, 5.7)})],
  [[7.54, -8.4], [1.55, -6.46], h92([1.1, 3.1, 5.15], [3.1, 5.15], 1.1, [1.8, 4.1], {more: stoneBalcony(3.1, 2.2, 5.6, 0.75)})],
  [[13.57, -10.39], [7.54, -8.4], h92([1.3, 3.4, 5.5], [1.3, 3.4], 5.45, [2.0, 4.6], {wall: BLACK, bc: TRIM, base: 1.85, vents: [0.45, 1.5], door: {t: 5.45, w: 1.1, y0: 1.4, y1: 4.7, leaf: TRIM}, more: stoneBalcony(3.4, 2.4, 5.6, 0.95)})],
  [[19.61, -12.37], [13.57, -10.39], h92([1.15, 3.2, 5.3], [3.2, 5.3], 1.2, [1.85, 4.3], {more: iron(3.1, 2.6, 5.5)})],
  [[25.82, -14.41], [19.61, -12.37], h92([1.65, 3.7, 5.65], [1.65, 3.7], 5.55, [2.4, 4.8], {bc: TRIM, base: 1.9, vents: [0.5, 1.55], more: stoneBalcony(3.7, 2.3, 5.6, 0.95)})]]);

/* Nos. 75-79: one design, bowed plaster hoods on every window and a white pier between the houses; no. 75 turns the corner. Their balconies
 * differ: a stone one at no. 75, one of iron at 77, two at 79. */
const S75 = storeys([7.45, 11.5], [9.75, 13.25]);
const h75 = (L: number, ts: number[], rails: Piece, o: Partial<House> = {}): House => ({e: 15.55, cr: 1.4, at: [0.3, 2.65, 5.15, L - 0.35], ts, w: 1.18, S: S75, low: ts.slice(1), ly: [2.65, 5.35], door: {t: ts[0], w: 1.2, y0: 0.5, y1: 5.35}, base: 2.45, bc: STONE, vents: [0.4, 1.3], roof: 16.2, lean: 1.5, wall: REDDISH, d: 12.5,
  more: all(framed(ts, 1.18, S75[0], {lid: 'bow', key: false, apron: true}), framed(ts, 1.18, S75[1], {lid: 'bow', key: false, sill: false}), framed(ts.slice(1), 1.18, {sill: 2.65, head: 5.35}, {lid: 'bow', key: false, sill: false}), framed([ts[0]], 1.2, {sill: 2.65, head: 5.35}, {lid: 'bow', key: false, sill: false}), course([6.35], TRIM, 0.3, 0.12), piers([L - 0.36], 2.4, 14.2, 0.66, 0.1, TRIM), rails, hoistDormer(ts[1], 1.7, 15.57, 17.0, 'bow')), ...o});
export function buildSarphatistraat75Row(_w: number, _d: number, b: BuildingTools) {
  const P: P2[] = [[-0.86, 8.23], [7.12, 5.58], [15.1, 2.93], [22.93, 0.28]], back: P2 = [-4.8, -3.71], ts = [1.55, 3.95, 6.45], slope: Slope = {eaves: 15.55, roof: 16.2, lean: 1.5}, q: P2 = [3.18, -6.35];
  line(b, P[1], P[2], h75(8.41, [1.45, 3.85, 6.3], iron(3.85, 3.0, 6.95), {bc: GREY, wings: [[0, 8.4, 12.5, 14.9, 13]]})); line(b, P[2], P[3], h75(8.26, [1.4, 3.85, 6.3], all(iron(3.85, 3.0, 6.95), iron(3.85, 3.0, 11.3)), {wings: [[0, 8.2, 12.5, 15.4, 4]]}));
  // no. 75: its front, then its long side with three bays between white piers, the middle one bricked up
  const h = h75(8.41, ts, stoneBalcony(3.95, 3.1, 6.95, 0.95)), low = (t: number[], door?: number): Low[] => [...t.map((x): Low => ({t: x, w: 1.18, y0: 2.65, y1: 5.35, rise: 0, plain: true})), ...(door ? [{t: door, w: 1.2, y0: 0.5, y1: 5.35, rise: 0, leaf: DOOR, plain: true} as Low] : [])], k: Look = {...PLASTER, wall: REDDISH, arch: REDDISH, frame: TRIM, sash: TRIM};
  const plinth = (open: Pt[], L: number): Piece => p => { let at = 0; for (const [u, v] of [...open, [L, L] as Pt]) { if (u - at > 0.05) { p.box(at, u, 0, 2.33, 0, 0.05, GREY); p.box(at, u, 2.33, 2.45, 0, 0.1, GREY); } at = v; } };
  plasterFront(b, P[0], P[1], {k, S: S75, foot: 5.7, slope, ends: [1.5, 0], bays: ts.map(t => ({t, w: 1.18})), low: low(ts.slice(1), ts[0]), wall: REDDISH, pieces: all(crown(15.55, 1.4, {at: h.at}), plinth([[0.85, 2.25]], 8.41), basement(ts.slice(1), 1.05, 0.4, 1.3), piers([0.33], 2.4, 14.2, 0.66, 0.1, TRIM), h.more!)});
  const L = 12.57, side = [1.85, 11.0], shut = 6.3, G = {sill: 2.65, head: 5.35};
  plasterFront(b, back, P[0], {k, S: S75, foot: 5.7, slope, ends: [0, 1.5], bays: side.map(t => ({t, w: 1.18})), low: low(side), wall: REDDISH, pieces: all(crown(15.55, 1.4, {at: [0.2, 3.85, 8.7, 12.35]}), plinth([], L), basement([1.6, 5.55, 7.1, 11.0], 1.1, 0.4, 1.3), piers([0.25, 3.85, 8.75, 12.25], 2.4, 14.2, 0.5, 0.1, TRIM), course([6.35], TRIM, 0.3, 0.12),
    ...[...S75, G].flatMap(s => [framed([...side, shut], 1.18, s, {lid: 'bow', key: false, sill: false}), blind([shut], 1.2, s.sill, s.head, TRIM, STONE)]), hoistDormer(shut, 1.7, 15.57, 17.0, 'bow', false))});
  plotBody(b, [P[0], P[1], q, back], [0, 2, 3], slope); rear(b, q, back, slope); footings(b, [P[0], P[1], q, back], YARD);
}

/* Nos. 81-87: a pair of four floors with eared plaster frames, then two black houses under one cornice. */
const S81 = storeys([4.15, 8.2, 12.4], [6.75, 10.9, 14.8]);
const h81 = (ts: number[], low: number[], door: number): House => ({e: 16.35, cr: 1.4, teeth: 0.32, ts, w: 1.1, S: S81, wall: REDDISH, low, ly: [1.1, 2.85], lw: 1.05, door: {t: door, w: 1.9, y0: 0.35, y1: 2.85, pair: true, leaf: ts[0] === door ? DOOR : OAK}, lowWall: GREY, base: 0.95, vents: null, d: 12.5,
  more: all(...S81.map(s => framed(ts, 1.1, s, {sill: false})), course([3.1], GREY, 0.4, 0.12), course([7.2], GREY, 0.36, 0.06), juliet([ts[1]], 4.1, 1.35), juliet([ts[1]], 8.15, 1.35), hoistDormer(ts[1], 1.6, 16.37, 17.95))});
const S85 = storeys([6.35, 10.65], [9.2, 12.95]), x85 = [1.2, 3.3, 5.35, 8.25, 10.4, 12.5];
export function buildSarphatistraat81Row(_w: number, _d: number, b: BuildingTools) {
  line(b, [-1.4, 7.04], [5.32, 4.82], h81([1.1, 3.55, 5.5], [3.55, 5.5], 1.1)); line(b, [5.32, 4.82], [12.03, 2.59], h81([1.1, 3.05, 5.5], [1.1, 3.05], 5.35));
  const a: P2 = [12.03, 2.59], z: P2 = [25.52, -1.89], m: P2 = [18.62, 0.4], half = (ts: number[], low: number[], door: number, at: number[], dorm: number, wings: number[][]): House => ({e: 15.1, cr: 1.6, at, ts, w: 1.22, S: S85, wall: BLACK, dark: true, low, ly: [2.65, 5.05], door: {t: door, w: 1.85, y0: 1.0, y1: 5.0, pair: true}, base: 2.35, d: 13.1, wings,
    more: all(framed(ts, 1.22, S85[0], {lid: 'bow', sill: false}), course([5.85], TRIM, 0.14, 0.1), course([10.15], TRIM, 0.14, 0.1), hoistDormer(dorm, 1.4, 15.12, 16.6, 'flat'))});
  line(b, a, m, half(x85.slice(0, 3), [1.2, 3.3], 5.35, [0.25, 2.2, 4.3, 6.3], 3.3, [[0, 4, 13.1, 22.1, 3.2]])); line(b, m, z, half(x85.slice(3).map(t => t - 6.94), [3.46, 5.56], 1.38, [0.4, 2.45, 4.5, 6.9], 3.55, []));
}

/* Nos. 89-95: brown brick, the middle a brick forward under a stepped cornice; 93 black, 95 with plaster arches. */
const arches = (ts: number[], w: number, ys: number[]): Piece => p => { for (const y of ys) for (const t of ts) { const r = w / 2 + 0.24, n = 6, arc = (q: number, up: number): Pt[] => Array.from({length: n + 1}, (_, i): Pt => { const f = i / n * 2 - 1; return [t + f * q, y + up + 0.34 * (1 - f * f)]; }); p.slab([...arc(r, 0.12), ...arc(r, 0.34).reverse()], 0, 0.12, STONE); } };
const S95 = storeys([6.55, 10.35], [8.85, 12.85]);
const h95 = (L: number, ts: number[], low: number[], door: number, e: number): House => ({e, cr: 0.6, ts, w: 1.3, S: S95, wall: REDDISH, low, lw: 1.2, ly: [2.95, 5.05], door: {t: door, w: 1.7, y0: 1.1, y1: 4.9, pair: true}, base: 2.75, bc: GREY, vents: [0.6, 1.6], d: 13.1,
  more: all(arches(ts, 1.3, [8.85, 12.85]), arches(low, 1.2, [5.0]), course([6.2], STONE, 0.16, 0.1), course([10.1], STONE, 0.16, 0.08), iron(ts[1], 2.5, 6.15), p => { const a = door - 1.12, z = door + 1.12; for (const x of [a, z]) p.box(x - 0.13, x + 0.13, 1.1, 4.6, 0, 0.16, STONE); p.slab([[a - 0.13, 4.6], [a + 0.13, 4.6], ...[0.1, 0.3, 0.5, 0.7, 0.9].map((f): Pt => [a + 2.24 * f, 4.75 + 0.42 * Math.sin(Math.PI * f)]), [z - 0.13, 4.6], [z + 0.13, 4.6], ...[0.9, 0.7, 0.5, 0.3, 0.1].map((f): Pt => [a + 2.24 * f, 5.02 + 0.45 * Math.sin(Math.PI * f)])], 0, 0.16, STONE); const n = Math.floor(L / 0.75); for (let i = 0; i <= n; i++) p.box(i * L / n - (i ? 0.1 : 0), i * L / n + (i < n ? 0.1 : 0), 13.55, e - 0.6, 0, 0.12, i % 2 ? STONE : REDDISH); })});
export const buildSarphatistraat89Row = row([
  [[-1.12, 7.28], [5.24, 5.18], {e: 14.05, cr: 0.6, mid: [2.05, 4.45], ts: [1.1, 3.25, 5.45], w: 1.2, S: storeys([6.3, 10.2], [8.95, 12.35]), low: [1.1, 3.25], ly: [2.7, 5.2], door: {t: 5.4, w: 1.6, y0: 1.35, y1: 5.2, pair: true}, base: 1.7, d: 13.1, more: all(iron(3.25, 2.4, 6.05, TRIM), hoistDormer(3.25, 1.6, 14.07, 15.5))}],
  [[5.24, 5.18], [11.92, 2.97], {e: 17.15, cr: 0.6, teeth: 0.3, mid: [2.35, 4.85], ts: [1.3, 3.55, 5.75], w: 1.2, S: storeys([6.35, 10.2, 13.25], [9.0, 12.4, 15.55]), low: [3.55, 5.7], ly: [2.8, 5.2], door: {t: 1.25, w: 1.7, y0: 1.35, y1: 5.2, pair: true}, base: 1.7, d: 13.1, more: iron(3.6, 2.2, 6.05, TRIM)}],
  [[11.92, 2.97], [18.44, 0.81], {e: 17.4, cr: 0.6, teeth: 0.3, mid: [2.15, 4.45], ts: [1.25, 3.3, 5.5], w: 1.2, S: storeys([6.5, 10.25, 13.4], [9.1, 12.5, 15.55]), wall: BLACK, dark: true, low: [3.3, 5.5], ly: [2.8, 5.3], door: {t: 1.2, w: 1.5, y0: 1.35, y1: 5.2, pair: true}, base: 2.2, d: 13.1, more: all(pale(3.3, 2.2, 6.1), pale(3.3, 2.0, 9.9), hoistDormer(3.3, 1.8, 17.42, 18.9))}],
  [[18.44, 0.81], [25.26, -1.43], h95(7.18, [1.0, 3.3, 5.65], [1.0, 3.3], 5.45, 15.1)]]);

/* Nos. 97-101: 97 as 95, then two dark houses on a high grey ground floor with a white pier between them. */
const S99 = storeys([4.1, 7.45, 10.85], [6.4, 9.85, 12.85]);
const h99 = (ts: number[], low: number[], door: House['door'], pier: number, wall: Col): House => ({e: 14.75, cr: 1.1, ts, w: 1.08, S: S99, wall, low, ly: [1.15, 2.85], lw: 1.05, door, lowWall: GREY, base: 0.95, vents: null, d: 13.1, wings: [[0, 6.5, 13.1, 15.6, wall === BLACK ? 4 : 12.5]],
  more: all(framed(ts, 1.08, S99[0], {lid: 'bow', key: false, sill: false}), course([3.35], GREY, 0.3, 0.14), grand(ts[1], 1.08, S99[1], 'bow'), iron(ts[1], 2.2, 7.1, TRIM), piers([pier], 0.9, 13.7, 0.6, 0.12, TRIM), quoins([pier], 0.9, 13.7), hoistDormer(ts[1], 1.7, 14.77, 16.6, 'flat'))});
export const buildSarphatistraat97Row = row([[[-0.45, 11.21], [6.12, 9.05], h95(6.92, [0.95, 3.2, 5.5], [3.2, 5.5], 1.25, 14.6)], [[6.15, 9.13], [12.3, 6.97], h99([1.35, 3.1, 4.85], [1.35, 3.1], {t: 4.85, w: 1.6, y0: 0.7, y1: 2.85, pair: true, leaf: OAK}, 6.18, BROWN)], [[12.3, 6.97], [18.52, 5], h99([1.05, 2.9, 4.65], [2.9, 4.65], {t: 0.75, w: 0.95, y0: 0.7, y1: 2.85}, 6.18, BLACK)]]);

/* Nos. 105-111: two low dark houses, then a pair whose brick gable breaks through the cornice. */
const S109 = storeys([6.35, 9.75, 13.05], [8.4, 11.75, 14.95]);
const peak = (t: number, wall: Col): Piece => p => { p.slab([[t - 0.95, 14.9 + 0.55], [t + 0.95, 15.45], [t + 0.95, 18.0], [t, 18.6], [t - 0.95, 18.0]], 0, 0.2, wall); const arc = (r: number): Pt[] => [[t - r, 16.1], [t + r, 16.1], ...[0, 0.25, 0.5, 0.75, 1].map((f): Pt => [t + r * Math.cos(Math.PI * f), 16.65 + r * Math.sin(Math.PI * f)])];
  p.slab(arc(0.5), 0.2, 0.25, TRIM, [arc(0.42)]); p.face(arc(0.44), [], 0.21, 'glass'); for (const s of [-1, 1]) { const q: Pt[] = [[t, 18.55], [t + s * 1.5, 17.75], [t + s * 1.5, 18.2], [t, 19.05]]; p.slab(s < 0 ? q : q.reverse(), 0, 0.55, TRIM); } p.box(t - 0.07, t + 0.07, 18.3, 18.5, 0.2, 1.1, TRIM); };
const h109 = (L: number, low: number[], door: number): House => ({e: 17.75, cr: 0.75, ts: [1.15, 3.25, 5.35], w: 1.2, S: S109, dark: door > 3, low, ly: [2.7, 4.9], door: {t: door, w: 1.55, y0: 1.2, y1: 4.9, pair: true, leaf: OAK}, base: 2.55, vents: [0.4, 1.1], keys: true, d: door > 3 ? 14.4 : 13, wings: door > 3 ? [] : [[0, 6.8, 13, 16.2, 6]], more: all(iron(3.2, 2.3, 5.8), iron(3.2, 2.3, 9.7), course([15.75], REDDISH, 0.7, 0.05, [0.1, 2.1]), course([15.75], REDDISH, 0.7, 0.05, [4.4, L - 0.1]), peak(3.25, BROWN))});
export const buildSarphatistraat105Row = row([
  [[-0.3, 10.81], [6.36, 8.57], {e: 13.7, cr: 1.2, ts: [1.0, 3.25, 5.5], w: 1.2, S: storeys([6.25, 9.9], [8.8, 11.6]), wall: BLACK, low: [3.25, 5.5], ly: [2.7, 5.0], door: {t: 1.0, w: 1.15, y0: 1.2, y1: 5.0}, base: 1.7, bc: TRIM, vents: [0.6, 1.35], d: 13, wings: [[2.4, 7.0, 13, 16, 13.6]], more: all(iron(3.25, 2.8, 5.9, TRIM), hoistDormer(3.3, 1.6, 13.72, 15.2))}],
  [[6.36, 8.57], [12.87, 6.41], {e: 13.85, cr: 1.25, ts: [1.0, 3.25, 5.35], w: 1.2, S: storeys([6.3, 9.95], [8.75, 12.0]), low: [3.25, 5.35], ly: [2.75, 5.1], door: {t: 0.98, w: 1.6, y0: 1.2, y1: 5.1, pair: true}, lowWall: BLACK, base: 1.7, d: 13, more: all(iron(3.3, 2.9, 6.15), hoistDormer(3.25, 1.6, 13.87, 15.3))}],
  [[12.87, 6.41], [19.36, 4.26], h109(6.83, [1.15, 3.25], 5.35)], [[19.36, 4.26], [25.84, 2.11], h109(6.83, [3.25, 5.35], 1.15)]]);

/* Nos. 113-125: two red ones, then the white row, its doors under balconies on two floors. */
const S117 = storeys([6.25, 9.7], [8.55, 11.75]);
const h117 = (ts: number[], low: number[], door: number, dorm: number | null, bc: Col = GREY, rail = iron): House => ({e: 14.0, cr: 1.15, teeth: 0.36, ts, w: 1.18, S: S117, wall: WHITE, low, ly: [2.85, 4.85], door: {t: door, w: 1.35, y0: 1.2, y1: 4.85, pair: true}, base: 2.1, bc, vents: [0.5, 1.4], d: 13,
  more: all(...S117.map(s => framed(ts, 1.18, s, {sill: false, key: false})), framed(low, 1.18, {sill: 2.85, head: 4.85}, {sill: false, key: false}), ...S117.map(s => course([s.sill - 0.16], STONE, 0.14, 0.12)), rail(ts.reduce((a, t) => Math.abs(t - door) < Math.abs(a - door) ? t : a), 2.3, 5.85, TRIM), rail(ts.reduce((a, t) => Math.abs(t - door) < Math.abs(a - door) ? t : a), 2.3, 9.5, TRIM), ...(dorm === null ? [] : [hoistDormer(dorm, 1.6, 14.02, 15.5)]))});
const h113 = (ts: number[], low: number[], door: House['door'], more: Piece, d = 13): House => ({e: 14.6, cr: 1.45, at: [0.25, 2.1, 4.1, 6.2], ts, w: 1.15, S: storeys([6.8, 10.45], [9.15, 12.55]), wall: REDDISH, low, ly: [2.85, 5.4], door, base: 1.55, vents: [0.45, 1.3], keys: true, roof: 15.05, d, more});
export const buildSarphatistraat113Row = row([
  [[-0.23, 9.67], [5.95, 7.64], h113([1.15, 3.05, 5.0], [1.15, 3.05], {t: 5.1, w: 1.3, y0: 0.9, y1: 5.4, leaf: OAK}, all(iron(3.15, 2.4, 6.4), hoistDormer(3.15, 1.6, 14.62, 15.9, 'bow')), 14.4)],
  [[5.95, 7.64], [12.13, 5.61], h113([1.15, 3.1, 5.05], [3.1, 5.05], {t: 1.1, w: 1.3, y0: 0.9, y1: 5.4}, all(iron(2.9, 2.5, 6.5), hoistDormer(3.05, 2.4, 14.62, 15.95, 'flat')))],
  [[12.13, 5.61], [18.86, 3.39], h117([1.15, 3.2, 5.55], [1.15, 3.2], 5.5, 5.55, 'red', pale)], [[18.86, 3.39], [25.58, 1.17], h117([1.0, 3.35, 5.4], [3.35, 5.4], 1.0, 1.0, GREY, pale)]]);
export const buildSarphatistraat121Row = row([[[0.29, 12.32], [7.02, 10.1], h117([0.95, 3.1, 5.3], [0.95, 3.1], 5.35, null)], [[7.02, 10.1], [13.74, 7.86], h117([0.95, 2.95, 5.5], [0.95, 2.95], 5.45, 5.4)], [[13.74, 7.86], [20.46, 5.63], h117([0.85, 3.25, 5.25], [3.25, 5.25], 0.9, null)]]);

/* No. 54; nos. 43 and 45, the second a white house of about 1905 with a bow window; nos. 57-63. */
export function buildSarphatistraat54(_w: number, _d: number, b: BuildingTools) {
  const a: P2 = [3.34, -6.28], z: P2 = [-3.5, -4.02], c: P2 = [0.08, 6.76], d: P2 = [5.53, 4.96], e: P2 = [4.93, 3.16], f: P2 = [6.31, 2.7], slope: Slope = {eaves: 13.7, roof: 14.7, lean: 1.4}, S = storeys([6.15, 9.8], [8.65, 11.95]), k: Look = {...PLASTER, wall: BROWN, arch: BROWN};
  const plinth = (L: number, gap?: Pt, top = 2): Piece => p => { for (const [u, v] of gap ? [[0, gap[0]], [gap[1], L]] : [[0, L]]) { p.box(u, v, 0, top - 0.12, 0, 0.05, GREY); p.box(u, v, top - 0.12, top, 0, 0.1, GREY); } };
  { const ts = [1.45, 3.7, 5.85], low = [3.7, 5.85], w = 1.25; plasterFront(b, a, z, {k, S, foot: 5.2, slope, ends: [0, 1.4], bays: ts.map(t => ({t, w})), low: [...low.map((t): Low => ({t, w, y0: 2.35, y1: 4.85, rise: 0, plain: true})), {t: 1.55, w, y0: 0.55, y1: 4.85, rise: 0, leaf: DOOR, plain: true}],
    pieces: all(crown(13.7, 1.1, {mid: [2.6, 6.7]}), plinth(7.2, [0.8, 2.3]), basement(low, 1.05, 0.35, 1.35), casing(low, w, {sill: 2.35, head: 4.85}, 0.1), casing([1.55], w, {sill: 0.6, head: 4.85}, 0.1), ...S.map(s => casing(ts, w, s, 0.1)), hoistDormer(1.45, 1.7, 13.72, 15.1, 'flat'))}); }
  // its side: two bays bricked up, the third in white frames with a stone balcony
  { const L = Math.hypot(c[0] - z[0], c[1] - z[1]), F = storeys([5.4, 9.2], [8.1, 11.4]), t = 8.8, w = 1.5; plasterFront(b, z, c, {k: {...k, frame: TRIM, sash: TRIM}, S: F, foot: 4.4, slope, ends: [1.4, 0], bays: [{t, w}], low: [{t, w, y0: 1.5, y1: 4.0, rise: 0, plain: true}],
    pieces: all(crown(13.7, 1.1, {mid: [0.2, 6.2]}), plinth(L, undefined, 1.4), framed([t], w, F[0]), framed([t], w, F[1]), framed([t], w, {sill: 1.5, head: 4.0}, {sill: false}), stoneBalcony(t, 2.7, 5.0, 0.95), blind([2.15, 4.5], 1.35, 2.1, 4.3, BROWN), ...F.map(s => blind([2.15, 4.5], 1.35, s.sill, s.head + 0.1, BROWN)))}); }
  plotBody(b, [a, z, c, d, e, f], [0, 1, 2], slope); rear(b, c, d, slope); footings(b, [a, z, c, d, e, f], YARD);
}
export function buildSarphatistraat43Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([5.55, 9.9], [8.4, 12.0]), m: P2 = [5.22, 7.58];
  line(b, [-1.16, 9.61], m, {e: 13.9, cr: 1.2, ts: [0.75, 2.65, 4.75], w: 1.15, S, wall: REDDISH, low: [0.75, 2.7], ly: [1.95, 4.15], door: {t: 4.65, w: 1.1, y0: 0.5, y1: 4.2}, base: 1.75, bc: BLACK, vents: null, yard: 1.6, d: 13.4, wings: [[0, 6.6, 13.4, 14.7, 11], [0, 5.9, 14.7, 17.6, 3.2]], more: all(course([4.65, 9.0], TRIM, 0.4, 0.12), piers([6.15], 1.7, 12.7, 0.95, 0.12, TRIM), framed([0.75, 4.75], 1.15, S[0], {sill: false}), framed([2.65], 1.15, S[0], {sill: false}), stoneBalcony(2.65, 2.3, 5.1, 0.95), hoistDormer(2.75, 1.4, 13.92, 15.3, 'flat'))});
  const z: P2 = [11.06, 5.6], L = 6.17, slope: Slope = {eaves: 14.6, roof: 14.95, lean: 1.3}, k = PLASTER, F = storeys([5.4, 9.5, 12.9], [8.2, 12.0, 14.3]);
  const low: Low[] = [{t: 0.42, w: 0.6, y0: 0.35, y1: 4.0, rise: 0.25, leaf: DOOR, plain: true}, {t: 2.85, w: 2.8, y0: 0.55, y1: 4.05, rise: 0.4, plain: true}, {t: 5.05, w: 0.8, y0: 0.35, y1: 4.0, rise: 0.25, leaf: DOOR, plain: true}];
  plasterFront(b, m, z, {k, S: F, foot: 4.5, slope, bays: [{t: 0.75, w: 1.05}, {t: 3.7, w: 1.9, floors: [2]}], low, pieces: all(p => bayWindow(p, k, {t: 3.65, w: 2.9, foot: 5.1, depth: 0.6, storeys: [{sill: 5.6, head: 8.3, top: 9.1}, {sill: 9.7, head: 11.9, top: 12.5}], corbels: true}), course([4.6], TRIM, 0.18, 0.12), p => { const top: Pt[] = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1].map((f): Pt => [L * f, 14.85 + 1.5 * Math.sin(Math.PI * f) ** 0.8]); p.slab([[0, 14.6], [L, 14.6], ...[...top].reverse()], -0.22, 0.05, TRIM); for (let i = 0; i + 1 < top.length; i++) { const [u, v] = [top[i], top[i + 1]]; p.slab([[u[0], u[1] - 0.18], [v[0], v[1] - 0.18], [v[0], v[1] + 0.04], [u[0], u[1] + 0.04]], -0.26, 0.2, TRIM); } })});
  const q = (t: number, n: number): P2 => [m[0] + (z[0] - m[0]) / L * t + (z[1] - m[1]) / L * n, m[1] + (z[1] - m[1]) / L * t - (z[0] - m[0]) / L * n];
  plotBody(b, [m, z, q(L, 12.4), q(0, 12.4)], [0, 2], slope); rear(b, q(L, 12.4), q(0, 12.4), slope); footings(b, [m, z, q(L, 17.6), q(0.1, 17.6)], 1.6);
  for (const [n0, n1, top] of [[12.4, 14.7, 6.8], [14.7, 17.6, 3.2]]) plotBody(b, [q(0.1, n0), q(L, n0), q(L, n1), q(0.1, n1)], [], {eaves: top, roof: top + 0.05, lean: 0.3});
}
export function buildSarphatistraat57Row(_w: number, _d: number, b: BuildingTools) {
  const m: P2 = [6.67, 8.41], S = storeys([5.65, 9.6], [8.45, 12.15]), ts = [1.2, 3.45, 5.7];
  line(b, [-0.38, 10.53], m, {e: 14.9, cr: 1.75, at: [0.4, 2.4, 4.6, 6.9], ts, S, wall: REDDISH, low: [3.4, 5.65], ly: [2.05, 4.65], door: {t: 1.1, w: 1.75, y0: 0.1, y1: 4.65, leaf: OAK}, lowWall: TRIM, base: 1.8, bc: BLACK, vents: null, d: 11.2, wings: [[0, 3.4, 11.2, 18.8, 14.5]], more: all(course([5.1], TRIM, 0.2, 0.14), grand(3.45, 1.15, S[0], 'flat'), iron(3.45, 2.3, 5.25), hoistDormer(3.45, 1.55, 14.92, 16.5, 'flat', false))});
  // nos. 59 and 61-63: a white house and a brick one of two together under one low cornice, wooden shop fronts below
  const z: P2 = [23.54, 2.64], L = Math.hypot(z[0] - m[0], z[1] - m[1]), u: P2 = [(z[0] - m[0]) / L, (z[1] - m[1]) / L], at = (t: number, n = 0): P2 => [m[0] + u[0] * t + u[1] * n, m[1] + u[1] * t - u[0] * n], F = storeys([5.2, 8.85], [7.85, 11.05]), slope: Slope = {eaves: 13.2, roof: 13.55, lean: 1.3};
  const shop = (a: number, z: number): Low[] => { const n = Math.max(1, Math.round((z - a) / 1.3)), s = (z - a) / n; return Array.from({length: n}, (_, i) => a + s * (i + 0.5)).flatMap((t, i): Low[] => [i === Math.floor(n / 2) ? {t, w: s - 0.14, y0: 0.15, y1: 3.0, rise: 0, leaf: DOOR, plain: true} : {t, w: s - 0.14, y0: 0.75, y1: 3.0, rise: 0, plain: true}, {t, w: s - 0.14, y0: 3.1, y1: 3.6, rise: 0, plain: true}]); };
  const half = (a: number, z: number, ts: number[], wall: Col, low: Low[], more: Piece, shops?: {t0: number; t1: number; y0: number; y1: number; col: Col}[]) => plasterFront(b, at(a), at(z), {k: {...PLASTER, wall, arch: wall, frame: TRIM, sash: TRIM}, S: F, foot: 4.4, slope, bays: ts.map(t => ({t: t - a, w: 1.12})), low: low.map(o => ({...o, t: o.t - a})), wall: 'white', ...(shops ? {shops, street: 'Sarphatistraat'} : {}), pieces: all(crown(13.2, 1.4), course([4.3], TRIM, 0.3, 0.2), wall === TRIM ? () => {} : p => all(...F.map(s => casing(ts.map(t => t - a), 1.12, s)))(p, z - a), more)});
  half(0, 6.5, [1.1, 3.0, 4.95], TRIM, shop(0.4, 5.9), all(quoins([0.2, 6.25], 4.7, 11.7), iron(3.05, 2.2, 5.05), hoistDormer(3.2, 1.6, 13.22, 14.7, 'point')));
  half(6.5, L, [9.15, 11.05, 12.9, 14.8, 16.7], REDDISH, [{t: 12.6, w: 0.95, y0: 0.15, y1: 3.0, rise: 0, leaf: DOOR, plain: true}], all(iron(9.2 - 6.5, 2.2, 5.05), iron(15 - 6.5, 2.2, 5.05), hoistDormer(15 - 6.5, 1.6, 13.22, 14.6, 'bow')), [[8, 11.7], [13.5, 17.2]].map(([t0, t1]) => ({t0: t0 - 6.5, t1: t1 - 6.5, y0: 0.75, y1: 3.0, col: 'white' as Col})));
  plotBody(b, [m, z, at(L, 12), at(0, 12)], [0, 2], slope); rear(b, at(L, 12), at(0, 12), slope); footings(b, [m, z, at(L, 22.2), at(0.3, 22.2)], YARD);
  plotBody(b, [at(0.3, 12), at(L, 12), at(L, 22.2), at(0.3, 22.2)], [], {eaves: 6, roof: 6.05, lean: 0.3});
}

export const SARPHATISTRAAT_43: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'sar-43-45': buildSarphatistraat43Row, 'sar-54': buildSarphatistraat54, 'sar-57-63': buildSarphatistraat57Row, 'sar-70-76': buildSarphatistraat70Row, 'sar-75-79': buildSarphatistraat75Row, 'sar-78-84': buildSarphatistraat78Row, 'sar-81-87': buildSarphatistraat81Row, 'sar-86-90': buildSarphatistraat86Row,
  'sar-89-95': buildSarphatistraat89Row, 'sar-92-100': buildSarphatistraat92Row, 'sar-97-101': buildSarphatistraat97Row, 'sar-105-111': buildSarphatistraat105Row, 'sar-113-119': buildSarphatistraat113Row, 'sar-121-125': buildSarphatistraat121Row};
