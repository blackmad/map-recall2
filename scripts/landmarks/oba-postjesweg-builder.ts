import pc from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import source from './oba-postjesweg-footprints.json';
import {Acc, type C} from './tier-kit';
import {bar, buildBlocks, cleanRing, mergeShortEdges, simplifyRing, solidBar, type Block, type Face, type Op} from './block-massing-kit';
import {raisedLettering} from './ornament-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * OBA Postjesweg / New West (Postjesweg 340, BAG 0363100012248844, 2019). Rebuilt 2026-12-17 (lane lowpoly-libs-b) on the
 * 3DBAG LoD2.2 roof parts: the 40 m block on Postjesweg, wings stepping down 37 / 30.7 / 24 m along the east and west
 * sides, the 18-19 m north corners round a courtyard deck, all cut as storey bands from unions of the parts.
 *
 * What the panoramas show (scripts/landmarks/oba-postjesweg-inventory.json):
 *  - w03-180 Postjesweg: a white concrete frame of beams and piers over dark brick infill with narrow windows, a four-storey
 *    glass atrium in the middle, shopfronts between concrete piers on the ground floor (oba, Glowgetter, the gold NEW WEST
 *    sign over the residential entrance: retail bays, handled by the live-retail plan);
 *  - w02-90 east: the same concrete frame left open as deep loggias with glass balustrades, a deep transfer beam over the
 *    first floor, glazed ground floor between piers;
 *  - w04-0 north: dark brick volumes framed by concrete bands with single narrow windows, galleries across the courtyard
 *    mouth, garage grilles on the ground floor;
 *  - w01-270 west: under scaffolding in the 2017 panorama (the only one): designed as the east side, inferred.
 *
 * Audit notes: glass depth steps per cell so no coplanar sheet reads as a blank wall; beams stand 0.32 m proud and piers
 * 0.22 m so their fronts never sit within 8 cm of each other.
 * Frame: native east/south metres (oba-postjesweg-footprints.json), y above ground (-0.73 m NAP).
 */
type V = PlanPoint;
const PL = 4.4, STOREY = 3.2;
const bearing = (f: Face) => (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
const near = (f: Face, deg: number, tol = 25) => Math.abs(((bearing(f) - deg + 540) % 360) - 180) < tol;
const area = (r: V[]) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };

type Part = {k: number; raw: [number, number][]; top: number};
/** Roof parts above the plinth, tops snapped to the storey grid (PL, then 3.2 m storeys). */
function parts(): Part[] {
  const out: Part[] = [];
  (source.roofs as number[][][][]).forEach((rings, k) => {
    const raw = rings[0], ys = raw.map(p => p[1]), flat = Math.max(...ys) - Math.min(...ys) < 1.2;
    const h = flat ? Math.max(...ys) : (Math.max(...ys) + Math.min(...ys)) / 2;
    const top = h < PL + STOREY / 2 - 0.6 ? PL : PL + Math.max(1, Math.round((h - PL) / STOREY)) * STOREY;
    const plan = raw.map(p => [p[0], p[2]] as [number, number]);
    if (top <= PL || area(plan) < 2) return;
    out.push({k, raw: plan, top});
  });
  return out;
}
const planCache = new Map<string, {ring: V[]; holes: V[][]}[]>();
/** The plan at a level: the union of the raw parts that reach it (they share vertices, so it is watertight), tidied once. */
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

export function buildObaPostjesweg(_w: number, _d: number, b: BuildingTools) {
  // the BAG ring is drawn with 5 cm brick-joint steps along each side: tidy it like the parts
  const plinthRing = mergeShortEdges(simplifyRing(cleanRing(source.rings[0] as number[][]), 0.2), 2.0);
  const blocks: Block[] = [{id: 'plinth', ring: plinthRing, base: 0, top: PL, roof: 'slate'}];
  const storeyOf = new Map<Block, number>();
  storeyOf.set(blocks[0], -1);
  const all = parts(), maxTop = Math.max(...all.map(p => p.top));
  for (let s = 0; PL + s * STOREY < maxTop - 0.01; s++) {
    const y0 = PL + s * STOREY, y1 = y0 + STOREY;
    const reach = all.filter(p => p.top >= y1 - 1e-6);
    planOf(reach).forEach((pl, j) => {
      const bl: Block = {id: `s${s}-${j}`, ring: pl.ring, holes: pl.holes, base: y0, top: y1, roof: 'slate'};
      blocks.push(bl); storeyOf.set(bl, s);
    });
  }
  /** Is this band the top of the mass on this face (nothing of the next storey stands over the face)? */
  const capped = (bl: Block, f: Face) => {
    const p = f.P(f.L / 2, 0, -0.3);
    return !blocks.some(o => o !== bl && Math.abs(o.base - bl.top) < 1e-6 && inside([p[0], p[2]], o.ring));
  };

  const acc = new Acc(b);
  buildBlocks(b, acc, blocks, (bl, f) => {
    const d = design(bl, f);
    d.ops = d.ops.map(o => ({...o, t0: Math.max(o.t0, 0.6), t1: Math.min(o.t1, f.L - 0.6), w0: o.t1 - o.t0}))
      .filter(o => o.t1 - o.t0 > 0.5 && f.L >= 1.9 && (f.L < 6 || o.t1 - o.t0 >= 0.7 * o.w0)).map(({w0: _w, ...o}) => o);
    return d;
  }, 'slate', 'brick');
  acc.flush();

  function design(bl: Block, f: Face): {wall: C; ops: Op[]; extra?: (a: Acc, ff: Face, kept: Op[]) => void} {
    const s = storeyOf.get(bl)!, ops: Op[] = [];
    const bays = (pitch: number) => { const n = Math.max(1, Math.round(f.L / pitch)); return {n, p: f.L / n}; };
    const south = near(f, 180, 20) && f.L > 30, east = (near(f, 90, 20) || near(f, 270, 20)) && f.L > 8;
    if (s < 0) {
      // ground floor: glazed bays between concrete piers; garage grilles on the north side (w04-0)
      const {n, p} = bays(6.3), north = near(f, 0, 20);
      for (let i = 0; i < n; i++) {
        const w = p - 0.9, t0 = i * p + (p - w) / 2;
        ops.push({t0, t1: t0 + w, y0: 0.08, y1: PL - 0.5, depth: 0.3 + 0.06 * (i % 2), back: north && i % 3 !== 0 ? 'dark' : 'glass', rev: 'dark'});
      }
      return {wall: 'stone', ops, extra: (a, ff, kept) => {
        for (const k of kept) if (k.back === 'glass') solidBar(a, 'dark', ff, k.t0 + 0.005, k.t1 - 0.005, k.y0 + 2.45, k.y0 + 2.53, -k.depth + 0.1, -k.depth + 0.17);
        if (south) lettering(ff);
      }};
    }
    const cap = capped(bl, f);
    // the concrete frame: a beam at the storey foot (0.32 proud), piers between beams (0.22 proud)
    const frame = (a: Acc, ff: Face, pitch: number, beam = 0.45) => {
      bar(a, 'stone', ff, 0, ff.L, bl.base, bl.base + beam, 0, 0.32);
      const {n, p} = bays(pitch);
      for (let i = 0; i <= n; i++) { const t = Math.min(ff.L - 0.25, Math.max(0.25, i * p)); bar(a, 'stone', ff, t - 0.25, t + 0.25, bl.base + beam + 0.005, bl.top - (cap ? 0.45 : 0) - 0.005, 0, 0.22); }
      if (cap) bar(a, 'stone', ff, 0, ff.L, bl.top - 0.45, bl.top, 0, 0.32);
    };
    if (south && s <= 3) {
      // the four-storey atrium in the middle of the Postjesweg front (w03-180, about 30-70% along)
      const a0 = f.L * 0.3, a1 = f.L * 0.7, {n, p} = bays(2.95);
      ops.push({t0: a0, t1: a1, y0: bl.base + 0.12, y1: bl.top - 0.12, depth: 0.3 + 0.04 * s, back: 'glass', rev: 'frame'});
      for (let i = 0; i < n; i++) if ((i * p > a1 + 0.4 || (i + 1) * p < a0 - 0.4) && i % 2) ops.push({t0: i * p + (p - 0.8) / 2, t1: i * p + (p + 0.8) / 2, y0: bl.base + 0.55, y1: bl.top - 0.35, depth: 0.3 + 0.035 * (s % 5), back: 'glass', rev: 'dark'});
      return {wall: 'brick', ops, extra: (a, ff, kept) => {
        frameOutside(a, ff, 2.95, a0, a1);
        for (const k of kept) if (k.t1 - k.t0 > 4) for (let j = 1, m = Math.round((k.t1 - k.t0) / 2.3); j < m; j++) { const t = k.t0 + (k.t1 - k.t0) * j / m; solidBar(a, 'frame', ff, t - 0.04, t + 0.04, k.y0 + 0.005, k.y1 - 0.005, -k.depth + 0.1, -k.depth + 0.17); }
      }};
    }
    if (east && s >= 1) {
      // deep loggias in the open concrete frame (w02-90): brick back wall 1.8 m in, a balustrade rail at the front
      const {n, p} = bays(4.7);
      for (let i = 0; i < n; i++) ops.push({t0: i * p + 0.25, t1: (i + 1) * p - 0.25, y0: bl.base + 0.45, y1: bl.top - 0.05, depth: 1.8 + 0.04 * ((i % 2) * 5 + s % 5), back: 'brick', rev: 'stone'}); // depth steps: see header
      return {wall: 'stone', ops, extra: (a, ff, kept) => {
        for (const k of kept) solidBar(a, 'frame', ff, k.t0 + 0.005, k.t1 - 0.005, k.y0 + 0.95, k.y0 + 1.02, -0.45, -0.38);
        if (cap) solidBar(a, 'stone', ff, 0, ff.L, bl.top - 0.3, bl.top - 0.005, 0.005, 0.12);
      }};
    }
    // dark brick infill in the white frame, a narrow window in every other cell (w03-180, w04-0)
    const {n, p} = bays(2.95);
    for (let i = 0; i < n; i++) if (i % 2 === 1 || n < 3) ops.push({t0: i * p + (p - 0.8) / 2, t1: i * p + (p + 0.8) / 2, y0: bl.base + 0.55, y1: bl.top - 0.35, depth: 0.3 + 0.035 * ((i % 4 === 1 ? 0 : 5) + s % 5), back: 'glass', rev: 'dark'});
    return {wall: 'brick', ops, extra: (a, ff) => frame(a, ff, 2.95)};

    function frameOutside(a: Acc, ff: Face, pitch: number, a0: number, a1: number) {
      bar(a, 'stone', ff, 0, a0 - 0.1, bl.base, bl.base + 0.45, 0, 0.32);
      bar(a, 'stone', ff, a1 + 0.1, ff.L, bl.base, bl.base + 0.45, 0, 0.32);
      const {n: m, p: q} = bays(pitch);
      for (let i = 0; i <= m; i++) { const t = Math.min(ff.L - 0.25, Math.max(0.25, i * q)); if (t + 0.25 < a0 - 0.1 || t - 0.25 > a1 + 0.1) bar(a, 'stone', ff, t - 0.25, t + 0.25, bl.base + 0.455, bl.top - 0.005, 0, 0.22); }
    }
  }
  /** The ground-floor signs on Postjesweg (w03-180): red OBA at the left bay, gold NEW WEST over the residential entrance. */
  function lettering(f: Face) {
    const yaw = Math.atan2(f.n[0], f.n[1]);
    const oba = raisedLettering({text: 'OBA', heightM: 0.32, maxWidthM: 1.2, depthM: 0.05});
    const p = f.P(f.L * 0.08, 4.0, 0.03);
    b.add(oba.geometry, 'red', p[0], p[1], p[2], yaw);
    const nw = raisedLettering({text: 'NEW WEST', heightM: 0.32, maxWidthM: 3.4, depthM: 0.05});
    const q = f.P(f.L * 0.64, 4.0, 0.03);
    b.add(nw.geometry, 'gold', q[0], q[1], q[2], yaw);
  }
}
function inside(p: V, ring: V[]) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], q = ring[j];
    if ((a[1] > p[1]) !== (q[1] > p[1]) && p[0] < (q[0] - a[0]) * (p[1] - a[1]) / (q[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
