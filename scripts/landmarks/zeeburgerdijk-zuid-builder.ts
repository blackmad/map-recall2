/**
 * The south side of the Zeeburgerdijk, 170 m of about 1913, in two models:
 *  - zeeburgerdijk-zuid-oost, from the east: a school with two towers (0363100012087108), six rented houses (102651, 119824, 103977, 088199,
 *    120631, 083849) and a low school with a white porch (237198).
 *  - zeeburgerdijk-zuid-west: seven more of the same houses (126786, 081210, 074063, 123386, 093210, 139587, 119301), a school with a
 *    pierced parapet (236762) and the low white workshop beside it (195630).
 * The house is typed once: every other one is mirrored, and where two stairs meet they share a pointed brick gable.
 *
 * Fronts: metre grid over city panoramas (CC BY 4.0) of February 2021 (bare trees) and 2025, counted from 0.55 m under the pavement. Plan,
 * roofs and the street's fall: BAG and 3DBAG. Backs are plain. Advertising on the white workshop is left off.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type P2} from './modern-front-kit';
import {archHead, box as rect, disc, each, extrude, frontFrame, lidDormer, paint, plain, sunk, type Light, type Plain} from './plain-front-kit';

type Strip = NonNullable<Plain['slabs']>[number];
/** A piece of the long front, from p to q along it, `out` metres proud; places in it are counted along the whole building. */
export type Piece = {p: number; q: number; out?: number; depth: number; top: number; front: Light[]; strips?: Strip[]; back?: Light[]; left?: Light[]; right?: Light[]; wall?: Col; edge?: Col};
export type Line = ReturnType<typeof frontFrame>['G'];
const SUNK = 0.55, ROOF = 'copper' as Col, STONE = 'sandstone' as Col;

export function piece(b: BuildingTools, G: Line, s0: number, o: Piece) {
  const w = o.q - o.p, on = (l: Light): Light => ({...l, t: l.t - o.p});
  return plain(b, {a: G.A(s0 + o.p, -(o.out ?? 0)), c: G.A(s0 + o.q, -(o.out ?? 0)), depth: o.depth, top: o.top, wall: o.wall ?? 'brick', roofing: 'slate', front: o.front.map(on), left: o.left, right: o.right,
    back: o.back ?? each(Array.from({length: Math.floor(w / 3)}, (_, i) => 1.5 + i * 3), o.top > 8 ? [1.8, 6.2] : [1.5], {w: 1.6, h: 2.2, cols: 2}), slabs: (o.strips ?? []).map(([t, ...r]) => [t - o.p, ...r] as Strip), ...(o.edge ? {roof: {kind: 'flat', edge: o.edge, edgeH: 0.16}} : {})});
}
/** Grey stones at the corners of each window head. */
export const ears = (b: BuildingTools, F: Parameters<typeof paint>[1], p: number, ls: Light[], c: Col = STONE) => { for (const l of ls) for (const s of [-1, 1]) { const x = l.t - p + s * (l.w / 2 + 0.13); paint(b, F, rect(x - 0.12, x + 0.12, l.y + l.h - 0.12, l.y + l.h + 0.3), c, 0.045); } };
/** The round-headed holes of a pierced parapet, drawn dark. */
const holes = (b: BuildingTools, F: Parameters<typeof paint>[1], t0: number, t1: number, y: number, n: number) => { const d = (t1 - t0) / n; for (let i = 0; i < n; i++) { const t = t0 + (i + 0.5) * d; paint(b, F, [[t - 0.12, y], [t + 0.12, y], [t + 0.12, y + 0.36], [t, y + 0.56], [t - 0.12, y + 0.36]], 'bronze', 0.045); } };

// ---- the rented house ----
const W = 6.2, FLOORS = [4.35, 7.35, 10.3], CUT = 4.12;
/** Three bays: window, balcony door, pair of stair windows over two front doors. Places are for the stair on the right. */
function house(b: BuildingTools, G: Line, t0: number, L: number, o: {flip: boolean; gable: boolean}) {
  const m = (t: number) => (o.flip ? L - t : t), big: Partial<Light> & {w: number} = {w: 1.18, edge: 0.1, sill: STONE};
  const all: Light[] = [...FLOORS.map((y): Light => ({...big, t: 0.9, y, h: 2.1, bars: [1.45]})), ...FLOORS.map((y): Light => ({t: 2.75, y: y - 0.32, w: 1.12, h: 2.42, cols: 2, bars: [1.6], edge: 0.09})), ...FLOORS.flatMap(y => [4.68, 5.55].map((t): Light => ({t, y: y + 0.35, w: 0.66, h: 1.45, edge: 0.08, sill: STONE}))),
    {...big, t: 0.9, y: 1.5, h: 1.85, bars: [1.3]}, {...big, t: 2.75, y: 1.5, w: 1.12, h: 1.85, bars: [1.3]}, ...[4.68, 5.55].flatMap((t): Light[] => [{t, y: 0.68, w: 0.8, h: 2.02, back: 'bronze', edge: 0.06, depth: 0.14}, {t, y: 2.75, w: 0.8, h: 0.62, edge: 0.06, depth: 0.14}])];
  for (const [p, q, up] of (o.gable ? [[0, CUT, false], [CUT, L, true]] : [[0, L, false]]) as [number, number, boolean][]) {
    const [u0, u1] = o.flip ? [L - q, L - p] : [p, q], g0 = u0 + (u0 > 0.01 ? 0.006 : 0), g1 = u1 - (u1 < L - 0.01 ? 0.006 : 0), w = g1 - g0, on = (t: number) => m(t) - g0, mine = all.filter(l => l.t > p && l.t < q).map(l => ({...l, t: on(l.t)}));
    const v = plain(b, {a: G.A(t0 + g0, 0), c: G.A(t0 + g1, 0), depth: 8.85, top: up ? 15.05 : 13.5, wall: 'red', roofing: 'slate', front: [...mine, ...(up ? [{t: on(5.35), y: 13.2, w: 0.8, h: 1.25, edge: 0.08, sill: STONE} as Light] : [])], back: p ? [] : each([on(1.3), on(3.1)], [1.5, 4.5, 7.5, 10.4], {w: 1.2, h: 1.9, cols: 2}),
      slabs: up ? [] : [[w / 2, 12.98, w, 0.16, 0.12, 'stone'], [w / 2, 13.2, w, 0.26, 0.42, 'stone']]});
    if (up) {
      const far = o.flip ? 0 : w, near = o.flip ? w : 0; extrude(b, v.G, [[near, 15.06], [far, 15.06], [far, 16.4]], 'v', 0, 2.6, 'red'); extrude(b, v.G, [[near, 15.08], [far, 16.42], [far, 16.54], [near, 15.2]], 'v', -0.06, 2.65, STONE); extrude(b, v.G, [[near, 15.06], [far, 15.06], [far, 16.3], [near, 15.06 + 0.1]], 'v', 2.66, 8.8, ROOF);
    } else {
      extrude(b, v.G, [[0.02, 13.51], [1.95, 16.3], [8.8, 16.3], [8.8, 13.51]], 'u', 0.006, w - 0.006, ROOF); lidDormer(b, v.G, {t: on(2.7), y: 13.56, w: 1.45, h: 1.32, v: 0.05, back: 1.1, beam: 'bronze'});
      for (const t of [0.35, w - 0.35]) slab(b, v.F.f, t, 13.0, 0.1, 0.16, 0.3, 'stone');
    }
    // grey stones: at the big windows' heads, one long lintel over each pair and over the doors
    ears(b, v.F, 0, mine.filter(l => l.w > 1 && l.y > 4));
    if (q === L) for (const y of [...FLOORS.map(f => f + 1.95), 3.55]) slab(b, v.F.f, on(5.1), y, Math.min(1.9, 2 * Math.min(on(5.1), w - on(5.1))), 0.26, 0.05, STONE);
    if (!p) for (const y of FLOORS) balcony(b, v.F, on(2.75) - 0.92, 1.84, 0.6, y - 0.36, {slab: 'bronze', rail: 'bronze', slabT: 0.12, railH: 0.95});
    // plain foot
    const doors = mine.filter(l => l.back === 'bronze').map(l => l.t), d0 = doors.length ? Math.min(...doors) - 0.45 : w, d1 = doors.length ? Math.max(...doors) + 0.45 : w;
    for (const [x0, x1] of [[0, d0], [d1, w]]) if (x1 - x0 > 0.1) slab(b, v.F.f, (x0 + x1) / 2, 0.0, x1 - x0, 1.15, 0.05, STONE);
  }
}

// ---- the school with the pierced parapet, number of places from its left (east) end ----
function schoolWest(b: BuildingTools, G: Line, s0: number) {
  const tall = (ts: number[], y: number, w: number, h: number, bars: number[], cols = 1) => ts.map((t): Light => ({t, y, w, h, bars, cols, edge: 0.09, sill: STONE})), slit = (ts: number[], y: number, h: number) => ts.map((t): Light => ({t, y, w: 0.48, h, edge: 0.07}));
  // the gym behind, over the low wing
  const L = piece(b, G, s0, {p: 0, q: 5.38, depth: 6.3, top: 9.85, edge: STONE, front: [...tall([1.55, 2.5, 3.7, 4.65], 1.1, 0.78, 2.6, [1.75]), ...tall([1.55, 2.5, 3.7, 4.65], 5.9, 0.78, 2.4, [1.6])], strips: [[2.69, 8.95, 5.3, 0.12, 0.06, STONE]], back: []});
  ears(b, L.F, 0, [{t: 2.02, y: 5.9, w: 1.6, h: 2.4}, {t: 4.17, y: 5.9, w: 1.6, h: 2.4}, {t: 2.02, y: 1.1, w: 1.6, h: 2.6}, {t: 4.17, y: 1.1, w: 1.6, h: 2.6}]); holes(b, L.F, 0.2, 5.2, 9.15, 9);
  plain(b, {a: G.A(s0, 6.32), c: G.A(s0 + 15.4, 6.32), depth: 7.4, top: 14.8, wall: 'brick', roofing: 'slate', front: [], left: each([2, 5.2], [11], {w: 1.8, h: 2.2, cols: 2}), back: each([2, 5.5, 9, 12.5], [2, 6.2, 11], {w: 1.9, h: 2.3, cols: 2})});
  const A = [6.3, 7.2, 8.1, 9.0], B = [15.6, 16.5, 17.4, 18.45], two = [11.4, 12.4];
  const M = piece(b, G, s0, {p: 5.4, q: 19.4, depth: 6.3, top: 13.4, edge: STONE, back: [], right: each([1.6, 4.4], [11.1], {w: 0.6, h: 0.9}), front: [...slit(A, 1.8, 0.85), ...slit(A, 3.1, 1.4), ...slit(A, 6.4, 0.8), ...slit(A, 7.75, 1.35), ...slit(A, 11.1, 0.8), ...tall(two, 2.1, 0.74, 2.0, [1.35]), ...tall(two, 6.4, 0.74, 1.9, [1.25]), ...tall(two, 10.6, 0.7, 1.4, []),
    ...slit(B, 3.95, 0.8), ...slit(B, 6.6, 0.75), ...slit(B, 7.95, 1.2), ...slit(B, 11.2, 0.75), {t: 17, y: 0.7, w: 1.75, h: 2.6, cols: 2, back: 'bronze', frame: 'bronze', depth: 0.3}, {t: 15.65, y: 1.5, w: 0.4, h: 1.7, frame: 'bronze'}, {t: 18.35, y: 1.5, w: 0.4, h: 1.7, frame: 'bronze'}],
    strips: [[7.65, 12.45, 4.4, 0.42, 0.55, 'stone'], [17.15, 12.45, 4.4, 0.42, 0.55, 'stone'], [17, 3.5, 3.4, 0.24, 0.1, STONE], [12.0, 5.05, 2.5, 0.85, 0.06, STONE], ...[7.65, 17.05].map((t): Strip => [t, 9.75, 3.4, 0.14, 0.05, STONE])]});
  ears(b, M.F, 5.4, [{t: 11.9, y: 2.1, w: 1.8, h: 2.0}, {t: 11.9, y: 6.4, w: 1.8, h: 1.9}, {t: 11.9, y: 10.6, w: 1.8, h: 1.4}]);
  for (const t of [...A, ...B]) paint(b, M.F, disc(t - 5.4, 10.0, 0.3, 12, 0.42).slice(0, 7), 'bronze', 0.045);
  for (const [t, w] of [[10.1, 1.1], [14.7, 1.0]]) M.G.prism(b, [[t - 5.4 - w / 2, 0.25], [t - 5.4 + w / 2, 0.25], [t - 5.4 + w / 2, 1.05], [t - 5.4 - w / 2, 1.05]], 13.4, 14.35, 'brick', 'slate');
  const R3 = [20.95, 23.2, 25.45], R = piece(b, G, s0, {p: 19.42, q: 26.8, depth: 14.4, top: 11.0, edge: STONE, front: [...tall(R3, 1.95, 1.36, 2.85, [1.9], 2), ...tall(R3, 6.5, 1.36, 2.75, [1.85], 2)], right: each([2.2, 5.6, 9], [1.95, 6.5], {w: 1.36, h: 2.6, cols: 2}), strips: [[23.1, 10.0, 7.3, 0.13, 0.07, STONE]]});
  ears(b, R.F, 19.42, [...tall(R3, 1.95, 1.36, 2.85, []), ...tall(R3, 6.5, 1.36, 2.75, [])]); holes(b, R.F, 0.3, 7.1, 10.22, 12);
}

// ---- the low school with the white porch ----
function schoolMiddle(b: BuildingTools, G: Line, s0: number) {
  const wide: P2[] = [[1.72, 1.36], [3.52, 1.36], [5.35, 1.36], [15.9, 1.56], [18.0, 1.66], [20.05, 1.62]], thin = [7.27, 8.05, 13.15, 13.92], c4 = [9.42, 10.22, 10.98, 11.7];
  const glass = [...wide.flatMap(([t, w]): Light[] => [2.05, 6.45].map(y => ({t, y, w, h: 1.5, cols: 2, edge: 0.09, sill: STONE}))), ...thin.flatMap((t): Light[] => [2.05, 6.45].map(y => ({t, y, w: 0.52, h: 1.5, edge: 0.08, sill: STONE})))];
  const v = piece(b, G, s0, {p: 0.02, q: 21.78, depth: 12.8, top: 10.7, wall: 'red', edge: STONE, right: each([3, 7], [6.45], {w: 1.4, h: 2.2, cols: 2}), front: [...glass, ...c4.flatMap((t): Light[] => [{t, y: 4.6, w: 0.54, h: 2.3, frame: 'bronze'}, {t, y: 8.1, w: 0.54, h: 1.0, frame: 'bronze'}]), {t: 10.6, y: 0.72, w: 1.45, h: 2.55, cols: 2, back: 'stone', depth: 0.2}, {t: 9.42, y: 2.1, w: 0.5, h: 1.2, edge: 0.07}, {t: 11.75, y: 2.1, w: 0.5, h: 1.2, edge: 0.07}],
    strips: [[10.9, 1.88, 21.6, 0.1, 0.045, STONE], [10.9, 9.6, 21.6, 0.1, 0.045, STONE], ...[4, 11, 17.4].flatMap((t): Strip[] => [[t, 10.15, 3.4, 0.22, 0.07, 'brick']])]});
  // the white boards that fill the old window heads
  for (const [t, w] of [...wide, ...thin.map((x): P2 => [x, 0.52])]) for (const y of [3.62, 8.02]) { paint(b, v.F, rect(t - 0.02 - w / 2, t - 0.02 + w / 2, y, y + 1.08), 'stone', 0.045); ears(b, v.F, 0.02, [{t, y, w, h: 1.12}]); }
  paint(b, v.F, [[9.1, 3.5], [12.1, 3.5], [12.1, 3.7], [11.4, 4.12], [10.6, 4.28], [9.8, 4.12], [9.1, 3.7]], 'stone', 0.3); extrude(b, v.G, [[9.1, 3.5], [12.1, 3.5], [12.1, 3.7], [11.4, 4.12], [10.6, 4.28], [9.8, 4.12], [9.1, 3.7]], 'v', -0.28, -0.002, 'stone');
}

// ---- the school with two towers ----
function schoolEast(b: BuildingTools, G: Line, s0: number) {
  const sash = (ts: number[], y: number, w: number, h: number, up: number, cols = 2) => ts.map((t): Light => ({t, y, w, h, bars: [up], cols, edge: 0.09, sill: STONE}));
  const wl = [...sash([2.3, 4.1], 1.55, 1.16, 2.3, 1.45), ...sash([2.3, 4.1], 6.2, 1.16, 2.3, 1.35)], wing = piece(b, G, s0, {p: 0, q: 5.28, depth: 6.4, top: 9.45, front: wl, strips: [[2.64, 9.3, 5.4, 0.22, 0.42, 'stone']], back: [], left: each([1.6, 4.5], [1.55, 6.2], {w: 1.16, h: 2.3, cols: 2})});
  ears(b, wing.F, 0, wl);
  plain(b, {a: G.A(s0 + 0.02, 6.42), c: G.A(s0 + 15.6, 6.42), depth: 7.6, top: 15.8, wall: 'brick', roofing: 'slate', front: [], left: each([2, 5.4], [1.8, 6.2, 11], {w: 1.7, h: 2.3, cols: 2}), back: each([2, 5.5, 9, 12.5], [1.8, 6.2, 11], {w: 1.9, h: 2.3, cols: 2})});
  const c3 = [11.48, 12.55, 13.52], mid = [...sash(c3, 2.1, 0.72, 2.7, 1.55, 1), ...sash(c3, 6.9, 0.72, 2.65, 1.5, 1), ...sash(c3, 11.15, 0.72, 1.55, 0.9, 1)];
  const C = piece(b, G, s0, {p: 9.62, q: 15.38, depth: 6.4, top: 13.2, back: [], front: mid, strips: [[12.5, 13.12, 5.7, 0.26, 0.4, 'stone'], [12.5, 5.85, 3.1, 0.1, 0.05, STONE]]});
  for (const y of [2.1, 6.9]) ears(b, C.F, 9.62, [{t: 12.5, y, w: 2.75, h: y > 5 ? 2.65 : 2.7}]);
  paint(b, C.F, rect(4.72, 5.62, 2.45, 4.1), STONE, 0.045);
  for (const [p, q, door] of [[5.3, 9.6, false], [15.4, 19.7, true]] as [number, number, boolean][]) {
    const k = (p + q) / 2, top4 = [-1.38, -0.46, 0.46, 1.38].map((d): Light => ({t: k + d, y: 11.8, w: 0.5, h: 0.9, edge: 0.08})), pairs = [k - 0.9, k + 0.9];
    const small = (y: number) => pairs.flatMap((t): Light[] => [{t: t - 0.27, y, w: 0.42, h: 0.85, edge: 0.07}, {t: t + 0.27, y, w: 0.42, h: 0.85, edge: 0.07}]), low: Light[] = door ? [{t: k, y: 0.7, w: 2.1, h: 2.55, cols: 3, back: 'ochre', depth: 0.6}] : [...small(2.1), ...sash(pairs, 3.3, 1.0, 1.5, 9).map(l => ({...l, bars: []}))];
    const v = piece(b, G, s0, {p, q, out: 0.3, depth: 6.7, top: 13.3, back: [], front: [...low, ...small(6.95), ...pairs.map((t): Light => ({t, y: 8.2, w: 1.04, h: 1.5, cols: 2, edge: 0.09})), ...top4], strips: [[k, 13.28, 2.2, 0.24, 0.35, 'stone'], [k, 6.62, 3.6, 0.12, 0.16, STONE], [k, 5.55, 3.6, 0.3, 0.4, STONE], ...[-1.5, -0.75, 0, 0.75, 1.5].map((d): Strip => [k + d, 5.86, 0.3, 0.2, 0.32, STONE]), ...(door ? [[k, 4.9, 3.5, 0.24, 0.1, STONE], [k - 1.45, 0.66, 0.7, 3.3, 0.14, STONE], [k + 1.45, 0.66, 0.7, 3.3, 0.14, STONE], [k, 3.35, 2.15, 0.61, 0.14, STONE]] as Strip[] : [])]});
    for (const s of [-1, 1]) { const t = s < 0 ? 0.55 : q - p - 0.55; v.G.prism(b, [[t - 0.52, 0.02], [t + 0.52, 0.02], [t + 0.52, 1.3], [t - 0.52, 1.3]], 13.3, 14.1, 'brick', 'slate'); }
    if (door) archHead(b, v.F, k - p, 2.1, 3.25, 0.6, STONE, 0.1);
    if (door) for (let i = 0; i < 10; i++) if (i % 3 !== 2) paint(b, v.F, rect(0.72 + i * 0.3, 0.92 + i * 0.3, 4.05, 4.8), 'bronze', 0.045);
  }
  const re = [21.3, 23.12, 25.25], rl = [...sash(re, 1.85, 1.34, 2.9, 1.8), ...sash(re, 6.55, 1.34, 2.85, 1.75)], r = piece(b, G, s0, {p: 19.72, q: 26.95, depth: 14, top: 10.45, front: rl, strips: [[23.33, 10.3, 7.3, 0.22, 0.4, 'stone']]}); ears(b, r.F, 19.72, rl);
}

/** The white workshop: a painted front with a door and dark boards, and the taller hall behind. */
function workshop(b: BuildingTools, G: Line, s0: number) {
  piece(b, G, s0, {p: 0.02, q: 10.1, depth: 7.3, top: 4.55, wall: 'stone', edge: STONE, back: [], front: [{t: 1.0, y: 0.7, w: 1.05, h: 2.25, back: 'greyBrick' as Col, frame: 'greyBrick' as Col}, {t: 2.5, y: 1.5, w: 1.6, h: 1.5, frame: 'bronze'}, {t: 5.05, y: 1.2, w: 2.7, h: 2.9, back: 'bronze', frame: 'bronze'}, {t: 8.4, y: 1.2, w: 2.9, h: 2.9, back: 'bronze', frame: 'bronze'}], right: []});
  piece(b, {...G, A: (t: number, v: number) => G.A(t, v + 7.32)} as Line, s0, {p: 0.02, q: 10.1, depth: 7.6, top: 10.7, wall: 'stone', edge: STONE, front: Array.from({length: 6}, (_, i): Light => ({t: 1.05 + i * 1.6, y: 7.0, w: 1.4, h: 2.0, cols: 2, bars: [1.0]})), back: each([2, 5, 8], [4.5, 7.5], {w: 1.8, h: 1.6, cols: 2}), right: each([2, 5], [7.0], {w: 1.6, h: 1.8, cols: 2})});
}

/** `falls`: how far each house's pavement lies under the first pand's. */
function houses(tools: BuildingTools, G: Line, s0: number, first: boolean, falls: number[], lone = false) {
  falls.forEach((d, i) => { const flip = (i % 2 === 0) !== first; house(sunk(tools, SUNK + d, -0.45), G, s0 + i * W, W - 0.02, {flip, gable: !(lone && i === 0)}); });
}
export function buildZeeburgerdijkZuidWest(tools: BuildingTools) {
  const {G} = frontFrame([55.45, -7.36], [-14.80, -6.62]); houses(tools, G, 0.12, false, [0.3, 0.28, 0.3, 0.34, 0.3, 0.17, 0.17], true); schoolWest(sunk(tools, SUNK), G, 43.52); workshop(sunk(tools, SUNK), G, 70.32);
}
export function buildZeeburgerdijkZuidOost(tools: BuildingTools) {
  const {G} = frontFrame([12.19, -8.43], [-73.99, -7.58]); schoolEast(sunk(tools, SUNK), G, 0.02); houses(tools, G, 27.05, true, [0.14, 0.18, 0.11, 0.09, 0.08, 0.08]); schoolMiddle(sunk(tools, SUNK + 0.15, -0.4), G, 64.25);
}
