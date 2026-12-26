import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, type V2} from './canal-gables';
import {archBand, at, entablature, fan, ironRail, joinRow, lightRow, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-163-175-footprints.json';

/**
 * Haarlemmerdijk 163-175 (building coverage block F, 2026-12-23): the south-west side beside The Movies, 23.2 m, with live shops on the
 * street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (b_20241211_1256_Track12, December 2024); balconies and cornices are brought back to their own distance. From the left:
 *  - 163: the cinema's low black front with a red poster board and a white sign board (no live shop);
 *  - 169: yellow brick of about 1900 with three iron balconies, an arched loft window in a tall middle piece between two horns;
 *  - 171: red-brown brick under a tall pointed gable, purple-topped sashes, an old wooden cafe front with stained top lights;
 *  - 173 and 175 (one BAG building): red-brown and dark brick with dark steel windows, white cornices, white shop fronts.
 * The poster is a plain red board without lettering. Rear walls are inferred.
 */
const C = {poster: 'red', b169: 'bronze', b171: 'brick', b173: 'pink', b175: 'greyBrick', wood: 'gold', cream: 'ochre', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerdijk163175(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [9.175, -5.575], [-7.96, -21.185]), {L0, P, rings, settle} = q, X = [0, 5.53, 9.57, 13.38, 18.85, 23.18];
  // 173 and 175 are one BAG building, split behind the street
  rings[3] = settle([P(X[3], 0), P(X[4], 0), P(X[4], -17), P(X[3], -17)]); rings[4] = settle([P(X[4], 0), P(X[5], 0), P(22.2, -17), P(X[4], -17)]); joinRow(q, rings, [0, 1, 2, 3, 4]);
  const balcony = (t: BuildingTools, F: FR, m: number, w: number, y: number, out: number) => {
    slab(t, F.f, m, y - 0.14, w, 0.14, out, C.iron, 0); for (const sg of [-1, 1]) { slab(t, F.f, m + sg * (w / 2 - 0.5), y - 0.5, 0.1, 0.36, out * 0.7, C.iron, 0); slab(t, F.f, m + sg * (w / 2 - 0.03), y + 0.9, 0.05, 0.05, out, C.iron, 0); for (let k = 1; k < 5; k++) slab(t, F.f, m + sg * (w / 2 - 0.03), y, 0.03, 0.9, 0.03, C.iron, out * k / 5); } ironRail(t, F, m, w, y, 0.94, C.iron, out);
  };

  // ---- 163
  const H163 = q.house(rings[0], X[0], X[1]);
  const f163 = front('n43', H163.L, [[99, C.iron]], [at(0.78, 0.84, [0.1, 2.5], DOORD(2.2)), at(4.86, 0.84, [0.1, 2.5], DOORD(2.2))], (t, F) => {
    slab(t, F.f, 2.78, 0.9, 2.84, 1.3, 0.07, C.poster, 0); slab(t, F.f, 2.78, 2.2, 2.9, 0.05, 0.1, C.white, 0); slab(t, F.f, 2.78, 0.84, 2.9, 0.05, 0.1, C.white, 0); for (const s of [1.27, 4.3]) slab(t, F.f, s, 0.03, 0.13, 2.5, 0.12, C.white, 0); slab(t, F.f, 2.76, 2.56, 4.9, 0.72, 0.36, C.white, 0); for (let k = 0; k < 26; k++) slab(t, F.f, 0.36 + k * 0.193, 3.38, 0.09, 0.08, 0.2, C.white, 0); longBand(t, F, 0, F.len, 3.68, 4.12, 0.16, C.white);
  });

  // ---- 169
  const H169 = q.house(rings[1], X[1], X[2]), w169: [number, number][] = [[0.82, 0.6], [1.92, 1.0], [3.16, 0.7]], y169 = [pair(3.96, 6.26), pair(6.64, 9.08), pair(9.34, 11.9)], a169 = 1.9;
  const f169 = front('n43', H169.L, [[3.7, C.iron], [99, C.b169]], [...w169.flatMap(([s, w]) => y169.map(y => at(s, w, y, {...SASHD(w > 0.9 ? 2 : 1, 1), bars: undefined, rows: 3}))), at(0.66, 0.94, [0.1, 3.2], DOORD(2.4)), shopBay(1.32, 3.86, [0.86, 3.0], [3.4, 3.66], 0.06)], (t, F) => {
    // the flank over 163's low roof is plastered cream
    slab(t, F.f, 0.01, 4.3, 0.1, 8.7, 11.2, C.cream, -11.3);
    longBand(t, F, 1.24, F.len, 0.03, 0.78, 0.08, C.hard); lightRow(t, F, 1.3, 3.88, 3.06, 3.34, 8, {frame: C.wood, light: 'glass'}, 0.02); slab(t, F.f, 1.2, 0.03, 0.1, 3.3, 0.08, C.wood, 0); slab(t, F.f, F.len - 0.08, 0.03, 0.14, 3.3, 0.08, C.iron, 0); longBand(t, F, 0, F.len, 3.42, 3.7, 0.1, C.iron);
    for (const y of [3.92, 6.6, 9.3]) balcony(t, F, 2.02, 3.62, y, y < 4 ? 0.5 : 0.82);
    for (const s of [1.27, 2.62]) for (const y of [4.6, 5.9, 7.4, 8.7, 10.2]) slab(t, F.f, s, y, 0.18, 0.14, 0.05, C.hard, 0); for (const [s, w] of w169) for (const y of y169) slab(t, F.f, s, y[1] + 0.02, w + 0.16, 0.16, 0.07, C.hard, 0);
    for (const s of [0.78, 3.2]) slab(t, F.f, s, 12.2, 0.96, 0.4, 0.1, C.hard, 0); archBand(t, F, a169, 12.62, 1.3, 0.24, C.b169, 0.2, 0.08); for (const s of [0.78, 3.2]) { for (let k = 0; k < 4; k++) slab(t, F.f, s - 0.33 + k * 0.22, 12.76, 0.12, 0.3, 0.12, C.hard, 0); slab(t, F.f, s, 13.06, 0.98, 0.16, 0.16, C.hard, 0); }
    const e = F.len - 0.03, g: V2[] = [[0.03, 13.1], [e, 13.1], [e, 13.56], [e - 0.32, 13.56], [e - 0.32, 13.3], [2.72, 13.3], [2.72, 15.4], [2.42, 15.4], [2.42, 15.08], [1.38, 15.08], [1.38, 15.4], [1.08, 15.4], [1.08, 13.3], [0.35, 13.3], [0.35, 13.56], [0.03, 13.56]];
    gableFace(t, F.f, g, 0.35, C.b169, 0.05, [{s: a169, w: 0.86, y: [13.24, 14.24], head: 'round', cols: 2, frame: C.dark, depth: 0.03}]); archBand(t, F, a169, 13.82, 0.92, 0.46, C.hard, 0.14, 0.07, 0.05);
    for (const s of [1.23, 2.57]) { slab(t, F.f, s, 15.4, 0.34, 0.12, 0.5, C.hard, -0.38); slab(t, F.f, s, 15.52, 0.24, 0.1, 0.4, C.hard, -0.34); } slab(t, F.f, a169, 15.08, 1.0, 0.09, 0.5, C.hard, -0.38); for (const s of [0.19, e - 0.16]) slab(t, F.f, s, 13.56, 0.36, 0.12, 0.5, C.hard, -0.38); drawHoistBeam(t, F, a169, 14.6, {c: C.iron, reach: 1.2, out: 0.06});
  });

  // ---- 171
  const H171 = q.house(rings[2], X[2], X[3]), b171 = [1.03, 2.6], y171 = [pair(5.36, 6.96), pair(8.22, 9.9), pair(11.06, 12.76)], a171 = 1.92, e171 = H171.L.L - 0.03;
  const f171 = front('n43', H171.L, [[4.9, C.wood], [99, C.b171]], [...cells(b171, 1.0, y171, SASH(3, 2)), at(0.76, 0.96, [0.1, 2.44], DOORD(2.2)), shopBay(1.42, 3.5, [0.58, 2.44], [4.16, 4.46], 0.1)], (t, F) => {
    slab(t, F.f, 2.46, 0.03, 2.16, 0.48, 0.07, C.iron, 0); for (const s of [0.12, 1.33, F.len - 0.14]) slab(t, F.f, s, 0.03, 0.16, 2.44, 0.12, C.wood, 0); longBand(t, F, 0, F.len, 2.48, 2.64, 0.26, C.wood); lightRow(t, F, 0.34, 3.56, 2.74, 4.04, 5, {frame: C.wood, light: 'glass'}, 0.03); for (let k = 0; k < 6; k++) slab(t, F.f, 0.36 + k * 0.63, 2.66, 0.11, 1.44, 0.14, C.wood, 0); longBand(t, F, 0, F.len, 4.12, 4.2, 0.12, C.wood); longBand(t, F, 0, F.len, 4.5, 4.64, 0.2, C.wood); longBand(t, F, 0, F.len, 4.64, 4.86, 0.36, C.wood);
    for (const s of b171) for (const y of y171) { surround(t, F, s, 1.0, y, C.cream); fan(t, F, s, y[1] + 0.12, 1.16, C.b171, 0.3); }
    const g: V2[] = [[0.03, 13.7], [e171, 13.7], [e171, 14.24], [e171 - 0.3, 14.28], [a171 + 0.34, 17.6], [a171 + 0.34, 18.0], [a171 - 0.34, 18.0], [a171 - 0.34, 17.6], [0.33, 14.28], [0.03, 14.24]];
    gableFace(t, F.f, g, 0.35, C.b171, 0.05, [{s: a171 - 0.06, w: 0.66, y: [14.04, 14.78], head: 'flat', cols: 1, frame: C.frame, ring: {w: 0.07, c: C.cream}}]); slab(t, F.f, a171, 18.0, 0.8, 0.1, 0.5, C.hard, -0.38); for (const s of [0.18, e171 - 0.15]) slab(t, F.f, s, 14.24, 0.36, 0.09, 0.5, C.hard, -0.38); drawHoistBeam(t, F, a171, 17.0, {c: C.iron, reach: 1.1, out: 0.06});
  });

  /** a dark steel window in a cream frame with a low rail before it */
  const steel = (t: BuildingTools, F: FR, s: number, w: number, y: [number, number], brick: Col, rail = true) => { surround(t, F, s, w, y, C.cream); fan(t, F, s, y[1] + 0.12, w + 0.12, brick, 0.16); if (rail) for (const dy of [0.16, 0.3]) slab(t, F.f, s, y[0] + dy, w, 0.03, 0.05, C.iron, 0.02); };
  const floors = [pair(4.62, 6.28), pair(7.32, 9.0), pair(9.96, 11.64)];
  // ---- 173
  const H173 = q.house(rings[3], X[3], X[4]), b173 = [1.21, 2.67, 4.14];
  const f173 = front('n43', H173.L, [[3.94, C.white], [99, C.b173]], [...cells(b173, 0.96, floors, SASHD(1, 1)), at(b173[0], 0.96, [12.86, 13.88], SASHD(1, 1)), at(b173[1], 0.96, [12.52, 13.88], SASHD(1, 1)), at(b173[2], 0.96, [12.86, 13.88], SASHD(1, 1)), shopBay(0.62, 4.66, [0.3, 3.3], [3.5, 3.82], 0.06)], (t, F) => {
    for (const s of [0.26, 5.06]) { slab(t, F.f, s, 0.03, 0.56, 0.46, 0.1, C.hard, 0); slab(t, F.f, s, 0.5, 0.42, 2.94, 0.07, C.white, 0); } longBand(t, F, 0, F.len, 3.86, 3.98, 0.2, C.white); for (const s of b173) { for (const y of floors) steel(t, F, s, 0.96, y, C.b173); steel(t, F, s, 0.96, s === b173[1] ? [12.52, 13.88] : [12.86, 13.88], C.b173, false); } ironRail(t, F, b173[1], 1.0, 12.56, 0.5, C.white, 0.08); slab(t, F.f, F.len - 0.05, 0.03, 0.1, 14.3, 0.12, C.hard, 0);
    entablature(t, F, [14.3, 14.86, 15.4], C.white, {proj: 0.5});
  });

  // ---- 175
  const H175 = q.house(rings[4], X[4], X[5]), b175 = [1.18, 2.84];
  const f175 = front('n43', H175.L, [[3.94, C.white], [99, C.b175]], [...cells(b175, 1.02, floors, SASHD(1, 1)), at(2.02, 1.66, [12.76, 13.8], SASHD(2, 1)), shopBay(0.4, 1.84, [0.6, 3.3], [3.5, 3.82], 0.06), at(2.42, 0.5, [0.1, 3.3], DOORD(2.4)), at(3.18, 0.84, [0.1, 3.3], DOORD(2.4))], (t, F) => {
    longBand(t, F, 0, 2.06, 0.03, 0.46, 0.08, C.white); for (const s of [0.18, 2.0, 3.9]) slab(t, F.f, s, 0.03, 0.26, 3.4, 0.1, C.white, 0); longBand(t, F, 0, F.len, 3.86, 3.98, 0.2, C.white); for (const s of b175) for (const y of floors) steel(t, F, s, 1.02, y, C.b175); steel(t, F, 2.02, 1.66, [12.76, 13.8], C.b175);
    entablature(t, F, [14.2, 14.56, 14.96], C.white, {proj: 0.36}); slab(t, F.f, F.len - 0.05, 0.03, 0.1, 14.1, 0.12, C.hard, 0);
  });

  // ---- 169 above the low cinema bar: a white plastered side wall with one downpipe
  const S = line(P(5.53, -11.4), P(5.53, 0.05)), f169s = front('se132', S, [[4.2, C.b169], [99, C.white]], [], (t, F) => { slab(t, F.f, 7.4, 4.3, 0.12, 8.7, 0.12, C.iron, 0); longBand(t, F, 0, F.len, 12.8, 13.05, 0.14, C.iron); });

  raiseRow(b, raw, q, rings, {
    0: {depth: 11, eaves: 4.06, ridge: 4.14, run: 1}, 1: {depth: 11.5, eaves: 13.1, ridge: 15.6, run: 2}, 2: {depth: 12, eaves: 13.7, ridge: 17.8, across: true, acrossOnFront: true, steps: [gableSeat(P(X[2], 0), P(X[3], 0), 13.7)]}, 3: {depth: 8.6, eaves: 15.3, ridge: 15.9, run: 2, rear: 4.1}, 4: {depth: 8.6, eaves: 14.9, ridge: 15.6, run: 2, rear: 4.1},
  }, {walls: [C.iron, C.b169, C.b171, C.b173, C.b175], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.wood, C.wood, C.iron, C.iron, null]}, [f163, f169, f171, f173, f175, f169s], [L0, S]);
}
