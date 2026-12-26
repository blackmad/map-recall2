import type {BuildingTools} from './cultural-builders';
import {Acc, blockLetters} from './tier-kit';
import {bar, buildBlocks, frameOfFace, gridOpenings, rect, type Block, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * Parnassusweg 220, Zuidas: the former Amsterdam kantongerecht ("gebouw E"; Ben Loerakker of Verster, Dijkstra en Loerakker,
 * built 1972-1975, gemeentelijk monument 222302; nl.wikipedia "Parnassusweg 220"), being rebuilt as the Hartwig Museum
 * (works from January 2025). BAG pand 0363100012153698 (bouwjaar 1975). Native east/south metres from the BAG ring vertex
 * average (parnassusweg-220-footprints.json), y above the 3DBAG ground.
 *
 * The building stands 3.3 deg off the RD grid. Everything is authored in a building frame: `a` metres west from the
 * south-east corner of the BAG ring along its south edge, `b` metres north along its east edge (Parnassusweg).
 *
 * As built (scripts/landmarks/parnassusweg-220-inventory.json), heights from the 3DBAG LoD2.2 roof parts:
 *  - the 29.2 m office tower on the Parnassusweg (a 0-16.5, b 0-40), plant to 32.9 m: board-marked concrete in three bays
 *    split by two deep recessed slots with a dark glazed stair strip; every bay row has a square window at each end and a
 *    four-light ribbon between; the square windows turn the corners into the slots; the narrow ends are blank between
 *    their corner windows; the entrance canopy and the "E" sign at the foot of the north slot;
 *  - the 12.9 m hall behind it with a glazed roof lantern, the 15.9 m west wing and stair cores, the 15.9 m closed north
 *    courtroom block with panel joints and a dark recessed entrance.
 * Gone by the 2025-09 panoramas and the current PDOK orthophoto: the atrium and the white-panelled "F" block west of the
 * tower (a 16.5-62, b 0-36), now an excavation behind white hoarding; the west strip of the parcel was open parking and is
 * now a building site. Those are drawn as hoarding only.
 */
const O: PlanPoint = [20.409, 48.557];
const A: PlanPoint = [-0.99836, 0.05745];   // west along the south edge
const B: PlanPoint = [-0.05744, -0.99836];  // north along the east edge
const P = (a: number, b: number): PlanPoint => [O[0] + a * A[0] + b * B[0], O[1] + a * A[1] + b * B[1]];
const ring = (pts: [number, number][]): PlanPoint[] => pts.map(([a, b]) => P(a, b));
const box = (a0: number, a1: number, b0: number, b1: number) => ring([[a0, b0], [a1, b0], [a1, b1], [a0, b1]]);

const TOP = 29.2, SLOT = 1.6;
/** East and west slots (b ranges), from the rectified 2024 east front (bays 11.4 / 10.8 / 11.3 m, slots 2.8 / 3.0 m). */
const SLOTS: [number, number][] = [[11.4, 14.2], [25.0, 28.0]];
const TOWER = ring([[0, 0], [0, 11.4], [SLOT, 11.4], [SLOT, 14.2], [0, 14.2], [0, 25.0], [SLOT, 25.0], [SLOT, 28.0], [0, 28.0], [0, 40],
  [16.5, 40], [16.5, 28.0], [16.5 - SLOT, 28.0], [16.5 - SLOT, 25.0], [16.5, 25.0], [16.5, 14.2], [16.5 - SLOT, 14.2], [16.5 - SLOT, 11.4],
  [16.5, 11.4], [16.5, 0]]);
const HALL = ring([[0, 40], [2.2, 40], [2.2, 42.2], [-8.2, 42.2], [-8.2, 53.5], [2.0, 53.5], [2.0, 56.8], [30.2, 56.8], [30.2, 40]]);
const HOARD = 0.12, HOARD_H = 2.4;

const BLOCKS: Block[] = [
  {id: 'tower', ring: TOWER, base: 0, top: TOP},
  {id: 'plant', ring: box(2.3, 13.1, 8.9, 31.8), base: TOP, top: 32.9},
  {id: 'hall', ring: HALL, base: 0, top: 12.9},
  {id: 'lantern', ring: box(7.7, 21.6, 45.3, 51.0), base: 12.9, top: 14.2, roof: 'glass'},
  {id: 'west', ring: box(27.7, 44.3, 29.0, 53.1), base: 0, top: 15.9},
  {id: 'core', ring: box(25.2, 30.2, 24.0, 36.0), base: 0, top: 17.1},
  {id: 'north', ring: box(6.4, 30.2, 56.8, 74.8), base: 0, top: 15.9},
  // building-site hoarding round the excavation and the west strip
  {id: 'hoard-s', ring: box(16.5, 61.8, 0, HOARD), base: 0, top: HOARD_H, roof: 'white'},
  {id: 'hoard-w', ring: box(61.8 - HOARD, 61.8, HOARD, 73.3), base: 0, top: HOARD_H, roof: 'white'},
  {id: 'hoard-n', ring: box(44.4, 61.8 - HOARD, 73.3 - HOARD, 73.3), base: 0, top: HOARD_H, roof: 'white'},
  {id: 'hoard-c', ring: box(30.2, 44.4, 56.5, 56.5 + HOARD), base: 0, top: HOARD_H, roof: 'white'},
];

/** Which way a face looks in the building frame. */
function side(f: Face): 'E' | 'W' | 'N' | 'S' {
  const na = f.n[0] * A[0] + f.n[1] * A[1], nb = f.n[0] * B[0] + f.n[1] * B[1];
  return Math.abs(na) > Math.abs(nb) ? (na < 0 ? 'E' : 'W') : (nb < 0 ? 'S' : 'N');
}
/** Tower rows: ground floor plus seven office floors, 3.5 m apart. */
const ROWS = Array.from({length: 8}, (_, i) => 0.9 + i * 3.5);
const SQ_H = 2.2, RIB_H = 1.5, SQ_W = 2.0, DEPTH = 0.3;
const W = {back: 'glass' as const, rev: 'concrete' as const};

/** A bay face: square window at each end, the four-light ribbon between (same sill). */
function bayOps(L: number): Op[] {
  const ops: Op[] = [];
  for (const y of ROWS) {
    ops.push({t0: 0.3, t1: 0.3 + SQ_W, y0: y, y1: y + SQ_H, depth: DEPTH, ...W});
    ops.push({t0: L - 0.3 - SQ_W, t1: L - 0.3, y0: y, y1: y + SQ_H, depth: DEPTH, ...W});
    const r0 = 0.3 + SQ_W + 0.45, r1 = L - 0.3 - SQ_W - 0.45;
    if (r1 - r0 > 2) ops.push({t0: r0, t1: r1, y0: y + SQ_H - RIB_H, y1: y + SQ_H, depth: DEPTH, ...W});
  }
  return ops;
}
/** Dark grey window frames: four-light ribbons, the square windows' cross with a small-pane upper corner. */
function mullions(acc: Acc, f: Face, kept: Op[]) {
  for (const o of kept) {
    if (o.back !== 'glass') continue;
    const w = o.t1 - o.t0, h = o.y1 - o.y0, o0 = -o.depth + 0.04, o1 = -o.depth + 0.11, m = 0.05;
    const v = (t: number, y0 = o.y0, y1 = o.y1) => bar(acc, 'frame', f, t - m, t + m, y0, y1, o0, o1, {top: false, bottom: false});
    const hz = (y: number, t0 = o.t0, t1 = o.t1) => bar(acc, 'frame', f, t0, t1, y - m, y + m, o0, o1, {top: true, bottom: false});
    if (w > 3.5 && h < 2) { for (let k = 1; k < 4; k++) v(o.t0 + w * k / 4); continue; }
    if (w > 1.5 && h > 1.8) { v(o.t0 + w * 0.5); hz(o.y0 + h * 0.62); v(o.t0 + w * 0.25, o.y0 + h * 0.62, o.y1); hz(o.y0 + h * 0.82, o.t0, o.t0 + w * 0.5); continue; }
    if (w > 2.5) for (let k = 1; k < Math.round(w / 1.2); k++) v(o.t0 + w * k / Math.round(w / 1.2));
  }
}
/** The entrance canopy and the "E" sign at the foot of the north slot on the Parnassusweg. */
function entrance(acc: Acc, f: Face) {
  const t0 = 0.2, t1 = f.L - 0.2;
  bar(acc, 'concrete', f, t0 - 1.0, t1 + 1.0, 3.0, 3.35, 0, 2.2);
  const fr = frameOfFace(f);
  // white sign panel standing on the canopy, black serif-less E
  bar(acc, 'white', f, f.L / 2 - 0.65, f.L / 2 + 0.65, 3.35, 4.75, 1.4, 1.55);
  blockLetters(acc, {...fr, origin: [fr.origin[0] + f.n[0] * 1.55, fr.origin[1] + f.n[1] * 1.55]}, 'E', f.L / 2, 3.55, 0.03, 0.04, 0.17, 'dark');
}
/** Shallow panel joints on the closed courtroom block: proud strips every ~6 m and one band. */
function joints(acc: Acc, f: Face) {
  const n = Math.max(1, Math.round(f.L / 6));
  for (let k = 1; k < n; k++) { const t = f.L * k / n; bar(acc, 'concrete', f, t - 0.12, t + 0.12, 0.3, 15.6, 0, 0.1, {top: true, bottom: false}); }
  bar(acc, 'concrete', f, 0.05, f.L - 0.05, 6.2, 6.45, 0, 0.1);
}

export function buildParnassusweg220(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  buildBlocks(b, acc, BLOCKS, (bl, f) => {
    const s = side(f);
    if (bl.id.startsWith('hoard')) return {wall: 'white', ops: []};
    if (bl.id === 'plant') return {wall: 'concrete', ops: []};
    if (bl.id === 'lantern') return {wall: 'frame', ops: gridOpenings(f.L, {bay: 1.8, pier: 0.15, rows: [[0.1, 1.2]], depth: 0.05, back: 'glass', rev: 'frame'})};
    if (bl.id === 'tower') {
      if (f.L > 9) {
        if (s === 'E' || s === 'W') return {wall: 'concrete', ops: bayOps(f.L), extra: mullions};
        // the narrow ends: corner windows only
        const ops: Op[] = [];
        for (const y of ROWS) ops.push({t0: 0.3, t1: 0.3 + SQ_W, y0: y, y1: y + SQ_H, depth: DEPTH, ...W}, {t0: f.L - 0.3 - SQ_W, t1: f.L - 0.3, y0: y, y1: y + SQ_H, depth: DEPTH, ...W});
        return {wall: 'concrete', ops, extra: mullions};
      }
      if (f.L > 2.5) {
        // slot back: the dark glazed stair strip; the entrance door at the foot of the east north slot
        const entry = s === 'E' && centreB(f) > 20;
        // one pane a storey between dark bars: the strip is glass on the photos of 2024 and 2025, not a black slit (ride note 9faef792)
        const from = entry ? 3.6 : 0.9, n = Math.round((TOP - 0.8 - from) / 1.7), step = (TOP - 0.8 - from) / n;
        const ops: Op[] = Array.from({length: n}, (_, k): Op => ({t0: f.L / 2 - 0.4, t1: f.L / 2 + 0.4, y0: from + k * step, y1: from + (k + 1) * step - 0.12, depth: DEPTH, ...W}));
        if (entry) ops.push({t0: 0.3, t1: f.L - 0.3, y0: 0.15, y1: 2.8, depth: 0.6, back: 'dark', rev: 'dark'});
        return {wall: 'concrete', ops, extra: entry ? (a, ff, k) => { entrance(a, ff); mullions(a, ff, k); } : undefined};
      }
      // slot sides: the square windows turning the corner
      return {wall: 'concrete', ops: ROWS.map(y => ({t0: 0.25, t1: f.L - 0.35, y0: y, y1: y + SQ_H, depth: 0.2, ...W}))};
    }
    if (bl.id === 'north') {
      if (s === 'N') return {wall: 'concrete', ops: [{t0: f.L / 2 - 1.8, t1: f.L / 2 + 1.8, y0: 0.15, y1: 3.6, depth: 1.2, back: 'dark', rev: 'concrete'}], extra: joints};
      const ops = gridOpenings(f.L, {bay: 4.5, pier: 1.4, rows: [[1.0, 3.0], [12.4, 14.4]], depth: 0.3, margin: 1.0, ...W});
      return {wall: 'concrete', ops, extra: (a, ff, k) => { joints(a, ff); mullions(a, ff, k); }};
    }
    if (bl.id === 'core') return {wall: 'concrete', ops: []};
    // hall and west wing: ribbon windows per storey
    const rows: [number, number][] = bl.id === 'hall' ? [[1.0, 3.0], [5.3, 7.1], [9.4, 11.2]] : [[1.0, 2.9], [5.0, 6.8], [9.0, 10.8], [12.8, 14.6]];
    const ops = gridOpenings(f.L, {bay: 5.0, pier: 0.8, rows, depth: 0.3, margin: 0.8, ...W});
    return {wall: 'concrete', ops, extra: mullions};
  }, 'slate', 'concrete');
  acc.flush();
}
/** Mean b of a face, to tell the two slots apart. */
function centreB(f: Face) {
  const mx = (f.a[0] + f.b[0]) / 2 - O[0], mz = (f.a[1] + f.b[1]) / 2 - O[1];
  return mx * B[0] + mz * B[1];
}
