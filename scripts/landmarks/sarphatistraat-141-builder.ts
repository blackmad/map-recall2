import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, ledgeStrip, opening, planFrame, resetFaces, slab, wall, type Face, type P2} from './modern-front-kit';
import {faceRetailBay} from './hand-block-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Sarphatistraat 131-141: BAG pand 0363100012170471, bouwjaar 2001. One flat grey concrete front with five rows of seven long
 * windows with half-round ends, in dark rings that stand out a little, over a glass ground floor with StudiJob, the UvA and HvA
 * job service, the flats' entrance and Albert Heijn.
 *
 * Plan frame (scripts/landmarks/sarphatistraat-141-footprints.json; native x east, z south, y up from the 3DBAG ground 1.26 m NAP):
 * u along the street from the west corner, v into the block; 54.7 x 16.8 m. Only the street front is free, the other three sides
 * adjoin their neighbours. Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 31 December 2021 (bare trees), 4 and 11 December
 * 2024 and 19 June 2025. Seven panel joints divide the front evenly; roof height from 3DBAG LoD2.2 (CC BY 4.0).
 */
const L = 54.7, D = 16.8, BAND = 3.46, TOP = 18.0, BAY = L / 7;
const {fr, capUp} = planFrame([-24.098, 16.155], [0.94904, -0.31519], [-0.31519, -0.94904]);
/** Sills of the five rows; every window is 5.7 x 1.56 m. */
const SILLS = [4.63, 7.3, 9.98, 12.7, 15.4], W = 5.7, H = 1.56, R = H / 2;

/** Outline of a window, `inset` inside its ring: counter-clockwise seen from outside, from the lower left of the right-hand arc. */
function stadium(t: number, y: number, inset: number, n = 8): P2[] {
  const r = R - inset, c = y + R, l = t - W / 2 + R, e = t + W / 2 - R;
  const arc = (x: number, a0: number) => Array.from({length: n + 1}, (_, i): P2 => { const a = a0 + Math.PI * i / n; return [x + r * Math.cos(a), c + r * Math.sin(a)]; });
  return [...arc(e, -Math.PI / 2), ...arc(l, Math.PI / 2)];
}
/** One window: a rectangular hole whose corners the wall fills again, a dark ring, two casements behind a glass balustrade. */
function longWindow(b: BuildingTools, F: Face, t: number, y: number, casementsLeft: boolean) {
  const DEEP = 0.2, OUT = 0.05, outer = stadium(t, y, 0), inner = stadium(t, y, 0.11), n = outer.length, l = t - W / 2, e = t + W / 2;
  F.holes.push({t0: l, t1: e, y0: y, y1: y + H, depth: DEEP, back: 'glass', reveal: 'sandstone'});
  const corner = (x: number, yy: number, pts: P2[]) => pts.slice(1).map((q, i) => ({pts: [[x, yy, 0], [pts[i][0], pts[i][1], 0], [q[0], q[1], 0]] as [number, number, number][]}));
  // the arcs run counter-clockwise, the corners lie outside them: turn each fan round
  addPolys(b, F.f, [corner(e, y, outer.slice(0, 5)), corner(e, y + H, outer.slice(4, 9)), corner(l, y + H, outer.slice(9, 14)), corner(l, y, outer.slice(13, 18))].flat().map(p => ({pts: [p.pts[0], p.pts[2], p.pts[1]]})), 'stone');
  const ring = outer.flatMap((p, i) => {
    const q = outer[(i + 1) % n], r = inner[i], s = inner[(i + 1) % n];
    return [{pts: [[p[0], p[1], OUT], [q[0], q[1], OUT], [s[0], s[1], OUT], [r[0], r[1], OUT]]}, {pts: [[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], OUT], [p[0], p[1], OUT]]},
      {pts: [[r[0], r[1], OUT], [s[0], s[1], OUT], [s[0], s[1], -DEEP], [r[0], r[1], -DEEP]]}] as {pts: [number, number, number][]}[];
  });
  addPolys(b, F.f, ring, 'sandstone');
  const [a, c] = casementsLeft ? [l + 0.95, l + 2.85] : [l + 2.85, l + 4.72];
  for (const x of [a, (a + c) / 2, c]) ledgeStrip(b, F.f, x, y + 0.1, 0.09, H - 0.2, 0.08, 'sandstone', -DEEP);
  slab(b, F.f, (a + c) / 2, y + 0.12, c - a, 0.74, 0.03, 'gold', -0.06); slab(b, F.f, (a + c) / 2, y + 0.86, c - a + 0.05, 0.05, 0.05, 'concrete', -0.07);
}

export function buildSarphatistraat141(b: BuildingTools, decal: Decal) {
  resetFaces();
  const S = fr([0, 0], [L, 0]), F = face(S, BAND, TOP, 'stone');
  SILLS.forEach((y, s) => { for (let k = 0; k < 7; k++) longWindow(b, F, BAY * k + (k ? 1.02 : 1.22) + W / 2, y, s % 2 === 1); });
  for (let k = 1; k < 7; k++) ledgeStrip(b, S.f, BAY * k, BAND + 0.12, 0.035, TOP - BAND - 0.25, 0.035, 'sandstone');
  band(b, S, 0, L, TOP - 0.1, TOP + 0.06, 0.05, 'sandstone'); band(b, S, 0, L, BAND - 0.1, BAND + 0.04, 0.05, 'sandstone');

  // the glass ground floor
  const G = face(S, 0, BAND, 'sandstone'), y: P2 = [0.1, 3.3];
  // their names stand small at eye level on the real panes; here over a rider's head, on the same glass
  const glassLetters = {main: {y0: 2.75, y1: 3.15, outM: 0.05, mount: 'letters' as const, behindHex: '#4c5356'}};
  faceRetailBay(b, G, 0.15, 11.8, y, {front: 'street', paint: '#3b3f42', signs: glassLetters});
  faceRetailBay(b, G, 12.08, 15.6, y, {front: 'street', paint: '#3b3f42', door: false, signs: {}});
  faceRetailBay(b, G, 15.9, 27.1, y, {front: 'street', paint: '#3b3f42', signs: glassLetters});
  for (const t of [11.94, 15.75]) slab(b, G.f, t, 0, 0.1, 3.36, 0.06, 'concrete');
  // the flats' hall: letter boxes on both sides of the glass door, lines of light round it
  G.holes.push({t0: 27.3, t1: 30.85, y0: 0.05, y1: 3.32, depth: 1.8, back: 'copper'});
  opening(b, face(fr([28.55, 1.6], [29.75, 1.6]), 0.06, 2.6, 'sandstone'), 0.6, 0.08, 1.1, 2.3, {depth: 0.1, edge: 0.06, frame: 'concrete'});
  for (const [t, w] of [[27.85, 1.0], [30.25, 1.15]]) { slab(b, G.f, t, 0.75, w, 1.0, 0.12, 'concrete', -0.35); for (let k = 1; k < 5; k++) ledgeStrip(b, G.f, t, 0.75 + k * 0.2, w - 0.1, 0.03, 0.035, 'sandstone', -0.23); }
  for (const [t0, t1, h] of [[27.55, 30.6, 2.75], [27.75, 30.0, 2.55]]) { slab(b, G.f, (t0 + t1) / 2, h, t1 - t0, 0.05, 0.05, 'blue', -0.9 - (2.75 - h)); for (const t of [t0, t1]) slab(b, G.f, t, 1.8, 0.05, h - 1.8, 0.05, 'blue', -0.9 - (2.75 - h)); }
  // black glass doors to the bicycle store
  for (const t of [31.65, 33.0]) opening(b, G, t, 0.06, 1.28, 3.2, {depth: 0.12, edge: 0.05, frame: 'copper', back: 'copper'});
  slab(b, G.f, 33.05, 1.15, 0.42, 0.42, 0.03, 'brick', -0.12);

  // Albert Heijn: windows, the side doors, its entrance under the letters
  faceRetailBay(b, G, 33.85, 42.45, y, {front: 'street', paint: '#3b3f42', door: false, signs: {}});
  G.holes.push({t0: 42.6, t1: 44.55, y0: 0.03, y1: 3.32, depth: 0.7, back: null});
  opening(b, face(fr([42.6, 0.7], [44.55, 0.7]), 0.03, 3.32, 'copper'), 0.97, 0.08, 1.75, 2.35, {depth: 0.12, cols: 2, edge: 0.07, frame: 'concrete'});
  for (const [t, w] of [[45.2, 1.12], [46.3, 0.92]]) opening(b, G, t, 0.1, w, 3.2, {depth: 0.12, edge: 0.05, frame: 'sandstone', back: 'gold'});
  faceRetailBay(b, G, 46.95, 52.75, [0.05, 2.28], {front: 'street', paint: '#2b2d2f', signs: {}});
  storeSign(decal, 'albert-heijn', '#1f9fdc', G.f, 50.2, 2.36, 2.95, 0.03, 0.07);
  for (let k = 0; k < 5; k++) opening(b, G, 47.55 + 1.16 * k, 2.84, 1.08, 0.46, {depth: 0.1, edge: 0.05, frame: 'sandstone'});
  slab(b, G.f, 53.3, 0.1, 0.75, 2.2, 0.05, 'concrete');
  // its blue blade sign at the corner
  slab(b, G.f, 54.3, 2.65, 0.08, 0.6, 0.62, 'green', 0.03);

  // party walls, back and roof
  wall(b, fr([0, D], [0, 0]), 0, TOP, 'stone'); wall(b, fr([L, 0], [L, D]), 0, TOP, 'stone'); wall(b, fr([L, D], [0, D]), 0, TOP, 'stone');
  capUp(b, [[0, 0], [L, 0], [L, D], [0, D]], TOP, 'slate');
  flushFaces(b);
}
