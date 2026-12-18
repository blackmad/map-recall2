import type {BuildingTools} from './cultural-builders';
import {Acc, type C} from './tier-kit';
import {bar, buildBlocks, inBlock, quad, type Block, type Face, type Op, type V3} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';
import source from './oba-reigersbos-footprints.json';

/**
 * OBA Reigersbos (Rossumplein 1, Amsterdam Zuidoost, 1984), BAG pand 0363100012073560: the library in the ground floor
 * of the Reigersbos shopping centre's office slab. Native east/south metres from the BAG anchor
 * (oba-reigersbos-footprints.json), y above the 3DBAG ground.
 *
 * Massing from the 3DBAG LoD2.2 roof parts: three office slabs at 16.65 m stepping along the bend of the plan, joined by
 * two stair/lift cores to 19.8 m that run right through; a one-storey shop podium at 3.5 m (5 m deck in front of the
 * middle slab) along the west, the shopping street; on the north-east the library hall under a glazed zigzag roof of
 * five ridges (3.5 -> 4.55 m) and a 7 m wing with a round stair drum. Facades from the panoramas
 * (scripts/landmarks/oba-reigersbos-inventory.json):
 *  - w04-260 / w05-250 / w06-255 (2025, the shopping street): shopfronts in slim white frames under a dark fascia band
 *    with sign boards and a railing on the deck above; the library's bays (red panels behind the glass) at the north end
 *    of w04; above, the white slabs: three storeys of windows (about 1.8 m bays) and a top storey glazed as one gridded
 *    ribbon; the middle slab opens to the deck in two deep arches (a barrel-vaulted loggia, grey concrete) under its top
 *    storey; the cores stand between the slabs as tall grey concrete walls with a stack of windows (w05 2024 view).
 *  - w01-75 (2016, the car park): the east face, a grid of 1.6 m windows over white spandrels on three storeys, the top
 *    storey in grey cladding with few windows, the ground storey in brick with a shop window and doors.
 *  - w02-345 (2019) / w07-165 (2021): the slab ends in grey concrete, a ribbon of windows under the roof and a full-height
 *    glass-block stair strip; at the foot of the north end the split-face block wall with its white concrete band, at the
 *    south end brick with a dark band; the library hall's white-framed glass gables (w02, left).
 *  - w09-339 (2019): the 7 m wing's north end in dark glazed tiles with a band of glass blocks, three windows and a door;
 *    the round stair drum in ribbed grey concrete beside it.
 * Inferred (no panorama): the south side of the hall and wing (w03-165) and the wing's east wall, whose foot stands
 * against the 4.06 m shop BAG 0363100012062677 (so its windows are above 4.4 m).
 */
const N = source.nativeRing as [number, number][];
const P = (pts: number[][]): PlanPoint[] => pts as PlanPoint[];
const arc = (i: number, j: number) => N.slice(i, j + 1);
const SLAB = 16.65, CORE = 19.8, G = 3.5, M = 13.3, POD = 3.5, DECK = 5.0, WING = 7.0;

const RING_A = P([[-18.9, -12.6], [-5.0, -16.3], N[5], [0.7, 4.8], [-13.9, 6.7]]);
const RING_B = P([[-12.8, 13.1], [1.7, 8.6], N[0], [-7.8, 30.1]]);
const RING_C = P([[-6.1, 36.6], [3.4, 32.2], [3.4, 31.7], [7.6, 30.5], N[98], N[96], N[95], N[94]]);
const slab = (id: string, ring: PlanPoint[]): Block[] => [
  {id: `${id}g`, ring, base: 0, top: G, roof: false},
  {id: `${id}m`, ring, base: G, top: M, roof: false},
  {id: `${id}t`, ring, base: M, top: SLAB},
];
const BLOCKS: Block[] = [
  ...slab('A', RING_A), ...slab('B', RING_B), ...slab('C', RING_C),
  {id: 'core1', ring: P([[-13.9, 6.7], [0.7, 4.8], [1.7, 8.6], [-12.8, 13.1]]), base: 0, top: CORE},
  {id: 'core2', ring: P([[-7.8, 30.1], N[0], [7.6, 30.5], [3.4, 31.7], [3.4, 32.2], [-6.1, 36.6]]), base: 0, top: CORE},
  {id: 'podN', ring: P([[-13.9, 6.7], [-18.9, -12.6], ...arc(53, 74), [-22.54, 13.3], [-14.8, 10.1]]), base: 0, top: POD},
  {id: 'deck', ring: P([[-14.8, 10.1], [-22.54, 13.3], N[75], N[76], N[77], [-17.0, 34.0], [-8.9, 33.9], [-8.1, 32.7], [-7.8, 30.1], [-12.8, 13.1], [-13.9, 6.7]]), base: 0, top: DECK},
  {id: 'podS', ring: P([[-17.0, 34.0], [-8.9, 33.9], [-8.1, 32.7], [-7.8, 30.1], [-6.1, 36.6], ...arc(78, 94).reverse()]), base: 0, top: POD},
  {id: 'hall', ring: P([[-5.0, -16.3], N[51], [9.1, -20.1], N[6], N[5]]), base: 0, top: POD},
  {id: 'wing', ring: P([N[6], ...arc(7, 50), [9.1, -20.1]]), base: 0, top: WING},
  {id: 'plant', ring: P([[17.6, -17.0], [19.6, -16.5], [19.3, -13.5], [18.0, -13.4], [16.7, -14.1]]), base: WING, top: 7.55},
];

const bearing = (f: Face) => (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
const facing = (f: Face, b: number, tol = 25) => Math.abs(((bearing(f) - b + 540) % 360) - 180) < tol;
const angOf = (f: Face) => Math.atan2(f.n[0], f.n[1]);

const GL = {back: 'glass' as const, rev: 'white' as const};
const WEST_ROWS: [number, number][] = [[4.8, 6.7], [8.1, 9.9], [11.2, 13.0]];
const EAST_ROWS: [number, number][] = [[4.4, 6.3], [7.6, 9.6], [10.9, 12.7]];
const BAY = 1.8;

/** Equal bays of about `bay` over [t0, t1]; one opening per bay per row, `pier` solid between them. */
function bays(t0: number, t1: number, bay: number, pier: number, rows: [number, number][], depth: number, extra: Partial<Op> = GL): Op[] {
  const n = Math.max(1, Math.round((t1 - t0) / bay)), w = (t1 - t0) / n, out: Op[] = [];
  if (t1 - t0 < pier + 0.4) return out;
  for (const [y0, y1] of rows) for (let i = 0; i < n; i++) out.push({t0: t0 + i * w + pier / 2, t1: t0 + (i + 1) * w - pier / 2, y0, y1, depth, ...extra} as Op);
  return out;
}
/** White mullions dividing each glazed opening into lights about `light` wide; a transom at `transom` (m above sill). */
function mullions(acc: Acc, f: Face, ops: Op[], light: number, c: C = 'white', transom = 0) {
  for (const o of ops) {
    if (o.back !== 'glass') continue;
    const w = o.t1 - o.t0, n = Math.max(1, Math.round(w / light)), o0 = -o.depth + 0.02, o1 = -o.depth + 0.08, m = 0.035;
    for (let k = 1; k < n; k++) bar(acc, c, f, o.t0 + w * k / n - m, o.t0 + w * k / n + m, o.y0, o.y1, o0, o1, {top: false, bottom: false});
    if (transom > 0 && o.y1 - o.y0 > transom + 0.4) bar(acc, c, f, o.t0, o.t1, o.y0 + transom - m, o.y0 + transom + m, o0, o1);
  }
}
const sills = (acc: Acc, f: Face, ops: Op[]) => { for (const o of ops) if (o.y0 > 1) bar(acc, 'concrete', f, o.t0 - 0.05, o.t1 + 0.05, o.y0 - 0.07, o.y0, -0.02, 0.08); };
/** Glass blocks: a lit opening with a white grid of joints every ~0.5 m (the slab ends' stair strips, w02 / w07). */
function glassBlocks(acc: Acc, f: Face, o: Op) {
  const w = o.t1 - o.t0, h = o.y1 - o.y0, nx = Math.max(1, Math.round(w / 0.5)), ny = Math.max(1, Math.round(h / 0.5)), o0 = -o.depth + 0.02, o1 = -o.depth + 0.07, m = 0.03;
  for (let k = 1; k < nx; k++) bar(acc, 'white', f, o.t0 + w * k / nx - m, o.t0 + w * k / nx + m, o.y0, o.y1, o0, o1, {top: false, bottom: false});
  for (let k = 1; k < ny; k++) bar(acc, 'white', f, o.t0, o.t1, o.y0 + h * k / ny - m, o.y0 + h * k / ny + m, o0, o1);
}
/** Horizontal blades across a louvre opening (back 'slate'). */
function louvres(acc: Acc, f: Face, ops: Op[]) {
  for (const o of ops) if (o.back === 'slate') for (let y = o.y0 + 0.2; y < o.y1 - 0.1; y += 0.3) bar(acc, 'concrete', f, o.t0, o.t1, y - 0.04, y + 0.04, -o.depth + 0.01, -0.02);
}
const coping = (acc: Acc, f: Face, top: number, c: C = 'concrete') => bar(acc, c, f, 0, f.L, top - 0.25, top, 0, 0.1, {top: true, bottom: true});

/** The shop podium front (w04 / w05 / w06): framed glazed bays, white piers, a dark fascia band 2.8-3.5 m. */
function storefront(L: number, doors: [number, number][] = [], library: [number, number] | null = null): Op[] {
  if (L < 0.9) return [];
  if (L < 3) return [{t0: 0.12, t1: L - 0.12, y0: 0.08, y1: 2.7, depth: 0.18, ...GL}];
  const n = Math.max(1, Math.round((L - 0.3) / 3.6)), w = (L - 0.3) / n, ops: Op[] = [];
  for (let i = 0; i < n; i++) {
    const t0 = 0.15 + i * w + 0.15, t1 = 0.15 + (i + 1) * w - 0.15, mid = (t0 + t1) / 2;
    const door = doors.some(([a, b]) => mid > a && mid < b);
    ops.push({t0, t1, y0: door ? 0.02 : 0.08, y1: 2.7, depth: 0.18, ...GL, ...(library && mid > library[0] && mid < library[1] ? {rev: 'red' as const} : {})});
  }
  return ops;
}
function storefrontDress(acc: Acc, f: Face, ops: Op[], top: number, signs: boolean) {
  mullions(acc, f, ops, 1.2, 'white', 2.25);
  for (const o of ops) if (o.rev === 'red') bar(acc, 'red', f, o.t0, o.t1, o.y0, 0.95, -o.depth + 0.02, -o.depth + 0.09);   // library: red panels behind the glass
  if (f.L >= 0.9) bar(acc, 'bronze', f, 0, f.L, 2.8, Math.min(top, 3.5) - 0.02, 0, 0.45);
  if (signs && f.L > 8) for (let t = 2.5; t + 3 < f.L; t += 7.5) bar(acc, 'sandstone', f, t, t + 3.2, 2.92, 3.38, 0.45, 0.55, {top: true, bottom: true});
}
/** Railing on a roof edge: posts every ~2.4 m and a top rail, 0.3 m in from the face (w04: the deck above the fascia). */
function railing(b: BuildingTools, f: Face, y: number) {
  if (f.L < 3) return;
  const ang = angOf(f), n = Math.max(1, Math.round(f.L / 2.4));
  for (let i = 0; i <= n; i++) { const p = f.P(0.15 + (f.L - 0.3) * i / n, 0, -0.3); b.box(p[0], y, p[2], 0.06, 1.05, 0.06, 'bronze', ang); }
  const m = f.P(f.L / 2, 0, -0.3);
  b.box(m[0], y + 1.0, m[2], f.L - 0.3, 0.06, 0.08, 'bronze', ang);
  b.box(m[0], y + 0.5, m[2], f.L - 0.3, 0.04, 0.05, 'bronze', ang);
}

/** The middle slab's loggia (w06-255): two deep arched openings from the deck; spandrels and barrel soffits. */
const ARCH = {y0: DECK + 0.05, spring: 7.6, y1: 10.9, depth: 3.0};
function archOps(L: number): Op[] {
  const m = 0.9, gap = 1.1, w = (L - 2 * m - gap) / 2;
  return [0, 1].map(i => ({t0: m + i * (w + gap), t1: m + i * (w + gap) + w, y0: ARCH.y0, y1: ARCH.y1, depth: ARCH.depth, back: 'glass' as const, rev: 'white' as const}));
}
function arches(acc: Acc, f: Face, ops: Op[]) {
  for (const o of ops) {
    const tc = (o.t0 + o.t1) / 2, r = (o.t1 - o.t0) / 2, K = 12;
    const y = (t: number) => ARCH.spring + (ARCH.y1 - ARCH.spring) * Math.sqrt(Math.max(0, 1 - ((t - tc) / r) ** 2));
    for (let k = 0; k < K; k++) {
      const ta = o.t0 + (o.t1 - o.t0) * k / K, tb = o.t0 + (o.t1 - o.t0) * (k + 1) / K, ya = y(ta), yb = y(tb);
      // spandrel in the wall plane, from the arch curve up to the opening head (the wall's colour)
      const pa = f.P(ta, ya, 0), pb = f.P(tb, yb, 0), qa = f.P(ta, o.y1, 0), qb = f.P(tb, o.y1, 0);
      if (o.y1 - ya < 0.01) acc.tri('white', pa, pb, qb);
      else if (o.y1 - yb < 0.01) acc.tri('white', pa, qb, qa);
      else quad(acc, 'white', pa, pb, qb, qa);
      // barrel soffit from the face back to the loggia wall, facing down into the arch
      quad(acc, 'concrete', f.P(ta, ya, -o.depth), f.P(tb, yb, -o.depth), pb, pa);
    }
  }
}

/** Slab ends (w02-345, w07-165): grey concrete, a full-height glass-block stair strip about a third in from the west. */
function endStrip(f: Face): [number, number] {
  const fromWest = facing(f, 165, 40);   // a south face is seen with west on the viewer's left
  const a = 0.36 * f.L, b = a + 1.5;
  return fromWest ? [a, b] : [f.L - b, f.L - a];
}

/** A face whose foot stands inside another block (the deck's step over the podium roof): a plain upstand. */
function stepFace(self: Block, f: Face) {
  const p = f.P(f.L / 2, 1, 0.3);
  return BLOCKS.some(o => o !== self && o.top > 1 && o.base === 0 && inBlock(o, [p[0], p[2]]));
}
/** The loggia's glazed back wall (w06-255): white mullions and a transom up to the arch springing. */
function loggiaBack(acc: Acc, f: Face, ops: Op[]) {
  for (const o of ops) {
    const w = o.t1 - o.t0, n = Math.max(1, Math.round(w / 1.5)), o0 = -o.depth + 0.02, o1 = -o.depth + 0.1;
    for (let k = 0; k <= n; k++) { const t = o.t0 + 0.05 + (w - 0.1) * k / n; bar(acc, 'white', f, t - 0.05, t + 0.05, o.y0, ARCH.spring - 0.14, o0, o1, {top: true, bottom: false}); }
    for (let k = 0; k < n; k++) { const ta = o.t0 + 0.05 + (w - 0.1) * k / n + 0.05, tb = o.t0 + 0.05 + (w - 0.1) * (k + 1) / n - 0.05; bar(acc, 'white', f, ta, tb, o.y0 + 2.2, o.y0 + 2.3, o0, o1); }
    bar(acc, 'sandstone', f, o.t0 + 0.12, o.t1 - 0.12, ARCH.spring - 0.1, ARCH.spring + 0.2, o0, o1);
  }
}

export function buildObaReigersbos(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  const rails: [Face, number][] = [];
  const hallFaces: Face[] = [];
  buildBlocks(b, acc, BLOCKS, (bl, f) => {
    const id = bl.id, kind = id.length === 2 ? id[1] : id;
    const west = facing(f, 255, 30), east = facing(f, 75, 30), north = facing(f, 345, 30), south = facing(f, 165, 30);
    if (kind === 'g') {
      if (east) {
        // the car-park ground storey (w01-75): brick, a shop window, service doors
        const ops = bays(0.4, f.L - 0.4, 3.6, 0.6, [[0.7, 2.6]], 0.15).map((o, i) => i % 3 === 1 ? {...o, y0: 0.02, back: 'dark' as const, rev: 'dark' as const} : o);
        return {wall: 'stone', ops, extra: (a, ff, k) => { mullions(a, ff, k, 1.0); sills(a, ff, k); bar(a, 'bronze', ff, 0, ff.L, 2.75, 3.1, 0, 0.12); }};
      }
      if (north) return {wall: 'stone', ops: [{t0: 2.0, t1: 3.2, y0: 0.02, y1: 2.3, depth: 0.15, back: 'dark', rev: 'dark'}],
        extra: (a, ff) => bar(a, 'sandstone', ff, 0, ff.L, 3.4, 4.6, 0, 0.12)};   // split-face block with the white band (w02)
      if (south) {
        // w07-165: brick foot with a service door and a louvred plant door under a dark band
        const ops: Op[] = [{t0: 1.2, t1: 2.3, y0: 0.02, y1: 2.2, depth: 0.12, back: 'dark', rev: 'dark'},
          {t0: 4.6, t1: 5.8, y0: 0.02, y1: 2.2, depth: 0.12, back: 'slate', rev: 'dark'}, {t0: 9.0, t1: 10.1, y0: 0.02, y1: 2.2, depth: 0.12, back: 'dark', rev: 'dark'}];
        return {wall: 'stone', ops: ops.filter(o => o.t1 < f.L - 0.3), extra: (a, ff) => bar(a, 'bronze', ff, 0, ff.L, 2.9, 4.5, 0, 0.12)};
      }
      return {wall: 'stone', ops: []};
    }
    if (kind === 'm') {
      if (west && id === 'Bm') return {wall: 'concrete', ops: archOps(f.L), extra: (a, ff, k) => { arches(a, ff, k); loggiaBack(a, ff, k); bar(a, 'sandstone', ff, 0, ff.L, 11.9, 12.15, 0, 0.1); }};
      if (west) { const ops = bays(0.3, f.L - 0.3, 1.7, 0.4, WEST_ROWS, 0.2); return {wall: 'white', ops, extra: (a, ff, k) => { mullions(a, ff, k, 0.8); sills(a, ff, k); }}; }
      if (east) {
        const ops = bays(0.2, f.L - 0.2, BAY, 0.25, EAST_ROWS, 0.18);
        return {wall: 'white', ops, extra: (a, ff, k) => {
          mullions(a, ff, k, 0.8); sills(a, ff, k);
          for (const [y0, y1] of [[3.6, 4.3], [6.5, 7.5], [9.8, 10.8]]) bar(a, 'stone', ff, 0.2, ff.L - 0.2, y0, y1, 0, 0.1, {top: true, bottom: true});   // spandrel panels
        }};
      }
      if (north || south) {
        const [a0, a1] = endStrip(f);
        const strip: Op = {t0: a0, t1: a1, y0: 4.0, y1: M - 0.15, depth: 0.12, back: 'glass', rev: 'concrete'};
        return {wall: 'concrete', ops: [strip], extra: (a, ff) => glassBlocks(a, ff, strip)};
      }
      return {wall: 'white', ops: []};
    }
    if (kind === 't') {
      if (west) {
        // the top storey glazed as a gridded ribbon: one light per bay between slim white posts
        const ops = bays(0.3, f.L - 0.3, 1.7, 0.16, [[13.6, 16.2]], 0.15);
        return {wall: 'white', ops, extra: (a, ff, k) => { mullions(a, ff, k, 0.9, 'white', 1.3); coping(a, ff, SLAB, 'sandstone'); }};
      }
      if (east) {
        // grey-clad top storey (w01-75): two-bay windows in about every fifth bay
        const n = Math.max(1, Math.round((f.L - 0.4) / BAY)), w = (f.L - 0.4) / n, ops: Op[] = [];
        for (let i = 1; i + 1 < n; i += 5) ops.push({t0: 0.2 + i * w + 0.12, t1: 0.2 + (i + 2) * w - 0.12, y0: 14.2, y1: 15.9, depth: 0.15, ...GL});
        if (!ops.length && f.L > 3) ops.push({t0: 0.6, t1: f.L - 0.6, y0: 14.2, y1: 15.9, depth: 0.15, ...GL});
        return {wall: 'slate', ops, extra: (a, ff, k) => { mullions(a, ff, k, 0.8); coping(a, ff, SLAB); }};
      }
      if (north || south) {
        const [a0, a1] = endStrip(f), ops: Op[] = [{t0: a0, t1: a1, y0: M + 0.15, y1: 16.2, depth: 0.12, back: 'glass', rev: 'concrete'}];
        if (a0 > 1.5) ops.push({t0: 0.4, t1: a0 - 0.5, y0: 14.0, y1: 15.7, depth: 0.15, ...GL});
        if (f.L - a1 > 1.5) ops.push({t0: a1 + 0.5, t1: f.L - 0.4, y0: 14.0, y1: 15.7, depth: 0.15, ...GL});
        return {wall: 'concrete', ops, extra: (a, ff, k) => { glassBlocks(a, ff, k[0]); mullions(a, ff, k.slice(1), 1.1, 'dark'); coping(a, ff, SLAB); }};
      }
      return {wall: 'white', ops: [], extra: (a, ff) => coping(a, ff, SLAB)};
    }
    if (id === 'core1' || id === 'core2') {
      if (east) {
        // the office grid runs on across the core (w01-75); the core's entrance with a canopy; a louvre band above the slabs
        const ops: Op[] = [{t0: 0.8, t1: f.L - 0.8, y0: 0.02, y1: 2.6, depth: 0.3, ...GL}, ...bays(0.2, f.L - 0.2, BAY, 0.25, EAST_ROWS, 0.18),
          {t0: 0.4, t1: f.L - 0.4, y0: 17.3, y1: 19.1, depth: 0.12, back: 'slate', rev: 'concrete'}];
        return {wall: 'white', ops, extra: (a, ff, k) => {
          mullions(a, ff, k, 0.8); sills(a, ff, k);
          bar(a, 'concrete', ff, 0.4, ff.L - 0.4, 2.75, 2.95, 0, 1.6);   // entrance canopy
          louvres(a, ff, k);
          coping(a, ff, CORE);
        }};
      }
      if (west) {
        // the core's grey concrete wall between the slabs (w05-250, 2024): a stack of one window per storey near its south
        // edge, small square lights beside it
        const ops: Op[] = [...WEST_ROWS, [13.6, 15.6] as [number, number]].map(([y0, y1]) => ({t0: f.L - 1.7, t1: f.L - 0.9, y0, y1, depth: 0.15, ...GL}));
        for (const y of [7.0, 10.3]) ops.push({t0: f.L * 0.35, t1: f.L * 0.35 + 0.35, y0: y, y1: y + 0.35, depth: 0.12, ...GL});
        return {wall: 'concrete', ops, extra: (a, ff, k) => { mullions(a, ff, k, 0.9); sills(a, ff, k); coping(a, ff, CORE); }};
      }
      const ops: Op[] = f.L > 1.5 ? [{t0: 0.4, t1: f.L - 0.4, y0: 17.3, y1: 19.1, depth: 0.12, back: 'slate', rev: 'concrete'}] : [];
      return {wall: 'concrete', ops, extra: (a, ff, k) => { louvres(a, ff, k); coping(a, ff, CORE); }};
    }
    if (id === 'podN' || id === 'deck' || id === 'podS') {
      const top = bl.top;
      if (id === 'deck' && !west && !facing(f, 75, 60)) return {wall: 'concrete', ops: []};   // the deck's step down to podS
      if (stepFace(bl, f)) return {wall: 'concrete', ops: []};   // the deck's face over the podium roof
      let doors: [number, number][] = [], library: [number, number] | null = null;
      if (id === 'podN' && facing(f, 260, 8) && f.L > 15) {
        // w04-260, measured from the north end: the library's red bays 0-8.6 m, doors at 17.2 and 20.4 m
        library = [0, 8.6]; doors = [[0, 3.8], [16.6, 18.8], [19.8, 22]];
      } else if (f.L > 12) doors = [[0.4 * f.L - 1.8, 0.4 * f.L + 1.8]];
      const ops = storefront(f.L, doors, library);
      if (f.L > 3) rails.push([f, top]);
      return {wall: 'white', ops, extra: (a, ff, k) => storefrontDress(a, ff, k, top, west)};
    }
    if (id === 'hall') {
      hallFaces.push(f);
      // the library hall's glass walls under the zigzag roof (w02-345): white frames on a low white base
      const ops = bays(0.1, f.L - 0.1, 1.38, 0.14, [[0.45, 3.35]], 0.1);
      return {wall: 'white', ops, extra: (a, ff, k) => mullions(a, ff, k, 2, 'white', 1.95)};
    }
    if (id === 'wing') {
      if (facing(f, 339, 10) && f.L > 4) {
        // w09-339: dark glazed tiles, a band of glass blocks with three framed windows, a door
        const ops: Op[] = [{t0: 2.05, t1: 2.95, y0: 0.02, y1: 2.2, depth: 0.1, back: 'white', rev: 'white'}];
        for (const t of [0.75, 2.0, 3.25]) ops.push({t0: t, t1: t + 0.9, y0: 4.55, y1: 5.55, depth: 0.12, back: 'glass', rev: 'white'});
        for (const [y0, y1] of [[4.0, 4.35], [5.75, 6.1]]) for (let i = 0; i < 10; i++) ops.push({t0: 0.12 + i * 0.47, t1: 0.12 + i * 0.47 + 0.38, y0, y1, depth: 0.05, back: 'glass', rev: 'dark'});
        return {wall: 'bronze', ops, extra: (a, ff) => coping(a, ff, WING, 'bronze')};
      }
      if (f.L < 2.2) return {wall: 'concrete', ops: [], extra: (a, ff) => { if (ff.L > 0.25) bar(a, 'concrete', ff, ff.L / 2 - 0.04, ff.L / 2 + 0.04, 0, WING - 0.3, 0, 0.1, {top: true, bottom: false}); }};   // ribbed stair drum (w09)
      if (facing(f, 76, 10)) {
        // east wall, its foot against the 4.06 m shop next door (inferred): windows above it
        return {wall: 'stone', ops: bays(0.5, f.L - 0.5, 2.4, 0.9, [[4.6, 6.3]], 0.15), extra: (a, ff, k) => { mullions(a, ff, k, 0.8); sills(a, ff, k); coping(a, ff, WING); }};
      }
      // south / west sides (inferred): windows in both storeys, a service door; over the hall roof only the upper row
      if (facing(f, 255, 40)) return {wall: 'stone', ops: bays(0.5, f.L - 0.5, 2.4, 0.9, [[4.6, 6.3]], 0.15), extra: (a, ff, k) => { mullions(a, ff, k, 0.8); sills(a, ff, k); coping(a, ff, WING); }};
      const ops = bays(0.5, f.L - 0.5, 2.4, 0.9, [[0.9, 2.5], [4.6, 6.3]], 0.15);
      if (f.L > 10) { ops.splice(1, 1); ops.push({t0: 3.1, t1: 4.3, y0: 0.02, y1: 2.4, depth: 0.15, back: 'dark', rev: 'dark'}); }
      return {wall: 'stone', ops, extra: (a, ff, k) => { mullions(a, ff, k, 0.8); sills(a, ff, k); coping(a, ff, WING); }};
    }
    // plant box on the wing
    return {wall: 'concrete', ops: f.L > 1.5 ? [{t0: 0.3, t1: f.L - 0.3, y0: WING + 0.12, y1: 7.42, depth: 0.05, back: 'slate', rev: 'concrete'}] : []};
  }, 'slate', 'white');

  for (const [f, y] of rails) railing(b, f, y);
  zigzagRoof(acc, b);
  roofTop(b);
  acc.flush();
}

/**
 * The library hall's glazed zigzag roof (3DBAG: five ridges, 3.5 -> 4.55 m, running north-south) with white gable
 * triangles of glass at both ends (w02-345), white frames on the ridges.
 */
function zigzagRoof(acc: Acc, b: BuildingTools) {
  const LO = POD, HI = 4.55, ridges = new Set<string>();
  const tri = (c: C, p: V3, q: V3, r: V3, want: V3) => {
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) acc.tri(c, p, r, q); else acc.tri(c, p, q, r);
  };
  for (const s of source.surfaces) {
    if (s.type !== 'RoofSurface') continue;
    for (const r of s.rings as number[][][]) {
      const ys = r.map(p => p[1]);
      const lo = Math.min(...ys), hi = Math.max(...ys);
      if (!(lo > 3.3 && hi < 4.6 && hi - lo > 0.5) || !r.every(p => p[2] < 0)) continue;   // the hall's ridges, not the south skylight
      const pts: V3[] = r.map(p => [p[0], p[1] > 4.0 ? HI : LO, p[2]] as V3).filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[2] - a[i - 1][2]) > 0.08);
      const cx = pts.reduce((s2, p) => s2 + p[0], 0) / pts.length, cz = pts.reduce((s2, p) => s2 + p[2], 0) / pts.length;
      for (let i = 1; i + 1 < pts.length; i++) tri('canopyGlass', pts[0], pts[i], pts[i + 1], [0, 1, 0]);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[2] - p[2]);
        if (L > 3) {
          // ridge frame: a white bar on the high edge
          const key = `${Math.round((p[0] + q[0]) * 2)},${Math.round((p[2] + q[2]) * 2)}`;
          if (p[1] === HI && q[1] === HI && !ridges.has(key)) ridges.add(key), b.box((p[0] + q[0]) / 2, HI - 0.04, (p[2] + q[2]) / 2, 0.12, 0.12, L, 'white', Math.atan2(q[0] - p[0], q[2] - p[2]));
          continue;
        }
        if (p[1] === q[1]) continue;
        // gable triangle at the hall wall, facing away from the ridge strip
        const [h, l] = p[1] === HI ? [p, q] : [q, p];
        const want: V3 = [(p[0] + q[0]) / 2 - cx, 0, (p[2] + q[2]) / 2 - cz];
        tri('canopyGlass', l, h, [h[0], LO, h[2]], want);
        b.box(h[0], LO, h[2], 0.1, HI - LO, 0.1, 'white', 0);   // ridge post
      }
    }
  }
}

/** Roof: lattice masts with dishes on the north and south slabs (w02 / w07), roof hatches. */
function roofTop(b: BuildingTools) {
  for (const [x, z] of [[-9.5, -7.0], [5.0, 44.0]]) {
    for (const [dx, dz] of [[-0.35, -0.35], [0.35, -0.35], [0, 0.35]]) b.box(x + dx, SLAB, z + dz, 0.08, 5.5, 0.08, 'concrete', 0);
    for (const y of [SLAB + 1.5, SLAB + 3.0, SLAB + 4.5]) b.box(x, y, z, 0.8, 0.06, 0.8, 'concrete', 0);
    b.box(x, SLAB + 5.5, z, 0.06, 1.5, 0.06, 'concrete', 0);
    b.box(x + 0.5, SLAB + 3.6, z, 0.1, 0.8, 0.8, 'white', 0.4);
  }
  for (const [x, z] of [[-11, -2], [-3, 18], [2, 42]]) b.box(x, SLAB, z, 1.6, 0.6, 1.6, 'concrete', 0.26);
}
