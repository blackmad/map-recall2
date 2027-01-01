import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {at, entablature, fan, lightRow, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-18-footprints.json';

/**
 * Haarlemmerdijk 18 (building coverage block F, 2026-12-23): one narrow house on the north-east side, 3.9 m, a live shop on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas (b_20241211_1256_Track12, December 2024): red-brown brick, dark sashes in white frames, a white cornice with
 * dentils and a hoist beam, a cream shop front with small top lights under a climber. The rear wall is inferred.
 */
const C = {brick: 'red', cream: 'ochre', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerdijk18(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-7.76, 6.0], [-4.99, 8.71]), {L0, rings} = q, H = q.house(rings[0], 0, L0.L), cols = [1.16, 2.94], ys = [pair(4.5, 6.22), pair(7.06, 8.5)];
  const f = front('n223', H.L, [[3.5, C.cream], [99, C.brick]], [...cells(cols, 1.18, ys, SASHD(2, 3)), shopBay(0.3, 2.06, [0.08, 1.98], [2.72, 3.04], 0.08), at(2.62, 0.76, [0.1, 2.0], DOORD(1.9))], (t, F) => {
    for (const s of [0.13, 2.14, 3.1, F.len - 0.13]) slab(t, F.f, s, 0.03, 0.14, 2.56, 0.09, C.cream, 0); lightRow(t, F, 0.26, 3.04, 2.08, 2.52, 6, {frame: C.white, light: 'glass'}, 0.02); longBand(t, F, 0, F.len, 2.62, 2.7, 0.14, C.cream); longBand(t, F, 0, F.len, 3.3, 3.5, 0.22, C.cream);
    for (const s of cols) for (const y of ys) { surround(t, F, s, 1.18, y, C.white); fan(t, F, s, y[1] + 0.12, 1.3, C.brick, 0.24); } for (const s of [0.1, 2.05, F.len - 0.1]) for (const y of [6.44, 8.66]) slab(t, F.f, s, y, 0.05, 0.4, 0.07, C.iron, 0);
    // the climber over the shop: overlapping leafy tufts that hang lower at the right
    for (let k = 0; k < 22; k++) { const u = k / 21, s = 0.3 + u * 3.3, r = 0.19 + 0.05 * Math.cos(k * 1.7), y = 2.68 - (u > 0.75 ? (u - 0.75) * 3 : 0) + 0.13 * Math.sin(k * 2.3); poly(t, F.f, s, y, Array.from({length: 7}, (_, n): [number, number] => [r * (1 + 0.25 * Math.sin(k + n * 2.1)) * Math.cos(n * Math.PI / 3.5), r * (1 + 0.25 * Math.cos(k + n * 1.6)) * Math.sin(n * Math.PI / 3.5)]), 0.14 + 0.06 * (k % 3), C.leaf, 0.08); }
    entablature(t, F, [9.14, 9.46, 10.06], C.white, {proj: 0.46, dentils: 0.2}); drawHoistBeam(t, F, 2.06, 10.08, {c: C.white, reach: 1.3, out: 0.02}); slab(t, F.f, 2.06, 10.06, 0.6, 0.3, 0.5, C.white, -0.3);
  });
  raiseRow(b, raw, q, rings, {0: {depth: 8, eaves: 9.96, ridge: 11.5, run: 3}}, {walls: [C.brick], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron]}, [f], [L0]);
}
