import type {BuildingTools} from './cultural-builders';
import {face, flushFaces, opening, planFrame, resetFaces, sub, wall, type Col, type FR} from './modern-front-kit';
import {ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import {signHeight, storeSign, type Decal} from './store-sign-kit';

/**
 * Praxis, Molukkenstraat 190: BAG pand 0363100012148668 (1992). A long low hall of dark panels; bronze fins stand before the entrance front and
 * the first 20 m along the path, and rise a metre and a half above the roof.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the path, about 0.0 m NAP (the
 * lowest ground 3DBAG gives, -1.35 m, is the bank behind the hall).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 26 September 2025, laid flat on the BAG outline; the roof is at 5.6 m NAP in 3DBAG
 * LoD2.2 (CC BY 4.0).
 * INFERRED: the south and west walls, the panels behind the willows between 28 and 48 m along the path, where the white roof edge starts.
 */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
const PANEL: Col = 'slate', FIN: Col = 'bronze', EDGE: Col = 'stone', SEAM: Col = 'copper', ROOFING: Col = 'concrete';
const E = fr([56.491, -1.466], [48.04, 22.28]), N = fr([48.04, 22.28], [-37.2, -8]), W = fr([-37.2, -8], [-28.772, -31.639]), S = fr([-28.772, -31.639], [56.491, -1.466]);
const LOW = -0.5, ROOF = 5.6, TOP = 7.05;

/** Upright fins 30 cm apart on three rails. */
function fins(b: BuildingTools, F: FR, t0: number, t1: number, y0: number) {
  const n = Math.round((t1 - t0) / 0.3); for (let k = 0; k <= n; k++) slab(b, F.f, t0 + 0.05 + (t1 - t0 - 0.1) * k / n, y0, 0.075, TOP - y0, 0.22, FIN, 0.12);
  for (const y of [y0 + 0.25, 4.3, 5.35]) if (y > y0) ledgeStrip(b, F.f, (t0 + t1) / 2, y, t1 - t0, 0.08, 0.12, SEAM);
}
/** Seams of the dark panels, columns every 5 m and the sloping white roof edge. */
function panels(b: BuildingTools, F: FR, t0: number, t1: number, edge: boolean) {
  const n = Math.round((t1 - t0) / 5), m = (t1 - t0) / n;
  for (let k = 0; k <= n; k++) slab(b, F.f, Math.min(t1 - 0.1, Math.max(t0 + 0.1, t0 + k * m)), LOW, 0.18, ROOF - LOW - 0.02, 0.16, SEAM); for (let k = 0; k < n; k++) slab(b, F.f, t0 + (k + 0.5) * m, LOW, 0.05, ROOF - LOW - 0.4, 0.04, SEAM);
  for (const y of [3.1, 5.1]) ledgeStrip(b, F.f, (t0 + t1) / 2, y, t1 - t0, 0.05, 0.045, SEAM);
  if (edge) { const w = t1 - t0; box(b, F, t0, t1, -0.5, 0.24, ROOF, ROOF + 0.62, EDGE); box(b, F, t0, t1, -0.5, -0.05, ROOF + 0.62, ROOF + 1.25, EDGE); for (let k = 1; k < n * 4; k++) slab(b, F.f, t0 + w * k / (n * 4), ROOF + 0.02, 0.04, 0.58, 0.035, SEAM, 0.24); }
}

export function buildMolukkenstraat190(b: BuildingTools, decal: Decal) {
  resetFaces(); const X = face(E, LOW, ROOF, PANEL), P = face(N, LOW, ROOF, PANEL), dark = '#3a3e42';
  // entrance front
  fins(b, sub(E, 0, 19.6), 0, 19.6, 3.65); fins(b, E, 19.7, E.len, 0.75);
  opening(b, X, 3.25, 1.35, 2.3, 1.5, {depth: 0.18, edge: 0.07, frame: SEAM, cols: 2}); opening(b, X, 0.95, 0.05, 1, 2.3, {depth: 0.15, edge: 0.06, frame: SEAM, back: SEAM}); opening(b, X, 17.9, 0.9, 2.8, 2, {depth: 0.18, edge: 0.07, frame: SEAM, cols: 2});
  faceRetailBay(b, X, 5.9, 10.5, [0.05, 2.9], {front: 'hardware', paint: dark, signs: {}}); faceRetailBay(b, X, 10.9, 15.7, [0.05, 2.9], {front: 'hardware', paint: dark, signs: {}, door: false});
  box(b, E, 3.4, 16.2, 0.02, 2.6, 3.1, 3.55, SEAM); for (const t of [3.7, 15.9]) slab(b, E.f, t, LOW, 0.14, 3.1 - LOW, 0.14, SEAM, 2.35);
  box(b, E, 6.7, 13, 0.45, 0.62, 3.6, 5.95, PANEL); const w = 5.5, h = signHeight('praxis', w); storeSign(decal, 'praxis', '#f4c818', E.f, 9.85, 3.85, w, 0.62, 0.07); storeSign(decal, 'praxis-roof', '#d9232e', E.f, 9.85 + 0.278 * w, 3.85 + h + 0.03, 0.157 * w, 0.62, 0.07);
  // along the path
  fins(b, N, 0, 20.3, 1.25); panels(b, N, 20.4, 45, false); panels(b, N, 45, N.len, true); for (const [t, y] of [[24.6, 2.5], [55.7, 2.6], [76.6, 2.3], [84.6, 2.5]]) opening(b, P, t + 0.45, 0.05, 1.05, y, {depth: 0.1, edge: 0.06, frame: SEAM, back: SEAM});
  // the bank and the west end
  wall(b, S, LOW, ROOF, PANEL); wall(b, W, LOW, ROOF, PANEL); panels(b, S, 0.3, S.len - 0.3, true); panels(b, W, 0.3, W.len - 0.3, false);
  const c = [at(E, 0, 0), at(N, 0, 0), at(W, 0, 0), at(S, 0, 0)]; capUp(b, c, ROOF - 0.01, ROOFING);
  for (let k = 0; k < 8; k++) box(b, N, 6 + k * 10.5, 9 + k * 10.5, -14, -11, ROOF - 0.02, ROOF + 0.45, EDGE); // rooflights
  flushFaces(b);
}
