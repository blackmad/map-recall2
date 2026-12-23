import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, opening, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import {eave} from './eave-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Bos en Lommerplein 1: BAG pand 0363100012095582, 1940. Four floors of flats over the Dirk van den Broek supermarket: a brown brick front with
 * sunk balconies on the Bos en Lommerweg, a deep sloping eave, and to the south a low hall that turns the corner in a curve. The shop's
 * windows stand in rows behind grey film with a red foot.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement at the shop's
 * doors on the west side (about 1.0 m NAP); the street falls some 0.6 m to the east. Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of
 * 2 October and 17 June 2025, 18 September 2024 and 20 January 2023, laid flat on the BAG outline. Roofs from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: a few top windows behind a tree; the east walls stand against the neighbours.
 */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
const BRICK: Col = 'brick', DARK: Col = 'greyBrick', WHITE: Col = 'stone', CREAM: Col = 'gold', RED: Col = 'red', IRON: Col = 'slate', FILM: Col = 'concrete', ROOF: Col = 'pink', WOOD: Col = 'ochre';
const NE: P2 = [38.09, 30.705], NW: P2 = [-13.546, 14.074], SW: P2 = [-8.078, -2.688], SA: P2 = [-2.61, -5.48], SE: P2 = [44.821, 9.774], ME: P2 = [41.764, 19.281];
const NORTH = fr(NE, NW), WEST = fr(NW, SW), SOUTH = fr(SA, SE), STEP = 7.3, FLATS = 12.1, COURT = fr(at(WEST, FLATS, 0), ME);
const CURVE: P2[] = [SW, [-7.712, -3.505], [-7.05, -4.377], [-6.192, -5.056], [-5.174, -5.506], [-4.076, -5.683], [-2.969, -5.578], SA];
const LOW = -0.95, PLINTH = 0.78, HALL = 3.62, HIGH = 15.8, SECOND = 13.55, FL = [4.3, 7.58, 10.86], H = 1.74, pane = {depth: 0.16, edge: 0.1, frame: CREAM};

/** The shop's upright window: a clear top light over grey film with a red foot, now and then a red bag with a white name on it. */
function shopWindow(b: BuildingTools, F: Face, t: number, w = 0.75, bag = false, clear = false) {
  opening(b, F, t, 0.92, w, 1.9, {depth: 0.14, edge: 0.08, frame: WHITE, bars: [1.42], bar: 0.07});
  slab(b, F.f, t, 1.02, w - 0.16, bag ? 0.8 : 0.38, 0.02, RED, -0.11); if (!clear) slab(b, F.f, t, bag ? 1.84 : 1.42, w - 0.16, bag ? 0.44 : 0.86, 0.02, FILM, -0.11);
  if (bag) slab(b, F.f, t, 1.42, (w - 0.16) * 0.7, 0.17, 0.02, WHITE, -0.072);
}
/** Wide balcony doors with a window beside them. */
const doors = (b: BuildingTools, F: Face, t: number, y: number, w: number) => opening(b, F, t, y - 0.28, w, H + 0.3, {...pane, cols: 4, bars: [1.55], bar: 0.09});
/** A front door set back in the wall. */
function porch(b: BuildingTools, F: Face, t: number, w: number, y: number) {
  opening(b, F, t, y, w, 2.78 - y, {depth: 0.75, edge: 0.1, frame: WOOD, back: WOOD, cols: w > 1.2 ? 2 : 1, bars: [1.48], bar: 0.1});
  for (const s of w > 1.2 ? [-1, 1] : [0]) { slab(b, F.f, t + s * w / 4, 2.36, w > 1.2 ? w / 2 - 0.24 : w - 0.3, 0.28, 0.03, 'glass', -0.74); for (let k = 0; k < 3; k++) slab(b, F.f, t + s * w / 4, 1.15 + k * 0.34, 0.2, 0.2, 0.03, 'glass', -0.74); }
}

function north(b: BuildingTools, decal: Decal) {
  const N = face(NORTH, PLINTH, HIGH, BRICK), P = face(sub(NORTH, 0, NORTH.len, 0.04), LOW, PLINTH, DARK); band(b, NORTH, 0, NORTH.len, PLINTH - 0.02, PLINTH + 0.02, 0.04, DARK);
  for (const t of [2.3, 13.5, 17.85, 29, 33.2, 44.8]) for (const y of FL) {
    // a sunk balcony: glass at its back, a cream side, a low rail
    const w = 3.02; opening(b, N, t, y - 0.12, w, 2.1, {depth: 1.05, edge: 0.12, frame: CREAM, reveal: BRICK, cols: 5, bars: [1.35], bar: 0.09}); slab(b, NORTH.f, t - w / 2 + 0.03, y - 0.12, 0.05, 2.1, 0.86, CREAM, -0.95); slab(b, NORTH.f, t, y + 1.68, w, 0.3, 0.86, BRICK, -0.95);
    for (const h of [0.3, 0.52]) ledgeStrip(b, NORTH.f, t, y + h, w, 0.035, 0.035, WHITE, -0.08);
  }
  for (const t of [5.08, 6.85, 9.18, 10.85, 20.55, 22.15, 24.55, 26.3, 35.88, 37.5, 39.93, 41.63, 47.65, 49.33]) for (const y of FL) opening(b, N, t, y, 1.08, H, {...pane, bars: [1.22]});
  for (const [t, w] of [[2.3, 3.2], [5.96, 3], [10, 2.9], [13.5, 3.2], [17.85, 3.2], [21.35, 2.8], [25.4, 3], [29, 3.2], [33.2, 3.2], [36.7, 2.8], [40.8, 2.9], [44.8, 3.2], [48.5, 2.9]]) for (const y of FL) slab(b, NORTH.f, t, y - 0.2, w, 0.08, 0.06, IRON);
  for (const t of [1.2, 3.05, 5, 6.85, 9.2, 10.95, 12.8, 14.4, 16.7, 18.5, 20.35, 22.2, 24.5, 26.3, 28.2, 30.1, 31.95, 33.8, 35.7, 37.6, 39.8, 41.8, 43.8, 45.7, 47.65, 49.4]) { opening(b, N, t, 14.12, 0.95, 0.85, pane); slab(b, NORTH.f, t, 14.03, 1.05, 0.08, 0.05, IRON); }
  for (const t of [7.98, 23.3, 38.6]) for (const s of [-0.33, 0.33]) for (const y of FL) slab(b, NORTH.f, t + s, y + H + 0.48, 0.34, 0.26, 0.12, IRON);
  const bags = new Set([4.5, 10.2, 16.65, 42.1]);
  for (const t of [4.5, 5.65, 10.2, 11.35, 12.5, 13.6, 14.75, 16.65, 17.75, 18.85, 19.95, 21.05, 25.6, 26.7, 27.8, 28.9, 30, 32.05, 33.1, 34.15, 35.25, 36.35, 41, 42.1, 43.2, 44.3, 45.4]) shopWindow(b, N, t, 0.74, bags.has(t));
  const both = (t: number, w: number, y: number) => { porch(b, N, t, w, PLINTH); opening(b, P, t, y, w, PLINTH - y, {depth: 0.75, edge: 0, back: WOOD, reveal: DARK}); }; both(7.95, 1.85, -0.35); both(23.35, 1.85, -0.2); both(38.75, 1.85, -0.05); both(46.95, 0.72, 0);
  opening(b, N, 2, PLINTH, 1.35, 1.35, {depth: 0.1, edge: 0.06, frame: 'green', back: 'green'}); opening(b, P, 2, -0.55, 1.35, PLINTH + 0.55, {depth: 0.1, edge: 0, back: 'green', reveal: DARK});
  for (const t of [48.6, 49.85, 51.1]) opening(b, N, t, 1.62, 0.6, 0.7, {...pane, frame: WHITE});
  storeSign(decal, 'dirk-van-den-broek', '#d8141c', NORTH.f, 50.7, 3.15, 5, 0.06, 0.1);
}

function west(b: BuildingTools, decal: Decal) {
  const A = face(sub(WEST, 0, STEP), 0, HIGH, BRICK), B = face(sub(WEST, STEP, FLATS - STEP), 0, SECOND, BRICK);
  wall(b, WEST, LOW, 0, DARK, 0, FLATS);
  for (const y of FL) { opening(b, A, 2.85, y, 3.55, H, {...pane, cols: 3, bars: [1.15], bar: 0.1}); slab(b, WEST.f, 2.85, y - 0.12, 3.7, 0.08, 0.07, IRON); balcony(b, WEST, 8.4, 11.2, y - 0.42, 1.05); doors(b, B, 9.85 - STEP, y, 2.1); }
  // the shop's front: one white board, a round post, sliding doors
  box(b, WEST, 0.95, 8.65, 0, 0.62, 2.5, 3.26, WHITE); storeSign(decal, 'dirk-van-den-broek', '#d8141c', WEST.f, 4.78, 2.9, 5.3, 0.62, 0.1);
  faceRetailBay(b, A, 1.6, 4.62, [0.05, 2.42], {front: 'dirk', paint: '#e6e4de', signs: {}, door: false}); faceRetailBay(b, A, 5.08, STEP - 0.02, [0.05, 2.42], {front: 'dirk', paint: '#e6e4de', signs: {}}); faceRetailBay(b, B, 0.02, 8.5 - STEP, [0.05, 2.42], {front: 'dirk', paint: '#e6e4de', signs: {}, door: false});
  box(b, WEST, 4.66, 5.04, -0.1, 0.3, 0, 2.5, WHITE); band(b, WEST, 0, 1.55, 0, 0.62, 0.04, DARK); band(b, WEST, 8.56, FLATS, 0, 0.62, 0.04, DARK);
  for (const t of [11.35]) slab(b, WEST.f, t, 0.62, 0.1, 12.6, 0.1, FILM, 0.03);
}
/** A slab with a white barred rail, from t0 to t1 along the wall. */
function balcony(b: BuildingTools, F: FR, t0: number, t1: number, y: number, d: number, boards?: [number, number]) {
  box(b, F, t0, t1, 0, d, y - 0.24, y, FILM, FILM, IRON); const w = t1 - t0, R = sub(F, t0, w, d - 0.06), n = Math.round(w / 0.17);
  for (const h of [0.08, 1.02]) ledgeStrip(b, R.f, w / 2, y + h, w, 0.05, 0.04, WHITE); for (let k = 0; k <= n; k++) ledgeStrip(b, R.f, 0.02 + (w - 0.04) * k / n, y, 0.028, 1.02, 0.028, WHITE);
  for (const s of [0.03, w - 0.03]) { for (const h of [0.08, 1.02]) slab(b, F.f, t0 + s, y + h, 0.04, 0.05, d - 0.05, WHITE); for (let k = 1; k < 6; k++) slab(b, F.f, t0 + s, y, 0.028, 1.02, 0.028, WHITE, d * k / 6); }
  if (boards) slab(b, R.f, (boards[0] + boards[1]) / 2 - t0, y + 0.1, boards[1] - boards[0], 0.88, 0.03, CREAM, -0.05);
}

/** The flats seen over the hall: long balconies on two floors. */
function court(b: BuildingTools) {
  const X = face(COURT, HALL - 0.1, SECOND, BRICK);
  for (const t of [5.25, 9.5, 12.9, 17.2, 20.55, 24.95, 28.7, 32.55, 36, 40.3, 43.7, 47.95, 51.4]) for (const y of FL) doors(b, X, t, y + 0.02, 2.65);
  for (const [i, y] of FL.slice(1).entries()) { balcony(b, COURT, 3.4, 20.4, y - 0.42, 1.2, i ? [3.5, 7.3] : undefined); balcony(b, COURT, 27.2, 35.9, y - 0.42, 1.2); balcony(b, COURT, 40.5, 51.2, y - 0.42, 1.2); slab(b, COURT.f, 7.4, y - 0.4, 0.06, 1.9, 1.1, FILM); }
  for (const t of [0.6, 7.75, 22.9, 38.2, 53.4]) slab(b, COURT.f, t, HALL, 0.1, SECOND - HALL - 0.1, 0.1, FILM, 0.03);
}

function hall(b: BuildingTools) {
  const top = HALL + 0.14, W = sub(WEST, FLATS, WEST.len - FLATS), WX = face(W, PLINTH, HALL, BRICK), SX = face(SOUTH, PLINTH, HALL, BRICK), foot = (F: FR) => { wall(b, F, LOW, PLINTH, DARK); band(b, F, 0, F.len, PLINTH - 0.09, PLINTH + 0.02, 0.05, DARK); }; foot(W); 
  for (const [i, t] of [13, 14.2, 15.1, 16.2, 17.25].entries()) shopWindow(b, WX, t - FLATS, 0.72, i % 3 === 0, true);
  CURVE.slice(1).forEach((q, i) => { const F = fr(CURVE[i], q), X = face(F, PLINTH, HALL, BRICK); foot(F); if (i === 1 || i === 3 || i === 5) shopWindow(b, X, F.len / 2, 0.8, i === 3, true); });
  const bags = new Set([1.85, 5.2, 28.2, 36]);
  for (const t of [0.8, 1.85, 4.1, 5.2, 6.3, 7.4, 8.55, 9.6, 19.55, 20.6, 21.65, 22.7, 24.05, 25.1, 27.1, 28.2, 29.4, 30.5, 31.6, 32.7, 35, 36, 37, 38, 39, 40.05]) shopWindow(b, SX, t, 0.74, bags.has(t));
  // two white doors with wide windows beside them, the red doors at the far end; the plinth stops at them
  const cut = [[11.2, 12.15], [16.8, 17.65], [44.5, 46.4]]; let a = 0; for (const [p, q] of [...cut, [SOUTH.len, 0]]) { foot(sub(SOUTH, a, p - a)); a = q; }
  cut.forEach(([p, q], i) => { const c = i < 2 ? WHITE : RED, w = q - p; wall(b, sub(SOUTH, p, w), LOW, 0, DARK); const X = face(sub(SOUTH, p, w), 0, PLINTH, BRICK); opening(b, X, w / 2, 0, w, PLINTH, {depth: 0.14, edge: 0, back: c}); opening(b, SX, (p + q) / 2, PLINTH, w, 2.0, {depth: 0.14, edge: 0.07, frame: c, back: c, cols: i < 2 ? 1 : 2}); });
  for (const [t, w, n] of [[13.25, 2, 3], [15.85, 1.8, 2]]) { opening(b, SX, t, 0.92, w, 1.9, {depth: 0.14, edge: 0.08, frame: WHITE, cols: n, bars: [1.42], bar: 0.08}); slab(b, SOUTH.f, t, 1.02, w - 0.16, 0.38, 0.02, RED, -0.115); slab(b, SOUTH.f, t, 1.4, w - 0.16, 0.9, 0.02, FILM, -0.115); }
  eave(b, [at(WEST, FLATS, 0), ...CURVE, SE], {o: 0.62, soffit: [HALL - 0.16, HALL - 0.16], top: [top, top], ends: [0.3, 0], roof: ROOF}); capUp(b, [at(WEST, FLATS, 0), ...CURVE, SE, ME], top, ROOF);
  for (let k = 0; k < 41; k++) slab(b, SOUTH.f, 0.7 + k * 1.2, HALL - 0.26, 0.09, 0.11, 0.5, WHITE); for (const t of [7.9, 18.3, 33.7, 43.2]) slab(b, SOUTH.f, t, LOW, 0.09, HALL - LOW - 0.2, 0.09, FILM, 0.03);
  // the shop's coolers on the roof
  for (const [t, w] of [[32.5, 3.9], [36.9, 4.3], [41.4, 4.3]]) { box(b, SOUTH, t, t + w, -3.1, -1.6, top + 0.3, top + 1.25, WHITE); for (const s of [0.2, w - 0.35]) box(b, SOUTH, t + s, t + s + 0.15, -3, -1.7, top, top + 0.3, IRON); }
}

function roofs(b: BuildingTools) {
  const m0 = at(WEST, STEP, 0), s0 = at(WEST, FLATS, 0), k = STEP / FLATS, m1: P2 = [NE[0] + (ME[0] - NE[0]) * k, NE[1] + (ME[1] - NE[1]) * k];
  capUp(b, [NE, NW, m0, m1], HIGH, ROOF); capUp(b, [m1, m0, s0, ME], SECOND, ROOF); wall(b, fr(m0, m1), SECOND, HIGH, BRICK); wall(b, fr(ME, m1), LOW, SECOND, BRICK); wall(b, fr(m1, NE), LOW, HIGH, BRICK); wall(b, fr(SE, ME), LOW, HALL + 0.14, BRICK);
  eave(b, [NE, NW, m0], {o: 1.2, soffit: [HIGH - 0.05, 15.2], top: [HIGH + 0.12, 15.5], ends: [0, 0.15], roof: ROOF}); eave(b, [at(WEST, STEP + 0.2, 0), s0, ME], {o: 1.2, soffit: [SECOND - 0.05, 12.95], top: [SECOND + 0.12, 13.25], roof: ROOF});
}

export function buildBosEnLommerplein1(b: BuildingTools, decal: Decal) { resetFaces(); north(b, decal); west(b, decal); court(b); hall(b); roofs(b); flushFaces(b); }
