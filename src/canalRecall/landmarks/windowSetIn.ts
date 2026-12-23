/**
 * Window set-in pass (2026-12-05): sets a landmark's existing proud "sticker" glass back into its wall, without re-laying the grid.
 *
 * Why: the window-grid audit (windowGridAudit.ts, docs/reports/window-grid-audit-20261205.md) found 326 landmark models whose panes
 * are glass boxes standing ~0.10 m proud of a solid wall, with no reveal. Re-laying every builder's grid with wallRunOpenings is a
 * per-model job; this pass keeps each builder's own panes and only changes their depth.
 *
 * Builder-time, on a non-indexed material soup of the builder's own parts (never on an exported GLB). Per wall run (the audit's
 * pane-to-wall association, `attachGlassPanes`):
 *  1. sticker panes (front at or in front of `insetBelow`) are merged into openings (mullion/transom-split lights become one);
 *     frame-material components inside an opening (glazing bars) or backing it (a frame plate up to `frameSpill` larger) go with it;
 *  2. an opening is skipped when it is curtain glass (larger than the audit's pane limits), not surrounded by its wall (`ringCover`),
 *     or when rays through it (openingBlocked-style samples, BLOCK_SAMPLES) meet anything else between `blockFront` in front of the
 *     wall and the new glass back: a neighbour's wall, a surround, a slab. A back face of the wall itself inside that range is a thin
 *     wall: the depth shrinks to fit, and the opening is skipped below `minDepth`;
 *  3. glass and its bars move back along the wall normal so the glass front lies `depth` behind the wall face; the wall triangles are
 *     cut around the hole, a rectangle or the light's own convex outline when it is arched, round or canted (convex clipping, so pieces keep the triangle's plane and winding) and four reveal strips (jambs, head,
 *     sill) line the hole from the wall face to the glass, either in the wall's own material (`style: 'wall'`) or a dark frame
 *     (`style: 'dark'`).
 *
 * The soup's `positions` are mutated in place for moved vertices; removed triangles and new triangles are returned for the caller
 * to splice into its parts. A soup without sticker panes comes back unchanged (no moves, no removals, no additions).
 *
 * Coordinates: landmark frame (x east, y up, z south), metres.
 */
import earcut from 'earcut';
import polygonClipping from 'polygon-clipping';
import type {MaterialSoup} from './facadeCompare';
import {isCoverMaterial, isOpeningMaterial, isRoofMaterial} from './geometryAudit';
import {BLOCK_SAMPLES} from './wallRunOpenings';
import {attachGlassPanes, isGlassMaterial, WINDOW_GRID_OPTIONS, type AttachedPane, type Run} from './windowGridAudit';

export interface SetInOptions {
  /** Glass front behind the wall face (m). */
  depth: number;
  /** Thinner than this after fitting a thin wall: skip (m). */
  minDepth: number;
  /** Reveal strips in the wall's material, or in `darkMaterial`. */
  style: 'wall' | 'dark';
  /** Material index for `style: 'dark'` (the caller adds one to its list when missing). */
  darkMaterial?: number;
  /** Panes whose front is at or in front of this (m, relative to the wall) are stickers; deeper panes are left alone. */
  insetBelow: number;
  /** Lights of one opening split by a bar narrower than this (m) are one opening. */
  mergeGap: number;
  /** A frame component backing the glass may reach this far (m) past it and still move with it. */
  frameSpill: number;
  /** With `raised`: how much of the glass a sill or lintel standing before it may hide (m); the hole ends at it. */
  sillLap: number;
  /** Share of a ring `ringOut` (m) outside the hole that must be this run's wall. */
  ringCover: number;
  ringOut: number;
  /** Where the wall is narrower than that, an unbroken ring this wide (m) will do. */
  ringNarrow: number;
  /** Share of the hole that must be this run's wall (else the glass stands in front of something else). */
  holeCover: number;
  /** Rays look this far (m) in front of the wall face for a neighbour (BLOCK_SAMPLES' outer depth). */
  blockFront: number;
  /** A wall piece in front lapping only this band (m) along the hole's edges (a sill, a lintel) does not block it. */
  edgeBand: number;
  /** Largest opening (m); larger is curtain glass. */
  maxWidth: number;
  maxHeight: number;
  /**
   * Points (model metres) the caller wants left alone: an opening whose hole, grown by `excludeGrow`, holds one within 1.5 m of the wall
   * face is skipped as 'gate' (the builder adapter passes the openings gate's new offenders here and runs the pass again).
   */
  exclude?: V3[];
  excludeGrow: number;
  /** Openings left alone one by one: their centres, as `openingsAt` of an earlier report gave them. */
  leave?: V3[];
  /** Leave openings alone whose centre is under this height (m): a ground floor of its own, standing clear of the wall above. */
  leaveBelow?: number;
  /** Leave openings alone whose centre is over this height (m): a top storey no rider sees, on a model at its size limit. */
  leaveAbove?: number;
  /** Drop the glass faces nobody can see: the back, turned to the wall, and once the glass stands in the wall the sides lying on the reveal. For a model at its triangle limit. */
  dropHidden?: boolean;
  /** Lay a cut wall out again as one sheet with its holes, instead of clipping triangle by triangle: then no corner of one
   * piece lies on the slanted edge of another, which shows as a dotted line of pinholes once positions are rounded. */
  relay?: boolean;
  /** Raised stone and brick at a window: an arch or head stone the glass was put in front of is cut with the wall; a post or cross
   * bar in the opening goes in with the glass (left standing it stuck out: De Ateliers), or stays when it stands well before it; a
   * border round the glass goes in with it. */
  raised?: boolean;
  /**
   * The reveal strips run this far (m) past what closes them (the glass or frame front), out of sight beside it. Ending exactly on it
   * they share corners with the frame plate, which then welds to the wall: the audits read the frame as wall in front of its glass.
   */
  lap: number;
  /** Export position quantisation step (m): on axis-aligned walls the move is rounded to a multiple of it. */
  grid?: number;
}

export const SET_IN_OPTIONS: SetInOptions = {
  depth: 0.15, minDepth: 0.06, style: 'wall', insetBelow: WINDOW_GRID_OPTIONS.insetBelow, mergeGap: 0.2, frameSpill: 0.4, sillLap: 0.2,
  excludeGrow: 0.6, lap: 0.012, ringCover: 0.9, ringOut: 0.15, ringNarrow: 0.06, holeCover: 0.8, edgeBand: 0.15, blockFront: BLOCK_SAMPLES.depths[1], maxWidth: WINDOW_GRID_OPTIONS.paneMaxWidth,
  maxHeight: WINDOW_GRID_OPTIONS.paneMaxHeight,
};

export type SkipReason = 'curtain' | 'edge' | 'noWall' | 'blocked' | 'thin' | 'shape' | 'gate';

export interface SetInReport {
  /** Sticker panes considered, openings they formed, openings set in. */
  stickerPanes: number;
  openings: number;
  setIn: number;
  /** Centres of the openings set in, before the move (on the glass front). */
  openingsAt: V3[];
  skipped: Record<SkipReason, number>;
  /** Openings set in at less than the full depth (thin walls). */
  shallow: number;
  movedVertices: number;
  removedTriangles: number;
  addedTriangles: number;
  /** Per wall: how many openings it has (curtain glass and door lights left out) and the centres of those set in. */
  fronts: {openings: number; set: V3[]}[];
  /** What blocked openings: material name and where the first blocking hit lay (`front` of the wall face, `behind` it). */
  blockedBy: Record<string, number>;
}

export interface SetInResult {
  report: SetInReport;
  /** Triangles of the input soup to drop (cut wall faces). */
  removed: Set<number>;
  /** New triangles per material: xyz triplets, three vertices per triangle, outward winding. */
  added: Map<number, number[]>;
}

type V3 = [number, number, number];
type P2 = [number, number];

interface Frame { nx: number; nz: number; tx: number; tz: number }
const frameOf = (run: Run): Frame => ({nx: run.plane.nx, nz: run.plane.nz, tx: -run.plane.nz, tz: run.plane.nx});

/** Clip a convex polygon (u, y) to the half-plane a*u + b*y <= c. */
function clipHalf(poly: P2[], a: number, b: number, c: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const fp = a * p[0] + b * p[1] - c, fq = a * q[0] + b * q[1] - c;
    if (fp <= 0) out.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
const polyArea = (p: P2[]) => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; } return s / 2; };

export interface Rect { u0: number; u1: number; y0: number; y1: number }

/** A convex polygon minus axis-aligned rectangles: convex pieces covering the rest (exported for tests). */
export function subtractRects(poly: P2[], holes: Rect[], minArea = 1e-6): P2[][] {
  let pieces: P2[][] = [poly];
  for (const h of holes) {
    const next: P2[][] = [];
    for (const p of pieces) {
      const us = p.map(v => v[0]), ys = p.map(v => v[1]);
      if (Math.max(...us) <= h.u0 || Math.min(...us) >= h.u1 || Math.max(...ys) <= h.y0 || Math.min(...ys) >= h.y1) { next.push(p); continue; }
      const left = clipHalf(p, 1, 0, h.u0), right = clipHalf(p, -1, 0, -h.u1);
      const mid = clipHalf(clipHalf(p, -1, 0, -h.u0), 1, 0, h.u1);
      const below = clipHalf(mid, 0, 1, h.y0), above = clipHalf(mid, 0, -1, -h.y1);
      for (const q of [left, right, below, above]) if (q.length >= 3 && Math.abs(polyArea(q)) > minArea) next.push(q);
    }
    pieces = next;
  }
  return pieces;
}

/** Convex hull, counter-clockwise, corners closer than `eps` (m) to the line through their neighbours dropped (exported for tests). */
export function convexHull(points: P2[], eps = 0.002): P2[] {
  const ps = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: P2[]) => { const h: P2[] = []; for (const p of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 1e-9) h.pop(); h.push(p); } h.pop(); return h; };
  const hull = [...half(ps), ...half(ps.reverse())];
  for (let i = 0; i < hull.length && hull.length > 3;) {
    const a = hull[(i + hull.length - 1) % hull.length], b = hull[i], c = hull[(i + 1) % hull.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l < 1e-9 || cross(a, b, c) / l < eps) hull.splice(i, 1); else i++;
  }
  return hull;
}

/** A convex polygon minus a convex counter-clockwise hole: convex pieces covering the rest, same winding (exported for tests). */
export function subtractConvex(poly: P2[], hole: P2[], minArea = 1e-6): P2[][] {
  const out: P2[][] = [];
  let rest = poly;
  for (let i = 0; i < hole.length; i++) {
    const p = hole[i], q = hole[(i + 1) % hole.length], a = q[1] - p[1], b = p[0] - q[0], c = a * p[0] + b * p[1]; // outside: a*u + b*y > c
    const off = clipHalf(rest, -a, -b, -c);
    rest = clipHalf(rest, a, b, c);
    if (rest.length < 3 || Math.abs(polyArea(rest)) <= minArea) return [poly]; // clear of the hole: whole
    if (off.length >= 3 && Math.abs(polyArea(off)) > minArea) out.push(off);
  }
  return out;
}

/** Segment p + t*dir (t in [0, 1]) against triangle a b c: t, or undefined. */
function segTri(p: V3, dir: V3, a: V3, b: V3, c: V3): number | undefined {
  const e1: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const h: V3 = [dir[1] * e2[2] - dir[2] * e2[1], dir[2] * e2[0] - dir[0] * e2[2], dir[0] * e2[1] - dir[1] * e2[0]];
  const det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
  if (Math.abs(det) < 1e-12) return undefined;
  const f = 1 / det, s: V3 = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const u = f * (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]);
  if (u < 0 || u > 1) return undefined;
  const q: V3 = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
  const v = f * (dir[0] * q[0] + dir[1] * q[1] + dir[2] * q[2]);
  if (v < 0 || u + v > 1) return undefined;
  const t = f * (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]);
  return t >= 0 && t <= 1 ? t : undefined;
}

/** Area of a convex polygon clipped to a rectangle (exported for tests). */
export function overlapArea(poly: P2[], r: Rect): number {
  let p = clipHalf(poly, 1, 0, r.u1);
  p = clipHalf(p, -1, 0, -r.u0);
  p = clipHalf(p, 0, 1, r.y1);
  p = clipHalf(p, 0, -1, -r.y0);
  return p.length >= 3 ? Math.abs(polyArea(p)) : 0;
}

/** What an opening removes from a triangle: everything inside its outline (half-planes a*u + b*y <= c in the frame of its run), between `back` and `front` along the normal when those are given. */
interface Cut { f: Frame; sides: [number, number, number][]; hole?: P2[]; back?: number; front?: number }
const rectSides = (r: Rect): Cut['sides'] => [[-1, 0, -r.u0], [1, 0, r.u1], [0, -1, -r.y0], [0, 1, r.y1]];
const outlineSides = (h: P2[]): Cut['sides'] => h.map((p, i) => { const q = h[(i + 1) % h.length], a = q[1] - p[1], b = p[0] - q[0]; return [a, b, a * p[0] + b * p[1]]; });
const area3 = (p: V3[]) => { let x = 0, y = 0, z = 0; for (let i = 1; i + 1 < p.length; i++) { const u = [0, 1, 2].map(k => p[i][k] - p[0][k]), v = [0, 1, 2].map(k => p[i + 1][k] - p[0][k]); x += u[1] * v[2] - u[2] * v[1]; y += u[2] * v[0] - u[0] * v[2]; z += u[0] * v[1] - u[1] * v[0]; } return Math.hypot(x, y, z) / 2; };
const cross2 = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const area2 = (p: P2[]) => p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const inside2 = (p: P2, loop: P2[]) => { let odd = false; loop.forEach((a, i) => { const b = loop[(i + 1) % loop.length]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1])) odd = !odd; }); return odd; };
const distToEdge = (p: P2, a: P2, b: P2) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
/** Two loops whose edges cross, or come closer than `gap`. */
const loopsMeet = (p: P2[], q: P2[], gap: number) => p.some((a, i) => {
  const b = p[(i + 1) % p.length];
  return q.some((c, j) => {
    const d = q[(j + 1) % q.length];
    if (cross2(a, b, c) * cross2(a, b, d) < 0 && cross2(c, d, a) * cross2(c, d, b) < 0) return true;
    return Math.min(distToEdge(a, c, d), distToEdge(b, c, d), distToEdge(c, a, b), distToEdge(d, a, b)) < gap;
  });
});
/**
 * `relay`: the cut triangles of one flat wall as one sheet. Triangles in one plane and material that share edges give an outline; the
 * holes go into it whole. A wall it cannot say that way (an outline that is not a clean set of loops, or an area that does not add up) is left for the clipping, triangle by triangle.
 */
function relayWalls(drillHoles: ReadonlyMap<number, Cut[]>, triV: (t: number) => V3[], material: (t: number) => number) {
  const done = new Set<number>(), sheets: {material: number; corners: V3[]}[] = [], GAP = 1e-3;
  const at = (p: V3) => p.map(c => Math.round(c * 1e5)).join(','), planes = new Map<string, {n: V3; tris: number[]}>();
  for (const [t, cuts] of drillHoles) {
    if (cuts.some(c => !c.hole || c.back !== undefined || c.front !== undefined)) continue;
    const [a, b, c] = triV(t), p = [0, 1, 2].map(k => b[k] - a[k]), q = [0, 1, 2].map(k => c[k] - a[k]);
    const n: V3 = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n);
    if (l < 1e-9) continue;
    for (let k = 0; k < 3; k++) n[k] /= l;
    const key = [material(t), ...n.map(v => Math.round(v * 1e3) + 0), Math.round((n[0] * a[0] + n[1] * a[1] + n[2] * a[2]) * 1e3)].join('|');
    const g = planes.get(key) ?? {n, tris: []};
    g.tris.push(t); planes.set(key, g);
  }
  for (const {n, tris} of planes.values()) {
    // connected by whole shared edges
    const byEdge = new Map<string, number[]>(), left = new Set(tris);
    for (const t of tris) triV(t).forEach((p, i, v) => { const k = [at(p), at(v[(i + 1) % 3])].sort().join('/'); byEdge.set(k, [...byEdge.get(k) ?? [], t]); });
    for (const first of tris) {
      if (!left.delete(first)) continue;
      const group = [first];
      for (let i = 0; i < group.length; i++) triV(group[i]).forEach((p, j, v) => { for (const t of byEdge.get([at(p), at(v[(j + 1) % 3])].sort().join('/')) ?? []) if (left.delete(t)) group.push(t); });
      const sheet = relaySheet(group.map(triV), n, [...new Set(group.flatMap(t => drillHoles.get(t)!))]);
      if (!sheet) continue;
      sheets.push({material: material(first), corners: sheet});
      for (const t of group) done.add(t);
    }
  }
  return {done, sheets};

  function relaySheet(group: V3[][], n: V3, cuts: Cut[]): V3[] | undefined {
    const next = new Map<string, {p: V3; q: V3}>(), open = new Map<string, {p: V3; q: V3}>();
    for (const v of group) for (let i = 0; i < 3; i++) {
      const p = v[i], q = v[(i + 1) % 3], back = `${at(q)}/${at(p)}`, key = `${at(p)}/${at(q)}`;
      if (open.delete(back)) continue;
      if (open.has(key)) return undefined; // the same edge twice the same way: triangles lie over each other
      open.set(key, {p, q});
    }
    for (const e of open.values()) { if (next.has(at(e.p))) return undefined; next.set(at(e.p), e); }
    const loops: V3[][] = [];
    while (next.size) {
      const [start] = next.keys(), loop: V3[] = [];
      for (let k = start; ;) { const e = next.get(k); if (!e) return undefined; next.delete(k); loop.push(e.p); k = at(e.q); if (k === start) break; }
      loops.push(loop);
    }
    // the sheet's own axes: e1 level, e2 up along it; the loops run counter-clockwise round it
    const h = Math.hypot(n[0], n[2]), e1: V3 = [n[2] / h, 0, -n[0] / h], e2: V3 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
    if (h < 0.1) return undefined;
    const flat = (p: V3): P2 => [p[0] * e1[0] + p[2] * e1[2], p[0] * e2[0] + p[1] * e2[1] + p[2] * e2[2]];
    const d0 = n[0] * group[0][0][0] + n[1] * group[0][0][1] + n[2] * group[0][0][2];
    const outer = loops.filter(l => area2(l.map(flat)) > 0), voids = loops.filter(l => area2(l.map(flat)) <= 0);
    if (outer.length !== 1) return undefined;
    const holes = cuts.map(({f, hole}) => hole!.map(([uu, yy]): V3 => {
      const sv = (d0 - n[0] * f.tx * uu - n[1] * yy - n[2] * f.tz * uu) / (n[0] * f.nx + n[2] * f.nz);
      return [f.tx * uu + f.nx * sv, yy, f.tz * uu + f.nz * sv];
    }));
    const outer2 = outer[0].map(flat), voids2 = voids.map(l => l.map(flat)), holes2 = holes.map(l => l.map(flat));
    const clean = holes2.every((l, i) => l.every(p => inside2(p, outer2)) && !loopsMeet(l, outer2, GAP)
      && [...voids2, ...holes2.slice(0, i)].every(v => !loopsMeet(l, v, GAP) && !inside2(l[0], v) && !inside2(v[0], l)));
    if (clean) return lay([outer[0], ...voids, ...holes]);
    // a hole over the edge of the wall, or two that touch: what is left, by polygon difference, corners put back where they came from
    const known = new Map([outer[0], ...voids, ...holes].flat().map(p => [flat(p).map(c => Math.round(c * 1e4)).join(','), p]));
    const lift = ([x, y]: P2): V3 => known.get([x, y].map(c => Math.round(c * 1e4)).join(',')) ?? [e1[0] * x + e2[0] * y + n[0] * d0, e2[1] * y + n[1] * d0, e1[2] * x + e2[2] * y + n[2] * d0];
    let rest: P2[][][];
    try { rest = polygonClipping.difference([outer2, ...voids2], ...holes2.map(l => [l])) as P2[][][]; } catch { return undefined; }
    const out: V3[] = [];
    for (const rings of rest) {
      const laid = lay(rings.map(r => r.slice(0, -1).map(lift)));
      if (!laid) return undefined;
      out.push(...laid);
    }
    return out;

    /** One outline with its holes as triangles. */
    function lay(loops: V3[][]): V3[] | undefined {
      const corners = loops.flat(), pts = loops.map(l => l.map(flat)), starts: number[] = [];
      pts.slice(0, -1).reduce((at0, l) => { starts.push(at0 + l.length); return at0 + l.length; }, 0);
      const idx = earcut(pts.flat(2), starts), flatAll = pts.flat(), out: V3[] = [];
      let got = 0;
      for (let i = 0; i < idx.length; i += 3) {
        const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]], ar = cross2(flatAll[a], flatAll[b], flatAll[c]) / 2;
        got += Math.abs(ar);
        if (Math.abs(ar) < 1e-8) continue;
        out.push(corners[a], ...(ar > 0 ? [corners[b], corners[c]] : [corners[c], corners[b]]));
      }
      const want = Math.abs(area2(pts[0])) - pts.slice(1).reduce((t, l) => t + Math.abs(area2(l)), 0);
      return Math.abs(got - want) < 1e-4 * Math.max(1, want) ? out : undefined;
    }
  }
}
/** A planar convex polygon minus a cut: convex pieces in the polygon's own plane and winding. Clear of the cut it comes back whole. */
function subtractCut(poly: V3[], cut: Cut, minArea = 1e-6): V3[][] {
  const {f} = cut, out: V3[][] = [];
  const along = ([a, b, c]: [number, number, number]) => (p: V3) => a * (f.tx * p[0] + f.tz * p[2]) + b * p[1] - c;
  const sides = cut.sides.map(along), depth = (p: V3) => f.nx * p[0] + f.nz * p[2];
  if (cut.back !== undefined) sides.push(p => cut.back! - depth(p));
  if (cut.front !== undefined) sides.push(p => depth(p) - cut.front!);
  const clip = (ps: V3[], g: (p: V3) => number, sign: number): V3[] => {
    const kept: V3[] = [];
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i], q = ps[(i + 1) % ps.length], gp = g(p) * sign, gq = g(q) * sign;
      if (gp <= 0) kept.push(p);
      if ((gp < 0 && gq > 0) || (gp > 0 && gq < 0)) { const t = gp / (gp - gq); kept.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); }
    }
    return kept;
  };
  let rest = poly;
  for (const g of sides) {
    const off = clip(rest, g, -1);
    rest = clip(rest, g, 1);
    if (rest.length < 3 || area3(rest) <= minArea) return [poly];
    if (off.length >= 3 && area3(off) > minArea) out.push(off);
  }
  return out;
}

interface Comp { tris: number[]; verts: number[]; min: V3; max: V3; mat: number }

export function setInWindows(soup: MaterialSoup, options: Partial<SetInOptions> = {}): SetInResult {
  const o = {...SET_IN_OPTIONS, ...options};
  const P = soup.positions, I = soup.indices, nTri = I.length / 3;
  const report: SetInReport = {stickerPanes: 0, openings: 0, setIn: 0, openingsAt: [], skipped: {curtain: 0, edge: 0, noWall: 0, blocked: 0, thin: 0, shape: 0, gate: 0}, shallow: 0, movedVertices: 0, removedTriangles: 0, addedTriangles: 0, fronts: [], blockedBy: {}};
  const removed = new Set<number>(), added = new Map<number, number[]>();
  const vtx = (i: number): V3 => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  const triV = (t: number): [V3, V3, V3] => [vtx(I[t * 3]), vtx(I[t * 3 + 1]), vtx(I[t * 3 + 2])];

  const {panes} = attachGlassPanes(soup);
  const stickers = panes.filter(p => p.reveal >= o.insetBelow);
  report.stickerPanes = stickers.length;
  if (!stickers.length) return {report, removed, added};

  const lit = soup.materials.map(m => !m.unlit);
  const glassMat = soup.materials.map(isGlassMaterial);
  const frameMat = soup.materials.map(m => !m.unlit && !isGlassMaterial(m) && (isOpeningMaterial(m) || isCoverMaterial(m)));
  const wallMat = soup.materials.map(m => !isOpeningMaterial(m) && !isRoofMaterial(m) && !isCoverMaterial(m) && !m.unlit && !isGlassMaterial(m));

  // non-glass components (welded), with their 3D boxes: bars, frames, surrounds, sills, walls
  const parent = new Map<string, string>();
  const find = (a: string): string => { let r = a; while (parent.get(r) !== r) r = parent.get(r)!; let x = a; while (parent.get(x) !== r) { const n = parent.get(x)!; parent.set(x, r); x = n; } return r; };
  // `raised`: pieces of one material; a white frame and the stone round it share corners but one goes in and the other is drilled (Herengracht 475)
  const key = (v: number, t: number) => `${o.raised ? soup.triMaterial[t] : ''}|${Math.round(P[v * 3] * 500)},${Math.round(P[v * 3 + 1] * 500)},${Math.round(P[v * 3 + 2] * 500)}`;
  for (let t = 0; t < nTri; t++) {
    if (glassMat[soup.triMaterial[t]]) continue;
    const ks = [key(I[t * 3], t), key(I[t * 3 + 1], t), key(I[t * 3 + 2], t)];
    for (const k of ks) if (!parent.has(k)) parent.set(k, k);
    const r = find(ks[0]);
    parent.set(find(ks[1]), r); parent.set(find(ks[2]), find(r));
  }
  const compOf = new Int32Array(nTri).fill(-1);
  const compMap = new Map<string, Comp>(), comps: Comp[] = [];
  for (let t = 0; t < nTri; t++) {
    if (glassMat[soup.triMaterial[t]]) continue;
    const r = find(key(I[t * 3], t));
    let c = compMap.get(r);
    if (!c) { c = {tris: [], verts: [], min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], mat: soup.triMaterial[t]}; compMap.set(r, c); comps.push(c); }
    c.tris.push(t);
    for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; c.verts.push(v); for (let a = 0; a < 3; a++) { c.min[a] = Math.min(c.min[a], P[v * 3 + a]); c.max[a] = Math.max(c.max[a], P[v * 3 + a]); } }
  }
  comps.forEach((c, i) => { for (const t of c.tris) compOf[t] = i; });

  // triangle grid on (x, z)
  const CELL = 1;
  const grid = new Map<string, number[]>();
  const big: number[] = [];
  for (let t = 0; t < nTri; t++) {
    const [a, b, c] = triV(t);
    const x0 = Math.floor(Math.min(a[0], b[0], c[0]) / CELL), x1 = Math.floor(Math.max(a[0], b[0], c[0]) / CELL);
    const z0 = Math.floor(Math.min(a[2], b[2], c[2]) / CELL), z1 = Math.floor(Math.max(a[2], b[2], c[2]) / CELL);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 4096) { big.push(t); continue; }
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = `${i},${j}`; const l = grid.get(k) ?? []; l.push(t); grid.set(k, l); }
  }
  const trisIn = (pts: V3[]): Set<number> => {
    const out = new Set<number>(big);
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[2]);
    const x0 = Math.floor(Math.min(...xs) / CELL), x1 = Math.floor(Math.max(...xs) / CELL), z0 = Math.floor(Math.min(...zs) / CELL), z1 = Math.floor(Math.max(...zs) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) for (const t of grid.get(`${i},${j}`) ?? []) out.add(t);
    return out;
  };
  const triNormal = (t: number): V3 => {
    const [a, b, c] = triV(t);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const n: V3 = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n) || 1;
    return [n[0] / l, n[1] / l, n[2] / l];
  };
  const runAt = (r: Run, u: number, y: number) => {
    const c = WINDOW_GRID_OPTIONS.cell, i = Math.floor((u - r.u0) / c), j = Math.floor((y - r.y0) / c);
    return i >= 0 && j >= 0 && i < r.nu && j < r.ny && r.cov[j * r.nu + i] === 1;
  };

  /** Does a ray from behind a wall's back face, on into the building, meet any of the model (it is a closed mass)? */
  const ENCLOSED_REACH = 60;
  const enclosedBehind = (hole: Rect, f: Frame, sStart: number, skip: Set<number>): boolean => {
    const uu = (hole.u0 + hole.u1) / 2, yy = (hole.y0 + hole.y1) / 2;
    const p0: V3 = [f.tx * uu + f.nx * sStart, yy, f.tz * uu + f.nz * sStart], dir: V3 = [-f.nx * ENCLOSED_REACH, 0, -f.nz * ENCLOSED_REACH];
    for (const t of trisIn([p0, [p0[0] + dir[0], yy, p0[2] + dir[2]]])) {
      if (skip.has(t)) continue;
      const [a, b, c] = triV(t);
      if (segTri(p0, dir, a, b, c) !== undefined) return true;
    }
    return false;
  };

  const byRun = new Map<Run, AttachedPane[]>();
  for (const p of stickers) { const l = byRun.get(p.run) ?? []; l.push(p); byRun.set(p.run, l); }
  const claimedComp = new Set<number>();
  const drillHoles = new Map<number, Cut[]>();
  const moves: {verts: number[]; nx: number; nz: number; shift: number}[] = [];
  const strips: {f: Frame; rect: Rect; top: number; ends: [number, number, number, number]; material: number; /** Foot and head of the frame, where the hole runs a few cm past them to a stone. */ short?: [number | undefined, number | undefined]; /** Where a sill's top, a lintel's underside or a post's side already lines the hole: that strip starts behind it. */ from?: [number, number, number, number]; outline?: P2[]; steps: {s: number; material: number; shape: P2[]}[]; ring?: {glass: Rect | P2[]; s: number; material: number}}[] = [];
  const movedV = new Set<number>();

  for (const [run, list] of byRun) {
    const already = report.setIn, curtains = report.skipped.curtain, doors = report.blockedBy.door ?? 0;
    const f = frameOf(run);
    const s = (p: V3) => f.nx * p[0] + f.nz * p[2], u = (p: V3) => f.tx * p[0] + f.tz * p[2];
    // merge lights into openings
    let ops = list.map(p => ({panes: [p], u0: p.u0, u1: p.u1, y0: p.y0, y1: p.y1}));
    for (let merged = true; merged;) {
      merged = false;
      outer: for (let i = 0; i < ops.length; i++) for (let j = i + 1; j < ops.length; j++) {
        const p = ops[i], q = ops[j];
        const uGap = Math.max(p.u0, q.u0) - Math.min(p.u1, q.u1), yGap = Math.max(p.y0, q.y0) - Math.min(p.y1, q.y1);
        const yOver = -yGap / Math.min(p.y1 - p.y0, q.y1 - q.y0), uOver = -uGap / Math.min(p.u1 - p.u0, q.u1 - q.u0);
        if ((uGap < o.mergeGap && yOver > 0.5) || (yGap < o.mergeGap && uOver > 0.5)) {
          ops[i] = {panes: [...p.panes, ...q.panes], u0: Math.min(p.u0, q.u0), u1: Math.max(p.u1, q.u1), y0: Math.min(p.y0, q.y0), y1: Math.max(p.y1, q.y1)};
          ops.splice(j, 1); merged = true; break outer;
        }
      }
    }
    ops = ops.sort((a, b) => a.u0 - b.u0 || a.y0 - b.y0);
    // a light over or beside a window that already has its hole (the round head over a sash): that hole is no edge of the wall
    const insets = panes.filter(p => p.run === run && p.reveal < o.insetBelow);
    const besideInset = (uu: number, yy: number) => insets.some(p => uu > p.u0 - o.ringOut && uu < p.u1 + o.ringOut && yy > p.y0 - o.ringOut && yy < p.y1 + o.ringOut);
    const wallFrontAt = (r: Rect) => {
      let w = -Infinity;
      for (const t of run.tris) { const vs = triV(t), us = vs.map(u), ys = vs.map(v => v[1]); if (Math.max(...us) <= r.u0 || Math.min(...us) >= r.u1 || Math.max(...ys) <= r.y0 || Math.min(...ys) >= r.y1) continue; for (const v of vs) w = Math.max(w, s(v)); }
      return w;
    };
    const block = (why: string) => { report.skipped.blocked++; report.blockedBy[why] = (report.blockedBy[why] ?? 0) + 1; };
    for (const op of ops) {
      report.openings++;
      const glassVerts = op.panes.flatMap(p => p.verts), glassTris = new Set(op.panes.flatMap(p => p.tris));
      if (o.dropHidden) for (const t of glassTris) { const n = triNormal(t); if (n[0] * f.nx + n[2] * f.nz < -0.99) removed.add(t); }
      let gFront = -Infinity, gBack = Infinity;
      for (const v of glassVerts) { const sv = s(vtx(v)); gFront = Math.max(gFront, sv); gBack = Math.min(gBack, sv); }
      const rect: Rect = {u0: op.u0, u1: op.u1, y0: op.y0, y1: op.y1};
      const wallFront = wallFrontAt(rect);
      if (wallFront === -Infinity) { report.skipped.noWall++; continue; }
      // components near the opening: bars inside it and frames backing it move with the glass
      const box3 = (r: Rect, s0: number, s1: number): V3[] => { const pts: V3[] = []; for (const uu of [r.u0, r.u1]) for (const sv of [s0, s1]) pts.push([f.tx * uu + f.nx * sv, 0, f.tz * uu + f.nz * sv]); return pts; };
      const near = trisIn(box3({u0: rect.u0 - o.frameSpill, u1: rect.u1 + o.frameSpill, y0: 0, y1: 0}, wallFront - 1, Math.max(gFront, wallFront) + o.blockFront));
      const nearComps = new Set<number>();
      for (const t of near) if (compOf[t] >= 0 && lit[soup.triMaterial[t]]) nearComps.add(compOf[t]);
      const ext = new Map<number, {a0: number; a1: number; b0: number; b1: number; f0: number; f1: number}>();
      const extOf = (ci: number) => {
        let e = ext.get(ci);
        if (!e) { e = {a0: Infinity, a1: -Infinity, b0: Infinity, b1: -Infinity, f0: Infinity, f1: -Infinity}; for (const v of comps[ci].verts) { const p = vtx(v), uv = u(p), sv = s(p); e.a0 = Math.min(e.a0, uv); e.a1 = Math.max(e.a1, uv); e.b0 = Math.min(e.b0, p[1]); e.b1 = Math.max(e.b1, p[1]); e.f0 = Math.min(e.f0, sv); e.f1 = Math.max(e.f1, sv); } ext.set(ci, e); }
        return e;
      };
      const mine: number[] = [], backs: number[] = [];
      // how deep a bar may be: from the glass out at most 0.35 m, or let into the wall as far as it likes with its face at the glass
      const barDepth = (e: {f0: number; f1: number}, mat: number) => (e.f0 >= Math.min(gBack, wallFront) - 0.1 && e.f0 <= gFront + 0.06 && e.f1 - e.f0 <= 0.35)
        || ((frameMat[mat] || (o.raised && wallMat[mat])) && e.f1 >= gBack && e.f1 <= gFront + 0.12);
      let conflict = false;
      for (const ci of nearComps) {
        const c = comps[ci];
        if (c.max[1] <= rect.y0 - o.frameSpill || c.min[1] >= rect.y1 + o.frameSpill) continue;
        const e = extOf(ci);
        const overU = Math.min(e.a1, rect.u1) - Math.max(e.a0, rect.u0), overY = Math.min(e.b1, rect.y1) - Math.max(e.b0, rect.y0);
        // the head board of a frame may stand just above the glass, touching it (Fire station Dirk)
        const least = o.raised && frameMat[c.mat] ? -0.01 : 0.02;
        if (overU <= least || overY <= least || e.f1 < wallFront - 1) continue;
        // a thin stone bar laid on the face of the glass is its frame in the wall's colour; its ends may run into the reveal (NIOD)
        const stoneBar = o.raised && wallMat[c.mat] && e.f0 >= gFront - 0.02 && e.f0 > wallFront + 0.05 && Math.min(e.a1 - e.a0, e.b1 - e.b0) < 0.16;
        const tol = stoneBar ? 0.15 : frameMat[c.mat] ? 0.06 : 0.03;
        // a bar reaches the glass and is under 0.35 m deep (a railing or balconette across the window stands clear of it, a bay's box
        // frame is deeper; both stay)
        const inside = e.a0 >= rect.u0 - tol && e.a1 <= rect.u1 + tol && e.b0 >= rect.y0 - tol && e.b1 <= rect.y1 + tol && barDepth(e, c.mat);
        const backing = frameMat[c.mat] && e.a0 >= rect.u0 - o.frameSpill && e.a1 <= rect.u1 + o.frameSpill && e.b0 >= rect.y0 - o.frameSpill && e.b1 <= rect.y1 + o.frameSpill && e.f0 >= wallFront - 0.6
          // behind the glass, or a border round it standing up to 12 cm before it
          && (e.f1 <= gFront + 0.005 || (o.raised && e.f1 <= gFront + 0.12 && e.a0 <= rect.u0 + 0.01 && e.a1 >= rect.u1 - 0.01 && e.b0 <= rect.y0 + 0.01 && e.b1 >= rect.y1 - 0.01));
        if (!inside && !backing) continue;
        if (claimedComp.has(ci)) { conflict = true; break; }
        mine.push(ci);
        if (!inside) backs.push(ci);
      }
      if (conflict) { block('shared bar'); continue; }
      const hole: Rect = {...rect};
      // a backing frame widens the hole to its own outline (it shows as the frame at the back of the reveal); bars do not
      for (const ci of backs) { const e = extOf(ci); hole.u0 = Math.min(hole.u0, e.a0); hole.u1 = Math.max(hole.u1, e.a1); hole.y0 = Math.min(hole.y0, e.b0); hole.y1 = Math.max(hole.y1, e.b1); }
      // so do the four boards of a frame laid round the glass, each along a whole side of it: the hole cut to the glass hid them behind the wall (Andaz)
      if (o.raised) {
        const g = {...hole}, w = 0.9 * (g.u1 - g.u0), h = 0.9 * (g.y1 - g.y0);
        for (const ci of mine) {
          if (!frameMat[comps[ci].mat]) continue;
          const e = extOf(ci);
          if (e.b1 - e.b0 >= h) { hole.u0 = Math.min(hole.u0, e.a0); hole.u1 = Math.max(hole.u1, e.a1); }
          if (e.a1 - e.a0 >= w) { hole.y0 = Math.min(hole.y0, e.b0); hole.y1 = Math.max(hole.y1, e.b1); }
        }
      }
      // trim standing on that frame (a head or sill board beside the glass) goes in with it: left behind it would hang before the hole
      if (backs.length) for (const ci of nearComps) {
        if (mine.includes(ci) || claimedComp.has(ci) || !frameMat[comps[ci].mat]) continue;
        const e = extOf(ci);
        if (e.a0 >= hole.u0 - 0.03 && e.a1 <= hole.u1 + 0.03 && e.b0 >= hole.y0 - 0.03 && e.b1 <= hole.y1 + 0.03 && barDepth(e, comps[ci].mat)) mine.push(ci);
      }
      // a sill standing before the foot of the glass (or a lintel before its head) already hides that strip: the hole ends at the sill, which stays
      // whole (De Dolphijn, Koningskerk)
      const short: [number | undefined, number | undefined] = [undefined, undefined];
      if (o.raised) for (const ci of new Set([...near].map(t => compOf[t]))) {
        if (ci < 0 || mine.includes(ci) || claimedComp.has(ci) || glassMat[comps[ci].mat]) continue;
        const e = extOf(ci);
        if (e.a0 > hole.u0 + 0.02 || e.a1 < hole.u1 - 0.02 || e.f0 > wallFront + 0.005 || e.f1 < wallFront + 0.02 || e.b1 - e.b0 > 0.5) continue;
        const sill = e.b1 - hole.y0, lintel = hole.y1 - e.b0;
        // one that stops one to three centimetres short of the glass, also a long one under several windows: the lining would flicker just
        // above it, so the hole runs on to the stone and the wall's material closes what is left under the frame (Andaz, De Burcht)
        if (sill < -0.003 && sill > -0.035 && e.b0 < hole.y0) { short[0] = hole.y0; hole.y0 = e.b1; continue; }
        if (lintel < -0.003 && lintel > -0.035 && e.b1 > hole.y1) { short[1] = hole.y1; hole.y1 = e.b0; continue; }
        if (e.a1 - e.a0 > hole.u1 - hole.u0 + 1) continue;
        if (sill > 0.003 && sill <= o.sillLap && e.b0 < hole.y0 + 0.02) hole.y0 = e.b1;
        else if (lintel > 0.003 && lintel <= o.sillLap && e.b1 > hole.y1 - 0.02) hole.y1 = e.b0;
      }
      // and a pilaster or jamb stone running past the window from foot to head, over the edge of the glass (Odeon)
      if (o.raised) for (const ci of new Set([...near].map(t => compOf[t]))) {
        if (ci < 0 || mine.includes(ci) || claimedComp.has(ci) || glassMat[comps[ci].mat]) continue;
        const e = extOf(ci);
        if (e.b0 > hole.y0 + 0.02 || e.b1 < hole.y1 - 0.02 || e.f0 > wallFront + 0.005 || e.f1 < wallFront + 0.02 || e.a1 - e.a0 > 0.5) continue;
        const left = e.a1 - hole.u0, right = hole.u1 - e.a0;
        if (left > 0.003 && left <= o.sillLap && e.a0 < hole.u0 + 0.02) hole.u0 = e.a1;
        else if (right > 0.003 && right <= o.sillLap && e.a1 > hole.u1 - 0.02) hole.u1 = e.a0;
      }
      const W = hole.u1 - hole.u0, H = hole.y1 - hole.y0;
      if (W > o.maxWidth || H > o.maxHeight) { report.skipped.curtain++; continue; }
      if (o.exclude?.some(p => u(p) > hole.u0 - o.excludeGrow && u(p) < hole.u1 + o.excludeGrow && p[1] > hole.y0 - o.excludeGrow && p[1] < hole.y1 + o.excludeGrow && Math.abs(s(p) - wallFront) < 1.5)) { report.skipped.gate++; continue; }
      const um = (hole.u0 + hole.u1) / 2, centre: V3 = [f.tx * um + f.nx * gFront, (hole.y0 + hole.y1) / 2, f.tz * um + f.nz * gFront];
      if (centre[1] < (o.leaveBelow ?? -Infinity) || centre[1] > (o.leaveAbove ?? Infinity)) { report.skipped.gate++; continue; }
      if (o.leave?.some(p => Math.hypot(p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]) < 0.01)) { report.skipped.gate++; continue; }
      let inHit = 0, inN = 0;
      for (let k = 0; k <= 8; k++) for (let m = 1; m < 4; m++) { inN++; if (runAt(run, hole.u0 + W * (0.05 + 0.9 * k / 8), hole.y0 + H * m / 4)) inHit++; }
      const ring = (out: number) => {
        let hit = 0;
        for (let k = 0; k <= 8; k++) {
          const fu = hole.u0 + W * k / 8, fy = hole.y0 + H * k / 8;
          for (const [su, sy] of [[fu, hole.y0 - out], [fu, hole.y1 + out], [hole.u0 - out, fy], [hole.u1 + out, fy]] as P2[]) if (runAt(run, su, sy) || besideInset(su, sy)) hit++;
        }
        return hit / 36;
      };
      // a narrow pier or a band under the eaves is wall enough when it goes all the way round
      if (ring(o.ringOut) < o.ringCover && ring(o.ringNarrow) < 0.99) { report.skipped.edge++; continue; }
      if (inHit / inN < o.holeCover) { report.skipped.noWall++; continue; }
      const movedTris = new Set<number>([...glassTris, ...mine.flatMap(ci => comps[ci].tris)]);
      const movedComps = new Set(mine);
      // a brick or stone post (or cross bar) in the opening that runs back past the face of the glass where it will stand: it stays, glass on either side
      const stays = (ci: number) => { if (!o.raised || ci < 0 || movedComps.has(ci) || !wallMat[comps[ci].mat]) return false; const e = extOf(ci);
        return e.f0 <= wallFront - o.depth - 0.01 && e.f1 > gFront + 0.005 && e.a0 >= hole.u0 - 0.02 && e.a1 <= hole.u1 + 0.02 && e.b0 >= hole.y0 - 0.02 && e.b1 <= hole.y1 + 0.02; };
      // a painted batten of a boarded wall that runs on past the window behind its glass: cut with the wall, like a stone course (the houseboats)
      const batten = (ci: number) => { if (!o.raised || ci < 0 || movedComps.has(ci) || wallMat[comps[ci].mat] || glassMat[comps[ci].mat] || !lit[comps[ci].mat]) return false; const e = extOf(ci);
        return e.f1 <= gFront + 0.005 && e.f0 <= wallFront + 0.02 && (e.a0 < hole.u0 - 0.05 || e.a1 > hole.u1 + 0.05 || e.b0 < hole.y0 - 0.05 || e.b1 > hole.y1 + 0.05) && Math.min(e.a1 - e.a0, e.b1 - e.b0) < 0.12; };
      const glassThick = gFront - gBack;
      // what the hole goes through: every triangle parallel to the wall in the hole's prism, from in front of the wall to the new
      // glass back. At or behind the wall face it is drilled (what lies behind the facade never blocks: openingBlocked); in front
      // only a surround (a component on the wall, no larger than the hole plus `frameSpill`) is drilled, a wall in front is a neighbour.
      let depth = o.depth, verdict: 'ok' | 'thin' | string = 'ok', enclosed: boolean | undefined;
      // where stone in front would block: the glass itself less a band along its edge; under a round head the box has corners the arch stones stand in (Momo)
      const glassHull = o.raised ? convexHull(glassVerts.map((v): P2 => { const p = vtx(v); return [u(p), p[1]]; })) : [];
      const glassCore = glassHull.length > 2 ? outlineSides(glassHull).map(([a, b, c]) => [a, b, c - o.edgeBand * Math.hypot(a, b)] as const) : [];
      const overGlass = (poly: P2[]) => { let p = poly; for (const [a, b, c] of glassCore) p = clipHalf(p, a, b, c); return p.length > 2 && Math.abs(polyArea(p)) > 1e-5; };
      let drill: number[] = [], top = wallFront, topMat = -1, steps: {t: number; s: number}[] = [];
      for (let pass = 0; pass < 3; pass++) {
        const newBack = wallFront - depth - glassThick, sFront = Math.max(wallFront, gFront) + o.blockFront, sBack = newBack - 0.01;
        const inner: Rect = {u0: hole.u0 + 0.005, u1: hole.u1 - 0.005, y0: hole.y0 + 0.005, y1: hole.y1 - 0.005};
        const core: Rect = {u0: hole.u0 + o.edgeBand, u1: hole.u1 - o.edgeBand, y0: hole.y0 + o.edgeBand, y1: hole.y1 - o.edgeBand};
        drill = []; steps = []; top = wallFront; topMat = -1; verdict = 'ok';
        let backAt = -Infinity, frontBehind = -Infinity;
        const layers = new Map<number, {tris: number[]; cover: number; front: number; frontMat: number}>();
        for (const t of trisIn(box3(hole, sBack, sFront))) {
          if (movedTris.has(t) || stays(compOf[t])) continue;
          const vs = triV(t), ss = vs.map(s);
          if (Math.max(...ss) < sBack || Math.min(...ss) > sFront) continue;
          const n = triNormal(t), facing = n[0] * f.nx + n[2] * f.nz;
          if (Math.abs(facing) > 0.99) {
            const ov = overlapArea(vs.map(v => [u(v), v[1]] as P2), inner);
            if (ov < 1e-5) continue;
            const sv = (ss[0] + ss[1] + ss[2]) / 3;
            // a pane in front of the wall is a neighbour; one at or behind its face (a glazed skin the light was put on) is wall here
            if (glassMat[soup.triMaterial[t]] && sv > wallFront + 0.005) { verdict = 'glass'; break; }
            if (sv <= wallFront + 0.005) {
              if (sv < wallFront - 0.005) { if (facing < 0) backAt = Math.max(backAt, sv); else frontBehind = Math.max(frontBehind, sv); }
              drill.push(t); continue;
            }
            const ci = compOf[t], e = ci >= 0 ? extOf(ci) : undefined;
            if (batten(ci)) { drill.push(t); if (facing > 0) steps.push({t, s: sv}); continue; }
            if (!wallMat[soup.triMaterial[t]]) {
              // a render or cladding layer the old glass stood in front of is the facade face: drilled if it covers the hole;
              // anything smaller (a frame, shutter, rail or sign) stays in front
              if (ci >= 0) {
                const l = layers.get(ci) ?? {tris: [], cover: 0, front: -Infinity, frontMat: -1};
                l.tris.push(t);
                if (facing > 0) { l.cover += ov; if (sv > l.front) { l.front = sv; l.frontMat = soup.triMaterial[t]; } }
                layers.set(ci, l);
              }
              continue;
            }
            // a surround frames the whole hole (a mullion or sill crossing part of it is not one: drilling would hollow it out)
            const surround = e && e.f0 <= wallFront + 0.02 && e.a0 >= hole.u0 - o.frameSpill && e.a1 <= hole.u1 + o.frameSpill && e.b0 >= hole.y0 - o.frameSpill && e.b1 <= hole.y1 + o.frameSpill
              && e.a0 <= hole.u0 + 0.02 && e.a1 >= hole.u1 - 0.02 && e.b0 <= hole.y0 + 0.02 && e.b1 >= hole.y1 - 0.02;
            if (surround && !movedComps.has(ci)) { drill.push(t); if (facing > 0 && sv > top) { top = sv; topMat = soup.triMaterial[t]; } continue; }
            // a flat stone plate hung before the wall, the glass laid on it (NIOD): cut as a surround, and lined from the plate back to the wall
            if (o.raised && e && !movedComps.has(ci) && e.f1 - e.f0 < 0.01 && e.f1 <= gFront + 0.005 && e.f0 <= wallFront + 0.2 && e.a0 <= hole.u0 + 0.02 && e.a1 >= hole.u1 - 0.02 && e.b0 <= hole.y0 + 0.02 && e.b1 >= hole.y1 - 0.02) {
              drill.push(t); if (facing > 0 && sv > top) { top = sv; topMat = soup.triMaterial[t]; } continue;
            }
            // an arch or head stone the glass was put in front of: the glass hid what the hole takes out of it
            if (o.raised && e && !movedComps.has(ci) && sv <= gFront + 0.005 && e.f1 <= gFront + 0.005 && e.f0 <= wallFront + 0.02) { drill.push(t); if (facing > 0) steps.push({t, s: sv}); continue; }
            // a sill or lintel lapping the hole's edge band stays in front of it, whole; a wall across the hole's core is a neighbour
            if (overlapArea(vs.map(v => [u(v), v[1]] as P2), core) < 1e-5) continue;
            if (o.raised && !overGlass(vs.map(v => [u(v), v[1]] as P2))) continue;
            // letters on an awning hang clear of the glass, within its width: they stay where they are
            if (o.raised && e && e.f0 > gFront + 0.15 && e.a0 >= hole.u0 && e.a1 <= hole.u1 && e.b0 >= hole.y0 && e.b1 <= hole.y1) continue;
            verdict = `${soup.materials[soup.triMaterial[t]].name}/front`; break;
          }
          // not parallel: ray samples through the hole (openingBlocked's grid)
          const {nu, ny, margin} = BLOCK_SAMPLES;
          let hit: number | undefined;
          for (let i = 0; i < nu && hit === undefined; i++) for (let j = 0; j < ny && hit === undefined; j++) {
            const uu = hole.u0 + margin + (W - 2 * margin) * i / (nu - 1), yy = hole.y0 + margin + (H - 2 * margin) * j / (ny - 1);
            const p0: V3 = [f.tx * uu + f.nx * sFront, yy, f.tz * uu + f.nz * sFront], p1: V3 = [f.tx * uu + f.nx * sBack, yy, f.tz * uu + f.nz * sBack];
            const h = segTri(p0, [p1[0] - p0[0], 0, p1[2] - p0[2]], vs[0], vs[1], vs[2]);
            if (h !== undefined) hit = sFront + (sBack - sFront) * h;
          }
          if (hit === undefined) continue;
          if (hit < wallFront - depth - 0.005) continue; // behind the glass: hidden
          if (hit > Math.max(wallFront, gFront) + 0.02 && !wallMat[soup.triMaterial[t]]) continue; // in front, not a wall
          if (o.raised && !wallMat[soup.triMaterial[t]] && compOf[t] >= 0 && extOf(compOf[t]).f1 > gFront + 0.3) continue; // the slope of an awning
          // a cross wall or slab ending on the back of this wall: cut away as deep as the light goes in
          if (hit <= wallFront + 0.005 && !glassMat[soup.triMaterial[t]] && Math.max(...ss) <= wallFront + 0.01) continue; // the sweep below does it
          verdict = `${soup.materials[soup.triMaterial[t]].name}/${hit > wallFront + 0.005 ? 'front' : 'behind'}`; break;
        }
        if (verdict !== 'ok') break;
        for (const [ci, l] of layers) {
          if (l.cover < 0.5 * (inner.u1 - inner.u0) * (inner.y1 - inner.y0)) continue;
          // an awning box over the upper half: it stays, and the glass below it goes in
          if (o.raised && l.front > gFront + 0.3) continue;
          // a plate in front of the glass hides it already (a sash board drawn over its pane): setting in shows nothing
          if (l.front > gFront + 0.005) { verdict = `${soup.materials[l.frontMat].name}/covers`; break; }
          // the lights of a door: set into the wall behind its leaf they would show brick round the glass inside the door (Pianola Museum)
          if (o.raised) { const e = extOf(ci); if (e.a1 - e.a0 < 3 && e.b1 - e.b0 < 4) { verdict = 'door'; break; } }
          drill.push(...l.tris);
          if (l.front > top) { top = l.front; topMat = l.frontMat; }
        }
        if (verdict !== 'ok') break;
        // thin wall: its back face lies within the glass's new depth and nothing outward-facing stands behind it (a layered
        // wall drills on). Inside a closed mass the glass may pass the back face (nobody sees it); a free-standing wall (a ray
        // on from its back face meets nothing) keeps its back: the glass back stops 1 cm short of it
        if (backAt > newBack && backAt > frontBehind && (enclosed ??= enclosedBehind(hole, f, backAt - 0.01, movedTris))) break;
        if (backAt > newBack && backAt > frontBehind) {
          depth = wallFront - backAt - 0.01 - glassThick;
          if (depth < o.minDepth) { verdict = 'thin'; break; }
          continue;
        }
        break;
      }
      // the glass back is the deepest point drilled: a kept back face stays whole
      { const newBack = wallFront - depth - glassThick; drill = drill.filter(t => { const ss = triV(t).map(s); return (ss[0] + ss[1] + ss[2]) / 3 > newBack - 0.001; }); }
      if (verdict === 'thin') { report.skipped.thin++; continue; }
      if (verdict !== 'ok') { block(verdict); continue; }
      let outline: P2[] | undefined, glassOutline: P2[] | undefined, lining = -1;
      // the hole must be closed by what moves into it: an arched or round light leaves its bounding box's corners open, lights
      // of one opening may stand apart with no bar between them; looking in there would show the empty mass
      {
        const moved = [...movedTris].map(t => triV(t));
        const s0 = Math.max(gFront, wallFront) + 0.6, s1 = Math.min(gBack, ...mine.map(ci => extOf(ci).f0)) - 0.02;
        const closedAt = (uu: number, yy: number) => {
          const p0: V3 = [f.tx * uu + f.nx * s0, yy, f.tz * uu + f.nz * s0], dir: V3 = [f.nx * (s1 - s0), 0, f.nz * (s1 - s0)];
          return moved.some(([a, b, c]) => segTri(p0, dir, a, b, c) !== undefined);
        };
        let open = false;
        for (let i = 0; i <= 6 && !open; i++) for (let j = 0; j <= 4 && !open; j++) open = !closedAt(hole.u0 + 0.03 + (W - 0.06) * i / 6, hole.y0 + 0.03 + (H - 0.06) * j / 4);
        if (open) {
          // an arched, round or canted light: cut its own convex outline, when what moves in fills that
          const flat = (vs: Iterable<number>): P2[] => { const out: P2[] = []; for (const v of vs) { const p = vtx(v); out.push([u(p), p[1]]); } return out; };
          const hull = convexHull(flat([...glassVerts, ...mine.flatMap(ci => comps[ci].verts)]));
          const mid: P2 = [hull.reduce((t, p) => t + p[0], 0) / hull.length, hull.reduce((t, p) => t + p[1], 0) / hull.length];
          const inward = (p: P2, k: number): P2 => { const l = Math.hypot(mid[0] - p[0], mid[1] - p[1]) || 1, m = Math.max(k, Math.min(0.5, 0.03 / l)); return [p[0] + (mid[0] - p[0]) * m, p[1] + (mid[1] - p[1]) * m]; };
          open = hull.length < 3 || hull.some((p, i) => { const q = hull[(i + 1) % hull.length]; return [0, 0.25, 0.5, 0.75].some(t => [0, 0.3, 0.6].some(k => !closedAt(...inward([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], k)))); });
          if (!open) { outline = hull; glassOutline = convexHull(flat(glassVerts)); }
        }
        if (open) { report.skipped.shape++; continue; }
      }
      // The hole may only take away what the window hid: where a wall or panel is what one sees now, cutting it opens a hole beside
      // or in front of the window (Hotel Jakarta's glass lies behind its wooden panels).
      if (o.raised) {
        const s0 = Math.max(gFront, wallFront) + 1, s1 = wallFront - 0.3, cutTris = new Set(drill), region = outline ? outlineSides(outline) : rectSides(hole);
        const before = [...trisIn(box3(hole, s1, s0))].map(t => ({t, v: triV(t)}));
        let shown = 0, n = 0;
        for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
          const uu = hole.u0 + W * (i + 0.5) / 9, yy = hole.y0 + H * (j + 0.5) / 9;
          if (region.some(([a, b, c]) => a * uu + b * yy > c)) continue;
          const p0: V3 = [f.tx * uu + f.nx * s0, yy, f.tz * uu + f.nz * s0], dir: V3 = [f.nx * (s1 - s0), 0, f.nz * (s1 - s0)];
          let first = Infinity, hit = -1;
          for (const {t, v} of before) { const h = segTri(p0, dir, v[0], v[1], v[2]); if (h !== undefined && (h < first - 1e-6 || (h < first + 1e-6 && movedTris.has(t)))) { first = h; hit = t; } }
          n++;
          if (hit >= 0 && cutTris.has(hit) && !movedTris.has(hit)) shown++;
        }
        if (shown > 0.05 * n) { block('shown wall'); continue; }
        // what stands beside the hole, 5 and 25 cm off at two heights: a front clad in trim (Huis De Pinto's white stone over brick) would
        // show the wall behind it as a red lining; clad in another wall material, the lining takes that
        const wide = [...trisIn(box3({...hole, u0: hole.u0 - 0.3, u1: hole.u1 + 0.3}, s1, s0))].map(t => ({t, v: triV(t)}));
        const beside = ([[hole.u0, -1], [hole.u1, 1]] as P2[]).flatMap(([edge, dir]) => [0.05, 0.25].flatMap(off => [0.35, 0.65].map(k => {
          const uu = edge + dir * off, yy = hole.y0 + H * k, p0: V3 = [f.tx * uu + f.nx * s0, yy, f.tz * uu + f.nz * s0], d: V3 = [f.nx * (s1 - s0), 0, f.nz * (s1 - s0)];
          let first = Infinity, hit = -1;
          for (const {t, v} of wide) { const h = segTri(p0, d, v[0], v[1], v[2]); if (h !== undefined && h < first) { first = h; hit = t; } }
          return hit < 0 ? -1 : soup.triMaterial[hit];
        })));
        if (beside.filter(m => m >= 0 && lit[m] && !wallMat[m] && !glassMat[m]).length > 6) { block('clad'); continue; }
        if (beside.every(m => m === beside[0]) && wallMat[beside[0]]) lining = beside[0];
      }
      // Sweep the hole: what still crosses it between the glass and the wall face would hang there as a line (the top and end faces
      // of a stone band, a floor or a cross wall let into this wall, which no ray along the hole meets). Wall is cut out; a piece
      // of trim that does not move with the window keeps the whole opening as it was.
      const holeShape: P2[] = outline ?? [[hole.u0, hole.y0], [hole.u1, hole.y0], [hole.u1, hole.y1], [hole.u0, hole.y1]];
      const cut: Cut = {f, sides: outline ? outlineSides(outline) : rectSides(hole), hole: holeShape}, inner: Cut = {...cut, back: wallFront - depth - glassThick, front: Math.max(top, ...steps.map(q => q.s)) + 0.01};
      const seen: Cut = {f, sides: cut.sides.map(([a, b, c]) => [a, b, c - 0.004 * Math.hypot(a, b)]), back: wallFront - depth + 0.005, front: wallFront - 0.005};
      const crossing: number[] = [], drilled = new Set(drill);
      // a stone course whose face the hole goes through is cut out whole: its top and underside would cross the hole as two lines
      const coursed = new Set(steps.map(q => compOf[q.t])), seenCourse: Cut = {...seen, front: inner.front};
      let trim = false;
      for (const t of trisIn(box3(hole, wallFront - depth - glassThick, inner.front!))) {
        if (movedTris.has(t) || drilled.has(t) || glassMat[soup.triMaterial[t]]) continue;
        const ci = compOf[t];
        if (ci >= 0 && (claimedComp.has(ci) || stays(ci))) continue;
        const v = triV(t), whole = area3(v);
        if (whole < 1e-6) continue;
        const left = subtractCut(v, coursed.has(ci) ? seenCourse : seen, 1e-7);
        if (left.length === 1 && left[0] === v) continue;
        if (wallMat[soup.triMaterial[t]] || batten(ci)) { crossing.push(t); continue; }
        if (o.raised && ci >= 0 && extOf(ci).f1 > gFront + 0.3) continue; // the back of an awning box
        if (lit[soup.triMaterial[t]]) { trim = true; break; }
      }
      if (trim) { block('trim'); continue; }
      if (depth < o.depth - 1e-6) report.shallow++;
      let shift = gFront - (wallFront - depth), mx = f.nx, mz = f.nz;
      // On an axis-aligned wall the move is a whole number of export quantisation steps along the exact axis: glass, bars and frames
      // keep their quantised offsets to each other (builders stack them 3 cm apart, on the audits' join and z-fight thresholds).
      if (o.grid && Math.min(Math.abs(f.nx), Math.abs(f.nz)) < 1e-3) {
        shift = Math.round(shift / o.grid) * o.grid;
        if (Math.abs(f.nx) > Math.abs(f.nz)) { mx = Math.sign(f.nx); mz = 0; } else { mx = 0; mz = Math.sign(f.nz); }
      }
      const verts = [...new Set([...glassVerts, ...mine.flatMap(ci => comps[ci].verts)])];
      for (const v of verts) movedV.add(v);
      moves.push({verts, nx: mx, nz: mz, shift});
      for (const ci of mine) claimedComp.add(ci);
      for (const [list, c] of [[drill, cut], [crossing, inner]] as [Iterable<number>, Cut][]) for (const t of list) { removed.add(t); const l = drillHoles.get(t) ?? []; l.push(c); drillHoles.set(t, l); }
      // per edge (left, right, sill, head) the strip runs from the outermost drilled face to the shallowest element that seals that
      // edge after the move: the glass front, or a moved frame lying along the edge
      // By default the strip reaches the glass front, or a backing frame's front when one widened the hole (the glass then stands
      // inside the hole's outline and only the frame meets the strip). A moved component seals an edge only if it runs its whole
      // length (a transom touching the jambs leaves the rest of each jamb open).
      const glassAfter = gFront - shift, deepest = Math.min(glassAfter, ...backs.map(ci => extOf(ci).f1 - shift));
      const ends: [number, number, number, number] = [deepest, deepest, deepest, deepest];
      for (const ci of mine) {
        const e = extOf(ci), fa = Math.min(e.f1 - shift, top), fullH = e.b0 <= (short[0] ?? hole.y0) + 0.01 && e.b1 >= (short[1] ?? hole.y1) - 0.01, fullW = e.a0 <= hole.u0 + 0.01 && e.a1 >= hole.u1 - 0.01;
        if (e.a0 <= hole.u0 + 0.01 && fullH) ends[0] = Math.max(ends[0], fa);
        if (e.a1 >= hole.u1 - 0.01 && fullH) ends[1] = Math.max(ends[1], fa);
        if (e.b0 <= (short[0] ?? hole.y0) + 0.01 && fullW) ends[2] = Math.max(ends[2], fa);
        if (e.b1 >= (short[1] ?? hole.y1) - 0.01 && fullW) ends[3] = Math.max(ends[3], fa);
      }
      // a sill that runs back into the wall with its top at the hole's edge (a lintel with its underside there, a post beside the window) lines
      // the hole itself: a strip in the same plane would flicker against it. Left, right, sill, head as in `ends`
      const from: [number, number, number, number] = [top, top, top, top];
      if (o.raised) {
        const still = [...near].filter(t => !movedTris.has(t) && !glassMat[soup.triMaterial[t]] && lit[soup.triMaterial[t]]).map(t => triV(t));
        const flush: [boolean, number, number, number][] = [[true, hole.u0, hole.y0, hole.y1], [true, hole.u1, hole.y0, hole.y1], [false, hole.y0, hole.u0, hole.u1], [false, hole.y1, hole.u0, hole.u1]];
        flush.forEach(([upright, plane, w0, w1], k) => {
          const faces = still.filter(v => v.every(p => Math.abs((upright ? u(p) : p[1]) - plane) < 0.006)).map(v => v.map((p): P2 => [upright ? p[1] : u(p), s(p)]));
          if (!faces.length) return;
          const covered = (sv: number) => { let n = 0; for (let i = 0; i < 20; i++) if (faces.some(p => inside2([w0 + (w1 - w0) * (i + 0.5) / 20, sv], p))) n++; return n >= 19; };
          for (let sv = top - 0.002; sv > ends[k] && covered(sv); sv -= 0.004) from[k] = sv;
          if (from[k] < top) for (const p of faces) for (const c of p) if (Math.abs(c[1] - from[k]) < 0.0045) from[k] = c[1];
        });
      }
      const mats = new Map<number, number>();
      for (const t of drill) if (wallMat[soup.triMaterial[t]]) { const m = soup.triMaterial[t]; mats.set(m, (mats.get(m) ?? 0) + 1); }
      // the reveal is lined in the outermost face's material when that is wall (a surround's), else in the wall's own: a lining in
      // a trim material ('white' render, 'dark') is opening material to the audits, and the set-in glass would float off its wall
      const wallMatIdx = lining >= 0 ? lining : topMat >= 0 && wallMat[topMat] ? topMat : [...mats].sort((a, b) => b[1] - a[1])[0]?.[0] ?? soup.triMaterial[run.tris[0]];
      // A backing frame wider than the glass leaves the glass standing inside the hole's outline, clear of the strips; the frame's
      // border is repeated at the glass front as a ring in its own material, so glass and frame stay one assembly on the wall (on
      // the wall face, the sill or a bar bridged them; builders stand glass 3-4 cm in front of the backing, past the audits' join).
      const wider = hole.u0 < rect.u0 - 0.01 || hole.u1 > rect.u1 + 0.01 || hole.y0 < rect.y0 - 0.01 || hole.y1 > rect.y1 + 0.01;
      const ringMat = backs.length ? soup.triMaterial[comps[backs.reduce((a, b) => (extOf(b).a1 - extOf(b).a0) * (extOf(b).b1 - extOf(b).b0) > (extOf(a).a1 - extOf(a).a0) * (extOf(a).b1 - extOf(a).b0) ? b : a)].tris[0]] : -1;
      strips.push({f, rect: hole, top, ends, steps: steps.map(q => ({s: q.s, material: soup.triMaterial[q.t], shape: triV(q.t).map(v => [u(v), v[1]] as P2)})), material: o.style === 'dark' && o.darkMaterial !== undefined ? o.darkMaterial : wallMatIdx,
        ...(from.some(v => v < top) ? {from} : {}), ...(short.some(v => v !== undefined) && !outline ? {short} : {}), ...(outline ? {outline} : {}), ...(wider && ringMat >= 0 ? {ring: {glass: glassOutline ?? rect, s: glassAfter, material: ringMat}} : {})});
      if (o.dropHidden) {
        for (const t of glassTris) {
          const n = triNormal(t), vs = triV(t);
          if (Math.abs(n[0] * f.nx + n[2] * f.nz) < 0.01 && cut.sides.some(([a, b, c]) => vs.every(v => Math.abs(a * u(v) + b * v[1] - c) < 0.004 * Math.hypot(a, b)))) removed.add(t);
        }
      }
      report.setIn++; report.openingsAt.push(centre);
    }
    report.fronts.push({openings: ops.length - (report.skipped.curtain - curtains) - ((report.blockedBy.door ?? 0) - doors), set: report.openingsAt.slice(already)});
  }

  // move glass, bars and frames
  for (const m of moves) for (const v of m.verts) { P[v * 3] -= m.nx * m.shift; P[v * 3 + 2] -= m.nz * m.shift; }
  report.movedVertices = movedV.size;

  const push = (mat: number, ...vs: V3[]) => { const l = added.get(mat) ?? []; for (const v of vs) l.push(v[0], v[1], v[2]); added.set(mat, l); report.addedTriangles += vs.length / 3; };
  // drill: each cut triangle minus its holes, each in the frame of its own run (clipping keeps the triangle's plane and winding)
  const laid = o.relay ? relayWalls(drillHoles, triV, t => soup.triMaterial[t]) : undefined;
  for (const l of laid?.sheets ?? []) push(l.material, ...l.corners);
  for (const [t, cuts] of drillHoles) {
    if (laid?.done.has(t)) continue;
    let pieces: V3[][] = [triV(t)];
    for (const c of cuts) pieces = pieces.flatMap(p => subtractCut(p, c));
    for (const p of pieces) for (let k = 1; k + 1 < p.length; k++) push(soup.triMaterial[t], p[0], p[k], p[k + 1]);
  }
  // reveal strips
  for (const st of strips) {
    const {f} = st, {u0, u1, y0, y1} = st.rect, sf = st.top;
    const at = (uu: number, yy: number, sv: number): V3 => [f.tx * uu + f.nx * sv, yy, f.tz * uu + f.nz * sv];
    const quad = (p0: V3, p1: V3, p2: V3, p3: V3, out: V3, mat = st.material) => {
      const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
      const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const q = c[0] * out[0] + c[1] * out[1] + c[2] * out[2] < 0 ? [p0, p3, p2, p1] : [p0, p1, p2, p3];
      push(mat, q[0], q[1], q[2], q[0], q[2], q[3]);
    };
    const T: V3 = [f.tx, 0, f.tz], [eL, eR, eS, eH] = st.ends.map(e => e - o.lap);
    if (st.outline) {
      // one strip per side of the outline, facing into the hole, down to the glass front
      const e = Math.min(eL, eR, eS, eH);
      if (sf - e > o.lap + 0.005) st.outline.forEach((p, i) => {
        const q = st.outline![(i + 1) % st.outline!.length];
        // a side lying along the box of the hole starts where that side of the box does
        const flat = (v: number, w: number, edge: number) => Math.abs(v - edge) < 0.004 && Math.abs(w - edge) < 0.004;
        const k = [flat(p[0], q[0], u0), flat(p[0], q[0], u1), flat(p[1], q[1], y0), flat(p[1], q[1], y1)].indexOf(true), sf2 = k < 0 || !st.from ? sf : st.from[k];
        if (sf2 - e <= o.lap + 0.005) return;
        quad(at(p[0], p[1], sf2), at(q[0], q[1], sf2), at(q[0], q[1], e), at(p[0], p[1], e), [T[0] * (p[1] - q[1]), q[0] - p[0], T[2] * (p[1] - q[1])]);
      });
    } else {
      const [sL, sR, sS, sH] = st.from ?? [sf, sf, sf, sf];
      if (sL - eL > o.lap + 0.005) quad(at(u0, y0, sL), at(u0, y1, sL), at(u0, y1, eL), at(u0, y0, eL), T); // left jamb faces +u
      if (sR - eR > o.lap + 0.005) quad(at(u1, y0, sR), at(u1, y1, sR), at(u1, y1, eR), at(u1, y0, eR), [-T[0], 0, -T[2]]);
      if (sS - eS > o.lap + 0.005) quad(at(u0, y0, sS), at(u1, y0, sS), at(u1, y0, eS), at(u0, y0, eS), [0, 1, 0]); // sill faces up
      if (sH - eH > o.lap + 0.005) quad(at(u0, y1, sH), at(u1, y1, sH), at(u1, y1, eH), at(u0, y1, eH), [0, -1, 0]); // head soffit faces down
      const N: V3 = [f.nx, 0, f.nz], [foot, head] = st.short ?? [];
      if (foot !== undefined) quad(at(u0, y0, st.ends[2] - 0.005), at(u1, y0, st.ends[2] - 0.005), at(u1, foot, st.ends[2] - 0.005), at(u0, foot, st.ends[2] - 0.005), N);
      if (head !== undefined) quad(at(u0, head, st.ends[3] - 0.005), at(u1, head, st.ends[3] - 0.005), at(u1, y1, st.ends[3] - 0.005), at(u0, y1, st.ends[3] - 0.005), N);
    }
    // where the hole cuts through a raised stone, its own thickness on top of the wall's
    if (st.steps.length) {
      const loop: P2[] = st.outline ?? [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
      loop.forEach((p, i) => {
        const q = loop[(i + 1) % loop.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (l < 1e-4) return;
        const nu = (q[1] - p[1]) / l * 0.003, ny = (p[0] - q[0]) / l * 0.003;
        for (const step of st.steps) {
          // the part of this edge that runs along the stone
          let t0 = 0, t1 = 1;
          const turn = Math.sign(cross2(step.shape[0], step.shape[1], step.shape[2]));
          step.shape.forEach((a, k) => {
            const b = step.shape[(k + 1) % 3], g0 = turn * cross2(a, b, [p[0] + nu, p[1] + ny]), g1 = turn * cross2(a, b, [q[0] + nu, q[1] + ny]);
            if (g0 < 0 && g1 < 0) t1 = -1; else if (g0 < 0) t0 = Math.max(t0, g0 / (g0 - g1)); else if (g1 < 0) t1 = Math.min(t1, g0 / (g0 - g1));
          });
          if (t1 - t0 < 1e-3 || step.s <= sf + 0.005) continue;
          const a: P2 = [p[0] + (q[0] - p[0]) * t0, p[1] + (q[1] - p[1]) * t0], b: P2 = [p[0] + (q[0] - p[0]) * t1, p[1] + (q[1] - p[1]) * t1];
          quad(at(a[0], a[1], step.s), at(b[0], b[1], step.s), at(b[0], b[1], sf), at(a[0], a[1], sf), [T[0] * -nu, -ny, T[2] * -nu], step.material);
        }
      });
    }
    if (st.ring) {
      const N: V3 = [f.nx, 0, f.nz], g = st.ring.glass;
      for (const piece of Array.isArray(g) ? subtractConvex(st.outline!, g) : subtractRects([[u0, y0], [u1, y0], [u1, y1], [u0, y1]], [g])) {
        const v3 = piece.map(([uu, yy]) => at(uu, yy, st.ring!.s));
        for (let k = 1; k + 1 < v3.length; k++) {
          const a = v3[0], b = v3[k], c = v3[k + 1], e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
          const nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
          if (nn[0] * N[0] + nn[2] * N[2] >= 0) push(st.ring.material, a, b, c); else push(st.ring.material, a, c, b);
        }
      }
    }
  }
  report.removedTriangles = removed.size;
  return {report, removed, added};
}
