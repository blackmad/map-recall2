/**
 * One hand-drawn roof over a 3DBAG block shell in place of its LoD2.2 roof shards (lane blocks-epen-diamant-20261206).
 *
 * The shards of a long block (one or more per pand, each at its own 3DBAG height, with step walls between them) read from
 * above as notched grey slabs. `mansardShell` replaces them with one roof at one eaves height:
 *  - every roof surface at or above `eaves - keepBelow` goes; lower ones (a low annex, a gateway) stay as they are;
 *  - every wall corner at or above `eaves - keepBelow` moves to `eaves` (a wall left with no height goes), so the walls stop
 *    in one line round the block;
 *  - over the plan of the removed roofs (their union; slivers and holes under `minHole` m² closed) it draws a mansard: a slope
 *    from the eaves on every outline edge up `depth` m inward to `top`, and a flat deck inside. Edges `isSeam` says are shared
 *    with a neighbouring model take no slope: the deck runs to them and the neighbour's roof, drawn with the same heights,
 *    closes the seam (a gable there stood coplanar with the neighbour's plain seam wall: audit z-fight).
 * The roof is triangles whose corners are the plan's corners at the eaves, the deck's corners at the top, and the seam
 * points between; heights come from the distance to the nearest sloped edge, so slopes and deck share their edges exactly.
 */
import earcut from 'earcut';
import pc, {type MultiPolygon, type Polygon} from 'polygon-clipping';
import type {Surf} from './canal-front-kit';

export type MansardOpts = {
  /** eaves height (m, shell frame): the walls' common top and the foot of the slopes */
  eaves: number;
  /** deck height (m) */
  top: number;
  /** horizontal run of the slope (m) */
  depth: number;
  /** roofs with no corner above `eaves - keepBelow` stay (default 1.5) */
  keepBelow?: number;
  /** close the deck by this much (m): notches from a jogging outline fill (default 0, none) */
  smooth?: number;
  /** with `smooth`, the least slope run kept (m; default 0.8 x depth) */
  minRun?: number;
  /** plan holes smaller than this (m²) are closed (default 6) */
  minHole?: number;
  /** an outline edge shared with a neighbouring model drawn with the same roof: no slope there */
  isSeam?: (a: number[], b: number[]) => boolean;
  /**
   * Surfaces (by index into `mansardShell`'s list) that stay as 3DBAG drew them: not raised, not cut, not in the roof plan (a
   * lower wing under its own pitched roof beside the block, baanders-roosevelt-maasstraat's Maasstraat houses: eaves 12.7 m,
   * ridge 18.6 m under the block's 15.6 m mansard). The mansard slopes up from the outline it leaves. Absent: every surface.
   */
  keep?: (i: number) => boolean;
};

type P2 = [number, number];
const area = (r: P2[]) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
/** the roof outline's longest edge piece (m) */
const STEP = 2.0;
function densify(r: P2[], step: number): P2[] {
  const out: P2[] = [];
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  });
  return out;
}
/** to the millimetre: polygon-clipping loses segments on 3DBAG coordinates a few ulps apart */
const mm = (v: number) => Math.round(v * 1000) / 1000;
const snapRing = (r: P2[]): P2[] => r.map(p => [mm(p[0]), mm(p[1])] as P2).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
const open = (r: P2[]): P2[] => (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r.slice(0, -1) : r);
function segDist(p: P2, a: P2, b: P2): number {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
  const t = L2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}

const snapMp = (mp: MultiPolygon): MultiPolygon => mp.map(poly => poly.map(r => snapRing(open(r as P2[]))).filter(r => r.length >= 3)).filter(poly => poly.length && Math.abs(area(poly[0] as P2[])) > 1e-3) as MultiPolygon;
/**
 * Union of many polygons. polygon-clipping can lose a segment in one sweep over a few hundred 3DBAG pieces ("Unable to find
 * segment"); then they are added one by one, snapped to the millimetre after each, and a piece that still fails is left out
 * (a band disc or a roof sliver: the deck edge moves by at most that piece).
 */
function unionAll(polys: Polygon[]): MultiPolygon {
  if (!polys.length) return [];
  try { return snapMp(pc.union(polys[0], ...polys.slice(1))); } catch { /* one by one below */ }
  let acc: MultiPolygon = [polys[0]];
  for (const p of polys.slice(1)) { try { acc = snapMp(pc.union(acc, p)); } catch { /* left out */ } }
  return acc;
}

/** The block's roof plan: the union of the removed roofs' footprints, small holes closed. */
export function roofPlan(roofs: Surf[], minHole = 6): MultiPolygon {
  const polys: Polygon[] = roofs.map(s => [snapRing(s.rings[0].map(p => [p[0], p[2]] as P2))]).filter(p => p[0].length >= 3 && Math.abs(area(p[0])) > 1e-4);
  const u = unionAll(polys);
  return u.map(poly => [poly[0], ...poly.slice(1).filter(h => Math.abs(area(open(h as P2[]))) >= minHole)]) as MultiPolygon;
}

/** The band within `w` of the edges: a rectangle along each edge and a 16-gon at each corner. */
function bandOf(edges: [P2, P2][], w: number): Polygon[] {
  const band: Polygon[] = [];
  for (const [a, b] of edges) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-6) continue;
    const nx = -(b[1] - a[1]) / L * w, nz = (b[0] - a[0]) / L * w;
    band.push([snapRing([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]])]);
    band.push([snapRing(Array.from({length: 16}, (_, k) => [a[0] + w * Math.cos(k * Math.PI / 8), a[1] + w * Math.sin(k * Math.PI / 8)] as P2))]);
  }
  return band;
}
const edgesOf = (mp: MultiPolygon): [P2, P2][] => mp.flatMap(poly => poly.flatMap(rg => { const r = open(rg as P2[]); return r.map((a, i) => [a, r[(i + 1) % r.length]] as [P2, P2]); }));

/** The mansard over `plan`: roof triangles, as shell surfaces. */
export function mansardRoof(plan: MultiPolygon, o: MansardOpts): Surf[] {
  const sloped: [P2, P2][] = [];
  for (const poly of plan) for (const ring of poly) {
    const r = open(ring as P2[]);
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (!o.isSeam?.([a[0], 0, a[1]], [b[0], 0, b[1]])) sloped.push([a, b]); }
  }
  const d = o.depth;
  let deck = snapMp(sloped.length ? pc.difference(plan, unionAll(bandOf(sloped, d))) : plan);
  // the deck closed by `smooth` m (dilated, then eroded): the notches a jogging outline (stair towers, set-back bays) cuts
  // into it fill, so its edge runs straight and the slope widens across the jog; it stays `minRun` m inside a sloped edge
  const r = o.smooth ?? 0;
  if (r > 0 && deck.length) {
    const grown = unionAll([...deck, ...bandOf(edgesOf(deck), r)]);
    const closed = snapMp(pc.difference(grown, unionAll(bandOf(edgesOf(grown), r))));
    const inner = sloped.length ? snapMp(pc.difference(plan, unionAll(bandOf(sloped, Math.min(d, o.minRun ?? 0.8 * d))))) : plan;
    deck = snapMp(pc.intersection(closed, inner));
  }
  const slope = pc.difference(plan, deck);
  const onDeck = new Set(deck.flatMap(poly => poly.flatMap(rg => densify(open(rg as P2[]), STEP).map(p => `${p[0].toFixed(3)},${p[1].toFixed(3)}`))));
  const h = (p: P2) => {
    if (onDeck.has(`${p[0].toFixed(3)},${p[1].toFixed(3)}`)) return o.top;
    let m = Infinity; for (const [a, b] of sloped) m = Math.min(m, segDist(p, a, b));
    return o.eaves + (o.top - o.eaves) * Math.min(1, m / d);
  };
  const out: Surf[] = [];
  const tri = (mp: MultiPolygon, flat?: number) => {
    for (const poly of mp) {
      // long edges split every STEP m: earcut then fans short triangles across the slope, not 30 m slivers that each take
      // their own plane round a curved front (streaks); the same split on both sides of the deck edge
      const rings = poly.map(r => densify(open(r as P2[]), STEP));
      const flatPts = rings.flat(), holes: number[] = [];
      let n = 0;
      rings.forEach((r, i) => { if (i) holes.push(n); n += r.length; });
      const idx = earcut(flatPts.flat(), holes, 2);
      for (let k = 0; k < idx.length; k += 3) {
        const t = [idx[k], idx[k + 1], idx[k + 2]].map(j => { const p = flatPts[j]; return [p[0], flat ?? h(p), p[1]]; });
        // a triangle flat in plan (three corners along one seam) would stand on end, in the seam
        if (Math.abs(area(t.map(p => [p[0], p[2]] as P2))) < 1e-4) continue;
        out.push({type: 'RoofSurface', rings: [t]});
      }
    }
  };
  tri(deck, o.top);
  tri(slope);
  return out;
}

/**
 * The shell with its upper roof shards replaced by one mansard (see the file comment). `pandOf` is carried along (the new
 * roof takes pand -1, the shell's own seam snap leaves them be); returns the new surfaces and their pands.
 */
export function mansardShell(surfaces: Surf[], pandOf: number[], o: MansardOpts): {surfaces: Surf[]; pands: number[]} {
  const cut = o.eaves - (o.keepBelow ?? 1.5);
  const isUpper = (s: Surf, i: number) => s.type === 'RoofSurface' && !o.keep?.(i) && s.rings[0].some(p => p[1] >= cut);
  const out: Surf[] = [], pands: number[] = [];
  surfaces.forEach((s, i) => {
    if (isUpper(s, i)) return;
    if (o.keep?.(i)) { out.push(s); pands.push(pandOf[i]); return; }
    if (s.type === 'WallSurface') {
      const r: number[][] = [];
      for (const p of s.rings[0]) {
        const q = [p[0], p[1] >= cut ? o.eaves : p[1], p[2]], last = r[r.length - 1];
        if (!last || Math.hypot(last[0] - q[0], last[1] - q[1], last[2] - q[2]) > 1e-6) r.push(q);
      }
      while (r.length > 1 && Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1], r[0][2] - r[r.length - 1][2]) < 1e-6) r.pop();
      const ys = r.map(p => p[1]);
      if (r.length < 3 || Math.max(...ys) - Math.min(...ys) < 0.05) return;
      out.push({...s, rings: [r]});
    } else out.push(s);
    pands.push(pandOf[i]);
  });
  const roof = mansardRoof(roofPlan(surfaces.filter((s, i) => isUpper(s, i)), o.minHole), o);
  return {surfaces: [...out, ...roof], pands: [...pands, ...roof.map(() => -1)]};
}
