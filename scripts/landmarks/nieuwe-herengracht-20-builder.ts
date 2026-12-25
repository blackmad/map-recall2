import type {BuildingTools} from './cultural-builders';
import {disc, letters, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {at, doorLeaf, dormer, fan, quayRow, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {chimney, dormerBars, eaves, hipBoxes, raiseBoxes, sides, type HipBox} from './hip-block-kit';
import source from './nieuwe-herengracht-20-footprints.json';

/**
 * Nieuwe Herengracht 20 (2026-12-23): a free-standing eighteenth-century house of the old people's homes on the Amstel, five windows
 * wide under a tall hipped roof. Measured on rectified municipal panoramas: from the quay before it (b_20250130_0915_Track34, January
 * 2025) and from across the canal (b_20250109_1300_Track11). The east side comes from the far quay (Track12, 33 m off), the west side
 * from the gate beside it. The rear wall is inferred.
 */
const C = {brick: 'bronze', white: 'stone', plinth: 'blue', leaf: 'green', roof: 'slate', stone: 'concrete', frame: 'frame', dark: 'dark', iron: 'iron', chimney: 'brick'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), ROWS: [number, number][] = [[0.78, 2.9], [3.96, 6.84], [8.0, 10.6]];

export function buildNieuweHerengracht20(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [4.341, -10.097], [-9.237, -5.972]);
  const box: HipBox = {s: [0, 14.19], d: [0, -18.48], levels: [{y: 12.3, in: [0, 0, 0, 0]}, {y: 17.4, in: [4.3, 4.3, 4.3, 4.3]}]}, [L0, west, , east] = sides(P, box);
  const dress = (t: BuildingTools, F: FR, cols: number[], ys: [number, number][]) => { for (const s of cols) for (const y of ys) { surround(t, F, s, 1.42, y, C.white); fan(t, F, s, y[1] + 0.12, 1.5, C.brick, 0.26); } };
  const cols = [1.86, 4.48, 7.1, 9.74, 12.34], ax = cols[2], door: Win = at(ax, 1.16, [0.3, 2.98], DOOR(2.28));
  const f = front('nh20n', L0, [[0.62, C.plinth], [99, C.brick]], [...cols.flatMap(s => ROWS.slice(s === ax ? 1 : 0).map(y => at(s, 1.42, y, SASH(4, y[1] - y[0] > 2.7 ? 6 : 5)))), door], (t, F) => {
    dress(t, F, cols, ROWS.slice(1)); dress(t, F, cols.filter(s => s !== ax), [ROWS[0]]);
    doorLeaf(t, F, door, C.leaf); for (const s of [-0.42, -0.14, 0.14, 0.42]) disc(t, F.f, ax + s, 2.78, 0.1, 0.05, C.white, -0.13);
    for (const sg of [-1, 1]) { slab(t, F.f, ax + sg * 0.76, 0.12, 0.34, 2.96, 0.16, C.white, 0); slab(t, F.f, ax + sg * 0.76, 0.12, 0.42, 0.3, 0.22, C.white, 0); } slab(t, F.f, ax, 3.08, 1.94, 0.24, 0.16, C.white, 0); slab(t, F.f, ax, 3.32, 2.16, 0.1, 0.34, C.white, 0); slab(t, F.f, ax, 3.42, 2.44, 0.12, 0.5, C.white, 0); slab(t, F.f, ax, 3.54, 2.2, 0.12, 0.36, C.roof, 0); slab(t, F.f, ax, 0, 2.1, 0.12, 0.7, C.stone, 0);
    // the tablet over the first floor's middle window
    slab(t, F.f, ax, 7.02, 1.64, 0.86, 0.09, C.white, 0); for (let k = 0; k < 5; k++) slab(t, F.f, ax, 7.16 + k * 0.13, k % 2 ? 1.2 : 1.34, 0.04, 0.012, C.iron, 0.09);
    slab(t, F.f, 0.82, 3.36, 0.96, 0.22, 0.06, C.plinth, 0); letters(t, F.f, '20', 8.62, 1.86, 0.05, 0.034, 0.012, C.white); wallAnchors(t, F, [3.2, 5.8, 8.4, 11.05].map((s): [number, number] => [s, 7.2]), C.iron, 0.5);
    longBand(t, F, 0, F.len, 0.62, 0.7, 0.05, C.plinth); eaves(t, F, 11.15, 12.34, 0.46, C.white, 0.46);
    dormer(t, F, ax, 12.36, 1.5, 1.62, {trim: C.white, frame: C.frame, dark: C.dark}, {out: -0.2, deep: 1.7}); dormerBars(t, F, ax, 12.36, 1.5, 1.62, -0.2, 4, 4, C.white); for (const sg of [-1, 1]) slab(t, F.f, ax + sg * 0.92, 12.36, 0.34, 0.6, 0.12, C.white, -0.34);
    for (const s of [4.3, 9.89]) for (const back of [4.9, 13.6]) chimney(t, F, s, back, [15.2, 18.0], 0.95, 1.1, {brick: C.chimney, cap: C.stone});
  });
  const side = (tag: string, L: typeof L0, c: number[], dorm: number) => front(tag, L, [[0.62, C.plinth], [99, C.brick]], c.flatMap(s => ROWS.map(y => at(s, 1.42, y, SASH(4, y[1] - y[0] > 2.7 ? 6 : 5)))), (t, F) => {
    dress(t, F, c, ROWS); eaves(t, F, 11.15, 12.34, 0.46, C.white); for (const s of [0.5, F.len - 0.5]) slab(t, F.f, s, 0.1, 0.1, 11.0, 0.1, C.white, 0);
    wallAnchors(t, F, c.slice(1).map((s): [number, number] => [s - 1.5, 7.2]), C.iron, 0.5); dormer(t, F, dorm, 12.36, 1.3, 1.5, {trim: C.white, frame: C.frame, dark: C.dark}, {out: -0.2, deep: 1.6, flat: true}); dormerBars(t, F, dorm, 12.36, 1.3, 1.5, -0.2, 4, 3, C.white);
  });
  raiseBoxes(b, raw, hipBoxes(P, [box]), [f, side('nh20w', west, [6.9, 10.6, 13.8, 16.7], 9.1), side('nh20e', east, [5.62, 8.58, 11.52, 14.46], 8.2)], {wall: C.brick, roof: C.roof, ledge: C.white, frame: C.frame});
}
