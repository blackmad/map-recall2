/**
 * Sarphatistraat 4-14, 7-11 and 546-594: the ornate houses at the river end and a row at the far end of the street. Nos. 4-6 are brick with
 * plaster frames over grey stone, 8-10 a double house with round arches between pilasters, 12-14 plain brick with white cross windows,
 * 7 a sandstone house with loggias, 9 a stone front under a stepped gable, 11 brick with a long iron balcony. At 546-594: a white house over a
 * black shop front, a mirrored pair with steep gables, three houses with white courses, a wooden bay and a stair behind an arch.
 *
 * Sizes were read off rectified panoramas of 2025-06 and, where trees stand before the fronts, of 2023-02-13 (Gemeente Amsterdam, CC BY 4.0).
 * A lorry hid the lower half of no. 11 in winter; that half is off the summer photo. No photo shows the backs: plain brick, three windows a floor.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archRing, bayWindow, rect, type Col, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, STONE, TRIM} from './amsterdam-1910-row';
import {all, balustrade, basement, course, piers, quoins, storeys, type Piece} from './amsterdam-1870-row';
import {blocks, crown, footings, framed, hoistDormer, lowOpenings, plasterFront, plotBody, PLASTER, type Gap, type Low, type PlasterFront} from './amsterdam-plaster-row';
import {casing, iron, rear, YARD} from './sarphatistraat-43-builder';

const BROWN: Col = 'brick', REDDISH: Col = 'sandstone', GREY: Col = 'concrete', SAND: Col = 'blue', PALE: Col = 'gold', DOOR: Col = 'green', OAK: Col = 'bronze', BLACK: Col = 'greyBrick', SALMON: Col = 'red';
export const at = (ts: number[], w: number) => ts.map(t => ({t, w}));
export const white = (wall: Col): Look => ({...PLASTER, wall, arch: wall, frame: TRIM, sash: TRIM});
export const sq = (t: number, w: number, y0: number, y1: number, leaf?: Col): Low => ({t, w, y0, y1, rise: 0, plain: true, ...(leaf ? {leaf} : {})});
const holes = (ts: number[], w: number, S: {sill: number; head: number}[]): Gap[] => S.flatMap(s => ts.map((t): Gap => [t, w, s.sill, s.head]));
interface Plot {/** its depth */ d: number; /** lower parts behind: [from, to, depth from, to, height] */ wings?: number[][]; /** how far its yard lies below the street */ yard?: number; /** the ends that stand free */ free?: number[]; /** draws those ends itself, from the outline */ side?: (ring: P2[]) => void}
/** One house between its neighbours: the front, a plain back, the lower parts behind it, its foundation. */
export function plot(b: BuildingTools, a: P2, z: P2, {d, wings = [], free = [], side, yard = YARD}: Plot, o: PlasterFront) {
  const L = Math.hypot(z[0] - a[0], z[1] - a[1]), u: P2 = [(z[0] - a[0]) / L, (z[1] - a[1]) / L], q = (t: number, n: number): P2 => [a[0] + u[0] * t + u[1] * n, a[1] + u[1] * t - u[0] * n];
  const ring4 = [a, z, q(L, d), q(0, d)], [e0, e1] = o.ends ?? [0, 0];
  plasterFront(b, a, z, o); plotBody(b, ring4, [0, 2, ...free], o.slope); rear(b, q(L, d), q(0, d), o.slope); footings(b, ring4, yard);
  // an end that stands free: bare brick under the same eaves, unless the house brings a side front of its own
  for (const i of side ? [] : free) plasterFront(b, ring4[i], ring4[(i + 1) % 4], {k: o.k, S: [], bays: [], low: [], foot: o.foot, wall: (o.k ?? PLASTER).wall, slope: o.slope, ends: i === 1 ? [e1, 0] : [0, e0], pieces: course([o.slope.eaves - 0.3], TRIM, 0.28, 0.14)});
  side?.(ring4);
  for (const [t0, t1, n0, n1, top] of wings) { const s: Slope = {eaves: top, roof: top + 0.05, lean: 0.3}, ring = [q(t0, n0), q(t1, n0), q(t1, n1), q(t0, n1)], high = top > 7 && !wings.some(w => w[2] === n1 && w[0] < t1 && w[1] > t0); plotBody(b, ring, high ? [2] : [], s); if (high) rear(b, ring[2], ring[3], s); footings(b, ring, yard); }
}
/** A plinth or a stone ground storey in courses, open at its windows and doors. */
export const stone = (L: number, y1: number, low: Low[], c: Col, step = 0.45): Piece => blocks(0, L, 0, y1, low.map((l): Gap => [l.t, (l.w ?? 1.15) + 0.04, l.y0 ?? 2, l.y1 ?? 4.5]), step, c, 0.05);
/** A pediment on two brackets over a door. */
const pediment = (t: number, w: number, y: number, c: Col): Piece => p => { p.box(t - w / 2, t + w / 2, y, y + 0.14, 0, 0.42, c); p.slab([[t - w / 2, y + 0.14], [t + w / 2, y + 0.14], [t, y + 0.62]], 0, 0.36, c); for (const s of [-1, 1]) p.box(t + s * (w / 2 - 0.3) - 0.14, t + s * (w / 2 - 0.3) + 0.14, y - 0.5, y, 0, 0.3, c); };
/** Round arches of plaster on posts beside tall windows. */
const round = (ts: number[], w: number, sill: number, spring: number, c: Col = TRIM): Piece => p => { for (const t of ts) { archRing(p, {t, w, sill, spring, crown: spring + w / 2}, c, {th: 0.24}); for (const s of [-1, 1]) { p.box(t + s * (w / 2 + 0.12) - 0.12, t + s * (w / 2 + 0.12) + 0.12, sill, spring - 0.12, 0, 0.1, c); p.box(t + s * (w / 2 + 0.12) - 0.17, t + s * (w / 2 + 0.12) + 0.17, spring - 0.12, spring + 0.04, 0, 0.16, c); } } };
/** A cornice, a window frame and a balcony cut in the stone of the house itself. */
const stoneCrown = (e: number, h: number, c: Col): Piece => (p, L) => { p.box(0, L, e - h, e - 0.34, 0, 0.08, c); p.run([[0, e - 0.42], [0.28, e - 0.38], [0.36, e - 0.24], [0.5, e - 0.14], [0.54, e + 0.03], [0, e + 0.03]], 0, L, c); for (let i = 0, n = Math.round(L / 0.42); i < n; i++) p.box(L * (i + 0.5) / n - 0.08, L * (i + 0.5) / n + 0.08, e - 0.6, e - 0.4, 0, 0.26, c); };
const stoneFrame = (ts: number[], w: number, s: {sill: number; head: number}, c: Col): Piece => p => { for (const t of ts) { for (const x of [t - w / 2 - 0.2, t + w / 2]) p.box(x, x + 0.2, s.sill, s.head, 0, 0.09, c); p.box(t - w / 2 - 0.26, t + w / 2 + 0.26, s.head, s.head + 0.26, 0, 0.13, c); p.box(t - w / 2 - 0.26, t + w / 2 + 0.26, s.sill - 0.15, s.sill - 0.13, 0, 0.18, c); } };
const stoneLedge = (t: number, w: number, y: number, h: number, c: Col): Piece => all(p => { p.box(t - w / 2, t + w / 2, y - 0.25, y, 0, 0.66, c); for (const s of [-1, 1]) { p.run([[0, y - 0.95], [0.12, y - 0.95], [0.5, y - 0.3], [0, y - 0.25]], t + s * (w / 2 - 0.35) - 0.13, t + s * (w / 2 - 0.35) + 0.13, c); p.box(t + s * (w / 2 - 0.08) - 0.08, t + s * (w / 2 - 0.08) + 0.08, y, y + h, 0, 0.62, c); }
  p.box(t - w / 2, t + w / 2, y + h - 0.13, y + h, 0.44, 0.66, c); for (let i = 0, n = Math.round(w / 0.24); i < n; i++) { const x = t - w / 2 + w * (i + 0.5) / n; p.box(x - 0.05, x + 0.05, y, y + h - 0.13, 0.5, 0.6, c); } });
/** A small round ornament between two pilasters. */
export const roundel = (t: number, y: number): Piece => p => { const ring = (r: number): Pt[] => Array.from({length: 12}, (_, i): Pt => [t + r * Math.cos(i * Math.PI / 6), y + r * Math.sin(i * Math.PI / 6)]); p.slab(ring(0.34), 0, 0.09, TRIM, [ring(0.2)]); };
/** A round window in a white frame on the roof. */
const bullseye = (t: number, y: number): Piece => p => { const ring = (r: number): Pt[] => Array.from({length: 12}, (_, i): Pt => [t + r * Math.cos(i * Math.PI / 6), y + r * Math.sin(i * Math.PI / 6)]); p.box(t - 0.5, t + 0.5, y - 0.6, y - 0.36, -0.9, 0.04, TRIM); p.slab(ring(0.52), -0.9, 0.02, TRIM); p.face(ring(0.34), [], 0.03, 'glass'); };

/* Nos. 4-6: brick between white corner piers, plaster frames, a grey stone ground storey. */
function house4(b: BuildingTools) {
  const ts = [2.88, 6.25, 9.6], S = storeys([4.45, 9.5], [7.4, 11.9]), low = [sq(2.88, 1.5, 0.2, 3.0, DOOR), sq(6.25, 1.5, 1.1, 3.0), sq(9.6, 1.4, 1.1, 3.0)], L = 12.08;
  plot(b, [5.906, -7.355], [-5.853, -4.588], {d: 15.8, wings: [[0, 11.5, 15.8, 18.7, 9.4]], free: [1]}, {k: {...PLASTER, wall: REDDISH, arch: REDDISH}, S, foot: 4.2, bays: at(ts, 1.45), low, wall: GREY, slope: {eaves: 14.85, roof: 16.1, lean: 1.5}, ends: [1.4, 1.4],
    pieces: all(crown(14.85, 1.85, {mid: [4.4, 8.1], teeth: 0.36}), stone(L, 3.5, low, GREY), course([3.55], STONE, 0.14, 0.2), p => { for (const [u, v] of [[0, 4.95], [7.55, L]]) p.box(u, v, 3.7, 4.24, 0, 0.09, GREY); }, course([4.24], STONE, 0.14, 0.2),
      balustrade(5.1, 7.4, 3.7, 0.72, GREY, 0.3), blocks(0, 1.05, 4.4, 12.95, [], 0.46), blocks(L - 1.05, L, 4.4, 12.95, [], 0.46), framed(ts, 1.45, S[0], {lid: 'point', sill: false}), framed([2.88, 9.6], 1.45, S[1], {lid: 'flat'}), framed([6.25], 1.45, S[1], {lid: 'point'}),
      course([8.98], TRIM, 0.22, 0.12), hoistDormer(6.25, 1.75, 14.87, 16.7, 'bow', false), bullseye(2.85, 15.45), bullseye(9.6, 15.45))});
}
/** The order of nos. 8-10 on both their fronts: pilasters, fluted below and plain above, and between the storeys a frieze with brick panels. */
const order = (posts: number[], panels: number[]): Piece => (p, L) => {
  for (const t of posts) for (const [y0, y1] of [[3.95, 7.2], [8.5, 12.3]]) { p.box(t - 0.2, t + 0.2, y0, y1, 0, 0.12, TRIM); p.box(t - 0.26, t + 0.26, y0, y0 + 0.3, 0, 0.17, TRIM); p.box(t - 0.26, t + 0.26, y1 - 0.25, y1, 0, 0.18, TRIM); }
  p.box(0, L, 7.25, 8.42, 0, 0.14, TRIM); p.box(0, L, 8.3, 8.45, 0, 0.26, TRIM); p.box(0, L, 7.22, 7.36, 0, 0.2, TRIM); for (const t of panels) p.face(rect(t - 0.34, t + 0.34, 7.55, 8.1), [], 0.15, REDDISH);
};
/** A niche in the shape of its neighbours' windows, plastered shut. */
const shut = (t: number, w: number, y0: number, y1: number, rise: number): Piece => p => p.slab(rise ? [[t - w / 2, y0], [t + w / 2, y0], ...Array.from({length: 9}, (_, i): Pt => [t + w / 2 * Math.cos(Math.PI * i / 8), y1 - rise + rise * Math.sin(Math.PI * i / 8)])] : rect(t - w / 2, t + w / 2, y0, y1), 0, 0.04, TRIM);
/** A closed wooden bay before a plain wall: white, one wide window in three lights in front. */
export const oriel = (t: number, w: number, y0: number, y1: number): Piece => p => { const a = t - w / 2, z = t + w / 2, s = y0 + 1.0, h = y1 - 1.1, m = h - 0.8; p.box(a, z, y0, y1 - 0.2, 0, 0.5, TRIM); p.box(a - 0.05, z + 0.05, s - 0.1, s, 0, 0.66, TRIM); p.box(a - 0.1, z + 0.1, y1 - 0.2, y1, 0, 0.7, TRIM); p.box(a, z, y0, s - 0.1, 0.5, 0.6, TRIM); p.box(a, z, h, y1 - 0.2, 0.5, 0.6, TRIM);
  p.face(rect(a + 0.12, z - 0.12, s, h), [], 0.51, 'glass'); p.slab(rect(a, z, s, h), 0.5, 0.6, TRIM, [rect(a + 0.12, z - 0.12, m + 0.05, h - 0.07), rect(a + 0.12, t - 0.05, s + 0.07, m - 0.05), rect(t + 0.05, z - 0.12, s + 0.07, m - 0.05)]); };
/* Nos. 8-10, on the corner of the Achter Oosteinde: two doors under grey pediments, round arches, pilasters over two storeys, a tall dormer
 * over the main door. The side has the same order, one window plastered shut and a wooden bay. */
function house8(b: BuildingTools) {
  const ts = [1.95, 5.49, 8.94, 12.29, 15.34], S = storeys([8.55], [11.0]), w = 1.35, L = 17.04, k: Look = {...PLASTER, wall: REDDISH, arch: REDDISH}, slope: Slope = {eaves: 13.9, roof: 16.6, lean: 1.5}, D = 17.7;
  const G: Low[] = [sq(1.95, 1.35, 0.55, 2.2), {t: 5.49, w: 1.5, y0: 0.15, y1: 2.45, rise: 0.45, leaf: DOOR, plain: true}, sq(8.94, 1.35, 0.55, 2.2), {t: 12.29, w: 1.55, y0: 0.15, y1: 2.5, rise: 0.45, leaf: OAK, plain: true}, sq(15.29, 1.35, 0.55, 2.2)];
  const arch = (t: number): Low => ({t, w, y0: 3.95, y1: 6.7, rise: w / 2, plain: true}), small = (t: number) => hoistDormer(t, 1.25, 13.92, 15.25, 'point', false);
  const side = (r: P2[]) => { const M = 9.45, F = 14.5, B = 4.4, low = [sq(M - 0.75, 0.75, 1.5, 2.75), sq(M + 0.75, 0.75, 1.5, 2.75), sq(F, 1.15, 1.3, 2.75), arch(F)];
    plasterFront(b, r[3], r[0], {k, S, foot: 7.4, bays: at([M, F], 1.25), low, wall: REDDISH, slope, ends: [0, 1.5], pieces: all(crown(13.9, 1.5, {teeth: 0.4}), stone(D, 2.95, low, TRIM), p => p.box(0, D, 0, 1.0, 0, 0.08, GREY), course([2.95], TRIM, 0.85, 0.08), course([3.8], TRIM, 0.13, 0.2), order([2.1, 6.85, 7.75, 11.2, 12.3, D - 0.25], [3.0, 3.8, 5.2, 6.0, 12.9, 13.7, 15.3, 16.2]),
      round([B, F], w, 3.95, 6.02), shut(B, w, 3.95, 6.7, w / 2), shut(B, 1.25, S[0].sill, S[0].head, 0), shut(B, 1.2, 1.3, 2.75, 0), framed([B, M, F], 1.25, S[0], {lid: 'flat', sill: false}), oriel(M, 2.4, 3.6, 8.5), roundel(7.3, 10.4), roundel(11.75, 10.4), small(B), hoistDormer(M, 1.7, 13.92, 15.7, 'bow', false), small(F))}); };
  plot(b, [44.13, -16.23], [27.5, -12.5], {d: D, free: [3], side}, {k, S, foot: 7.4, bays: at(ts, 1.25), low: [...G, ...ts.map(arch)], wall: REDDISH, slope, ends: [1.5, 0],
    pieces: all(crown(13.9, 1.5, {mid: [10.49, 14.09], teeth: 0.4}), stone(L, 2.95, G, GREY), course([2.95], TRIM, 0.85, 0.08), course([3.8], TRIM, 0.13, 0.2), pediment(5.49, 2.9, 3.0, GREY), pediment(12.29, 3.0, 3.05, GREY), round(ts, w, 3.95, 6.02), order([0.25, 3.72, 6.79, 7.54, 10.39, 13.94, 16.74], [1.2, 2.7, 4.74, 6.19, 8.24, 9.64, 14.74, 15.99]),
      p => { archRing(p, {t: 12.29, w: 1.6, sill: 9, spring: 11.35, crown: 12.15}, TRIM, {th: 0.26}); p.slab(Array.from({length: 9}, (_, i): Pt => [12.29 + 0.78 * Math.cos(Math.PI * i / 8), 11.3 + 0.78 * Math.sin(Math.PI * i / 8)]), 0, 0.05, TRIM); }, framed([1.95, 5.49, 8.94, 15.34], 1.25, S[0], {lid: 'flat', sill: false}), framed([12.29], 1.25, S[0], {sill: false, key: false}), ...[1.95, 5.49, 8.94, 15.34].map(small),
      hoistDormer(12.29, 2.7, 13.95, 15.6, 'bow', false), p => { p.box(11.39, 13.19, 15.6, 17.0, -1.6, 0.06, TRIM); p.slab([[11.14, 17.0], [13.44, 17.0], ...[0.85, 0.65, 0.35, 0.15].map((f): Pt => [11.14 + 2.3 * f, 17.0 + 0.75 * Math.sin(Math.PI * f)])], -1.7, 0.24, TRIM); })});
}
/* Nos. 12-14: five bays of white cross windows in brown brick, the middle a little forward, a hipped slate roof. */
function house12(b: BuildingTools) {
  const ts = [1.5, 4.1, 7.12, 10.1, 12.55], S = storeys([5.55, 10.15], [8.75, 12.4]), side = [1.5, 4.1, 10.1, 12.55], low = [...side.map(t => sq(t, 1.5, 1.55, 3.6)), sq(7.12, 1.75, 0.15, 3.6, DOOR)], L = 14.36, k = white(BROWN);
  const cross = (y: number, ts: number[]): Piece => p => { for (const t of ts) p.box(t - 0.72, t + 0.72, y - 0.045, y + 0.045, -0.1, -0.05, TRIM); };
  plot(b, [27.5, -12.5], [13.49, -9.33], {d: 14.6, wings: [[0, 6.35, 14.6, 20.3, 13.6], [6.35, 14.1, 14.6, 17.6, 13.6]], free: [1]}, {k, S, foot: 4.3, bays: at(ts, 1.5), low, wall: GREY, slope: {eaves: 14.0, roof: 17.3, lean: 2.4}, ends: [2.2, 2.2],
    pieces: all(crown(14.0, 1.05, {mid: [5.3, 8.95]}), stone(L, 3.95, low, GREY), course([3.98], GREY, 0.3, 0.16), casing(side, 1.5, {sill: 1.55, head: 3.6}, 0.08), ...S.map(s => casing(ts, 1.5, s, 0.08)), cross(6.6, ts), cross(10.9, ts), cross(2.2, side),
      p => { p.slab(rect(5.3, 8.95, 4.5, 12.95), 0, 0.07, BROWN, S.map(s => rect(7.12 - 0.86, 7.12 + 0.86, s.sill - 0.14, s.head + 0.1))); for (const [t, w] of [[0.3, 0.55], [2.8, 0.7], [5.5, 1.0], [8.75, 1.0], [11.35, 0.7], [14.0, 0.6]]) { p.box(t - w / 2, t + w / 2, 4.42, 4.85, 0, 0.12, TRIM); p.box(t - w / 2, t + w / 2, 12.55, 12.96, 0, 0.16, TRIM); } },
      ...[2.05, 4.1, 10.1, 12.1].map(t => hoistDormer(t, 1.15, 14.05, 15.35, 'point', false)), hoistDormer(7.12, 2.3, 14.02, 16.1, 'point', false))});
}
export const buildSarphatistraat4Row = (_w: number, _d: number, b: BuildingTools) => { house4(b); house8(b); house12(b); };

/* No. 7, of red sandstone, with pairs of arches on the left; no. 9, of pale stone; no. 11, of brick. */
export function buildSarphatistraat7Row(_w: number, _d: number, b: BuildingTools) {
  { const k: Look = {...PLASTER, wall: SAND, arch: SAND}, L = 7.98, R = 5.85, S = storeys([6.95, 11.0, 14.6], [9.3, 13.2, 16.4]);
    const pairs: Low[] = [0.95, 3.1].map((t): Low => ({t, w: 1.4, y0: 6.95, y1: 9.45, rise: 0.7, plain: true})), low: Low[] = [sq(1.0, 1.3, 2.75, 5.2), sq(3.1, 1.3, 2.75, 5.2), sq(R, 1.3, 1.1, 5.2, DOOR), ...pairs];
    // the front is drawn in two: the arches need openings of their own, the right strip has square windows
    plot(b, [-2.727, 9.291], [5.012, 7.336], {yard: 2.2, d: 11, wings: [[0, 5.2, 11, 16.2, 11.6], [0, 5.2, 16.2, 19.4, 7.6], [5.2, L, 11, 19.4, 14.9], [5.2, L, 19.4, 24.1, 3.2]]}, {k, S, foot: 9.8, bays: [{t: R, w: 1.25, floors: [1, 2]}, {t: 1.05, w: 1.5, floors: [1]}, {t: 3.0, w: 1.5, floors: [1]}, ...[0.8, 2.05, 3.3].map(t => ({t, w: 0.95, floors: [2]}))], low: [...low, sq(R, 1.25, 6.95, 9.3)], wall: SAND, slope: {eaves: 18.2, roof: 18.5, lean: 1.2},
      pieces: all(stoneCrown(18.2, 0.9, SAND), course([5.75], SAND, 0.3, 0.16), course([9.95], SAND, 0.4, 0.2), course([13.85], SAND, 0.3, 0.2), p => { for (const t of [0.95, 3.1]) archRing(p, {t, w: 1.4, sill: 6.95, spring: 8.77, crown: 9.47}, SAND, {th: 0.2}); }, piers([4.35, 7.55], 5.9, 17.4, 0.4, 0.16, SAND), stoneLedge(R, 2.9, 6.1, 0.8, SAND), balustrade(0.2, 4.1, 10.35, 0.62, SAND, 0.2), balustrade(0.2, 4.1, 14.1, 0.5, SAND, 0.2),
        stoneFrame([1.0, 3.1], 1.3, {sill: 2.75, head: 5.2}, SAND), balustrade(0.2, 4.1, 1.3, 1.0, SAND, 0.16), stoneFrame([R], 1.25, S[1], SAND), stoneFrame([R], 1.25, S[2], SAND), p => { archRing(p, {t: 2.03, w: 3.7, sill: 11, spring: 13.25, crown: 13.8}, SAND, {th: 0.3}); for (const t of [0.8, 2.05, 3.3]) archRing(p, {t, w: 0.95, sill: 14.6, spring: 16.42, crown: 16.85}, SAND, {th: 0.2}); p.box(5.05, 6.65, 5.24, 5.7, 0, 0.3, SAND); })}); }
  { const wood: Look = {...PLASTER, wall: PALE, arch: PALE, frame: OAK, sash: OAK}, ts = [1.18, 3.65, 6.1], S = storeys([7.1, 11.7], [9.9, 14.2]), low: Low[] = [{t: 1.15, w: 1.4, y0: 0.7, y1: 5.1, rise: 0.25, leaf: OAK, plain: true}, ...[3.62, 6.1].map((t): Low => ({t, w: 1.42, y0: 2.3, y1: 5.1, rise: 0.25, plain: true})), ...[3.62, 6.1].map((t): Low => ({t, w: 1.3, y0: 0.8, y1: 1.45, rise: 0.2, plain: true}))];
    plot(b, [5.012, 7.336], [12.766, 5.367], {yard: 2.2, d: 13.4}, {k: wood, S, foot: 5.6, bays: at(ts, 1.42), low, wall: PALE, slope: {eaves: 16.25, roof: 18.3, lean: 1.3},
      pieces: all(stoneCrown(16.25, 0.75, PALE), course([2.0, 5.65, 6.75], PALE, 0.18, 0.12), course([10.45, 11.4, 15.1], PALE, 0.2, 0.12), blocks(0, 8, 2.2, 5.6, low.filter(l => l.y0! < 0.8 || l.y0! > 2).map((l): Gap => [l.t, l.w! + 0.1, l.y0!, l.y1! + 0.1]), 0.48, PALE, 0.04), ...[0, 1].map((i): Piece => p => { for (const t of ts) { p.box(t - 0.95, t + 0.95, S[i].head + 0.08, S[i].head + 0.26, 0, 0.12, PALE); archRing(p, {t, w: 1.42, sill: S[i].sill, spring: S[i].head + 0.28, crown: S[i].head + 0.62}, PALE, {th: 0.16}); } }),
        p => { const t = 3.62; p.slab([[t - 1.15, 16.27], [t + 1.15, 16.27], [t + 1.15, 17.7], [t + 0.75, 17.7], [t + 0.75, 18.6], [t + 0.3, 18.6], [t + 0.3, 19.3], [t - 0.3, 19.3], [t - 0.3, 18.6], [t - 0.75, 18.6], [t - 0.75, 17.7], [t - 1.15, 17.7]], -0.3, 0.12, PALE, [], {back: true}); p.face(rect(t - 0.55, t + 0.55, 16.6, 18.1), [], 0.125, 'glass'); p.slab(rect(t - 0.65, t + 0.65, 16.5, 18.2), 0.12, 0.2, OAK, [rect(t - 0.52, t - 0.04, 16.62, 18.08), rect(t + 0.04, t + 0.52, 16.62, 18.08)]); p.box(t - 1.1, t + 1.1, 16.27, 17.7, -1.4, -0.3, 'slate'); })}); }
  { const ts = [1.7, 4.38, 7.1], w = 1.35, S = storeys([5.0, 9.7], [7.8, 11.9]), low = [sq(1.65, 1.35, 2.0, 4.0), sq(4.35, 1.5, 0.6, 4.0, OAK), sq(7.1, 1.35, 2.0, 4.0)], L = 9.03;
    plot(b, [12.766, 5.367], [21.517, 3.145], {yard: 2.2, d: 12.4, wings: [[0, 1.95, 12.4, 18.2, 13.4], [1.95, 7.3, 12.4, 14.5, 12.8], [7.3, L, 12.4, 20.4, 12.8], [7.3, L, 20.4, 27.2, 2.8]]}, {k: {...PLASTER, wall: REDDISH, arch: REDDISH, frame: OAK, sash: OAK}, S, foot: 4.4, bays: at(ts, w), low, wall: REDDISH, slope: {eaves: 13.55, roof: 16.6, lean: 1.5},
      pieces: all(crown(13.55, 1.2, {at: [0.35, 3.05, 5.7, 8.65], teeth: 0.42}), framed(low.map(l => l.t), w, {sill: 2.0, head: 4.0}, {sill: false, key: false}), framed([1.7, 7.1], w, S[0], {lid: 'flat', sill: false}), framed([4.38], w, S[0], {lid: 'point', sill: false}), framed(ts, w, S[1], {apron: true}), iron(4.5, 8.3, 4.72), p => { for (const [u, v] of [[0, 3.5], [5.2, L]]) { p.box(u, v, 0, 1.6, 0, 0.05, GREY); p.box(u, v, 1.6, 1.74, 0, 0.12, STONE); } },
        basement([1.65, 7.1], 1.2, 0.6, 1.15), hoistDormer(1.35, 1.5, 13.57, 15.4, 'point', false), hoistDormer(4.38, 1.5, 13.57, 15.4, 'point', false), hoistDormer(7.1, 1.5, 13.57, 15.4, 'point', false))}); }
}

/* Nos. 546-594. */
export function buildSarphatistraat546Row(_w: number, _d: number, b: BuildingTools) {
  // the white house: its left metre is the brick of the house itself, a black wooden front below
  { const ts = [2.8, 5.12], S = storeys([4.05, 7.15, 10.4], [5.95, 9.3, 12.25]), low = [sq(0.5, 0.75, 0.15, 2.7, DOOR), sq(2.6, 1.7, 0.75, 2.75), sq(4.0, 0.75, 0.1, 2.75, OAK), sq(5.45, 1.75, 0.75, 2.75)];
    plot(b, [-1.205, -8.245], [-6.994, -4.628], {d: 10.4, wings: [[2, 6.4, 10.4, 17.8, 13]], free: [1]}, {k: {...PLASTER, wall: TRIM}, S, foot: 3.4, bays: at(ts, 1.1), low, wall: BLACK, slope: {eaves: 13.95, roof: 14.9, lean: 1.4}, ends: [0, 1.2],
      pieces: all(crown(13.95, 0.95), framed(ts, 1.1, S[0], {lid: 'flat', sill: false, key: false}), framed(ts, 1.1, S[1], {lid: 'bow', key: false}), framed(ts, 1.1, S[2], {key: false}), course([3.05], TRIM, 0.32, 0.16), course([3.42], BLACK, 0.5, 0.05), balustrade(2.1, 3.5, 3.42, 0.6, TRIM, 0.24), balustrade(4.42, 5.82, 3.42, 0.6, TRIM, 0.24), hoistDormer(4.0, 1.1, 13.97, 15.05, 'bow', false),
        p => { for (const [t, w] of [[2.6, 1.7], [5.45, 1.75]]) { const n = 7; for (let i = 1; i < n; i++) { const x = t - w / 2 + w * i / n; p.box(x - 0.03, x + 0.03, 1.55, 2.3, -0.1, -0.02, TRIM); } p.box(t - w / 2, t + w / 2, 0.78, 1.5, -0.1, 0.02, TRIM); } p.box(0, 0.95, 3.95, 12.9, 0, 0.03, BROWN); })}); }
  // two houses that mirror each other: a steep gable over two windows, balconies, a stair behind an arch
  const pair = (a: P2, z: P2, right: boolean, d: number, wings: number[][]) => { const L = 5.78, m = (t: number) => right ? L - t : t, S = storeys([4.1, 7.2, 10.35], [6.25, 9.4, 12.6]), g = m(1.2), k = white(BROWN), E = 13.75;
    const low = [sq(m(1.15), 1.1, 1.1, 3.0), sq(m(2.8), 1.1, 1.1, 3.0), sq(m(3.98), 0.44, 0.1, 2.7, DOOR)], up = [m(1.15), m(2.8)], far = m(4.65);
    plot(b, a, z, {d, wings}, {k, S, foot: 6.45, bays: [...up.map(t => ({t, w: 1.12, floors: [1, 2]})), {t: far, w: 1.2, floors: [1, 2]}], low: [...low, ...up.map(t => sq(t, 1.12, 4.1, 6.25)), {t: m(4.86), w: 1.2, y0: 3.45, y1: 6.15, rise: 0.55, leaf: DOOR, plain: true, inside: true}], wall: BROWN, slope: {eaves: E, roof: 15.2, lean: 1.1},
      pieces: all(crown(E, 0.5, {teeth: 0.55}), casing(low.slice(0, 2).map(l => l.t), 1.1, {sill: 1.1, head: 3.0}, 0.06), casing(up, 1.12, {sill: 4.1, head: 6.25}, 0.06), ...S.slice(1).map(s => casing([...up, far], 1.15, s, 0.06)), course([3.3], TRIM, 0.12, 0.08, right ? [L - 3.7, L] : [0, 3.7]), ...[3.85, 7.0, 10.15].map(y => iron(m(1.95), 3.5, y)),
        p => { p.slab([[g - 1.0, E - 0.6], [g + 1.0, E - 0.6], [g + 1.0, 14.9], [g, 15.95], [g - 1.0, 14.9]], 0, 0.16, BROWN); for (const s of [-1, 1]) { const q: Pt[] = [[g, 15.9], [g + s * 1.1, 14.75], [g + s * 1.1, 14.9], [g, 16.08]]; p.slab(s < 0 ? q : q.reverse(), 0, 0.26, TRIM); }
          const arc = (r: number): Pt[] => [[g - r, 13.75], [g + r, 13.75], ...[0, 0.25, 0.5, 0.75, 1].map((f): Pt => [g + r * Math.cos(Math.PI * f), 14.75 + r * Math.sin(Math.PI * f)])]; p.slab(arc(0.5), 0.16, 0.22, TRIM, [arc(0.42)]); p.face(arc(0.44), [], 0.17, 'glass'); p.box(g - 0.06, g + 0.06, 15.5, 15.64, 0.16, 0.9, TRIM);
          archRing(p, {t: m(4.86), w: 1.2, sill: 3.4, spring: 5.6, crown: 6.15}, BLACK, {th: 0.22}); for (const s of [-0.74, 0.74]) p.box(m(4.86) + s - 0.14, m(4.86) + s + 0.14, 5.3, 5.5, 0, 0.1, TRIM); })}); };
  pair([3.59, -11.468], [-1.234, -8.288], false, 12.4, [[0.9, 5.7, 12.4, 14.2, 11.4]]); pair([8.415, -14.649], [3.59, -11.468], true, 12.6, [[0, 5.7, 12.6, 16.2, 2.9]]);
  // three houses of one design with white courses in the brick; the middle one is painted
  const band = (a: P2, z: P2, wall: Col, dorm: 'flat' | 'point', free: number[]) => { const L = 6.33, S = storeys([6.15, 9.4], [8.35, 11.7]), k = white(wall), raised = [1.38, 3.12], low = [sq(1.38, 1.05, 0.45, 2.0), sq(3.12, 1.05, 0.45, 2.0), sq(4.5, 0.42, 0.1, 2.1, DOOR)];
    const more: Low[] = [...raised.map(t => sq(t, 1.08, 3.1, 4.95)), {t: 5.32, w: 1.05, y0: 2.45, y1: 5.05, rise: 0.48, leaf: DOOR, plain: true, inside: true}], three = [1.38, 3.15, 5.25], gaps = [...low, ...more].map((l): Gap => [l.t, l.w! + 0.2, l.y0!, l.y1! + 0.1]);
    plot(b, a, z, {d: 12.4, free}, {k, S, foot: 5.2, bays: [{t: 1.38, w: 1.1}, {t: 3.15, w: 1.1, floors: [1]}, {t: 5.25, w: 1.05}], low: [...low, ...more], wall, slope: {eaves: 13.55, roof: 14.6, lean: 1.2}, ends: [0, 0],
      pieces: all(crown(13.55, 1.2, {teeth: 0.24}), ...[1.0, 1.75, 2.65, 3.6, 4.35].map(y => blocks(0, L, y, y + 0.22, gaps, 0.3, TRIM, 0.03)), ...[6.0, 6.85, 7.7, 9.3, 10.1, 10.95].map(y => blocks(0, L, y, y + 0.22, [...holes([1.38, 5.25], 1.3, S), [3.15, 1.95, 5.2, 9.2], [3.15, 1.3, 9.4, 11.7]], 0.3, TRIM, 0.03)),
        casing(raised, 1.08, {sill: 3.1, head: 4.95}, 0.05), casing([1.38, 5.25], 1.08, S[0], 0.05), casing(three, 1.08, S[1], 0.05), casing([1.38, 3.12], 1.05, {sill: 0.45, head: 2.0}, 0.05), p => { for (const [ts, y] of [[raised, 4.95], [[1.38, 5.25], 8.35], [three, 11.7]] as [number[], number][]) for (const t of ts) for (const x of [t - 0.58, t, t + 0.58]) p.box(x - 0.1, x + 0.1, y + 0.08, y + 0.4, 0, 0.08, TRIM); },
        p => { bayWindow(p, {...BRICK, trim: TRIM, sash: TRIM}, {t: 3.17, w: 1.95, foot: 5.3, depth: 0.6, storeys: [{sill: 6.4, head: 8.85, top: 9.3}], railing: 0.95}); archRing(p, {t: 5.32, w: 1.05, sill: 2.4, spring: 4.57, crown: 5.05}, TRIM, {th: 0.2}); for (const x of [4.68, 5.96]) p.box(x - 0.13, x + 0.13, 4.2, 4.4, 0, 0.12, TRIM); },
        hoistDormer(3.17, 1.6, 13.57, 14.95, dorm))}); };
  band([12.925, -19.085], [8.415, -14.649], BROWN, 'flat', []); band([17.435, -23.521], [12.925, -19.085], SALMON, 'flat', []); band([21.945, -27.959], [17.435, -23.521], BROWN, 'point', [3]);
}
export const SARPHATISTRAAT_4: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'sar-4-14': buildSarphatistraat4Row, 'sar-7-11': buildSarphatistraat7Row, 'sar-546-594': buildSarphatistraat546Row};
