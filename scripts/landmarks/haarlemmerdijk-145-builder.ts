import type {BuildingTools} from './cultural-builders';
import {planPrism} from './canted-bay-kit';
import {slab} from './nearbar-kit';
import {timberWindow} from './wallen-more-kit';
import type {Col} from './modern-front-kit';
import {longBand, type P2} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {at, ironRail, quayRow, raiseRow, shopBay, type RowSource} from './quay-row-kit';
import {gableFace} from './canal-gables';
import source from './haarlemmerdijk-145-footprints.json';

/**
 * Haarlemmerdijk 145 (building coverage block F, 2026-12-23): a narrow house of about 2000 on the corner of the alley, 5.8 m, with a live shop
 * on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas (b_20241211_1256_Track12, December 2024;
 * the side on Sphere_00590): a closed strip of red brick beside grey panels with french windows, orange bands round the street floor, a glass
 * rail and an open steel frame on the roof terrace; the side in red brick with two window strips and a stack of loggias. The top storey stands
 * 1.4 m back as on the side photo; 3DBAG's flat 15.8 m counts the frame. Rear walls are inferred.
 */
const C = {brick: 'red', panel: 'greyBrick', orange: 'gold', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);
/** the roof terrace, the top storey, how far that stands back */
const TERRACE = 11.32, TOP = 14.3, BACK = 1.4;

export function buildHaarlemmerdijk145(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [6.382, -3.185], [2.158, -7.188]), {L0, P, rings} = q, W = 5.82, H = q.house(rings[0], 0, W), narrow = [pair(4.42, 6.02), pair(6.94, 8.56), pair(9.48, 11.0)], wide = [pair(3.84, 5.98), pair(6.34, 8.48), pair(8.84, 10.98)];
  const f = front('n43', H.L, [[99, C.panel]], [...cells([2.98], 0.86, narrow, SASHD(1, 1)), ...cells([4.54], 1.86, wide, SASHD(2, 1)), at(1.0, 0.86, [0.22, 2.56], DOORD(2.3)), at(1.86, 0.62, [0.22, 2.56], SASHD(1, 1)), shopBay(2.58, 5.3, [0.96, 3.0], [3.06, 3.24], 0.06)], (t, F) => {
    slab(t, F.f, 1.21, 3.5, 2.42, TERRACE - 3.52, 0.08, C.brick, 0); longBand(t, F, 0, F.len, 3.28, 3.48, 0.12, C.orange); for (const s of [0.36, 2.34]) slab(t, F.f, s, 0.08, 0.16, 2.54, 0.12, C.orange, 0); slab(t, F.f, 1.35, 2.62, 2.14, 0.14, 0.12, C.orange, 0);
    for (const [y0] of wide) { ironRail(t, F, 4.54, 1.96, y0 + 0.02, 0.96, C.hard, 0.1); slab(t, F.f, 4.54, y0 + 0.98, 1.98, 0.05, 0.13, C.hard, 0); } for (const y of [3.7, 6.2, 8.7]) slab(t, F.f, 4.1, y, 3.36, 0.03, 0.04, C.iron, 0);
    longBand(t, F, 0, F.len, TERRACE - 0.08, TERRACE + 0.22, 0.1, C.hard); slab(t, F.f, 1.2, TERRACE + 0.26, 2.2, 0.72, 0.03, 'glass', -0.04); slab(t, F.f, 4.1, TERRACE + 0.26, 3.2, 0.72, 0.03, 'glass', -0.04); longBand(t, F, 0, F.len, TERRACE + 0.98, TERRACE + 1.05, 0.06, C.hard);
    // the open steel frame
    for (const s of [0.06, 2.42, F.len - 0.06]) { slab(t, F.f, s, TERRACE + 0.2, 0.08, 2.72, 0.08, C.hard, -0.06); slab(t, F.f, s, TERRACE + 2.84, 0.08, 0.08, BACK, C.hard, -BACK); } slab(t, F.f, F.len / 2, TERRACE + 2.84, F.len, 0.1, 0.1, C.hard, -0.07);
  });

  // ---- the side on the alley; `s` counts from the street
  const fr = P(W, 0), corner = rings[0].reduce((a, p) => (Math.hypot(p[0] - fr[0], p[1] - fr[1]) < Math.hypot(a[0] - fr[0], a[1] - fr[1]) ? p : a)) as P2, far: P2 = [-4.923, 0.674], LS = line(corner, far), low = [pair(4.1, 5.86), pair(6.7, 8.4), pair(9.3, 10.96)];
  const fs = front('n313', LS, [[1.7, C.panel], [99, C.brick]], [...cells([1.86, 9.34], 0.72, low, SASHD(1, 1)), ...[pair(3.36, 5.6), pair(5.9, 8.2), pair(8.5, 10.96)].map(y => at(5.7, 2.2, y, {...SASHD(1, 1), depth: 0.8, back: C.dark})), at(9.34, 0.9, [0.1, 2.5], DOORD(2.2))], (t, F) => {
    for (const s of [1.86, 9.34]) for (const [y0, y1] of [[3.1, 4.0], [5.96, 6.6], [8.5, 9.2]]) slab(t, F.f, s, y0, 0.84, y1 - y0, 0.05, C.panel, 0); for (const y of [3.36, 5.9, 8.5]) { ironRail(t, F, 5.7, 2.2, y + 0.02, 0.94, C.hard, 0.06); slab(t, F.f, 5.7, y - 0.16, 2.4, 0.14, 0.1, C.hard, 0); } for (const s of [4.52, 6.88]) slab(t, F.f, s, 3.2, 0.1, TERRACE - 3.24, 0.08, C.hard, 0);
  });
  raiseRow(b, raw, q, rings, {0: {depth: 11, eaves: TERRACE, ridge: TERRACE + 0.08, run: 1}}, {walls: [C.brick], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron]}, [f, fs], [L0, LS]);

  // ---- the top storey behind the terrace
  const U = {origin: P(0, -BACK), tangent: L0.U, n: L0.N}, side = (d: number) => W - 0.0256 * d, x0 = side(BACK), x1 = side(9.3), V = {origin: P(x0, -BACK), tangent: LS.U, n: LS.N};
  planPrism(b, U, [[-0.1, BACK - 9.3], [0, -0.3], [x0, -0.3], [x1, BACK - 9.3]], TERRACE + 0.04, TOP - TERRACE, C.brick, 9.32 - BACK); slab(b, U, x0 / 2, TOP + 0.04, x0 + 0.12, 0.12, 8.1, C.hard, -7.98);
  // its front is a wall of its own with the two windows cut in; the box starts behind it
  gableFace(b, U, [[0, TERRACE + 0.04], [x0, TERRACE + 0.04], [x0, TOP + 0.04], [0, TOP + 0.04]], 0.35, C.brick, 0, [1.5, 4.2].map(s => ({s, w: 2.2, y: [TERRACE + 0.24, TERRACE + 2.5], cols: 2, rows: 1, frame: C.dark, depth: 0.12})));
  for (const s of [0.46, 7.4]) timberWindow(b, V, s, 11.9, 0.72, 1.7, {cols: 1, rows: 1, frame: C.dark, glass: 'glass', sill: null, out: 0.02} as never);
}
