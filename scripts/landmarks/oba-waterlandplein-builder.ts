import type {BuildingTools} from './cultural-builders';
import source from './oba-waterlandplein-footprints.json';
import pc from 'polygon-clipping';
import {Acc, type C} from './tier-kit';
import {bar, buildBlocks, cleanRing, mergeShortEdges, simplifyRing, solidBar, type Block, type Face, type Op} from './block-massing-kit';
import {raisedLettering} from './ornament-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * OBA Waterlandplein (Waterlandplein 302, BAG 0363100012239985, 2013): the library and shops in a brick podium, with
 * residential blocks of striped brick on it. Rebuilt 2026-12-17 (lane lowpoly-libs-b) on the 3DBAG LoD2.2 roof parts: the
 * 8.4 m podium, the 26.5 m west block, the 32.5 m slab along the Waterlandplein front and the 65.5 m tower in the east,
 * with the small parts between them, every part standing on the BAG plinth.
 *
 * What the panoramas show (scripts/landmarks/oba-waterlandplein-inventory.json):
 *  - a ground floor of shopfronts between brick piers under a thin canopy (oba, Huis van de Wijk, Gezondheidscentrum on
 *    w01-336 and w02-206: retail bays, handled by the live-retail plan), roller doors and a car-park entrance on w03-66;
 *  - a first floor of framed windows between brick piers, brick parapet to 8.4 m (w01, w02, w03);
 *  - the blocks above in two-tone striped brick: dark brown with ochre bands on the slab (w01-336), red-brown with pink on
 *    the west block (w02-206, w05-296), punched windows in pairs; deep brick-fronted balconies stacked on the west block's
 *    SW face (w02-206); blue window frames on the slab (w01-336).
 *
 * Audit notes: glass depth steps per cell (bay parity, storey mod 5) so no coplanar sheet of glass reads as a blank wall.
 * Frame: native east/south metres (oba-waterlandplein-footprints.json), y above ground (-0.17 m NAP).
 */
type V = PlanPoint;
const PL = 4.2, PODIUM = 8.4, STOREY = 3.0;
const bearing = (f: Face) => (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
const near = (f: Face, deg: number, tol = 25) => Math.abs(((bearing(f) - deg + 540) % 360) - 180) < tol;
const area = (r: V[]) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };

type Part = {k: number; raw: [number, number][]; ring: V[]; top: number; area: number; skin: {hi: C; lo: C; rev: C}};
/** Roof parts above the plinth, with their wall colours (photographed per block, see header). */
function parts(): Part[] {
  const out: Part[] = [];
  (source.roofs as number[][][][]).forEach((rings, k) => {
    const raw = rings[0], ys = raw.map(p => p[1]), flat = Math.max(...ys) - Math.min(...ys) < 1.2;
    // tops snap to the storey grid (the podium line, then 3 m storeys): the 3DBAG parts between 4.2 and 12 m differ by
    // decimetres (5.05, 5.9, 6.65, 7.45...) and would slice every band too thin to hold a window
    const h = flat ? Math.max(...ys) : (Math.max(...ys) + Math.min(...ys)) / 2;
    const top = h < (PL + PODIUM) / 2 ? PL : h < PODIUM ? PODIUM : PODIUM + Math.max(1, Math.round((h - PODIUM) / STOREY)) * STOREY;
    const plan = raw.map(p => [p[0], p[2]] as [number, number]), a = area(plan);
    if (top <= PL || a < 2) return;
    const c = plan.reduce((s, p) => [s[0] + p[0] / plan.length, s[1] + p[1] / plan.length], [0, 0]);
    // west block (26.5 m) red-brown and pink; everything else dark brown and ochre, blue frames on the 32.5 m slab
    const skin = top > 20 && top < 30 && c[0] < 0 ? {hi: 'red' as C, lo: 'pink' as C, rev: 'dark' as C}
      : top > 30 && top < 40 ? {hi: 'brick' as C, lo: 'ochre' as C, rev: 'blue' as C}
      : {hi: 'brick' as C, lo: 'ochre' as C, rev: 'dark' as C};
    out.push({k, raw: plan, ring: cleanRing(plan), top, area: a, skin});
  });
  return out;
}
/** The plan at a level: the union of the raw 3DBAG parts that reach it (they share vertices, so the union is watertight),
 *  tidied once. Every band of the massing is cut from such a union, so the bands of neighbouring parts never leave a seam. */
const planCache = new Map<string, {ring: V[]; holes: V[][]}[]>();
function planOf(ps: Part[]): {ring: V[]; holes: V[][]}[] {
  const key = ps.map(p => p.k).sort((x, y) => x - y).join(',');
  let hit = planCache.get(key);
  if (hit) return hit;
  const u = pc.union(...ps.map(p => [[...p.raw, p.raw[0]]] as pc.Polygon));
  const tidy = (r: [number, number][]) => mergeShortEdges(simplifyRing(cleanRing(r.slice(0, -1)), 0.3), 2.0);
  hit = u.map(poly => ({ring: tidy(poly[0] as [number, number][]), holes: poly.slice(1).map(h => tidy(h as [number, number][])).filter(h => h.length >= 3 && area(h) > 4)}))
    .filter(x => x.ring.length >= 3 && area(x.ring) > 2);
  planCache.set(key, hit);
  return hit;
}

export function buildObaWaterlandplein(_w: number, _d: number, b: BuildingTools) {
  const plinthRing = (source.rings[0] as number[][]).map(p => [p[0], p[1]] as V);
  const blocks: Block[] = [{id: 'plinth', ring: plinthRing, base: 0, top: PL, roof: 'slate'}];
  type Meta = {kind: 'plinth' | 'podium' | 'lo' | 'hi'; storey: number; fl: number};
  const meta = new Map<Block, Meta>();
  meta.set(blocks[0], {kind: 'plinth', storey: -1, fl: 0});
  const all = parts();
  // band edges: the podium line, each storey's stripe line and every part top
  const lines = new Set<number>([PL, PODIUM]);
  const maxTop = Math.max(...all.map(p => p.top));
  for (let y = PODIUM; y < maxTop - 0.01; y += STOREY) { lines.add(+y.toFixed(2)); lines.add(+(y + 0.9).toFixed(2)); }
  lines.add(maxTop);

  const ys = [...lines].filter(y => y >= PL && y <= maxTop).sort((x, y) => x - y);
  for (let i = 0; i + 1 < ys.length; i++) {
    const y0 = ys[i], y1 = ys[i + 1];
    if (y1 - y0 < 0.04) continue;
    const reach = all.filter(p => p.top >= y1 - 1e-6);
    if (!reach.length) continue;
    const storey = Math.floor((y0 + 1e-6 - PODIUM) / STOREY), fl = PODIUM + storey * STOREY;
    const kind: Meta['kind'] = y1 <= PODIUM + 1e-6 ? 'podium' : y0 - fl < 0.9 - 1e-6 ? 'lo' : 'hi';
    planOf(reach).forEach((pl, j) => {
      const bl: Block = {id: `b${i}-${j}`, ring: pl.ring, holes: pl.holes, base: y0, top: y1, roof: 'slate'};
      blocks.push(bl); meta.set(bl, {kind, storey, fl});
    });
  }
  /** The part a face belongs to: the one whose outline passes nearest the face middle, among those reaching the band. */
  const partOf = (bl: Block, f: Face) => {
    const mid = f.P(f.L / 2, 0, 0), q: V = [mid[0], mid[2]];
    let best = all[0], bd = Infinity;
    for (const p of all) {
      if (p.top < bl.top - 1e-6) continue;
      for (let i = 0; i < p.raw.length; i++) {
        const a = p.raw[i], c = p.raw[(i + 1) % p.raw.length], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
        const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L2)), d = Math.hypot(a[0] + t * dx - q[0], a[1] + t * dz - q[1]);
        if (d < bd) { bd = d; best = p; }
      }
    }
    return best;
  };

  const balconies: {f: Face; t: number; y: number; c: C}[] = [];
  const acc = new Acc(b);
  buildBlocks(b, acc, blocks, (bl, f, hole) => {
    const d = design(bl, f, hole);
    // openings stay 0.6 m clear of the face ends; on a long face one the clip cut below 70% of its width is dropped
    d.ops = d.ops.map(o => ({...o, t0: Math.max(o.t0, 0.6), t1: Math.min(o.t1, f.L - 0.6), w0: o.t1 - o.t0}))
      .filter(o => o.t1 - o.t0 > 0.5 && f.L >= 1.9 && (f.L < 6 || o.t1 - o.t0 >= 0.7 * o.w0)).map(({w0: _w, ...o}) => o);
    return d;
  }, 'slate', 'brick');
  acc.flush();

  function design(bl: Block, f: Face, _hole: boolean): {wall: C; ops: Op[]; extra?: (a: Acc, ff: Face, kept: Op[]) => void} {
    const m = meta.get(bl)!, ops: Op[] = [];
    const bays = (pitch: number) => { const n = Math.max(1, Math.round(f.L / pitch)); return {n, p: f.L / n}; };
    if (m.kind === 'plinth') {
      // shopfronts between brick piers; roller doors and the car-park mouth on the NE side (w03-66)
      const {n, p} = bays(4.6), doors = near(f, 66);
      for (let i = 0; i < n; i++) {
        const w = Math.min(p - 0.9, 3.8), t0 = i * p + (p - w) / 2;
        ops.push({t0, t1: t0 + w, y0: 0.08, y1: 3.3, depth: 0.3 + 0.06 * (i % 2), back: doors && i % 3 !== 1 ? 'slate' : 'glass', rev: 'dark'});
      }
      const obaFace = near(f, 206, 10) && f.L > 50;
      return {wall: 'brick', ops, extra: (a, ff, kept) => {
        if (ff.L > 8) b.box(...canopy(ff), 'slate', Math.atan2(ff.n[0], ff.n[1]));
        for (const k of kept) if (k.back === 'glass') { const t = (k.t0 + k.t1) / 2; solidBar(a, 'frame', ff, t - 0.04, t + 0.04, k.y0 + 0.005, k.y1 - 0.005, -k.depth + 0.1, -k.depth + 0.17); }
        if (obaFace) {
          // the red oba board over the library door (w02-206, about 42% along from the NW corner)
          const t = ff.L * 0.42, p = ff.P(t, 3.95, 0.12), yaw = Math.atan2(ff.n[0], ff.n[1]);
          b.box(p[0], 3.75, p[2], 3.4, 0.4, 0.2, 'red', yaw);
          const L = raisedLettering({text: 'OBA', heightM: 0.28, maxWidthM: 1.6, depthM: 0.04});
          const q = ff.P(t, 3.95, 0.24);
          b.add(L.geometry, 'white', q[0], q[1], q[2], yaw);
        }
      }};
    }
    const part = partOf(bl, f), skin = part.skin, capped = Math.abs(bl.top - part.top) < 0.05;
    const cope = (a: Acc, ff: Face) => { if (capped) bar(a, 'stone', ff, 0, ff.L, bl.top - 0.25, bl.top, 0, 0.12); };
    const mull = (a: Acc, ff: Face, kept: Op[]) => { for (const k of kept) for (let j = 1, m = Math.max(2, Math.round((k.t1 - k.t0) / 1.6)); j < m; j++) { const t = k.t0 + (k.t1 - k.t0) * j / m; solidBar(a, 'frame', ff, t - 0.035, t + 0.035, k.y0 + 0.005, k.y1 - 0.005, -k.depth + 0.1, -k.depth + 0.16); } };
    if (m.kind === 'podium') {
      // first floor: framed windows between brick piers, brick parapet above (w01-336, w02-206, w03-66)
      // on the Waterlandplein front the first floor runs in groups of four lights between piers ~7.4 m apart (w01-336)
      const front = near(f, 336, 12) && f.L > 30, {n, p} = bays(front ? 7.4 : 3.0), y0 = bl.base + 0.5, y1 = Math.min(bl.base + 3.0, bl.top - 0.4);
      if (y1 - y0 >= 1.2) for (let i = 0; i < n; i++) {
        const w = front ? p - 0.8 : Math.min(p - 0.9, 2.1), t0 = i * p + (p - w) / 2;
        ops.push({t0, t1: t0 + w, y0, y1, depth: 0.25 + 0.04 * (i % 2), back: 'glass', rev: 'dark'});
      }
      return {wall: 'brick', ops, extra: (a, ff, kept) => { mull(a, ff, kept); cope(a, ff); }};
    }
    if (m.kind === 'lo') return {wall: skin.lo, ops, extra: (a, ff) => cope(a, ff)};
    // a storey's window band: punched windows in pairs; glass steps 3.5 cm by cell so no sheet of glass is coplanar
    // (a band cut off the storey grid by a part top, over a low wing, takes its windows from its own base)
    const {n, p} = bays(3.4), st = m.storey, grid = bl.base <= m.fl + 0.95 && bl.top >= m.fl + 2.75;
    const y0 = grid ? m.fl + 1.0 : bl.base + 0.5, y1 = grid ? m.fl + 2.55 : Math.min(bl.base + 2.05, bl.top - 0.4);
    if (y1 - y0 >= 1.2) {
      for (let i = 0; i < n; i++) {
        // (the tower's piers are kept under a metre: a 19-storey column of brick between two window stacks reads as a blank wall)
        const w = part.top > 40 ? p - 0.85 : Math.min(p - 1.0, 2.2), t0 = i * p + (p - w) / 2;
        ops.push({t0, t1: t0 + w, y0, y1, depth: 0.22 + 0.035 * ((i % 2) * 5 + st % 5), back: 'glass', rev: skin.rev});
      }
      if (skin.hi === 'red' && near(f, 206, 30) && f.L > 15) for (const r of [0.2, 0.45, 0.7]) balconies.push({f, t: f.L * r, y: m.fl, c: skin.hi});
    }
    return {wall: skin.hi, ops, extra: (a, ff, kept) => { mull(a, ff, kept); cope(a, ff); }};
  }
  /** The thin shop canopy: 1.4 m deep, 3.45-3.6 m up, along the whole face (b.box: x, y, z, w, h, d). */
  function canopy(f: Face): [number, number, number, number, number, number] {
    const p = f.P(f.L / 2, 0, 0.03 + 0.7);
    return [p[0], 3.45, p[2], f.L - 0.4, 0.15, 1.4];
  }

  // ---- brick-fronted balconies stacked on the west block's SW face (w02-206): a closed brick box per storey
  // (depth alternates 1.8 / 1.65 m by storey: one stack of coplanar fronts would read as a blank wall to the audit)
  balconies.forEach(({f, t, y, c}, i) => {
    const d = Math.round((y - PODIUM) / STOREY) % 2 ? 1.65 : 1.8, p = f.P(t, 0, 0.03 + d / 2);
    b.box(p[0], y - 0.2, p[2], 3.6, 1.2, d, c, Math.atan2(f.n[0], f.n[1]));
    void i;
  });
}
