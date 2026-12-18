import type {BuildingTools} from './cultural-builders';
import {Acc, ccw, inside, roof, type C} from './tier-kit';
import type {Frame} from './nearbar-kit';
import {edgeNormal, type PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';
import {holedWall, type HoledOpening} from '../../src/canalRecall/landmarks/holedWall';
import pc, {type Polygon} from 'polygon-clipping';

/**
 * Block massing with cut openings (lane big-zuid-west-20261206: Rechtbank Amsterdam, NoMA House, Leonardo Hotel Rembrandtpark).
 *
 * Why: large modern blocks are a handful of prisms that abut (a 47 m bar on a 36 m wing on a 10 m podium), and every wall
 * carries a grid of openings cut into it with a real reveal (holedWall.ts). The kit had the cut wall (holedWall), the
 * per-builder face mappers (copied into each builder, e.g. belastingdienst-amsterdam-builder.ts) and wallRunOpenings' culling
 * against other building parts, but nothing that takes a set of abutting blocks, lays a facade on every edge of every block
 * and drops the openings that another block covers. Without that a builder either hand-lists which wall segments are exposed
 * at which heights, or glazes walls that stand inside a neighbouring block (buried glass).
 *
 * Pieces:
 *  - `faceOf(a, b)`: a wall face on the plan edge a -> b of a counter-clockwise ring, t from the viewer's left end, y up,
 *    o outward (the belastingdienst convention).
 *  - `cutWall`: holedWall on a face, emitting face/reveal/back quads in their colours.
 *  - `gridOpenings`: one rectangular opening per bay per row, the bays an equal division of the face (whole number of bays,
 *    so a face never ends in a sliver), optional end margin.
 *  - `coveredBy`: whether another block's volume stands in front of (or on) an opening; used to cull openings.
 *  - `buildBlocks`: walls (with culled openings), flat roofs and optional copings for a list of blocks.
 * Pure geometry on top of tier-kit's Acc; nothing here changes any existing builder.
 */
export type V3 = [number, number, number];
export type Op = HoledOpening & {back?: C | null; rev?: C};
/** A wall face on the ring edge a->b, seen from outside: t from the viewer's left end (b) to the right end (a). */
export type Face = {L: number; a: PlanPoint; b: PlanPoint; n: PlanPoint; u: PlanPoint; P: (t: number, y: number, o: number) => V3};
/** The face as a nearbar-kit Frame (origin at t = 0, tangent along t), for tier-kit lettering. */
export const frameOfFace = (f: Face): Frame => ({origin: [f.b[0], f.b[1]], tangent: [f.u[0], f.u[1]], n: [f.n[0], f.n[1]]});

export function faceOf(a: PlanPoint, b: PlanPoint): Face {
  const L = Math.hypot(a[0] - b[0], a[1] - b[1]), u: PlanPoint = [(a[0] - b[0]) / L, (a[1] - b[1]) / L], n = edgeNormal(a, b);
  return {L, a, b, n, u, P: (t, y, o) => [b[0] + u[0] * t + n[0] * o, y, b[1] + u[1] * t + n[1] * o]};
}
export function quad(acc: Acc, c: C, p: V3, q: V3, r: V3, s: V3) { acc.tri(c, p, q, r); acc.tri(c, p, r, s); }
/** Rectangle on the face plane (or `o` metres out of it), facing out. */
export function rect(acc: Acc, c: C, f: Face, t0: number, t1: number, y0: number, y1: number, o = 0) {
  quad(acc, c, f.P(t0, y0, o), f.P(t1, y0, o), f.P(t1, y1, o), f.P(t0, y1, o));
}
/** A bar standing out of the face from o0 to o1: front, top, bottom and both ends (back on the wall, not drawn). */
export function bar(acc: Acc, c: C, f: Face, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, faces = {top: true, bottom: true}) {
  rect(acc, c, f, t0, t1, y0, y1, o1);
  if (faces.top) quad(acc, c, f.P(t0, y1, o1), f.P(t1, y1, o1), f.P(t1, y1, o0), f.P(t0, y1, o0));
  if (faces.bottom) quad(acc, c, f.P(t0, y0, o0), f.P(t1, y0, o0), f.P(t1, y0, o1), f.P(t0, y0, o1));
  quad(acc, c, f.P(t0, y0, o0), f.P(t0, y0, o1), f.P(t0, y1, o1), f.P(t0, y1, o0));
  quad(acc, c, f.P(t1, y0, o1), f.P(t1, y0, o0), f.P(t1, y1, o0), f.P(t1, y1, o1));
}
/** The wall from y0 to y1 with its openings cut: face, reveals (in `rev` or the wall colour), recessed backs (none where back is null). */
export function cutWall(acc: Acc, f: Face, y0: number, y1: number, c: C, ops: Op[]) {
  const ok = ops.filter(o => o.t1 > o.t0 + 0.05 && o.y1 > o.y0 + 0.05);
  const w = holedWall(f.L, y0, y1, ok);
  const em = (cc: C, q: {pts: V3[]}) => { const [a, b, d, e] = q.pts.map(([t, y, o]) => f.P(t, y, o)); quad(acc, cc, a, b, d, e); };
  for (const q of w.face) em(c, q);
  w.reveals.forEach((rs, i) => rs.forEach(q => em(ok[i].rev ?? c, q)));
  w.backs.forEach((q, i) => { const bk = ok[i].back; if (bk !== null) em(bk ?? 'glass', q); });
}

export type GridSpec = {
  /** Target bay (m); the face gets round((L - 2 margin) / bay) equal bays (at least one). */
  bay: number;
  /** Solid pier left in each bay (m), centred on the bay line, so the opening is bay - pier wide. */
  pier: number;
  /** Rows as [sill, head] (m). */
  rows: [number, number][];
  depth: number;
  /** Solid end margin (m) at both ends of the face. */
  margin?: number;
  back?: C | null; rev?: C;
};
/** One opening per bay per row; bays are an equal division of the face between its margins. */
export function gridOpenings(L: number, s: GridSpec): Op[] {
  const m = s.margin ?? 0, span = L - 2 * m;
  if (!(span > s.pier + 0.2)) return [];
  const n = Math.max(1, Math.round(span / s.bay)), bay = span / n, w = bay - s.pier;
  if (!(w > 0.1)) return [];
  const out: Op[] = [];
  for (const [y0, y1] of s.rows) for (let i = 0; i < n; i++) {
    const t0 = m + i * bay + s.pier / 2;
    out.push({t0, t1: t0 + w, y0, y1, depth: s.depth, back: s.back, rev: s.rev});
  }
  return out;
}

/** `roof: false` for a block another block stands on (its top is inside that block). */
export type Block = {id: string; ring: PlanPoint[]; base: number; top: number; holes?: PlanPoint[][]; roof?: C | false};
/** Is the plan point inside the block (outer ring, not in a hole)? */
export function inBlock(bl: Block, p: PlanPoint) {
  return inside(p, bl.ring) && !(bl.holes ?? []).some(h => inside(p, h));
}
/**
 * Does any block other than `self` occupy the space just in front of the opening (sampled on a 5 x 3 grid inset 5 cm,
 * at 0.05 and 0.6 m out of the face, as wallRunOpenings' BLOCK_SAMPLES)? Such an opening would be buried glass.
 */
export function coveredBy(blocks: Block[], self: Block, f: Face, o: {t0: number; t1: number; y0: number; y1: number}) {
  for (const s of [0.05, 0.6]) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
    const t = o.t0 + 0.05 + (o.t1 - o.t0 - 0.1) * i / 4, y = o.y0 + 0.05 + (o.y1 - o.y0 - 0.1) * j / 2;
    const p = f.P(t, y, s);
    for (const bl of blocks) if (bl !== self && y >= bl.base && y < bl.top && inBlock(bl, [p[0], p[2]])) return true;
  }
  return false;
}
/** Is the whole face (base to top) inside other blocks just in front of it? Such a wall is a party wall: not drawn. */
export function faceBuried(blocks: Block[], self: Block, f: Face) {
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
    const t = 0.05 + (f.L - 0.1) * i / 6, y = self.base + 0.05 + (self.top - self.base - 0.1) * j / 3, p = f.P(t, y, 0.05);
    if (!blocks.some(bl => bl !== self && y >= bl.base && y < bl.top && inBlock(bl, [p[0], p[2]]))) return false;
  }
  return true;
}
/** Edges of a block as faces: the outer ring counter-clockwise (normals out), each hole clockwise (normals into the hole). */
export function blockFaces(bl: Block): {face: Face; hole: boolean; index: number}[] {
  const out: {face: Face; hole: boolean; index: number}[] = [];
  const add = (r: PlanPoint[], hole: boolean) => r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.05) out.push({face: faceOf(a, b), hole, index: out.length}); });
  add(ccw(bl.ring), false);
  for (const h of bl.holes ?? []) add([...ccw(h)].reverse(), true);
  return out;
}

export type FaceDesign = {wall: C; ops: Op[]; /** Draw extra parts (bands, fins, transoms) on this face after the wall; `kept` are the openings left after culling. */ extra?: (acc: Acc, f: Face, kept: Op[]) => void;
  /** Draw nothing on this face (a sliver wall a few cm from a taller block's face in the same plane, which would z-fight it). */
  skip?: boolean};
/**
 * Walls, openings (culled where another block covers them) and roofs of abutting blocks. `design` is asked once per face;
 * returning null draws a plain wall in `fallback`. Returns the number of openings culled.
 */
export function buildBlocks(b: BuildingTools, acc: Acc, blocks: Block[], design: (bl: Block, f: Face, hole: boolean) => FaceDesign | null,
  roofColour: C, fallback: C): number {
  let culled = 0;
  for (const bl of blocks) {
    for (const {face, hole} of blockFaces(bl)) {
      if (faceBuried(blocks, bl, face)) continue;
      const d = design(bl, face, hole);
      if (d?.skip) continue;
      // an opening whose foot dips into a lower neighbour is lifted clear of that neighbour's top (kept if 1 m of it is left)
      const ops = (d?.ops ?? []).map(o => {
        if (!coveredBy(blocks, bl, face, o)) return o;
        const top = Math.max(...blocks.filter(x => x !== bl && x.top < o.y1 && x.top > o.y0).map(x => x.top), -Infinity);
        const lifted = {...o, y0: top + 0.3};
        if (Number.isFinite(top) && lifted.y1 - lifted.y0 >= 1 && !coveredBy(blocks, bl, face, lifted)) return lifted;
        culled++;
        return null;
      }).filter((o): o is Op => o !== null);
      cutWall(acc, face, bl.base, bl.top, d?.wall ?? fallback, ops);
      d?.extra?.(acc, face, ops);
    }
    if (bl.roof !== false) roof(b, [[ccw(bl.ring), ...(bl.holes ?? []).map(h => ccw(h))]], bl.top, bl.roof ?? roofColour);
  }
  return culled;
}

// ---- ring tidying for 3DBAG roof-part rings (lane lowpoly-libs-b, OBA Bijlmerplein / Waterlandplein, 2026-12-17) ----
// 3DBAG LoD2.2 roof parts carry 20 cm jogs, 1 m steps and faces a degree or two apart; drawn as walls they stand as blank
// 30 m slivers and as clusters the audits cannot place. These turn such a ring into the faces a facade can be designed on.

/** Drop consecutive vertices closer than `tol` (and a closing duplicate). Accepts [x, z] or longer tuples (first two used). */
export function cleanRing(raw: number[][], tol = 0.35): PlanPoint[] {
  const r: PlanPoint[] = [];
  for (const p of raw) { const q = r[r.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) >= tol) r.push([p[0], p[1]]); }
  while (r.length > 2 && Math.hypot(r[0][0] - r.at(-1)![0], r[0][1] - r.at(-1)![1]) < tol) r.pop();
  return r;
}
/** Douglas-Peucker on a closed ring, split at its two farthest-apart vertices (both kept). */
export function simplifyRing(r: PlanPoint[], tol: number): PlanPoint[] {
  if (r.length < 4) return r;
  const dp = (pts: PlanPoint[]): PlanPoint[] => {
    if (pts.length < 3) return pts;
    const [a, c] = [pts[0], pts.at(-1)!], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1e-9;
    let best = -1, bi = 0;
    for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs((c[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (c[1] - a[1])) / L; if (d > best) { best = d; bi = i; } }
    return best > tol ? [...dp(pts.slice(0, bi + 1)).slice(0, -1), ...dp(pts.slice(bi))] : [a, c];
  };
  let i0 = 0, i1 = 0, far = -1;
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const d = Math.hypot(r[i][0] - r[j][0], r[i][1] - r[j][1]); if (d > far) { far = d; i0 = i; i1 = j; } }
  const A = dp(r.slice(i0, i1 + 1)), B = dp([...r.slice(i1), ...r.slice(0, i0 + 1)]);
  return [...A.slice(0, -1), ...B.slice(0, -1)];
}
/** Drop vertices where the ring turns less than `minTurnDeg`: two faces 3 degrees apart read as one wall plane to the audits. */
export function straightenRing(r: PlanPoint[], minTurnDeg = 5): PlanPoint[] {
  const q = [...r];
  for (let i = 0; i < q.length && q.length > 4;) {
    const a = q[(i + q.length - 1) % q.length], p = q[i], c = q[(i + 1) % q.length];
    const turn = Math.abs(Math.atan2((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]), (p[0] - a[0]) * (c[0] - p[0]) + (p[1] - a[1]) * (c[1] - p[1])));
    if (turn < minTurnDeg * Math.PI / 180) q.splice(i, 1); else i++;
  }
  return q;
}
/** Collapse edges shorter than `min` to their midpoints (never below four vertices), then `straightenRing`. */
export function mergeShortEdges(r: PlanPoint[], min: number): PlanPoint[] {
  const q = r.map(p => [p[0], p[1]] as PlanPoint);
  for (;;) {
    let bi = -1, bl = min;
    for (let i = 0; i < q.length; i++) { const a = q[i], c = q[(i + 1) % q.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < bl) { bl = l; bi = i; } }
    if (bi < 0 || q.length <= 4) return straightenRing(q);
    const a = q[bi], c = q[(bi + 1) % q.length];
    q[bi] = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    q.splice((bi + 1) % q.length, 1);
  }
}
/** A free-standing bar (a mullion, rail or panel inside a reveal): `bar` closed at its back too, so it leaves no open loop. */
export function solidBar(acc: Acc, c: C, f: Face, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
  bar(acc, c, f, t0, t1, y0, y1, o0, o1);
  quad(acc, c, f.P(t1, y0, o0), f.P(t0, y0, o0), f.P(t0, y1, o0), f.P(t1, y1, o0));
}
/** A 3DBAG LoD2.2 surface as the footprint files keep it: rings of [x, y, z] in the native frame (y up). */
export type ShellSurface = {type: string; rings: number[][][]};
export type RoofLevelOptions = {
  /** Height span of one level (m): walking the sorted roof heights, a new level starts where a height is more than this above the level's lowest. */
  span?: number;
  /** Drop level polygons smaller than this (m2). */
  minArea?: number;
  /** Drop ring vertices closer than this to the previous kept one, and vertices within 5 cm of the line through their neighbours (m). */
  simplify?: number;
  /**
   * Snap (m): a vertex of a lower level within this distance of a vertex of a higher level moves onto it, so neighbouring
   * levels whose 3DBAG outlines run a few cm to dm apart share their edge (no sliver block standing in front of a taller wall).
   */
  snap?: number;
  /**
   * Shave (m): cut off thin spikes of an outer ring, lobes whose mouth is narrower than this and whose mean width is under
   * half of it (3DBAG sometimes leaves a wedge a few dm wide along a lower neighbour's wall: its face would carry windows
   * whose backs run into the neighbour). Default 0: off.
   */
  shave?: number;
};
/** Cut thin outward lobes off a ring (see RoofLevelOptions.shave). Each lobe spans 2..4 edges between two close vertices. */
export function shaveSpikes(r: PlanPoint[], w: number): PlanPoint[] {
  if (!(w > 0)) return r;
  let ring = r.slice();
  const sign = Math.sign(ringArea(ring));
  for (let changed = true; changed && ring.length > 3;) {
    changed = false;
    const n = ring.length;
    search: for (let s = 2; s <= Math.min(4, n - 3); s++) for (let i = 0; i < n; i++) {
      const j = (i + s) % n, a = ring[i], b = ring[j];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= w) continue;
      const lobe: PlanPoint[] = [];
      for (let k = 0; k <= s; k++) lobe.push(ring[(i + k) % n]);
      const la = ringArea(lobe);
      if (Math.sign(la) !== sign) continue;
      let per = 0;
      for (let k = 0; k < lobe.length; k++) { const p = lobe[k], q = lobe[(k + 1) % lobe.length]; per += Math.hypot(q[0] - p[0], q[1] - p[1]); }
      if (2 * Math.abs(la) / per >= w / 2) continue;
      ring = ring.filter((_, k) => !(((k - i + n) % n) > 0 && ((k - i + n) % n) < s));
      changed = true;
      break search;
    }
  }
  return ring;
}
const ringArea = (r: PlanPoint[]) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
function simplifyLevelRing(r: PlanPoint[], tol: number): PlanPoint[] {
  let out = r.filter((p, i) => i === 0 || Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) >= tol);
  if (out.length > 3 && Math.hypot(out[0][0] - out.at(-1)![0], out[0][1] - out.at(-1)![1]) < tol) out.pop();
  for (let changed = true; changed && out.length > 3;) {
    changed = false;
    for (let i = 0; i < out.length && out.length > 3; i++) {
      const a = out[(i + out.length - 1) % out.length], p = out[i], c = out[(i + 1) % out.length];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const dev = L < 1e-9 ? 0 : Math.abs((c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0])) / L;
      if (dev < 0.05 || Math.hypot(p[0] - a[0], p[1] - a[1]) < tol) { out.splice(i, 1); changed = true; i--; }
    }
  }
  return out;
}
/**
 * Flat-topped blocks standing on the ground, one per roof level of a 3DBAG LoD2.2 shell (lane lowpoly-modern-20261217:
 * the Antoni van Leeuwenhoek campus, about thirty roof plateaus from 5 to 40 m over a 178-vertex plan with courtyards).
 *
 * Why: a campus of many heights drawn as one podium plus hand-placed towers either buries real walls or invents ones that are
 * not there. 3DBAG's roof surfaces partition the plan exactly, so their outlines are the blocks: each surface's height is the
 * mean of its outer ring, heights are clustered (sorted, a new level where one is more than `span` above the level's lowest, so a
 * continuous run of heights cannot chain into one level), and every level's
 * surfaces are unioned (polygon-clipping) into polygons, courtyards kept as holes. Neighbouring levels share edges exactly,
 * so buildBlocks finds the lower block's wall buried and draws the higher block's wall with its openings culled where the
 * lower block covers them. Ids are `L<level index>-<polygon index>`, level 0 the lowest.
 */
export function roofLevelBlocks(surfaces: ShellSurface[], o: RoofLevelOptions = {}): Block[] {
  const span = o.span ?? 1.0, minArea = o.minArea ?? 4, tol = o.simplify ?? 0.05;
  const roofs = surfaces.filter(s => s.type === 'RoofSurface' && s.rings[0]?.length >= 3).map(s => {
    const outer = s.rings[0];
    const plan: PlanPoint[][] = s.rings.map(r => r.map(p => [p[0], p[2]] as PlanPoint));
    return {h: outer.reduce((t, p) => t + p[1], 0) / outer.length, plan, area: Math.abs(ringArea(plan[0]))};
  }).filter(r => r.area > 1e-3).sort((a, b) => a.h - b.h);
  const levels: (typeof roofs)[] = [];
  for (const r of roofs) { const cur = levels.at(-1); if (cur && r.h - cur[0].h <= span) cur.push(r); else levels.push([r]); }
  const out: Block[] = [], snap = o.snap ?? 0, shave = o.shave ?? 0, masters: PlanPoint[] = [];
  const snapRing = (r: PlanPoint[]) => snap > 0 ? r.map(p => {
    let best: PlanPoint | null = null, bd = snap;
    for (const m of masters) { const d = Math.hypot(m[0] - p[0], m[1] - p[1]); if (d < bd) { bd = d; best = m; } }
    return best ? [best[0], best[1]] as PlanPoint : p;
  }) : r;
  const perLevel: Block[][] = [];
  // highest level first, so lower levels snap onto the walls of higher ones
  for (let li = levels.length - 1; li >= 0; li--) {
    const lv = levels[li], mine: Block[] = [];
    const top = Math.round(lv.reduce((t, r) => t + r.h * r.area, 0) / lv.reduce((t, r) => t + r.area, 0) * 20) / 20;
    const polys = lv.map(r => r.plan.map(ring => [...ring, ring[0]].map(p => [p[0], p[1]] as [number, number])));
    const merged = pc.union(polys[0] as Polygon, ...(polys.slice(1) as Polygon[]));
    let k = 0;
    for (const poly of merged) {
      const rings = poly.map(r => simplifyLevelRing(snapRing(r.slice(0, -1).map(p => [p[0], p[1]] as PlanPoint)), tol)).filter(r => r.length >= 3);
      if (shave > 0 && rings.length) rings[0] = shaveSpikes(rings[0], shave);
      if (!rings.length || Math.abs(ringArea(rings[0])) < minArea) continue;
      const holes = rings.slice(1).filter(h => Math.abs(ringArea(h)) >= minArea);
      mine.push({id: `L${li}-${k++}`, ring: rings[0], base: 0, top, ...(holes.length ? {holes} : {})});
    }
    for (const bl of mine) for (const r of [bl.ring, ...(bl.holes ?? [])]) masters.push(...r);
    perLevel[li] = mine;
  }
  for (const lv of perLevel) if (lv) out.push(...lv);
  return out;
}
