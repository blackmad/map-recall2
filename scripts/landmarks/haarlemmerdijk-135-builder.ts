import type {BuildingTools} from './cultural-builders';
import {disc, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {at, entablature, fan, ironRail, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-135-footprints.json';

/**
 * Haarlemmerdijk 135 (building coverage block F, 2026-12-22): a black brick house of four floors on the south-west side, 6.2 m, between two
 * houses with models of their own; live shop (David's yes of 22 December 2026). Measured on b_20241211_1256_Track12_Sphere_00597 (December
 * 2024, 6.1 m away): white window frames with dark sashes, round anchor plates, a deep white cornice with dentils and a hoist beam, a white
 * framed shop window between two porches. The climbing plants at the porches are left out. Rear walls are inferred.
 */
const C = {black: 'greyBrick', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerdijk135(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [9.159, -9.842], [4.705, -14.124]), {L0, rings} = q;
  const H = q.house(rings[0], 0, L0.L), cols = [1.22, 3.07, 4.93], ys = [pair(3.9, 5.88), pair(6.76, 8.7), pair(9.46, 10.88)];
  const f = front('n43', H.L, [[3.62, C.iron], [99, C.black]], [...ys.flatMap((y, k) => cells(cols, 1.16, [y], SASHD(2, k === 2 ? 2 : 3))), shopBay(1.62, 4.36, [0.78, 2.86], [3.12, 3.4]), at(0.95, 0.84, [0.1, 2.86], DOORD(2.2)), at(5.12, 0.84, [0.1, 2.86], DOORD(2.2))], (t, F) => {
    // the white frame of the shop window, the black fascia
    for (const s of [1.56, 4.42]) slab(t, F.f, s, 0.72, 0.1, 2.24, 0.13, C.white, 0); slab(t, F.f, 2.99, 2.88, 2.96, 0.12, 0.13, C.white, 0); slab(t, F.f, 2.99, 0.66, 2.96, 0.1, 0.18, C.white, 0); slab(t, F.f, 2.99, 0.03, 2.9, 0.5, 0.07, C.hard, 0);
    longBand(t, F, 0, F.len, 3.44, 3.52, 0.12, C.iron); longBand(t, F, 0, F.len, 3.52, 3.64, 0.26, C.iron); for (const s of [0.2, F.len - 0.2]) slab(t, F.f, s, 0.03, 0.28, 3.4, 0.08, C.iron, 0);
    for (const s of cols) for (const y of ys) { surround(t, F, s, 1.16, y, C.white); fan(t, F, s, y[1] + 0.12, 1.3, C.black, 0.22); } ironRail(t, F, cols[1], 1.2, ys[2][0] + 0.04, 0.9, C.iron, 0.13);
    for (const y of [6.28, 9.14, 11.26]) for (const s of [0.22, 2.12, 4.0, 5.9]) disc(t, F.f, s, y, 0.1, 0.06, C.iron, 0);
    entablature(t, F, [11.6, 12.02, 12.66], C.white, {proj: 0.72, dentils: 0.16}); for (const s of [0.22, F.len - 0.22]) { slab(t, F.f, s, 11.5, 0.26, 0.42, 0.18, C.white, 0); slab(t, F.f, s, 11.92, 0.26, 0.5, 0.42, C.white, 0); }
    drawHoistBeam(t, F, 3.0, 12.72, {c: C.white, reach: 1.1, out: 0.06});
  });
  raiseRow(b, raw, q, rings, {0: {depth: 9, eaves: 12.6, ridge: 14.6, run: 3.4, rear: 6}}, {walls: [C.black], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron]}, [f], [L0]);
}
