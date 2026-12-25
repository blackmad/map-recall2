import type {BuildingTools} from './cultural-builders';
import {disc, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2} from './hand-block-kit';
import {front, line, pair, windowKinds} from './canal-monument-row-kit';
import {at, entablature, ironRail, leafOver, quayRow, raiseRow, type RowSource} from './quay-row-kit';
import {roundCorner} from './round-corner-kit';
import {blockWord} from './block-letters';
import source from './dam-15-footprints.json';

/**
 * Dam 15 (building coverage block F, 2026-12-23): cafe Zwart, a narrow white corner building of 1855 on the Dam: 3.1 m on the Dam, a rounded corner, 7 m
 * along the side and 4.3 m on the lane behind. Measured on rectified municipal panoramas (b_20250108_1349_Track26_Sphere_00003 and
 * b_20250108_1349_Track25_Sphere_00032, January 2025). Four floors in white plaster with cut joints on the corner piers, tall windows under
 * moulded heads with a carved leaf, dark sills, two iron balconies, low attic windows, a deep moulded cornice round the corner, a black cafe front under
 * an awning. A cafe outside the five shop streets, so the street floor is static. The wall to the neighbour is a party wall.
 */
const C = {wall: 'ochre', cafe: 'blue', awn: 'greyBrick', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildDam15(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, a: P2 = [-1.39, -2.72], c0: P2 = [-2.8, 0.06], c1: P2 = [-2.44, 1.41], d: P2 = [3.38, 5.18], e: P2 = [5.67, 1.49];
  const q = quayRow(raw, c1, d), ys = [pair(4.5, 6.66), pair(7.8, 9.82), pair(11.05, 13.0)], low = pair(14.44, 15.12), sills = [4.24, 7.5, 10.78, 14.18];
  /** a white front: windows at `cols`, piers with cut joints at `piers`, the cafe front below */
  const dress = (cols: number[], w: number, piers: number[]) => (t: BuildingTools, F: FR) => {
    for (const s of piers) for (let k = 0; k < 26; k++) slab(t, F.f, s, 4.36 + k * 0.45, 0.42, 0.38, 0.06, C.wall, 0);
    for (const s of cols) {
      for (const [k, y] of ys.entries()) {
        for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.07), y[0], 0.12, y[1] - y[0] - 0.1, 0.08, C.white, 0); slab(t, F.f, s, y[1], w + 0.2, 0.12, 0.1, C.white, 0); slab(t, F.f, s, y[1] + 0.12, w - 0.1, 0.12, 0.07, C.white, 0); leafOver(t, F, s, y[1] + 0.24, C.white);
        slab(t, F.f, s, y[0] - 0.16, w + 0.36, 0.12, 0.16, C.iron, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * w * 0.44, y[0] - 0.36, 0.1, 0.2, 0.1, C.white, 0); void k;
      }
      slab(t, F.f, s, low[0] - 0.14, w + 0.3, 0.12, 0.15, C.iron, 0); slab(t, F.f, s, low[1], w + 0.2, 0.12, 0.08, C.white, 0);
    }
    longBand(t, F, 0, F.len, 10.52, 10.6, 0.09, C.white); longBand(t, F, 0, F.len, 13.92, 14.0, 0.09, C.white); entablature(t, F, [15.72, 16.36, 17.3], C.white, {proj: 0.5});
    // the cafe: a black front under a white band, an awning, and lamps
    longBand(t, F, 0, F.len, 3.66, 4.1, 0.12, C.white); longBand(t, F, 0, F.len, 3.1, 3.66, 0.2, C.cafe); blockWord(t, F, 'ZWART', F.len / 2 - 0.86, 3.2, 0.3, 0.34, 0.05, C.white, 0.2); longBand(t, F, 0.05, F.len - 0.05, 2.78, 2.9, 0.9, C.awn); longBand(t, F, 0.05, F.len - 0.05, 2.58, 2.78, 0.04, C.awn, 0.86);
  };
  const upper = (cols: number[], w: number) => cols.flatMap(s => [...ys.map(y => at(s, w, y, SASH(2, 2))), at(s, w, low, SASH(3, 1))]);

  const FD = line(a, c0), fd = front('n297', FD, [[3.66, C.cafe], [99, C.wall]], [...upper([1.5], 1.2), at(0.78, 0.86, [0.1, 2.5], DOORD(2.1)), at(2.02, 1.3, [0.7, 2.5], SASHD(2, 1))], dress([1.5], 1.2, [0.26, FD.L - 0.26]));
  const cols = [1.2, 2.92, 4.62, 6.12], fl = front('n213', q.L0, [[3.66, C.cafe], [99, C.wall]], [...upper(cols, 1.06), ...[1.2, 2.92, 6.12].map(s => at(s, 1.26, [0.7, 2.5], SASHD(2, 1))), at(4.62, 0.96, [0.1, 2.5], DOORD(2.1))], (t, F) => {
    dress(cols, 1.06, [0.24])(t, F); for (const y of [4.3, 7.5]) { slab(t, F.f, cols[1], y - 0.02, 1.5, 0.1, 0.5, C.iron, 0); ironRail(t, F, cols[1], 1.44, y + 0.1, 0.86, C.iron, 0.42); for (const sg of [-1, 1]) slab(t, F.f, cols[1] + sg * 0.72, y + 0.1, 0.04, 0.9, 0.46, C.iron, 0); }
    // the cafe's round clock on its bracket
    slab(t, F.f, 0.24, 4.98, 0.05, 0.05, 0.8, C.iron, 0); disc(t, F.f, 0.24, 4.62, 0.34, 0.1, C.iron, 0.5); disc(t, F.f, 0.24, 4.62, 0.27, 0.13, C.white, 0.5); slab(t, F.f, 0.24, 4.62, 0.03, 0.2, 0.15, C.iron, 0.5); slab(t, F.f, 0.31, 4.61, 0.14, 0.03, 0.15, C.iron, 0.5);
  });
  const FE = line(d, e), fe = front('n122', FE, [[3.66, C.cafe], [99, C.wall]], [...upper([1.16, 3.12], 1.1), at(1.16, 1.3, [0.7, 2.5], SASHD(2, 1)), at(3.12, 1.3, [0.7, 2.5], SASHD(2, 1))], dress([1.16, 3.12], 1.1, []));
  const FC = line(c0, c1), fc = front('n255', FC, [[3.66, C.cafe], [99, C.wall]], [at(FC.L / 2, 0.9, [0.1, 2.5], DOORD(2.1))], (t, F) => {
    roundCorner(t, F, {out: 0.4, y: [3.66, 15.8], facets: 5, from: 1, to: 4, wall: C.wall, frame: C.frame, windows: [...ys, low].map((y, k) => ({y, rows: k === 3 ? 1 : 2})), rings: [
      {y: 3.1, h: 0.56, e: 0.1, col: C.cafe}, {y: 3.66, h: 0.44, e: 0.1, col: C.white}, ...sills.map(y => ({y, h: 0.12, e: 0.12, col: C.iron})), {y: 10.52, h: 0.08, e: 0.07, col: C.white}, {y: 13.92, h: 0.08, e: 0.07, col: C.white},
      {y: 15.72, h: 0.16, e: 0.1, col: C.white}, {y: 15.88, h: 0.48, e: 0.05, col: C.white}, {y: 16.36, h: 0.42, e: 0.34, col: C.white}, {y: 16.78, h: 0.52, e: 0.5, col: C.white}]});
  });
  raiseRow(b, raw, q, [[a, c0, c1, d, e, [-1.17, -2.79]]], {0: {depth: 6, eaves: 17.2, ridge: 17.3, run: 1}}, {walls: [C.wall], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron]}, [fd, fc, fl, fe], [FD, FC, q.L0, FE]);
}
