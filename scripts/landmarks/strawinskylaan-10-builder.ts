import type {BuildingTools} from './cultural-builders';
import {Acc, blockLetters} from './tier-kit';
import {bar, buildBlocks, frameOfFace, gridOpenings, rect, type Block, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * Strawinskylaan 10, Zuidas: a 1988 office block (BAG pand 0363100012070306, bouwjaar 1988) on the north side of the raised
 * Strawinskylaan; its east end is the charcoal front of the Freshfields office with the firm's name on the parapet.
 * Native east/south metres from the BAG ring vertex average (strawinskylaan-10-footprints.json), y above the 3DBAG ground.
 *
 * Authored in a building frame 3.1 deg off the RD grid: `a` metres west from the south-east corner of the BAG ring along
 * its south edge, `b` metres north along its east edge. Heights from the 3DBAG LoD2.2 roof parts: the 15.0 m main roof,
 * the glazed atrium roof along the block (eaves 15.7, ridge 17.9 m), stair and plant heads to 18.6 m.
 *
 * Fronts (strawinskylaan-10-inventory.json), from Gemeente Amsterdam panoramas recording_2025-09-29_14-53-32_01833 (south,
 * rectified), recording_2025-07-29_10-56-07_01442 / its 2024 alternative (north) and TMX7316010203-000255_pano_0000_003242
 * (west):
 *  - the white-panelled block: a low semi-basement row behind the Strawinskylaan railings, a fully glazed storey, two
 *    storeys of punched windows in a 7.3 m module (narrow light, four-light window, narrow light) and a blank attic band;
 *  - the full-height blue glass stair slot between the white block and the charcoal east end, rising over the roof;
 *  - the white-framed glazed bay standing out of the south front at its west end;
 *  - the charcoal east end: deep-set large windows with pale reveals, FRESHFIELDS on the parapet, the bowed east front.
 */
const O: PlanPoint = [19.045, 20.749];
const A: PlanPoint = [-0.99853, 0.05410];   // west along the south edge
const B: PlanPoint = [-0.05410, -0.99853];  // north along the east edge
const P = (a: number, b: number): PlanPoint => [O[0] + a * A[0] + b * B[0], O[1] + a * A[1] + b * B[1]];
const ring = (pts: [number, number][]): PlanPoint[] => pts.map(([a, b]) => P(a, b));
const box = (a0: number, a1: number, b0: number, b1: number) => ring([[a0, b0], [a1, b0], [a1, b1], [a0, b1]]);

const TOP = 15.0, SPLIT = 14.0;
/** The bowed east front of the charcoal end (BAG ring, b 14.9 .. 28.4, out to a = -1.4). */
const BOW: [number, number][] = [[0, 14.9], [-0.4, 15.8], [-0.8, 17.3], [-1.1, 18.8], [-1.3, 20.3], [-1.4, 21.4], [-1.3, 22.9], [-1.1, 24.4], [-0.8, 25.9], [-0.4, 27.4], [0, 28.4]];
const DARK = ring([[0, 0], ...BOW, [0, 43.2], [SPLIT, 43.2], [SPLIT, 0]]);
const SLOT: [number, number] = [14.6, 17.3];

const BLOCKS: Block[] = [
  {id: 'dark', ring: DARK, base: 0, top: TOP},
  {id: 'white', ring: box(SPLIT, 68.4, 0, 43.2), base: 0, top: TOP},
  {id: 'stair-s', ring: box(14.2, 20.7, 0.3, 11.7), base: TOP, top: 18.6},
  {id: 'stair-n', ring: box(14.2, 20.7, 31.5, 43.0), base: TOP, top: 18.6},
  {id: 'head-sw', ring: box(48.1, 55.7, 0.3, 16.0), base: TOP, top: 18.6},
  {id: 'head-nw', ring: box(48.0, 54.0, 31.5, 43.0), base: TOP, top: 18.6},
  {id: 'head-e', ring: box(7.2, 13.6, 13.9, 29.6), base: TOP, top: 18.6},
  {id: 'head-w', ring: box(55.7, 59.7, 14.3, 24.7), base: TOP, top: 18.6},
];

function side(f: Face): 'E' | 'W' | 'N' | 'S' {
  const na = f.n[0] * A[0] + f.n[1] * A[1], nb = f.n[0] * B[0] + f.n[1] * B[1];
  return Math.abs(na) > Math.abs(nb) ? (na < 0 ? 'E' : 'W') : (nb < 0 ? 'S' : 'N');
}
/** a of a point t along a face. */
const aAt = (f: Face, t: number) => { const p = f.P(t, 0, 0); return (p[0] - O[0]) * A[0] + (p[2] - O[1]) * A[1]; };

const G = {back: 'glass' as const, rev: 'white' as const};
const PUNCH: [number, number][] = [[7.1, 9.0], [10.9, 12.8]];
/** The white block: semi-basement row, glazed storey, punched 7.3 m modules, keeping clear of [skip0, skip1] in t. */
function whiteOps(L: number, skip: [number, number] | null): Op[] {
  const clear = (t0: number, t1: number) => !skip || t1 < skip[0] - 0.3 || t0 > skip[1] + 0.3;
  const ops: Op[] = [];
  for (const o of gridOpenings(L, {bay: 1.85, pier: 0.15, rows: [[2.8, 5.6]], depth: 0.25, margin: 0.6, ...G})) if (clear(o.t0, o.t1)) ops.push(o);
  for (const o of gridOpenings(L, {bay: 3.6, pier: 0.6, rows: [[0.4, 1.8]], depth: 0.2, margin: 0.6, ...G})) if (clear(o.t0, o.t1)) ops.push(o);
  const n = Math.max(1, Math.round((L - 1.2) / 7.3)), m = (L - 1.2) / n, k = m / 7.3;
  for (let i = 0; i < n; i++) {
    const s = 0.6 + i * m;
    for (const [x0, x1] of [[0.5, 1.2], [1.7, 5.3], [5.8, 6.5]]) {
      const t0 = s + x0 * k, t1 = s + x1 * k;
      if (clear(t0, t1)) for (const [y0, y1] of PUNCH) ops.push({t0, t1, y0, y1, depth: 0.25, ...G});
    }
  }
  if (skip) ops.push({t0: skip[0], t1: skip[1], y0: 0.3, y1: TOP - 0.2, depth: 0.2, back: 'canopyGlass', rev: 'frame'});
  return ops;
}
function mullions(acc: Acc, f: Face, kept: Op[]) {
  for (const o of kept) {
    const w = o.t1 - o.t0, h = o.y1 - o.y0, o0 = -o.depth + 0.04, o1 = -o.depth + 0.1, m = 0.04;
    const v = (t: number) => bar(acc, 'frame', f, t - m, t + m, o.y0, o.y1, o0, o1, {top: false, bottom: false});
    const hz = (y: number) => bar(acc, 'frame', f, o.t0, o.t1, y - m, y + m, o0, o1, {top: true, bottom: false});
    if (o.back === 'canopyGlass') { for (let y = 3.0; y < o.y1; y += 3.7) hz(y); v(o.t0 + w / 2); continue; }
    if (w > 2.5 && h < 2.5) for (let i = 1; i < 4; i++) v(o.t0 + w * i / 4);
    else if (w > 1.5 && h > 2.5) hz(o.y0 + h * 0.55);
  }
}
/** The white-framed glazed bay standing out of the south front at a 50.5-55. */
function glazedBay(acc: Acc, f: Face) {
  const t0 = f.L - 55.0 + SPLIT, t1 = f.L - 50.5 + SPLIT, out = 1.2, y0 = 5.6, y1 = TOP + 0.6;
  // white frame (jambs, head, sill) round a glass front set 0.15 m back between them
  bar(acc, 'white', f, t0, t0 + 0.25, y0, y1, 0, out);
  bar(acc, 'white', f, t1 - 0.25, t1, y0, y1, 0, out);
  bar(acc, 'white', f, t0 + 0.25, t1 - 0.25, y1 - 0.4, y1, 0, out);
  bar(acc, 'white', f, t0 + 0.25, t1 - 0.25, y0, y0 + 0.3, 0, out);
  rect(acc, 'glass', f, t0 + 0.25, t1 - 0.25, y0 + 0.3, y1 - 0.4, out - 0.15);
  for (let y = 7.0; y < y1 - 1; y += 3.8) bar(acc, 'white', f, t0 + 0.25, t1 - 0.25, y - 0.12, y + 0.12, out - 0.15, out - 0.05);
}
/** The glazed atrium roof along the block: a pitched glass ridge, eaves 15.7 m, ridge 17.9 m. */
function atriumRoof(acc: Acc) {
  const a0 = 13.9, a1 = 53.7, b0 = 14.8, b1 = 28.6, bm = (b0 + b1) / 2, ye = 15.7, yr = 17.9;
  const p = (a: number, b: number, y: number) => { const q = P(a, b); return [q[0], y, q[1]]; };
  // both windings: the slopes are seen from the roof and, through the kerb gap, from below
  const fq = (c: 'glass' | 'frame' | 'white', q: number[][]) => { acc.tri(c, q[0], q[1], q[2]); acc.tri(c, q[0], q[2], q[3]); acc.tri(c, q[0], q[2], q[1]); acc.tri(c, q[0], q[3], q[2]); };
  // kerb from the main roof up to the eaves
  for (const [s, e] of [[[a0, b0], [a1, b0]], [[a1, b0], [a1, b1]], [[a1, b1], [a0, b1]], [[a0, b1], [a0, b0]]] as [number, number][][]) {
    fq('white', [p(s[0], s[1], TOP), p(s[0], s[1], ye), p(e[0], e[1], ye), p(e[0], e[1], TOP)]);
  }
  // two glass slopes and the triangular gable ends
  fq('glass', [p(a0, b0, ye), p(a0, bm, yr), p(a1, bm, yr), p(a1, b0, ye)]);
  fq('glass', [p(a1, b1, ye), p(a1, bm, yr), p(a0, bm, yr), p(a0, b1, ye)]);
  for (const a of [a0, a1]) { acc.tri('frame', p(a, b0, ye), p(a, b1, ye), p(a, bm, yr)); acc.tri('frame', p(a, b1, ye), p(a, b0, ye), p(a, bm, yr)); }
}

export function buildStrawinskylaan10(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  buildBlocks(b, acc, BLOCKS, (bl, f) => {
    const s = side(f);
    if (bl.id === 'dark') {
      // the bow: one light per facet and storey, so the curved front reads as a glazed band like its photo
      if (f.L < 3) return {wall: 'dark', ops: f.L > 0.9 ? [[3.0, 5.6], [6.9, 9.6], [10.6, 13.3]].map(([y0, y1]) => ({t0: 0.12, t1: f.L - 0.12, y0, y1, depth: 0.5, back: 'glass' as const, rev: 'dark' as const})) : []};
      const ops = gridOpenings(f.L, {bay: 7.0, pier: 1.6, rows: [[0.6, 2.4], [3.0, 5.6], [6.9, 9.6], [10.6, 13.3]], depth: 1.0, margin: 0.6, back: 'glass', rev: 'stone'});
      const extra = s === 'S' ? (a: Acc, ff: Face, k: Op[]) => {
        mullions(a, ff, k);
        // FRESHFIELDS in white on the parapet, over the east corner
        blockLetters(a, frameOfFace(ff), 'FRESHFIELDS', ff.L - 4.0, 13.95, 0.06, 0.09, 0.09, 'white');
      } : mullions;
      return {wall: 'dark', ops, extra};
    }
    if (bl.id === 'white') {
      // the blue glass stair slot on the long fronts, t range from its a range
      let skip: [number, number] | null = null;
      if (s === 'S' || s === 'N') {
        const tA = (a: number) => { const a0 = aAt(f, 0), a1 = aAt(f, f.L); return (a - a0) / (a1 - a0) * f.L; };
        const t0 = tA(SLOT[0]), t1 = tA(SLOT[1]);
        skip = [Math.min(t0, t1), Math.max(t0, t1)];
      }
      const ops = whiteOps(f.L, skip);
      const extra = s === 'S' ? (a: Acc, ff: Face, k: Op[]) => { mullions(a, ff, k); glazedBay(a, ff); } : mullions;
      return {wall: 'white', ops, extra};
    }
    if (bl.id.startsWith('stair')) return {wall: 'canopyGlass', ops: []};
    return {wall: 'white', ops: []};
  }, 'slate', 'white');
  atriumRoof(acc);
  acc.flush();
}
