import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {timberWindow} from './wallen-more-kit';
import type {Col} from './modern-front-kit';
import {longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {at, entablature, ironRail, quayRow, raiseRow, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-139-footprints.json';

/**
 * Haarlemmerdijk 139 (building coverage block F, 2026-12-23): a dark grey brick house of the 1980s on the south-west side, 5.7 m. Measured on
 * rectified municipal panoramas (b_20241211_1256_Track12, December 2024): three window columns, french windows over cream panels, a thin
 * white band, a deep white cornice, on the street two doors and a shuttered middle. The storey behind the cornice is not in the photos; its
 * height and set-back come from 3DBAG and its windows are inferred. The climbing plants on both sides are left out.
 */
const C = {brick: 'greyBrick', cream: 'ochre', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerdijk139(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [9.566, -4.917], [5.344, -8.699]), {L0, P, rings} = q, W = 5.67, H = q.house(rings[0], 0, W), cols = [1.32, 3.02, 4.71], french = pair(3.86, 5.96), upper = [pair(7.02, 8.66), pair(9.72, 11.2)];
  const f = front('n43', H.L, [[99, C.brick]], [...cells(cols, 1.2, upper, SASH(1, 2)), ...cells(cols, 1.2, [french], SASHD(1, 1)), at(cols[0] - 0.14, 0.94, [0.2, 2.92], DOORD(2.2)), at(cols[1], 1.2, [0.2, 2.92], SASHD(6, 10)), at(cols[2] + 0.14, 0.94, [0.2, 2.92], DOORD(2.2))], (t, F) => {
    for (const s of cols) { slab(t, F.f, s, 3.02, 1.2, 0.66, 0.05, C.cream, 0); slab(t, F.f, s, 3.74, 1.3, 0.1, 0.12, C.hard, 0); ironRail(t, F, s, 1.24, 3.9, 0.96, C.iron, 0.1); for (const y of upper) { slab(t, F.f, s, y[1] + 0.02, 1.32, 0.14, 0.09, C.white, 0); slab(t, F.f, s, y[0] - 0.11, 1.32, 0.1, 0.12, C.white, 0); } }
    for (const s of [cols[0] + 0.5, cols[2] - 0.5]) slab(t, F.f, s, 0.2, 0.22, 2.7, 0.04, C.hard, 0); longBand(t, F, 0, F.len, 6.1, 6.22, 0.09, C.white); slab(t, F.f, 0.34, 4.4, 0.09, 7.1, 0.1, C.white, 0); entablature(t, F, [11.46, 11.96, 12.5], C.white, {proj: 0.5});
  });
  raiseRow(b, raw, q, rings, {0: {depth: 9.2, eaves: 12.4, ridge: 12.48, run: 1, rear: 4.3}}, {walls: [C.brick], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.hard]}, [f], [L0]);
  // the set-back storey
  const D = {origin: P(0, 0), tangent: L0.U, n: L0.N}, U = {...D, origin: P(0, -1.6)}, R = {origin: P(W + 0.1, -9.0), tangent: [-L0.U[0], -L0.U[1]] as [number, number], n: [-L0.N[0], -L0.N[1]] as [number, number]};
  slab(b, D, W / 2 + 0.02, 12.42, W - 0.06, 3.68, 7.4, C.slate, -9.0); slab(b, D, W / 2, 16.1, W, 0.14, 7.6, C.hard, -9.1);
  for (const s of cols) { timberWindow(b, U, s, 13.1, 1.3, 2.4, {cols: 1, rows: 1, frame: C.frame, glass: 'glass', sill: null, out: 0.02} as never); timberWindow(b, R, s, 13.4, 1.2, 1.7, {cols: 2, rows: 1, frame: C.frame, glass: 'glass', sill: null, out: 0.02} as never); }
}
