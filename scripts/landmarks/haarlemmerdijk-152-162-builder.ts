import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, fan, joinRow, lightRow, quayRow, raiseRow, ribbon, shopBay, surround, urn, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-152-162-footprints.json';

/**
 * Haarlemmerdijk 152-162 (building coverage block F, 2026-12-22): four houses on the north-east side, 16.4 m, with live shops on the street
 * floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (b_20241211_1256_Track12,
 * December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 160-162 and 156-158: dark brown brick over a pair of old red-brown wooden shop fronts with stained top lights, cream cornices;
 *  - 154: brown brick with white sashes, a small dormer; 152: ochre brick, white tympana, arched niches and a round-topped gable between
 *    pinnacles; one grey stone shop front runs under both (one BAG building).
 * 156-162 meet 0.5 m further on than BAG's line, as in the photos. Rear walls are inferred.
 */
const C = {b160: 'pink', b154: 'red', b152: 'bronze', wood: 'gold', grey: 'greyBrick', cream: 'ochre', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
/** an old wooden shop front between two carved posts: panels under the glass, stained lights over it, a board with its cornice */
const oldShop = (b: BuildingTools, F: FR, x0: number, bay: [number, number], posts: number[]) => {
  const x1 = F.len; for (const s of posts) { slab(b, F.f, s, 0.02, 0.2, 0.62, 0.17, C.wood, 0); slab(b, F.f, s, 0.64, 0.14, 2.86, 0.12, C.wood, 0); slab(b, F.f, s, 3.5, 0.22, 0.62, 0.24, C.wood, 0); }
  slab(b, F.f, (bay[0] + bay[1]) / 2, 0.03, bay[1] - bay[0] + 0.1, 0.56, 0.1, C.wood, 0); lightRow(b, F, x0 + 0.22, x1 - 0.22, 2.84, 3.42, 6, {frame: C.wood, light: 'glass'}, 0.02);
  slab(b, F.f, (x0 + x1) / 2, 3.5, x1 - x0, 0.1, 0.18, C.wood, 0); slab(b, F.f, (x0 + x1) / 2, 4.02, x1 - x0, 0.14, 0.3, C.wood, 0);
};

export function buildHaarlemmerdijk152162(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-8.481, 5.816], [3.629, 16.946]), {L0, P, rings, settle} = q, B0 = [-0.0, 3.91, 8.32, 16.44], X = [0, 4.45, B0[2], 12.62, B0[3]];
  const dOf = (p: number[]) => (p[0] - L0.A[0]) * L0.N[0] + (p[1] - L0.A[1]) * L0.N[1], sOf = (p: number[]) => (p[0] - L0.A[0]) * L0.U[0] + (p[1] - L0.A[1]) * L0.U[1];
  // the photo's wall between 160 and 158, not BAG's; 154 and 152 are one BAG building, split behind the street
  for (const k of [0, 1]) rings[k] = settle(rings[k].map(p => (dOf(p) > -0.5 ? P(Math.abs(sOf(p) - B0[1]) < 0.3 ? X[1] : sOf(p), 0) : p)));
  const deep = Math.min(...rings[2].map(dOf)), back = rings[2].filter(p => dOf(p) < -8).map(sOf), r0 = Math.min(...back), r1 = Math.max(...back), kx = r0 + (r1 - r0) * (X[3] - X[2]) / (X[4] - X[2]);
  rings[3] = settle([P(X[3], 0), P(X[4], 0), P(r1, deep), P(kx, deep)]); rings[2] = settle([P(X[2], 0), P(X[3], 0), P(kx, deep), P(r0, deep)]);
  joinRow(q, rings, [0, 1, 2, 3]);
  const anchors = (t: BuildingTools, F: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) slab(t, F.f, s, y, 0.06, 0.4, 0.07, C.iron, 0); };

  // ---- 160-162
  const H160 = q.house(rings[0], X[0], X[1]), b160 = [1.62, 3.4], y160 = [pair(4.32, 6.34), pair(6.94, 8.92)];
  const f160 = front('n223', H160.L, [[4.14, C.wood], [99, C.b160]], [...cells(b160, 1.2, y160, SASHD(1, 2)), at(1.0, 0.8, [0.1, 2.76], DOORD(2.3)), shopBay(1.56, 3.4, [0.64, 2.76], [3.66, 3.96], 0.14), at(3.94, 0.72, [0.1, 2.76], DOORD(2.3))], (t, F) => {
    oldShop(t, F, 0.4, [1.5, 3.46], [0.48, 1.48, 3.5, F.len - 0.12]); for (const s of b160) for (const y of y160) { surround(t, F, s, 1.2, y, C.white); fan(t, F, s, y[1] + 0.12, 1.34, C.b160, 0.24); } anchors(t, F, [0.66, 2.5, 4.3], [6.38, 9.16]);
    entablature(t, F, [9.5, 10.32, 11.1], C.white, {proj: 0.62}); dormer(t, F, 2.52, 11.1, 1.14, 0.86, TRIM, {lights: 2, out: -0.1}); drawHoistBeam(t, F, 2.66, 12.1, {c: C.white, reach: 1.4, out: 0.05});
  });

  // ---- 156-158
  const H156 = q.house(rings[1], X[1], X[2]), b156 = [1.2, 2.94], y156 = [pair(4.32, 6.34), pair(6.94, 8.36), pair(9.02, 9.72)];
  const f156 = front('n223', H156.L, [[4.14, C.wood], [99, C.b160]], [...cells(b156, 1.18, y156.slice(0, 2), SASHD(1, 2)), ...cells(b156, 1.18, y156.slice(2), SASHD(2, 1)), shopBay(0.42, 2.44, [0.64, 2.76], [3.66, 3.96], 0.14), at(3.12, 0.84, [0.1, 2.76], DOORD(2.3))], (t, F) => {
    oldShop(t, F, 0, [0.36, 2.5], [0.12, 2.56, F.len - 0.14]); for (const s of b156) for (const [k, y] of y156.entries()) { surround(t, F, s, 1.18, y, C.white); if (k !== 1) fan(t, F, s, y[1] + 0.12, 1.32, C.b160, 0.2); slab(t, F.f, s, y[0] + 0.3, 1.18, 0.04, 0.05, C.white, 0.02); } anchors(t, F, [0.12, 2.07, 3.76], [6.38, 8.46]);
    entablature(t, F, [10.2, 11.3, 12.26], C.cream, {proj: 0.68, dentils: 0.14}); drawHoistBeam(t, F, 2.1, 10.5, {c: C.iron, reach: 0.7, out: 0.14});
  });

  /** the grey stone front under 152 and 154 */
  const stoneShop = (t: BuildingTools, F: FR, posts: [number, number][]) => { for (const [s, w] of posts) slab(t, F.f, s, 0.02, w, 2.98, 0.07, C.grey, 0); longBand(t, F, 0, F.len, 3.0, 3.98, 0.07, C.grey); longBand(t, F, 0, F.len, 3.98, 4.12, 0.2, C.grey); };
  // ---- 154
  const H154 = q.house(rings[2], X[2], X[3]), b154 = [1.42, 3.18], y154 = [pair(4.36, 6.24), pair(7.2, 8.64)];
  const f154 = front('n223', H154.L, [[4.0, C.grey], [99, C.b154]], [...cells(b154, 1.16, y154, SASH(2, 2)), at(1.04, 0.8, [0.1, 2.92], DOORD(2.2)), shopBay(1.68, 2.84, [0.3, 2.92], [3.38, 3.74]), at(3.36, 0.86, [0.1, 2.92], DOORD(2.2))], (t, F) => {
    stoneShop(t, F, [[0.3, 0.56], [4.06, 0.46]]); for (const s of b154) for (const y of y154) { surround(t, F, s, 1.16, y, C.white); fan(t, F, s, y[1] + 0.12, 1.3, C.b154, 0.24); } anchors(t, F, [0.3, 2.3, 4.1], [8.76]);
    entablature(t, F, [9.32, 9.66, 10.2], C.white, {proj: 0.52}); dormer(t, F, 2.3, 10.2, 1.04, 0.7, TRIM, {lights: 2, out: -0.1}); drawHoistBeam(t, F, 2.34, 11.05, {c: C.iron, reach: 1.3, out: 0.05});
  });

  // ---- 152
  const H152 = q.house(rings[3], X[3], X[4]), e = H152.L.L - 0.03, a152 = H152.L.L / 2 + 0.02, b152: [number, number][] = [[1.02, 1.24], [2.84, 1.16]], hi = [a152 - 0.64, a152 + 0.64];
  const f152 = front('n223', H152.L, [[4.0, C.grey], [99, C.b152]], [...b152.map(([s, w]) => at(s, w, [4.36, 6.3], SASHD(2, 2))), ...hi.map(s => at(s, 0.76, [7.86, 9.46], SASH(1, 2), {head: {spring: 9.08}})), shopBay(0.32, 2.5, [0.5, 2.9], [3.38, 3.74]), at(3.14, 0.94, [0.1, 2.9], DOORD(2.6))], (t, F) => {
    stoneShop(t, F, [[0.14, 0.26], [2.6, 0.18], [3.72, 0.2]]); slab(t, F.f, 1.4, 0.4, 2.24, 0.09, 0.12, C.hard, 0);
    // first floor: white tympana under brick arches with keys; stone bands
    for (const [s, w] of b152) { surround(t, F, s, w, [4.36, 6.3], C.white); archBand(t, F, s, 6.42, w + 0.02, 0.6, C.white, 0.1, 0.09); for (let k = 0; k < 3; k++) slab(t, F.f, s, 6.4 + k * 0.17, w * [1, 0.86, 0.56][k], 0.165, 0.05, C.white, 0); archBand(t, F, s, 6.5, w + 0.26, 0.72, C.b152, 0.24, 0.14); slab(t, F.f, s, 7.12, 0.16, 0.34, 0.19, C.white, 0); }
    for (const [x0, x1] of [[0, 0.3], [1.74, 2.18], [3.52, F.len]]) for (const y of [4.42, 6.3]) longBand(t, F, x0, x1, y, y + 0.18, 0.05, C.white); longBand(t, F, 0.5, F.len - 0.4, 7.62, 7.72, 0.16, C.iron); for (const s of [a152 - 1.24, a152, a152 + 1.24]) { slab(t, F.f, s, 7.46, 0.3, 0.16, 0.22, C.iron, 0); slab(t, F.f, s, 7.72, 0.3, 1.62, 0.12, C.b152, 0); slab(t, F.f, s, 8.6, 0.32, 0.14, 0.15, C.white, 0); slab(t, F.f, s, 9.3, 0.34, 0.1, 0.17, C.white, 0); }
    // the gable
    const arc: V2[] = Array.from({length: 13}, (_, k): V2 => [a152 + 0.92 * Math.cos(k * Math.PI / 12), 10.72 + 0.92 * Math.sin(k * Math.PI / 12)]), g: V2[] = [[0.03, 9.7], [e, 9.7], [a152 + 1.4, 9.98], [a152 + 1.4, 10.84], [a152 + 0.94, 10.84], ...arc.slice(1, -1), [a152 - 0.94, 10.84], [a152 - 1.4, 10.84], [a152 - 1.4, 9.98]];
    gableFace(t, F.f, g, 0.35, C.b152, 0.05, []); ribbon(t, F, arc.slice().reverse(), 0.11, 0.54, C.white, -0.38); for (const s of hi) { archBand(t, F, s, 9.5, 0.94, 0.46, C.b152, 0.16, 0.09, 0.05); slab(t, F.f, s, 9.96, 0.14, 0.24, 0.14, C.white, 0.05); } for (const sg of [-1, 1]) { slab(t, F.f, a152 + sg * 1.18, 10.84, 0.56, 0.12, 0.6, C.white, -0.42); urn(t, F, a152 + sg * 1.18, 10.96, 0.42, 0.11, C.white, -0.06); slab(t, F.f, a152 + sg * 1.2, 10.3, 0.4, 0.1, 0.1, C.white, 0.05); slab(t, F.f, a152 + sg * 0.42, 10.5, 0.12, 0.44, 0.06, C.grey, 0.05); }
    slab(t, F.f, a152, 11.44, 0.42, 0.34, 0.7, C.white, -0.46); drawHoistBeam(t, F, a152, 10.96, {c: C.iron, reach: 1.1, out: 0.06});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 9, eaves: 11.0, ridge: 12.8, run: 3.4}, 1: {depth: 9, eaves: 12.18, ridge: 12.26, run: 1}, 2: {depth: 11, eaves: 10.12, ridge: 11.8, run: 3.4}, 3: {depth: 11, eaves: 9.7, ridge: 11.3, across: true, acrossOnFront: true, steps: [gableSeat(P(X[3], 0), P(X[4], 0), 9.7)]},
  }, {walls: [C.b160, C.b160, C.b154, C.b152], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.wood, C.wood, C.iron, C.iron]}, [f160, f156, f154, f152], [L0]);
}
