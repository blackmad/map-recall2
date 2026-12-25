import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, type V2} from './canal-gables';
import {at, entablature, fan, ironRail, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import {BLOCK_LETTERS} from './block-letters';
import source from './the-movies-footprints.json';

/**
 * The Movies, Haarlemmerdijk 155-163 (2026-12-23): the cinema of 1912 and the houses it fills, 17.6 m of front. It replaces the texture-free
 * venue model that covered all three BAG buildings but drew one front, which left a hole where 155, 157 and 163 stand. Measured on a rectified
 * municipal panorama every 5 m (b_20241211_1256_Track12_Sphere_00582 to 00586, December 2024). From the left:
 *  - 155: brown brick, a wide three-part window, a deep white cornice with an oval light; live shop window (David's yes of 22 December 2026);
 *  - 157: brown brick neck gable with a round head, white bands and a hoist beam; the cinema's cafe behind a tall window;
 *  - 161: the cinema: cream front, bracketed cornice, red letters on an iron rail, the programme board over the open entrance;
 *  - 163: brown brick, three wide windows, two iron balconies, four stubs on the parapet; its shop window is papered with a mural.
 * The programme board carries dark lines and no film titles. The halls behind keep the plan of the map; their height is 3DBAG's.
 */
const C = {red: 'red', brick: 'brick', b163: 'greyBrick', cream: 'ochre', leaf: 'green', mural: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildTheMovies(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [11.005, -3.362], [-1.746, -15.498]), {L0, P, settle} = q, X = [0, 4.3, 8.29, 12.05, 17.6];
  const rings = [
    settle([P(X[0], 0), P(X[1], 0), P(3.98, -16), P(3.06, -16), P(3.06, -14.93), P(-0.25, -14.94)]), settle([P(X[1], 0), P(X[2], 0), P(7.81, -17.18), P(3.89, -17.08)]),
    settle([P(X[2], 0), P(X[3], 0), P(X[3], -12), P(7.96, -12)]), settle([P(X[3], 0), P(X[4], 0), P(17.46, -12), P(X[3], -12)]),
    [P(7.96, -12), P(17.46, -12), P(17.42, -22.43), P(15.39, -22.41), P(15.36, -26.57), P(11.1, -26.63), P(10.75, -36.98), P(0.4, -37.11), P(0.58, -20), P(7.71, -19.95)],
  ];
  const sash = (t: BuildingTools, F: FR, s: number, w: number, y: [number, number], brick: Col) => { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.14, brick, 0.24); };

  // ---- 155
  const H155 = q.house(rings[0], X[0], X[1]), w155 = [1.32, 3.14], y155 = pair(4.66, 6.34), top155 = pair(7.4, 8.5);
  const f155 = front('n43', H155.L, [[4.1, C.white], [99, C.brick]], [...w155.map(s => at(s, 1.2, y155, SASHD(2, 2))), at(2.2, 3.0, top155, {...SASH(1, 1), cols: 3}), shopBay(0.66, 3.08, [0.76, 3.28], [3.5, 3.92], 0.08), at(3.58, 0.76, [0.1, 3.28], DOORD(2.12))], (t, F) => {
    longBand(t, F, 0, 3.12, 0.03, 0.5, 0.07, C.white); for (const s of [0.42, 3.15, 4.08]) slab(t, F.f, s, 0.03, 0.16, 3.4, 0.09, C.white, 0); longBand(t, F, 0.08, F.len - 0.06, 3.96, 4.1, 0.24, C.white); for (const s of w155) sash(t, F, s, 1.2, y155, C.brick); sash(t, F, 2.2, 3.0, top155, C.brick);
    slab(t, F.f, 2.16, 7.14, 1.44, 0.1, 0.4, C.white, 0); slab(t, F.f, 2.16, 7.64, 1.44, 0.09, 0.4, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, 2.16 + sg * 0.68, 7.24, 0.07, 0.4, 0.38, C.white, 0); slab(t, F.f, 2.16, 7.36, 1.3, 0.05, 0.36, C.iron, 0);
    entablature(t, F, [9.1, 9.98, 10.64], C.white, {proj: 0.42}); poly(t, F.f, 2.2, 9.62, Array.from({length: 12}, (_, k): V2 => { const a = k * Math.PI / 6; return [0.36 * Math.cos(a), 0.15 * Math.sin(a) * (1.25 - 0.25 * Math.abs(Math.cos(a)))]; }), 0.05, C.iron, 0.05); for (const s of [0.24, 3.96]) slab(t, F.f, s, 8.5, 0.06, 0.4, 0.07, C.iron, 0);
    // the shop's brown sign on its bracket
    slab(t, F.f, 0.2, 3.3, 0.05, 0.4, 0.5, C.leaf, 0.1); slab(t, F.f, 0.2, 3.72, 0.04, 0.04, 0.62, C.iron, 0);
  });

  // ---- 157
  const H157 = q.house(rings[1], X[1], X[2]), w157 = [1.07, 2.76], y157 = pair(4.62, 6.34), up157 = pair(7.5, 8.66), a157 = 1.97, e157 = H157.L.L - 0.03;
  const f157 = front('n43', H157.L, [[4.06, C.white], [99, C.brick]], [...w157.map(s => at(s, 0.98, y157, SASHD(2, 3))), at(a157, 1.5, up157, SASHD(2, 2)), shopBay(0.42, 1.98, [0.76, 3.72]), at(2.48, 0.76, [0.1, 3.72], DOORD(2.2)), at(3.44, 0.7, [0.1, 3.72], DOORD(2.2))], (t, F) => {
    longBand(t, F, 0.36, 2.04, 0.03, 0.64, 0.07, C.white); for (const s of [0.28, 2.08, 2.98, 3.9]) slab(t, F.f, s, 0.03, 0.14, 3.86, 0.1, C.white, 0); longBand(t, F, 0, F.len, 3.92, 4.08, 0.2, C.white);
    for (const s of w157) { surround(t, F, s, 0.98, y157, C.white); fan(t, F, s, 6.5, 1.12, C.brick, 0.34); slab(t, F.f, s, 6.78, 0.3, 0.4, 0.1, C.white, 0); }
    longBand(t, F, 0, 0.42, 6.46, 6.74, 0.05, C.white); longBand(t, F, 1.72, 2.12, 6.46, 6.74, 0.05, C.white); longBand(t, F, 3.42, F.len, 6.46, 6.74, 0.05, C.white); longBand(t, F, 0, F.len, 7.2, 7.32, 0.06, C.white);
    surround(t, F, a157, 1.5, up157, C.white); for (const s of [0.18, F.len - 0.18]) slab(t, F.f, s, 8.42, 0.34, 0.1, 0.06, C.white, 0); for (const s of [0.24, 1.92, 3.72]) slab(t, F.f, s, 6.2, 0.06, 0.62, 0.08, C.iron, 0);
    const side: V2[] = [[1.62, 9.12], [1.42, 9.26], [1.2, 9.6], [1.02, 10.05], [0.86, 10.6], [0.8, 11.02], [0.8, 11.32], [0.56, 11.34], [0.5, 11.56], [0.3, 11.74]], g: V2[] = [[0.03, 8.96], [e157, 8.96], [e157, 9.12], ...side.map(([x, y]): V2 => [a157 + x, y]), [a157, 11.82], ...[...side].reverse().map(([x, y]): V2 => [a157 - x, y]), [0.03, 9.12]];
    gableFace(t, F.f, g, 0.35, C.brick, 0.05, [{s: a157, w: 0.68, y: [9.32, 10.24], head: 'flat', cols: 1, frame: C.frame, ring: {w: 0.09, c: C.white}, sill: C.white}]);
    for (const [s, y, w] of [[0.18, 9.12, 0.36], [e157 - 0.15, 9.12, 0.36], [a157 - 0.69, 11.33, 0.3], [a157 + 0.69, 11.33, 0.3]]) slab(t, F.f, s, y, w, 0.07, 0.5, C.hard, -0.38); for (const sg of [-1, 0, 1]) slab(t, F.f, a157 + sg * 0.78, 8.8, 0.18, 0.32, 0.12, C.white, 0); drawHoistBeam(t, F, a157 + 0.06, 10.9, {c: C.white, reach: 1.3, out: 0.06});
  });

  // ---- 161, the cinema
  const H161 = q.house(rings[2], X[2], X[3]), w161 = [1.06, 2.78], y161 = [pair(5.0, 6.02), pair(7.64, 8.78), pair(9.86, 10.94)];
  const f161 = front('n43', H161.L, [[4.2, C.iron], [99, C.cream]], [...cells(w161, 1.04, y161, SASHD(2, 1)), at(1.1, 1.3, [0.06, 2.36], DOORD(2.3)), at(2.62, 1.3, [0.06, 2.36], DOORD(2.3))], (t, F) => {
    for (const s of [0.16, F.len - 0.16]) slab(t, F.f, s, 0.03, 0.3, 4.0, 0.1, C.iron, 0); for (const s of w161) for (const y of y161) { surround(t, F, s, 1.04, y, C.white); slab(t, F.f, s, y[0] - 0.24, 1.34, 0.12, 0.08, C.white, 0); }
    // the canopy, the programme board with its bulbs, dark lines where the titles hang
    slab(t, F.f, F.len / 2, 4.12, F.len - 0.1, 0.24, 1.15, C.white, 0); slab(t, F.f, F.len / 2, 2.5, 3.3, 1.52, 0.95, C.iron, 0); slab(t, F.f, F.len / 2, 2.56, 3.2, 1.4, 0.04, C.white, 0.95);
    for (let k = 0; k < 6; k++) slab(t, F.f, F.len / 2, 2.74 + k * 0.2, [0.9, 1.7, 1.4, 1.2, 2.2, 2.6][k], 0.1, 0.05, k === 5 ? C.red : C.iron, 0.99); for (const sg of [-1, 1]) slab(t, F.f, F.len / 2 + sg * 1.62, 2.52, 0.06, 1.48, 0.08, C.hard, 0.95);
    // THE MOVIES in red letters on two iron rails, the first and the last leg swung out below
    for (const y of [6.3, 6.86]) slab(t, F.f, F.len / 2, y, 3.72, 0.05, 0.05, C.iron, 0.62); for (const s of [0.4, 1.9, 3.4]) slab(t, F.f, s, 6.3, 0.05, 0.05, 0.64, C.iron, 0);
    let x = 0.06; const n = 'THE MOVIES', u = 0.34; for (const [k, ch] of [...n].entries()) { const w = ch === ' ' ? 0.24 : ch === 'I' ? 0.17 : ch === 'M' ? 0.46 : u; for (const p of BLOCK_LETTERS[ch] ?? []) poly(t, F.f, x, 6.16, p.map(([a, c]): V2 => [a * w, c * 0.82]), 0.1, C.red, 0.68); if (k === 0) poly(t, F.f, x, 5.5, [[-0.06, 0], [0.12, 0.2], [0.224, 0.66], [0.116, 0.66], [0.02, 0.4]], 0.1, C.red, 0.68); if (k === n.length - 1) poly(t, F.f, x, 5.5, [[0.42, 0], [0.34, 0.66], [0.04, 0.66], [0.16, 0.46]], 0.1, C.red, 0.68); x += w + 0.055; }
    entablature(t, F, [11.2, 11.66, 12.3], C.white, {proj: 0.5}); longBand(t, F, 0, F.len, 9.3, 9.42, 0.07, C.white); for (const s of [0.18, 1.9, F.len - 0.18]) { slab(t, F.f, s, 11.1, 0.16, 0.62, 0.2, C.white, 0); slab(t, F.f, s, 11.5, 0.18, 0.3, 0.38, C.white, 0); } for (const s of [0.24, 1.92, F.len - 0.2]) for (const y of [7.1, 9.6]) slab(t, F.f, s, y, 0.05, 0.6, 0.07, C.iron, 0);
  });

  // ---- 163
  const H163 = q.house(rings[3], X[3], X[4]), w163 = [1.12, 2.78, 4.42], lo = pair(4.66, 6.5), hi = pair(7.42, 9.2);
  const f163 = front('n43', H163.L, [[4.0, C.white], [99, C.b163]], [at(w163[0], 1.06, lo, SASHD(2, 2)), at(w163[2], 1.0, lo, SASHD(2, 2)), at(w163[0], 1.06, hi, SASHD(2, 2)), at(w163[2], 1.0, hi, SASHD(2, 2)), at(w163[1], 1.08, [4.36, 6.5], SASHD(2, 2)), at(w163[1], 1.08, [7.16, 9.2], SASHD(2, 2)), at(2.6, 0.8, [0.36, 2.72], DOORD(2.3)), at(4.92, 0.74, [0.1, 3.2], DOORD(2.34))], (t, F) => {
    for (const s of w163) for (const y of [lo, hi]) { const w = s === w163[2] ? 1.0 : s === w163[1] ? 1.08 : 1.06, y0 = s === w163[1] ? y[0] - 0.28 : y[0]; surround(t, F, s, w, [y0, y[1]], C.white); fan(t, F, s, y[1] + 0.12, w + 0.16, C.b163, 0.28); }
    for (const y of [4.18, 6.9]) { slab(t, F.f, w163[1], y, 1.6, 0.1, 0.5, C.iron, 0); ironRail(t, F, w163[1], 1.5, y + 0.1, 1.0, C.iron, 0.42); for (const sg of [-1, 1]) for (let k = 0; k < 3; k++) slab(t, F.f, w163[1] + sg * 0.76, y + 0.1 + k * 0.45, 0.03, 0.04, 0.44, C.iron, 0); }
    // the parapet with its four stubs and stone caps
    longBand(t, F, 0, F.len, 11.02, 11.12, 0.08, C.hard); for (const s of [0.26, 2.0, 3.66, F.len - 0.24]) { slab(t, F.f, s, 10.7, 0.44, 0.62, 0.42, C.b163, -0.34); slab(t, F.f, s, 11.32, 0.5, 0.08, 0.5, C.hard, -0.38); } drawHoistBeam(t, F, w163[1], 10.6, {c: C.iron, reach: 1.1, out: 0.02}); for (const s of [0.2, 1.96, 3.62, 5.3]) for (const y of [6.9, 9.4]) slab(t, F.f, s, y, 0.06, 0.42, 0.07, C.iron, 0);
    // the white shop front: papered windows either side of a red door
    longBand(t, F, 0, F.len, 3.9, 4.02, 0.26, C.white); longBand(t, F, 0, F.len, 3.36, 3.46, 0.12, C.white); for (const s of [0.18, 4.2, 5.4]) slab(t, F.f, s, 0.03, 0.26, 3.34, 0.12, C.white, 0); longBand(t, F, 0.06, 4.3, 0.03, 0.3, 0.09, C.iron); slab(t, F.f, 2.6, 0.5, 0.6, 2.0, 0.04, C.red, -0.02); slab(t, F.f, 2.62, 0.95, 0.3, 0.8, 0.03, C.mural, 0.03);
    for (const [s, w, n] of [[1.2, 1.46, 5], [3.62, 0.86, 3]]) { slab(t, F.f, s, 0.8, w, 1.96, 0.05, C.iron, 0); for (let i = 0; i < n; i++) for (let j = 0; j < 9; j++) slab(t, F.f, s + ((i + 0.5) / n - 0.5) * (w - 0.1) , 0.86 + j * 0.206, (w - 0.1) / n - 0.012, 0.19, 0.035, (i * 5 + j * 3 + (j >> 1)) % 7 === 0 ? C.red : (i * 3 + j * 2) % 5 < 2 ? C.mural : (i + j * 5) % 4 === 0 ? C.iron : C.white, 0.05); }
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 9, eaves: 10.5, ridge: 11.1, run: 2, rear: 3.6}, 1: {depth: 9, eaves: 8.96, ridge: 11.1, across: true, acrossOnFront: true, steps: [gableSeat(P(X[1], 0), P(X[2], 0), 8.96)], rear: 3.6},
    2: {depth: 11.9, eaves: 12.2, ridge: 12.3, run: 1}, 3: {depth: 11.9, eaves: 11.0, ridge: 11.3, run: 2}, 4: {depth: 11.9, eaves: 7.1, ridge: 7.2, run: 1},
  }, {walls: [C.brick, C.brick, C.cream, C.b163, C.hard], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.leaf, C.leaf, C.dark, C.leaf, C.dark]}, [f155, f157, f161, f163], [L0]);
}
