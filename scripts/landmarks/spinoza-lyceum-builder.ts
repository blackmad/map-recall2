import type {BuildingTools} from './cultural-builders';
import {Acc} from './tier-kit';
import {bar, buildBlocks, inBlock, type Block, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * Spinoza Lyceum, the 2013 building (Peter van Anrooystraat 8, Amsterdam Zuid), BAG pand 0363100012237427. Native
 * east/south metres from the BAG ring vertex average (spinoza-lyceum-footprints.json), y above the 3DBAG ground.
 *
 * Massing from the 3DBAG LoD2.2 roof parts: an L of three-storey classroom wings at 11.1 m along the canal (north-west)
 * and the west side, a two-storey block at 8.5 m filling the south-east, a raised plant / rooflight volume to 11.7 m on
 * the west wing. Facades from the rectified panoramas (scripts/landmarks/spinoza-lyceum-inventory.json):
 *  - w02-336 (2021, across the canal, 50 px/m): slim white columns at a 3.5 m pitch running the full height in front of
 *    two storeys of dark-framed ribbon glazing (a dark floor band between), a red-brown brick spandrel band at 2.4-3.4 m,
 *    a dark recessed ground floor behind the columns, a brick fascia; brick end piers 1.6 m wide.
 *  - w04-66 (2024, the school yard): the low block's end, four 3.5 m bays of two-storey glazing between white columns that
 *    rise past its 8.5 m roof as an open frame to a brick beam at 11.1 m; then the tall blank brick wall of the high wing
 *    with one tall narrow stair window; a dark tiled plinth to 2.4 m with a ribbon of low windows between white posts.
 *  - w05-342 (2021): the west wing's north end, blank brick but for the ribbon glazing turning the corner.
 * The south-east wall (w01-156) and the two short south ends (w06-245, w07-68) have no panorama: inferred from the same
 * system; the main entrance with its canopy on the east end is inferred (a school's door to its yard), as are doors on
 * the south-east front. The 12 m south edge (bearing 156) abuts the older Spinoza Lyceum building (BAG
 * 0363100012129398, 14.8 m): a party wall, spinoza-lyceum-spec.json.
 */
const HIGH = 11.1, LOW = 8.5;
const P = (pts: [number, number][]): PlanPoint[] => pts as PlanPoint[];
const BLOCKS: Block[] = [
  {id: 'high', ring: P([[-14.739, -26.683], [-23.89, -23.795], [-12.731, 11.303], [-11.48, 10.85], [-8.455, 17.705], [2.06, 13.1], [-9.38, -13.27],
    [10.61, -22.62], [25.30, -28.84], [19.651, -41.745], [18.504, -41.24]]), base: 0, top: HIGH},
  // w04-66 shows the brick hall wall at full height from 14.3 m along the yard face, where 3DBAG has the low roof: a 7.2 m
  // strip of the low block along the high wing is drawn at the hall's height (the photo outranks the roof part here)
  {id: 'hall', ring: P([[28.20, -22.20], [25.30, -28.84], [10.61, -22.62], [13.51, -15.98]]), base: 0, top: HIGH},
  {id: 'low', ring: P([[2.06, 13.1], [2.53, 12.896], [-0.51, 5.971], [33.936, -9.101], [28.20, -22.20], [13.51, -15.98], [10.61, -22.62], [-9.38, -13.27]]), base: 0, top: LOW},
  {id: 'plant', ring: P([[-9.271, -19.868], [-10.113, -19.39], [-11.156, -22.563], [-12.787, -24.799], [-9.38, -26.154], [-7.712, -21.572]]), base: HIGH, top: 11.7},
];

const bearing = (f: Face) => (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
const facing = (f: Face, b: number, tol = 20) => Math.abs(((bearing(f) - b + 540) % 360) - 180) < tol;
const PITCH = 3.5, END = 1.6;
const GLASS = {back: 'glass' as const, rev: 'dark' as const};

/** Storey rows [sill, head, reveal depth] of the classroom system (w02-336) for a wing `top` high. */
function rows(top: number): [number, number, number][] {
  return top > 10 ? [[0.2, 2.4, 0.6], [3.4, 6.6, 0.15], [6.9, 10.2, 0.15]] : [[0.2, 2.4, 0.6], [3.4, 5.6, 0.15], [5.9, 7.9, 0.15]];
}
/** Column lines of a face: brick end piers END wide, then equal bays near PITCH. */
function columns(L: number, end: number | [number, number] = END): number[] {
  const [e0, e1] = typeof end === 'number' ? [end, end] : end, span = L - e0 - e1;
  if (span < 2) return [];
  const n = Math.max(1, Math.round(span / PITCH));
  return Array.from({length: n + 1}, (_, i) => e0 + span * i / n);
}
/** One opening per bay per storey between the columns, between t0 and t1 only. */
function bayOps(L: number, top: number, t0 = 0, t1 = L, end: number | [number, number] = END): Op[] {
  const cols = columns(L, end), ops: Op[] = [];
  for (const [y0, y1, depth] of rows(top)) for (let i = 0; i + 1 < cols.length; i++) {
    const a = cols[i] + 0.15, c = cols[i + 1] - 0.15;
    if (a < t0 - 0.01 || c > t1 + 0.01) continue;
    ops.push({t0: a, t1: c, y0, y1, depth, ...GLASS});
  }
  return ops;
}
/** Dark ribbon mullions every ~1.2 m inside each opening, a transom in the tall storeys. */
function mullions(acc: Acc, f: Face, ops: Op[]) {
  for (const o of ops) {
    if (o.back !== 'glass') continue;
    const w = o.t1 - o.t0, h = o.y1 - o.y0, o0 = -o.depth + 0.03, o1 = -o.depth + 0.09, m = 0.035, n = Math.max(1, Math.round(w / 0.9));
    for (let k = 1; k < n; k++) bar(acc, 'dark', f, o.t0 + w * k / n - m, o.t0 + w * k / n + m, o.y0, o.y1, o0, o1, {top: false, bottom: false});
    if (h > 2.6) bar(acc, 'dark', f, o.t0, o.t1, o.y0 + h * 0.72 - m, o.y0 + h * 0.72 + m, o0, o1);
    if (o.y0 > 1) bar(acc, 'concrete', f, o.t0 - 0.04, o.t1 + 0.04, o.y0 - 0.07, o.y0, -0.02, 0.08);   // aluminium sill
  }
}
/** White columns standing proud on the column lines from `y0` to `y1`, and the dark floor band between storeys. */
function colonnade(acc: Acc, f: Face, top: number, cols: number[], y1: number, y0 = 0) {
  for (const t of cols) bar(acc, 'white', f, t - 0.13, t + 0.13, y0, y1, 0, 0.3, {top: true, bottom: y0 > 0});
  const band = top > 10 ? [6.6, 6.9] : [5.6, 5.9];
  if (cols.length > 1 && band[0] > y0) bar(acc, 'concrete', f, cols[0], cols[cols.length - 1], band[0], band[1], 0, 0.06);
}
/** A high-wing face whose foot stands against the low block: only its part above the low roof shows. */
const overLow = (f: Face) => { const p = f.P(f.L / 2, 1, 0.5); return inBlock(BLOCKS[2], [p[0], p[2]]); };
const classroom = (top: number, ends: number | [number, number] = END) => (L: number) => ({
  wall: 'brick' as const, ops: bayOps(L, top, 0, L, ends),
  extra: (a: Acc, ff: Face, k: Op[]) => { mullions(a, ff, k); colonnade(a, ff, top, columns(ff.L, ends), top > 10 ? 10.2 : 7.9, overLow(ff) ? LOW : 0); },
});

/** Ground of the brick hall (w04-66): dark tiled plinth to 2.4 m and a ribbon of low windows between white posts. */
function hallGround(L: number, t0: number, t1: number): Op[] {
  const ops: Op[] = [], n = Math.max(1, Math.round((t1 - t0) / 3.5)), w = (t1 - t0) / n;
  for (let i = 0; i < n; i++) ops.push({t0: t0 + i * w + 0.15, t1: t0 + (i + 1) * w - 0.15, y0: 2.45, y1: 3.1, depth: 0.12, ...GLASS});
  return ops.filter(o => o.t1 < L - 0.1);
}
function hallDress(acc: Acc, f: Face, t0: number, t1: number) {
  bar(acc, 'concrete', f, t0, t1, 0, 2.4, 0, 0.1, {top: true, bottom: false});
  const n = Math.max(1, Math.round((t1 - t0) / 3.5)), w = (t1 - t0) / n;
  for (let i = 0; i <= n; i++) { const t = t0 + i * w; bar(acc, 'white', f, t - 0.15, t + 0.15, 2.4, 3.15, 0, 0.05); }
}

const near = (p: PlanPoint, q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5;
/** Mirror ops along the face when its t = 0 end (f.b) is not the end the photo measures from. */
const mirror = (ops: Op[], L: number, flip: boolean) => flip ? ops.map(o => ({...o, t0: L - o.t1, t1: L - o.t0})) : ops;
const mt = (t: number, L: number, flip: boolean) => flip ? L - t : t;

export function buildSpinozaLyceum(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  /** NE face of the low block: from the south-east corner, 14 m of glazing then 7.5 m of brick (w04-66). */
  let frameFace: Face | null = null, frameFlip = false;
  buildBlocks(b, acc, BLOCKS, (bl, f) => {
    if (bl.id === 'plant') return {wall: 'concrete', ops: f.L > 2 ? [{t0: 0.3, t1: f.L - 0.3, y0: HIGH + 0.1, y1: 11.5, depth: 0.06, back: 'slate', rev: 'concrete'}] : []};
    const top = bl.id === 'low' ? LOW : HIGH;
    if (bl.id === 'hall') {
      const fascia = (a: Acc, ff: Face) => bar(a, 'concrete', ff, -0.04, ff.L + 0.04, HIGH - 0.12, HIGH, 0, 0.1);
      if (facing(f, 66)) return {wall: 'brick', ops: hallGround(f.L, 0.2, f.L - 0.2), extra: (a, ff) => { hallDress(a, ff, 0.2, ff.L - 0.2); fascia(a, ff); }};
      // faces over the low roof: the top storey's ribbon (the lower ones are culled inside the low block)
      return {wall: 'brick', ops: bayOps(f.L, HIGH, 0, f.L, 0.8).filter(o => o.y0 > 6), extra: (a, ff, k) => { mullions(a, ff, k); fascia(a, ff); }};
    }
    const fascia = (a: Acc, ff: Face) => bar(a, 'concrete', ff, -0.04, ff.L + 0.04, top - 0.12, top, 0, 0.1);
    if (bl.id === 'high') {
      if (facing(f, 156, 10) && f.L < 15) return {wall: 'brick', ops: [], extra: fascia};   // party wall with BAG 0363100012129398
      if (facing(f, 66) && near(f.a, [19.651, -41.745]) || facing(f, 66) && near(f.b, [19.651, -41.745])) {
        // the high wing's end on the yard: blank brick hall with the tall stair window 4.1-5.9 m from its south-east end
        const fl = !near(f.b, [25.30, -28.84]);
        const ops = [...mirror([{t0: 4.1, t1: 5.9, y0: 3.3, y1: 10.1, depth: 0.25, ...GLASS}], f.L, fl), ...hallGround(f.L, 0.2, f.L - 0.2)];
        return {wall: 'brick', ops, extra: (a, ff, k) => { hallDress(a, ff, 0.2, ff.L - 0.2); mullions(a, ff, k.filter(o => o.y1 - o.y0 > 3)); fascia(a, ff); }};
      }
      if (f.L < 2.5) return {wall: 'brick', ops: [], extra: fascia};   // corner jogs
      if (f.L < 11 && (facing(f, 342) || facing(f, 246))) {
        // the west wing's short ends: blank brick, the ribbon glazing turning the corner at the viewer's left end, the ground recess
        const ops: Op[] = [];
        for (const [y0, y1, depth] of rows(HIGH)) ops.push({t0: 0.15, t1: 2.4, y0, y1, depth, ...GLASS});
        ops.push({t0: 3.0, t1: f.L - 1.0, y0: 0.2, y1: 2.4, depth: 0.6, ...GLASS});
        return {wall: 'brick', ops, extra: (a, ff, k) => { mullions(a, ff, k); fascia(a, ff); }};
      }
      // canal front (w02-336): a 1.6 m brick pier at the north-east end, the last column 0.5 m from the south-west end
      const ends: number | [number, number] = facing(f, 336) && f.L > 30 ? (near(f.b, [18.504, -41.24]) ? [1.6, 0.5] : [0.5, 1.6]) : END;
      const d = classroom(HIGH, ends)(f.L);
      return {...d, extra: (a, ff, k) => { d.extra(a, ff, k); fascia(a, ff); }};
    }
    // low block
    if (facing(f, 66) && f.L > 10) {
      frameFace = f;
      // measured from the south-east corner (w04-66): four glazed bays 0-14.3 m, brick from 14.3 m on
      const fl = !near(f.b, [33.936, -9.101]);
      frameFlip = fl;
      const L = f.L, ops = mirror([...bayOps(14.3, LOW, 0, 14.3, 0.15), ...hallGround(L, 14.3, L - 0.2)], L, fl);
      const [h0, h1] = [mt(14.3, L, fl), mt(L - 0.2, L, fl)].sort((x, y) => x - y);
      return {wall: 'brick', ops, extra: (a, ff, k) => {
        mullions(a, ff, k);
        colonnade(a, ff, LOW, columns(14.3, 0.15).map(t => mt(t, L, fl)).sort((x, y) => x - y), LOW);
        hallDress(a, ff, h0, h1);
        fascia(a, ff);
      }};
    }
    if (f.L < 8 && facing(f, 68)) {
      // east end on the yard (inferred): the main entrance, glazed doors under a deep canopy, ribbon glazing above
      const ops: Op[] = [{t0: 1.2, t1: f.L - 1.2, y0: 0.02, y1: 2.6, depth: 0.8, ...GLASS},
        {t0: 0.6, t1: f.L - 0.6, y0: 3.4, y1: 5.6, depth: 0.15, ...GLASS}, {t0: 0.6, t1: f.L - 0.6, y0: 5.9, y1: 7.9, depth: 0.15, ...GLASS}];
      return {wall: 'brick', ops, extra: (a, ff, k) => {
        mullions(a, ff, k);
        bar(a, 'white', ff, 0.9, ff.L - 0.9, 2.8, 3.1, 0, 2.2);           // canopy slab
        fascia(a, ff);
      }};
    }
    // south-east front (inferred): the classroom system, two doors to the yard in the ground storey
    const d = classroom(LOW)(f.L);
    if (facing(f, 156) && f.L > 30) {
      const doors = [8, 24].map(t => ({t0: t, t1: t + 2.2, y0: 0.02, y1: 2.4, depth: 0.6, back: 'dark' as const, rev: 'dark' as const}));
      const ops = d.ops.filter(o => o.y0 > 1 || !doors.some(dd => o.t0 < dd.t1 + 0.2 && o.t1 > dd.t0 - 0.2)).concat(doors);
      return {wall: 'brick', ops, extra: (a, ff, k) => { d.extra(a, ff, k); for (const dd of doors) bar(a, 'white', ff, dd.t0 - 0.5, dd.t1 + 0.5, 2.6, 2.8, 0, 1.4); fascia(a, ff); }};
    }
    return {...d, extra: (a, ff, k) => { d.extra(a, ff, k); fascia(a, ff); }};
  }, 'slate', 'brick');

  // the open frame over the low block's yard end (w04-66): the white columns rise past the 8.5 m roof to a brick beam
  if (frameFace) {
    const f: Face = frameFace, ang = Math.atan2(f.n[0], f.n[1]);
    for (const t of columns(14.3, 0.15)) {
      const p = f.P(mt(t, f.L, frameFlip), 0, 0.15);
      b.box(p[0], LOW, p[2], 0.26, 10.2 - LOW, 0.3, 'white', ang);
    }
    const m = f.P(mt(7.15, f.L, frameFlip), 0, 0.1);
    b.box(m[0], 10.2, m[2], 14.3, HIGH - 0.12 - 10.2, 0.4, 'brick', ang);
    b.box(m[0], HIGH - 0.12, m[2], 14.4, 0.12, 0.56, 'concrete', ang);
  }
  acc.flush();
}
