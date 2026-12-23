import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {timberWindow} from './wallen-more-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {at, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-164-168-footprints.json';

/**
 * Haarlemmerdijk 164-168 (building coverage block F, 2026-12-23): one BAG building of the 1980s on the north-east side, 28.5 m, with live
 * shops on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (b_20241211_1256_Track12, December 2024); the set-back storeys are brought to their own distance and checked against 3DBAG. From the left:
 *  - 168: cream plaster over a glazed shop, a hollow behind black mesh, a blue awning, a roof terrace with a leaning steel frame;
 *  - an open passage 5 m wide to the court behind, between two blue-green columns, under a floor with a wide window;
 *  - 164: brown brick with six window columns in stone frames and three slotted stone boxes in the parapet, over one long grocery front.
 * The upper block behind the terrace is drawn as a plain box with the windows the photo shows. Rear walls are inferred.
 */
const C = {brick: 'red', plaster: 'ochre', teal: 'green', awning: 'blue', sign: 'gold', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {DOOR: DOORW} = windowKinds(C.frame, C.dark);

export function buildHaarlemmerdijk164168(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-14.315, -1.401], [6.43, 18.16]), {L0, P, settle} = q;
  /** the cream part, the passage, the brick part, metres from the left; how deep the houses go, where the upper block starts */
  const X = [0, 10.2, 15.6, 28.5], DEEP = 12.2, BACK = 2.4, TERRACE = 8.3, ROOF = 13.5;
  const rings: P2[][] = [
    [P(0, 0), P(X[1], 0), P(X[1], -DEEP), P(5.2, -DEEP), P(5.07, -25.5), P(0.81, -25.5), P(0.9, -17.5), P(0, -17.5)],
    [P(X[2], 0), P(X[3], 0), P(X[3], -25.95), P(X[2], -25.85)],
  ].map(r => settle(r) as P2[]);

  // ---- 168
  const H168 = q.house(rings[0], X[0], X[1]);
  const f168 = front('n223', H168.L, [[99, C.plaster]], [at(2.96, 4.0, [5.5, 7.15], SASH(4, 1)), at(6.6, 2.3, [6.2, 7.2], {...SASHD(1, 1), depth: 0.6, back: C.dark}), at(6.85, 1.6, [3.42, 5.92], {...SASHD(5, 6), back: C.dark}), at(9.0, 1.96, [4.3, 7.15], {...SASHD(1, 1), depth: 0.9, back: C.dark}),
    shopBay(1.72, 5.04, [0.3, 3.0], [3.12, 3.62], 0.06), at(6.1, 1.06, [0.1, 3.0], DOORD(2.4)), at(7.24, 0.9, [0.3, 3.0], SASHD(1, 1)), at(8.94, 1.9, [0.3, 3.0], SASHD(3, 1))], (t, F) => {
    // awning, cash machine, the sign over the door
    for (let k = 0; k < 4; k++) slab(t, F.f, 2.86, 4.3 - k * 0.2, 5.3, 0.22, 0.24 + k * 0.26, C.awning, 0); slab(t, F.f, 1.24, 0.1, 0.68, 2.9, 0.07, C.iron, 0); slab(t, F.f, 1.24, 0.34, 0.6, 0.6, 0.12, C.sign, 0); slab(t, F.f, 1.24, 1.0, 0.6, 0.86, 0.12, C.awning, 0); slab(t, F.f, 1.24, 1.16, 0.36, 0.44, 0.16, C.dark, 0); slab(t, F.f, 1.24, 1.92, 0.62, 0.18, 0.2, C.white, 0);
    slab(t, F.f, 6.54, 2.44, 0.9, 0.78, 0.2, C.awning, 0); slab(t, F.f, 6.54, 2.92, 0.36, 0.2, 0.24, C.sign, 0); slab(t, F.f, 2.96, 5.36, 4.16, 0.1, 0.09, C.white, 0); for (const s of [0.84, 2.94, 5.06]) slab(t, F.f, s, 4.6, 0.04, 0.74, 0.04, C.hard, 0);
    slab(t, F.f, 9.0, 3.06, 2.1, 1.14, 0.34, C.plaster, 0); slab(t, F.f, 9.0, 4.2, 2.06, 0.06, 0.38, C.hard, 0); for (const y of [4.46, 4.76]) slab(t, F.f, 9.0, y, 2.0, 0.03, 0.03, C.iron, 0.3); slab(t, F.f, 9.95, 0.03, 0.42, 4.5, 0.24, C.teal, 0);
    longBand(t, F, 0, F.len, TERRACE - 0.04, TERRACE + 0.1, 0.1, C.white);
    // the steel frame on the terrace: leaning posts and rails
    const bar = (x0: number, y0: number, x1: number, y1: number, w: number) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2; const pts: P2[] = [[x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny], [x0 + nx, y0 + ny]]; poly(t, F.f, 0, 0, pts, w, C.iron, -0.7); };
    bar(5.2, 8.2, 8.5, 11.9, 0.13); bar(5.1, 11.5, 7.9, 11.2, 0.09); bar(5.1, 10.6, 8.1, 10.3, 0.07); bar(5.1, 9.6, 8.2, 9.3, 0.07); bar(5.55, 8.2, 5.7, 11.5, 0.07); bar(7.6, 11.2, 8.4, 8.2, 0.07);
    for (let k = 0; k < 5; k++) slab(t, F.f, 0.3 + k * 1.2, TERRACE + 0.08, 0.04, 0.34, 0.04, C.iron, -0.1); slab(t, F.f, 2.7, TERRACE + 0.4, 4.9, 0.04, 0.04, C.iron, -0.1);
  });

  // ---- 164
  const H164 = q.house(rings[1], X[2], X[3]), hi = [1.42, 3.4, 5.7, 7.74, 9.98, 12.05], lo = [1.4, 3.38, 5.56, 7.72, 9.9, 12.04];
  const f164 = front('n223', H164.L, [[3.72, C.hard], [99, C.brick]], [...cells(hi, 1.2, [pair(7.8, 9.34)], SASH(2, 1)), ...cells(lo, 1.2, [pair(4.0, 6.54)], SASH(2, 3)), shopBay(0.62, 4.3, [0.3, 2.9], [3.0, 3.4], 0.06), shopBay(4.96, 8.5, [0.56, 2.9], [3.0, 3.4], 0.06), shopBay(9.16, 11.76, [0.56, 2.9], [3.0, 3.4], 0.06), at(12.36, 0.78, [0.1, 2.9], DOORW(2.2))], (t, F) => {
    for (const s of hi) { surround(t, F, s, 1.2, [7.8, 9.34], C.white); slab(t, F.f, s, 7.98, 1.2, 0.03, 0.05, C.iron, 0.02); }
    for (const s of lo) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.7, 3.96, 0.18, 2.62, 0.09, C.hard, 0); slab(t, F.f, s, 6.58, 1.58, 0.2, 0.09, C.hard, 0); slab(t, F.f, s, 3.82, 1.62, 0.12, 0.14, C.hard, 0); }
    for (const s of [0.28, 4.62, 8.82]) slab(t, F.f, s, 0.03, 0.44, 3.3, 0.1, C.hard, 0); longBand(t, F, 0.05, F.len - 0.05, 3.46, 3.54, 0.62, C.iron); longBand(t, F, 0, F.len, 3.54, 3.76, 0.44, C.hard); slab(t, F.f, 0.12, 3.8, 0.09, 7.0, 0.1, C.iron, 0);
    // three slotted stone boxes in the parapet
    for (const m of [2.4, 6.74, 11.02]) { slab(t, F.f, m, 10.62, 3.6, 0.12, 0.16, C.hard, 0); slab(t, F.f, m, 10.74, 3.44, 0.64, 0.05, C.iron, 0); slab(t, F.f, m, 11.38, 3.6, 0.2, 0.3, C.hard, 0); for (let k = 0; k < 10; k++) slab(t, F.f, m - 1.7 + k * 3.4 / 9, 10.72, 0.13, 0.68, 0.14, C.hard, 0); }
  });

  raiseRow(b, raw, q, rings, {0: {depth: DEEP, eaves: TERRACE, ridge: TERRACE + 0.08, run: 1, rear: 4}, 1: {depth: 12.7, eaves: 11.2, ridge: 11.28, run: 1, rear: 4.5}}, {walls: [C.plaster, C.brick], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.white]}, [f168, f164], [L0]);

  // ---- the floor over the passage and the block behind the terrace
  const D: FR = {f: {origin: L0.A, tangent: L0.U, n: L0.N}, len: X[3]} as FR, bridge = (X[1] + X[2]) / 2, wide = X[2] - X[1];
  slab(b, D.f, bridge, 4.56, wide, TERRACE - 4.5, DEEP, C.plaster, -DEEP); longBand(b, D, X[1], X[2], TERRACE - 0.04, TERRACE + 0.1, 0.1, C.white); timberWindow(b, D.f, 12.86, 5.46, 3.6, 1.6, {cols: 4, rows: 1, frame: C.frame, glass: 'glass', sill: null, out: 0.02} as never);
  for (const [s, d] of [[X[1] + 0.2, 0.24], [X[2] - 0.22, 0.24]]) slab(b, D.f, s, 0.03, 0.34, 4.53, 0.4, C.teal, d - 0.46); for (const d of [-4.4, -8.4]) slab(b, D.f, bridge, 0.03, 0.34, 4.53, 0.34, C.iron, d);
  slab(b, D.f, X[2] / 2, TERRACE + 0.02, X[2] - 0.04, ROOF - TERRACE, DEEP - BACK - 0.01, C.plaster, -DEEP); slab(b, D.f, X[2] / 2, ROOF, X[2] + 0.1, 0.14, DEEP - BACK + 0.1, C.white, -DEEP - 0.04);
  const U = {...D.f, origin: P(0, -BACK - 0.01)}, win = (f: typeof D.f, s: number, y: number, w: number, h: number, cols = 1) => timberWindow(b, f, s, y, w, h, {cols, rows: 1, frame: C.frame, glass: 'glass', sill: null, out: 0.02} as never);
  for (const s of [0.7, 14.9]) for (const y of [11.6, 12.6]) win(U, s, y, 0.6, 0.5); for (const s of [5.3, 10.3]) win(U, s, 11.4, 0.8, 1.8); for (const s of [2.6, 7.8, 12.8]) win(U, s, 8.6, 2.2, 2.1, 3);
  const RL = line(P(X[2], -DEEP), P(0, -DEEP)), R = {origin: RL.A, tangent: RL.U, n: RL.N} as typeof D.f; for (const s of [1.4, 4.0, 7.8, 10.6, 13.6]) for (const y of [8.8, 11.4]) win(R, s, y, 1.4, 1.4, 2); win(R, 2.7, 5.5, 3.4, 1.6, 4);
}
