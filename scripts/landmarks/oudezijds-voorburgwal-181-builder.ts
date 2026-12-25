import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2} from './hand-block-kit';
import {front, line, pair, windowKinds} from './canal-monument-row-kit';
import {at, dormer, entablature, fan, ironRail, lightRow, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import {roundCorner} from './round-corner-kit';
import source from './oudezijds-voorburgwal-181-footprints.json';

/**
 * Oudezijds Voorburgwal 181 (building coverage block F, 2026-12-23): the corner house of the Oude Doelenstraat, 5.7 m along the street and 6.7 m
 * along the quay, with live shop windows on the street floor (David's yes of 22 December 2026 for the Oude Doelenstraat). Measured on rectified municipal
 * panoramas (b_20250114_1026_Track13_Sphere_00013, January 2025; recording_2025-06-16_06-42-40_02245, June 2025). Brown brick with strips of white
 * cut stone, a white rounded corner with bent windows over a round iron balcony, a deep white cornice on brackets that follows the corner, a round
 * dormer, black shop fronts with stained top lights and the door in the corner. The rear walls are inferred.
 */
const C = {brick: 'red', shop: 'blue', leaf: 'green', bloom: 'gold', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildOudezijdsVoorburgwal181(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, east: P2 = [3.78, -1.34], c0: P2 = [-1.0, -4.49], c1: P2 = [-2.97, -4.15], north: P2 = [-7.12, 1.07];
  const q = quayRow(raw, c1, north), ring: P2[] = [east, c0, c1, north, [2.78, 6.95], [4.14, 4.67], [2.37, 3.61], [1.92, 1.79]], ys = [pair(5.0, 6.92), pair(8.0, 9.98), pair(11.0, 13.02)];
  const strip = (t: BuildingTools, F: FR, s: number, w: number) => { slab(t, F.f, s, 4.6, w, 9.0, 0.07, C.white, 0); for (let k = 0; k < 20; k++) slab(t, F.f, s, 4.72 + k * 0.44, w - 0.1, 0.26, 0.11, C.white, 0); };
  const crown = (t: BuildingTools, F: FR, brackets: number[]) => { entablature(t, F, [13.56, 14.2, 15.2], C.white, {proj: 0.66}); for (const s of brackets) { slab(t, F.f, s, 13.5, 0.24, 0.5, 0.24, C.white, 0); slab(t, F.f, s, 14.0, 0.26, 0.42, 0.44, C.white, 0); } };
  const anchors = (t: BuildingTools, F: FR, ss: number[]) => { for (const s of ss) for (const y of [7.46, 10.5]) { slab(t, F.f, s, y, 0.07, 0.4, 0.07, C.iron, 0); slab(t, F.f, s, y + 0.2, 0.2, 0.08, 0.09, C.iron, 0); } };

  // ---- the Oude Doelenstraat
  const FS = line(east, c0), fs = front('n33', FS, [[4.5, C.shop], [99, C.brick]], [...ys.map(y => at(1.12, 1.14, y, SASHD(1, 2))), at(0.62, 0.72, [0.1, 2.8], DOORD(2.3)), at(1.72, 0.78, [0.4, 2.8], SASHD(1, 1)), shopBay(3.24, 5.0, [0.72, 2.8], [3.86, 4.16], 0.1)], (t, F) => {
    for (const s of [0.13, 1.14, 2.34, 3.06, 5.2]) { slab(t, F.f, s, 0.03, 0.24, 0.5, 0.13, C.shop, 0); slab(t, F.f, s, 0.53, 0.17, 3.1, 0.11, C.shop, 0); } lightRow(t, F, 1.3, 2.14, 2.92, 3.62, 1, {frame: C.shop, light: C.leaf}, 0.02); lightRow(t, F, 3.2, 5.04, 2.92, 3.62, 2, {frame: C.shop, light: C.leaf}, 0.02); longBand(t, F, 0, F.len, 4.24, 4.36, 0.2, C.shop); longBand(t, F, 0, F.len, 4.36, 4.52, 0.36, C.shop);
    for (const y of ys) { surround(t, F, 1.12, 1.14, y, C.white); fan(t, F, 1.12, y[1] + 0.12, 1.3, C.brick, 0.26); } ironRail(t, F, 1.12, 1.1, ys[2][0] + 0.1, 0.5, C.iron, 0.08); strip(t, F, 3.12, 0.34); strip(t, F, F.len - 0.3, 0.5); anchors(t, F, [0.2, 2.46, 4.6]); crown(t, F, [0.16, 3.12, F.len - 0.3]);
    dormer(t, F, 1.06, 15.2, 1.5, 0.72, {trim: C.white, frame: C.frame, dark: C.dark}, {round: true, out: 0.1}); slab(t, F.f, 3.9, 15.2, 1.0, 2.5, 0.8, C.brick, -1.6); slab(t, F.f, 0.2, 15.2, 0.05, 3.4, 0.05, C.iron, -0.4);
  });

  // ---- the quay
  const wins: [number, number][] = [[1.22, 1.36], [3.82, 1.24], [5.6, 1.1]], fq = front('n308', q.L0, [[4.5, C.shop], [99, C.brick]], [...wins.flatMap(([s, w]) => ys.map(y => at(s, w, y, SASH(2, 2)))), shopBay(0.46, 2.34, [0.72, 2.8], [3.86, 4.16], 0.1), shopBay(3.14, 6.0, [0.72, 2.8])], (t, F) => {
    for (const s of [0.16, 2.6, 2.9, 6.3]) { slab(t, F.f, s, 0.03, 0.26, 0.5, 0.15, C.shop, 0); slab(t, F.f, s, 0.53, 0.19, 3.6, 0.12, C.shop, 0); } lightRow(t, F, 0.42, 2.38, 2.92, 3.62, 1, {frame: C.shop, light: C.leaf}, 0.02); lightRow(t, F, 3.1, 6.04, 2.92, 3.62, 2, {frame: C.shop, light: C.leaf}, 0.02); longBand(t, F, 0, F.len, 4.24, 4.36, 0.2, C.shop); longBand(t, F, 0, F.len, 4.36, 4.52, 0.36, C.shop);
    for (const [s, w] of wins) for (const [k, y] of ys.entries()) {
      surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.14, C.brick, 0.26); ironRail(t, F, s, w, y[0] + 0.04, 0.84, C.iron, 0.1);
      // flower boxes on the second floor's rails
      if (k === 1) for (let j = 0; j < 5; j++) { slab(t, F.f, s + (j - 2) * w * 0.2, y[0] + 0.88, 0.22, 0.2 + 0.08 * (j % 2), 0.2, C.leaf, 0.12); slab(t, F.f, s + (j - 2) * w * 0.2 + 0.05, y[0] + 0.98 + 0.08 * (j % 2), 0.09, 0.09, 0.24, C.bloom, 0.12); }
    }
    strip(t, F, 2.62, 0.4); anchors(t, F, [0.24, 2.2, 3.02, 4.72, 6.4]); crown(t, F, [2.62, F.len - 0.2]);
  });

  // ---- the corner: a shop door in the cut-off wall, the white drum over it
  const FC = line(c0, c1), fc = front('n350', FC, [[4.5, C.shop], [99, C.white]], [at(FC.L / 2, 1.0, [0.1, 2.8], DOOR(2.2))], (t, F) => {
    for (const s of [0.16, F.len - 0.16]) slab(t, F.f, s, 0.03, 0.26, 4.2, 0.12, C.shop, 0); lightRow(t, F, 0.44, F.len - 0.44, 2.94, 3.62, 1, {frame: C.shop, light: C.leaf}, 0.02);
    roundCorner(t, F, {out: 0.66, y: [4.6, 13.6], wall: C.white, frame: C.dark, windows: ys.map(y => ({y: [y[0] + 0.1, y[1]] as [number, number]})), rings: [
      {y: 3.9, h: 0.24, e: 0.12, col: C.shop}, {y: 4.14, h: 0.24, e: 0.34, col: C.shop}, {y: 4.38, h: 0.22, e: 0.62, col: C.shop}, {y: 7.2, h: 0.14, e: 0.06, col: C.white}, {y: 10.2, h: 0.14, e: 0.06, col: C.white},
      {y: 13.56, h: 0.16, e: 0.12, col: C.white}, {y: 13.72, h: 0.48, e: 0.06, col: C.white}, {y: 14.2, h: 0.45, e: 0.45, col: C.white}, {y: 14.65, h: 0.55, e: 0.66, col: C.white}],
      rails: [{y: 4.66, h: 0.84, e: 0.54, col: C.iron}, {y: 8.1, h: 0.7, e: 0.12, col: C.iron}, {y: 11.1, h: 0.7, e: 0.12, col: C.iron}]});
  });

  raiseRow(b, raw, q, [ring], {0: {depth: 9, eaves: 15.1, ridge: 17.6, run: 3}}, {walls: [C.brick], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.shop]}, [fs, fc, fq], [FS, FC, q.L0]);
}
