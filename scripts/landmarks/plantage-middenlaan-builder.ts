/**
 * Plantage Middenlaan 1-25: twelve town houses of about 1880 opposite the Hortus. Nos. 1 and 3 are white with bowed hoods, 5 cream with a stone
 * balcony, 7 and 9 brown brick over a grey plinth, 11 to 15 low white houses with an attic of their own, 17 red brick in white courses with a
 * bay window, 21 brown brick round a white middle under a curved gable, 23 and 25 white with dark sashes and twin front doors.
 *
 * Sizes were read off rectified panoramas of June 2025 and, where trees stand before the fronts, of the winters since 2021 (Gemeente Amsterdam,
 * CC BY 4.0). Upper windows of no. 7 are hidden in every season and copied from its ground floor. No photo shows the backs: plain brick.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archRing, bayWindow, rect, type Col, type Look, type Pt} from './amsterdam-1900/pieces';
import {BRICK, STONE, TRIM} from './amsterdam-1910-row';
import {all, balustrade, basement, course, quoins, storeys, type Piece} from './amsterdam-1870-row';
import {plasterFront, blocks, crown, framed, hoistDormer, PLASTER, type Gap, type Low} from './amsterdam-plaster-row';
import {iron, line} from './sarphatistraat-43-builder';
import {at, plot, sq, white} from './sarphatistraat-4-builder';

const BROWN: Col = 'brick', RED: Col = 'sandstone', GREY: Col = 'concrete', CREAM: Col = 'gold', DOOR: Col = 'green', OAK: Col = 'bronze', WINE: Col = 'red', BLACK: Col = 'greyBrick';
/** The white frames of three rows of windows, each with a hood of its own. */
const hoods = (rows: [number[], number, {sill: number; head: number}, 'bow' | 'flat' | 'point' | undefined][]): Piece => all(...rows.map(([ts, w, s, lid]) => framed(ts, w, s, {lid, sill: true})));

/* Nos. 1-9. */
export function buildPlantage1Row(_w: number, _d: number, b: BuildingTools) {
  { const S = storeys([6.6, 10.25], [9.0, 11.95]), ts = [0.95, 2.85, 4.85];
    line(b, [-6.416, 4.703], [-0.936, 7.811], {e: 13.6, cr: 1.15, at: [0.3, 1.9, 3.8, 6.0], ts, w: 1.08, S, wall: TRIM, low: [0.95, 2.85], ly: [2.5, 5.0], door: {t: 4.95, w: 1.05, y0: 1.5, y1: 5.0, leaf: OAK}, base: 2.2, bc: TRIM, vents: [0.45, 1.5], roof: 15.6, lean: 1.0, d: 11.3, wings: [[4.6, 6.3, 11.3, 13.5, 11]],
      more: all(hoods([[ts, 1.08, S[0], 'bow'], [ts, 1.08, S[1], undefined]]), framed([0.95, 2.85], 1.08, {sill: 2.5, head: 5.0}, {sill: false, key: false}), iron(2.85, 1.9, 6.15, TRIM), course([2.2], BLACK, 0.12, 0.12, [0, 4.3]), course([5.75], TRIM, 0.16, 0.16, [3.9, 6.3]), hoistDormer(2.85, 1.6, 13.62, 15.7, 'bow', false))}); }
  { const S = storeys([7.0, 10.75], [9.5, 12.6]), ts = [0.9, 2.8, 4.8];
    line(b, [-0.936, 7.811], [4.461, 10.872], {e: 14.4, cr: 1.2, at: [0.3, 1.75, 3.8, 5.9], ts, w: 1.08, S, wall: TRIM, low: [2.8, 4.8], ly: [2.65, 5.15], door: {t: 0.78, w: 1.0, y0: 1.5, y1: 5.1, leaf: OAK}, base: 2.35, bc: TRIM, vents: [0.45, 1.6], roof: 16.2, lean: 1.0, d: 11.3, wings: [[0, 1.7, 11.3, 13.5, 11]],
      more: all(hoods([[ts, 1.08, S[0], 'bow'], [ts, 1.08, S[1], undefined]]), framed([2.8, 4.8], 1.08, {sill: 2.65, head: 5.15}, {sill: false, key: false}), iron(2.8, 1.9, 6.5, TRIM), course([2.35], BLACK, 0.12, 0.12, [1.5, 6.2]), course([5.8], TRIM, 0.16, 0.16, [0, 1.7]), hoistDormer(2.8, 1.35, 14.42, 16.3, 'flat'))}); }
  { const S = storeys([7.0, 10.8], [9.65, 12.85]), ts = [1.12, 3.5, 5.9], k: Look = {...PLASTER, wall: CREAM, arch: CREAM, frame: TRIM, sash: TRIM}, low = [{...sq(1.05, 1.5, 1.5, 5.25), leaf: OAK}, sq(3.52, 1.12, 2.65, 5.25), sq(5.92, 1.1, 2.65, 5.25)];
    plot(b, [4.494, 11.003], [10.865, 14.604], {d: 11.4, wings: [[0, 1.7, 11.4, 13.6, 10]]}, {k, S, foot: 5.6, bays: at(ts, 1.12), low, wall: CREAM, slope: {eaves: 14.95, roof: 15.2, lean: 0.8},
      pieces: all(crown(14.95, 1.45, {at: [0.3, 2.3, 4.65, 7.0]}), hoods([[[1.12, 5.9], 1.12, S[0], 'bow'], [[3.5], 1.12, S[0], undefined], [ts, 1.12, S[1], 'bow']]), framed([3.52, 5.92], 1.1, {sill: 2.65, head: 5.25}, {lid: 'bow', sill: false}), iron(3.5, 2.2, 6.3, STONE), p => { p.box(2.3, 4.7, 10.1, 10.24, 0, 0.3, CREAM); p.box(2.45, 4.55, 9.95, 10.1, 0, 0.18, CREAM); p.box(0, 2.35, 5.6, 5.76, 0, 0.3, CREAM); p.box(1.05 - 0.05, 1.05 + 0.05, 1.5, 4.3, -0.2, 0.0, TRIM); },
        p => { for (const [u, v] of [[0, 0.22], [1.88, 7.32]]) { p.box(u, v, 0, 2.25, 0, 0.05, GREY); p.box(u, v, 2.25, 2.4, 0, 0.12, GREY); } }, basement([3.5, 5.9], 1.05, 0.35, 1.7), hoistDormer(3.5, 1.15, 14.97, 16.5, 'bow'))}); }
  { const S = storeys([6.95, 10.4], [9.35, 12.4]), ts = [0.9, 2.85, 4.85];
    line(b, [11.064, 14.743], [16.765, 17.924], {e: 14.5, cr: 1.3, at: [0.3, 1.9, 3.85, 6.2], ts, w: 1.12, S, low: [0.9, 2.85], ly: [2.8, 5.4], door: {t: 4.85, w: 0.98, y0: 1.6, y1: 5.4}, base: 2.6, vents: [0.85, 1.75], roof: 15.7, lean: 0.9, d: 13, wings: [[4.1, 6.5, 13, 19.4, 13]], more: iron(2.9, 2.4, 6.3, TRIM)}); }
  { const S = storeys([7.5, 12.0], [10.4, 14.5]), ts = [1.1, 3.6, 5.85];
    line(b, [16.765, 17.924], [22.675, 21.223], {e: 16.4, cr: 1.6, at: [0.35, 2.15, 2.65, 4.5, 5.0, 6.45], ts, w: 1.3, S, low: [3.6, 5.85], ly: [3.05, 6.0], door: {t: 1.1, w: 1.25, y0: 1.7, y1: 6.0, leaf: TRIM}, base: 2.15, vents: [0.6, 1.7], roof: 16.75, d: 12.9, wings: [[0.1, 2.7, 12.9, 19.4, 13.6]], more: all(iron(3.6, 2.8, 7.0, TRIM), hoistDormer(1.1, 1.6, 16.42, 18.0, 'flat', false))}); }
}

/* Nos. 11, 13 and 15: two storeys over a basement and an attic with windows of its own; no. 17, the red one. */
export function buildPlantage11Row(_w: number, _d: number, b: BuildingTools) {
  const FL = {sill: false, key: false} as const, plinth = (L: number, gaps: Gap[]): Piece => blocks(0, L, 0, 2.15, gaps, 0.72, TRIM, 0.04);
  { const S = storeys([5.95], [8.05]), ts = [0.95, 3.25], low = [sq(0.95, 1.2, 2.55, 4.75), sq(3.25, 1.15, 1.2, 4.8, DOOR)];
    plot(b, [-5.574, 7.02], [-1.702, 9.232], {d: 13.4, wings: [[0, 1.9, 13.4, 20, 8]]}, {S, foot: 5.2, bays: at(ts, 1.2), low, slope: {eaves: 9.4, roof: 11.0, lean: 1.2}, pieces: all(crown(9.4, 0.9), framed(ts, 1.2, S[0], {lid: 'flat', key: false}), framed([0.95], 1.2, {sill: 2.55, head: 4.75}, {lid: 'flat', key: false}), course([5.2], TRIM, 0.16, 0.14), plinth(4.46, [[3.25, 1.4, 0, 5]]), iron(3.25, 2.0, 5.6, TRIM), basement([0.95], 1.2, 0.75, 1.6), hoistDormer(3.3, 2.2, 9.42, 11.3, 'flat'))}); }
  // an attic front in the plane of the house, over a cornice of its own
  const attic = (L: number, ts: number[], door: number, vent: number, a: P2, z: P2, extra: Piece, d: number, wings: number[][]) => { const S = storeys([6.1, 9.85], [8.1, 10.95]), low = [...ts.map(t => sq(t, 1.15, 2.6, 4.8)), sq(door, 1.05, 0.15, 1.95, DOOR)];
    plot(b, a, z, {d, wings}, {S, foot: 5.2, bays: at(ts, 1.15), low, slope: {eaves: 11.72, roof: 11.85, lean: 0.4}, pieces: all(p => { p.box(0, L, 11.5, 11.74, 0, 0.2, TRIM); p.run([[0, 9.1], [0.14, 9.12], [0.3, 9.34], [0.34, 9.5], [0, 9.56]], 0, L, TRIM); p.box(0, L, 8.6, 9.1, 0, 0.05, TRIM); }, framed(ts, 1.15, S[0], {lid: 'flat', key: false}), framed(ts, 1.15, S[1], FL), framed(ts, 1.15, {sill: 2.6, head: 4.8}, {lid: 'flat', key: false}), course([5.25], TRIM, 0.16, 0.14), basement([vent], 1.15, 0.7, 1.8), extra)}); };
  attic(4.37, [1.1, 3.2], 3.2, 1.1, [-1.448, 9.377], [2.347, 11.545], () => {}, 13.4, [[0, 4.37, 13.4, 15.9, 2.4]]);
  attic(4.8, [1.2, 3.6], 1.2, 3.6, [2.347, 11.545], [6.511, 13.924], all(iron(1.2, 1.7, 5.75, TRIM), p => p.box(1.13, 1.27, 11.2, 11.36, 0, 0.9, TRIM)), 13.4, [[3.0, 4.8, 13.4, 17.8, 10.8]]);
  { const L = 7.54, S = storeys([7.05, 11.15], [9.5, 13.55]), k = white(RED), sides = [1.3, 5.95], low: Low[] = [sq(1.3, 1.2, 3.0, 5.2), sq(3.65, 1.2, 3.0, 5.2), {t: 5.95, w: 1.15, y0: 0.25, y1: 3.75, rise: 0.4, leaf: DOOR, plain: true}, {t: 1.3, w: 1.05, y0: 0.5, y1: 1.75, rise: 0.15, plain: true}, {t: 3.65, w: 1.05, y0: 0.5, y1: 1.75, rise: 0.15, plain: true}];
    const gaps: Gap[] = [...low.map((l): Gap => [l.t, l.w! + 0.14, l.y0!, l.y1! + 0.1]), [5.95, 1.7, 3.6, 5.0], ...S.flatMap(s => sides.map((t): Gap => [t, 1.36, s.sill, s.head])), [3.65, 2.3, 5.9, 11.4], [3.65, 1.36, 11.15, 13.55]];
    plot(b, [6.511, 13.924], [13.071, 17.644], {d: 16, side: r => plasterFront(b, r[3], r[0], {S: [], bays: [], low: [], foot: 5.6, slope: {eaves: 15.3, roof: 16.5, lean: 1.1}, pieces: () => {}}), free: [3], wings: [[4, 7.5, 16, 20.1, 14.4]]}, {k, S, foot: 5.6, bays: [...at(sides, 1.2), {t: 3.65, w: 1.2, floors: [1]}], low, wall: RED, slope: {eaves: 15.3, roof: 16.5, lean: 1.1},
      pieces: all(crown(15.3, 1.0, {teeth: 0.42}), blocks(0, L, 0, 2.45, gaps, 0.6, TRIM, 0.05), course([2.45], TRIM, 0.22, 0.1), ...[3.3, 3.95, 4.6, 5.7, 7.2, 7.85, 8.5, 9.15, 10.6, 11.3, 11.95, 12.6, 13.25].map(y => blocks(0, L, y, y + 0.24, gaps, 0.3, TRIM, 0.03)), framed([1.3, 3.65], 1.2, {sill: 3.0, head: 5.2}, {sill: false}), framed(sides, 1.2, S[0]), framed([1.3, 3.65, 5.95], 1.2, S[1]),
        p => { for (const t of [1.3, 3.65, 5.95]) for (const y of [5.2, 9.5, 13.55]) if (!(t === 5.95 && y === 5.2) && !(t === 3.65 && y === 9.5)) for (const s of [-1, 1]) p.slab([[t + s * 0.28, y + 0.06], [t + s * 0.52, y + 0.06], [t + s * 0.72, y + 0.5], [t + s * 0.42, y + 0.5]].map((q): Pt => q as Pt).sort((u, v) => u[1] - v[1] || (u[1] < y + 0.2 ? u[0] - v[0] : v[0] - u[0])), 0, 0.1, TRIM); },
        // the portal: two posts, a small pediment with a ball
        p => { for (const s of [-1, 1]) p.box(5.95 + s * 0.8 - 0.14, 5.95 + s * 0.8 + 0.14, 0.2, 3.95, 0, 0.18, TRIM); p.box(4.95, 6.95, 3.95, 4.2, 0, 0.3, TRIM); p.slab([[5.05, 4.2], [6.85, 4.2], [5.95, 4.85]], 0, 0.24, TRIM); p.box(5.85, 6.05, 4.8, 5.1, 0, 0.2, TRIM); },
        p => { bayWindow(p, {...BRICK, trim: TRIM, sash: TRIM}, {t: 3.65, w: 2.05, foot: 6.15, depth: 0.7, storeys: [{sill: 7.3, head: 9.85, top: 10.75}]}); p.run([[0, 5.75], [0.12, 5.75], [0.65, 6.15], [0, 6.15]], 3.0, 4.3, TRIM); }, balustrade(2.75, 4.55, 11.0, 0.8, TRIM, 0.55), hoistDormer(3.65, 1.7, 15.32, 17.4, 'point', false))}); }
}

/* No. 21: offices behind a grey ground storey, brown brick round a white middle, a gable that swells over a round window; nos. 23 and 25. */
export function buildPlantage21Row(_w: number, _d: number, b: BuildingTools) {
  { const L = 11.51, M = 5.45, S = storeys([4.8, 9.3], [7.4, 11.5]), ts = [2.15, M, 8.75], w = 1.3, low = [sq(2.0, 2.5, 0.9, 3.0), sq(M, 1.35, 0.25, 3.3, DOOR), sq(8.5, 1.6, 0.9, 3.0), sq(9.85, 0.8, 0.25, 3.0, DOOR)], E = 14.2;
    const ring = (t: number, y: number, r: number, h: number): Pt[] => Array.from({length: 14}, (_, i): Pt => [t + r * Math.cos(i * Math.PI / 7), y + h * Math.sin(i * Math.PI / 7)]);
    const top: Pt[] = [[-0.0, E + 0.05], [L, E + 0.05], [L, E + 0.35], [7.2, 15.2], [7.05, 15.9], [3.85, 15.9], [3.7, 15.2], [0, E + 0.35]];
    plot(b, [-18.139, 16.452], [-8.129, 22.133], {d: 14.6, wings: [[0, 5.9, 14.6, 21, 3.5], [5.9, L, 14.6, 43.3, 3.9]]}, {k: {...PLASTER, wall: BROWN, arch: BROWN, frame: TRIM, sash: TRIM}, S, foot: 4.65, bays: at(ts, w), low, wall: GREY, slope: {eaves: E, roof: 14.85, lean: 1.2},
      pieces: all(crown(E, 1.55, {mid: [3.7, 7.2]}), quoins([0.3, L - 0.3], 4.75, 12.5), p => { p.slab(rect(3.75, 7.15, 4.7, 12.6), 0, 0.08, TRIM, S.map(s => rect(M - w / 2 - 0.08, M + w / 2 + 0.08, s.sill - 0.08, s.head + 0.08))); p.slab(top, -0.25, 0.1, TRIM, [], {back: true}); p.box(3.7, 7.2, 15.9, 16.12, -0.3, 0.3, TRIM); archRing(p, {t: M, w: 2.1, sill: 13, spring: 14.0, crown: 15.05}, TRIM, {th: 0.34}); },
        quoins([4.0, 6.9], 4.75, 12.5), framed([2.15, 8.75], w, S[0], {lid: 'flat'}), framed([M], w, S[0], {lid: 'bow'}), framed([2.15, 8.75], w, S[1], {lid: 'bow'}), framed([M], w, S[1], {lid: 'flat'}),
        // the round window and two oval ones in the white frieze
        p => { p.slab(ring(M, 13.55, 0.62, 0.72), 0.2, 0.42, TRIM, [ring(M, 13.55, 0.44, 0.54)]); p.face(ring(M, 13.55, 0.46, 0.56), [], 0.3, 'glass'); for (const t of [2.1, 8.8]) { p.slab(ring(t, 13.15, 0.75, 0.36), 0.07, 0.17, TRIM, [ring(t, 13.15, 0.55, 0.22)]); p.face(ring(t, 13.15, 0.57, 0.24), [], 0.09, 'glass'); } },
        // the ledge over the door on two brackets, and the grey piers of the ground storey
        p => { p.box(3.75, 7.15, 3.75, 4.6, 0, 0.55, GREY); p.box(3.65, 7.25, 4.55, 4.7, 0, 0.65, GREY); for (const t of [4.25, 6.65]) p.run([[0, 3.1], [0.15, 3.1], [0.5, 3.75], [0, 3.75]], t - 0.16, t + 0.16, GREY); p.box(0, L, 3.35, 3.5, 0, 0.1, GREY); p.box(0, L, 4.5, 4.66, 0, 0.18, GREY); for (const [u, v] of [[0, 0.6], [3.45, 4.6], [6.3, 7.5], [10.45, L]]) p.box(u, v, 0, 3.35, 0, 0.08, GREY); })}); }
  { const S = storeys([6.35, 10.1], [8.85, 12.05]), ts = [0.95, 2.95, 4.95], w = 1.12;
    line(b, [-7.76, 22.363], [-2.209, 25.503], {e: 13.9, cr: 1.2, at: [0.25, 1.95, 3.95, 6.1], teeth: 0.3, ts, w, S, wall: TRIM, dark: true, low: [0.95, 2.95], ly: [3.0, 5.1], door: {t: 5.0, w: 1.45, y0: 1.5, y1: 5.1, pair: true, leaf: WINE}, base: 0.7, bc: STONE, vents: null, roof: 15.4, lean: 0.9, d: 11, wings: [[0, 4.1, 11, 26.7, 5.2]],
      more: all(hoods([[ts, w, S[0], 'bow'], [ts, w, S[1], undefined]]), framed([0.95, 2.95], w, {sill: 3.0, head: 5.1}, {lid: 'bow', sill: false}), course([2.75], TRIM, 0.12, 0.08, [0, 4.1]), course([5.95, 9.75], TRIM, 0.14, 0.1), basement([0.95, 2.95], 1.1, 0.85, 2.3), hoistDormer(1.75, 1.6, 13.92, 15.25, 'flat', false), hoistDormer(3.4, 1.65, 13.92, 15.25, 'flat'))}); }
  { const S = storeys([6.35, 10.1, 13.5], [8.85, 12.05, 15.3]), ts = [1.65, 3.65, 5.6], w = 1.12;
    line(b, [-2.209, 25.503], [4.06, 29.053], {e: 16.75, cr: 0.6, ts, w, S, wall: TRIM, dark: true, low: [3.65, 5.6], ly: [2.9, 5.1], door: {t: 1.62, w: 1.5, y0: 1.4, y1: 5.1, pair: true, leaf: WINE}, base: 0.7, bc: STONE, vents: null, roof: 16.9, lean: 0.5, d: 9.6, wings: [[0, 2.5, 9.6, 14.5, 14.5]],
      more: all(hoods([[ts, w, S[0], 'bow'], [ts, w, S[1], 'bow'], [ts, w, S[2], undefined]]), framed([3.65, 5.6], w, {sill: 2.9, head: 5.1}, {lid: 'bow', sill: false}), course([2.7], TRIM, 0.12, 0.08, [2.5, 7.2]), course([5.95, 9.75, 13.0], TRIM, 0.14, 0.1), basement([3.65, 5.6], 1.1, 0.8, 2.2), p => p.box(3.58, 3.72, 16.0, 16.16, 0, 1.2, TRIM))}); }
}
export const PLANTAGE: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'plm-1-9': buildPlantage1Row, 'plm-11-17': buildPlantage11Row, 'plm-21-25': buildPlantage21Row};
