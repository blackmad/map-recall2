import type {BuildingTools} from './cultural-builders';
import {Acc, blockLetters} from './tier-kit';
import {bar, buildBlocks, frameOfFace, gridOpenings, type Block, type Face} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * PI59, Prinses Irenestraat 59 / Strawinskypad 100, Zuidas: a 1974 office block (BAG pand 0363100012084650, bouwjaar 1974;
 * later the Amsterdam International Community School until 2021), stripped to its concrete structure and rebuilt as the
 * Philips global headquarters (V8 Architects; in use from summer 2025; zuidas.nl, lindner-group.com). Native east/south
 * metres from the BAG ring vertex average (strawinskypad-100-footprints.json), y above the 3DBAG ground.
 *
 * Authored in a building frame 3.1 deg off the RD grid: `a` metres west from the south-east corner of the stepped BAG ring
 * along its south edge, `b` metres north. The 3DBAG LoD2.2 roof (17.1 m, plant to 20.8 m) predates the rebuild.
 *
 * Fronts (strawinskypad-100-inventory.json), from Gemeente Amsterdam panoramas of 2025 (recording_2025-07-29_10-56-07_*,
 * recording_2025-09-29_14-53-32_*), all walls:
 *  - a deep pale concrete frame round the whole stepped block: slab edges at every floor and columns on a ~5.5 m bay standing
 *    0.5-0.6 m proud of full-height glass, four storeys over a dark semi-basement, the columns running down to the ground;
 *  - full-height glazing with slender mullions and a low transom, dark blue-grey on the north, green-tinted on the south;
 *  - a recessed dark glazed top storey under a thin dark cornice, PHILIPS on the roof over the west end;
 *  - dark cantilevered entrance canopies on the north side.
 */
const O: PlanPoint = [48.543, 17.016];
const A: PlanPoint = [-0.99851, 0.0546];   // west along the south edge
const B: PlanPoint = [-0.0546, -0.99851];  // north
const P = (a: number, b: number): PlanPoint => [O[0] + a * A[0] + b * B[0], O[1] + a * A[1] + b * B[1]];
const ring = (pts: [number, number][]): PlanPoint[] => pts.map(([a, b]) => P(a, b));
const box = (a0: number, a1: number, b0: number, b1: number) => ring([[a0, b0], [a1, b0], [a1, b1], [a0, b1]]);

/** The stepped BAG ring in the building frame (facadeRing of the footprints file). */
const MAIN = ring([[102.4, 34.6], [102.4, 3.6], [86.0, 3.6], [86.0, 0], [55.0, 0], [55.0, 5.5], [42.0, 5.5], [42.1, 0], [0, 0], [0, 9.1],
  [-5.4, 9.1], [-5.4, 40.2], [14.5, 40.2], [14.5, 32.9], [38.4, 32.8], [38.4, 38.3], [56.9, 38.3], [57.4, 38.9], [59.0, 39.6], [60.6, 39.3],
  [61.9, 38.3], [69.5, 38.3], [69.5, 31.1], [82.4, 31.2], [82.4, 34.6]]);
const TOP = 17.1, PENT = 20.6;
/** A semi-basement under four framed storeys (2025 south crops: the frame's first band sits about 2.6 m up). */
const BASEMENT = 2.6, SLABS = [BASEMENT, 6.2, 9.8, 13.4];
const BLOCKS: Block[] = [
  {id: 'basement', ring: MAIN, base: 0, top: BASEMENT, roof: false},
  {id: 'main', ring: MAIN, base: BASEMENT, top: TOP},
  {id: 'pent', ring: ring([[99.4, 6.5], [2.5, 6.5], [2.5, 12.0], [-2.4, 12.0], [-2.4, 37.2], [11.5, 37.2], [11.5, 28.3], [99.4, 28.3]]), base: TOP, top: PENT},
];

/** The pale concrete frame on one face: slab edges and columns, kept 0.5 m clear of both ends (no clash at inside corners). */
function frame(acc: Acc, f: Face) {
  if (f.L < 3) return;
  const e = 0.5, t0 = e, t1 = f.L - e, span = t1 - t0;
  for (const y of SLABS) bar(acc, 'concrete', f, t0, t1, y - 0.3, y + 0.25, 0, 0.5);
  bar(acc, 'concrete', f, t0, t1, TOP - 0.6, TOP, 0, 0.5, {top: true, bottom: true});
  const n = Math.max(1, Math.round(span / 5.5)), bay = span / n;
  for (let i = 0; i <= n; i++) {
    const t = t0 + i * bay, w = 0.55, a = Math.max(t0, t - w / 2), b = Math.min(t1, t + w / 2);
    bar(acc, 'concrete', f, a, b, 0, TOP - 0.6, 0, 0.6, {top: false, bottom: false});
    // mullions and the low transom inside each bay, on the glass
    if (i < n) {
      for (const k of [1 / 3, 2 / 3]) { const tm = t + bay * k; bar(acc, 'frame', f, tm - 0.04, tm + 0.04, BASEMENT + 0.2, TOP - 0.7, 0, 0.08, {top: false, bottom: false}); }
      for (const y of SLABS) bar(acc, 'frame', f, t + w / 2, t + bay - w / 2, y + 1.15, y + 1.23, 0, 0.05, {top: true, bottom: false});
    }
  }
}
/** The recessed top storey: dark glass with slim mullions under a thin dark cornice. */
function penthouse(acc: Acc, f: Face) {
  bar(acc, 'dark', f, 0, f.L, PENT - 0.4, PENT, 0, 0.6);
  const n = Math.max(1, Math.round(f.L / 1.8));
  for (let i = 1; i < n; i++) { const t = f.L * i / n; bar(acc, 'dark', f, t - 0.04, t + 0.04, TOP, PENT - 0.4, 0, 0.08, {top: false, bottom: false}); }
}
const side = (f: Face) => {
  const na = f.n[0] * A[0] + f.n[1] * A[1], nb = f.n[0] * B[0] + f.n[1] * B[1];
  return Math.abs(na) > Math.abs(nb) ? (na < 0 ? 'E' : 'W') : (nb < 0 ? 'S' : 'N');
};

export function buildStrawinskypad100(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  buildBlocks(b, acc, BLOCKS, (bl, f) => {
    if (bl.id === 'basement') return {wall: 'concrete', ops: f.L < 3 ? [] : gridOpenings(f.L, {bay: 5.5, pier: 0.9, rows: [[0.25, 2.2]], depth: 0.3, margin: 0.5, back: 'dark', rev: 'concrete'})};
    if (bl.id === 'main') return {wall: 'glass', ops: [], extra: (a, ff) => frame(a, ff)};
    const westEnd = side(f) === 'W' && f.L > 20;
    return {wall: 'canopyGlass', ops: [], extra: (a, ff) => {
      penthouse(a, ff);
      // PHILIPS in blue on the roof edge over the west end
      if (westEnd) blockLetters(a, frameOfFace(ff), 'PHILIPS', ff.L / 2, PENT + 0.15, 0.35, 0.25, 0.3, 'blue');
    }};
  }, 'slate', 'concrete');
  // dark cantilevered entrance canopy over the doors at the rounded north bay
  const p = (a: number, bb: number, y: number) => { const q = P(a, bb); return [q[0], y, q[1]]; };
  const c0 = 55.0, c1 = 64.0, n0 = 38.3, n1 = 39.85, y0 = 4.0, y1 = 4.4;
  const q = (c: 'dark', v: number[][]) => { acc.tri(c, v[0], v[1], v[2]); acc.tri(c, v[0], v[2], v[3]); acc.tri(c, v[0], v[2], v[1]); acc.tri(c, v[0], v[3], v[2]); };
  q('dark', [p(c0, n0, y1), p(c1, n0, y1), p(c1, n1, y1), p(c0, n1, y1)]);
  q('dark', [p(c0, n0, y0), p(c1, n0, y0), p(c1, n1, y0), p(c0, n1, y0)]);
  q('dark', [p(c0, n1, y0), p(c1, n1, y0), p(c1, n1, y1), p(c0, n1, y1)]);
  q('dark', [p(c0, n0, y0), p(c0, n1, y0), p(c0, n1, y1), p(c0, n0, y1)]);
  q('dark', [p(c1, n0, y0), p(c1, n1, y0), p(c1, n1, y1), p(c1, n0, y1)]);
  acc.flush();
}
