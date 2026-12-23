import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun, garland, type V2} from './canal-gables';
import {archBand, at, dormer, ironRail, quayRow, raiseRow, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import source from './oude-doelenstraat-3-11-footprints.json';

/**
 * Oude Doelenstraat 3-11 (building coverage block F, 2026-12-22): the north side up to the Oudezijds Achterburgwal, 29 m and 8 m round the
 * corner, with live shops on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m
 * of front (TMX7316010203-002629_pano_0001, June 2022), the canal front on b_20250108_1349_Track16_Sphere_00034 (January 2025). The fronts
 * bend 1.2 m out of one line, so every height is brought back to its own front's distance and checked against 3DBAG's eaves.
 *  - 3 and 5-9: four houses of one design, cream-grey stucco, one long stepped cornice, loft dormers with hoist beams;
 *  - 11: brown stucco corner house, heavy white cornice with loft lights in the frieze, balconies on carved consoles, a white stone frame with a
 *    pediment round the middle window; its rounded corner is one flat face.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {cream: 'ochre', brown: 'bronze', red: 'red', awning: 'pink', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const seg = (y1: number, rise = 0.14): Partial<Win> => ({head: {spring: y1 - rise, segmental: true}});

export function buildOudeDoelenstraat311(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, A: V2 = [-3.709, 1.249], B: V2 = [0.584, 3.751], D: V2 = [13.267, 11.241], E: V2 = [20.294, 15.601], K: V2 = [22.199, 15.173], G: V2 = [26.915, 8.283], q = quayRow(raw, A, K);
  // plain outlines: 5-9's front bends 2 cm at 8.5 m and 11 has jogs of 10 to 20 cm; every house stands on its own line
  const r2 = raw.nativeRings[1], rings: number[][][] = [raw.nativeRings[0], [r2[0], r2[1], r2[2], r2[3], B, D], [raw.nativeRings[2][0], raw.nativeRings[2][1], D, E, K, G]];
  const L3 = line(A, B), L5 = line(B, D), L11 = line(D, E), LK = line(E, K), LS = line(K, G);

  // ---- 3 to 9: one design four times
  const ys = [pair(4.85, 7.25), pair(8.5, 10.6)];
  const bay = (t: BuildingTools, F: FR, wins: number[], posts: number[], lofts: [number, number, boolean][]) => {
    for (const s of wins) for (const [y0, y1] of ys) { slab(t, F.f, s, y0 - 0.12, 1.3, 0.12, 0.14, C.hard, 0); archBand(t, F, s, y1 + 0.0, 1.2, 0.12, C.hard, 0.16, 0.07); garland(t, F.f, s, y0 - 0.16, 0.26, 0.55, C.cream, 0.02); poly(t, F.f, s, y1 + 0.16, [[-0.56, 0], [0.56, 0], [0.68, 0.36], [-0.68, 0.36]], 0.035, C.cream, 0); }
    for (const s of posts) { slab(t, F.f, s, 4.72, 0.42, 6.6, 0.1, C.cream, 0); slab(t, F.f, s, 4.95, 0.24, 2.9, 0.05, C.cream, 0.1); slab(t, F.f, s, 8.3, 0.24, 2.6, 0.05, C.cream, 0.1); slab(t, F.f, s, 11.0, 0.52, 0.3, 0.18, C.cream, 0); }
    longBand(t, F, 0, F.len, 11.3, 11.42, 0.12, C.cream); longBand(t, F, 0, F.len, 11.42, 11.9, 0.06, C.cream); corniceRun(t, F.f, 0.0, F.len, 11.9, 0.62, 0.6, C.cream); for (const s of posts) { const x0 = Math.max(0, s - 0.42), x1 = Math.min(F.len, s + 0.42); longBand(t, F, x0, x1, 11.45, 11.95, 0.2, C.cream); corniceRun(t, F.f, x0, x1, 11.98, 0.58, 0.78, C.cream); }
    for (const [s, w, flat] of lofts) { dormer(t, F, s, 12.52, w, 0.72, TRIM, {out: 0.0, flat, lights: flat ? 2 : 1}); drawHoistBeam(t, F, s, 13.22, {c: C.hard, reach: 1.7, out: 0.1}); }
    for (let k = 0; k < 9; k++) for (const [x0, x1] of joints(F.len, wins, posts)) if (k !== 4) longBand(t, F, x0, x1, 5.2 + k * 0.62, 5.225 + k * 0.62, 0.045, C.hard);
  };
  /** the wall between windows and pilasters, where the stucco shows its joints */
  const joints = (len: number, wins: number[], posts: number[]): V2[] => {
    const cut = [...wins.map(s => [s - 0.74, s + 0.74]), ...posts.map(s => [s - 0.24, s + 0.24])].sort((a, c) => a[0] - c[0]), out: V2[] = []; let x = 0.02;
    for (const [a, c] of cut) { if (a - x > 0.12) out.push([x, a]); x = Math.max(x, c); } if (len - 0.02 - x > 0.12) out.push([x, len - 0.02]); return out;
  };
  const f3 = front('n210', L3, [[4.2, C.white], [99, C.cream]], [...cells([1.62, 3.72], 1.08, ys, SASH(2, 2), 0.12), shopBay(0.4, 2.1, [0.12, 3.55], [3.68, 4.1]), at(2.68, 0.88, [0.1, 3.5], DOOR(2.4)), shopBay(3.25, 4.75, [0.12, 3.55], [3.68, 4.1])], (t, F) => {
    shopFrame(t, F, [3.6, 4.15, 4.32], [[0.2, 0.34], [2.18, 0.1], [3.18, 0.1], [F.len - 0.1, 0.16]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.26}); bay(t, F, [1.62, 3.72], [0.24], [[2.65, 1.0, false]]);
  });
  const w5 = [1.72, 3.85, 6.75, 8.9, 11.4, 13.45], f5 = front('n210b', L5, [[4.55, C.cream], [99, C.cream]], [...cells(w5, 1.08, ys, SASH(2, 2), 0.12), at(0.95, 0.72, [0.1, 2.95], DOOR(2.35)), shopBay(1.55, 5.0, [0.12, 2.95], [3.45, 4.15]), shopBay(5.7, 10.0, [0.12, 2.95], [3.45, 4.15]), shopBay(10.7, 13.3, [0.12, 2.95], [3.45, 4.15]), at(14.0, 0.9, [0.1, 2.95], DOOR(2.35))], (t, F) => {
    longBand(t, F, 0, F.len, 4.5, 4.65, 0.14, C.hard); slab(t, F.f, 7.4, 3.12, 12.1, 0.12, 0.85, C.red, 0); slab(t, F.f, 7.4, 2.98, 12.1, 0.2, 0.05, C.red, 0.8); for (const s of [0.2, 5.35, 10.35, F.len - 0.15]) slab(t, F.f, s, 0.02, 0.26, 0.6, 0.09, C.iron, 0); bay(t, F, w5, [0.24, 5.3, 10.2, F.len - 0.24], [[2.8, 1.75, true], [7.8, 1.15, false], [12.45, 1.05, false]]);
  });

  // ---- 11: brown stucco, white cornice
  const y11 = [pair(5.25, 7.7), pair(9.0, 11.3)], top11 = (t: BuildingTools, F: FR, parts: V2[], lights: number[]) => {
    longBand(t, F, 0, F.len, 12.05, 12.22, 0.12, C.white); longBand(t, F, 0, F.len, 12.22, 12.36, 0.22, C.white); longBand(t, F, 0, F.len, 12.36, 13.2, 0.06, C.white); corniceRun(t, F.f, 0, F.len, 13.2, 0.8, 0.72, C.white); longBand(t, F, 0, F.len, 4.45, 4.62, 0.16, C.iron);
    for (const [x0, x1] of parts) { longBand(t, F, x0, x1, 12.4, 13.25, 0.18, C.white); corniceRun(t, F.f, x0, x1, 13.25, 0.78, 0.9, C.white); } for (const s of lights) { slab(t, F.f, s, 12.5, 1.25, 0.6, 0.12, C.white, 0); slab(t, F.f, s, 12.58, 1.05, 0.44, 0.17, C.dark, 0); slab(t, F.f, s, 12.58, 0.06, 0.44, 0.22, C.frame, 0); }
  };
  const heads = (t: BuildingTools, F: FR, s: number, balcony: boolean) => { for (const [k, [y0, y1]] of y11.entries()) { slab(t, F.f, s, y0 - 0.12, 1.65, 0.12, 0.16, C.white, 0); archBand(t, F, s, y1 + 0.14, 1.65, 0.16, C.brown, 0.14, 0.12); for (const sg of [-1, 1]) { slab(t, F.f, s + sg * 0.76, y1 - 0.45, 0.13, 0.72, 0.1, C.brown, 0); poly(t, F.f, s + sg * 1.05, y1 - 0.4, [[-0.07, 0], [0.07, 0], [0.1, 0.2], [0, 0.34], [-0.1, 0.2]], 0.07, C.iron, 0); }
    if (k && balcony) { slab(t, F.f, s, y0 - 0.2, 1.8, 0.14, 0.42, C.white, 0); ironRail(t, F, s, 1.7, y0 - 0.05, 0.3, C.white, 0.34); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.68, y0 - 0.75, 0.2, 0.55, 0.28, C.white, 0); garland(t, F.f, s, y0 - 0.22, 0.34, 0.9, C.white, 0.04); } } };
  /** the white stone frame round the first-floor window, a pediment on its top */
  const frame = (t: BuildingTools, F: FR, s: number) => { for (const sg of [-1, 1]) { slab(t, F.f, s + sg * 0.86, 4.7, 0.28, 3.45, 0.12, C.white, 0); slab(t, F.f, s + sg * 0.86, 7.55, 0.22, 0.5, 0.22, C.white, 0); } slab(t, F.f, s, 4.7, 1.46, 0.5, 0.12, C.white, 0); slab(t, F.f, s, 7.78, 1.46, 0.4, 0.12, C.white, 0); corniceRun(t, F.f, s - 1.1, s + 1.1, 8.15, 0.15, 0.32, C.white); poly(t, F.f, s, 8.3, [[-1.1, 0], [1.1, 0], [0, 0.5]], 0.24, C.white, 0); slab(t, F.f, s, 8.86, 1.6, 0.13, 0.16, C.white, 0); };
  const f11 = front('n211', L11, [[99, C.brown]], [...[2.4, 5.15, 7.45].flatMap(s => y11.map(y => at(s, 1.24, y, SASH(2, 2), seg(y[1])))), shopBay(0.95, 4.2, [0.12, 3.05], [3.85, 4.35]), shopBay(4.45, 7.6, [0.12, 3.05], [3.85, 4.35])], (t, F) => {
    top11(t, F, [[3.85, 6.45]], [2.3, 7.4]); heads(t, F, 2.4, true); heads(t, F, 7.45, true); frame(t, F, 5.15); archBand(t, F, 5.15, 11.44, 1.65, 0.16, C.brown, 0.14, 0.12); for (const s of [3.95, 6.35]) slab(t, F.f, s, 12.1, 0.26, 1.15, 0.34, C.white, 0); for (let k = 0; k < 13; k++) slab(t, F.f, 0.5, 5.0 + k * 0.54, 0.6, 0.36, 0.07, C.brown, 0);
    slab(t, F.f, 4.3, 3.2, 6.7, 0.14, 1.0, C.awning, 0); slab(t, F.f, 4.3, 3.02, 6.7, 0.24, 0.05, C.awning, 0.95); longBand(t, F, 0, F.len, 0.02, 0.32, 0.06, C.iron); dormer(t, F, 5.15, 14.0, 1.5, 0.75, TRIM, {round: true, out: 0.0}); drawHoistBeam(t, F, 5.15, 14.85, {c: C.white, reach: 1.7, out: 0.1});
  });
  const fk = front('n166', LK, [[99, C.brown]], [at(LK.L / 2, 1.0, [0.3, 3.6], DOOR(2.35))], (t, F) => { top11(t, F, [], []); longBand(t, F, 0, F.len, 3.75, 4.42, 0.1, C.iron); longBand(t, F, 0.2, F.len - 0.2, 0.02, 0.28, 0.3, C.hard); });
  const fs = front('n116', LS, [[99, C.brown]], [...y11.map(y => at(1.1, 1.24, y, SASH(2, 2), seg(y[1]))), ...cells([4.85, 6.7], 1.1, [pair(5.1, 7.3), pair(8.35, 10.05)], SASH(2, 2)), at(4.6, 0.6, [10.85, 11.95], SASH(1, 2)), at(5.75, 1.2, [10.85, 11.95], SASH(2, 1)), at(6.95, 0.6, [10.85, 11.95], SASH(1, 2)), at(1.55, 2.6, [0.45, 3.5], SASH(1, 2)), at(4.6, 2.7, [0.45, 3.5], SASH(1, 2)), at(6.75, 0.95, [0.1, 3.4], DOOR(2.35))], (t, F) => {
    top11(t, F, [[4.2, 7.9]], [1.1]); frame(t, F, 1.1); archBand(t, F, 1.1, 11.44, 1.65, 0.16, C.brown, 0.14, 0.12); for (let k = 0; k < 13; k++) slab(t, F.f, 3.35, 5.0 + k * 0.54, 0.6, 0.36, 0.07, C.brown, 0); for (const s of [4.85, 6.7]) for (const y of [4.98, 8.23]) slab(t, F.f, s, y, 1.3, 0.12, 0.14, C.white, 0); slab(t, F.f, 5.75, 10.72, 3.2, 0.12, 0.14, C.white, 0);
    longBand(t, F, 0, 7.8, 3.75, 4.42, 0.12, C.iron); for (const s of [0.13, 3.05, 6.12]) slab(t, F.f, s, 0.02, 0.2, 3.7, 0.1, C.white, 0);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 5.5, eaves: 12.5, ridge: 13.6, run: 2, street: {a: L3.A, n: L3.N}}, 1: {depth: 7, eaves: 12.5, ridge: 14.4, run: 2.5, street: {a: L5.A, n: L5.N}}, 2: {depth: 8, eaves: 13.95, ridge: 16.6, run: 3, street: {a: L11.A, n: L11.N}},
  }, {walls: [C.cream, C.cream, C.brown], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.white, C.white, C.white, C.iron]}, [f3, f5, f11, fk, fs], [L3, L5, L11, LK, LS]);
}
