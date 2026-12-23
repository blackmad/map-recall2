import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableSeat, scrollNeckGable} from './canal-gables';
import {at, fan, quayRow, raiseRow, shellArch, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-57-59-footprints.json';

/**
 * Haarlemmerstraat 57-59 (building coverage block F, 2026-12-23): one house on the south-west side, 5.5 m, with a live shop on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas (TMX7316010203-002361_pano_0002, December 2021; the shop front on 2021-09 and 2024). Dark brown
 * neck gable of the early 18th century with a broad neck between carved stone wings, a shell in its round crown and a small carved shell between the
 * floors, windows with small panes, a cream shop front with a door between two show windows. The rear wall is inferred.
 */
const C = {brick: 'pink', carved: 'sandstone', cream: 'ochre', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerstraat5759(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [6.371, -6.773], [2.37, -10.59]), {L0, P, rings} = q, H = q.house(rings[0], 0, L0.L), a = 2.76;
  const wins: [number, number, [number, number], number, number][] = [[1.06, 0.88, pair(3.78, 5.66), 2, 3], [a, 1.36, pair(3.78, 5.66), 3, 3], [4.56, 0.88, pair(3.78, 5.66), 2, 3], [1.06, 0.84, pair(7.24, 8.42), 2, 2], [a, 1.3, pair(7.04, 8.42), 2, 2], [4.56, 0.84, pair(7.24, 8.42), 2, 2]];
  const f = front('n44', H.L, [[3.2, C.cream], [99, C.brick]], [...wins.map(([s, w, y, c, r]) => at(s, w, y, SASH(c, r))), shopBay(0.26, 1.98, [0.44, 2.92], [3.0, 3.26], 0.1), at(2.62, 0.84, [0.1, 2.92], DOORD(2.2)), shopBay(3.26, 5.26, [0.44, 2.92])], (t, F) => {
    for (const s of [0.13, 2.09, 3.15, F.len - 0.13]) { slab(t, F.f, s, 0.03, 0.2, 0.44, 0.12, C.cream, 0); slab(t, F.f, s, 0.47, 0.15, 2.5, 0.09, C.cream, 0); } for (const [s, w] of [[1.12, 1.76], [4.26, 2.04]]) slab(t, F.f, s, 0.32, w, 0.1, 0.13, C.cream, 0);
    longBand(t, F, 0, F.len, 3.26, 3.34, 0.14, C.cream); longBand(t, F, 0, F.len, 3.34, 3.46, 0.28, C.cream);
    for (const [s, w, y] of wins) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.12, C.brick, 0.22); if (y[0] < 5) for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.13), y[0] + 0.2, 0.06, 0.16, 0.09, C.iron, 0); }
    shellArch(t, F, a, 6.12, 0.36, {field: C.carved, rib: C.carved});
    scrollNeckGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: a, neckHalf: 1.26, shoulderY: 9.02, clawTopY: 11.7, corniceY: 11.98, corniceH: 0.34, corniceHalf: 1.52, apexY: 12.94, thick: 0.4, crown: 'segment'}, {brick: C.brick, stone: C.carved, frame: C.frame, footY: 8.7, scroll: 0.36, wingTop: 0.26, lights: [{s: a, w: 0.8, y: [9.3, 10.16], cols: 2, frame: C.frame, depth: 0.05, ring: {w: 0.09, c: C.white}, sill: C.white}]});
    for (const s of [0.74, F.len - 0.74]) slab(t, F.f, s, 8.94, 1.42, 0.1, 0.5, C.hard, -0.36); shellArch(t, F, a, 12.34, 0.46, {field: C.carved, rib: C.white}, 0.12); drawHoistBeam(t, F, a, 11.3, {c: C.hard, reach: 1.2, out: 0.08});
  });
  raiseRow(b, raw, q, rings, {0: {depth: 9, eaves: 8.7, ridge: 11.9, across: true, acrossOnFront: true, steps: [gableSeat(P(0, 0), P(L0.L, 0), 8.7)]}}, {walls: [C.brick], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron]}, [f], [L0]);
}
