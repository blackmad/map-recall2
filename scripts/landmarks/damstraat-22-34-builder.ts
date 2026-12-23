import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun, garland, gableFace} from './canal-gables';
import {cantedBayOn, facetFrame} from './canted-bay-kit';
import {cantedBayFacets} from '../../src/canalRecall/landmarks/cantedBay';
import {archBand, at, dormer, fan, headsAndSills, ironRail, jambBlocks, joinRow, lightRow, quayRow, raiseRow, ribbon, shellArch, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import source from './damstraat-22-34-footprints.json';

/**
 * Damstraat 22-34 (building coverage block F, 2026-12-22): seven fronts up to the alley, mostly of 1880-1925, 38 m, with live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (recording_2025-06-16_06-42-40, June 2025, 5.2 m away, at the scale
 * where neighbouring photos agree, 0.94); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 34: dark brown brick of the 1920s, a three-sided brick bay of two floors between ribbed piers;
 *  - 32: orange-brown brick with white blocks, a white hanging oriel with a balcony on top, a dormer with two shell arches;
 *  - 30: red-brown brick, stone bands and scrolled heads, a stone dormer with shell arches and a bowed top;
 *  - 28: brown brick, round and pointed window heads, a stepped gable with battlements;
 *  - 26: low grey-brown brick under a white cornice, loft dormer;
 *  - 24: white glazed brick, the front bows 30 cm forward (drawn as three flat faces), slotted parapet;
 *  - 22: white painted brick, dark windows, a deep black cornice on paired white brackets, black shop front.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  b34: 'bronze', b32: 'brick', b30: 'red', b28: 'pink', b26: 'greyBrick', glazed: 'concrete', paint: 'ochre', arch: 'green', band: 'sandstone', awning: 'blue', white: 'stone', hard: 'sandstone', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD} = windowKinds(C.dark, C.dark);
type V = [number, number];
const TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildDamstraat2234(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [7.002, -6.951], [-26.507, -24.671]), {L0, rings} = q; joinRow(q, rings, [0, 1, 2, 3, 4, 5]);
  // 22 and 24 are one pand with two fronts
  const cut = q.P(32.37, -0.17), back = q.P(32.37, -9.4);

  // ---- 34: the brick bay
  const H34 = q.house(rings[0], 0, 5.07), a34 = 2.55, bay34 = {t: a34, base: 3.0, front: 1.9, out: 0.6};
  const f34 = front('n28', H34.L, [[99, C.b34]], [at(1.45, 0.75, [11.15, 12.7], SASH(1, 2)), at(a34, 1.35, [11.15, 12.7], SASH(3, 2)), at(3.65, 0.75, [11.15, 12.7], SASH(1, 2)), shopBay(0.3, 3.75, [0.12, 3.3], [3.62, 4.12]), at(4.35, 0.85, [0.1, 3.3], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [3.35, 4.18, 4.3], [[0.13, 0.24], [3.84, 0.12], [F.len - 0.14, 0.24]], {pier: C.iron, fascia: C.iron, cornice: C.b34}, {proj: 0.2}); slab(t, F.f, 2.02, 2.95, 3.5, 0.24, 0.6, C.awning, 0.1);
    cantedBayOn(t, F.f, {plan: bay34, body: [4.4, 10.75], corbel: {y0: 4.12, foot: 0.86, colour: C.b34}, colours: {wall: C.b34, trim: C.b34, glass: 'glass', frame: C.frame},
      windows: [{y0: 4.6, y1: 6.3, cols: 2, rows: 2, rowWeights: [2, 1], sideCols: 1, margin: 0.14, out: 0.02}, {y0: 7.6, y1: 9.25, cols: 2, rows: 2, rowWeights: [2, 1], sideCols: 1, margin: 0.14, out: 0.02}],
      bands: [{y: 6.4, h: 0.12, d: 0.06}, {y: 7.38, h: 0.14, d: 0.09}, {y: 9.4, h: 0.12, d: 0.06}, {y: 10.35, h: 0.12, d: 0.06}, {y: 10.62, h: 0.18, d: 0.12}]});
    for (const x of [0.45, F.len - 0.42]) { slab(t, F.f, x, 4.3, 0.8, 9.75, 0.2, C.b34, 0); for (const sg of [-1, 1]) for (let k = 0; k < 10; k++) slab(t, F.f, x + sg * 0.3, 4.7 + k * 0.92, 0.13, 0.5, 0.06, C.b34, 0.2); slab(t, F.f, x, 14.05, 0.84, 0.16, 0.25, C.hard, 0); for (const sg of [-1, 0, 1]) slab(t, F.f, x + sg * 0.3, 14.21, 0.2, 0.18, 0.22, C.b34, 0); }
    longBand(t, F, 0.85, F.len - 0.82, 12.95, 13.1, 0.12, C.b34); gableFace(t, F.f, [[0.85, 13.1], [F.len - 0.82, 13.1], [F.len - 0.82, 13.75], [a34, 14.3], [0.85, 13.75]], 0.35, C.b34, 0.05);
    for (const sg of [-1, 1]) ribbon(t, F, sg < 0 ? [[0.85, 13.72], [a34, 14.27]] : [[a34, 14.27], [F.len - 0.82, 13.72]], 0.12, 0.2, C.hard, -0.05); drawHoistBeam(t, F, a34, 13.2, {c: C.iron, reach: 1.6, out: 0.06});
  });

  // ---- 32: white blocks, oriel and shell dormer
  const H32 = q.house(rings[1], 5.07, 10.02), b32 = [1.05, 2.58, 4.08], w32 = [1.02, 1.12, 0.92], r32 = [pair(4.55, 6.95), pair(7.9, 9.95), pair(10.95, 13.05)], a32 = 2.7;
  const f32 = front('n28', H32.L, [[4.05, C.iron], [99, C.b32]], [...b32.flatMap((s, i) => cells([s], w32[i], i === 1 ? r32.slice(1) : r32, SASH(1, 2), 0.24)), at(0.95, 0.85, [0.1, 3.2], DOOR(2.2)), shopBay(1.6, 3.55, [0.12, 3.2], [3.42, 3.95]), at(4.15, 0.75, [0.1, 3.2], DOOR(2.2))], (t, F) => {
    shopFrame(t, F, [3.25, 4.0, 4.14], [[0.25, 0.44], [1.5, 0.12], [3.66, 0.14], [F.len - 0.17, 0.3]], {pier: C.iron, fascia: C.iron, cornice: C.iron}, {proj: 0.22});
    b32.forEach((s, i) => r32.forEach(([y0, y1], j) => { if (i === 1 && !j) return; const w = w32[i]; archBand(t, F, s, y1 - 0.18, w + 0.16, 0.26, C.b32, 0.26, 0.07); poly(t, F.f, s, y1 + 0.04, [[-0.07, 0], [0.07, 0], [0.12, 0.42], [-0.12, 0.42]], 0.12, C.white, 0); for (const sg of [-1, 1]) poly(t, F.f, s + sg * (w / 2 + 0.12), y1 - 0.14, sg > 0 ? [[-0.09, 0], [0.09, -0.02], [0.16, 0.12], [0, 0.24]] : [[-0.09, -0.02], [0.09, 0], [0, 0.24], [-0.16, 0.12]], 0.1, C.white, 0); slab(t, F.f, s, y0 - 0.1, w + 0.14, 0.1, 0.12, C.white, 0); }));
    for (const y of [5.9, 6.65, 8.95, 9.6, 12.05, 12.75]) for (const [x0, x1] of [[0.02, 0.48], [1.62, 1.96], [3.2, 3.58], [4.6, F.len - 0.02]]) { if (y < 7 && x0 > 1 && x0 < 4) continue; longBand(t, F, x0, x1, y, y + 0.15, 0.05, C.white); }
    for (const y of [7.55, 10.62]) for (const [x0, x1] of y < 8 ? [[0, 1.9], [3.6, F.len]] : [[0, F.len]]) longBand(t, F, x0, x1, y, y + 0.17, 0.18, C.iron);
    const or = {t: 2.75, base: 1.62, front: 1.0, out: 0.6};
    cantedBayOn(t, F.f, {plan: or, body: [4.4, 7.0], corbel: {y0: 3.98, foot: 0.8, colour: C.white}, colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.white}, windows: [{y0: 4.62, y1: 6.7, cols: 1, rows: 2, rowWeights: [2.2, 1], sideCols: 1, margin: 0.1, out: 0.02}], bands: [{y: 4.42, h: 0.12, d: 0.07}, {y: 6.82, h: 0.12, d: 0.08}, {y: 6.95, h: 0.14, d: 0.16}]});
    for (const facet of cantedBayFacets(or)) { const G = {...F, f: facetFrame(F.f, facet)}, n = Math.round(facet.width / 0.2); slab(t, G.f, facet.width / 2, 7.85, facet.width, 0.1, 0.14, C.white, -0.08); for (let k = 0; k <= n; k++) slab(t, G.f, k * facet.width / n, 7.08, k % n ? 0.07 : 0.11, 0.78, k % n ? 0.07 : 0.11, C.white, -0.07); }
    longBand(t, F, 0, F.len, 13.62, 13.8, 0.14, C.iron); corniceRun(t, F.f, 0.02, F.len - 0.02, 13.8, 0.36, 0.42, C.iron);
    // the dormer: brick front, two lights under shells, a curled white gable
    slab(t, F.f, a32, 14.16, 2.0, 1.95, 1.5, C.b32, -1.5); for (const sg of [-1, 1]) { const s = a32 + sg * 0.47; faceWindow(t, F, s, 14.2, 0.62, 0.85, 0.0, {frame: C.frame, dark: C.dark}); slab(t, F.f, s, 15.18, 0.9, 0.12, 0.16, C.white, 0); shellArch(t, F, s, 15.32, 0.4, {field: C.white, rib: C.white}, 0.01); slab(t, F.f, a32 + sg * 0.95, 14.16, 0.14, 1.95, 0.12, C.white, 0); ribbon(t, F, sg > 0 ? [[a32 + 1.75, 14.2], [a32 + 1.35, 14.55], [a32 + 1.12, 15.2], [a32 + 1.06, 15.95]].reverse() as V[] : [[a32 - 1.06, 15.95], [a32 - 1.12, 15.2], [a32 - 1.35, 14.55], [a32 - 1.75, 14.2]], 0.16, 0.3, C.white, -0.2); }
    slab(t, F.f, a32, 14.16, 0.16, 1.0, 0.12, C.white, 0); longBand(t, F, a32 - 1.12, a32 + 1.12, 16.05, 16.25, 0.2, C.white); const top = (r: number): V[] => Array.from({length: 9}, (_, k) => [a32 + r * Math.cos(k * Math.PI / 8), 16.25 + r * 0.95 * Math.sin(k * Math.PI / 8)]); poly(t, F.f, 0, 0, top(0.78), 0.4, C.b32, -0.35); ribbon(t, F, top(0.76), -0.14, 0.42, C.white, -0.3); poly(t, F.f, a32, 16.98, [[-0.14, 0], [0.14, 0], [0.05, 0.35], [0, 0.75], [-0.05, 0.35]], 0.14, C.white, -0.1); drawHoistBeam(t, F, 2.95, 16.05, {c: C.white, reach: 1.7, out: 0.2});
  });

  // ---- 30: stone bands and the stone dormer
  const H30 = q.house(rings[2], 10.02, 15.01), b30 = [1.5, 3.62], r30 = [pair(4.6, 6.85), pair(8.0, 9.85), pair(11.35, 13.2)], a30 = 2.62;
  const f30 = front('n28', H30.L, [[4.2, C.white], [99, C.b30]], [...b30.flatMap(s => r30.flatMap(y => [-0.4, 0.4].map(d => at(s + d, 0.66, y, SASH(1, 1, {rows: 1, bars: [(y[1] - y[0]) * 0.7]}))))), at(0.92, 0.9, [0.1, 3.4], DOOR(2.3)), shopBay(1.55, 4.55, [0.12, 3.4], [3.55, 4.02])], (t, F) => {
    shopFrame(t, F, [3.45, 4.1, 4.3], [[0.2, 0.36], [1.45, 0.12], [F.len - 0.18, 0.32]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.24});
    for (const s of b30) for (const [i, [y0, y1]] of r30.entries()) { slab(t, F.f, s, y0, 0.12, y1 - y0, 0.14, C.white, 0); slab(t, F.f, s, y1 - 0.35, 0.2, 0.14, 0.2, C.white, 0); slab(t, F.f, s, y0 - 0.12, 1.66, 0.12, 0.14, C.band, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.79, y0, 0.08, y1 - y0, 0.05, C.white, 0); slab(t, F.f, s, y1, 1.66, 0.1, 0.07, C.white, 0); if (i !== 1) fan(t, F, s, y1 + 0.12, 1.6, C.b30, 0.3); else { slab(t, F.f, s, y1 + 0.12, 1.85, 0.14, 0.2, C.band, 0); archBand(t, F, s, y1 + 0.28, 1.6, 0.34, C.band, 0.12, 0.18); poly(t, F.f, s, y1 + 0.28, Array.from({length: 7}, (_, k): V => [0.72 * Math.cos(k * Math.PI / 6), 0.3 * Math.sin(k * Math.PI / 6)]), 0.08, C.band, 0); } }
    for (const x of [0.24, F.len - 0.24]) { slab(t, F.f, x, 4.3, 0.44, 9.4, 0.1, C.b30, 0); for (const y of [7.45, 10.25, 12.95]) { slab(t, F.f, x, y, 0.5, 0.55, 0.16, C.band, 0); garland(t, F.f, x, y - 0.05, 0.75, 0.3, C.band, 0.12); } }
    longBand(t, F, 0, F.len, 7.18, 7.32, 0.12, C.band); longBand(t, F, 0.5, F.len - 0.5, 7.42, 7.72, 0.05, C.band); for (const s of b30) garland(t, F.f, s, 7.7, 0.3, 1.0, C.band, 0.05); longBand(t, F, 0, F.len, 7.74, 7.86, 0.16, C.band); longBand(t, F, 0, F.len, 10.95, 11.2, 0.16, C.band);
    longBand(t, F, 0, F.len, 13.62, 14.1, 0.07, C.band); for (const s of [0.24, 1.0, 1.9, 2.62, 3.3, 4.2, F.len - 0.24]) slab(t, F.f, s, 13.66, 0.24, 0.5, 0.34, C.band, 0); corniceRun(t, F.f, 0.02, F.len - 0.02, 14.1, 0.6, 0.5, C.band);
    slab(t, F.f, a30, 14.7, 2.9, 2.0, 1.6, C.band, -1.6); for (const sg of [-1, 1]) { const s = a30 + sg * 0.6; faceWindow(t, F, s, 14.75, 0.75, 0.62, 0.0, {frame: C.band, dark: C.dark}); shellArch(t, F, s, 15.72, 0.48, {field: C.white, rib: C.band}, 0.01); for (const d of [1.18, 1.36]) slab(t, F.f, a30 + sg * d, 14.7, 0.12, 1.6, 0.14, C.band, 0); poly(t, F.f, a30 + sg * 1.62, 14.7, sg > 0 ? [[-0.14, 0], [0.5, 0], [0.28, 0.4], [0.02, 0.7], [-0.06, 1.3], [-0.14, 1.3]] : [[-0.5, 0], [0.14, 0], [0.14, 1.3], [0.06, 1.3], [-0.02, 0.7], [-0.28, 0.4]], 0.2, C.band, -0.1); poly(t, F.f, a30 + sg * 1.32, 16.72, [[-0.14, 0], [0.14, 0], [0.1, 0.3], [0.13, 0.5], [0, 0.85], [-0.13, 0.5], [-0.1, 0.3]], 0.22, C.band, -0.12); }
    slab(t, F.f, a30, 14.7, 0.18, 1.6, 0.14, C.band, 0); longBand(t, F, a30 - 1.5, a30 + 1.5, 16.32, 16.5, 0.16, C.band); longBand(t, F, a30 - 1.5, a30 + 1.5, 16.5, 16.72, 0.28, C.band); const bow = Array.from({length: 9}, (_, k): V => [a30 - 1.15 * Math.cos(k * Math.PI / 8), 16.72 + 0.72 * Math.sin(k * Math.PI / 8)]); poly(t, F.f, 0, 0, bow.slice().reverse(), 0.5, C.band, -0.42); ribbon(t, F, bow, 0.14, 0.62, C.band, -0.42); drawHoistBeam(t, F, a30, 16.4, {c: C.iron, reach: 1.5, out: 0.24});
  });

  // ---- 28: round and pointed heads, battlements
  const H28 = q.house(rings[3], 15.01, 20.67), b28 = [1.22, 2.92, 4.7], w28 = 1.12, a28 = 2.95, head = (y1: number, rise: number) => ({head: {spring: y1 - rise, segmental: true}});
  const f28 = front('n28', H28.L, [[4.3, C.iron], [99, C.b28]], [...b28.flatMap(s => [at(s, w28, [5.1, 7.6], SASH(1, 1, {rows: 1, bars: [1.3, 1.85]}), head(7.6, 0.5)), at(s, w28, [8.35, 10.85], SASH(1, 1, {rows: 1, bars: [1.2, 1.9]}), head(10.85, 0.5)), at(s, w28, [11.65, 14.05], SASH(1, 1, {rows: 1, bars: [0.85, 1.65]}), head(14.05, 0.52))]), at(0.82, 0.85, [0.1, 3.2], DOOR(2.3)), shopBay(1.4, 5.35, [0.12, 3.3], [3.5, 4.05])], (t, F) => {
    shopFrame(t, F, [3.35, 4.15, 4.38], [[0.18, 0.32], [1.32, 0.1], [F.len - 0.16, 0.28]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.35}); longBand(t, F, 0, F.len, 4.38, 4.95, 0.05, C.hard);
    for (const s of b28) for (const [i, y] of [7.1, 10.35, 13.53].entries()) { archBand(t, F, s, y, w28 + 0.12, i === 2 ? 0.62 : 0.56, C.arch, 0.28, 0.08); poly(t, F.f, s, y + (i === 2 ? 0.62 : 0.56) + 0.02, [[-0.08, 0], [0.08, 0], [0.13, 0.36], [-0.13, 0.36]], 0.13, C.hard, 0); slab(t, F.f, s, y - 0.12, w28 - 0.06, 0.12, 0.06, C.white, -0.12); jambBlocks(t, F, s, w28, [y - 1.1, y - 0.1], C.hard, [0.24, 0.15]); }
    for (const y of [8.12, 11.42]) longBand(t, F, 0, F.len, y, y + 0.16, 0.14, C.hard); for (const s of [0.3, 2.07, 3.81, F.len - 0.28]) for (const y of [7.75, 11.0]) { slab(t, F.f, s, y - 0.25, 0.05, 0.6, 0.05, C.iron, 0); slab(t, F.f, s, y + 0.1, 0.24, 0.05, 0.05, C.iron, 0); }
    const e = F.len - 0.02; longBand(t, F, 0, F.len, 14.6, 14.78, 0.16, C.arch); for (let k = 0; k < 24; k++) slab(t, F.f, 0.14 + k * (F.len - 0.28) / 23, 14.48, 0.1, 0.12, 0.14, C.arch, 0); for (const c of [0.95, F.len - 0.95]) for (let k = 0; k < 6; k++) { slab(t, F.f, c - 0.6 + k * 0.24, 14.95 + (k % 2) * 0.17, 0.2, 0.05, 0.09, C.hard, 0); slab(t, F.f, c - 0.72 + k * 0.24, 14.95, 0.05, 0.22, 0.09, C.hard, 0); }
    const step: V[] = [[0.02, 14.78], [e, 14.78], [e, 15.95], [e - 0.45, 15.95], [e - 0.45, 15.7], [e - 0.9, 15.7], [e - 0.9, 15.85], [e - 1.3, 15.85], [e - 1.3, 15.6], [a28 + 1.15, 15.6], [a28 + 1.15, 16.3], [a28 + 0.8, 16.3], [a28 + 0.8, 16.7], [a28 + 0.38, 16.7], [a28 + 0.38, 17.1], [a28, 17.45], [a28 - 0.38, 17.1], [a28 - 0.38, 16.7], [a28 - 0.8, 16.7], [a28 - 0.8, 16.3], [a28 - 1.15, 16.3], [a28 - 1.15, 15.6], [1.32, 15.6], [1.32, 15.85], [0.92, 15.85], [0.92, 15.7], [0.47, 15.7], [0.47, 15.95], [0.02, 15.95]];
    gableFace(t, F.f, step, 0.35, C.b28, 0.05, [{s: a28, w: 1.1, y: [15.25, 15.95], head: 'segment', frame: C.frame}]); archBand(t, F, a28, 15.86, 1.2, 0.2, C.arch, 0.24, 0.07, 0.05); for (const [x, y, w] of [[a28, 17.02, 0.5], [a28 - 0.62, 16.69, 0.46], [a28 + 0.62, 16.69, 0.46], [0.25, 15.94, 0.5], [e - 0.22, 15.94, 0.5]] as const) if (y < 17) slab(t, F.f, x, y, w, 0.07, 0.46, C.hard, -0.38); drawHoistBeam(t, F, a28 + 0.25, 16.2, {c: C.white, reach: 1.6, out: 0.06});
  });

  // ---- 26: low, white cornice
  const H26 = q.house(rings[4], 20.67, 24.68), b26 = [1.18, 3.04], r26 = [pair(3.9, 5.5), pair(6.4, 8.0), pair(8.7, 10.0)];
  const f26 = front('n28', H26.L, [[3.3, C.white], [99, C.b26]], [...cells(b26, 1.18, r26, SASH(2, 2)), at(0.65, 0.78, [0.1, 2.6], DOOR(2.15)), shopBay(1.2, 3.8, [0.12, 2.62], [2.7, 3.02])], (t, F) => {
    shopFrame(t, F, [2.66, 3.08, 3.2], [[0.12, 0.2], [1.12, 0.1], [F.len - 0.1, 0.18]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.2}); headsAndSills(t, F, b26, 1.18, r26, C.b26, C.b26); longBand(t, F, 0, F.len, 10.6, 10.75, 0.12, C.white); longBand(t, F, 0, F.len, 10.75, 11.15, 0.06, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 11.15, 0.55, 0.5, C.white);
    dormer(t, F, 2.1, 11.7, 1.2, 1.2, TRIM, {out: 0.0}); for (const sg of [-1, 1]) slab(t, F.f, 2.1 + sg * 0.6, 11.7, 0.2, 1.2, 0.18, C.white, -0.02); drawHoistBeam(t, F, 2.1, 13.0, {c: C.white, reach: 1.6, out: 0.1});
  });

  // ---- 24: the bowed white front
  const H24 = q.house(rings[5], 24.68, 32.37), c24 = 3.95, bow24 = {t: c24, base: 6.1, front: 1.7, out: 0.3}, r24 = [pair(5.2, 7.55), pair(8.5, 10.65), pair(11.6, 13.85)];
  const f24 = front('n28', H24.L, [[4.2, C.iron], [99, C.glazed]], [shopBay(0.4, 2.9, [0.12, 3.5], [3.65, 4.12]), shopBay(3.15, 5.6, [0.12, 3.5], [3.65, 4.12]), at(6.35, 0.95, [0.1, 3.5], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [3.55, 4.2, 4.3], [[0.15, 0.26], [3.02, 0.14], [5.74, 0.14], [F.len - 0.4, 0.7]], {pier: C.iron, fascia: C.iron, cornice: C.iron}, {proj: 0.18});
    cantedBayOn(t, F.f, {plan: bow24, body: [4.32, 15.9], colours: {wall: C.glazed, trim: C.hard, glass: 'glass', frame: C.frame}, bands: [{y: 4.32, h: 0.12, d: 0.05, colour: C.hard}, ...[6.75, 9.85, 13.05].map(y => ({y, h: 0.1, d: 0.045, colour: C.hard}))]});
    for (const f of cantedBayFacets(bow24)) { const G = {...F, f: facetFrame(F.f, f), len: f.width}, w = f.index === 1 ? 1.0 : 0.72, cols = f.index === 1 ? [f.width / 2] : [0.5, f.width - 0.62];
      for (const s of cols) for (const [y0, y1] of r24) { faceWindow(t, G, s, y0 - 0.03, w - 0.1, y1 - y0 - 0.1, 0.0, {frame: C.frame, dark: 'glass'}); slab(t, G.f, s, y0 + (y1 - y0) * 0.62, w, 0.08, 0.13, C.frame, 0); slab(t, G.f, s, y0 - 0.14, w + 0.16, 0.12, 0.14, C.iron, 0); fan(t, G, s, y1 + 0.12, w - 0.02, C.hard, 0.2); for (const sg of [-1, 1]) slab(t, G.f, s + sg * (w / 2 + 0.14), y1 + 0.02, 0.2, 0.3, 0.05, C.hard, 0); }
      for (let k = 0, n = Math.round(f.width / 0.46); k < n; k++) slab(t, G.f, (k + 0.5) * f.width / n, 15.2, 0.3, 0.5, 0.05, C.dark, 0); slab(t, G.f, f.width / 2, 15.02, f.width, 0.12, 0.1, C.hard, 0); slab(t, G.f, f.width / 2, 15.78, f.width, 0.14, 0.1, C.hard, 0); if (f.index === 1) { slab(t, G.f, f.width / 2, 15.9, f.width, 0.32, 0.4, C.glazed, -0.38); slab(t, G.f, f.width / 2, 16.22, f.width + 0.1, 0.12, 0.5, C.hard, -0.42); } }
    for (const x of [0.4, F.len - 0.38]) { slab(t, F.f, x, 15.0, 0.74, 1.1, 0.12, C.glazed, 0); slab(t, F.f, x, 16.1, 0.8, 0.14, 0.4, C.hard, -0.25); }
    slab(t, F.f, c24, 15.9, 2.0, 1.7, 1.6, C.white, -2.2); for (const sg of [-1, 1]) faceWindow(t, F, c24 + sg * 0.48, 16.5, 0.7, 0.75, -0.6, {frame: C.frame, dark: C.dark});
  });

  // ---- 22: the black cornice
  const H22 = q.house(rings[5], 32.37, 37.9), b22 = [1.22, 2.88, 4.5], r22 = [pair(4.8, 6.95), pair(8.15, 9.95), pair(11.25, 12.95)];
  const f22 = front('n28', H22.L, [[4.2, C.iron], [99, C.paint]], [...cells(b22, 1.14, r22, SASHD(2, 2), 0.1), shopBay(0.65, 3.6, [0.12, 3.15], [3.35, 3.9]), at(4.45, 0.95, [0.1, 3.15], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [3.2, 4.02, 4.22], [[0.32, 0.5], [3.78, 0.2], [F.len - 0.28, 0.46]], {pier: C.iron, fascia: C.iron, cornice: C.iron}, {proj: 0.36}); longBand(t, F, 0, F.len, 4.22, 4.62, 0.06, C.white); longBand(t, F, 0, F.len, 4.62, 4.72, 0.14, C.iron);
    for (const s of b22) for (const [y0, y1] of r22) { slab(t, F.f, s, y0 - 0.1, 1.28, 0.1, 0.13, C.iron, 0); archBand(t, F, s, y1 - 0.02, 1.22, 0.12, C.iron, 0.09, 0.08); }
    for (const [y0, y1] of r22) for (const sg of [-1, 1]) slab(t, F.f, 2.88 + sg * 0.72, y0, 0.2, y1 - y0 + 0.2, 0.09, C.white, 0); for (const y of [7.4, 10.4]) { corniceRun(t, F.f, 2.0, 3.76, y, 0.32, 0.32, C.white); slab(t, F.f, 2.88, y - 0.2, 1.5, 0.2, 0.1, C.white, 0); }
    longBand(t, F, 0, F.len, 13.25, 13.38, 0.1, C.white); for (const s of [0.36, 1.72, 3.78, F.len - 0.38]) for (const sg of [-1, 1]) { slab(t, F.f, s + sg * 0.17, 13.4, 0.2, 0.95, 0.26, C.white, 0); slab(t, F.f, s + sg * 0.17, 13.85, 0.2, 0.5, 0.55, C.white, 0); }
    longBand(t, F, 0, F.len, 14.35, 14.55, 0.72, C.iron); corniceRun(t, F.f, 0.0, F.len, 14.55, 0.5, 0.92, C.iron); dormer(t, F, 2.88, 15.05, 1.5, 0.95, {trim: C.iron, frame: C.white, dark: C.dark}, {flat: true, out: 0.0}); drawHoistBeam(t, F, 2.88, 15.75, {c: C.iron, reach: 1.7, out: 0.14});
  });

  // ---- 22 on the Pieter Jacobszdwarsstraat: white painted brick, one row of windows behind the black shop door, the low rear wing
  const S = line(q.P(37.9, 0), q.P(37.9, -20)), side22: [number, [number, number]][] = [...[pair(4.6, 6.4), pair(7.8, 9.6), pair(11.0, 12.7)].map((y): [number, [number, number]] => [7.2, y]), ...[10.2, 12.6, 15.0, 17.4].flatMap(s => [pair(4.6, 6.3), pair(7.4, 9.0)].map((y): [number, [number, number]] => [s, y]))];
  const f22s = front('w297', S, [[99, C.paint]], [...side22.map(([s, y]) => at(s, 0.95, y, SASHD(2, 2))), at(1.9, 1.6, [0.14, 3.0], SASHD(2, 1)), ...[4.7, 11.6, 15.4, 18.0].map(s => at(s, 1.5, [0.9, 3.0], SASHD(2, 1)))], (t, F) => {
    for (const [s, y] of side22) slab(t, F.f, s, y[0] - 0.12, 1.12, 0.1, 0.12, C.iron, 0); for (const s of [1.9, 4.7, 11.6, 15.4, 18.0]) slab(t, F.f, s, 3.06, 1.76, 0.2, 0.1, C.iron, 0);
    longBand(t, F, 0, F.len, 4.1, 4.24, 0.1, C.white); longBand(t, F, 0, 8.6, 14.5, 14.9, 0.4, C.iron); slab(t, F.f, 0.24, 0.02, 0.46, 4.0, 0.12, C.iron, 0);
  });

  // the pand of 22 and 24 splits where the fronts meet
  const all = rings[5]; rings[5] = q.settle([all[0], cut, back, ...all.slice(-3)]); rings.push(q.settle([cut, all[1], ...all.slice(2, -3), back]));
  raiseRow(b, raw, q, rings, {
    0: {depth: 9, eaves: 13.1, ridge: 13.7, run: 3}, 1: {depth: 9, eaves: 14.1, ridge: 16.8, run: 4}, 2: {depth: 8, eaves: 14.6, ridge: 16.9, run: 4}, 3: {depth: 11, eaves: 14.75, ridge: 16.4, run: 4}, 4: {depth: 8, eaves: 11.65, ridge: 13.4, run: 3.5}, 5: {depth: 8.5, eaves: 15.9, ridge: 16.4, run: 3}, 6: {depth: 9, eaves: 14.95, ridge: 16.2, run: 3.5, rear: 10.4},
  }, {walls: [C.b34, C.b32, C.b30, C.b28, C.b26, C.glazed, C.paint], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, 'gold', 'gold', C.b34, C.iron, C.iron, C.iron, null]}, [f34, f32, f30, f28, f26, f24, f22, f22s], [L0, S]);
}
