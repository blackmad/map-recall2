import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun, garland, gableFace} from './canal-gables';
import {archBand, at, ironRail, leafOver, lightRow, quayRow, raiseRow, ribbon, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import source from './damstraat-1-7-footprints.json';

/**
 * Damstraat 1-7 (building coverage block F, 2026-12-22): four wide fronts on the north side, 48 m, with live shops on the street floor
 * (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (recording_2025-06-16_06-42-40,
 * June 2025). The fronts bend up to 0.9 m out of one line, so every height is brought back to its own front's distance and checked against
 * 3DBAG's eaves. From the left:
 *  - 1: white stucco, moulded heads with a carved leaf over the windows, black cafe front;
 *  - 3: the white Hotel Doria, one floor of glass over the shops, a heavy grey cornice that steps forward three times;
 *  - 5: white stucco with arched heads and garlands under the cornice, a black steel front of two floors;
 *  - 7: a low Art Nouveau shop house, white glazed brick round three floors of red timber windows, white dormer.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {stucco: 'ochre', glazed: 'sandstone', red: 'red', sash: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD} = windowKinds(C.dark, C.dark), {SASH: SASHG} = windowKinds(C.sash, C.dark), {SASH: SASHR} = windowKinds(C.red, C.dark);
type V = [number, number];

export function buildDamstraat17(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, A: V = [-9.883, -0.4], B: V = [-0.363, 5.759], D: V = [12.169, 13.811], E: V = [20.812, 18.6], G: V = [31.126, 24.097], q = quayRow(raw, A, G);
  // the fronts bend, so every house stands on its own street line; the outlines are BAG's, without its 19 cm stub between 1 and 3 and with one shared corner between 3 and 5
  const rings: number[][][] = [raw.nativeRings[0], raw.nativeRings[1].filter(p => p[0] !== -0.243), raw.nativeRings[2].map(p => (p[1] === 13.812 ? D : p)), raw.nativeRings[3]];
  const [L1, L3, L5, L7] = [line(A, B), line(B, D), line(D, E), line(E, G)];

  // ---- 1: moulded heads
  const s1 = [0.68, 2.08, 3.85, 5.75, 8.0], w1 = [0.78, 1.08, 1.1, 1.1, 1.12], r1 = [pair(4.95, 7.05), pair(8.3, 10.15), pair(11.45, 13.3)];
  const f1 = front('n211', L1, [[4.05, C.iron], [99, C.stucco]], [...s1.flatMap((s, i) => cells([s], w1[i], r1, SASH(2, 2))), ...cells([10.05], 0.9, r1, SASH(2, 2)), ...s1.map((s, i) => at(s, w1[i], [15.0, 15.62], SASH(i ? 3 : 2, 1))), at(10.05, 0.9, [15.0, 15.62], SASH(2, 1)),
    shopBay(0.35, 4.05, [0.12, 3.45], [3.56, 3.98]), at(4.95, 1.1, [0.1, 3.4], DOOR(2.5)), shopBay(6.05, 8.4, [0.12, 3.45], [3.56, 3.98]), at(10.45, 0.85, [0.1, 3.4], DOOR(2.4))], (t, F) => {
    shopFrame(t, F, [3.5, 4.05, 4.12], [[0.15, 0.26], [4.2, 0.2], [5.82, 0.26], [8.6, 0.26], [F.len - 0.15, 0.26]], {pier: C.iron, fascia: C.iron, cornice: C.white}, {proj: 0.2}); longBand(t, F, 0, F.len, 4.12, 4.55, 0.12, C.white); 
    s1.forEach((s, i) => r1.forEach(([y0, y1]) => { const w = w1[i]; for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.1), y0, 0.13, y1 - y0 + 0.06, 0.07, C.white, 0); archBand(t, F, s, y1 + 0.05, w + 0.34, 0.16, C.white, 0.14, 0.12); leafOver(t, F, s, y1 + 0.2, C.white); }));
    for (const [y, h] of [[4.78, 0.12], [8.1, 0.13], [11.25, 0.13], [14.78, 0.13]] as const) longBand(t, F, 0, 9.0, y, y + h, 0.14, C.iron); for (const [y0, y1] of [...r1, pair(15.0, 15.62)]) { slab(t, F.f, 10.05, y0 - 0.12, 1.15, 0.12, 0.14, C.iron, 0); archBand(t, F, 10.05, y1 + 0.06, 1.05, 0.1, C.white, 0.14, 0.08); } s1.forEach((s, i) => archBand(t, F, s, 15.68, w1[i] + 0.1, 0.12, C.white, 0.14, 0.08));
    for (const s of [0.1, 1.38, 2.95, 4.8, 6.75, 8.85]) for (const y of [7.78, 10.93]) slab(t, F.f, s, y, 0.12, 0.32, 0.12, C.white, 0); for (const s of [1.38, 4.8, 6.75]) for (const y of [7.6, 10.72, 14.2]) slab(t, F.f, s, y - 0.18, 0.16, 0.16, 0.06, C.iron, 0);
    for (const s of [9.15, F.len - 0.2]) for (let k = 0; k < 26; k++) slab(t, F.f, s, 4.62 + k * 0.42, 0.36, 0.36, 0.055, C.white, 0); slab(t, F.f, 5.75, 8.18, 1.45, 0.09, 0.5, C.iron, 0); ironRail(t, F, 5.75, 1.4, 8.3, 0.85, C.iron, 0.42); for (const sg of [-1, 1]) slab(t, F.f, 5.75 + sg * 0.69, 9.13, 0.05, 0.05, 0.44, C.iron, 0);
    longBand(t, F, 0, F.len, 16.0, 16.15, 0.14, C.white); longBand(t, F, 0, F.len, 16.15, 16.75, 0.06, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 16.75, 0.75, 0.55, C.white); for (const s of [9.15, F.len - 0.2]) { slab(t, F.f, s, 16.0, 0.6, 0.8, 0.24, C.white, 0); corniceRun(t, F.f, s - 0.32, Math.min(F.len, s + 0.32), 16.82, 0.72, 0.72, C.white); } for (const s of [0.6, 2.4]) drawHoistBeam(t, F, s, 15.98, {c: C.white, reach: 1.1, out: 0.16});
  });

  // ---- 3: Hotel Doria
  const s3 = [1.6, 4.45, 7.42, 10.35, 13.3], glass3 = [[0.65, 4.9], [5.55, 9.35], [9.85, 14.3]] as V[];
  const f3 = front('n213', L3, [[4.35, C.stucco], [99, C.stucco]], [...cells(s3, 1.24, [pair(8.95, 11.0), pair(12.1, 13.95)], SASHG(2, 2), 0.14), ...glass3.map(([a, c]) => at((a + c) / 2, c - a, [5.1, 7.95], SASHG(5, 2))),
    shopBay(0.65, 4.85, [0.12, 2.72], [2.8, 3.1]), shopBay(5.35, 8.05, [0.12, 2.72], [2.8, 3.1]), at(8.75, 0.95, [0.1, 2.72], DOOR(2.25)), shopBay(9.75, 12.45, [0.12, 2.72], [2.8, 3.1]), at(13.5, 1.35, [0.1, 2.72], DOOR(2.25))], (t, F) => {
    shopFrame(t, F, [2.77, 3.14, 3.2], [[0.3, 0.5], [5.1, 0.34], [9.42, 0.3], [12.62, 0.2], [F.len - 0.32, 0.5]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.16}); for (const [a, c] of [[0.7, 9.2], [9.8, 12.5]]) { slab(t, F.f, (a + c) / 2, 3.2, c - a, 0.12, 0.85, C.red, 0); slab(t, F.f, (a + c) / 2, 3.0, c - a, 0.24, 0.05, C.red, 0.8); }
    poly(t, F.f, 13.5, 3.3, [[-0.95, 0], [0.95, 0], [0.85, 0.85], [-0.85, 0.85]], 0.75, C.red, 0); for (const [a, c, n] of [[0.65, 4.85, 4], [5.35, 9.2, 4], [9.8, 12.45, 3]]) lightRow(t, F, a, c, 3.36, 4.22, n, {frame: C.white, light: C.dark}); longBand(t, F, 0, F.len, 4.35, 4.5, 0.12, C.white);
    for (const [a, c] of glass3) { slab(t, F.f, (a + c) / 2, 4.86, c - a + 0.1, 0.16, 0.16, C.hard, 0); slab(t, F.f, (a + c) / 2, 7.98, c - a + 0.1, 0.12, 0.12, C.sash, 0); } for (const s of [0.3, 5.22, 9.6, F.len - 0.3]) slab(t, F.f, s, 4.5, 0.36, 3.85, 0.1, C.white, 0); longBand(t, F, 0, F.len, 8.35, 8.55, 0.2, C.white);
    for (const s of s3) for (const [y0, y1] of [[8.95, 11.0], [12.1, 13.95]]) { slab(t, F.f, s, y0 - 0.14, 1.6, 0.14, 0.2, C.hard, 0); archBand(t, F, s, y1 + 0.04, 1.7, 0.2, C.white, 0.12, 0.16); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.75, y0, 0.16, y1 - y0 + 0.04, 0.06, C.white, 0); }
    for (const s of [3.02, 5.93, 8.88, 11.83]) { slab(t, F.f, s, 10.65, 0.3, 0.3, 0.12, C.sash, 0); slab(t, F.f, s, 10.1, 0.08, 0.6, 0.07, C.sash, 0); for (let k = 0; k < 6; k++) slab(t, F.f, s - 0.45 + k * 0.18, 8.75, 0.06, 0.42, 0.06, C.hard, 0); longBand(t, F, s - 0.55, s + 0.55, 9.18, 9.26, 0.08, C.hard); }
    for (const s of [0.4, 2.75, 3.3, 5.65, 6.2, 8.6, 9.15, 11.55, 12.1, F.len - 0.4]) for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) slab(t, F.f, s + (k - 1) * 0.13, 13.35 + j * 0.22, 0.09, 0.17, 0.06, C.hard, 0);
    longBand(t, F, 0, F.len, 14.3, 14.45, 0.12, C.white); longBand(t, F, 0, F.len, 14.45, 14.95, 0.07, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 14.95, 1.1, 0.7, C.hard); for (const s of [s3[0], s3[2], s3[4]]) { const x0 = Math.max(0, s - 1.5), x1 = Math.min(F.len, s + 1.5); corniceRun(t, F.f, x0, x1, 15.05, 1.15, 0.92, C.hard); longBand(t, F, x0 + 0.1, x1 - 0.1, 14.5, 14.98, 0.2, C.hard); slab(t, F.f, s, 16.2, 1.8, 0.62, 0.55, C.hard, 0); corniceRun(t, F.f, s - 0.98, s + 0.98, 16.82, 0.28, 0.72, C.hard); for (let k = 0; k < 7; k++) slab(t, F.f, s - 0.72 + k * 0.24, 16.3, 0.12, 0.42, 0.06, C.white, 0.55); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 1.25, 14.55, 0.2, 0.2, 0.06, C.sash, 0.2); } drawHoistBeam(t, F, 1.6, 17.0, {c: C.hard, reach: 1.2, out: 0.5});
  });

  // ---- 5: the steel front
  const s5 = [1.32, 3.72, 6.1, 8.35], bay5 = [[0.35, 3.2], [3.5, 6.1], [6.4, 8.95]] as V[];
  const f5 = front('n209', L5, [[8.05, C.iron], [99, C.stucco]], [...cells(s5, 1.2, [pair(8.95, 10.55), pair(11.6, 13.2)], SASHD(2, 2), 0.2), ...bay5.map(([a, c]) => at((a + c) / 2, c - a, [4.7, 7.55], SASHD(2, 1))), ...bay5.map(([a, c]) => shopBay(a, c, [0.12, 3.55], [3.86, 4.3]))], (t, F) => {
    for (const s of [0.18, 3.35, 6.25, 9.1]) { slab(t, F.f, s, 0.02, 0.24, 8.0, 0.14, C.iron, 0); for (const y of [4.42, 7.7]) slab(t, F.f, s, y, 0.34, 0.22, 0.2, C.iron, 0); } longBand(t, F, 0, 9.2, 3.62, 4.38, 0.08, C.iron); longBand(t, F, 0, 9.2, 4.44, 4.62, 0.18, C.iron); longBand(t, F, 0, 9.2, 7.62, 8.02, 0.1, C.hard);
    slab(t, F.f, F.len - 0.33, 0.02, 0.6, 8.05, 0.1, C.white, 0); slab(t, F.f, F.len - 0.33, 7.1, 0.4, 1.0, 0.24, C.white, 0); poly(t, F.f, F.len - 0.33, 8.75, [[-0.24, 0], [0.24, 0], [0.2, 0.22], [0, 0.42], [-0.2, 0.22]], 0.3, C.white, 0);
    longBand(t, F, 0, F.len, 8.08, 8.3, 0.12, C.white); for (let k = 0; k < 24; k++) slab(t, F.f, 0.2 + k * (F.len - 0.4) / 23, 8.3, 0.18, 0.16, 0.26, C.white, 0); corniceRun(t, F.f, 0.02, F.len - 0.02, 8.46, 0.26, 0.36, C.white);
    for (const s of s5) for (const [y0, y1] of [[8.95, 10.55], [11.6, 13.2]]) { archBand(t, F, s, y1 + 0.02, 1.55, 0.24, C.white, 0.13, 0.12); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.7, y0, 0.14, y1 - y0 + 0.02, 0.07, C.white, 0); ironRail(t, F, s, 1.15, y0 + 0.2, 0.02, C.iron, 0.02); } longBand(t, F, 0, F.len, 11.28, 11.45, 0.14, C.hard);
    for (const y of [9.3, 9.85, 10.4, 11.9, 12.5, 13.1]) for (const s of [0.25, 2.52, 4.91, 7.22, 9.45]) slab(t, F.f, s, y, 0.62, 0.05, 0.045, C.hard, 0);
    longBand(t, F, 0, F.len, 13.75, 13.98, 0.14, C.white); for (const s of [0.3, 2.2, 2.85, 4.6, 5.25, 6.85, 7.5, 9.1, 9.62]) { slab(t, F.f, s, 14.0, 0.22, 1.0, 0.26, C.white, 0); slab(t, F.f, s, 14.45, 0.26, 0.55, 0.52, C.white, 0); } for (const s of [1.25, 3.72, 6.05, 8.3]) ribbon(t, F, Array.from({length: 9}, (_, k): V => [s + 0.58 * (k / 4 - 1), 14.62 - 0.36 * Math.sin(k * Math.PI / 8)]), 0.16, 0.12, C.hard, 0);
    corniceRun(t, F.f, 0.02, F.len - 0.02, 15.0, 0.55, 0.72, C.white); slab(t, F.f, 4.95, 15.5, 4.1, 0.72, 0.5, C.white, -0.5); longBand(t, F, 2.8, 7.1, 16.22, 16.36, 0.14, C.white); for (const s of [3.75, 4.95, 6.15]) slab(t, F.f, s, 15.68, 0.95, 0.4, 0.05, C.stucco, 0);
  });

  // ---- 7: red timber
  const z7 = [[0.55, 4.45], [4.68, 6.98], [7.2, 10.75]] as V[], mid = ([a, c]: V) => (a + c) / 2;
  const f7 = front('n208', L7, [[99, C.glazed]], [...z7.flatMap((z, i) => [at(mid(z), z[1] - z[0], [5.05, 7.95], SASHR(2, 1)), at(mid(z), z[1] - z[0], [8.75, 11.25], SASHR(i === 1 ? 3 : 2, 1))]), shopBay(0.55, 4.45, [0.12, 3.75], [3.86, 4.24]), at(5.83, 1.85, [0.1, 3.75], DOOR(2.5)), shopBay(7.2, 10.75, [0.12, 3.75], [3.86, 4.24])], (t, F) => {
    longBand(t, F, 0.5, 10.8, 3.8, 4.32, 0.09, C.red); longBand(t, F, 0, F.len, 4.34, 4.7, 0.1, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 4.7, 0.24, 0.34, C.white); longBand(t, F, 0, F.len, 8.12, 8.55, 0.14, C.white);
    for (const s of [0.27, 10.98, F.len - 0.18]) { const w = s > 11 ? 0.32 : 0.4; for (const [y0, y1] of [[0.02, 4.3], [4.96, 8.1], [8.57, 11.3]]) slab(t, F.f, s, y0, w, y1 - y0, 0.1, C.glazed, 0); for (const y of [7.0, 10.4]) slab(t, F.f, s, y, w, 0.3, 0.16, C.hard, 0); } for (const s of [4.565, 7.09]) for (const [y0, y1] of [[0.12, 3.8], [4.96, 8.1], [8.57, 11.3]]) slab(t, F.f, s, y0, 0.2, y1 - y0, 0.14, C.red, 0);
    // arched bars and slats before the glass of the two shop-window bays
    for (const [i, [a, c]] of z7.entries()) if (i !== 1) for (const half of [0, 1]) { const x0 = a + half * (c - a) / 2, w = (c - a) / 2; ribbon(t, F, Array.from({length: 7}, (_, k): V => [x0 + 0.05 + (w - 0.1) * k / 6, 10.3 + 0.3 * Math.sin(k * Math.PI / 6)]), 0.08, 0.08, C.red, -0.12); for (const u of [0.18, 0.34, 0.66, 0.82]) slab(t, F.f, x0 + w * u, 10.65, 0.05, 0.6, 0.07, C.red, -0.12); slab(t, F.f, x0 + w / 2, 9.2, w, 0.07, 0.08, C.red, -0.12); slab(t, F.f, x0 + w / 2, 7.4, w * 0.5, 0.06, 0.08, C.red, -0.12); for (const sg of [-1, 1]) { slab(t, F.f, x0 + w / 2 + sg * w * 0.25, 7.42, 0.06, 0.52, 0.07, C.red, -0.12); ribbon(t, F, sg < 0 ? [[x0 + 0.04, 7.0], [x0 + w * 0.12, 7.05], [x0 + w * 0.17, 7.4], [x0 + w * 0.25, 7.5]] : [[x0 + w * 0.75, 7.5], [x0 + w * 0.83, 7.4], [x0 + w * 0.88, 7.05], [x0 + w - 0.04, 7.0]], 0.06, 0.07, C.red, -0.12); } }
    for (const [a, c] of z7) for (const y of [5.3, 11.0]) slab(t, F.f, (a + c) / 2, y, c - a, 0.06, 0.08, C.red, -0.12); slab(t, F.f, 5.83, 8.7, 2.5, 0.1, 0.5, C.white, 0); ironRail(t, F, 5.83, 2.45, 8.8, 0.8, C.white, 0.42);
    longBand(t, F, 0, F.len, 11.3, 11.52, 0.1, C.white); for (let k = 0; k < 20; k++) slab(t, F.f, 0.25 + k * (F.len - 0.5) / 19, 11.42, 0.12, 0.26, k % 3 ? 0.3 : 0.4, C.white, 0); corniceRun(t, F.f, 0.02, F.len - 0.02, 11.68, 0.32, 0.5, C.white);
    for (const s of [1.4, 3.4, 8.3, 10.2]) poly(t, F.f, s, 12.0, [[-0.2, 0], [0.2, 0], [0.2, 0.18], [0.08, 0.34], [-0.08, 0.34], [-0.2, 0.18]], 0.16, C.white, 0.05); longBand(t, F, 0, F.len, 12.0, 12.14, 0.1, C.white);
    gableFace(t, F.f, [[4.55, 12.0], [7.1, 12.0], [6.95, 13.0], [6.78, 14.05], [4.88, 14.05], [4.7, 13.0]], 0.9, C.glazed, 0.05, [{s: 5.83, w: 1.35, y: [12.2, 13.25], frame: C.red, cols: 3, rows: 2, glass: C.red, depth: 0.1}]); slab(t, F.f, 5.83, 14.05, 2.1, 0.14, 1.1, C.white, -0.95); for (const sg of [-1, 1]) slab(t, F.f, 5.83 + sg * 0.95, 14.19, 0.14, 0.14, 0.14, C.white, -0.05); slab(t, F.f, 5.83, 13.42, 1.5, 0.12, 0.12, C.white, 0.05);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 9, eaves: 17.45, ridge: 19.2, run: 3.5, street: {a: L1.A, n: L1.N}}, 1: {depth: 11, eaves: 16.05, ridge: 18.6, run: 2.2, street: {a: L3.A, n: L3.N}}, 2: {depth: 11, eaves: 15.45, ridge: 17.3, run: 2.5, street: {a: L5.A, n: L5.N}}, 3: {depth: 11, eaves: 11.95, ridge: 14.8, run: 4, street: {a: L7.A, n: L7.N}},
  }, {walls: [C.stucco, C.stucco, C.stucco, C.glazed], roof: C.slate, ledge: C.white, frame: C.frame, doors: ['gold', C.hard, C.iron, C.red]}, [f1, f3, f5, f7], [L1, L3, L5, L7]);
}
