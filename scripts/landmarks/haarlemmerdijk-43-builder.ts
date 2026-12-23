import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {archBand, at, quayRow, raiseRow, ribbon, shopBay, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-43-footprints.json';

/**
 * Haarlemmerdijk 43 (building coverage block F, 2026-12-23): Art Nouveau shop house on the south-west side, 4 m, a live shop on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas (b_20241211_1256_Track12, December 2024): yellow brick between dark stone, orange window frames under
 * curved heads, green tile panels with flowers between the floors, a wavy parapet between two dark horns, and an orange shop front with curling bars
 * under a dark stone arch. The rear wall is inferred.
 */
const C = {brick: 'bronze', stone: 'greyBrick', orange: 'gold', tile: 'green', flower: 'ochre', shop: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.orange, C.dark);

export function buildHaarlemmerdijk43(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [7.71, -5.88], [4.72, -8.62]), {L0, rings} = q, H = q.house(rings[0], 0, L0.L), cols: [number, number][] = [[1.08, 1.1], [2.95, 1.34]], ys = [pair(4.98, 6.98), pair(7.94, 9.96), pair(11.24, 13.2)];
  const f = front('n43', H.L, [[4.5, C.shop], [99, C.brick]], [...cols.flatMap(([s, w]) => ys.map(y => at(s, w, y, SASH(1, 1)))), at(0.84, 0.84, [0.1, 2.62], DOOR(2.0)), shopBay(1.44, 3.62, [0.5, 2.5], [3.76, 4.06], 0.1)], (t, F) => {
    // the shop: a dark stone arch, orange posts, a rail and whiplash bars before the top light
    const arc = (r: number, y: number, h: number): V2[] => Array.from({length: 11}, (_, k): V2 => [F.len / 2 + r * Math.cos(k * Math.PI / 10), y + h * Math.sin(k * Math.PI / 10)]);
    ribbon(t, F, arc(1.74, 2.5, 1.12).slice().reverse(), 0.2, 0.16, C.stone, 0); for (const s of [0.16, F.len - 0.16]) { slab(t, F.f, s, 0.03, 0.26, 2.5, 0.16, C.stone, 0); slab(t, F.f, s, 0.03, 0.32, 0.5, 0.2, C.stone, 0); }
    slab(t, F.f, 2.0, 2.72, 2.9, 0.62, 0.04, C.dark, 0); for (const s of [1.36, 3.7]) slab(t, F.f, s, 0.4, 0.08, 2.9, 0.1, C.orange, 0); longBand(t, F, 0.42, 3.74, 2.6, 2.7, 0.12, C.orange); longBand(t, F, 0.6, 3.5, 3.34, 3.42, 0.1, C.orange); longBand(t, F, 1.4, 3.66, 0.4, 0.48, 0.12, C.orange); slab(t, F.f, 0.41, 0.1, 0.08, 2.5, 0.08, C.orange, 0);
    for (const [s0, sg] of [[1.5, 1], [3.56, -1]] as const) ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [s0 + sg * k * 0.115, 2.74 + 0.5 * Math.sin(k * Math.PI / 8) * (k > 5 ? 0.7 : 1)]), 0.05, 0.07, C.orange, 0.04); for (const s of [0.9, 2.53]) slab(t, F.f, s, 2.7, 0.05, 0.64, 0.07, C.orange, 0.04);
    slab(t, F.f, F.len / 2, 3.68, 3.0, 0.42, 0.09, C.white, 0); for (let k = 0; k < 9; k++) poly(t, F.f, 0.92 + k * 0.28, 4.22, [[-0.13, 0.18], [0, 0], [0.13, 0.18]], 0.05, C.stone, 0); longBand(t, F, 0, F.len, 4.44, 4.58, 0.14, C.stone); for (const s of [0.24, F.len - 0.24]) slab(t, F.f, s, 4.58, 0.3, 0.2, 0.14, C.stone, 0);
    for (const [s, w] of cols) {
      longBand(t, F, s - w / 2 - 0.1, s + w / 2 + 0.1, 4.76, 4.86, 0.12, C.stone);
      for (const [k, y] of ys.entries()) {
        // the frame: orange posts and a curved rail, three lights over it on the upper floors
        for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.03), y[0], 0.08, y[1] - y[0], 0.06, C.orange, 0); slab(t, F.f, s, y[0] - 0.08, w + 0.14, 0.08, 0.1, C.orange, 0); slab(t, F.f, s, y[1], w + 0.14, 0.07, 0.06, C.orange, 0);
        const rail = y[1] - (k ? 0.78 : 0.62); archBand(t, F, s, rail, w, 0.09, C.orange, 0.09, 0.05, 0); if (k) for (const sg of [-1, 1]) slab(t, F.f, s + sg * w / 6, rail + 0.16, 0.05, y[1] - rail - 0.16, 0.05, C.orange, 0);
        // the dark stone head: a curved hood that runs down beside the light
        archBand(t, F, s, y[1] + 0.06, w + 0.12, 0.2, C.stone, k === 2 ? 0.34 : 0.2, 0.12); if (k) for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.13), y[1] - 0.44, 0.12, 0.54, 0.09, C.stone, 0);
      }
      for (const [y, h] of [[7.32, 0.44], [10.64, 0.36]]) { slab(t, F.f, s, y, w + 0.1, h, 0.05, C.tile, 0); slab(t, F.f, s, y + h, w + 0.26, 0.12, 0.13, C.stone, 0); slab(t, F.f, s, y - 0.09, w + 0.26, 0.09, 0.1, C.stone, 0); for (let k = 0; k < 5; k++) poly(t, F.f, s + (k - 2) * w * 0.2, y + h / 2, [[-0.09, 0], [0, -0.07 - 0.04 * (k % 2)], [0.09, 0], [0, 0.07 + 0.04 * (k % 2)]], 0.08, k % 2 ? C.orange : C.flower, 0); }
    }
    // stone blocks where the piers meet the heads
    for (const [s, w] of [[0.24, 0.4], [1.96, 0.44], [F.len - 0.2, 0.34]]) for (const [y, h] of [[7.24, 0.52], [10.1, 0.46], [13.26, 0.5]]) slab(t, F.f, s, y, w, h, 0.07, C.stone, 0);
    // the wavy parapet between two horns
    const w0 = 0.44, w1 = F.len - 0.44, wave = Array.from({length: 13}, (_, k): V2 => { const u = k / 12; return [w0 + (w1 - w0) * u, 14.52 + 0.14 * Math.sin(Math.PI * u)]; });
    poly(t, F.f, 0, 0, [[0.03, 14.0], [F.len - 0.03, 14.0], [F.len - 0.03, 14.5], ...wave.slice().reverse(), [0.03, 14.5]], 0.32, C.brick, -0.26); ribbon(t, F, wave, 0.12, 0.44, C.stone, -0.3);
    for (const [s, sg] of [[0.03, 1], [F.len - 0.03, -1]] as const) poly(t, F.f, s, 13.96, sg > 0 ? [[0, 0], [0.44, 0.5], [0.44, 0.72], [0.3, 0.92], [0.12, 1.02], [0, 0.94]] : [[0, 0], [0, 0.94], [-0.12, 1.02], [-0.3, 0.92], [-0.44, 0.72], [-0.44, 0.5]], 0.5, C.stone, -0.36);
    drawHoistBeam(t, F, 1.96, 13.9, {c: C.iron, reach: 1.2, out: 0.08});
  });
  raiseRow(b, raw, q, rings, {0: {depth: 13, eaves: 14.2, ridge: 14.3, run: 1, rear: 11.6}}, {walls: [C.brick], roof: C.slate, ledge: C.stone, frame: C.frame, doors: [C.orange]}, [f], [L0]);
}
