import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, corniceRun, volute} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {archBand, dormer, fan, quayRow, raiseRow, ribbon, shopFrame, urn, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-81-91-footprints.json';

/**
 * Haarlemmerstraat 81-91 (building coverage block F, 2026-12-22): six shop houses on the south side up to the Binnen Brouwersstraat
 * corner, 31 m of front, with live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (TMX7316010203-002620_pano_0006, June 2022, 5.5 m), and for
 * the side of 91 on TMX7316010203-002531_pano_0005_000028 (April 2022), checked against the 3DBAG eaves.
 * House by house, from the left:
 *  - 81: dark brown bell gable, carved feet with the ANNO stones, black shop front;
 *  - 83: Art Nouveau of yellow brick and sandstone: whiplash arch over the first floor, iron balcony, canted bay window under a hood;
 *  - 85: aubergine paint, five floors, white shop front with two finials;
 *  - 87: brown brick with dark pilasters, a gabled dormer, a stone shop front;
 *  - 89: low brown bell gable with vases, white shop front;
 *  - 91: brown brick, bracketed cornice, and a white glazed bay of three floors on the corner.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  b81: 'brick', yellow: 'ochre', sand: 'sandstone', plum: 'blue', b87: 'greyBrick', band: 'pink', b89: 'red', b91: 'bronze', white: 'stone', hard: 'concrete',
  frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', door: 'white',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD} = windowKinds(C.dark, C.dark);
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const shop = (s0: number, s1: number, y0: number, y1: number, sign?: [number, number], out = 0.12): Win => retailBay((s0 + s1) / 2, s1 - s0, [y0, y1], sign ? {signs: {main: {y0: sign[0], y1: sign[1], outM: out}}} : {});
/** brick heads and sills over a grid of windows */
const heads = (b: BuildingTools, F: FR, cols: number[], w: number, ys: [number, number][], head: Col, sill: Col = C.white) => {
  for (const s of cols) for (const [y0, y1] of ys) { fan(b, F, s, y1, w, head, 0.24); slab(b, F.f, s, y0 - 0.1, w + 0.12, 0.1, 0.11, sill, 0); }
};
const gable = (len: number, axis: number, neckHalf: number, shoulderY: number, clawTopY: number, corniceY: number, corniceH: number, corniceHalf: number, apexY: number) =>
  ({x0: 0.02, x1: len - 0.02, axis, neckHalf, shoulderY, clawTopY, corniceY, corniceH, corniceHalf, apexY, thick: 0.35, crown: 'segment' as const});

const TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
/** a cornice on brackets, as over 91 and round its corner */
const bracketed = (b: BuildingTools, F: FR, y: number) => {
  slab(b, F.f, F.len / 2, y, F.len, 0.16, 0.08, C.white, 0); corniceRun(b, F.f, 0.02, F.len - 0.02, y + 0.72, 0.28, 0.6, C.white);
  const n = Math.round(F.len / 0.52); for (let k = 0; k < n; k++) slab(b, F.f, (k + 0.5) * F.len / n, y + 0.16, 0.12, 0.56, 0.32, C.white, 0);
};

export function buildHaarlemmerstraat8191(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [7.6, -10.4], [-20.8, -23.0]), {L0, rings} = q;
  // BAG panden 0..5 = 81, 83, 85, 87, 89, 91

  // ---- 81: the bell gable of the ANNO stones
  const H81 = q.house(rings[0], 0, 5.55), b81 = [0.97, 2.68, 4.38], r81 = [pair(3.8, 5.9), pair(6.55, 8.55), pair(9.25, 10.75)], a81 = 2.72;
  const f81 = front('n24', H81.L, [[3.6, C.iron], [99, C.b81]], [...cells(b81, 1.2, r81.slice(0, 2), SASHD(1, 2)), ...cells(b81, 1.2, r81.slice(2), SASH(3, 2)), shop(0.3, 4.05, 0.12, 2.75, [2.83, 3.39]), at(4.72, 0.85, [0.1, 2.72], DOOR(2.05))], (t, F) => {
    shopFrame(t, F, [2.8, 3.42, 3.58], [[0.14, 0.24], [4.18, 0.14], [F.len - 0.14, 0.24]], {pier: C.iron, fascia: C.iron, cornice: C.iron}, {proj: 0.2});
    heads(t, F, b81, 1.2, r81, C.b81);
    bellGable(t, F.f, gable(F.len, a81, 0.92, 11.45, 13.95, 14.75, 0.28, 1.32, 16.05), {brick: C.b81, stone: C.white, frame: C.frame, feet: {kind: 'carved', w: 1.15, h: 0.85}, band: 0.24});
    faceWindow(t, F, a81, 11.6, 1.05, 1.4, 0.05, {frame: C.frame, dark: C.dark}); drawHoistBeam(t, F, a81, 15.3, {c: C.white, reach: 1.6, out: 0.05});
  });

  // ---- 83: Art Nouveau
  const H83 = q.house(rings[1], 5.55, 10.93), m = 2.63;
  const f83 = front('n24', H83.L, [[4.35, C.white], [99, C.yellow]], [
    at(1.1, 0.66, [4.95, 6.95], SASH(2, 3)), at(m, 1.42, [4.6, 6.95], SASH(2, 3)), at(4.14, 0.66, [4.95, 6.95], SASH(2, 3)), ...cells([1.06, m, 4.18], 1.08, [pair(12.75, 13.75)], SASH(4, 2)),
    at(0.78, 0.9, [0.1, 3.1], DOOR(2.4)), shop(1.4, 4.95, 0.12, 3.1, [3.24, 3.86])], (t, F) => {
    shopFrame(t, F, [3.15, 3.95, 4.3], [[0.16, 0.28], [1.31, 0.12], [F.len - 0.17, 0.3]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3});
    // the sandstone field with its flat arch, held by two whiplash stems
    const arc = Array.from({length: 11}, (_, k): [number, number] => [1.95 * Math.cos(Math.PI * k / 10), 7.05 + 0.62 * Math.sin(Math.PI * k / 10)]);
    poly(t, F.f, m, 0, [[1.95, 7.05], [2.45, 7.05], [2.3, 8.1], [1.95, 8.62], [-1.95, 8.62], [-2.3, 8.1], [-2.45, 7.05], [-1.95, 7.05], ...arc.slice(1, -1).reverse()], 0.12, C.sand, 0);
    for (const sg of [-1, 1] as const) {
      const S = (u: number) => m + sg * u;
      ribbon(t, F, ([[2.02, 4.62], [1.98, 5.2], [2.1, 5.9], [2.3, 6.6], [2.36, 7.2], [2.2, 7.85], [1.95, 8.3]] as [number, number][]).map(([u, y]): [number, number] => [S(u), y]), 0.26, 0.24, C.sand, 0);
      volute(t, F.f, S(2.1), 4.72, 0.24, sg, C.sand, {out: 0.05, d: 0.24, back: 0.1}); volute(t, F.f, S(1.92), 8.3, 0.2, sg === 1 ? -1 : 1, C.sand, {out: 0.12, d: 0.2, back: 0.15});
      slab(t, F.f, S(2.46), 8.7, 0.34, 6.3, 0.1, C.sand, 0); slab(t, F.f, S(2.46), 15.0, 0.4, 0.5, 0.3, C.sand, -0.12); // corner piers
    }
    // iron balcony
    slab(t, F.f, m, 4.38, 1.95, 0.12, 0.62, C.white, 0);
    for (let k = 0; k <= 8; k++) slab(t, F.f, m - 0.9 + k * 0.225, 4.5, 0.035, 0.62 + 0.16 * Math.sin(Math.PI * k / 8), 0.035, C.white, 0.56);
    ribbon(t, F, Array.from({length: 9}, (_, k): [number, number] => [m - 0.92 + k * 0.23, 5.15 + 0.17 * Math.sin(Math.PI * k / 8)]), 0.06, 0.06, C.white, 0.55);
    for (const s of [-0.92, 0.92]) slab(t, F.f, m + s, 5.08, 0.05, 0.05, 0.56, C.white, 0.03);
    // canted bay under its hood
    cantedBayOn(t, F.f, {plan: {t: m, base: 4.0, front: 1.7, out: 0.62}, body: [8.85, 11.15], windows: [{y0: 9.0, y1: 10.95, cols: 3, rows: 2, rowWeights: [2, 1], sideCols: 3, margin: 0.09, out: 0.02}],
      bands: [{y: 8.72, h: 0.16, d: 0.12, colour: C.sand}, {y: 11.15, h: 0.42, d: 0.1, colour: C.sand}, {y: 11.57, h: 0.14, d: 0.2, colour: C.sand}], corbel: {y0: 8.05, foot: 0.45, colour: C.sand}, colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.frame}});
    poly(t, F.f, m, 11.71, Array.from({length: 11}, (_, k): [number, number] => [2.15 * Math.cos(Math.PI * k / 10), 0.86 * Math.sin(Math.PI * k / 10)]), 0.34, C.sand, 0);
    for (const s of [1.06, m, 4.18]) archBand(t, F, s, 13.82, 1.1, 0.2, C.sand, 0.2, 0.06);
    // the swept cornice and the dormer behind it
    ribbon(t, F, [[0.4, 14.95], [1.2, 14.75], [1.9, 14.9], [m, 15.05], [3.35, 14.9], [4.05, 14.75], [4.85, 14.95]], 0.3, 0.34, C.sand, 0); longBand(t, F, 0.38, F.len - 0.38, 14.3, 14.5, 0.12, C.sand);
    dormer(t, F, m, 15.2, 1.5, 1.35, TRIM, {lights: 2, out: -0.25});
  });

  // ---- 85: aubergine, five floors
  const H85 = q.house(rings[2], 10.93, 16.18), b85 = [0.75, 2.35, 3.98], r85 = [pair(4.95, 7.0), pair(8.0, 9.85), pair(10.95, 12.8), pair(13.9, 15.45)];
  const f85 = front('n24', H85.L, [[4.55, C.white], [99, C.plum]], [...cells([b85[0], b85[2]], 1.05, r85, SASH(1, 2)), ...cells([b85[1]], 1.2, r85, SASH(1, 2)), shop(0.3, 4.95, 0.12, 3.6, [4.03, 4.33])], (t, F) => {
    shopFrame(t, F, [4.0, 4.36, 4.6], [[0.15, 0.26], [F.len - 0.15, 0.26]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.32});
    for (const s of [0.16, F.len - 0.16]) urn(t, F, s, 4.6, 0.75, 0.15, C.white, 0.02);
    for (const s of [b85[0], b85[2]]) for (const [y0] of r85) slab(t, F.f, s, y0 - 0.1, 1.17, 0.1, 0.11, C.white, 0); for (const [y0] of r85) slab(t, F.f, b85[1], y0 - 0.1, 1.32, 0.1, 0.11, C.white, 0);
    bracketed(t, F, 16.1);
  });

  // ---- 87: dark pilasters and the gabled dormer
  const H87 = q.house(rings[3], 16.18, 21.4), b87 = [1.22, 2.52, 3.8], r87 = [pair(5.0, 7.1), pair(8.0, 9.9), pair(10.8, 12.7)];
  const f87 = front('n24', H87.L, [[4.9, C.hard], [99, C.b87]], [...cells(b87, 0.88, r87, SASH(2, 3)), shop(0.42, 4.72, 0.12, 3.6)], (t, F) => {
    slab(t, F.f, F.len / 2, 4.05, F.len, 0.72, 0.1, C.hard, 0); longBand(t, F, 0, F.len, 4.77, 4.92, 0.2, C.hard); for (const s of [0.18, F.len - 0.18]) slab(t, F.f, s, 0.02, 0.34, 4.03, 0.08, C.hard, 0);
    for (const s of b87) { archBand(t, F, s, 7.16, 0.95, 0.38, C.band, 0.2, 0.07); slab(t, F.f, s, 9.94, 1.0, 0.16, 0.06, C.band, 0); slab(t, F.f, s, 12.74, 1.0, 0.16, 0.06, C.band, 0); for (const y of [4.95, 7.88, 10.68]) slab(t, F.f, s, y, 1.0, 0.12, 0.11, C.hard, 0); }
    for (const s of [0.42, F.len - 0.42]) slab(t, F.f, s, 5.0, 0.3, 8.3, 0.08, C.band, 0);
    for (const s of [0.16, F.len - 0.16]) slab(t, F.f, s, 13.3, 0.32, 1.45, 0.36, C.b87, -0.3);
    longBand(t, F, 0.34, F.len - 0.34, 13.35, 13.8, 0.1, C.white); corniceRun(t, F.f, 0.34, F.len - 0.34, 13.8, 0.28, 0.45, C.white);
    // dormer: timber cheeks under a steep overhanging gable
    slab(t, F.f, 2.4, 14.1, 1.55, 1.3, 1.5, C.b87, -1.6); faceWindow(t, F, 2.4, 14.2, 0.95, 1.0, -0.1, {frame: C.frame, dark: C.dark});
    poly(t, F.f, 2.4, 15.35, [[-0.8, 0], [0.8, 0], [0, 1.05]], 1.6, C.b87, -1.62); for (const sg of [-1, 1]) ribbon(t, F, [[2.4 + sg * 1.05, 15.05], [2.4, 16.5]], 0.16, 0.3, C.white, -0.05);
  });

  // ---- 89: the low bell gable with vases
  const H89 = q.house(rings[4], 21.4, 26.72), b89 = [1.42, 3.55], r89 = [pair(4.15, 6.05), pair(6.75, 8.1)], a89 = 2.45;
  const f89 = front('n24', H89.L, [[3.55, C.white], [99, C.b89]], [...cells(b89, 1.38, r89, SASH(3, 2)), shop(0.35, 2.65, 0.12, 3.1, [3.18, 3.39]), at(3.25, 0.85, [0.1, 3.1], DOOR(2.35)), at(4.4, 0.85, [0.1, 3.1], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [3.15, 3.42, 3.56], [[0.16, 0.28], [2.74, 0.16], [3.82, 0.24], [F.len - 0.2, 0.32]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.24});
    heads(t, F, b89, 1.38, r89, C.b89);
    bellGable(t, F.f, gable(F.len, a89, 0.82, 9.1, 11.0, 11.65, 0.22, 1.0, 12.35), {brick: C.b89, stone: C.white, frame: C.frame, crest: {kind: 'vase', h: 0.72}, feet: {kind: 'vase', h: 0.68}, band: 0.14});
    faceWindow(t, F, a89, 9.15, 0.85, 1.15, 0.05, {frame: C.frame, dark: C.dark}); drawHoistBeam(t, F, a89, 11.9, {c: C.white, reach: 1.1, out: 0.05});
  });

  // ---- 91: the corner with the white bay
  const H91 = q.house(rings[5], 26.72, 31.07), b91 = [1.12, 3.05], r91 = [pair(4.2, 6.2), pair(7.25, 9.25), pair(10.3, 12.15)];
  const f91 = front('n24', H91.L, [[99, C.b91]], [...cells(b91, 1.18, r91, SASH(1, 2)), at(0.52, 0.8, [0.1, 2.9], DOOR(2.2)), shop(1.25, 4.1, 0.12, 2.9)], (t, F) => {
    longBand(t, F, 1.15, F.len - 0.12, 3.35, 3.5, 0.2, C.white); for (const s of [1.12, 4.2]) slab(t, F.f, s, 0.02, 0.14, 3.33, 0.08, C.iron, 0); slab(t, F.f, 2.66, 2.95, 2.94, 0.4, 0.09, C.iron, 0);
    heads(t, F, b91, 1.18, r91, C.b81, C.b91); bracketed(t, F, 13.0);
    dormer(t, F, 2.35, 14.1, 1.05, 1.05, TRIM, {flat: true, out: -0.2});
  });
  const LC = line([-20.86, -23.05], [-22.5, -22.7]);
  const f91c = front('n348', LC, [[4.0, C.iron], [99, C.b91]], [at(0.84, 0.95, [0.1, 2.9], DOOR(2.2))], (t, F) => {
    longBand(t, F, 0, F.len, 3.3, 3.75, 0.16, C.iron);
    cantedBayOn(t, F.f, {plan: {t: F.len / 2, base: F.len - 0.06, front: 0.95, out: 0.55}, body: [4.4, 13.45], corbel: {y0: 3.9, foot: 0.6}, colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.frame},
      windows: [4.95, 7.95, 10.95].map(y0 => ({y0, y1: y0 + 1.75, cols: 1, rows: 2, rowWeights: [2, 1], sideCols: 1, margin: 0.08, out: 0.02})), bands: [4.62, 7.0, 7.62, 10.0, 10.62, 13.0].map(y => ({y, h: 0.16, d: 0.07})).concat([{y: 13.45, h: 0.16, d: 0.14}])});
  });
  const LS = line([-22.5, -22.6], [-25.6, -17.0]), bs = [3.95, 5.65], rs = [pair(4.3, 6.25), pair(7.25, 9.25), pair(10.3, 12.15)];
  const f91s = front('n299', LS, [[3.9, C.iron], [99, C.b91]], [...cells(bs, 1.1, rs, SASH(1, 2)), at(1.95, 2.3, [0.95, 2.75], SASH(3, 1)), at(4.75, 2.3, [0.95, 2.75], SASH(3, 1))], (t, F) => {
    heads(t, F, bs, 1.1, rs, C.b81, C.b91); for (const [y0, y1] of rs) slab(t, F.f, 2.1, y0, 1.15, y1 - y0, 0.05, C.white, 0); // the painted sign boards
    longBand(t, F, 0, F.len, 3.35, 3.75, 0.14, C.iron); bracketed(t, F, 13.0);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 13, eaves: 11.4, ridge: 14.2, across: true, acrossOnFront: true, rear: 9}, 1: {depth: 12, eaves: 15.1, ridge: 16.4, run: 4, rear: 12}, 2: {depth: 11, eaves: 16.9, ridge: 17.6, run: 3, rear: 13},
    3: {depth: 12, eaves: 14.0, ridge: 16.0, run: 5, rear: 10}, 4: {depth: 13, eaves: 9.05, ridge: 11.3, across: true, acrossOnFront: true, rear: 8}, 5: {depth: 12, eaves: 13.9, ridge: 15.4, run: 4, rear: 13.6},
  }, {walls: [C.b81, C.yellow, C.plum, C.b87, C.b89, C.b91], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.door]}, [f81, f83, f85, f87, f89, f91, f91c, f91s], [L0, LC, LS]);
}
