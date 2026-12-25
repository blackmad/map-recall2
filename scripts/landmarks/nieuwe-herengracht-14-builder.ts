import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {archBand, at, doorLeaf, dormer, quayRow, ribbon, type RowSource} from './quay-row-kit';
import {chimney, dormerBars, eaves, hipBoxes, raiseBoxes, rusticated, sides, type HipBox} from './hip-block-kit';
import source from './nieuwe-herengracht-14-footprints.json';

/**
 * Nieuwe Herengracht 14 (2026-12-23): the former office beside the Amstelhof, nine windows wide round a stone-framed entrance, under
 * a mansard roof with dormers. Measured on rectified municipal panoramas: from the quay before it (b_20250130_0915_Track34, January
 * 2025) and from across the canal (b_20250109_1300_Track11). The low wing at the right stands 0.9 m back. The east side, 3 m from number
 * 18, and the rear are inferred.
 */
const C = {brick: 'bronze', head: 'red', stone: 'sandstone', cream: 'ochre', leaf: 'green', roof: 'slate', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', iron: 'iron', chimney: 'brick'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), ROWS: [number, number][] = [[1.14, 3.06], [4.38, 6.2], [7.74, 9.66]];
type V2 = [number, number];

export function buildNieuweHerengracht14(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [12.061, -6.869], [-11.964, 0.431]), LEN = 25.11, ax = 12.52;
  const mansard = (f: number, r: number, k: number, l: number): HipBox['levels'] => [{y: 11.3, in: [0, 0, 0, 0]}, {y: 13.5, in: [f, r, k, l]}, {y: 14.1, in: [f * 1.9, r * 1.9, k * 1.9, l * 1.9]}];
  const main: HipBox = {s: [0, LEN], d: [0, -10.66], levels: mansard(0.85, 0.85, 0.85, 0.85)}, rear: HipBox = {s: [7.8, 17.38], d: [-10.69, -16.42], levels: mansard(0, 0.85, 0.85, 0.85)};
  const wing: HipBox = {s: [LEN + 0.03, LEN + 4.75], d: [-0.87, -9.32], levels: [{y: 9.5, in: [0, 0, 0, 0]}, {y: 13.7, in: [3.0, 0, 3.0, 0]}]};
  const [L0, , , east] = sides(P, main), [W0] = sides(P, wing), [, rw, , re] = sides(P, rear);
  const wide = [-10.6, -7.87, -5.07, 5.07, 7.87, 10.6].map(s => ax + s), slim = [ax - 1.92, ax + 1.92];
  const arched = (s: number, w: number, y: V2, c: number): Win => at(s, w, y, SASH(c, 4), {head: {spring: y[1] - 0.13, segmental: true}} as Partial<Win>);
  const heads = (t: BuildingTools, F: FR, s: number, w: number, y: V2, sill: boolean) => { archBand(t, F, s, y[1] - 0.12, w + 0.12, 0.13, C.head, 0.26, 0.05); if (sill) slab(t, F.f, s, y[0] - 0.12, w + 0.2, 0.12, 0.16, C.hard, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.05), y[0], 0.1, y[1] - y[0] - 0.14, 0.05, C.stone, 0); };
  const door: Win = at(ax, 1.44, [0.36, 3.1], DOOR(2.3));
  const f = front('nh14n', L0, [[99, C.brick]], [...wide.flatMap(s => ROWS.map(y => arched(s, 1.04, y, 3))), ...slim.flatMap(s => ROWS.map(y => arched(s, 0.54, y, 2))), at(ax, 1.42, ROWS[1], SASH(4, 4)), at(ax, 1.42, ROWS[2], SASH(4, 4)), door], (t, F) => {
    for (const y of ROWS) { for (const s of wide) heads(t, F, s, 1.04, y, true); for (const s of slim) heads(t, F, s, 0.54, y, true); }
    for (const [a, c] of [[0, ax - 1.1], [ax + 1.1, F.len]]) { longBand(t, F, a, c, 1.0, 1.1, 0.08, C.hard); longBand(t, F, a, c, 0, 0.12, 0.05, C.hard); } for (const y of [4.22, 7.58]) longBand(t, F, 0, F.len, y, y + 0.12, 0.08, C.hard);
    for (const s of [ax - 3.4, ax + 3.4]) rusticated(t, F, s, 0.46, [1.14, 10.2], 0.32, 0.12, C.brick); for (const s of [0.3, F.len - 0.3]) slab(t, F.f, s, 1.14, 0.56, 9.06, 0.07, C.brick, 0);
    // the stone entrance, the case of the window over it, and the plain case above that
    for (const sg of [-1, 1]) { slab(t, F.f, ax + sg * 0.88, 0.1, 0.28, 3.12, 0.18, C.stone, 0); slab(t, F.f, ax + sg * 0.88, 0.1, 0.36, 0.34, 0.24, C.stone, 0); slab(t, F.f, ax + sg * 0.85, ROWS[1][0] - 0.04, 0.24, 2.0, 0.15, C.stone, 0); slab(t, F.f, ax + sg * 0.85, ROWS[2][0] - 0.04, 0.24, 2.0, 0.11, C.stone, 0); }
    slab(t, F.f, ax, 3.22, 2.06, 0.2, 0.18, C.stone, 0); ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [ax - 1.2 + k * 0.3, 3.4 + 0.22 * Math.sin(k * Math.PI / 8)]), 0.17, 0.42, C.stone, 0); slab(t, F.f, ax, 0, 2.3, 0.34, 0.5, C.hard, 0);
    slab(t, F.f, ax, 6.34, 1.94, 0.36, 0.15, C.stone, 0); slab(t, F.f, ax, 6.7, 2.2, 0.12, 0.3, C.stone, 0); slab(t, F.f, ax, 6.82, 2.42, 0.12, 0.42, C.stone, 0); slab(t, F.f, ax, 9.7, 1.94, 0.3, 0.11, C.stone, 0); for (const y of [ROWS[1], ROWS[2]]) slab(t, F.f, ax, y[0], 0.12, y[1] - y[0], 0.1, C.white, -0.13);
    doorLeaf(t, F, door, C.leaf); for (const sg of [-1, 1]) { slab(t, F.f, ax + sg * 1.32, 2.68, 0.32, 0.36, 0.06, C.white, 0); letters(t, F.f, '14', ax + 1.32, 2.0, 0.05, 0.03, 0.012, C.white); }
    for (const s of [-9.2, -6.45, 6.45, 9.2]) for (const y of [3.4, 6.65]) { slab(t, F.f, ax + s, y, 0.05, 0.4, 0.06, C.iron, 0); for (const u of [0.02, 0.18, 0.34]) slab(t, F.f, ax + s, y + u, 0.18, 0.05, 0.06, C.iron, 0); }
    eaves(t, F, 10.2, 11.34, 0.5, C.stone, 0.5);
    // the flat pediment over the middle, slate behind it
    poly(t, F.f, ax, 11.34, [[-3.55, 0], [3.55, 0], [0, 1.36]], 1.9, C.roof, -1.95); poly(t, F.f, ax, 11.34, [[-3.6, 0], [3.6, 0], [0, 1.4]], 0.3, C.brick, -0.05); ribbon(t, F, [[ax - 3.9, 11.36], [ax, 12.8]], 0.2, 0.62, C.stone, -0.08); ribbon(t, F, [[ax, 12.8], [ax + 3.9, 11.36]], 0.2, 0.62, C.stone, -0.08);
    for (const s of wide) { const big = Math.abs(Math.abs(s - ax) - 7.87) < 0.1, w = big ? 1.36 : 1.2; dormer(t, F, s, 11.36, w, big ? 1.62 : 1.5, {trim: C.cream, frame: C.frame, dark: C.dark}, {round: big, flat: !big, out: 0, deep: 1.6}); dormerBars(t, F, s, 11.36, w, big ? 1.62 : 1.5, 0, 3, 4, C.white); if (big) for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.12), 11.36, 0.24, 0.5, 0.12, C.cream, -0.14); }
    chimney(t, F, 6.6, 4.5, [13.8, 14.6], 1.9, 0.9, {brick: C.chimney, cap: C.hard}); chimney(t, F, 15.2, 4.5, [13.8, 14.6], 1.2, 0.9, {brick: C.chimney, cap: C.hard});
  });
  const fe = front('nh14e', east, [[99, C.brick]], [3.4, 7.2].flatMap(s => ROWS.map(y => arched(s, 1.04, y, 3))), (t, F) => { for (const y of ROWS) for (const s of [3.4, 7.2]) heads(t, F, s, 1.04, y, true); for (const y of [1.0, 4.22, 7.58]) longBand(t, F, 0, F.len, y, y + 0.1, 0.08, C.hard); eaves(t, F, 10.2, 11.34, 0.5, C.stone); });
  const WR: [number, number][] = [[1.0, 3.0], [4.3, 6.24], [7.36, 8.5]], fw = front('nh14w', W0, [[99, C.brick]], WR.map(y => at(2.26, 1.24, y, SASH(3, y[1] - y[0] > 1.5 ? 4 : 3))), (t, F) => { for (const y of WR) { archBand(t, F, 2.26, y[1], 1.3, 0.06, C.head, 0.24, 0.05); slab(t, F.f, 2.26, y[0] - 0.12, 1.44, 0.12, 0.13, C.hard, 0); } eaves(t, F, 8.96, 9.54, 0.36, C.stone); });
  /** the back wing's sides, inferred like the east side */
  const back = (tag: string, L: typeof L0) => { const c = [L.L * 0.29, L.L * 0.73]; return front(tag, L, [[99, C.brick]], c.flatMap(s => ROWS.map(y => arched(s, 1.04, y, 3))), (t, F) => { for (const y of ROWS) for (const s of c) heads(t, F, s, 1.04, y, true); eaves(t, F, 10.2, 11.34, 0.4, C.stone); }); };
  raiseBoxes(b, raw, hipBoxes(P, [main, rear, wing]), [f, fe, fw, back('nh14v', rw), back('nh14r', re)], {wall: C.brick, roof: C.roof, ledge: C.white, frame: C.frame}, w => w.len < 6 && w.n[0] * L0.N[0] + w.n[1] * L0.N[1] > -0.9);
}
