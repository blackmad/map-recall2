import type {BuildingTools} from './cultural-builders';
import {face, flushFaces, opening, planFrame, resetFaces, wall, type Col, type Face, type P2} from './modern-front-kit';
import {ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import {signHeight, storeSign, type Decal} from './store-sign-kit';

/**
 * Praxis, Draaierweg 9: BAG pand 0363100012124847 (1986). A hall of pale profiled steel, upright ribs on the hall and lying ribs on the offices in
 * the south corner, yellow boards with red letters and a slatted timber awning over the entrance.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement (0.93 m NAP).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 15 and 16 September 2025, laid flat on the BAG outline; roof height from 3DBAG LoD2.2
 * (CC BY 4.0).
 * INFERRED: the north-east side, the windows under the awning (pallets and fences stand before them), the depth of the brick annex.
 */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
const STEEL: Col = 'stone', RIB: Col = 'sandstone', DARK: Col = 'copper', PANEL: Col = 'greyBrick', BRICK: Col = 'brick', YELLOW: Col = 'gold', WOOD: Col = 'bronze', RED: Col = 'red', WHITE: Col = 'frame', ROOFING: Col = 'concrete';
/** The BAG outline, counter-clockwise from the west corner on the road. */
const RING: P2[] = [[-51.393, -8.935], [-24.202, -26.285], [-3.316, 6.465], [34.417, -17.621], [46.069, 0.676], [32.556, 9.304], [11.993, 22.43], [9.141, 17.962], [-21.691, 37.637]];
const LOW = -0.4, TOP = 6.75, edge = (i: number) => fr(RING[i], RING[(i + 1) % RING.length]);

/** Ribs of the profiled steel between two places, upright or lying, cut out round the openings. */
function ribs(b: BuildingTools, F: Face, t0: number, t1: number, lying: boolean) {
  const span = lying ? TOP - 0.25 - LOW : t1 - t0, n = Math.round(span / (lying ? 0.32 : 0.55));
  for (let k = 0; k < n; k++) {
    const c = (lying ? LOW : t0) + (k + 0.5) * span / n, cuts = F.holes.filter(h => lying ? h.y0 < c + 0.12 && h.y1 > c - 0.12 : h.t0 < c + 0.14 && h.t1 > c - 0.14).map(h => lying ? [h.t0 - 0.06, h.t1 + 0.06] : [h.y0 - 0.06, h.y1 + 0.06]).sort((p, q) => p[0] - q[0]);
    let p = lying ? t0 : LOW; const end = lying ? t1 : TOP - 0.25;
    for (const [a, z] of [...cuts, [end, end]]) { const q = Math.min(a, end); if (q - p > 0.1) { if (lying) ledgeStrip(b, F.f, (p + q) / 2, c - 0.08, q - p, 0.16, 0.045, RIB); else slab(b, F.f, c, p, 0.26, q - p, 0.045, RIB); } p = Math.max(p, z); }
  }
}
/** Yellow board with the red name and its dark roof mark. */
function board(b: BuildingTools, decal: Decal, F: Face, t0: number, t1: number, y0: number, y1: number) {
  const w = (t1 - t0) * 0.88, h = signHeight('praxis-old', w), t = (t0 + t1) / 2, y = (y0 + y1 - h) / 2; slab(b, F.f, t, y0, t1 - t0, y1 - y0, 0.14, YELLOW);
  storeSign(decal, 'praxis-old', '#c4262e', F.f, t, y, w, 0.14, 0.06); storeSign(decal, 'praxis-roof', '#4a4d52', F.f, t + 0.24 * w, y + h + 0.05, 0.13 * w, 0.14, 0.06);
}

export function buildDraaierweg9(b: BuildingTools, decal: Decal) {
  resetFaces(); const F = RING.map((_, i) => face(edge(i), LOW, TOP, i === 3 ? PANEL : STEEL)), [A, B, C, D] = F;
  // the road side
  opening(b, A, 24.65, 4, 3.9, 1.75, {depth: 0.16, edge: 0.07, frame: DARK, cols: 4}); board(b, decal, A, 3.5, 9.5, 3, 5.8); ribs(b, A, 0.1, 20, false); ribs(b, A, 20, A.len - 0.1, true); slab(b, A.f, 20, LOW, 0.1, TOP - LOW - 0.25, 0.07, WHITE);
  // the entrance side: offices, the shop under its awning, the hall
  for (const [y, h] of [[1.55, 1.4], [4.55, 1.5]]) { opening(b, B, 3.75, y, 4.6, h, {depth: 0.18, edge: 0.07, frame: DARK, cols: 4}); slab(b, B.f, 3.75, y + h + 0.03, 4.9, 0.28, 0.2, STEEL); }
  opening(b, B, 6.85, 0.05, 0.95, 2.3, {depth: 0.15, edge: 0.06, frame: DARK, back: DARK});
  faceRetailBay(b, B, 8.4, 13, [0.05, 2.75], {front: 'hardware', paint: '#4a4f55', signs: {}}); faceRetailBay(b, B, 13.5, 18.9, [0.05, 2.75], {front: 'hardware', paint: '#4a4f55', signs: {}, door: false}); slab(b, B.f, 13.65, 2.82, 10.7, 0.4, 0.08, RED);
  board(b, decal, B, 7.4, 12.6, 4.4, 6.5); ribs(b, B, 0.1, 19.1, true); ribs(b, B, 19.1, B.len - 0.1, false);
  for (let k = 0; k < 12; k++) box(b, B, 7.2, 19.4, 0.25 + k * 0.3, 0.4 + k * 0.3, 3.55, 3.66, WOOD); for (const t of [7.3, 11.3, 15.3, 19.3]) { box(b, B, t - 0.06, t + 0.06, 0.05, 3.75, 3.38, 3.55, WOOD); slab(b, B.f, t, LOW, 0.12, 3.38 - LOW, 0.12, STEEL, 3.5); }
  // the yard side with its goods door
  opening(b, C, 26.5, 0.05, 1, 2.2, {depth: 0.12, edge: 0.06, frame: WHITE, back: STEEL}); opening(b, C, 42.1, 0.3, 3.5, 4.1, {depth: 0.2, edge: 0.09, frame: WHITE, back: WHITE, bars: [0.8, 1.6, 2.4, 3.2]}); for (const t of [41.2, 42.1, 43]) slab(b, C.f, t, 2.05, 0.6, 0.32, 0.03, DARK, -0.2);
  ribs(b, C, 0.1, C.len - 0.1, false); for (const t of [10, 29.8, 40]) slab(b, C.f, t, LOW, 0.16, TOP - LOW - 0.25, 0.14, DARK);
  // the dark end with the brick annex
  board(b, decal, D, 5.5, 11.4, 3.2, 6); for (const y of [2, 4, 5.9]) ledgeStrip(b, D.f, 6.2, y, 12.2, 0.05, 0.04, DARK); for (const t of [2.4, 4.8, 7.2, 9.6, 12.2]) slab(b, D.f, t, LOW, 0.05, TOP - LOW - 0.25, 0.04, DARK);
  // the brick annex round its high window, the glass 12 cm in
  for (const [t0, t1, y0, y1] of [[12.4, 14.5, LOW, 4.9], [18.5, D.len, LOW, 4.9], [14.5, 18.5, LOW, 3.2], [14.5, 18.5, 4.1, 4.9]]) box(b, D, t0, t1, 0.02, 0.5, y0, y1, BRICK);
  box(b, D, 12.35, D.len, 0.02, 0.62, 4.9, 5.75, WHITE, ROOFING); slab(b, D.f, 13.6, LOW, 0.12, 5.2, 0.1, STEEL, 0.5); slab(b, D.f, 20.6, 0, 1.05, 2.2, 0.05, DARK, 0.5); ledgeStrip(b, D.f, 16.5, 3.2, 4, 0.9, 0.06, 'glass', 0.32);
  for (const i of [4, 5, 6, 7, 8]) ribs(b, F[i], 0.1, F[i].len - 0.1, false);
  opening(b, F[8], 30, 0.05, 1, 2.2, {depth: 0.12, edge: 0.06, frame: WHITE, back: STEEL}); opening(b, F[5], 8, 0.05, 1, 2.2, {depth: 0.12, edge: 0.06, frame: WHITE, back: STEEL});
  for (const f of F) box(b, f, 0, f.len, -0.2, 0.08, TOP - 0.2, TOP + 0.08, STEEL); capUp(b, RING, TOP, ROOFING);
  for (const [t, o] of [[8, -8], [14, -8], [20, -8], [8, -16], [14, -16], [20, -16]]) box(b, A, t, t + 2.4, o - 2.4, o, TOP - 0.02, TOP + 0.45, WHITE); flushFaces(b);
}
