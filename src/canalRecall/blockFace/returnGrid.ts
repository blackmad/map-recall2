/**
 * Painted windows on a block-face chunk's side return (lane blank-walls-20261212; feedback eb79eb08, Bilderdijkstraat
 * 133467's 5.8 m return facing 334 degrees, and 57364199, Kinkerstraat 76-84's 21.9 m Bilderdijkstraat side).
 *
 * A face models the street front. A corner pand's side wall then stood as one plain brick plane above the corner shop,
 * where the photographs show a window on every storey (10 of 10 street-facing chunk returns read against the panoramas,
 * blank-walls step 3). Large recipes paint such walls with the city look's shader window grid (buildingRecipe/
 * otherWalls.ts `window-grid`, cityLook `cityWindowGrid`); a return takes the same route:
 *
 *  - which walls: a side edge of the pand's footprint (rear.ts `rearEdges` flanks: within ~60 degrees of square to the
 *    frontage, the straight run at least RETURN_MIN_M long), on the part of it no neighbour stands against (face
 *    neighbours and every other BAG footprint, flankNeighbours.ts), seen from a street or path within RETURN_STREET_M
 *    (the blank-walls census's street test: rays square and +-30 degrees from the wall reach a routing centreline with no
 *    footprint in between), and carrying no glass already (a modelled second front, `KIT_FLANKS` rears);
 *  - not where a photograph says the return is blank: the face house's `returns.blank` (the evidence, a citation);
 *  - the grid follows the face's own front: its storey lines (the grid starts on top of the front's ground storey and
 *    its pitch is the mean of the upper storeys it covers, so every painted storey ends on the front's storey line) and
 *    its window width (the front's upper-storey glass width sets the bay pitch through the shader's window box). Whole
 *    windows only: the span holds a whole number of bays (the metre UVs are stretched by at most the rounding, so no
 *    window is cut by the corner or the rear end), and only whole storeys under the eaves and the wall top are painted;
 *  - the ground storey stays plain: a shop on the front does not wrap round the corner (a corner shop is cornerShop.ts's).
 *
 * Geometry: the return wall's triangles are clipped to the painted rectangle; the inside goes to its own mesh
 * (`shell/return-grid`, the wall's colour, metre UVs along the wall, material `windowGrid` + `chunkReturn`), the rest
 * stays where it was. No window triangle is added; the clip adds a handful of wall triangles per return.
 * Off (`CHUNK_RETURNS=0`): nothing here runs and every face compiles byte-identical.
 */
import fs from 'node:fs';
import * as T from 'three';
import type { BuildingFacts } from '../buildingRecipe/facts.ts';
import { pointInRing } from '../buildingRecipe/facts.ts';
import { lngLatToRd, NSGI_ALIGNMENT_M } from '../facade/rdNew.ts';
import { WINDOW_GRID_BAY_M, WINDOW_GRID_BOX, WINDOW_GRID_STOREY_M } from '../look/windowGridGlsl.ts';
import { rearEdges, wallAt } from './rear.ts';

/** A return shorter than this (free span) is not painted: a corner chamfer or a jog. */
export const RETURN_MIN_M = 3;
/** A return is painted when a street or path centreline is this close in front of it, unblocked. */
export const RETURN_STREET_M = 30;
/** The bay pitch the front's window width asks for, clamped to this range (m). */
export const RETURN_BAY_RANGE: readonly [number, number] = [2.2, 4.0];
const PARTY_TOL_M = 0.12, PLANE_TOL_M = 0.15, SAMPLE_M = 0.25;

export interface ReturnEdgeReport {
  lengthM: number;
  /** Compass bearing the wall faces (degrees). */
  facesDeg: number;
  /** The free (unshared) span painted, m; 0 when skipped. */
  spanM: number;
  bays: number;
  storeys: number;
  windows: number;
  /** Bay pitch drawn (m) and the storey pitch (m). */
  bayM?: number;
  storeyM?: number;
  /** The front's window as the grid draws it (material extras); absent: the stock grid window. */
  grid?: { windowGridW: number; windowGridH: number };
  streetM?: number;
  street?: string;
  skipped?: 'shared' | 'short' | 'no-street' | 'glazed' | 'no-wall' | 'no-storey' | 'photo-blank';
}
export interface ReturnReport { pandId: string; edges: ReturnEdgeReport[]; windows: number; trianglesAdded: number; blankEvidence?: string }

export interface ReturnOptions {
  /** Face neighbours' facts (party walls inside the face). */
  neighbours: readonly BuildingFacts[];
  /** RD rings of every other building near the pand (flankNeighbours.ts `outsideRings`). */
  outside: readonly (readonly number[])[][];
  /** Street and path centrelines in RD with their names (`streetSegmentsRD`). */
  streets: readonly StreetSeg[];
  storeyHeightsM: readonly number[];
  eavesM: number;
  /** The house's `returns.blank` evidence: a photograph shows the return blank. */
  blank?: string;
}

export type StreetSeg = { a: [number, number]; b: [number, number]; name: string };

let streetCache: StreetSeg[] | null = null;
/** Routing centrelines (streets-routing.json, `path` as [lat, lng]) in the facts' RD datum. */
export function streetSegmentsRD(file = 'public/data/extracts/amsterdam/streets-routing.json'): StreetSeg[] {
  if (streetCache) return streetCache;
  const rd = (lat: number, lng: number): [number, number] => { const r = lngLatToRd([lng, lat]); return [r.x - NSGI_ALIGNMENT_M.east, r.y - NSGI_ALIGNMENT_M.north]; };
  const out: StreetSeg[] = [];
  for (const s of JSON.parse(fs.readFileSync(file, 'utf8')) as { name?: string; highway?: string; path: [number, number][] }[])
    for (let i = 0; i + 1 < s.path.length; i++) out.push({ a: rd(s.path[i][0], s.path[i][1]), b: rd(s.path[i + 1][0], s.path[i + 1][1]), name: s.name || `(${s.highway ?? 'path'})` });
  return (streetCache = out);
}

const segDistance = (p: readonly number[], a: readonly number[], b: readonly number[]) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
};
/** Ray (o + t d, t in (0.05, maxT)) against a segment: t or Infinity. */
function rayT(o: readonly number[], d: readonly number[], a: readonly number[], b: readonly number[], maxT: number): number {
  const ex = b[0] - a[0], ey = b[1] - a[1], den = d[0] * ey - d[1] * ex;
  if (Math.abs(den) < 1e-12) return Infinity;
  const t = ((a[0] - o[0]) * ey - (a[1] - o[1]) * ex) / den, s = ((a[0] - o[0]) * d[1] - (a[1] - o[1]) * d[0]) / den;
  return t > 0.05 && t < maxT && s >= 0 && s <= 1 ? t : Infinity;
}

/** The nearest street seen square or +-30 degrees from three points of a span, no footprint in between. */
export function streetSeen(points: readonly (readonly number[])[], n: readonly number[], streets: readonly StreetSeg[], blockers: readonly (readonly number[])[][], maxM = RETURN_STREET_M): { m: number; name: string } | null {
  const c = points[Math.floor(points.length / 2)], r = maxM + 5;
  const near = streets.filter(s => segDistance(c, s.a, s.b) < r + Math.hypot(points[0][0] - c[0], points[0][1] - c[1]));
  const blockEdges = blockers.flatMap(ring => ring.map((p, i) => [p, ring[(i + 1) % ring.length]] as const))
    .filter(([p, q]) => segDistance(c, p, q) < r + 30);
  let best: { m: number; name: string } | null = null;
  for (const p of points) for (const deg of [0, 30, -30]) {
    const a = deg * Math.PI / 180, d = [n[0] * Math.cos(a) - n[1] * Math.sin(a), n[0] * Math.sin(a) + n[1] * Math.cos(a)], o = [p[0] + n[0] * 0.3, p[1] + n[1] * 0.3];
    let hit = Infinity, name = '';
    for (const s of near) { const t = rayT(o, d, s.a, s.b, maxM); if (t < hit) { hit = t; name = s.name; } }
    if (!(hit < maxM)) continue;
    if (blockEdges.some(([q, w]) => rayT(o, d, q, w, hit) < hit)) continue;
    if (!best || hit < best.m) best = { m: hit, name };
  }
  return best;
}

/** Longest run of free samples along a..b: [s0, s1] in metres from a, or null. */
export function freeSpan(a: readonly number[], b: readonly number[], n: readonly number[], blocked: (p: number[]) => boolean, stepM = SAMPLE_M): [number, number] | null {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(len / stepM));
  let best: [number, number] | null = null, start = -1;
  for (let i = 0; i <= k + 1; i++) {
    const s = Math.min(len, i * len / k), free = i <= k && !blocked([a[0] + (b[0] - a[0]) * s / len, a[1] + (b[1] - a[1]) * s / len]);
    if (free && start < 0) start = i;
    if (!free && start >= 0) {
      const s0 = start * len / k, s1 = (i - 1) * len / k;
      if (!best || s1 - s0 > best[1] - best[0]) best = [s0, s1];
      start = -1;
    }
  }
  return best && best[1] - best[0] > 0 ? best : null;
}

/** The front's upper-storey window width (m): glass facing `fn` (local x,z) in the band [y0, y1], merged into openings. */
export function frontWindowWidth(group: T.Object3D, fn: readonly number[], y0: number, y1: number): number | null {
  const t = [fn[1], -fn[0]], spans: [number, number][] = [];
  group.updateMatrixWorld(true);
  const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], e1 = new T.Vector3(), e2 = new T.Vector3();
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || o.userData.surface !== 'glass') return;
    const g = o.geometry as T.BufferGeometry, pos = g.getAttribute('position'), idx = g.index, count = idx ? idx.count : pos.count;
    for (let k = 0; k + 2 < count; k += 3) {
      for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(pos, idx ? idx.getX(k + j) : k + j).applyMatrix4(o.matrixWorld);
      e1.subVectors(v[1], v[0]); e2.subVectors(v[2], v[0]); const nn = e1.cross(e2).normalize();
      if (nn.x * fn[0] + nn.z * fn[1] < 0.9) continue;
      const cy = (v[0].y + v[1].y + v[2].y) / 3; if (cy < y0 || cy > y1) continue;
      const along = v.map(q => q.x * t[0] + q.z * t[1]);
      spans.push([Math.min(...along), Math.max(...along)]);
    }
  });
  if (!spans.length) return null;
  spans.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const s of spans) { const l = merged[merged.length - 1]; if (l && s[0] <= l[1] + 0.05) l[1] = Math.max(l[1], s[1]); else merged.push([...s]); }
  const widths = merged.map(s => s[1] - s[0]).filter(w => w >= 0.4 && w <= 3).sort((a, b) => a - b);
  return widths.length ? widths[Math.floor(widths.length / 2)] : null;
}

/**
 * The front's upper windows as the return's grid draws them (lane blank-walls pass 4). A window is one opening of the
 * front (`opening/<id>/frame|pane|bar|grille` meshes; shop and door openings skipped) facing `fn` with its middle
 * between y0 and y1: its outer box, frame included, is what the grid's box is. Returns the median opening width and
 * height (m) and the front's frame colour (#rrggbb as the material holds it): the colour covering the most area among
 * those openings' frame meshes. Null fields when the front shows no such opening.
 */
export function frontWindowLook(group: T.Object3D, fn: readonly number[], y0: number, y1: number): { widthM: number | null; heightM: number | null; frame: string | null } {
  const t = [fn[1], -fn[0]], boxes = new Map<string, { a0: number; a1: number; y0: number; y1: number }>(), frameArea = new Map<string, number>();
  group.updateMatrixWorld(true);
  const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], e1 = new T.Vector3(), e2 = new T.Vector3();
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material)) return;
    const m = /(?:^|\/)opening\/([^/]+)\/(frame|pane|bar|grille)(?:-\w+)?$/.exec(o.name);
    if (!m || /shop|door/.test(m[1])) return;
    const id = o.name.slice(0, o.name.lastIndexOf('/')), mat = o.material as T.MeshStandardMaterial, isFrame = m[2] === 'frame' && !!mat.color;
    const g = o.geometry as T.BufferGeometry, pos = g.getAttribute('position'), idx = g.index, count = idx ? idx.count : pos.count;
    for (let k = 0; k + 2 < count; k += 3) {
      for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(pos, idx ? idx.getX(k + j) : k + j).applyMatrix4(o.matrixWorld);
      e1.subVectors(v[1], v[0]); e2.subVectors(v[2], v[0]); const c = e1.clone().cross(e2), area = c.length() / 2, nn = c.normalize();
      if (nn.x * fn[0] + nn.z * fn[1] < 0.9) continue;
      const along = v.map(q => q.x * t[0] + q.z * t[1]), ys = v.map(q => q.y);
      const bx = boxes.get(id) ?? { a0: Infinity, a1: -Infinity, y0: Infinity, y1: -Infinity };
      bx.a0 = Math.min(bx.a0, ...along); bx.a1 = Math.max(bx.a1, ...along); bx.y0 = Math.min(bx.y0, ...ys); bx.y1 = Math.max(bx.y1, ...ys);
      boxes.set(id, bx);
      if (isFrame) { const hex = `#${mat.color.getHexString()}`, key = `${id}|${hex}`; frameArea.set(key, (frameArea.get(key) ?? 0) + area); }
    }
  });
  const inBand = [...boxes].filter(([, b]) => { const cy = (b.y0 + b.y1) / 2; return cy >= y0 && cy <= y1 && b.a1 - b.a0 >= 0.4 && b.a1 - b.a0 <= 3 && b.y1 - b.y0 >= 0.5; });
  const ids = new Set(inBand.map(([id]) => id)), colour = new Map<string, number>();
  for (const [key, area] of frameArea) { const [id, hex] = key.split('|'); if (ids.has(id)) colour.set(hex, (colour.get(hex) ?? 0) + area); }
  const median = (xs: number[]) => { xs.sort((a, b) => a - b); return xs.length ? xs[Math.floor(xs.length / 2)] : null; };
  return {
    widthM: median(inBand.map(([, b]) => b.a1 - b.a0)),
    heightM: median(inBand.map(([, b]) => b.y1 - b.y0)),
    frame: [...colour].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  };
}

/**
 * The narrowest front window (over the return's bay) a return copies. Below it the front's median opening is one
 * narrow light, and one per bay draws a lone slit with wide wall between where the building has groups or wide
 * windows: the 2026-12-12 blind read picked the stock window at kinker-56-84 0363100012152566 (both edges, 0.300 and
 * 0.260: 0.63 m lights at 0.45-0.64 m piers on a 2.1-2.4 m bay, "narrow slits, much too thin"; the Xenos side has
 * wide white-framed windows). It also stops evertsen-91-135 0363100012096363's 3.41 m edge (0.338). The front's
 * window won at 0.498-0.612 (bilder-133467 133467, kinker 236441, evertsen 070651 and 085815).
 */
export const RETURN_GRID_MIN_WIDTH = 0.35;
/** The extras a return writes for a front window of widthM x heightM over its bay and storey; null keeps the stock box. */
export function returnGridExtras(widthM: number | null, heightM: number | null, bayM: number, storeyM: number): { windowGridW: number; windowGridH: number } | null {
  if (!widthM || !heightM) return null;
  const w = +(widthM / bayM).toFixed(3), h = +(heightM / storeyM).toFixed(3);
  return w >= RETURN_GRID_MIN_WIDTH && w < 0.9 && h > 0.1 && h < 0.9 ? { windowGridW: w, windowGridH: h } : null;
}

/**
 * `RETURN_GRID_EXTRAS=0` (node; globalThis.__canalRecallReturnGridExtras = false): returns are painted without the
 * front's window extras, exactly as before lane blank-walls pass 4 (the comparison compile).
 */
export function returnGridExtrasOn(): boolean {
  const g = globalThis as { __canalRecallReturnGridExtras?: boolean; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallReturnGridExtras === 'boolean') return g.__canalRecallReturnGridExtras;
  return g.process?.env?.RETURN_GRID_EXTRAS !== '0';
}

type V3 = [number, number, number];
/** Clip a convex polygon (3D points) to f(v) >= 0 (f linear along edges). */
function clipPoly(poly: V3[], f: (v: V3) => number): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
    if (fp >= 0) out.push(p);
    if ((fp >= 0) !== (fq >= 0)) { const u = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u]); }
  }
  return out;
}
const fan = (poly: V3[]): V3[][] => {
  const out: V3[][] = [];
  for (let i = 1; i + 1 < poly.length; i++) {
    const a = poly[0], b = poly[i], c = poly[i + 1];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 1e-6) out.push([a, b, c]);
  }
  return out;
};

/** Split one triangle by a rectangle in (s, y): [inside pieces, outside pieces]. */
export function splitTriangle(tri: V3[], sOf: (v: V3) => number, rect: { s0: number; s1: number; y0: number; y1: number }): [V3[][], V3[][]] {
  const halves: ((v: V3) => number)[] = [v => sOf(v) - rect.s0, v => rect.s1 - sOf(v), v => v[1] - rect.y0, v => rect.y1 - v[1]];
  let rest: V3[] = tri;
  const outside: V3[][] = [];
  for (const h of halves) {
    if (rest.length < 3) break;
    outside.push(...fan(clipPoly(rest, v => -h(v))));
    rest = clipPoly(rest, h);
  }
  return [rest.length >= 3 ? fan(rest) : [], outside];
}

const compass = (n: readonly number[]) => Math.round(((Math.atan2(n[0], n[1]) * 180 / Math.PI) + 360) % 360);

/**
 * Paint the pand's street-facing side returns (recipe-local group: x east, z south of `anchorRD`, y up). Mutates the
 * shell wall meshes it clips and adds one `shell/return-grid` mesh per painted return.
 */
export function addReturnGrid(group: T.Group, facts: BuildingFacts, anchorRD: [number, number], opts: ReturnOptions): ReturnReport {
  const report: ReturnReport = { pandId: facts.pandId, edges: [], windows: 0, trianglesAdded: 0, ...(opts.blank ? { blankEvidence: opts.blank } : {}) };
  const local = (p: readonly number[]): [number, number] => [p[0] - anchorRD[0], anchorRD[1] - p[1]];
  const nbRings = opts.neighbours.flatMap(f => f.surveyFootprintPolygonsRD.map(p => p[0]));
  const nbEdges = nbRings.flatMap(r => r.map((p, i) => [p, r[(i + 1) % r.length]] as const));
  const outEdges = opts.outside.flatMap(r => r.map((p, i) => [p, r[(i + 1) % r.length]] as const));
  const ownRings = facts.surveyFootprintPolygonsRD.map(p => p[0]);
  // Floors: the ground storey (with a sub-1.5 m basement under it) stays plain; the grid starts on its top.
  const h = opts.storeyHeightsM, groundN = h[0] < 1.5 ? 2 : 1, y0 = h.slice(0, groundN).reduce((s, x) => s + x, 0), uppers = h.slice(groundN);
  for (const e of rearEdges(facts, { flanks: { outside: opts.outside } }).filter(x => x.flank)) {
    const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), base: ReturnEdgeReport = { lengthM: +len.toFixed(2), facesDeg: compass(e.n), spanM: 0, bays: 0, storeys: 0, windows: 0 };
    const at = (s: number) => [e.a[0] + (e.b[0] - e.a[0]) * s / len, e.a[1] + (e.b[1] - e.a[1]) * s / len];
    if (opts.blank) { report.edges.push({ ...base, skipped: 'photo-blank' }); continue; }
    const blocked = (p: number[]) => nbEdges.some(([q, w]) => segDistance(p, q, w) <= PARTY_TOL_M) || outEdges.some(([q, w]) => segDistance(p, q, w) <= PARTY_TOL_M)
      || nbRings.some(r => pointInRing([p[0] + e.n[0] * 0.15, p[1] + e.n[1] * 0.15], r as any))
      || opts.outside.some(r => [0.15, 1].some(k => pointInRing([p[0] + e.n[0] * k, p[1] + e.n[1] * k], r as any)));
    const span = freeSpan(e.a, e.b, e.n, blocked);
    if (!span) { report.edges.push({ ...base, skipped: 'shared' }); continue; }
    const [sa, sb] = span, spanM = sb - sa;
    if (spanM < RETURN_MIN_M) { report.edges.push({ ...base, spanM: +spanM.toFixed(2), skipped: 'short' }); continue; }
    const seen = streetSeen([0.15, 0.5, 0.85].map(k => at(sa + spanM * k)), e.n, opts.streets, [...opts.outside, ...nbRings, ...ownRings]);
    if (!seen) { report.edges.push({ ...base, spanM: +spanM.toFixed(2), skipped: 'no-street' }); continue; }
    const street = { streetM: +seen.m.toFixed(1), street: seen.name };
    // Local frame of the wall.
    const la = local(e.a), lb = local(e.b), d = [(lb[0] - la[0]) / len, (lb[1] - la[1]) / len], nL = [e.n[0], -e.n[1]];
    const sOf = (v: V3) => (v[0] - la[0]) * d[0] + (v[2] - la[1]) * d[1], offOf = (v: V3) => (v[0] - la[0]) * nL[0] + (v[2] - la[1]) * nL[1];
    // Wall top along the span (a gable or a lower wing), measured on the shell that stands there.
    const tops = [0.05, 0.25, 0.5, 0.75, 0.95].map(k => { const s = sa + spanM * k; return wallAt(group, [la[0] + d[0] * s, la[1] + d[1] * s], nL as [number, number]); }).filter(w => Number.isFinite(w.off));
    if (!tops.length) { report.edges.push({ ...base, spanM: +spanM.toFixed(2), ...street, skipped: 'no-wall' }); continue; }
    const top = Math.min(opts.eavesM, ...tops.map(w => w.top));
    let k = 0, y1 = y0;
    while (k < uppers.length && y1 + uppers[k] <= top + 0.05) { y1 += uppers[k]; k++; }
    if (!k) { report.edges.push({ ...base, spanM: +spanM.toFixed(2), ...street, skipped: 'no-storey' }); continue; }
    const storeyM = (y1 - y0) / k;
    // Glass already on this wall (a modelled side front, KIT_FLANKS rears): leave it.
    let glazed = false;
    group.updateMatrixWorld(true);
    group.traverse(o => {
      if (glazed || !(o instanceof T.Mesh) || o.userData.surface !== 'glass') return;
      const g = o.geometry as T.BufferGeometry, pos = g.getAttribute('position'), idx = g.index, count = idx ? idx.count : pos.count, q = new T.Vector3();
      for (let i = 0; i < count && !glazed; i++) {
        q.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld);
        const v: V3 = [q.x, q.y, q.z], s = sOf(v);
        if (Math.abs(offOf(v)) < 0.4 && s > sa && s < sb && v[1] > y0) glazed = true;
      }
    });
    if (glazed) { report.edges.push({ ...base, spanM: +spanM.toFixed(2), ...street, skipped: 'glazed' }); continue; }
    // Bay pitch from the front's window width (the shader's window is WINDOW_GRID_BOX x0..x1 of its bay).
    const f = facts.fronts[0].outwardNormalRD, fl = Math.hypot(f[0], f[1]), fL = [f[0] / fl, -f[1] / fl];
    const win = frontWindowWidth(group, fL, y0, y0 + (uppers[0] ?? 3)), look = returnGridExtrasOn() ? frontWindowLook(group, fL, y0, y0 + (uppers[0] ?? 3)) : null;
    const want = win ? Math.min(RETURN_BAY_RANGE[1], Math.max(RETURN_BAY_RANGE[0], win / (WINDOW_GRID_BOX.x1 - WINDOW_GRID_BOX.x0))) : WINDOW_GRID_BAY_M;
    let bays = Math.max(1, Math.round(spanM / want));
    if (spanM / bays > RETURN_BAY_RANGE[1]) bays++;
    else if (bays > 1 && spanM / bays < RETURN_BAY_RANGE[0] * 0.8) bays--;
    const bayM = spanM / bays;
    const rect = { s0: sa, s1: sb, y0, y1 }, su = WINDOW_GRID_BAY_M / bayM, sv = WINDOW_GRID_STOREY_M / storeyM;
    // Clip the shell wall triangles of this plane.
    const gridPos: number[] = [], gridNrm: number[] = [];
    let colour: T.Color | null = null, added = 0;
    const meshes: T.Mesh[] = [];
    group.traverse(o => { if (o instanceof T.Mesh && o.userData.surface === 'wall' && /^shell\//.test(o.name) && !Array.isArray(o.material)) meshes.push(o); });
    for (const m of meshes) {
      const g0 = m.geometry as T.BufferGeometry, g = g0.index ? g0.toNonIndexed() : g0, pos = g.getAttribute('position'), nrm = g.getAttribute('normal');
      const toWorld = m.matrixWorld, toLocal = toWorld.clone().invert(), q = new T.Vector3();
      const keepPos: number[] = [], keepNrm: number[] = [];
      let touched = false;
      for (let t = 0; t + 2 < pos.count; t += 3) {
        const tri = [0, 1, 2].map(j => { q.fromBufferAttribute(pos, t + j).applyMatrix4(toWorld); return [q.x, q.y, q.z] as V3; });
        const u = [tri[1][0] - tri[0][0], tri[1][1] - tri[0][1], tri[1][2] - tri[0][2]], w = [tri[2][0] - tri[0][0], tri[2][1] - tri[0][1], tri[2][2] - tri[0][2]];
        const cx = u[1] * w[2] - u[2] * w[1], cy = u[2] * w[0] - u[0] * w[2], cz = u[0] * w[1] - u[1] * w[0], cl = Math.hypot(cx, cy, cz) || 1;
        const ss = tri.map(sOf), ys = tri.map(v => v[1]);
        const on = (cx * nL[0] + cz * nL[1]) / cl >= 0.9 && tri.every(v => Math.abs(offOf(v)) <= PLANE_TOL_M)
          && Math.max(...ss) > sa + 1e-6 && Math.min(...ss) < sb - 1e-6 && Math.max(...ys) > y0 + 1e-6 && Math.min(...ys) < y1 - 1e-6;
        const ownN = nrm ? [0, 1, 2].map(j => [nrm.getX(t + j), nrm.getY(t + j), nrm.getZ(t + j)]) : null;
        const pushLocal = (out: number[], outN: number[], piece: V3[], nn: number[][] | null) => piece.forEach((v, j) => {
          q.set(v[0], v[1], v[2]).applyMatrix4(toLocal); out.push(q.x, q.y, q.z);
          const n0 = nn ? nn[j] : [cx / cl, cy / cl, cz / cl]; outN.push(n0[0], n0[1], n0[2]);
        });
        if (!on) { pushLocal(keepPos, keepNrm, tri, ownN); continue; }
        touched = true; colour ??= ((m.material as T.MeshStandardMaterial).color ?? new T.Color('#8a5a44')).clone();
        const [inside, outside] = splitTriangle(tri, sOf, rect);
        for (const p of outside) pushLocal(keepPos, keepNrm, p, null);
        // The grid mesh lives in the group's frame (identity matrix under the group).
        for (const p of inside) for (const v of p) { gridPos.push(...v); gridNrm.push(cx / cl, cy / cl, cz / cl); }
        added += inside.length + outside.length - 1;
      }
      if (!touched) { if (g !== g0) g.dispose(); continue; }
      const ng = new T.BufferGeometry();
      ng.setAttribute('position', new T.Float32BufferAttribute(keepPos, 3));
      ng.setAttribute('normal', new T.Float32BufferAttribute(keepNrm, 3));
      if (g !== g0) g.dispose();
      g0.dispose(); m.geometry = ng;
    }
    if (!gridPos.length || !colour) { report.edges.push({ ...base, spanM: +spanM.toFixed(2), ...street, skipped: 'no-wall' }); continue; }
    const uv: number[] = [];
    for (let i = 0; i < gridPos.length; i += 3) { const v: V3 = [gridPos[i], gridPos[i + 1], gridPos[i + 2]]; uv.push((sOf(v) - sa) * su, (v[1] - y0) * sv); }
    const gg = new T.BufferGeometry();
    gg.setAttribute('position', new T.Float32BufferAttribute(gridPos, 3));
    gg.setAttribute('normal', new T.Float32BufferAttribute(gridNrm, 3));
    gg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const mat = new T.MeshStandardMaterial({ color: colour, roughness: 0.9 });
    // The front's own window in the grid (lane blank-walls pass 4): width over the bay and height over the storey, as
    // material extras the city look reads as uniforms (windowGridGlsl.ts windowGridLook); the frame keeps the stock
    // colour. Absent (returnGridExtras null), the shader draws WINDOW_GRID_BOX.
    const extras = look ? returnGridExtras(look.widthM, look.heightM, bayM, storeyM) : null;
    mat.userData = { windowGrid: true, chunkReturn: true, ...(extras ?? {}) };
    const mesh = new T.Mesh(gg, mat);
    mesh.name = 'shell/return-grid'; mesh.userData = { component: 'shell', surface: 'wall', pandId: facts.pandId, chunkReturn: true };
    const inv = (group.matrixWorld.clone()).invert(); mesh.applyMatrix4(inv); group.add(mesh);
    const windows = bays * k;
    report.windows += windows; report.trianglesAdded += added;
    report.edges.push({ ...base, spanM: +spanM.toFixed(2), bays, storeys: k, windows, bayM: +bayM.toFixed(2), storeyM: +storeyM.toFixed(2), ...street, ...(extras ? { grid: extras } : {}) });
  }
  return report;
}
