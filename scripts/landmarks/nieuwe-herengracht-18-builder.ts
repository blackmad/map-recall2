import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {at, doorLeaf, dormer, fan, quayRow, ribbon, type RowSource} from './quay-row-kit';
import {chimney, dormerBars, doubleStoop, eaves, hipBoxes, lump, raiseBoxes, rusticated, sides, type HipBox} from './hip-block-kit';
import source from './nieuwe-herengracht-18-footprints.json';

/**
 * Corvershof, Nieuwe Herengracht 18 (2026-12-23): the almshouse of 1723 beside the Amstel, a square of four wings round a court.
 * Measured on rectified municipal panoramas: from the quay before it (b_20250130_0915_Track34, January 2025), from across the canal
 * (b_20250109_1300_Track11), and the east side from the gate next to number 20. The west side stands 3 m from number 14 and shows only
 * its loft door; its other windows, the rear and the court are inferred. The carving in the pediment is laid out after the photo: a shield
 * between two seated figures, with drapery and children towards the ends.
 */
const C = {brick: 'bronze', stone: 'sandstone', carved: 'gold', base: 'ochre', leaf: 'green', roof: 'slate', step: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', iron: 'iron', chimney: 'brick'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), ROWS: [number, number][] = [[2.76, 5.42], [6.92, 9.2], [10.38, 12.06]];
type V2 = [number, number];

export function buildNieuweHerengracht18(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [8.975, -14.891], [-18.437, -6.562]), LEN = 28.65, ax = LEN / 2 + 0.05;
  const all = (v: number): [number, number, number, number] => [v, v, v, v];
  const main: HipBox = {s: [0, LEN], d: [0, -24.2], levels: [{y: 13.85, in: all(0)}, {y: 17.35, in: all(2.4)}, {y: 17.35, in: all(3.7)}, {y: 13.85, in: all(5.7)}, {y: 2.2, in: all(5.7)}]};
  const annex: HipBox = {s: [-3.72, -0.03], d: [-0.3, -7.55], levels: [{y: 2.5, in: all(0)}, {y: 2.6, in: all(0.3)}]};
  const [L0, west, , east] = sides(P, main), [A0, , , Ae] = sides(P, annex);
  const cols = [-11.4, -8.12, -3.45, 3.45, 8.15, 11.4].map(s => ax + s), pil = [ax - 5.75, ax + 5.75];
  const pair = (s: number, w: number, y: V2): Win => at(s, w, y, SASH(4, y[1] - y[0] > 2 ? 4 : 3, {stile: 0.11}));
  const dress = (t: BuildingTools, F: FR, s: number, w: number, y: V2) => { slab(t, F.f, s, y[0], 0.16, y[1] - y[0], 0.1, C.white, -0.13); slab(t, F.f, s, y[0] - 0.12, w + 0.2, 0.12, 0.13, C.hard, 0); fan(t, F, s, y[1], w, C.brick, 0.3); };
  const door: Win = at(ax, 2.0, [1.98, 4.24], DOOR());
  const f = front('nh18n', L0, [[2.55, C.base], [99, C.brick]], [...cols.flatMap(s => ROWS.map(y => pair(s, 1.62, y))), ...ROWS.slice(1).map(y => pair(ax, 1.7, y)), door, ...[cols[2], cols[3]].map(s => at(s, 1.7, [0.56, 1.82], SASH(6, 1))), ...[cols[0], cols[1], cols[4], cols[5]].map(s => at(s, 1.76, [0.16, 1.84], DOOR()))], (t, F) => {
    for (const s of cols) for (const y of ROWS) dress(t, F, s, 1.62, y); for (const y of ROWS.slice(1)) slab(t, F.f, ax, y[0], 0.16, y[1] - y[0], 0.1, C.white, -0.13);
    for (const s of [cols[0], cols[1], cols[4], cols[5]]) doorLeaf(t, F, at(s, 1.76, [0.16, 1.84], DOOR()), C.leaf); longBand(t, F, 0, F.len, 2.55, 2.68, 0.09, C.base); longBand(t, F, 0, F.len, 0, 0.14, 0.05, C.step);
    for (const s of [0.56, F.len - 0.56]) rusticated(t, F, s, 1.08, [2.7, 12.55], 0.72, 0.1, C.brick);
    for (const s of pil) { rusticated(t, F, s, 1.06, [2.7, 12.1], 0.78, 0.12, C.stone); slab(t, F.f, s, 0.16, 1.16, 2.38, 0.09, C.base, 0); slab(t, F.f, s, 12.1, 1.18, 0.14, 0.18, C.stone, 0); slab(t, F.f, s, 12.24, 1.08, 0.3, 0.14, C.stone, 0); }
    // entablature with long low lights in its frieze, broken forward over the middle
    longBand(t, F, -0.12, F.len + 0.12, 12.55, 12.76, 0.18, C.stone); longBand(t, F, -0.05, F.len + 0.05, 12.76, 13.36, 0.09, C.stone); longBand(t, F, -0.4, F.len + 0.4, 13.36, 13.56, 0.42, C.stone); longBand(t, F, -0.62, F.len + 0.62, 13.56, 13.88, 0.64, C.stone);
    for (const s of [cols[0], cols[1], cols[4], cols[5]]) { slab(t, F.f, s, 12.88, 1.7, 0.36, 0.05, C.frame, 0.09); for (const x of [-0.4, 0.4]) slab(t, F.f, s + x, 12.94, 0.72, 0.24, 0.05, C.dark, 0.135); } for (const s of [...pil, ax - 3.45, ax + 3.45]) slab(t, F.f, s, 12.78, 0.5, 0.56, 0.16, C.stone, 0.09);
    // the segmental pediment: slate behind, a stone field, its moulded rim and the carving
    const half = 6.6, rise = 3.45, R = (half * half + rise * rise) / (2 * rise), top = (r: number, n = 24): V2[] => Array.from({length: n + 1}, (_, k): V2 => { const a = Math.asin(half / R) * (1 - 2 * k / n); return [r * Math.sin(a), r * Math.cos(a) - R + rise]; });
    poly(t, F.f, ax, 13.86, top(R - 0.06), 3.3, C.roof, -3.42); poly(t, F.f, ax, 13.86, top(R), 0.5, C.stone, -0.12);
    ribbon(t, F, top(R - 0.42).filter(p => p[1] > 0.02).reverse().map(([s, y]): V2 => [ax + s, 13.88 + y]), 0.24, 0.34, C.stone, 0.24); ribbon(t, F, top(R - 0.18).filter(p => p[1] > 0.02).reverse().map(([s, y]): V2 => [ax + s, 13.88 + y]), 0.22, 0.52, C.stone, 0.26);
    const L = (s: number, y: number, rx: number, ry: number, d: number, turn = 0) => { for (const sg of [-1, 1]) lump(t, F, ax + sg * s, 13.94 + y, rx, ry, d, C.carved, 0.36, sg * turn); };
    poly(t, F.f, ax, 14.2, [[-0.62, 1.5], [-0.62, 0.6], [0, 0], [0.62, 0.6], [0.62, 1.5]], 0.2, C.carved, 0.36); poly(t, F.f, ax, 14.36, [[-0.44, 1.2], [-0.44, 0.52], [0, 0.1], [0.44, 0.52], [0.44, 1.2]], 0.05, C.hard, 0.56); lump(t, F, ax, 15.95, 0.5, 0.2, 0.24, C.carved, 0.36); lump(t, F, ax, 16.2, 0.22, 0.22, 0.2, C.carved, 0.36);
    L(1.35, 1.05, 0.34, 0.62, 0.26, -0.2); L(1.42, 1.86, 0.17, 0.2, 0.3); L(1.85, 0.42, 0.62, 0.28, 0.32, -0.15); L(0.92, 0.35, 0.34, 0.2, 0.22); L(2.35, 0.95, 0.42, 0.14, 0.2, 0.7); L(2.95, 0.72, 0.24, 0.46, 0.24, -0.25); L(3.05, 1.32, 0.14, 0.17, 0.27); L(3.4, 0.28, 0.42, 0.18, 0.26); L(4.1, 0.48, 0.2, 0.32, 0.22, -0.5); L(4.3, 0.86, 0.12, 0.14, 0.24); L(4.75, 0.24, 0.42, 0.13, 0.2, -0.1);
    // the entrance: a white arch with a fan light in a carved stone case, a tablet and a framed window over it
    slab(t, F.f, ax, 4.24, 2.0, 0.12, 0.12, C.white, 0); slab(t, F.f, ax, 4.36, 2.0, 1.14, 0.05, C.white, 0); poly(t, F.f, ax, 4.36, Array.from({length: 13}, (_, k): V2 => [0.96 * Math.cos(k * Math.PI / 12), 0.96 * Math.sin(k * Math.PI / 12)]), 0.05, C.dark, 0.05); ribbon(t, F, Array.from({length: 13}, (_, k): V2 => [ax - 0.94 * Math.cos(k * Math.PI / 12), 4.36 + 0.94 * Math.sin(k * Math.PI / 12)]), 0.14, 0.2, C.white, 0);
    for (let k = 1; k < 8; k++) { const a = k * Math.PI / 8, c = Math.cos(a), s = Math.sin(a); poly(t, F.f, ax, 4.36, [[c * 0.2 + s * 0.018, s * 0.2 - c * 0.018], [c * 0.93 + s * 0.018, s * 0.93 - c * 0.018], [c * 0.93 - s * 0.018, s * 0.93 + c * 0.018], [c * 0.2 - s * 0.018, s * 0.2 + c * 0.018]], 0.045, C.white, 0.1); }
    disc(t, F.f, ax, 4.42, 0.17, 0.05, C.white, 0.1); doorLeaf(t, F, door, C.leaf); for (const sg of [-1, 1]) {
      slab(t, F.f, ax + sg * 1.1, 1.98, 0.2, 3.86, 0.12, C.white, 0); slab(t, F.f, ax + sg * 1.46, 1.98, 0.46, 3.9, 0.2, C.stone, 0); slab(t, F.f, ax + sg * 1.46, 1.98, 0.56, 0.3, 0.28, C.stone, 0);
      for (const [y, r] of [[2.75, 0.2], [3.3, 0.15], [3.8, 0.19], [4.35, 0.15], [4.85, 0.2], [5.4, 0.24]]) lump(t, F, ax + sg * 1.46, y, r, r * 1.25, 0.09, C.carved, 0.2);
      lump(t, F, ax + sg * 1.36, 6.48, 0.24, 0.42, 0.26, C.carved, 0); lump(t, F, ax + sg * 1.3, 7.2, 0.3, 0.34, 0.22, C.carved, 0); lump(t, F, ax + sg * 1.14, 7.9, 0.17, 0.5, 0.18, C.carved, 0); lump(t, F, ax + sg * 1.14, 8.8, 0.16, 0.46, 0.16, C.carved, 0);
    }
    slab(t, F.f, ax, 5.5, 2.0, 0.36, 0.12, C.white, 0); slab(t, F.f, ax, 5.88, 3.4, 0.1, 0.34, C.stone, 0); slab(t, F.f, ax, 5.98, 3.7, 0.1, 0.48, C.stone, 0); slab(t, F.f, ax, 6.08, 2.2, 0.72, 0.14, C.base, 0); for (let k = 0; k < 4; k++) slab(t, F.f, ax, 6.2 + k * 0.14, k % 2 ? 1.6 : 1.84, 0.045, 0.012, C.iron, 0.14); slab(t, F.f, ax, 6.8, 2.3, 0.1, 0.22, C.stone, 0); slab(t, F.f, ax, 9.24, 2.3, 0.22, 0.2, C.stone, 0); slab(t, F.f, ax, 9.46, 2.6, 0.1, 0.34, C.stone, 0); slab(t, F.f, ax, 10.24, 1.9, 0.12, 0.13, C.hard, 0); fan(t, F, ax, 12.06, 1.7, C.brick, 0.3);
    doubleStoop(t, F, ax, 1.94, 3.3, {stone: C.step, rail: C.iron, dark: C.dark}, {deep: 1.2, cellar: 1.8});
    for (const s of pil) { slab(t, F.f, s, 3.2, 0.06, 1.0, 0.06, C.iron, 0.3); slab(t, F.f, s, 4.0, 0.05, 0.05, 0.24, C.iron, 0.12); slab(t, F.f, s, 3.2, 0.05, 0.05, 0.24, C.iron, 0.12); slab(t, F.f, s, 4.24, 0.32, 0.56, 0.3, C.base, 0.18); slab(t, F.f, s, 4.8, 0.44, 0.08, 0.42, C.iron, 0.12); slab(t, F.f, s, 4.88, 0.26, 0.14, 0.26, C.iron, 0.2); slab(t, F.f, s, 4.2, 0.36, 0.05, 0.34, C.iron, 0.16); }
    for (const s of [3.1, F.len - 3.1]) for (const back of [3.05, 21.1]) chimney(t, F, s, back, [16.9, 19.3], 1.2, 0.95, {brick: C.chimney, cap: C.hard}, 1.1);
  });
  const small = (s: number, w: number, k: number): Win => at(s, w, ROWS[k], SASH(w > 1.4 ? 4 : 2, 4, {stile: 0.11})), wide = [14.4, 18.4, 21.7];
  const plainCols = (t: BuildingTools, F: FR) => { longBand(t, F, 0, F.len, 2.55, 2.68, 0.09, C.base); for (const s of [0.56, F.len - 0.56]) rusticated(t, F, s, 1.08, [2.7, 12.55], 0.72, 0.1, C.brick); eaves(t, F, 12.55, 13.88, 0.6, C.stone); };
  const fe = front('nh18e', east, [[2.55, C.base], [99, C.brick]], [...wide.flatMap(s => ROWS.map((_, k) => small(s, 1.62, k))), ...ROWS.map((_, k) => small(11.1, 1.08, k)), small(8.2, 1.62, 2), at(5.2, 1.9, [11.2, 11.9], SASH(4, 1)), at(8.0, 0.9, [7.9, 8.3], SASH(2, 1)), at(8.0, 0.9, [4.4, 4.8], SASH(2, 1))], (t, F) => {
    plainCols(t, F); for (const s of wide) for (const y of ROWS) dress(t, F, s, 1.62, y); dress(t, F, 8.2, 1.62, ROWS[2]); for (const y of ROWS) { slab(t, F.f, 11.1, y[0] - 0.12, 1.24, 0.12, 0.13, C.hard, 0); fan(t, F, 11.1, y[1], 1.08, C.brick, 0.3); } for (const s of [11.3, 21.6]) dormer(t, F, s, 13.9, 1.5, 1.42, {trim: C.white, frame: C.frame, dark: C.dark}, {flat: true, out: 0, deep: 1.6}); for (const s of [11.3, 21.6]) dormerBars(t, F, s, 13.9, 1.5, 1.42, 0, 4, 3, C.white);
  });
  const inferred = [6.6, 10.6, 14.6, 18.6, 21.9];
  const fw = front('nh18w', west, [[2.55, C.base], [99, C.brick]], inferred.flatMap(s => ROWS.map((_, k) => small(s, 1.62, k))), (t, F) => { plainCols(t, F); for (const s of inferred) for (const y of ROWS) dress(t, F, s, 1.62, y); slab(t, F.f, 2.1, 10.3, 1.7, 2.1, 0.07, C.hard, 0); for (const x of [-0.4, 0.4]) slab(t, F.f, 2.1 + x, 10.38, 0.74, 1.94, 0.06, C.white, 0.07); });
  const wins = (L: number, n: number): Win[] => Array.from({length: n}, (_, k) => at((k + 0.5) * L / n, L / n - 0.3, [1.35, 2.25], SASH(2, 1)));
  const an = front('nh18a', A0, [[1.4, C.brick], [99, C.base]], [], (t, F) => { longBand(t, F, 0, F.len, 2.36, 2.54, 0.14, C.white); });
  const ae = front('nh18b', Ae, [[99, C.base]], wins(Ae.L, 4), (t, F) => { longBand(t, F, 0, F.len, 2.36, 2.54, 0.14, C.white); });
  raiseBoxes(b, raw, hipBoxes(P, [main, annex]), [f, fe, fw, an, ae], {wall: C.brick, roof: C.roof, ledge: C.white, frame: C.frame}, w => w.len < 8);
}
