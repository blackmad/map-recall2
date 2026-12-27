/**
 * Sarphatistraat 16-36, the plastered town houses of about 1875 between the Weteringlaan and the Spinozastraat, one line each. Nos. 24, 26, 28
 * and 30 are one design: plaster with panels of brick round the side windows, a middle that steps forward with a stone balcony on two carved
 * brackets, tall windows and a door under shallow arches over a barred basement; the door stands left, right, left, right. No. 32 closes that
 * row on the corner, no. 16 the other end; nos. 34 and 36 are painted houses with red-brown frames, no. 34 with the low garage behind it.
 *
 * Sizes were read off rectified panoramas of 2021-12 to 2025-09 (Gemeente Amsterdam, CC BY 4.0). A tree hides the west side of no. 16 from
 * 16 m on: its last windows repeat the first ones, bricked up where no photo shows glass. No photo shows the backs of nos. 16-32 either: they
 * are plain brick with three windows a floor. The yards behind lie up to a metre under the street.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {balcony, blockBody, railing, type Col, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, front, STONE, TRIM} from './amsterdam-1910-row';
import {all, basement, cornice, course, juliet, piers, quoins, storeys, type Piece} from './amsterdam-1870-row';
import {archHead, blind, blocks, brickPanel, crown, footings, framed, hoistDormer, lowOpenings, plasterFront, plotBody, PLASTER, stoneBalcony, type Gap, type Low, type PlasterFront} from './amsterdam-plaster-row';

const STREET = 'Sarphatistraat', DOOR: Col = 'green', GREY: Col = 'concrete';
const roof = (e: number, up = 0.35, lean = 1.3): Slope => ({eaves: e, roof: e + up, lean});
const at = (ts: number[], w = 1.15) => ts.map(t => ({t, w}));
type House = Omit<PlasterFront, 'slope'> & {e: number; slope?: Slope};
const house = (b: BuildingTools, a: P2, z: P2, {e, ...o}: House) => plasterFront(b, a, z, {slope: roof(e), ...o});
const gap = (ts: number[], w: number, S: {sill: number; head: number}): Gap[] => ts.map(t => [t, w, S.sill, S.head]);

/** A back wall towards the yards: brick or paint, white windows, a plain gutter board. */
const BACK: Look = {...PLASTER, wall: 'brick', arch: 'brick', frame: TRIM, sash: TRIM};
const rear = (b: BuildingTools, a: P2, z: P2, slope: Slope, k: Look = BACK) => { const L = Math.hypot(z[0] - a[0], z[1] - a[1]), ts = L < 5 ? [L * 0.3, L * 0.7] : [L * 0.2, L * 0.5, L * 0.8];
  plasterFront(b, a, z, {k, S: slope.eaves > 12 ? storeys([5.5, 9.6], [7.7, 11.6]) : storeys([5.5], [7.7]), bays: at(ts, 1.1), foot: 4.6, slope, low: ts.map((t): Low => ({t, w: 1.1, y0: 1.1, y1: 3.3, rise: 0, plain: true})), pieces: course([slope.eaves - 0.3], TRIM, 0.28, 0.14)}); };

/* Nos. 24-30 (and 32, their neighbour on the corner). */
const TOWN = storeys([5.85, 10.0], [8.45, 12.15]), W = 1.15, E = 14.75;
/** The plaster and brick of the two upper storeys: side windows `ts` in brick panels, the middle one between blocks. */
const upper = (L: number, ts: [number, number, number], mid: Pt): Piece => {
  const [l, m, r] = ts, [m0, m1] = mid, side = [l, r], [A, B] = TOWN;
  const panels = ([[0, m0], [m1, L]] as Pt[]).flatMap(([a, z], i) => [A, B].map((S, f) => brickPanel(a + 0.04, z - 0.04, f ? 9.62 : 5.6, f ? 12.72 : 8.9, gap([side[i]], W, S))));
  return all(...panels, blocks(m0, m1, 5.75, 8.85, gap([m], W + 0.5, A), 0.44), blocks(m0, m1, 9.7, 12.7, gap([m], W + 0.5, B), 0.44), framed(side, W, A, {apron: true}), framed(side, W, B), framed([m], W, A, {sill: false}), framed([m], W, B),
    course([8.98, 9.42], TRIM, 0.14, 0.13), course([5.18], STONE, 0.2, 0.14), course([12.78], TRIM, 0.1, 0.1));
};
interface Town {ts: [number, number, number]; mid: Pt; low: [number, number, number]; door: 0 | 2; pipe?: number; leaf?: Col; top?: Piece; e?: number; teeth?: number}
function town(b: BuildingTools, a: P2, z: P2, h: Town) {
  const L = Math.hypot(z[0] - a[0], z[1] - a[1]), m = h.ts[1], low = h.low.map((t, i): Low => i === h.door ? {t, w: 1.08, y0: 0.42, y1: 4.5, leaf: h.leaf ?? DOOR} : {t, w: 1.12, y0: 2.0, y1: 4.55});
  // the stone course and the wall under it run on to the doors only
  const d = h.low[h.door], sill: Piece = (p, w) => { for (const [u, v] of [[0, d - 0.72], [d + 0.72, w]]) if (v - u > 0.05) p.box(u, v, 1.72, 1.86, 0, 0.09, STONE); };
  const g = lowOpenings(low).gaps.map(([t, w, y0, y1]): Gap => [t, w + 0.1, y0, y1]);
  house(b, a, z, {e: E, S: TOWN, foot: 5.15, bays: at(h.ts, W), low, pipe: h.pipe,
    pieces: all(upper(L, h.ts, h.mid), sill, blocks(0, L, 1.95, 4.95, g, 0.6, TRIM, 0.05), basement(h.low.filter((_, i) => i !== h.door), 1.1, 0.42, 1.08), stoneBalcony(m, h.mid[1] - h.mid[0] - 0.12, 5.62),
      crown(E, 1.62, {mid: h.mid, at: [h.mid[0] + 0.2, h.mid[1] - 0.2], teeth: h.teeth}), h.top ?? hoistDormer(m, 1.35, E + 0.02, E + 1.6))});
}

export function buildSarphatistraat24Row(_w: number, _d: number, b: BuildingTools) {
  const P: P2[] = [[29.44, -11.66], [22.78, -9.45], [16.18, -7.28], [9.57, -5.1], [2.96, -2.92], [-3.72, -0.73]];
  town(b, P[4], P[5], {ts: [1.3, 3.65, 5.95], mid: [2.2, 5.15], low: [1.28, 3.65, 5.95], door: 0, pipe: 6.9});
  town(b, P[3], P[4], {ts: [1.15, 3.5, 5.85], mid: [2.1, 4.95], low: [1.1, 3.5, 5.8], door: 2});
  town(b, P[2], P[3], {ts: [1.2, 3.55, 5.9], mid: [2.1, 5.0], low: [1.2, 3.55, 5.9], door: 0});
  town(b, P[1], P[2], {ts: [1.35, 3.68, 5.98], mid: [2.35, 5.15], low: [1.35, 3.68, 6.0], door: 2, leaf: 'bronze', teeth: 0.42, top: hoistDormer(3.68, 1.35, E + 0.02, E + 1.6, 'scroll', false)});
  // no. 32, the corner: the same upper storeys, a grey ground storey with three wide arches; its long side is plain plaster
  const slope = roof(E), L = 7.02, ts: [number, number, number] = [1.45, 3.8, 6.1], low: Low[] = [{t: 3.8, w: 1.4, y0: 0.2, y1: 4.4, rise: 0.36, leaf: 'glass'}], arches: Pt[] = [[1.55, 1.45], [6.0, 1.3]];
  house(b, P[0], P[1], {e: E, S: TOWN, foot: 5.15, bays: at(ts, W), low, wall: GREY, ends: [1.3, 0], street: STREET, shops: arches.map(([t, w]) => ({t0: t - w / 2, t1: t + w / 2, y0: 0.75, y1: 3.1, col: 'frame' as Col})),
    pieces: all(upper(L, ts, [2.55, 5.05]), archHead(arches, 4.05, 4.4), juliet([3.8], 5.85, 1.45), blocks(0, L, 0.7, 4.95, [...lowOpenings(low).gaps, ...arches.map(([t, w]): Gap => [t, w + 0.36, 0, 4.7])], 0.5, GREY, 0.03), crown(E, 1.62, {mid: [2.55, 5.05], at: [2.75, 4.85], teeth: 0.42}))});
  const side = [6.25, 10.2], A = {sill: 5.95, head: 8.6}, B = {sill: 10.1, head: 12.05}, back: P2 = [33.65, 1.68];
  house(b, back, P[0], {e: E, S: storeys([5.95, 10.1], [8.6, 12.05]), foot: 5.15, bays: at(side, 1.12), ends: [0, 1.3], low: [{t: 10.2, w: 1.12, y0: 3.3, y1: 4.55, rise: 0, plain: true}, {t: 4.85, w: 0.92, y0: 0.15, y1: 2.5, rise: 0, leaf: DOOR, plain: true}, {t: 4.13, w: 0.36, y0: 1.7, y1: 2.4, rise: 0, plain: true}, {t: 5.57, w: 0.36, y0: 1.7, y1: 2.4, rise: 0, plain: true}],
    pieces: all(blocks(0.02, 0.85, 2.2, 13.0, [], 0.44), blocks(12.9, 13.98, 2.2, 13.0, [], 0.44), course([5.78, 9.92], TRIM, 0.12, 0.08), crown(E, 1.62), blind([2.35], 1.25, 6.0, 8.8, TRIM, GREY), blind([2.35], 1.25, 10.15, 12.4, TRIM, GREY), blind([2.35], 1.25, 2.1, 4.6, TRIM, GREY),
      p => { for (const [u, v] of [[0, 3.8], [5.9, 14.0]]) p.box(u, v, 0.55, 2.0, 0, 0.035, GREY); p.box(3.78, 5.92, 2.52, 2.64, 0, 0.14, TRIM); for (const t of side) for (const S of [A, B]) p.box(t - 0.12, t + 0.12, S.head + 0.1, S.head + 0.42, 0, 0.09, TRIM); })});
  plotBody(b, [P[0], P[1], [27.15, 3.85], back], [0, 2, 3], slope); rear(b, [27.15, 3.85], back, slope);
  for (let i = 1; i < 5; i++) { const [a, z] = [P[i], P[i + 1]], n: P2 = [4.44, 13.38], q: P2[] = [a, z, [z[0] + n[0], z[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]; plotBody(b, q, [0, 2], slope); rear(b, q[2], q[3], slope); }
}

/* Nos. 16-22: a corner house of brick and plaster, two brick ones, a plastered one. */
export function buildSarphatistraat16Row(_w: number, _d: number, b: BuildingTools) {
  const P: P2[] = [[23.43, -15.77], [16.88, -13.63], [10.23, -11.43], [3.64, -9.27], [-4.88, -6.52]];
  const brick: Look = {...PLASTER, wall: 'brick', arch: 'brick'}, box = (a: P2, z: P2, d: number): P2[] => { const l = Math.hypot(z[0] - a[0], z[1] - a[1]), n: P2 = [(z[1] - a[1]) / l * d, -(z[0] - a[0]) / l * d]; return [a, z, [z[0] + n[0], z[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]; };
  // the body of a house with a wing behind part of it: only the free half of its back has windows
  const deep = (a: P2, z: P2, at: number, free: 2 | 3, top: Slope) => { const [, , c, d] = box(a, z, 14.4), m: P2 = [d[0] + (c[0] - d[0]) * at, d[1] + (c[1] - d[1]) * at], q: P2[] = [a, z, c, m, d]; plotBody(b, q, [0, free], top); rear(b, q[free], q[free + 1], top); };
  // no. 22: plaster all over, windows between flat panelled piers, a black shop front
  { const ts = [1.35, 3.55, 5.72], S = storeys([5.95, 10.15], [8.7, 12.4]), e = 14.5, w = 1.18, wide: Low[] = [{t: 1.25, w: 1.95, y0: 0.7, y1: 3.2, rise: 0, plain: true}, {t: 3.45, w: 1.0, y0: 0.15, y1: 3.2, rise: 0, leaf: 'bronze', plain: true}, {t: 5.6, w: 1.95, y0: 0.7, y1: 3.2, rise: 0, plain: true}, ...[1.25, 3.45, 5.6].map((t): Low => ({t, w: 2.0, y0: 3.55, y1: 4.4, rise: 0, plain: true}))];
    house(b, P[0], P[1], {e, S, foot: 5.05, bays: at(ts, w), low: wide, wall: 'bronze', slope: roof(e, 1.0, 1.6), pieces: all(crown(e, 1.9, {at: [0.3, 0.75, 2.2, 2.7, 4.4, 4.9, 6.2, 6.6]}), juliet([3.55], 5.6, 1.4), course([5.1], TRIM, 0.34, 0.1), course([4.72], 'bronze', 0.28, 0.2), p => { for (const t of [2.59, 4.29]) for (const [y0, y1] of [[0.5, 1.9], [2.0, 3.3]]) p.slab([[t - 0.24, y0], [t + 0.24, y0], [t + 0.24, y1], [t - 0.24, y1]], 0, 0.05, 'bronze', [[[t - 0.14, y0 + 0.1], [t + 0.14, y0 + 0.1], [t + 0.14, y1 - 0.1], [t - 0.14, y1 - 0.1]]]); }, hoistDormer(3.5, 1.55, e + 0.02, e + 1.85),
      p => { for (const [i, s] of S.entries()) for (const t of [0.42, 2.45, 4.64, 6.6]) p.slab([[t - 0.24, s.sill], [t + 0.24, s.sill], [t + 0.24, s.head], [t - 0.24, s.head]], 0, 0.05, TRIM, [[[t - 0.15, s.sill + 0.12], [t + 0.15, s.sill + 0.12], [t + 0.15, s.head - (i ? 0.3 : 0.5)], [t - 0.15, s.head - (i ? 0.3 : 0.5)]]]);
        for (const t of ts) p.slab([[t - 0.62, 9.15], [t + 0.62, 9.15], [t + 0.62, 9.75], [t - 0.62, 9.75]], 0, 0.05, TRIM, [[[t - 0.5, 9.27], [t + 0.5, 9.27], [t + 0.5, 9.63], [t - 0.5, 9.63]]]); }, course([8.95, 9.9], TRIM, 0.12, 0.1))});
    deep(P[0], P[1], 0.54, 2, roof(e, 1.0, 1.6)); }
  // no. 20: brick, white frames, the middle window under a pointed hood; two doors side by side under arched lights
  { const ts = [1.3, 3.65, 5.85], S = storeys([5.75, 9.85], [8.35, 12.0]), e = 14.8, white: Look = {...brick, frame: TRIM, sash: TRIM}, low: Low[] = [{t: 1.3, w: 1.12, y0: 2.0, y1: 4.35, rise: 0.12}, {t: 3.45, w: 1.12, y0: 2.0, y1: 4.35, rise: 0.12}, {t: 5.12, w: 0.78, y0: 0.3, y1: 4.35, rise: 0.3, leaf: DOOR}, {t: 6.06, w: 0.78, y0: 0.3, y1: 4.35, rise: 0.3, leaf: DOOR}];
    house(b, P[1], P[2], {e, S, k: white, foot: 5.15, bays: at(ts, 1.12), low, wall: 'pink', slope: roof(e, 0.6), pieces: all(crown(e, 1.75, {teeth: 0.8}), framed([1.3, 5.85], 1.12, S[0], {sill: false}), framed([3.65], 1.12, S[0], {sill: false, lid: 'point'}), framed(ts, 1.12, S[1], {sill: false}), course([5.2], TRIM, 0.52, 0.09), course([5.68], TRIM, 0.1, 0.17), course([9.6], TRIM, 0.14, 0.1), blocks(0, 6.98, 0.6, 1.8, [[5.59, 1.9, 0, 5]], 0.4, GREY, 0.05), hoistDormer(3.55, 1.6, e + 0.02, e + 1.75))});
    deep(P[1], P[2], 0.46, 3, roof(e, 0.6)); }
  // no. 18: plain brown brick, a wooden balcony, a dark shop front
  { const ts = [1.5, 3.6, 5.65], S = storeys([5.6, 9.35], [8.1, 11.9]), e = 14.0, wide: Low[] = [{t: 1.05, w: 1.0, y0: 0.15, y1: 3.0, rise: 0, leaf: 'green', plain: true}, {t: 1.05, w: 1.0, y0: 3.2, y1: 3.85, rise: 0, plain: true}];
    house(b, P[2], P[3], {e, S, k: brick, foot: 4.6, bays: at(ts, 1.2), low: wide, wall: 'green', street: STREET, shops: [{t0: 1.8, t1: 6.3, y0: 0.75, y1: 3.0, col: 'greyBrick'}], slope: roof(e, 0.35), pieces: all(crown(e, 0.95), course([4.12], 'green', 0.28, 0.24), p => { for (const t of ts) for (const s of S) { for (const x of [t - 0.68, t + 0.6]) p.box(x, x + 0.08, s.sill, s.head, 0, 0.03, TRIM); p.box(t - 0.7, t + 0.7, s.sill - 0.14, s.sill, 0, 0.12, STONE); } balcony(p, {...BRICK, sill: TRIM, iron: TRIM}, {t: 3.6, w: 2.15, top: 5.0, corbel: 'bracket', gap: 0.17}); }, hoistDormer(4.0, 1.4, e + 0.02, e + 1.5, 'bow'))});
    deep(P[2], P[3], 0.53, 2, roof(e, 0.35)); }
  // the wings behind nos. 18-22
  for (const q of [[[11.2, 3.42], [14.55, 2.33], [16.74, 9.3], [13.44, 10.28]], [[14.7, 2.3], [18.3, 1.02], [21.36, 11.0], [17.58, 12.18]], [[24.4, -1.0], [27.7, -2.3], [29.99, 4.77], [26.58, 5.86]]] as P2[][]) { const top = roof(9, 0.05, 0.3); plotBody(b, q, [2], top); rear(b, q[2], q[3], top); }
  footings(b, [P[4], [1.42, 13.87], [6.82, 12.75], [4.56, 5.65], [7.96, 4.5], [11.2, 3.42], [13.44, 10.28], [16.74, 9.3], [17.58, 12.18], [21.36, 11.0], [18.3, 1.02], [24.4, -1.0], [26.58, 5.86], [29.99, 4.77], P[0], P[1], P[2], P[3]], 1.2);
  // no. 16, the corner: brick round a plaster middle on both sides, quoins at the corner, a slate roof
  const e = 14.6, slope: Slope = {eaves: e, roof: 15.95, lean: 1.5}, S = storeys([6.05, 10.2], [8.5, 12.05]), corner: P2 = P[4], end: P2 = [1.42, 13.87], dark: Look = {...brick};
  const brow = (ts: number[], w: number): Piece => p => { for (const t of ts) for (const s of S) { p.box(t - 0.13, t + 0.13, s.head + 0.18, s.head + 0.66, 0, 0.12, TRIM); p.face([[t - w / 2 - 0.08, s.head + 0.05], [t + w / 2 + 0.08, s.head + 0.05], [t + w / 2 + 0.16, s.head + 0.28], [t - w / 2 - 0.16, s.head + 0.28]], [], 0.014, 'greyBrick'); } };
  const ledge = (ts: number[], w: number, ys: number[]): Piece => p => { for (const t of ts) for (const y of ys) { p.box(t - w / 2 - 0.14, t + w / 2 + 0.14, y - 0.15, y, 0, 0.16, TRIM); for (const s of [-1, 0, 1]) p.box(t + s * w * 0.42 - 0.1, t + s * w * 0.42 + 0.1, y - 0.42, y - 0.15, 0, 0.1, TRIM); } };
  const white = (a: number, z: number, gaps: Gap[]): Piece => brickPanel(a, z, 1.25, 13.0, gaps, TRIM);
  { const ts = [2.15, 4.65, 7.2], low: Low[] = [{t: 1.78, w: 0.74, y0: 0.2, y1: 4.35, rise: 0, leaf: DOOR, plain: true}, {t: 2.62, w: 0.74, y0: 0.2, y1: 4.35, rise: 0, leaf: DOOR, plain: true}, {t: 4.65, w: 1.1, y0: 2.15, y1: 4.3, rise: 0}, {t: 7.2, w: 1.1, y0: 2.15, y1: 4.35, rise: 0.12, plain: true}];
    house(b, P[3], corner, {e, S, k: dark, foot: 5.05, bays: at(ts, 1.08), low, wall: 'greyBrick', slope, ends: [0, 1.5], pieces: all(white(3.42, 5.92, [[4.65, 1.46, 2.0, 4.6], ...S.map((s): Gap => [4.65, 1.08, s.sill, s.head])]), framed([4.65], 1.08, S[0], {lid: 'bow'}), framed([4.65], 1.08, S[1]), brow([2.15, 7.2], 1.08), ledge([2.15, 7.2], 1.08, S.map(s => s.sill)), ledge([7.2], 1.08, [2.15]), course([5.08], TRIM, 0.22, 0.14), quoins([0.3, 8.65], 1.3, 13.0), crown(e, 1.5, {mid: [3.42, 5.92], at: [0.4, 0.85, 1.75, 2.55, 3.65, 5.7, 6.8, 7.6, 8.4]}), hoistDormer(4.65, 1.75, e + 0.05, e + 2.3, 'flat')) }); }
  { const glass = [2.3, 8.0, 11.0, 20.2], shut = [4.6, 14.2, 17.8], sides = [2.3, 20.2], mid: Pt = [6.2, 15.8], low = glass.map((t): Low => ({t, w: 1.1, y0: 2.15, y1: 4.35, rise: t > mid[0] && t < mid[1] ? 0 : 0.12, plain: t < mid[0] || t > mid[1]}));
    house(b, corner, end, {e, S, k: dark, foot: 5.05, bays: at(glass, 1.08), low, wall: 'brick', slope, ends: [1.5, 0], pieces: all(white(mid[0], mid[1], [8.0, 11.0].flatMap((t): Gap[] => [[t, 1.46, 2.0, 4.6], ...S.map((s): Gap => [t, 1.08, s.sill, s.head])])), framed([8.0, 11.0], 1.08, S[0]), framed([8.0, 11.0], 1.08, S[1]), brow([...sides, 4.6, 17.8], 1.08), ledge([...sides, 4.6, 17.8], 1.08, [2.15, ...S.map(s => s.sill)]),
      ...shut.flatMap(t => [[2.15, 4.35], ...S.map(s => [s.sill, s.head])].map(([y0, y1]) => blind([t], 1.08, y0, y1, t === 14.2 ? TRIM : 'greyBrick'))), course([5.08], TRIM, 0.22, 0.14), course([1.2], TRIM, 0.14, 0.08), quoins([0.3], 1.3, 13.0), crown(e, 1.5, {mid, at: [0.5, 1.6, 3.4, 5.4, 6.5, 9.5, 12.6, 15.5, 17, 19, 20.9]})) }); }
  plotBody(b, [P[3], corner, end, [6.82, 12.75], [4.56, 5.65], [7.96, 4.51]], [0, 1, 2, 4], slope); rear(b, end, [6.82, 12.75], slope); rear(b, [4.56, 5.65], [7.96, 4.51], slope);
}

/* Nos. 34 and 36: painted plaster, red-brown frames, iron balconies. No. 34 has a painted side wall and a garage behind. */
export function buildSarphatistraat34Row(_w: number, _d: number, b: BuildingTools) {
  const a: P2 = [3.92, -19.72], m: P2 = [-1.79, -17.79], c: P2 = [-7.63, -15.81], d: P2 = [-3.61, -3.45], e = 13.5, S = storeys([5.95, 9.45], [8.45, 11.7]), RED: Col = 'red', door: Col = 'red';
  const red: Look = {...BRICK, sill: TRIM, iron: RED}, ground = (ts: number[], t: number): Low[] => [...ts.map((x): Low => ({t: x, w: 1.1, y0: 2.0, y1: 4.35, rise: 0, plain: true})), {t, w: 1.02, y0: 0.35, y1: 4.35, rise: 0, leaf: door}];
  const shared = (L: number, ts: number[], t: number): Piece => all(cornice(e, 1.0, 0), course([4.85], TRIM, 0.16, 0.12), course([8.9], TRIM, 0.12, 0.1), course([9.2], TRIM, 0.1, 0.07), basement(ts, 0.95, 0.35, 0.9), piers([0.2, L - 0.2], 4.95, 12.5, 0.34, 0.06, TRIM), p => { for (const [u, v] of [[0, t - 0.66], [t + 0.66, L]]) if (v - u > 0.05) p.box(u, v, 0.55, 1.12, 0, 0.05, GREY); for (const x of [...ts, t]) for (const s of S) p.box(x - 0.72, x + 0.72, s.sill - 0.13, s.sill, 0, 0.12, TRIM); });
  house(b, a, m, {e, S, foot: 4.85, bays: at([1.1, 3.2, 5.2], 1.1), low: ground([1.1, 3.2], 5.2), pieces: all(shared(6.03, [1.1, 3.2], 5.2), p => { balcony(p, red, {t: 2.15, w: 3.7, top: 5.3, corbel: 'bracket', gap: 0.14}); }, hoistDormer(5.0, 1.5, e + 0.05, e + 1.85, 'point', false))});
  house(b, m, c, {e, S, foot: 4.85, bays: at([1.15, 3.2, 5.2], 1.1), low: ground([1.15, 3.2], 5.15), pieces: all(shared(6.17, [1.15, 3.2], 5.15), p => { balcony(p, red, {t: 3.2, w: 2.6, top: 5.3, corbel: 'bracket', gap: 0.14}); })});
  // the side of no. 34: bare plaster between two corner piers, its top a little higher than the cornice in front
  house(b, c, d, {e: 14.7, S: [{sill: 12.95, head: 14.15, floor: 12.9}], foot: 4.95, bays: at([6.6], 1.1), slope: roof(14.7, 0.05, 0.3), low: [5.7, 7.65].map((t): Low => ({t, w: 1.2, y0: 2.4, y1: 4.35, rise: 0.22, plain: true})),
    pieces: all(p => { for (const [u, v] of [[-0.05, 1.95], [11.6, 13.0]]) { p.box(u, v, 0.55, 12.9, 0, 0.1, TRIM); p.run([[0, 12.7], [0.14, 12.7], [0.3, 12.95], [0.5, 13.2], [0.5, 13.45], [0, 13.45]], u, v + 0.15, TRIM); } p.box(1.95, 13, 0.55, 1.5, 0, 0.05, GREY); }, course([5.05], TRIM, 0.3, 0.08, [1.95, 11.6]), course([14.55], TRIM, 0.2, 0.16, [0.6, 13.0]))});
  plotBody(b, [a, m, [2.31, -5.42], [8.0, -7.3]], [0], roof(e));
  blockBody(b, [m, c, d, [2.25, -5.37]], [0, 1, 2], roof(e), TRIM, 'copper');
  { const back: P2 = [2.25, -5.37], S = storeys([5.95, 8.6], [7.75, 10.4]); // its back over the garage, painted too
    plasterFront(b, d, back, {k: {...PLASTER, frame: 'white', sash: 'white'}, S: [...S, {sill: 11.2, head: 12.85, floor: 11}], bays: at([1.35, 3.3, 5.1], 1.1), foot: 5.5, slope: roof(e), low: [], pieces: course([13.2], TRIM, 0.28, 0.2)}); }
  // the garage: grey glazed doors between plastered piers
  const z: P2 = [0.18, 8.0], L = Math.hypot(z[0] - d[0], z[1] - d[1]);
  front(b, d, z, {k: PLASTER, S: [], slope: roof(5.45, 0.05, 0.3), band: null, gutter: 'coping', foot: 5.2, bays: [], bare: true, g: {street: STREET}, more: p => { p.box(-0.1, L, 5.25, 5.5, 0, 0.22, TRIM);
    for (const [u, v] of [[0.95, 4.2], [4.95, 10.0], [10.6, L - 0.25]]) { const n = Math.max(1, Math.round((v - u) / 0.62)); p.box(u, v, 0.1, 4.75, 0, 0.03, GREY); for (let i = 0; i < n; i++) { const x = u + (v - u) * i / n, y = x + (v - u) / n; for (const [f, g] of [[2.85, 4.6], [1.1, 2.3]]) p.face([[x + 0.06, f], [y - 0.06, f], [y - 0.06, g], [x + 0.06, g]], [], 0.036, 'glass'); } } }});
  plotBody(b, [d, z, [6.28, 6.48], [2.31, -5.42]], [0], roof(5.45, 0.05, 0.3));
  footings(b, [a, m, c, d, z, [6.28, 6.48], [2.31, -5.42], [8.0, -7.3]], 1.3);
}

export const SARPHATISTRAAT_16: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'sar-16-22': buildSarphatistraat16Row, 'sar-24-32': buildSarphatistraat24Row, 'sar-34-36': buildSarphatistraat34Row};
