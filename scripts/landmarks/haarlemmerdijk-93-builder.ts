import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {at, entablature, fan, lightRow, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-93-footprints.json';

/**
 * Haarlemmerdijk 93 (building coverage block F, 2026-12-23): corner house on the south-west side, 6.4 m, a live shop on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas (b_20241211_1256_Track12, December 2024); the side on TMX7316010203-002037_pano_0001_000304, March 2021:
 * black-painted brick, white windows with small panes, a deep cream cornice, a cream shop front with two house doors. The tall front part is only
 * 2 m deep on the alley; its grey side has a gable with one small window, and the lower part behind it three rows of old windows.
 */
const C = {black: 'pink', side: 'greyBrick', cream: 'ochre', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerdijk93(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [5.5, -0.69], [0.69, -4.84]), {L0, rings} = q, H = q.house(rings[0], 0, L0.L), cols = [1.24, 2.88, 4.98], ys = [pair(5.14, 7.56), pair(8.5, 10.44)];
  const f = front('n41', H.L, [[4.28, C.cream], [99, C.black]], [...cells([cols[0], cols[2]], 1.18, ys, SASHD(2, 4)), at(cols[1], 1.18, ys[0], SASHD(3, 4)), at(cols[1], 1.18, ys[1], SASH(2, 2)), at(1.02, 0.84, [0.1, 2.68], DOORD(2.3)), at(2.06, 0.7, [0.1, 2.68], DOORD(2.3)), shopBay(2.82, 5.92, [0.36, 2.68], [3.9, 4.2], 0.1)], (t, F) => {
    lightRow(t, F, 0.56, 1.46, 2.8, 3.5, 1, {frame: C.cream, light: 'glass'}, 0.02); lightRow(t, F, 1.7, 2.42, 2.8, 3.5, 1, {frame: C.cream, light: 'glass'}, 0.02); lightRow(t, F, 2.8, 5.96, 2.8, 3.5, 3, {frame: C.cream, light: 'glass'}, 0.02);
    for (const s of [0.26, 1.57, 2.6, 6.12]) { slab(t, F.f, s, 0.03, 0.3, 0.4, 0.13, C.hard, 0); slab(t, F.f, s, 0.43, 0.24, 3.1, 0.1, C.cream, 0); slab(t, F.f, s, 2.66, 0.3, 0.14, 0.14, C.cream, 0); } slab(t, F.f, 3.2, 3.62, 6.2, 0.2, 0.42, C.iron, 0); longBand(t, F, 0, F.len, 4.28, 4.4, 0.16, C.cream); longBand(t, F, 0, F.len, 4.4, 4.54, 0.34, C.cream);
    for (const s of cols) for (const y of ys) { surround(t, F, s, 1.18, y, C.white); fan(t, F, s, y[1] + 0.12, 1.32, C.black, 0.22); } slab(t, F.f, cols[1], 8.92, 1.18, 0.05, 0.05, C.iron, 0.03); for (const s of [0.36, 2.06, 4.0, 6.1]) for (const y of [7.9, 10.6]) slab(t, F.f, s, y, 0.05, 0.4, 0.07, C.iron, 0);
    entablature(t, F, [11.16, 11.9, 12.62], C.cream, {proj: 0.56});
  });
  // the side on the alley, seen from the back to the corner of the street
  const LS = line([-5.0, 10.87], [5.5, -0.69]), up = (s: number, y: [number, number], w = 0.8) => at(s, w, y, SASH(2, 3)), low = (s: number) => at(s, 0.7, [1.02, 1.94], SASHD(2, 1)), side = [up(6.1, [3.24, 4.8]), up(8.44, [3.24, 4.8]), up(6.1, [5.84, 7.28]), up(8.44, [5.84, 7.28]), low(5.6), low(7.6), low(9.8), at(14.5, 0.52, [11.5, 12.2], SASH(2, 1))];
  const fs = front('n133', LS, [[99, C.side]], side, (t, F) => { for (const w of side) surround(t, F, w.s, w.w, w.y, C.white); for (const s of [4.7, 7.3, 10.4, 11.9]) for (const y of [5.0, 7.5]) slab(t, F.f, s, y, 0.05, 0.4, 0.07, C.iron, 0); slab(t, F.f, 10.0, 2.36, 1.9, 0.6, 0.3, C.hard, 0); longBand(t, F, 0.1, 13.3, 8.44, 8.6, 0.14, C.white); });
  raiseRow(b, raw, q, rings, {0: {depth: 2.05, eaves: 12.5, ridge: 13.7, rear: 8.7}}, {walls: [C.side], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron]}, [f, fs], [L0, LS]);
}
