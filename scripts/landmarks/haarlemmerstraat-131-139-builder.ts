import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {at, fan, entablature, ironRail, lightRow, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-131-139-footprints.json';

/**
 * Haarlemmerstraat 131-139 (building coverage block F, 2026-12-23): one tall narrow warehouse on the south-west side, 6 m, with a live shop on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas (TMX7316010203-002037_pano_0001, March 2021; b_20241211_1256_Track12, December 2024). Brown brick,
 * four floors of two wide windows with rails under shallow arches, a deep white cornice on three brackets with two hoist beams over it, a red-brown wooden
 * shop front with five stained top lights on a black foot. The rear wall is inferred.
 */
const C = {brick: 'red', wood: 'bronze', foot: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerstraat131139(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [6.795, -0.796], [2.294, -4.857]), {L0, rings} = q, H = q.house(rings[0], 0, L0.L), cols = [1.74, 4.26], ys = [pair(4.56, 6.44), pair(7.18, 8.7), pair(9.44, 10.84), pair(11.42, 12.3)];
  const f = front('n42', H.L, [[3.98, C.wood], [99, C.brick]], [...ys.flatMap((y, k) => cells(cols, 1.44, [y], SASH(3, k === 3 ? 1 : k ? 2 : 3))), shopBay(0.42, 3.5, [0.52, 2.6], [3.56, 3.84], 0.08), at(4.18, 0.8, [0.1, 2.6], DOORD(2.1)), at(5.2, 0.86, [0.1, 2.6], DOORD(2.3))], (t, F) => {
    lightRow(t, F, 0.8, 4.9, 2.84, 3.46, 5, {frame: C.wood, light: 'glass'}, 0.02); longBand(t, F, 0, F.len, 2.66, 2.78, 0.12, C.wood); longBand(t, F, 0, F.len, 3.9, 4.02, 0.22, C.wood); slab(t, F.f, 1.96, 0.03, 3.3, 0.42, 0.06, C.foot, 0); for (const s of [0.17, F.len - 0.17]) slab(t, F.f, s, 0.03, 0.3, 2.6, 0.07, C.foot, 0); for (const s of [3.62, 4.7]) slab(t, F.f, s, 0.03, 0.1, 2.6, 0.08, C.wood, 0);
    for (const s of cols) for (const [k, y] of ys.entries()) { surround(t, F, s, 1.44, y, C.white); if (k < 3) fan(t, F, s, y[1] + 0.12, 1.6, C.brick, 0.26); ironRail(t, F, s, 1.4, y[0] + (k === 3 ? 0.28 : 0.06), k === 3 ? 0.14 : 0.2, C.iron, 0.05); }
    entablature(t, F, [12.56, 13.24, 14.0], C.white, {proj: 0.72}); for (const s of [0.24, F.len / 2, F.len - 0.24]) { slab(t, F.f, s, 12.54, 0.2, 0.36, 0.2, C.white, 0); slab(t, F.f, s, 12.9, 0.2, 0.36, 0.36, C.white, 0); slab(t, F.f, s, 13.22, 0.24, 0.2, 0.5, C.white, 0); } for (const s of [1.6, 4.46]) drawHoistBeam(t, F, s, 14.02, {c: C.white, reach: 1.1, out: 0.02});
  });
  raiseRow(b, raw, q, rings, {0: {depth: 17, eaves: 13.9, ridge: 15.6, run: 4}}, {walls: [C.brick], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.wood]}, [f], [L0]);
}
