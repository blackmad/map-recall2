import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, type V2} from './canal-gables';
import {archBand, at, fan, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-49-53-footprints.json';

/**
 * Haarlemmerdijk 49 and 51-53. BAG split them, the building tiles and 3DBAG still hold one building, so one model draws both (49 alone left a hole).
 * 51-53 of 1990, measured on the same run: red brick with white panels and blue windows under a ribbed white canopy, a glass stair, a tall dark house.
 *
 * Haarlemmerdijk 49 (building coverage block F, 2026-12-23): one narrow house on the south-west side, 3.8 m, a live shop on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas (b_20241211_1256_Track12, December 2024); the shop front on 2018 to 2025: red-brown brick with
 * white stone bands, brick arches with white keys, a stepped gable with a small hoist window, a cream shop front. The rear wall is inferred.
 */
const C = {brick: 'red', cream: 'ochre', foot: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', b51: 'brick', b53: 'greyBrick', azure: 'green', grey: 'bronze'} as const satisfies Record<string, Col>;
const {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {SASH: BLUE} = windowKinds(C.azure, C.dark);

export function buildHaarlemmerdijk4953(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [4.85, -1.07], [2.09, -3.61]), {L0, P} = q, own: [number, number][] = [[-7.432, 6.06], [-4.586, 8.786], [4.849, -1.068], [1.906, -3.697]], H = q.house(own, 0, L0.L), e = H.L.L - 0.03, a = 2.02, low = [1.14, 2.76], y1 = pair(4.12, 6.0), y2 = pair(6.98, 8.02);
  const f = front('n43', H.L, [[3.48, C.cream], [99, C.brick]], [...cells(low, 0.94, [y1], SASHD(2, 3)), ...cells([a - 0.44, a + 0.44], 0.8, [y2], SASHD(2, 2)), at(0.66, 0.78, [0.1, 2.88], DOORD(1.95)), shopBay(1.38, 3.24, [0.52, 2.86], [2.98, 3.24], 0.08)], (t, F) => {
    slab(t, F.f, 2.3, 0.03, 2.0, 0.42, 0.06, C.foot, 0); for (const s of [0.13, 1.21, F.len - 0.23]) slab(t, F.f, s, 0.03, s > 3 ? 0.34 : 0.2, 2.9, 0.09, C.cream, 0); longBand(t, F, 0, F.len, 3.28, 3.36, 0.16, C.cream); longBand(t, F, 0, F.len, 3.36, 3.48, 0.3, C.cream);
    for (const s of low) { surround(t, F, s, 0.94, y1, C.white); archBand(t, F, s, 6.14, 1.0, 0.2, C.brick, 0.26, 0.09); slab(t, F.f, s, 6.32, 0.17, 0.42, 0.13, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.6, 6.16, 0.2, 0.3, 0.07, C.white, 0); }
    for (const [y, h] of [[4.24, 0.13], [6.16, 0.3]]) for (const [x0, x1] of [[0.02, 0.44], [1.86, 2.05], [3.46, F.len - 0.02]]) longBand(t, F, x0, x1, y, y + h, 0.06, C.white); longBand(t, F, 0, F.len, 6.76, 6.88, 0.1, C.white);
    for (const s of [a - 0.94, a, a + 0.94]) slab(t, F.f, s, y2[0], 0.09, y2[1] - y2[0], 0.06, C.white, 0); slab(t, F.f, a, y2[1], 1.98, 0.1, 0.07, C.white, 0);
    const steps: [number, number][] = [[1.66, 9.02], [1.34, 9.76], [0.98, 10.5], [0.64, 11.26], [0.3, 12.2]];
    const right: V2[] = [], left: V2[] = []; let y = 8.36; for (const [h, top] of steps) { right.push([a + h, y], [a + h, top]); left.push([a - h, y], [a - h, top]); y = top; }
    const g: V2[] = [[0.03, 8.16], [e, 8.16], [e, 8.36], ...right, ...left.reverse(), [0.03, 8.36]];
    gableFace(t, F.f, g, 0.35, C.brick, 0.05, [{s: a, w: 0.78, y: [9.02, 9.9], head: 'flat', cols: 1, frame: C.dark, ring: {w: 0.08, c: C.white}}]);
    let out = 0; for (const [k, [h, top]] of steps.entries()) { const inner = steps[k + 1]?.[0] ?? 0; out = h - inner; if (k === steps.length - 1) slab(t, F.f, a, top, h * 2 + 0.14, 0.1, 0.5, C.hard, -0.38); else for (const sg of [-1, 1]) slab(t, F.f, a + sg * (h - out / 2 + 0.03), top, out + 0.06, 0.09, 0.5, C.hard, -0.38); }
    for (const s of [0.18, e - 0.0]) slab(t, F.f, Math.min(s, e - 0.03), 8.36, 0.26, 0.09, 0.44, C.hard, -0.36); fan(t, F, a, 8.18, 1.6, C.brick, 0.34, 0.05); for (const s of [a - 0.72, a, a + 0.72]) slab(t, F.f, s, 8.22, 0.17, 0.4, 0.14, C.white, 0.05); slab(t, F.f, a, 8.78, 1.9, 0.12, 0.12, C.white, 0.05); for (const s of [a - 0.4, a, a + 0.4]) slab(t, F.f, s, 10.06, 0.15, 0.2, 0.09, C.white, 0.05);
    for (const s of [0.24, F.len - 0.3]) slab(t, F.f, s, 7.7, 0.05, 0.4, 0.07, C.iron, 0); drawHoistBeam(t, F, a, 10.6, {c: C.iron, reach: 1.0, out: 0.06});
  });

  // ---- 51-53
  const M = line([1.87, -3.72], [-4.93, -9.92]), X = [0, 4.74, 5.74, M.L], on = (s: number, back = 0): [number, number] => [M.A[0] + M.U[0] * s - M.N[0] * back, M.A[1] + M.U[1] * s - M.N[1] * back];
  const [M51, MS, M53] = [0, 1, 2].map(k => line(on(X[k]), on(X[k + 1]))), y51 = [pair(5.1, 6.72), pair(8.0, 9.56)], y53 = [pair(5.14, 6.72), pair(8.1, 9.66), pair(11.14, 12.7), pair(14.24, 15.86)];
  const blue = (t: BuildingTools, F: FR, s: number, w: number, y: [number, number]) => { surround(t, F, s, w, y, C.white); slab(t, F.f, s, y[0] + 0.24, w, 0.03, 0.05, C.iron, 0.02); };
  // the red house: a gate, two dressed windows, white panels, a ribbed canopy over the attic windows
  const f51 = front('n42', M51, [[3.86, C.white], [99, C.b51]], [...y51.map(y => at(2.42, 1.6, y, BLUE(2, 1))), at(0.68, 1.04, [0.06, 3.6], DOORD(2.2)), at(2.46, 1.56, [0.62, 3.6], SASHD(1, 1)), at(4.12, 0.94, [0.62, 3.6], SASHD(1, 1))], (t, F) => {
    for (const [s, w] of [[0.7, 0.58], [4.2, 0.44]]) for (const [y0, y1] of [[4.7, 7.0], [7.98, 9.44]]) slab(t, F.f, s, y0, w, y1 - y0, 0.05, C.cream, 0); for (const y of y51) blue(t, F, 2.42, 1.6, y);
    longBand(t, F, 0, F.len, 3.9, 4.22, 0.12, C.white); for (const s of [1.44, 3.44]) slab(t, F.f, s, 0.03, 0.22, 3.8, 0.1, C.white, 0); for (const [s, w] of [[2.46, 1.7], [4.12, 1.0]]) slab(t, F.f, s, 0.03, w, 0.5, 0.06, C.grey, 0); for (let k = 0; k < 8; k++) slab(t, F.f, 2.46, 1.0 + k * 0.24, k % 3 ? 0.8 : 1.0, 0.06, 0.03, C.cream, 0.02);
    slab(t, F.f, F.len / 2, 9.94, F.len, 0.46, 0.34, C.white, 0); slab(t, F.f, F.len / 2, 10.42, F.len - 0.1, 1.1, 0.04, C.slate, 0); for (let k = 0; k < 7; k++) slab(t, F.f, 0.1 + k * (F.len - 0.2) / 6, 10.4, 0.1, 1.16, 0.12, C.white, 0);
    for (let k = 0; k < 8; k++) slab(t, F.f, F.len / 2, 11.54 + k * 0.1, F.len, 0.13, 0.17, C.white, k * 0.15);
  });
  // the glass stair between the two: a pane between every two bars, in dark frames (ride note 9faef792: it was a dark wall with a grid)
  const fs = front('n42', MS, [[99, C.slate]], [at(MS.L / 2, 0.84, [0.1, 2.6], DOORD(2.2)), ...Array.from({length: 10}, (_, k) => at(MS.L / 2, MS.L - 0.18, [3.9 + k * 0.95, 4.71 + k * 0.95], SASHD(1, 1)))], (t, F) => { for (let k = 0; k <= 10; k++) slab(t, F.f, F.len / 2, 3.78 + k * 0.95, F.len, 0.1, 0.09, C.grey, 0); for (const s of [0.05, F.len - 0.05]) slab(t, F.f, s, 3.78, 0.06, 9.6, 0.11, C.grey, 0); });
  // the tall dark house over its shop
  const f53 = front('n42', M53, [[3.86, C.white], [99, C.b53]], [...y53.map(y => at(1.92, 1.46, y, BLUE(2, 1))), shopBay(0.36, 3.2, [0.66, 2.92], [3.02, 3.68], 0.08)], (t, F) => {
    for (const y of y53) blue(t, F, 1.92, 1.46, y); longBand(t, F, 0, F.len, 3.86, 4.2, 0.08, C.white); for (const s of [0.16, F.len - 0.14]) slab(t, F.f, s, 0.03, 0.24, 3.8, 0.09, C.white, 0); longBand(t, F, 0.3, F.len - 0.28, 0.03, 0.58, 0.06, C.grey); longBand(t, F, 0.3, F.len - 0.28, 2.98, 3.74, 0.05, C.iron); longBand(t, F, 0, F.len, 16.56, 16.66, 0.08, C.hard);
  });
  const house = (k: number, back: number) => [on(X[k]), on(X[k + 1]), on(X[k + 1], back), on(X[k], back)], rings = [own, house(0, 9.2), house(1, 9.2), house(2, 9.2)];
  raiseRow(b, raw, q, rings, {0: {depth: 9, eaves: 8.16, ridge: 10.5, across: true, acrossOnFront: true, rear: 5.6, steps: [gableSeat(P(0, 0), P(L0.L, 0), 8.16)]}, 1: {depth: 9.2, eaves: 11.5, ridge: 13.4, run: 2.6}, 2: {depth: 9.2, eaves: 13.4, ridge: 14.2, run: 2}, 3: {depth: 9.2, eaves: 16.5, ridge: 16.55, run: 1}}, {walls: [C.brick, C.b51, C.slate, C.b53], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.iron, C.iron]}, [f, f51, fs, f53], [L0, M51, MS, M53]);
}
