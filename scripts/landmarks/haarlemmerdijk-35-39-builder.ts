import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, faceWindow, front, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun, gableFace, gableSeat, leaf, type V2} from './canal-gables';
import {archBand, at, entablature, ironRail, joinRow, quayRow, raiseRow, ribbon, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-35-39-footprints.json';

/**
 * Haarlemmerdijk 35-39 (building coverage block F, 2026-12-22): three houses on the south-west side, 12 m, with live shops on the street floor
 * (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (b_20241211_1256_Track12,
 * December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 35: painted red brick, wide white cornice, cream shop front;
 *  - 37: white front of 1905 with two balconies between wide windows, a glazed loft under a deep canopy, dark teal shop front;
 *  - 39: the fish and fruit shop of 1896: a stone arch with red woodwork, tile pictures, cream plaster with red bands under a stepped top.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b35: 'red', band: 'pink', cream: 'ochre', wood: 'gold', grey: 'greyBrick', teal: 'green', tile: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {SASH: SASHT} = windowKinds(C.teal, C.dark), {DOOR: DOORW} = windowKinds(C.wood, C.dark);
const arc = (s: number, y: number, rx: number, ry: number, n = 12): V2[] => Array.from({length: n + 1}, (_, k): V2 => [s - rx * Math.cos(k * Math.PI / n), y + ry * Math.sin(k * Math.PI / n)]);
const balcony = (b: BuildingTools, F: FR, s: number, w: number, y: number, h: number, out: number, slabCol: Col) => { slab(b, F.f, s, y - 0.14, w, 0.14, out, slabCol, 0); ironRail(b, F, s, w - 0.06, y + 0.04, h, C.iron, out - 0.08); for (const sg of [-1, 1]) for (const dy of [0.04, h + 0.04]) slab(b, F.f, s + sg * (w / 2 - 0.05), y + dy, 0.05, 0.05, out - 0.05, C.iron, 0.01); };

export function buildHaarlemmerdijk3539(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [4.36, -2.36], [-4.46, -10.5]), {L0, P, rings} = q;
  joinRow(q, rings, [0, 1, 2]);
  const X = [0, 3.82, 7.94, 12.01];

  // ---- 35
  const H35 = q.house(rings[0], X[0], X[1]), b35 = [0.88, 2.74], y35 = [pair(4.42, 6.25), pair(6.98, 8.68)];
  const f35 = front('n43', H35.L, [[3.98, C.white], [99, C.b35]], [...cells(b35, 1.1, y35, SASHD(1, 2)), at(0.52, 0.86, [0.1, 2.72], DOORD(2.2)), shopBay(1.6, 3.42, [0.62, 2.8], [2.98, 3.5])], (t, F) => {
    shopFrame(t, F, [2.88, 3.68, 3.96], [[1.28, 0.5], [F.len - 0.16, 0.3]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.24}); slab(t, F.f, 2.5, 0.05, 1.8, 0.5, 0.12, C.white, 0);
    for (const s of b35) for (const [y0, y1] of y35) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.6, y0 - 0.02, 0.1, y1 - y0 + 0.04, 0.05, C.white, 0); slab(t, F.f, s, y1 + 0.02, 1.3, 0.1, 0.05, C.white, 0); slab(t, F.f, s, y0 - 0.13, 1.34, 0.11, 0.12, C.white, 0); }
    entablature(t, F, [9.28, 9.72, 10.35], C.white, {proj: 0.58}); slab(t, F.f, 1.95, 10.36, 0.8, 0.55, 0.9, C.dark, -0.95); slab(t, F.f, 1.95, 10.91, 1.05, 0.12, 1.15, C.white, -1.05); drawHoistBeam(t, F, 1.95, 11.05, {c: C.hard, reach: 1.4, out: 0.1});
  });

  // ---- 37: balconies and the glazed loft
  const H37 = q.house(rings[1], X[1], X[2]), a37 = 1.98, wing37 = [0.75, 3.18];
  const f37 = front('n43', H37.L, [[3.92, C.teal], [99, C.white]], [
    ...wing37.flatMap(s => [at(s, 0.72, [4.05, 5.92], SASHD(1, 2)), at(s, 0.72, [7.02, 8.88], SASHD(1, 2)), at(s, 0.72, [10.05, 11.95], SASHD(1, 2))]), at(a37, 1.26, [4.05, 5.92], SASHD(2, 2)), at(a37, 1.26, [6.84, 8.88], SASHD(2, 2)), at(a37, 1.26, [9.9, 11.95], SASHD(2, 2)),
    at(0.55, 0.62, [0.1, 2.35], DOORD(2.0)), shopBay(1.05, 2.92, [0.7, 2.98], [3.42, 3.76], 0.16), at(3.4, 0.62, [0.1, 2.35], DOORD(2.0))], (t, F) => {
    longBand(t, F, 0, F.len, 3.3, 3.84, 0.12, C.teal); longBand(t, F, 0, F.len, 3.84, 3.96, 0.28, C.teal); for (const s of [0.1, 0.96, 3.0, F.len - 0.1]) { slab(t, F.f, s, 0.02, 0.16, 3.26, 0.13, C.teal, 0); slab(t, F.f, s, 0.45, 0.07, 1.9, 0.17, C.tile, 0); } for (const s of [0.55, 3.4]) slab(t, F.f, s, 2.42, 0.7, 0.62, 0.07, C.iron, 0); slab(t, F.f, 1.98, 0.02, 1.86, 0.62, 0.2, C.iron, 0); longBand(t, F, 0.9, 3.06, 3.02, 3.12, 0.16, C.white);
    for (const s of [0.2, 1.23, 2.73, 3.72]) for (const [y0, y1] of [[4.02, 5.95], [6.98, 8.92], [10.0, 11.98]]) slab(t, F.f, s, y0, 0.18, y1 - y0, 0.09, C.white, 0); for (const y of [5.32, 8.3, 11.15]) for (const s of [0.75, a37, 3.18]) slab(t, F.f, s, y, s === a37 ? 1.26 : 0.72, 0.1, 0.05, C.white, -0.06);
    longBand(t, F, 0, F.len, 6.02, 6.1, 0.05, C.hard); longBand(t, F, 0, F.len, 6.74, 6.86, 0.12, C.white); longBand(t, F, 0, F.len, 9.72, 9.86, 0.12, C.white); longBand(t, F, 0, F.len, 3.96, 4.03, 0.12, C.white);
    for (const y of [6.8, 9.8]) { balcony(t, F, a37, 1.8, y, 0.86, 0.62, C.white); for (const sg of [-1, 1]) for (const [dy, d] of [[0.14, 0.5], [0.42, 0.32], [0.72, 0.18]]) slab(t, F.f, a37 + sg * 0.78, y - dy - 0.28, 0.14, 0.3, d, C.white, 0); }
    // the loft: rounded shoulders, three lights, a canopy far over the street
    entablature(t, F, [12.02, 12.2, 12.42], C.white, {proj: 0.26}); gableFace(t, F.f, [[0.62, 12.4], [3.34, 12.4], [3.34, 14.15], [0.62, 14.15]], 0.35, C.white, 0.05, [-1, 0, 1].map(k => ({s: a37 + k * 0.82, w: 0.66, y: [12.55, 14.0] as [number, number], cols: 1, rows: 2, frame: C.dark, depth: 0.05})));
    ironRail(t, F, a37, 2.6, 12.56, 0.5, C.iron, 0.1); slab(t, F.f, a37, 14.15, 3.7, 0.12, 2.3, C.white, -1.45); slab(t, F.f, a37, 14.27, 3.5, 0.1, 2.2, C.slate, -1.45); for (const k of [-1.5, -0.5, 0.5, 1.5]) slab(t, F.f, a37 + k * 0.84, 13.98, 0.1, 0.17, 0.78, C.white, 0.02); drawHoistBeam(t, F, a37 + 0.1, 14.5, {c: C.white, reach: 1.2, out: 0.1});
  });

  // ---- 39: Visch & Fruithandel
  const H39 = q.house(rings[2], X[2], X[3]), a39 = 2.0, a9 = 3.02;
  const f39 = front('n43', H39.L, [[0.72, C.grey], [4.4, C.grey], [99, C.cream]], [at(a39, 1.26, [4.72, 6.72], SASHT(2, 2)), at(a39, 1.3, [7.5, 9.58], SASHT(2, 2), {head: {spring: 9.36, segmental: true}}), 
    at(0.6, 0.74, [0.2, 2.5], DOORW(2.05)), shopBay(1.16, 3.58, [0.78, 2.75], [2.86, 3.3], 0.12)], (t, F) => {
    // the stone arch and its red woodwork
    poly(t, F.f, 0, 0, [[0.24, 2.62], [3.62, 2.62], ...arc(1.93, 2.62, 1.69, 1.22).reverse()], 0.05, C.dark, 0); ribbon(t, F, arc(1.93, 2.62, 1.64, 1.16), 0.11, 0.1, C.wood); ribbon(t, F, arc(1.93, 2.66, 1.77, 1.33), 0.24, 0.16, C.grey); longBand(t, F, 0.2, 3.62, 2.52, 2.62, 0.1, C.wood); for (const s of [1.06, 1.72, 2.4, 3.04]) slab(t, F.f, s, 2.62, 0.06, [0.98, 1.1, 1.08, 0.8][[1.06, 1.72, 2.4, 3.04].indexOf(s)], 0.09, C.wood, 0); for (const s of [0.2, 1.04, 3.66]) slab(t, F.f, s, 0.7, 0.1, 1.85, 0.11, C.wood, 0); slab(t, F.f, 2.36, 0.66, 2.6, 0.12, 0.2, C.wood, 0); slab(t, F.f, 2.36, 0.03, 2.55, 0.6, 0.14, C.hard, 0);
    for (const s of [0.07, F.len - 0.18]) { slab(t, F.f, s, 0.03, s < 1 ? 0.14 : 0.32, 1.1, 0.18, C.grey, 0); slab(t, F.f, s, 1.15, s < 1 ? 0.12 : 0.24, 2.9, 0.1, C.hard, 0); }
    // tile pictures of a lobster and a fish under two stone peaks
    for (const [s, sg] of [[0.62, 1], [3.42, -1]] as const) { poly(t, F.f, s, 4.0, [[-0.42, 0.1], [0.42, sg > 0 ? 0.45 : 0.1], [0.42, 1.1], [0, 1.5], [-0.42, 1.1]], 0.05, C.tile, 0); ribbon(t, F, [[s - 0.56, 5.1], [s, 5.62], [s + 0.56, 5.1]], 0.12, 0.13, C.grey); leaf(t, F.f, s + sg * 0.1, 4.5, 0.8, 0.26, Math.PI / 2 + sg * 0.3, 0.05, sg > 0 ? C.wood : C.cream, 0.05); }
    slab(t, F.f, a39, 4.5, 1.7, 0.16, 0.16, C.grey, 0); for (const sg of [-1, 1]) slab(t, F.f, a39 + sg * 0.95, 4.2, 0.3, 0.42, 0.12, C.grey, 0); for (const sg of [-1, 1]) slab(t, F.f, a39 + sg * 0.68, 4.72, 0.09, 2.0, 0.06, C.teal, 0); ironRail(t, F, a39, 1.26, 4.75, 0.72, C.teal, 0.1);
    // the name band between two painted fields
    longBand(t, F, 0.24, F.len - 0.06, 6.84, 7.34, 0.06, C.band); letters(t, F.f, 'VISCH & FRUITHANDEL', a39, 6.99, 0.06, 0.024, 0.02, C.cream); for (const s of [0.42, F.len - 0.28]) slab(t, F.f, s, 6.9, 0.32, 0.36, 0.11, C.tile, 0); slab(t, F.f, a39, 7.34, 1.6, 0.12, 0.13, C.dark, 0); ironRail(t, F, a39, 1.3, 7.52, 0.72, C.teal, 0.1);
    for (const s of [0.78, 3.32]) for (const [y, h] of [[5.75, 0.62], [7.55, 0.62]]) { leaf(t, F.f, s, y + 0.06, h * 0.85, 0.2, Math.PI / 2, 0.03, C.band, 0); for (const sg of [-1, 1]) leaf(t, F.f, s, y + 0.1, h * 0.55, 0.12, Math.PI / 2 - sg * 0.8, 0.03, C.band, 0); }
    archBand(t, F, a39, 9.62, 1.75, 0.2, C.band, 0.2, 0.07); for (const [x0, x1] of [[0.03, 1.1], [2.9, F.len - 0.02]]) longBand(t, F, x0, x1, 9.6, 9.76, 0.07, C.band); longBand(t, F, 1.7, F.len - 0.02, 10.12, 10.22, 0.11, C.band); slab(t, F.f, a9, 10.28, 1.3, 0.12, 0.14, C.dark, 0); ironRail(t, F, a9, 1.02, 10.45, 0.7, C.teal, 0.1); archBand(t, F, a9, 12.5, 1.45, 0.22, C.band, 0.2, 0.09);
    for (const y of [8.2, 5.95]) slab(t, F.f, 0.2, y, 0.3, 0.14, 0.12, C.hard, 0);
    // the low side with its two round lights, and the dark edge of the high top
    gableFace(t, F.f, [[0.03, 9.98], [1.82, 9.98], [1.82, 11.7], [1.6, 11.25], [1.3, 11.1], [0.22, 11.1], [0.22, 10.9], [0.03, 10.9]], 0.35, C.cream, 0.04, []); for (const s of [0.52, 0.96]) poly(t, F.f, s, 10.15, [[-0.13, 0], [0.13, 0], ...arc(0, 0.55, 0.13, 0.13, 6).reverse()], 0.05, C.slate, 0.03); ribbon(t, F, [[0.2, 11.14], [1.3, 11.14], [1.62, 11.3], [1.84, 11.75]], 0.1, 0.42, C.hard, -0.28);
    // the high right half is a block of its own on the flat roof
    gableFace(t, F.f, [[1.84, 9.98], [F.len - 0.03, 9.98], [F.len - 0.03, 13.5], [1.84, 13.5]], 6, C.cream, 0.05, []); for (const sg of [-1, 1]) faceWindow(t, F, a9 + sg * 0.27, 10.42, 0.46, 1.95, 0.05, {frame: C.teal, dark: C.dark}); slab(t, F.f, 2.95, 13.5, 2.3, 0.12, 6.2, C.slate, -6.08);
    slab(t, F.f, 1.96, 10.9, 0.24, 1.1, 0.16, C.hard, 0); slab(t, F.f, 1.96, 12.0, 0.18, 0.4, 0.12, C.hard, 0); corniceRun(t, F.f, 1.84, F.len - 0.02, 13.22, 0.34, 0.3, C.iron); for (const s of [1.88, F.len - 0.06]) slab(t, F.f, s, 11.9, 0.08, 1.35, 0.16, C.iron, 0); drawHoistBeam(t, F, a9 + 0.12, 13.02, {c: C.iron, reach: 1.2, out: 0.08});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 9, eaves: 10.3, ridge: 11.6, run: 3}, 1: {depth: 9, eaves: 12.4, ridge: 13.6, run: 3.5, steps: [gableSeat(P(X[1] + 0.62, 0), P(X[1] + 3.34, 0), 12.38)]}, 2: {depth: 9, eaves: 10.02, ridge: 10.08, run: 2},
  }, {walls: [C.b35, C.white, C.cream], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.wood]}, [f35, f37, f39], [L0]);
}
