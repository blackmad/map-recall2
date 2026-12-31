import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand} from './hand-block-kit';
import {front, pair, STOUT, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, type V2} from './canal-gables';
import {archBand, at, entablature, fan, joinRow, quayRow, raiseRow, ribbon, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {cornerBelt, cornerCrown, cornerDormer, wideFrame} from './kalkmarkt-corner-kit';
import source from './prins-hendrikkade-153-156-footprints.json';

/**
 * Prins Hendrikkade 153-156 (monument ensemble Kalkmarkt, 2026-12-23): 16.3 m of front between the corner house of the Kalkmarkt and number 152.
 * Measured on rectified municipal panoramas (b_20250108_1041_Track08 at 14 m for the tops, _Track11 at 6 m for the ground floors, January 2025). From the left:
 *  - 156 and 155: the corner house's other front under the same cream cornice, a white door case, a cream wooden front with two doors, a round dormer, a tall chimney;
 *  - 154: narrow red-brown gable with a round top, a blue-grey shop front under one flat arch;
 *  - 153: brown brick under a white cornice, a shop with a roller grille.
 * The grille's graffiti is left off; rear walls are inferred.
 */
const C = {corner: 'pink', h154: 'red', h153: 'brick', cream: 'ochre', shop: 'blue', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark, STOUT), {SASH: SASHD, DOOR: DOORD, SHOP: SHOPD} = windowKinds(C.dark, C.dark, STOUT);

export function buildPrinsHendrikkade153156(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [3.377, -0.345], [-8.603, -11.396]), {L0, P} = q, X = [0, 4.13, 9.41, 12.88, 16.28];
  const rings = ([[[0, 0], [4.13, 0], [4.11, -7.24], [-0.02, -7.87]], [[4.13, 0], [9.41, 0], [9.37, -9.98], [5.73, -7.0], [4.11, -7.24]], [[9.41, 0], [12.88, 0], [12.83, -12.91], [9.37, -11.48]], [[12.88, 0], [16.28, 0], [16.26, -13.41], [12.83, -12.91]]] as V2[][]).map(r => r.map(([s, d]) => P(s, d)));
  joinRow(q, rings, rings.map((_, i) => i));
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]), LID = {lintel: C.cream, moulding: C.hard} as const, CROWN = 12.7, BELT = 4.86;
  const wide = (t: BuildingTools, F: FR, s: number, w: number, y: [number, number]) => wideFrame(t, F, s, w, y, C.cream);
  const caps = (t: BuildingTools, F: FR, ss: number[]) => { for (const s of ss) { slab(t, F.f, s, 5.7, 0.36, 6.7, 0.06, C.corner, 0); slab(t, F.f, s, 12.4, 0.46, 0.24, 0.13, C.hard, 0); } };

  // ---- 156: the corner house goes on
  const H156 = house(0), b156 = [0.74, 2.88], y156 = [pair(5.8, 7.36), pair(8.24, 9.86), pair(10.72, 11.96)];
  const f156 = front('ne43', H156.L, [[99, C.corner]], [...b156.flatMap(s => y156.map((y, k) => at(s, 1.16, y, SASHD(3, k === 2 ? 3 : 4)))), at(0.66, 1.16, [3.2, 4.46], SASHD(3, 3)), at(2.86, 1.16, [3.2, 4.46], SASHD(3, 3)), at(2.86, 1.08, [0.88, 2.5], SASHD(2, 3)), at(0.7, 0.98, [0.14, 1.94], DOORD(1.7)), at(0.7, 0.98, [2.06, 2.5], SASHD(3, 1)), at(2.86, 1.06, [0.05, 0.5], SASHD(2, 1))], (t, F) => {
    for (const s of b156) for (const y of y156) wide(t, F, s, 1.16, y); for (const s of [0.66, 2.86]) wide(t, F, s, 1.16, [3.2, 4.46]); wide(t, F, 2.86, 1.08, [0.88, 2.5]); cornerCrown(t, F, CROWN, C.cream); cornerBelt(t, F, BELT, LID); caps(t, F, [1.76, 3.94]);
    for (const s of [0.05, 1.35]) { slab(t, F.f, s, 0.05, 0.28, 2.56, 0.12, C.cream, 0); slab(t, F.f, s, 0.3, 0.14, 2.1, 0.05, C.cream, 0.12); } slab(t, F.f, 0.7, 1.96, 1.04, 0.09, 0.08, C.cream, 0); slab(t, F.f, 0.7, 2.6, 1.62, 0.14, 0.18, C.cream, 0); slab(t, F.f, 0.7, 2.74, 1.8, 0.1, 0.3, C.cream, 0); slab(t, F.f, 0.7, 0.0, 1.3, 0.12, 0.4, C.hard, 0); wallAnchors(t, F, [[1.76, 8.0], [3.94, 10.2]], C.iron, 0.5);
  });

  // ---- 155: the cream wooden front with two doors
  const H155 = house(1), y155 = [pair(5.92, 7.42), pair(8.44, 10.0), pair(11.4, 12.18)], c155 = 2.36;
  const f155 = front('ne43', H155.L, [[99, C.corner]], [...[0.52, 4.18].flatMap(s => y155.map((y, k) => at(s, 0.6, y, SASHD(2, k === 2 ? 2 : 4)))), at(c155, 1.3, [5.92, 7.42], SASHD(4, 4)), at(c155, 1.3, [8.4, 10.06], SASHD(4, 4)), at(c155, 1.3, [10.62, 12.18], SASHD(2, 2)), at(0.92, 1.4, [0.98, 3.24], SASHD(4, 3)), at(0.92, 1.4, [3.44, 4.78], SASHD(4, 2)), at(2.36, 1.0, [0.12, 2.36], DOORD(2.1)), at(2.36, 1.0, [2.52, 3.2], SASHD(3, 1)), at(2.36, 1.0, [3.44, 4.78], SASHD(3, 2)), at(3.52, 0.68, [1.98, 3.24], SASHD(2, 2)), at(3.52, 0.68, [3.44, 4.78], SASHD(2, 2)), at(4.5, 0.74, [1.14, 3.24], DOORD(1.9)), at(4.5, 0.74, [3.44, 4.78], SASHD(2, 2)), at(0.92, 1.3, [0.05, 0.52], SASHD(2, 1))], (t, F) => {
    for (const s of [0.52, 4.18]) for (const y of y155) wide(t, F, s, 0.6, y); for (const y of [pair(5.92, 7.42), pair(8.4, 10.06), pair(10.62, 12.18)]) wide(t, F, c155, 1.3, y); cornerCrown(t, F, CROWN, C.cream); cornerBelt(t, F, BELT, LID); caps(t, F, [1.32, 3.4, 5.06]);
    for (const [s, w, y0] of [[0.11, 0.2, 0.8], [1.74, 0.22, 0.12], [3.02, 0.3, 0.12], [3.99, 0.24, 1.1], [5.02, 0.28, 1.1]]) slab(t, F.f, s, y0, w, BELT - y0, 0.1, C.cream, 0); for (const [s, w] of [[0.92, 1.38], [2.36, 1.0], [3.52, 0.68], [4.5, 0.74]]) slab(t, F.f, s, 3.26, w, 0.16, 0.07, C.cream, 0); slab(t, F.f, 0.92, 0.82, 1.4, 0.14, 0.16, C.cream, 0); slab(t, F.f, 2.36, 2.38, 1.0, 0.12, 0.07, C.cream, 0); slab(t, F.f, 3.52, 1.84, 0.7, 0.12, 0.14, C.cream, 0);
    for (const sg of [-1, 1]) ribbon(t, F, [[c155 + sg * 0.1, 2.6], [c155 + sg * 0.38, 2.86], [c155 + sg * 0.1, 3.12]], 0.04, 0.03, C.iron, -0.03);
    cornerDormer(t, F, 2.42, 13.7, {trim: C.cream, frame: C.frame, dark: C.dark, beam: C.white}); wallAnchors(t, F, [[1.42, 8.0], [3.36, 10.2]], C.iron, 0.5); stoop(t, F, 4.36, 1.02, 1.3, -1, {stone: C.hard, rail: C.iron});
    // the chimney behind the ridge, a stone cap with a crown on it
    slab(t, F.f, 1.88, 16.2, 0.86, 3.0, 0.8, C.corner, -3.6); slab(t, F.f, 1.88, 19.2, 1.02, 0.12, 0.96, C.hard, -3.68); slab(t, F.f, 1.88, 19.32, 1.22, 0.34, 1.16, C.hard, -3.78); slab(t, F.f, 1.88, 19.66, 0.26, 0.42, 0.26, C.hard, -3.33);
  });

  // ---- 154
  const H154 = house(2), b154 = [0.96, 2.42], y154 = [pair(3.36, 4.98), pair(6.16, 7.76), pair(8.98, 10.6)], a154 = 1.7, L154 = H154.len;
  const f154 = front('ne43', H154.L, [[2.8, C.shop], [99, C.h154]], [...b154.flatMap(s => y154.map(y => at(s, 1.08, y, SASH(1, 2)))), at(1.36, 1.7, [0.42, 1.94], SHOPD(1)), at(1.36, 1.7, [2.02, 2.34], SASHD(2, 1)), at(2.76, 0.84, [0.08, 1.94], DOORD(1.75)), at(2.76, 0.84, [2.02, 2.34], SASHD(1, 1))], (t, F) => {
    for (const s of b154) for (const y of y154) { surround(t, F, s, 1.08, y, C.white); fan(t, F, s, y[1] + 0.12, 1.16, C.h154, 0.2); } ribbon(t, F, Array.from({length: 9}, (_, k): V2 => { const a = k / 8; return [0.4 + 2.86 * a, 2.32 + 0.24 * Math.sin(Math.PI * a)]; }), 0.1, 0.1, C.shop, 0); slab(t, F.f, 2.28, 0.08, 0.1, 2.3, 0.07, C.white, 0); slab(t, F.f, 1.36, 0.28, 1.76, 0.14, 0.14, C.hard, 0); longBand(t, F, 0, L154, 2.76, 2.86, 0.08, C.shop); wallAnchors(t, F, [[0.18, 5.1], [1.7, 5.1], [L154 - 0.18, 5.1]], C.iron, 0.44);
    const side = (sg: number): V2[] => Array.from({length: 9}, (_, k): V2 => { const u = k / 8, half = sg > 0 ? L154 - a154 - 0.36 : a154 - 0.36; return [a154 + sg * (half + (0.48 - half) * (1 - (1 - u) ** 1.7)), 12.56 + 1.94 * u ** 1.25]; });
    gableFace(t, F.f, [[0.03, 11.0], [L154 - 0.03, 11.0], [L154 - 0.03, 12.56], ...side(1), [a154 + 0.48, 14.7], [a154 - 0.48, 14.7], ...side(-1).reverse(), [0.03, 12.56]], 0.42, C.h154, 0.05, [{s: a154, w: 1.04, y: [11.36, 12.34], head: 'flat', cols: 2, rows: 1, frame: C.frame, ring: {w: 0.07, c: C.white}}, {s: a154, w: 0.5, y: [13.06, 13.72], head: 'flat', cols: 1, rows: 1, frame: C.frame, ring: {w: 0.07, c: C.white}}], C.frame);
    ribbon(t, F, side(1).reverse(), 0.09, 0.5, C.h154, -0.35); ribbon(t, F, side(-1), 0.09, 0.5, C.h154, -0.35); for (const sg of [-1, 1]) slab(t, F.f, sg < 0 ? 0.2 : L154 - 0.2, 12.52, 0.34, 0.1, 0.52, C.hard, -0.37); slab(t, F.f, a154, 14.66, 1.12, 0.14, 0.56, C.hard, -0.39); poly(t, F.f, a154, 14.8, Array.from({length: 9}, (_, k): V2 => [0.45 * Math.cos(k * Math.PI / 8), 0.44 * Math.sin(k * Math.PI / 8)]), 0.4, C.hard, -0.33);
  });

  // ---- 153
  const H153 = house(3), b153 = [0.88, 2.4];
  const f153 = front('ne43', H153.L, [[2.7, C.white], [99, C.h153]], [...b153.flatMap(s => y154.map(y => at(s, 1.08, pair(y[0] + 0.04, y[1] - 0.06), SASHD(2, 3)))), at(0.62, 0.84, [0.1, 2.34], DOORD(2.0)), at(2.3, 1.74, [0.12, 2.3], SHOPD(1))], (t, F) => {
    for (const s of b153) for (const y of y154) { surround(t, F, s, 1.08, [y[0] + 0.04, y[1] - 0.06], C.white); fan(t, F, s, y[1] + 0.06, 1.16, C.h153, 0.2); }
    // the shop's roller grille: a closed foot, slats over it, the awning's green box
    slab(t, F.f, 2.3, 0.14, 1.66, 0.78, 0.06, C.hard, -0.12); for (let k = 0; k < 9; k++) slab(t, F.f, 2.3, 0.98 + k * 0.14, 1.66, 0.05, 0.05, C.hard, -0.12); for (let k = 0; k < 7; k++) slab(t, F.f, 1.58 + k * 0.24, 0.92, 0.04, 1.24, 0.04, C.hard, -0.115);
    slab(t, F.f, 2.3, 2.34, 1.9, 0.22, 0.26, C.leaf, 0); for (let k = 0; k < 6; k++) slab(t, F.f, 1.5 + k * 0.32, 2.2, 0.16, 0.14, 0.05, k % 2 ? C.white : C.leaf, 0.2); longBand(t, F, 0, F.len, 2.62, 2.78, 0.14, C.white); archBand(t, F, 0.62, 2.36, 0.8, 0.04, C.white, 0.08, 0.05);
    entablature(t, F, [10.86, 11.24, 11.66], C.white, {proj: 0.4}); wallAnchors(t, F, [[1.64, 5.2], [1.64, 8.0]], C.iron, 0.44);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 7.2, eaves: 13.7, ridge: 17.6, run: 2.7}, 1: {depth: 7, eaves: 13.7, ridge: 17.6, run: 2.7, rear: 13}, 2: {depth: 11.4, eaves: 11.1, ridge: 13.9, across: true, acrossOnFront: true, steps: [gableSeat(P(X[2], 0), P(X[3], 0), 11.0)]}, 3: {depth: 8, eaves: 11.6, ridge: 12.4, run: 2.4, rear: 5},
  }, {walls: [C.corner, C.corner, C.h154, C.h153], roof: C.slate, ledge: C.cream, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf, C.leaf]}, [f156, f155, f154, f153], [L0]);
}
