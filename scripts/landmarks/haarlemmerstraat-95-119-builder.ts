import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {gableWall, type V2} from './shell-gable-fit';
import {cells, faceWindow, front, pair, stripesBetween, windowKinds} from './canal-monument-row-kit';
import {bellGable, crest, scrollNeckGable, volute} from './canal-gables';
import {archBand, dormer, entablature, fan, quayRow, raiseRow, ribbon, shopFrame, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-95-119-footprints.json';

/**
 * Haarlemmerstraat 95-119 (building coverage block F, 2026-12-22): thirteen narrow shop houses on the south side, 58 m of front, with
 * live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (TMX7316010203-002620_pano_0006_000003 to _000014, June
 * 2022, 6.3 m, sized by how far one window shifts between two photos, 1.15 times the map's
 * distance, and checked against the 3DBAG eaves); each house's measures count from its own left edge.
 * House by house, from the left:
 *  - 95: a 1960s front, three ribbon windows and a set-back white top floor;
 *  - 97, 99 (white), 107 and 109: bell gables with carved scrolls, 97 and 107 under a carved crest;
 *  - 101: brown and red banded brick of 1905 under a stepped top; 103: white cornice and a half-hipped roof with a white light;
 *  - 105: neck gable with carved wings and a round crown, the cartouche of 1905 round its first-floor window;
 *  - 111: a wide wooden cornice; 113: tall white entablature with a stone round its hoist beam, wooden shop front;
 *  - 115 (black) and 117: spout gables; 119: neck gable with carved wings, pink shop floor.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  warm: 'brick', brown: 'greyBrick', light: 'red', black: 'blue', white: 'stone', hard: 'concrete', cream: 'ochre', pink: 'pink', oak: 'copper',
  frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', door: 'white', band: 'bronze',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD} = windowKinds(C.dark, C.dark);
const TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const shop = (s0: number, s1: number, y0: number, y1: number, sign?: [number, number], out = 0.12): Win => retailBay((s0 + s1) / 2, s1 - s0, [y0, y1], sign ? {signs: {main: {y0: sign[0], y1: sign[1], outM: out}}} : {});
/** brick heads and white sills over a grid of windows */
const heads = (b: BuildingTools, F: FR, cols: number[], w: number, ys: [number, number][], head: Col, sill: Col = C.white) => {
  for (const s of cols) for (const [y0, y1] of ys) { fan(b, F, s, y1, w, head, 0.24); slab(b, F.f, s, y0 - 0.1, w + 0.12, 0.1, 0.11, sill, 0); }
};
const gable = (len: number, axis: number, neckHalf: number, shoulderY: number, clawTopY: number, corniceY: number, corniceH: number, corniceHalf: number, apexY: number) =>
  ({x0: 0.02, x1: len - 0.02, axis, neckHalf, shoulderY, clawTopY, corniceY, corniceH, corniceHalf, apexY, thick: 0.35, crown: 'segment' as const});

export function buildHaarlemmerstraat95119(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [12.6, -5.5], [-30.2, -45.1]), {L0, P, settle} = q;
  // BAG panden 0..10 = 95-97, 99, 101, 103, 105, 107-109, 111, 113, 115, 117, 119; the first and the sixth are two houses each
  const rings = [...q.rings];
  rings[0] = settle([P(0.03, 0.03), P(5.86, -0.01), P(5.86, -13.8), P(0.08, -13.84)]);
  rings[11] = settle([P(5.86, -0.01), P(11.33, -0.15), P(11.38, -12.84), P(5.86, -13.8)]);
  rings[5] = settle([P(28.56, -0.14), P(32.88, -0.16), P(32.92, -12.22), P(28.6, -12.23)]);
  rings[12] = settle([P(32.88, -0.16), P(37.12, -0.12), P(37.2, -12.5), P(32.92, -12.22)]);

  // ---- 95: ribbons of glass, the set-back top floor
  const H95 = q.house(rings[0], 0.03, 5.86);
  const f95 = front('w42', H95.L, [[99, C.brown]], [...[pair(4.66, 6.32), pair(7.47, 9.14), pair(10.18, 11.85)].map(y => at(2.95, 4.85, y, SASH(4, 1))), shop(1.95, 5.6, 0.12, 3.05), at(1.0, 1.4, [0.11, 3.1], DOOR(2.47))], (t, F) => {
    for (const y of [4.66, 7.47, 10.18]) slab(t, F.f, 3.05, y - 0.1, 4.75, 0.1, 0.1, C.white, 0);
    slab(t, F.f, F.len / 2, 3.39, F.len - 0.1, 0.16, 0.75, C.white, 0); slab(t, F.f, 3.78, 3.13, 3.8, 0.16, 0.08, C.white, 0);
    longBand(t, F, 0, F.len, 12.65, 12.82, 0.16, C.dark);
    slab(t, F.f, 3.05, 12.71, 4.7, 1.03, 3.0, C.white, -3.5); slab(t, F.f, 3.05, 13.74, 4.95, 0.12, 3.25, C.white, -3.5);
    for (const [s, w] of [[1.75, 1.6], [4.35, 1.6]]) slab(t, F.f, s, 12.88, w, 0.57, 0.05, C.black, -0.5);
    slab(t, F.f, 3.55, 12.76, 0.07, 3.56, 0.07, C.white, -0.35);
  });

  // ---- 97: the bell gable under a carved crest
  const H97 = q.house(rings[11], 5.86, 11.33), b97 = [0.97, 2.72, 4.46], r97 = [pair(4.71, 6.61), pair(7.36, 8.97)], a97 = 2.7;
  const f97 = front('w42', H97.L, [[4.48, C.white], [99, C.warm]], [...cells(b97, 1.24, r97, SASH(2, 2), 0.1), shop(0.95, 4.2, 0.12, 3.08, [3.32, 3.94]), at(4.68, 0.75, [0.14, 2.99], DOOR(2.3))], (t, F) => {
    shopFrame(t, F, [3.13, 4.14, 4.48], [[0.75, 0.2], [5.2, 0.24]], {pier: C.white, fascia: C.white, cornice: C.hard}, {proj: 0.3}); slab(t, F.f, 0.2, 0.02, 0.24, 4.25, 0.16, C.hard, 0);
    heads(t, F, b97, 1.24, r97, C.warm, C.hard);
    bellGable(t, F.f, gable(F.len, a97, 0.95, 10, 11.61, 12.13, 0.23, 1.15, 13.05), {brick: C.warm, stone: C.white, frame: C.frame, crest: {kind: 'palmette', h: 0.7}, feet: {kind: 'scroll', r: 0.3}, band: 0.17});
    for (const sg of [-1, 1]) crest(t, F.f, a97 + sg * 0.85, 12.65, 0.57, 'palmette', C.white, 0.12);
    faceWindow(t, F, a97, 9.49, 1.0, 1.32, 0.05, {frame: C.frame, dark: C.dark}); drawHoistBeam(t, F, a97, 12.07, {c: C.white, reach: 1.1, out: 0.05});
  });

  // ---- 99: the white bell gable
  const H99 = q.house(rings[1], 11.33, 15.26), b99 = [1.14, 2.82], r99 = [pair(4.02, 5.92), pair(6.9, 8.8)], a99 = 1.97;
  const f99 = front('w42', H99.L, [[99, C.white]], [...cells(b99, 1.16, r99, SASH(1, 2), 0.1), shop(0.75, 2.75, 0.12, 3, [3.08, 3.65]), at(3.32, 0.8, [0.11, 2.93], DOOR(2.3))], (t, F) => {
    shopFrame(t, F, [3.05, 3.68, 3.91], [[0.3, 0.5], [2.85, 0.14], [F.len - 0.1, 0.18]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.24});
    for (const s of b99) for (const [y0, y1] of r99) { archBand(t, F, s, y1 - 0.02, 1.2, 0.12, C.cream, 0.1); slab(t, F.f, s, y0 - 0.1, 1.24, 0.1, 0.12, C.hard, 0); }
    longBand(t, F, 0, F.len, 6.61, 6.7, 0.06, C.cream);
    bellGable(t, F.f, gable(F.len, a99, 0.78, 10.06, 11.5, 11.96, 0.23, 0.98, 12.76), {brick: C.white, stone: C.cream, frame: C.frame, crest: {kind: 'palmette', h: 0.65}, feet: {kind: 'scroll', r: 0.3}, band: 0.15});
    faceWindow(t, F, a99, 9.72, 0.7, 0.98, 0.05, {frame: C.cream, dark: C.dark}); drawHoistBeam(t, F, a99, 11.85, {c: C.white, reach: 1.0, out: 0.05});
  });

  // ---- 101: banded brick of 1905
  const H101 = q.house(rings[2], 15.26, 18.97), b101 = [1.0, 2.62], r101 = [pair(4.43, 6.21), pair(7.24, 9.14)], w101 = [...cells(b101, 1.16, r101, SASHD(1, 2)), at(1.12, 0.42, [10.29, 11.73], SASHD(1, 1)), at(1.88, 0.68, [10.29, 11.73], SASHD(1, 1)), at(2.64, 0.42, [10.29, 11.73], SASHD(1, 1))];
  const f101 = front('w42', H101.L, [[4.14, C.white], [99, C.light]], [...w101, shop(0.35, 2.75, 0.12, 3.08, [3.16, 3.53]), at(3.2, 0.62, [0.17, 2.99], DOOR(2.42))], (t, F) => {
    shopFrame(t, F, [3.13, 3.56, 3.79], [[0.16, 0.26], [F.len - 0.12, 0.2]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.16});
    archBand(t, F, F.len / 2, 3.79, F.len - 0.5, 0.28, C.iron, 0.12, 0.3); for (const s of [0.2, F.len - 0.2]) slab(t, F.f, s, 3.62, 0.34, 0.57, 0.3, C.white, 0);
    stripesBetween(t, F, [4.94, 5.69, 7.76, 8.51, 10.7, 11.33].map(y => pair(y, y + 0.14)), w101, C.band);
    heads(t, F, b101, 1.16, r101, C.band, C.hard); slab(t, F.f, 1.88, 10.17, 2.2, 0.11, 0.12, C.hard, 0); slab(t, F.f, 1.88, 11.73, 2.4, 0.18, 0.09, C.band, 0);
    longBand(t, F, 0, F.len, 12.36, 12.54, 0.12, C.band); longBand(t, F, 0, F.len, 12.71, 12.88, 0.2, C.hard);
    poly(t, F.f, F.len / 2, 12.88, [[-1.2, 0], [1.2, 0], [0.5, 0.29], [-0.5, 0.29]], 0.45, C.light, -0.3); drawHoistBeam(t, F, 1.88, 12.3, {c: C.iron, reach: 1.2, out: 0.05});
  });

  // ---- 103: white cornice, the half-hipped roof
  const H103 = q.house(rings[3], 18.97, 22.94), b103 = [0.76, 1.98, 3.2], r103 = [pair(4.02, 5.92), pair(6.73, 8.34), pair(8.97, 10.58)];
  const f103 = front('w42', H103.L, [[3.45, C.black], [99, C.brown]], [...cells(b103, 0.96, r103, SASH(2, 2), 0.08), shop(0.4, 3.6, 0.12, 2.82)], (t, F) => {
    slab(t, F.f, F.len / 2, 2.88, F.len - 0.2, 0.39, 0.08, C.dark, 0); longBand(t, F, 0, F.len, 3.29, 3.45, 0.12, C.hard);
    heads(t, F, b103, 0.96, r103, C.brown, C.hard);
    entablature(t, F, [11.1, 11.9, 12.36], C.white, {proj: 0.45}); for (const s of [0.2, 2.0, F.len - 0.2]) slab(t, F.f, s, 11.21, 0.16, 0.69, 0.18, C.white, 0);
    poly(t, F.f, 0, 12.3, [[0.35, 0], [F.len - 0.35, 0], [F.len - 0.45, 0.63], [2.62, 2.3], [1.38, 2.3], [0.45, 0.63]], 0.4, C.slate, -0.3);
    dormer(t, F, 2.0, 12.36, 1.0, 1.15, TRIM, {flat: true, out: 0.05, deep: 0.6}); drawHoistBeam(t, F, 2.0, 14.03, {c: C.white, reach: 1.2, out: -0.05});
  });

  // ---- 105: the neck gable and its cartouche
  const H105 = q.house(rings[4], 22.94, 28.56), b105 = [1.05, 2.82, 4.55], a105 = 2.82, r105 = [pair(5.29, 7.13), pair(8.11, 9.89)];
  const f105 = front('w42', H105.L, [[4.6, C.white], [99, C.brown]], [...cells([b105[0], b105[2]], 1.18, r105, SASHD(1, 2)), ...cells([b105[0], b105[2]], 1.18, [pair(10.87, 12.19)], SASH(2, 1)), at(a105, 1.22, [5.29, 7.13], SASHD(2, 2)), at(a105, 1.22, [8.11, 9.89], SASHD(2, 2)), at(a105, 1.22, [10.64, 12.3], SASH(2, 1)), shop(0.4, 5.2, 0.12, 3.6, [3.94, 4.43])], (t, F) => {
    shopFrame(t, F, [3.91, 4.46, 4.6], [[0.16, 0.26], [F.len - 0.16, 0.26]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3});
    heads(t, F, [b105[0], b105[2]], 1.18, [...r105, pair(10.87, 12.19)], C.brown); for (const y of [8.11, 10.64]) slab(t, F.f, a105, y - 0.1, 1.36, 0.1, 0.11, C.white, 0);
    // the cartouche: a carved stone under the sill, scrolled jambs, a round shell over the window
    slab(t, F.f, a105, 4.66, 2.5, 0.48, 0.1, C.white, 0); slab(t, F.f, a105, 5.14, 2.6, 0.1, 0.16, C.white, 0);
    for (const sg of [-1, 1] as const) { slab(t, F.f, a105 + sg * 0.76, 5.26, 0.22, 2.01, 0.1, C.white, 0); volute(t, F.f, a105 + sg * 0.98, 5.54, 0.2, sg, C.white, {out: 0.02, d: 0.1, back: 0.05}); volute(t, F.f, a105 + sg * 0.92, 7.24, 0.15, sg, C.white, {out: 0.02, d: 0.1, back: 0.05}); }
    slab(t, F.f, a105, 7.19, 2.1, 0.14, 0.2, C.white, 0); poly(t, F.f, a105, 7.35, Array.from({length: 9}, (_, k): V2 => [0.8 * Math.cos(k * Math.PI / 8), 0.42 * Math.sin(k * Math.PI / 8)]), 0.1, C.white, 0); crest(t, F.f, a105, 7.36, 0.48, 'palmette', C.white, 0.08);
    scrollNeckGable(t, F.f, gable(F.len, a105, 1.28, 12.88, 15.41, 16.16, 0.4, 1.5, 17.48), {brick: C.brown, stone: C.white, frame: C.frame, scroll: 0.34, wingTop: 0.2, shell: true, crownHalf: 1.2, crest: {kind: 'palmette', h: 0.5}});
    faceWindow(t, F, a105, 13.17, 1.15, 1.44, 0.05, {frame: C.frame, dark: C.dark}); drawHoistBeam(t, F, a105, 15.58, {c: C.white, reach: 1.3, out: 0.05});
  });

  // ---- 107: the bell gable with a crest
  const H107 = q.house(rings[5], 28.56, 32.88), b107 = [1.25, 3.15], r107 = [pair(4.31, 5.98), pair(6.79, 8.22)], a107 = 2.25;
  const f107 = front('w42', H107.L, [[4.14, C.white], [99, C.warm]], [...cells(b107, 1.3, r107, SASHD(3, 3)), at(0.55, 0.72, [0.14, 3.45], DOOR(2.42)), shop(1.1, 4, 0.12, 3.46, [3.54, 3.88])], (t, F) => {
    shopFrame(t, F, [3.51, 3.91, 4.14], [[0.1, 0.16], [1.0, 0.14], [F.len - 0.14, 0.24]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3});
    heads(t, F, b107, 1.3, r107, C.warm);
    bellGable(t, F.f, gable(F.len, a107, 0.92, 9.37, 10.92, 11.44, 0.23, 1.12, 12.19), {brick: C.warm, stone: C.white, frame: C.frame, crest: {kind: 'palmette', h: 0.7}, feet: {kind: 'vase', h: 0.72}, band: 0.15});
    for (const sg of [-1, 1]) crest(t, F.f, a107 + sg * 0.75, 11.9, 0.48, 'palmette', C.white, 0.12);
    faceWindow(t, F, a107, 8.91, 0.85, 0.98, 0.05, {frame: C.frame, dark: C.dark}); drawHoistBeam(t, F, a107, 11.21, {c: C.white, reach: 1.0, out: 0.05});
  });

  // ---- 109: the small bell gable, French balconies
  const H109 = q.house(rings[12], 32.88, 37.12), b109 = [0.82, 2.12, 3.42], r109 = [pair(3.97, 5.69), pair(6.5, 7.88)], a109 = 2.12;
  const f109 = front('w42', H109.L, [[3.85, C.white], [99, C.warm]], [...cells(b109, 0.94, r109, SASHD(2, 2)), shop(0.35, 3.35, 0.12, 3.23, [3.31, 3.59]), at(3.75, 0.68, [0.14, 3.22], DOOR(2.36))], (t, F) => {
    shopFrame(t, F, [3.28, 3.62, 3.85], [[0.16, 0.26], [3.38, 0.1], [F.len - 0.08, 0.14]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3});
    heads(t, F, b109, 0.94, r109, C.warm);
    for (const s of b109) for (const [y0] of r109) { for (let k = 0; k <= 5; k++) slab(t, F.f, s - 0.4 + k * 0.16, y0 + 0.02, 0.025, 0.46, 0.03, C.iron, 0.03); slab(t, F.f, s, y0 + 0.42, 0.86, 0.04, 0.04, C.iron, 0.03); }
    bellGable(t, F.f, gable(F.len, a109, 0.62, 9.2, 10.58, 10.98, 0.16, 0.78, 11.67), {brick: C.warm, stone: C.white, frame: C.frame, feet: {kind: 'scroll', r: 0.27}, band: 0.09});
    faceWindow(t, F, a109, 8.45, 0.72, 1.26, 0.05, {frame: C.frame, dark: C.dark}); drawHoistBeam(t, F, a109, 10.98, {c: C.white, reach: 1.0, out: 0.05});
  });

  // ---- 111: the wide wooden cornice
  const H111 = q.house(rings[6], 37.12, 41.4), b111 = [1.2, 3.1], r111 = [pair(3.91, 5.58), pair(6.38, 7.7), pair(8.34, 9.43)];
  const f111 = front('w42', H111.L, [[3.62, C.cream], [99, C.light]], [...cells(b111, 1.44, r111, SASHD(4, 3)), at(0.62, 0.75, [0.11, 3.1], DOOR(2.42)), shop(1.2, 3.95, 0.12, 3.11, [3.19, 3.42])], (t, F) => {
    shopFrame(t, F, [3.16, 3.45, 3.62], [[0.12, 0.2], [1.1, 0.16], [F.len - 0.16, 0.28]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.35});
    heads(t, F, b111, 1.44, r111, C.light, C.hard);
    longBand(t, F, 0, F.len, 9.89, 10.23, 0.1, C.cream); longBand(t, F, 0, F.len, 10.23, 10.98, 0.3, C.cream); longBand(t, F, 0, F.len, 10.98, 11.44, 0.62, C.cream); longBand(t, F, 0, F.len, 11.44, 11.67, 0.95, C.cream);
    for (const s of [0.12, F.len / 2, F.len - 0.12]) slab(t, F.f, s, 10.29, 0.13, 1.15, 0.7, C.cream, 0); for (const s of [1.2, 3.05]) disc(t, F.f, s, 10.06, 0.09, 0.05, C.iron, 0.1);
  });

  // ---- 113: the white entablature and its stone
  const H113 = q.house(rings[7], 41.4, 45.65), b113 = [1.2, 3.05], r113 = [pair(4.02, 5.81), pair(6.79, 8.45), pair(9.54, 11.1)];
  const f113 = front('w42', H113.L, [[3.91, C.oak], [99, C.light]], [...cells(b113, 1.34, r113, SASH(2, 2), 0.08), shop(0.32, 3.9, 0.12, 2.62, [2.86, 3.48])], (t, F) => {
    shopFrame(t, F, [2.67, 3.68, 3.91], [[0.14, 0.24], [F.len - 0.14, 0.24]], {pier: C.oak, fascia: C.oak, cornice: C.oak}, {proj: 0.25});
    heads(t, F, b113, 1.34, r113, C.light);
    entablature(t, F, [11.73, 13.05, 13.8], C.white, {proj: 0.6}); for (const s of [0.2, F.len / 2, F.len - 0.2]) { slab(t, F.f, s, 12.07, 0.2, 1.03, 0.24, C.white, 0); slab(t, F.f, s, 12.76, 0.24, 0.3, 0.36, C.white, 0); }
    const m = F.len / 2; poly(t, F.f, m, 13.74, [[-0.68, 0], [0.68, 0], [0.68, 0.52], [0.5, 0.57], [0.46, 0.86], [0.25, 1.06], [-0.25, 1.06], [-0.46, 0.86], [-0.5, 0.57], [-0.68, 0.52]], 0.35, C.white, 0.02);
    slab(t, F.f, m, 14.2, 1.5, 0.1, 0.45, C.white, 0); drawHoistBeam(t, F, m, 14.49, {c: C.white, reach: 1.3, out: 0.3});
  });

  /** a spout gable: straight sides up to a square top, a loft light and the hoist beam */
  const spout = (t: BuildingTools, F: FR, a: number, y: [number, number, number], half: number, col: Col, cap: Col, light: [number, number, number]) => {
    const [y0, y1, y2] = y, L: V2[] = [[0.3, y0], [a - half, y1]], R: V2[] = [[a + half, y1], [F.len - 0.3, y0]];
    gableWall(t, F.f, [[0.02, y0 - 0.2], [F.len - 0.02, y0 - 0.2], [F.len - 0.02, y0], ...R.slice().reverse(), [a + half, y2], [a - half, y2], ...L.slice().reverse(), [0.02, y0]], 0.35, col, 0.05);
    ribbon(t, F, L, 0.07, 0.46, cap, -0.3); ribbon(t, F, R, 0.07, 0.46, cap, -0.3); slab(t, F.f, a, y2, half * 2 + 0.14, 0.09, 0.5, cap, -0.32);
    for (const s of [0.17, F.len - 0.17]) slab(t, F.f, s, y0, 0.32, 0.1, 0.46, cap, -0.3);
    faceWindow(t, F, a, light[1], light[0], light[2] - light[1], 0.05, {frame: C.frame, dark: C.dark}); drawHoistBeam(t, F, a, y2 - 0.3, {c: C.white, reach: 1.1, out: 0.05});
  };
  // ---- 115: black, the spout gable
  const H115 = q.house(rings[8], 45.65, 50.0), b115 = [1.18, 3.18], r115 = [pair(4.94, 6.73), pair(7.3, 8.85)], a115 = 2.2;
  const f115 = front('w42', H115.L, [[4.43, C.cream], [99, C.black]], [...cells(b115, 1.25, r115, SASH(4, 4, {bar: 0.03})), at(1.0, 0.75, [0.14, 3.79], DOOR(2.3)), shop(1.5, 4.05, 0.12, 3.6, [3.89, 4.2])], (t, F) => {
    shopFrame(t, F, [3.86, 4.23, 4.43], [[0.32, 0.56], [1.43, 0.1], [F.len - 0.14, 0.24]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3}); for (const s of [0.4, 1.5, 2.4, 3.9]) slab(t, F.f, s, 4.05, 0.16, 0.06, 0.3, C.iron, 0.1);
    for (const s of b115) for (const [y0] of r115) slab(t, F.f, s, y0 - 0.1, 1.38, 0.1, 0.11, C.white, 0);
    spout(t, F, a115, [9.66, 11.85, 12.36], 0.36, C.black, C.hard, [0.72, 9.54, 10.41]);
  });
  // ---- 117: brown, the spout gable
  const H117 = q.house(rings[9], 50.0, 54.16), b117 = [1.13, 3.04], a117 = 2.08;
  const f117 = front('w42', H117.L, [[4.02, C.white], [99, C.brown]], [...cells(b117, 1.28, [pair(4.66, 6.73)], SASHD(1, 2), 0.1), at(a117, 2.7, [7.7, 9.08], SASHD(6, 2)), shop(0.4, 3.75, 0.12, 3.34, [3.42, 3.79])], (t, F) => {
    shopFrame(t, F, [3.39, 3.82, 4.02], [[0.18, 0.3], [F.len - 0.18, 0.3]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.2});
    heads(t, F, b117, 1.28, [pair(4.66, 6.73)], C.brown); slab(t, F.f, a117, 7.57, 2.84, 0.12, 0.12, C.white, 0); fan(t, F, a117, 9.11, 2.4, C.brown); for (const sg of [-1, 1]) slab(t, F.f, a117 + sg * 0.45, 7.7, 0.1, 1.38, 0.05, C.frame, -0.1);
    spout(t, F, a117, [10.18, 12.65, 12.94], 0.34, C.brown, C.hard, [0.68, 9.95, 11.04]);
  });
  // ---- 119: the neck gable, the pink shop floor
  const H119 = q.house(rings[10], 54.16, 58.31), b119 = [1.0, 2.95], a119 = 2.14;
  const f119 = front('w42', H119.L, [[4.43, C.pink], [99, C.light]], [...cells(b119, 1.32, [pair(4.94, 6.9)], SASH(2, 2), 0.1), at(2.0, 2.65, [7.65, 9.08], SASH(6, 3)), shop(0.4, 3.8, 0.12, 2.71, [3.19, 3.81])], (t, F) => {
    shopFrame(t, F, [2.76, 4.25, 4.43], [[0.18, 0.3], [F.len - 0.18, 0.3]], {pier: C.pink, fascia: C.pink, cornice: C.pink}, {proj: 0.2});
    for (const y of [3.13, 3.45, 3.77]) for (const s of [0.95, 2.05, 3.2]) slab(t, F.f, s, y, 0.86, 0.16, 0.06, C.iron, 0.1);
    heads(t, F, b119, 1.32, [pair(4.94, 6.9)], C.light); slab(t, F.f, 2.0, 7.51, 2.8, 0.12, 0.12, C.white, 0); fan(t, F, 2.0, 9.11, 2.6, C.light);
    scrollNeckGable(t, F.f, gable(F.len, a119, 1.0, 10.12, 12.07, 12.48, 0.28, 1.25, 13.51), {brick: C.light, stone: C.white, frame: C.frame, scroll: 0.27, wingTop: 0.17, crownHalf: 0.95});
    faceWindow(t, F, a119, 9.95, 0.82, 1.06, 0.05, {frame: C.frame, dark: C.dark}); drawHoistBeam(t, F, a119, 12.13, {c: C.white, reach: 1.1, out: 0.05});
  });

  const gabled = (eaves: number, ridge: number) => ({depth: 12, eaves, ridge, across: true, acrossOnFront: true, rear: 9.2});
  raiseRow(b, raw, q, rings, {
    0: {depth: 13, eaves: 12.65, ridge: 12.76, run: 1, rear: 12.07}, 11: gabled(9.95, 11.73), 1: gabled(10, 11.61), 2: {depth: 13, eaves: 12.71, ridge: 12.88, run: 1, rear: 11.5},
    3: {depth: 13, eaves: 12.19, ridge: 14.49, run: 3, rear: 10.35}, 4: gabled(12.82, 15.18), 5: gabled(9.31, 11.04), 12: gabled(9.14, 10.58), 6: {depth: 13, eaves: 11.5, ridge: 13.11, run: 4, rear: 10.35},
    7: {depth: 11, eaves: 13.45, ridge: 14.95, run: 4, rear: 11.5}, 8: gabled(9.43, 11.73), 9: gabled(9.95, 12.3), 10: gabled(10.06, 11.96),
  }, {walls: [C.brown, C.white, C.light, C.brown, C.brown, C.warm, C.light, C.light, C.black, C.brown, C.light, C.warm, C.warm], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.door]},
  [f95, f97, f99, f101, f103, f105, f107, f109, f111, f113, f115, f117, f119], [L0]);
}
