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
 *  - upper storeys only where a panorama shows windows (round 53, `RETURN_UPPER_READS=0` off): the house's
 *    `returns.upper` read for that street is `windows` (its `perStorey`, when counted, is the bay count); a `blank`,
 *    `unseen` or absent read leaves the row's plain wall and copies no ground (a stated ground still draws);
 *  - the grid follows the face's own front: its storey lines (the grid starts on top of the front's ground storey and
 *    its pitch is the mean of the upper storeys it covers, so every painted storey ends on the front's storey line) and
 *    its window width (the front's upper-storey glass width sets the bay pitch through the shader's window box). Whole
 *    windows only: the span holds a whole number of bays (the metre UVs are stretched by at most the rounding, so no
 *    window is cut by the corner or the rear end), and only whole storeys under the eaves and the wall top are painted;
 *  - the ground storey (pass 5, `RETURN_GROUND=0` off: plain, as pass 4): a shop already on the return (kitRetail's
 *    corner shop) keeps it as it is; else the house's stated `returns.ground` (a panorama read: openings from the corner,
 *    finish, evidence) when it has one; else the front's own residential ground copied (returnGroundPlan), with one door
 *    per return unless the pand's ground has a door more often than every RETURN_DOOR_SPACING_M (returnDoorCap).
 *
 * Geometry: the return wall's triangles are clipped to the painted rectangle; the inside goes to its own mesh
 * (`shell/return-grid`, the wall's colour, metre UVs along the wall, material `windowGrid` + `chunkReturn`), the rest
 * stays where it was. No window triangle is added; the clip adds a handful of wall triangles per return.
 * Since 22 December 2026 the grid only says where the windows go: each is a real hole with frame and glass (`returnRealWindowsOn`).
 * Off (`CHUNK_RETURNS=0`): nothing here runs and every face compiles byte-identical.
 */
import fs from 'node:fs';
import * as T from 'three';
import type { BuildingFacts } from '../buildingRecipe/facts.ts';
import { pointInRing } from '../buildingRecipe/facts.ts';
import { lngLatToRd, NSGI_ALIGNMENT_M, rdToLngLat } from '../facade/rdNew.ts';
import { WINDOW_GRID_BAY_M, WINDOW_GRID_BOX, WINDOW_GRID_STOREY_M, windowGridDefaults, windowGridLook } from '../look/windowGridGlsl.ts';
import { rearEdges, wallAt } from './rear.ts';
import { swatch } from '../buildingRecipe/intent.ts';
import { SUNLIT_WHITE_LUMA } from '../look/measuredWhitePoints.ts';
import type { ReturnGroundStatement, ReturnUpperStatement, ReturnWallStatement } from './intent.ts';

/** A return shorter than this (free span) is not painted: a corner chamfer or a jog. */
export const RETURN_MIN_M = 3;
/** Sample pitch (m) of the wall top along a return with a low wing on part of it (returnPartSpanOn). */
export const RETURN_PART_STEP_M = 0.5;
/** A return is painted when a street or path centreline (including across a canal) is this close in front of it, unblocked. */
export const RETURN_STREET_M = 45;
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
  /** The grid's frame colour (pass 5, returnFrameHex); absent: the stock frame. */
  frame?: string;
  /** The ground storey (pass 5): what it copies from the front, or why it stays plain. */
  ground?: ReturnGroundReport;
  streetM?: number;
  street?: string;
  /** The painted span's middle (lng, lat), for the panorama read of `returns.ground` (pass 5). */
  midLngLat?: [number, number];
  skipped?: 'shared' | 'short' | 'no-street' | 'glazed' | 'no-wall' | 'no-storey' | 'photo-blank' | 'upper-blank' | 'upper-unseen' | 'upper-unread';
  /** The upper storeys' read (round 53, `returns.upper`): what the panorama shows and its receipt; absent with the flag off. */
  upper?: { read: ReturnUpperStatement['read'] | 'unread'; pano?: string; perStorey?: number };
  /** The return wall's stated colour (round 54, `returns.wall`): finish, the raw colour and its panorama. */
  wall?: { finish: ReturnWallStatement['finish']; colour: string; pano: string; notDrawn?: string };
}
export interface ReturnReport { pandId: string; edges: ReturnEdgeReport[]; windows: number; trianglesAdded: number; blankEvidence?: string; /** Triangles of the upper windows and the cuts they make in the wall (their own budget, compile.ts). */ windowTriangles?: number }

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
  /** The pand's fronts (compile order), for the return's ground storey (pass 5, returnGroundPlan). Absent: plain ground. */
  fronts?: readonly ReturnFrontRef[];
  /** The frame colour the grid draws (returnFrameHex of the face's palette); absent: the stock frame. */
  frame?: string | null;
  /** The house's `returns.ground`: the ground storeys a panorama shows (round 2); a stated ground wins over the copied one. */
  ground?: readonly ReturnGroundStatement[];
  /** The house's `returns.upper`: what a panorama shows of the upper storeys (round 53); the grid draws only on `windows`. */
  upper?: readonly ReturnUpperStatement[];
  /** The house's `returns.wall`: the return wall's own measured colour (round 54); absent: the front's wall. */
  wall?: readonly ReturnWallStatement[];
  /** The house's `returns.partSpan` citation: a return with a low wing on part of its flank draws on the longest run that
   *  reaches the first upper storey (returnPartSpanOn). Absent: 'no-storey', as before. */
  partSpan?: string;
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

/**
 * `RETURN_GROUND=0` (node; globalThis.__canalRecallReturnGround = false): returns compile exactly as before lane
 * return-ground (pass 5): plain ground storey, stock frame colour, the wall's tint without its measured white point.
 */
export function returnGroundOn(): boolean {
  const g = globalThis as { __canalRecallReturnGround?: boolean; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallReturnGround === 'boolean') return g.__canalRecallReturnGround;
  return g.process?.env?.RETURN_GROUND !== '0';
}

/**
 * `RETURN_UPPER_READS=0` (node; globalThis.__canalRecallReturnUpperReads = false): the grid paints every free return as
 * before round 53. On (the default): only a return whose `returns.upper` read is `windows` takes the grid (and a copied
 * ground: a residential flank); a blank, unseen or unread return keeps the row's plain wall, a stated ground aside.
 */
export function returnUpperReadsOn(): boolean {
  const g = globalThis as { __canalRecallReturnUpperReads?: boolean; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallReturnUpperReads === 'boolean') return g.__canalRecallReturnUpperReads;
  return g.process?.env?.RETURN_UPPER_READS !== '0';
}

/**
 * A house's `returns.partSpan` (lane pch-20261217; feedback 428d7b28, P.C. Hooftstraat 99 Balenciaga's 22 m Van Baerlestraat
 * flank: the 13.5 m main block's wall drew with no window because a 4.3 m wing stands behind it on the same flank): a return
 * whose lowest wall top along its free span stands under the first upper storey takes the grid on the longest run of the
 * span whose wall reaches it (at least RETURN_MIN_M). Without the statement such a return draws no grid ('no-storey'), and
 * a return that drew a grid is unchanged either way. `RETURN_PART_SPAN=0` (node; globalThis.__canalRecallReturnPartSpan =
 * false) ignores the statement.
 */
export function returnPartSpanOn(): boolean {
  const g = globalThis as { __canalRecallReturnPartSpan?: boolean; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallReturnPartSpan === 'boolean') return g.__canalRecallReturnPartSpan;
  return g.process?.env?.RETURN_PART_SPAN !== '0';
}

/** The longest run of `ok` samples (index ranges, inclusive), or null. */
export function longestRun(ok: readonly boolean[]): [number, number] | null {
  let best: [number, number] | null = null, start = -1;
  for (let i = 0; i <= ok.length; i++) {
    if (i < ok.length && ok[i]) { if (start < 0) start = i; continue; }
    if (start >= 0 && (!best || i - 1 - start > best[1] - best[0])) best = [start, i - 1];
    start = -1;
  }
  return best;
}

/**
 * `RETURN_WALL_COLOUR=0` (node; globalThis.__canalRecallReturnWallColour = false): a return keeps its front's wall
 * material as before round 54. On (the default): a return with a `returns.wall` statement for its street draws that
 * measured colour (brick over the brick cell, render as stucco) on its whole free span, grid and copied ground included.
 */
export function returnWallColourOn(): boolean {
  const g = globalThis as { __canalRecallReturnWallColour?: boolean; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallReturnWallColour === 'boolean') return g.__canalRecallReturnWallColour;
  return g.process?.env?.RETURN_WALL_COLOUR !== '0';
}

/** A stated return wall as a material: measured tint and its white point; a render is the stucco slot (returnSlot). */
export function returnWallMaterial(w: ReturnWallStatement): T.MeshStandardMaterial {
  const m = new T.MeshStandardMaterial({ color: w.colour, roughness: 0.9 });
  m.userData = { tintSource: 'measured', ...(w.whitePoint ? { tintWhitePoint: w.whitePoint.toLowerCase() } : {}) };
  return m;
}

/** The sunlit white a measured white frame is drawn at (sRGB byte; look/measuredWhitePoints.ts SUNLIT_WHITE_LUMA). */
export const RETURN_FRAME_WHITE = SUNLIT_WHITE_LUMA;
/** A frame hex this pale and this grey is a white frame as a photograph recorded it (HSL lightness, max-min chroma / 255). */
export const MEASURED_WHITE = { minL: 0.55, maxChroma: 0.13 } as const;
const hexRgb3 = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const lin = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const srgb = (c: number) => Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
/**
 * The frame colour a return's grid draws, from what the face states (pass 5). The fronts' `palette.frame` on the
 * measured faces is the strip's own reading of their white frames, at the strip's exposure: evertsen's #acab93 is the
 * very value recorded as `palette.whitePoint`, kinker-1985-infill's #a5aea1 one with no white point. Carried raw (pass 4,
 * cd9aed26fd) it drew a grey-khaki frame that the blind judge called cream against the photographs' white three times.
 * So a pale grey frame (MEASURED_WHITE: a white as some photograph or the kit's swatch recorded it) is drawn at the
 * sunlit white RETURN_FRAME_WHITE; a coloured hex frame on a face with a `whitePoint` is white-balanced against it (per
 * channel, in linear light); any other frame (cream paint, ochre, dark joinery) is drawn as stated. No stated frame:
 * null, the stock frame.
 */
export function returnFrameHex(frame: string | undefined | null, whitePoint?: string | null): string | null {
  if (!frame) return null;
  const hex = swatch(frame);
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return null;
  const rgb = hexRgb3(hex), mx = Math.max(...rgb), mn = Math.min(...rgb), l = (mx + mn) / 510;
  const pale = l >= MEASURED_WHITE.minL && (mx - mn) / 255 <= MEASURED_WHITE.maxChroma;
  // A white frame is its own white (balancing a kit white against a darker wall white point would overshoot to #ffffff:
  // baerle-14-18 'white' under #bbbfb1); a measured coloured hex is balanced against the face's white point; a named
  // swatch is a classification, not a reading, and is drawn as named.
  const ref = pale ? rgb : frame.startsWith('#') && whitePoint && /^#[0-9a-f]{6}$/i.test(whitePoint) ? hexRgb3(whitePoint) : null;
  if (!ref) return hex.toLowerCase();
  const target = lin(RETURN_FRAME_WHITE), out = rgb.map((v, c) => srgb(Math.min(1, lin(v) * target / Math.max(1e-4, lin(ref[c])))));
  return `#${out.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

/** A material's measured-tint userData (tintSource, tintWhitePoint), for a return cut from that wall. */
const measuredOf = (m: T.Material): Record<string, unknown> => m.userData?.tintSource === 'measured'
  ? { tintSource: 'measured', ...(typeof m.userData.tintWhitePoint === 'string' ? { tintWhitePoint: m.userData.tintWhitePoint } : {}) } : {};

/** A front of the pand as the return's ground reads it: its id (the `elevation/<id>` group) and whether its ground is a shop. */
export interface ReturnFrontRef { id: string; shop: boolean }
export type GroundBayKind = 'door' | 'window' | 'panel';
export interface ReturnGroundReport {
  /** The front whose ground the return copies. */
  front?: string;
  /** Bays from the corner along the return: d door, w window, p panel. */
  bays?: string;
  finish?: string;
  grid?: { windowGridW: number; windowGridH: number };
  /** Why the ground storey stays plain. */
  plain?: 'shop-front' | 'shop-on-return' | 'no-openings' | 'no-front';
  /** `stated`: the house's `returns.ground` (a panorama read); `front`: copied from the front. */
  source?: 'stated' | 'front';
  /** The stated ground's panorama and reader. */
  stated?: { pano: string; readBy: string };
  /** Copied grounds: the pand's ground doors per metre of front, and the door cap it gives (RETURN_DOOR_SPACING_M). */
  doorsPerM?: number;
  maxDoors?: number;
}

/**
 * The return's ground bays from its front's ground storey: `doors` doors and `windows` windows on the front. The doors
 * keep the front's share (at least one where the front has one and the return two bays or more; at most a third of the
 * bays, rounded up, and at most `maxDoors`, returnDoorCap), from the far end, away from the corner; the other bays are
 * windows when the front's ground has windows, else plain panels. Bay 0 is the bay at the corner.
 */
export function returnGroundBays(bays: number, doors: number, windows: number, maxDoors = Infinity): GroundBayKind[] {
  const out: GroundBayKind[] = Array.from({ length: bays }, () => (windows > 0 ? 'window' : 'panel'));
  if (!doors || bays < 2) return doors || windows ? out : out.map(() => 'panel');
  const n = Math.min(Math.max(1, maxDoors), Math.ceil(bays / 3), Math.max(1, Math.round(bays * doors / (doors + windows))));
  for (let k = 0; k < n; k++) out[bays - 1 - Math.floor(k * bays / n)] = 'door';
  return out;
}

/** A copied ground draws one door per return unless the pand's ground has doors closer than this (m of front per door). */
export const RETURN_DOOR_SPACING_M = 6;
/**
 * The door cap for a copied ground (round 2): `doors` residential doors on `frontM` metres of the pand's ground fronts.
 * One door or fewer per RETURN_DOOR_SPACING_M of front: one door on the return, however many bays the copied module
 * repeats (evertsen 085815's gate module, panel door panel, gave three). Denser: the front's density over the return's
 * span, `round(spanM * doors / frontM)`, at least one.
 */
export function returnDoorCap(doors: number, frontM: number, spanM: number): number {
  if (!doors || !(frontM > 0)) return 0;
  const perM = doors / frontM;
  return perM * RETURN_DOOR_SPACING_M <= 1 ? 1 : Math.max(1, Math.round(spanM * perM));
}

/** A stated ground's bays (`w d p`, from the corner). */
export function statedGroundBays(openings: string): GroundBayKind[] {
  return openings.trim().split(/\s+/).map(t => (t === 'd' ? 'door' : t === 'w' ? 'window' : 'panel'));
}

type Opening = { id: string; kind: 'door' | 'window' | 'shop'; a0: number; a1: number; y0: number; y1: number; leaf?: string; frameHex?: string };
/** The ground openings of one front (facing `fn`, middle between y0 and y1): shop glass, doors and windows with their boxes. */
function groundOpenings(root: T.Object3D, fn: readonly number[], y0: number, y1: number): Opening[] {
  const t = [fn[1], -fn[0]], boxes = new Map<string, Opening>(), v = new T.Vector3();
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material)) return;
    const m = /(?:^|\/)opening\/([^/]+)\/(frame|pane|bar|grille)(?:-\w+)?$/.exec(o.name);
    if (!m) return;
    // Ground-front panels, risers and transoms are wall, not openings (fit.ts groundFront ids `<gf>-panel`, `-riser`, `-transom`).
    const id = m[1], kind = /shop/.test(id) ? 'shop' : /transom|panel|blank|riser/.test(id) ? null : /door/.test(id) ? 'door' : 'window';
    if (!kind) return;
    const g = o.geometry as T.BufferGeometry, pos = g.getAttribute('position');
    const b = boxes.get(id) ?? { id, kind, a0: Infinity, a1: -Infinity, y0: Infinity, y1: -Infinity };
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      const a = v.x * t[0] + v.z * t[1]; b.a0 = Math.min(b.a0, a); b.a1 = Math.max(b.a1, a); b.y0 = Math.min(b.y0, v.y); b.y1 = Math.max(b.y1, v.y);
    }
    const mat = o.material as T.MeshStandardMaterial;
    if (m[2] === 'pane' && o.userData.surface === 'door' && mat.color) b.leaf = `#${mat.color.getHexString()}`;
    if (m[2] === 'frame' && mat.color) b.frameHex = `#${mat.color.getHexString()}`;
    boxes.set(id, b);
  });
  return [...boxes.values()].filter(b => { const c = (b.y0 + b.y1) / 2; return c >= y0 && c <= y1 && b.a1 - b.a0 >= 0.3; });
}

export interface ReturnGroundPlan {
  report: ReturnGroundReport;
  bays?: GroundBayKind[];
  /** The front's ground window (outer box, m), median. */
  window?: { widthM: number; heightM: number } | null;
  door?: { widthM: number; heightM: number; leaf: string; frame: string | null };
  /** The front's painted ground storey (`groundPaint`): its facing material; or a stated render. */
  finish?: { material: T.MeshStandardMaterial; hex: string };
  /** The ground's own bay pitch (m) where it differs from the grid's (a stated ground: span / its openings). */
  bayM?: number;
  /** The ground windows' frame colour where stated. */
  frame?: string;
  /** A stated ground's measured placement (returnStatedGround draws it as geometry, not the shader grid). */
  geom?: StatedGroundGeom;
}
/** A stated ground's heights (m above the ground storey's floor): sill, facing top (null: the storey top), transom row, plinth, band. */
export interface StatedGroundGeom { sillM: number; topM: number | null; transomM: number; plinthM: number; band: { heightM: number; colour: string } | null; lights: number; sideLightsM: number }
/** Stated-ground defaults: sill when unstated, the transom panes' pitch (m), the kit glass. */
export const STATED_GROUND = { sillM: 0.9, paneM: 0.45, glass: '#2a3a42', bandProudM: 0.06, mullionM: 0.07 } as const;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };

/**
 * What the return's ground storey draws (pass 5). A shop that turns the corner keeps the ground as it is today: that is
 * kitRetail's side-face evidence (BAG/OSM shop use on the side, read against the panoramas, kitRetail.ts
 * sideShopEvidence), drawn before the returns as cornerShop.ts glass on this wall, or any shop glass already on it. A
 * shop on the front at the corner is not evidence that it wraps (evertsen 085815: the shop ends at the corner and the
 * Hudsonhof side is houses). Otherwise the front nearest the corner gives its residential ground (see the ranking
 * below): the doors and windows of its ground storey (returnGroundBays), the window size, the door's size and leaf
 * colour, and its painted ground storey (a `wall` ground front's `colour`, `paintedStoreys` 0) as the return's finish.
 */
export function returnGroundPlan(group: T.Group, facts: BuildingFacts, e: { a: number[]; b: number[] },
  w: { sa: number; sb: number; y0: number; groundM: number; la: number[]; d: number[]; nL: number[]; sOf: (v: V3) => number; offOf: (v: V3) => number; fronts: readonly ReturnFrontRef[]; bays: number; stated?: ReturnGroundStatement }): ReturnGroundPlan {
  // The corner: the free span's end nearer the front line.
  const fr = facts.fronts.map(f => f.endpointsRD), nearFront = (p: number[]) => Math.min(...fr.map(([a, b]) => segDistance(p, a, b)));
  const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), at = (s: number) => [e.a[0] + (e.b[0] - e.a[0]) * s / len, e.a[1] + (e.b[1] - e.a[1]) * s / len];
  const cornerAtStart = nearFront(at(w.sa)) <= nearFront(at(w.sb)), sc = cornerAtStart ? w.sa : w.sb;
  const corner = [w.la[0] + w.d[0] * sc, w.la[1] + w.d[1] * sc];
  const yg0 = w.y0 - w.groundM;
  group.updateMatrixWorld(true);
  // Shop glass already on the return's ground (a corner shop drawn by kitRetail, a modelled side front).
  let onReturn = false;
  const v = new T.Vector3();
  group.traverse(o => {
    if (onReturn || !(o instanceof T.Mesh) || !(o.userData.component === 'cornerShop' || o.userData.surface === 'glass' || o.userData.surface === 'shop')) return;
    const g = o.geometry as T.BufferGeometry, pos = g.getAttribute('position'), idx = g.index, count = idx ? idx.count : pos.count;
    // Triangles facing out of the return (the front's own glass at the corner faces the street, not the return).
    for (let k = 0; k + 2 < count && !onReturn; k += 3) {
      const tri = [0, 1, 2].map(j => { v.fromBufferAttribute(pos, idx ? idx.getX(k + j) : k + j).applyMatrix4(o.matrixWorld); return [v.x, v.y, v.z] as V3; });
      const u = [0, 1, 2].map(c => tri[1][c] - tri[0][c]), q = [0, 1, 2].map(c => tri[2][c] - tri[0][c]);
      const nx = u[1] * q[2] - u[2] * q[1], nz = u[0] * q[1] - u[1] * q[0], nl = Math.hypot(nx, u[2] * q[0] - u[0] * q[2], nz) || 1;
      if (Math.abs(nx * w.nL[0] + nz * w.nL[1]) / nl < 0.9) continue;
      onReturn = tri.every(p => { const s = w.sOf(p); return Math.abs(w.offOf(p)) < 0.4 && s > w.sa - 0.05 && s < w.sb + 0.05 && p[1] < w.y0 + 0.05 && p[1] > yg0 - 0.1; });
    }
  });
  if (onReturn) return { report: { plain: 'shop-on-return' } };
  // The front at the corner: the elevation with a ground-storey vertex nearest the corner in plan. A shop front there
  // gives its residential openings (a shopfront's `residentialDoor`); with none, the pand's nearest front whose ground
  // is not a shop (evertsen 085815's Hudsonhof gate module) gives the ground.
  const fn = facts.fronts[0].outwardNormalRD, fl = Math.hypot(fn[0], fn[1]), fL = [fn[0] / fl, -fn[1] / fl];
  const ranked: { ref: ReturnFrontRef; root: T.Object3D; m: number; widthM: number; openings: Opening[] }[] = [];
  const tL = [fL[1], -fL[0]];
  for (const ref of w.fronts) {
    const root = group.getObjectByName(`elevation/${ref.id}`);
    if (!root) continue;
    let m = Infinity, a0 = Infinity, a1 = -Infinity;
    root.traverse(o => {
      if (!(o instanceof T.Mesh)) return;
      const pos = (o.geometry as T.BufferGeometry).getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        if (v.y < w.y0) { m = Math.min(m, Math.hypot(v.x - corner[0], v.z - corner[1])); const a = v.x * tL[0] + v.z * tL[1]; a0 = Math.min(a0, a); a1 = Math.max(a1, a); }
      }
    });
    ranked.push({ ref, root, m, widthM: Number.isFinite(a1 - a0) ? a1 - a0 : 0, openings: groundOpenings(root, fL, yg0, w.y0).filter(o => o.kind !== 'shop') });
  }
  ranked.sort((p, q) => p.m - q.m);
  const medianBox = (os: Opening[]) => { const ww = median(os.map(o => o.a1 - o.a0)), hh = median(os.map(o => o.y1 - o.y0)); return ww && hh ? { widthM: ww, heightM: hh } : null; };
  // A stated ground (the house's `returns.ground`, a panorama read) wins over the copied one: its openings, from the
  // corner, in equal bays over the span; its finish; the front's window and door sizes where the front has them.
  if (w.stated) {
    const st = w.stated, along = statedGroundBays(st.openings), all = ranked.flatMap(r => r.openings);
    const win = st.windowM ? { widthM: st.windowM[0], heightM: st.windowM[1] } : medianBox(all.filter(o => o.kind === 'window'));
    const door = st.doorM ? { widthM: st.doorM[0], heightM: st.doorM[1] } : medianBox(all.filter(o => o.kind === 'door'));
    const leaf = st.door ?? all.find(o => o.kind === 'door' && o.leaf)?.leaf ?? '#1e1e1e', dFrame = st.frame ?? all.find(o => o.kind === 'door' && o.frameHex)?.frameHex ?? null;
    let finish: ReturnGroundPlan['finish'];
    // A render is drawn like a painted ground storey (oudWest.ts paintStoreys): the wall's facing in the stated colour, as authored.
    if (st.finish === 'render' && st.colour) { const mat = new T.MeshStandardMaterial({ color: st.colour, roughness: 0.9 }); mat.userData = { tintSource: 'measured' }; finish = { material: mat, hex: st.colour.toLowerCase() }; }
    return {
      report: { source: 'stated', bays: along.map(k => k[0]).join(''), ...(finish ? { finish: finish.hex } : {}), stated: { pano: st.evidence.pano, readBy: st.evidence.readBy } },
      bays: cornerAtStart ? along : [...along].reverse(), bayM: (w.sb - w.sa) / along.length, window: win,
      ...(door ? { door: { ...door, leaf, frame: dFrame } } : {}), ...(finish ? { finish } : {}), ...(st.frame ? { frame: st.frame } : {}),
      geom: { sillM: st.sillM ?? STATED_GROUND.sillM, topM: st.topM ?? null, transomM: st.transomM ?? 0, plinthM: st.plinth?.heightM ?? 0, band: st.band ?? null, lights: st.lights ?? 1, sideLightsM: st.sideLightsM ?? 0 },
    };
  }
  if (!ranked.length) return { report: { plain: 'no-front' } };
  const best = !ranked[0].ref.shop || ranked[0].openings.length ? ranked[0] : ranked.find(r => !r.ref.shop);
  if (!best) return { report: { front: ranked[0].ref.id, plain: 'shop-front' } };
  const openings = best.openings;
  const doors = openings.filter(o => o.kind === 'door'), windows = openings.filter(o => o.kind === 'window');
  // The front's painted ground storey (fit.ts paintedStoreyId(0) facings, recoloured by oudWest.ts paintStoreys).
  let finish: ReturnGroundPlan['finish'];
  best.root.traverse(o => {
    if (finish || !(o instanceof T.Mesh) || Array.isArray(o.material) || !/(?:^|\/)facadeDetail\/bands\/painted-storey-s0\//.test(o.name)) return;
    const mat = o.material as T.MeshStandardMaterial; finish = { material: mat, hex: `#${mat.color.getHexString()}` };
  });
  if (!doors.length && !windows.length && !finish) return { report: { front: best.ref.id, plain: 'no-openings' } };
  // The door cap: the pand's residential ground doors over the width of its ground fronts (returnDoorCap).
  const pandDoors = ranked.reduce((n, r) => n + r.openings.filter(o => o.kind === 'door').length, 0), pandM = ranked.reduce((s, r) => s + r.widthM, 0);
  const maxDoors = returnDoorCap(pandDoors, pandM, w.sb - w.sa);
  const along = returnGroundBays(w.bays, doors.length, windows.length, maxDoors || Infinity);
  // Bay 0 at the corner: in s order the bays run from sa, so a corner at sb reverses them.
  const bays = cornerAtStart ? along : [...along].reverse();
  const wW = median(windows.map(o => o.a1 - o.a0)), wH = median(windows.map(o => o.y1 - o.y0));
  const dW = median(doors.map(o => o.a1 - o.a0)), dH = median(doors.map(o => o.y1 - o.y0));
  const leaf = doors.find(o => o.leaf)?.leaf ?? '#1e1e1e', dFrame = doors.find(o => o.frameHex)?.frameHex ?? null;
  return {
    report: { source: 'front', front: best.ref.id, bays: along.map(k => k[0]).join(''), ...(finish ? { finish: finish.hex } : {}),
      ...(pandM > 0 ? { doorsPerM: +(pandDoors / pandM).toFixed(3) } : {}), ...(maxDoors ? { maxDoors } : {}) },
    bays, window: wW && wH ? { widthM: wW, heightM: wH } : null,
    ...(dW && dH ? { door: { widthM: dW, heightM: dH, leaf, frame: dFrame } } : {}), ...(finish ? { finish } : {}),
  };
}

type WallFrame = { la: number[]; d: number[]; nL: number[]; tops: { off: number }[]; pandId: string };
/** Faces on and through the return wall (s along the wall, y up, z out from its face) and the meshes that carry them. */
function wallPainter(group: T.Group, inv: T.Matrix4, w: WallFrame) {
  const off = w.tops.reduce((s, x) => s + x.off, 0) / w.tops.length;
  const P = (s: number, y: number, z: number) => [w.la[0] + w.d[0] * s + w.nL[0] * (off + z), y, w.la[1] + w.d[1] * s + w.nL[1] * (off + z)];
  const OUT = [w.nL[0], 0, w.nL[1]], ALONG = [w.d[0], 0, w.d[1]];
  /**
   * Two triangles over the loop q0..q3, wound so their normal points along `want`: what the game's back-face culling sees.
   * Round 50: a hand-derived flip sign was inverted and every return opening faced into the wall (culled in game, drawn by
   * the double-sided Node raster); the winding is now read off the geometry.
   */
  const face = (out: number[], q: number[][], want: number[]) => {
    const u = q[1].map((x, k) => x - q[0][k]), v = q[2].map((x, k) => x - q[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const tri = n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const k of tri) out.push(...q[k]);
  };
  /** A rectangle parallel to the wall at depth z (negative: inside the wall's face), facing out. */
  const quad = (out: number[], s0: number, s1: number, y0: number, y1: number, z: number) => face(out, [P(s0, y0, z), P(s1, y0, z), P(s1, y1, z), P(s0, y1, z)], OUT);
  /** A horizontal strip at height y from depth z0 to z1, facing up (dir +1) or down (-1). */
  const flat = (out: number[], s0: number, s1: number, y: number, z0: number, z1: number, dir: 1 | -1) => face(out, [P(s0, y, z0), P(s1, y, z0), P(s1, y, z1), P(s0, y, z1)], [0, dir, 0]);
  /** A vertical strip across the wall at s from depth z0 to z1, facing along the wall towards larger s (dir +1) or smaller (-1). */
  const jamb = (out: number[], s: number, y0: number, y1: number, z0: number, z1: number, dir: 1 | -1) => face(out, [P(s, y0, z0), P(s, y1, z0), P(s, y1, z1), P(s, y0, z1)], ALONG.map(x => x * dir));
  const addWith = (pos: number[], material: T.Material, userData: Record<string, unknown>, name: string) => {
    if (!pos.length) return 0;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    m.name = name; m.userData = { component: 'shell', pandId: w.pandId, chunkReturn: true, ...userData };
    m.applyMatrix4(inv); group.add(m);
    return pos.length / 9;
  };
  const add = (pos: number[], colour: string, surface: string, name: string) => addWith(pos, new T.MeshStandardMaterial({ color: colour, roughness: 0.8 }), { surface }, name);
  return { quad, flat, jamb, add, addWith };
}

/**
 * `RETURN_REAL_WINDOWS=0` (node; globalThis.__canalRecallReturnRealWindows = false): a return's upper windows are the shader's painted grid, as
 * before 22 December 2026. On (the default): each is a hole in the wall with its frame, bars and glass, like the front's. From the bike the
 * painted ones read as blurry stickers on 74 of the 291 street blocks (triage of 22 December).
 */
export function returnRealWindowsOn(): boolean {
  const g = globalThis as { __canalRecallReturnRealWindows?: boolean; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallReturnRealWindows === 'boolean') return g.__canalRecallReturnRealWindows;
  return g.process?.env?.RETURN_REAL_WINDOWS !== '0';
}

/** An opening on the return: a rectangle cut through the wall (s along it, y up), its glazing bars at `bars` (s) and its cross bar at `rail` (y). */
export interface ReturnOpening { kind: 'window' | 'transom' | 'door'; s0: number; s1: number; y0: number; y1: number; bars: number[]; rail?: number }

/** An upper window wider than this gets a middle bar every LIGHT_M; one taller than RAIL_MIN_M a cross bar at two thirds, as the front's sashes. */
export const RETURN_WINDOW = { lightM: 1.3, railMinM: 1.3, railAt: 0.66, wallShare: 0.995 } as const;
/** Area of flat triangle positions (m2). */
export function triangleArea(p: readonly number[]): number {
  let a = 0;
  for (let i = 0; i + 8 < p.length; i += 9) {
    const u = [0, 1, 2].map(c => p[i + 3 + c] - p[i + c]), v = [0, 1, 2].map(c => p[i + 6 + c] - p[i + c]);
    a += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
  }
  return a;
}
/** The upper storeys' windows where the painted grid had them: one per bay and storey, `box` in fractions of the cell (x0, y0, x1, y1). */
export function returnUpperOpenings(w: { sa: number; bayM: number; bays: number; y0: number; storeyM: number; storeys: number; box: readonly number[] }): ReturnOpening[] {
  const out: ReturnOpening[] = [], [x0, b0, x1, b1] = w.box, width = (x1 - x0) * w.bayM, height = (b1 - b0) * w.storeyM, lights = Math.max(1, Math.round(width / RETURN_WINDOW.lightM));
  for (let k = 0; k < w.storeys; k++) for (let j = 0; j < w.bays; j++) {
    const s0 = w.sa + (j + x0) * w.bayM, y0 = w.y0 + (k + b0) * w.storeyM;
    out.push({ kind: 'window', s0, s1: s0 + width, y0, y1: y0 + height, bars: Array.from({ length: lights - 1 }, (_, i) => s0 + width * (i + 1) / lights),
      ...(height > RETURN_WINDOW.railMinM ? { rail: y0 + height * RETURN_WINDOW.railAt } : {}) });
  }
  return out;
}
/**
 * Return openings stand in holes (round 52), as the kit's fronts do: the hole's reveals run `revealM` into the wall, a frame
 * ring and its bars stand `frameInM` in, the glass (or the door leaf, `leafInM`) fills the hole at the back. The GLB audit
 * (landmarks/geometryAudit.ts) fails parallel faces under 3 cm apart over each other (zfight, zfight-tight) and any opening
 * part off the building: here nothing lies on the wall's face, frame and glass are 7 cm apart (door 5 cm), and every part
 * touches its reveals. A door stands on a `thresholdM` step of wall: a hole notched into the wall's foot leaves the leaf outside
 * the wall's silhouette (opening-outside), an enclosed one does not.
 */
export const RETURN_RECESS = { revealM: 0.1, frameInM: 0.03, leafInM: 0.08, frameM: 0.07, barM: 0.06, minSideM: 0.15, thresholdM: 0.12 } as const;

/** The plan's ground openings on one return (stated: windows, transom lights, doors; copied: its doors). */
export function returnOpenings(plan: ReturnGroundPlan, w: { sa: number; bayM: number; yg0: number; groundM: number; topY: number }): ReturnOpening[] {
  const g = plan.geom, c = STATED_GROUND, R = RETURN_RECESS, out: ReturnOpening[] = [];
  if (!plan.bays) return out;
  const trTop = g ? w.topY - (g.band?.heightM ?? 0) : w.topY, trBot = g ? trTop - g.transomM : trTop;
  const headY = g ? trBot - 0.06 : w.yg0 + w.groundM - 0.25;
  const dy0 = w.yg0 + R.thresholdM, dw = Math.min(plan.door?.widthM ?? 1.0, w.bayM - 2 * R.minSideM), dh = Math.min(plan.door?.heightM ?? 2.3, headY - dy0);
  plan.bays.forEach((kind, j) => {
    const mid = w.sa + (j + 0.5) * w.bayM;
    if (kind === 'door' && dw >= 0.6 && dh >= 1.8) out.push({ kind: 'door', s0: mid - dw / 2, s1: mid + dw / 2, y0: dy0, y1: dy0 + dh, bars: [] });
    if (!g) return;
    if (kind === 'window') {
      const ww = Math.min(plan.window?.widthM ?? 1.2, 0.85 * w.bayM), y0 = w.yg0 + g.sillM, y1 = Math.min(y0 + (plan.window?.heightM ?? 1.5), trBot - 0.06);
      // Mullions only where stated: equal lights, or a narrow side light either side of a wide pane.
      const bars = g.sideLightsM && ww > 2 * g.sideLightsM + 0.4 ? [mid - ww / 2 + g.sideLightsM, mid + ww / 2 - g.sideLightsM] : Array.from({ length: g.lights - 1 }, (_, k) => mid - ww / 2 + ww * (k + 1) / g.lights);
      if (y1 - y0 >= 0.4) out.push({ kind: 'window', s0: mid - ww / 2, s1: mid + ww / 2, y0, y1, bars });
    }
    if (g.transomM >= 0.2 && kind !== 'panel') {
      const tw = w.bayM - 0.3, n = Math.max(2, Math.round(tw / c.paneM));
      out.push({ kind: 'transom', s0: mid - tw / 2, s1: mid + tw / 2, y0: trBot, y1: trTop - 0.04, bars: Array.from({ length: n - 1 }, (_, k) => mid - tw / 2 + tw * (k + 1) / n) });
    }
  });
  return out.filter(o => o.s1 - o.s0 > 2 * R.frameM + 0.1);
}

/** Draw the openings in their holes (reveals, frame ring, bars, glass or leaf) and a stated band; triangles added. */
function addReturnOpenings(group: T.Group, inv: T.Matrix4, plan: Pick<ReturnGroundPlan, 'door' | 'geom'>, ops: ReturnOpening[], w: WallFrame & { sa: number; sb: number; topY: number; frame: string; reveal: T.Material; revealData: Record<string, unknown> }): number {
  const R = RETURN_RECESS, wp = wallPainter(group, inv, w);
  const reveal: number[] = [], frame: number[] = [], glass: number[] = [], doorFrame: number[] = [], leaf: number[] = [];
  for (const o of ops) {
    const door = o.kind === 'door', f = R.frameM, zf = -R.frameInM, ring = door ? doorFrame : frame;
    // Reveals face into the hole: the jambs across, the head down, the sill (a door's threshold) up.
    wp.jamb(reveal, o.s0, o.y0, o.y1, 0, -R.revealM, 1);
    wp.jamb(reveal, o.s1, o.y0, o.y1, 0, -R.revealM, -1);
    wp.flat(reveal, o.s0, o.s1, o.y1, 0, -R.revealM, -1);
    wp.flat(reveal, o.s0, o.s1, o.y0, 0, -R.revealM, 1);
    wp.quad(door ? leaf : glass, o.s0, o.s1, o.y0, o.y1, door ? -R.leafInM : -R.revealM);
    // The frame ring: full-height sides, head and sill between them (no two frame faces over each other).
    wp.quad(ring, o.s0, o.s0 + f, o.y0, o.y1, zf);
    wp.quad(ring, o.s1 - f, o.s1, o.y0, o.y1, zf);
    wp.quad(ring, o.s0 + f, o.s1 - f, o.y1 - f, o.y1, zf);
    if (!door) wp.quad(ring, o.s0 + f, o.s1 - f, o.y0, o.y0 + f, zf);
    // The upright bars stop at the cross bar: no two frame faces over each other.
    const spans = o.rail === undefined ? [[o.y0 + (door ? 0 : f), o.y1 - f]] : [[o.y0 + f, o.rail - R.barM / 2], [o.rail + R.barM / 2, o.y1 - f]];
    for (const x of o.bars) for (const [b0, b1] of spans) wp.quad(ring, x - R.barM / 2, x + R.barM / 2, b0, b1, zf);
    if (o.rail !== undefined) wp.quad(ring, o.s0 + f, o.s1 - f, o.rail - R.barM / 2, o.rail + R.barM / 2, zf);
  }
  let tris = wp.addWith(reveal, w.reveal, { surface: 'wall', ...w.revealData }, 'shell/return-reveal')
    + wp.add(frame, w.frame, 'trim', 'shell/return-window-frame') + wp.add(glass, STATED_GROUND.glass, 'glass', 'shell/return-window-glass')
    + wp.add(doorFrame, plan.door?.frame ?? '#ece9e0', 'trim', 'shell/return-door-frame') + wp.add(leaf, plan.door?.leaf ?? '#1e1e1e', 'door', 'shell/return-door-leaf');
  const band = plan.geom?.band;
  if (band) {
    const b: number[] = [], y0 = w.topY - band.heightM, z = STATED_GROUND.bandProudM;
    wp.quad(b, w.sa, w.sb, y0, w.topY, z);
    wp.flat(b, w.sa, w.sb, y0, 0, z, -1);
    wp.flat(b, w.sa, w.sb, w.topY, 0, z, 1);
    tris += wp.add(b, band.colour, 'trim', 'shell/return-band');
  }
  return tris;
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
    let [sa, sb] = span, spanM = sb - sa;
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
    let top = Math.min(opts.eavesM, ...tops.map(w => w.top));
    let k = 0, y1 = y0;
    while (k < uppers.length && y1 + uppers[k] <= top + 0.05) { y1 += uppers[k]; k++; }
    // A low wing on part of the flank (returnPartSpanOn): the grid takes the longest run whose wall reaches an upper storey.
    if (!k && uppers.length && opts.partSpan && returnPartSpanOn()) {
      const n = Math.max(2, Math.ceil(spanM / RETURN_PART_STEP_M)), need = y0 + uppers[0] - 0.05;
      const samples = Array.from({length: n + 1}, (_, i) => { const s = sa + spanM * i / n; return wallAt(group, [la[0] + d[0] * s, la[1] + d[1] * s], nL as [number, number]); });
      const run = longestRun(samples.map(w => Number.isFinite(w.off) && w.top >= need));
      // The run's ends are half a step inside its outermost passing samples (the wall may step down anywhere between).
      const r0 = run ? sa + spanM * Math.max(0, run[0] - 0.5) / n : 0, r1 = run ? sa + spanM * Math.min(n, run[1] + 0.5) / n : 0;
      if (run && r1 - r0 >= RETURN_MIN_M) {
        sa = r0; sb = r1; spanM = sb - sa;
        top = Math.min(opts.eavesM, ...samples.slice(run[0], run[1] + 1).map(w => w.top));
        while (k < uppers.length && y1 + uppers[k] <= top + 0.05) { y1 += uppers[k]; k++; }
      }
    }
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
    // The upper storeys' read (round 53 + feedback 3b54d64d/181b51e6): an explicitly blank panorama read keeps the wall
    // plain, while a windows read takes its counted bays; unseen (e.g. across a canal) and unread exposed street/canal
    // flanks still get upper-storey windows so they do not render as blank brown brick. Copied residential ground stays
    // gated on an explicit `windows` read so unread/unseen flanks do not invent ground doors.
    const upperOn = returnUpperReadsOn();
    const upperSt = upperOn ? (opts.upper?.find(u => u.street && u.street === seen.name) ?? opts.upper?.find(u => !u.street)) : undefined;
    const upperRead = upperSt?.read ?? 'unread', drawUpper = !upperOn || upperRead !== 'blank';
    const copyGroundOk = !upperOn || upperRead === 'windows';
    if (upperOn && upperRead === 'windows' && upperSt?.perStorey) bays = upperSt.perStorey;
    const upperReport: ReturnEdgeReport['upper'] = upperOn ? { read: upperRead, ...(upperSt ? { pano: upperSt.evidence.pano } : {}), ...(upperSt?.perStorey ? { perStorey: upperSt.perStorey } : {}) } : undefined;
    const bayM = spanM / bays;
    const sv = WINDOW_GRID_STOREY_M / storeyM;
    // The return's ground storey (lane return-ground, `RETURN_GROUND`): the front's own residential ground floor, unless a
    // shop stands at the corner (returnGroundPlan). Its bays are the grid's bays, so ground and upper windows line up.
    const pass5 = returnGroundOn();
    const frame = pass5 ? opts.frame ?? null : null;
    // A stated ground for this return: the statement naming its street, else one naming none.
    const stated = pass5 ? (opts.ground?.find(g => g.street && g.street === seen.name) ?? opts.ground?.find(g => !g.street)) : undefined;
    // A copied ground needs a residential flank: a return read with windows (round 53); a stated ground draws anyway.
    const groundPlan = pass5 && (stated || (copyGroundOk && opts.fronts?.length)) ? returnGroundPlan(group, facts, e, { sa, sb, y0, groundM: h[groundN - 1], la, d, nL, sOf, offOf, fronts: opts.fronts ?? [], bays, stated }) : null;
    const gBayM = groundPlan?.bayM ?? bayM;
    const yg0 = y0 - h[groundN - 1];
    // Clip the shell wall triangles of this plane: the upper rectangle to the grid, the ground bays to theirs.
    const gridPos: number[] = [], gridNrm: number[] = [], groundPos: number[] = [], groundNrm: number[] = [], finishPos: number[] = [], finishNrm: number[] = [];
    const extras = look ? returnGridExtras(look.widthM, look.heightM, bayM, storeyM) : null;
    // Real windows (returnRealWindowsOn): holes where the painted grid drew its boxes, and the wall between them stays the wall it was.
    const real = drawUpper && returnRealWindowsOn();
    const upper = real ? returnUpperOpenings({ sa, bayM, bays, y0, storeyM, storeys: k, box: windowGridLook(extras ? { ...extras } : null)?.box ?? windowGridDefaults().box }) : [];
    // The copied ground's windows likewise (a stated ground's openings are already geometry). Wider than the bay allows: 0.85 of it.
    const gExtras = groundPlan?.bays ? returnGridExtras(groundPlan.window ? Math.min(groundPlan.window.widthM, 0.85 * gBayM) : null, groundPlan.window?.heightM ?? null, gBayM, h[groundN - 1]) : null;
    const realGround = returnRealWindowsOn() && !!groundPlan?.bays && !groundPlan.geom;
    const groundBox = windowGridLook(gExtras ? { ...gExtras } : null)?.box ?? windowGridDefaults().box;
    const groundUp = realGround ? groundPlan!.bays!.flatMap((kind, j) => (kind === 'window' ? returnUpperOpenings({ sa: sa + j * gBayM, bayM: gBayM, bays: 1, y0: yg0, storeyM: h[groundN - 1], storeys: 1, box: groundBox }) : [])) : [];
    const cutWindows = [...upper, ...groundUp];
    const rects: { rect: { s0: number; s1: number; y0: number; y1: number }; pos: number[]; nrm: number[] }[] = drawUpper && !real ? [{ rect: { s0: sa, s1: sb, y0, y1 }, pos: gridPos, nrm: gridNrm }] : [];
    // The return wall's own colour (round 54, `RETURN_WALL_COLOUR`): the statement for this street, else one naming none.
    const wallRead = returnWallColourOn() ? (opts.wall?.find(w => w.street && w.street === seen.name) ?? opts.wall?.find(w => !w.street)) : undefined;
    // A read held back (`notDrawn`, round 54c) is reported, never drawn: the return keeps the row's wall.
    const wallSt = wallRead && !wallRead.notDrawn ? wallRead : undefined;
    const wallReport = wallRead ? { wall: { finish: wallRead.finish, colour: wallRead.colour.toLowerCase(), pano: wallRead.evidence.pano, ...(wallRead.notDrawn ? { notDrawn: wallRead.notDrawn } : {}) } } : {};
    const wallPos: number[] = [], wallNrm: number[] = [];
    // A stated ground's facing runs from its plinth to its stated top (round 3); its openings are geometry, not grid.
    const geom = groundPlan?.geom, gTop = geom?.topM != null ? Math.min(y0, yg0 + geom.topM) : y0;
    if (groundPlan?.bays && geom) {
      if (groundPlan.finish) rects.push({ rect: { s0: sa, s1: sb, y0: yg0 + geom.plinthM, y1: gTop }, pos: finishPos, nrm: finishNrm });
    } else if (groundPlan?.bays) {
      if (!realGround) groundPlan.bays.forEach((kind, j) => { if (kind === 'window') rects.push({ rect: { s0: sa + j * gBayM, s1: sa + (j + 1) * gBayM, y0: yg0, y1: y0 }, pos: groundPos, nrm: groundNrm }); });
      if (groundPlan.finish) rects.push({ rect: { s0: sa, s1: sb, y0: yg0, y1: y0 }, pos: finishPos, nrm: finishNrm });
    }
    // The openings' holes come first: whatever wall, grid or facing lies there is cut away (round 52, RETURN_RECESS).
    const openings = groundPlan?.bays ? returnOpenings(groundPlan, { sa, bayM: gBayM, yg0, groundM: h[groundN - 1], topY: gTop }) : [];
    rects.unshift(...[...openings, ...cutWindows].map(o => ({ rect: { s0: o.s0, s1: o.s1, y0: o.y0, y1: o.y1 }, pos: [] as number[], nrm: [] as number[] })));
    // Last: what the grid, the ground and the holes leave of the free span takes the stated colour.
    // A shop already on the return (kitRetail's corner shop) keeps its ground storey as it is: the colour starts above it.
    if (wallSt) rects.push({ rect: { s0: sa, s1: sb, y0: groundPlan?.report.plain === 'shop-on-return' ? y0 : -1e3, y1 }, pos: wallPos, nrm: wallNrm });
    if (!rects.length) { report.edges.push({ ...base, spanM: +spanM.toFixed(2), ...street, skipped: `upper-${upperRead as 'blank' | 'unseen' | 'unread'}`, ...(upperReport ? { upper: upperReport } : {}), ...wallReport }); continue; }
    const lo = Math.min(...rects.map(r => r.rect.y0));
    let colour: T.Color | null = null, wallMat: T.MeshStandardMaterial | null = null, added = 0;
    const meshes: T.Mesh[] = [];
    group.traverse(o => { if (o instanceof T.Mesh && o.userData.surface === 'wall' && /^shell\//.test(o.name) && !Array.isArray(o.material)) meshes.push(o); });
    const overlaps = (ss: number[], ys: number[], r: { s0: number; s1: number; y0: number; y1: number }) => Math.max(...ss) > r.s0 + 1e-6 && Math.min(...ss) < r.s1 - 1e-6 && Math.max(...ys) > r.y0 + 1e-6 && Math.min(...ys) < r.y1 - 1e-6;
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
          && Math.max(...ss) > sa + 1e-6 && Math.min(...ss) < sb - 1e-6 && Math.max(...ys) > lo + 1e-6 && Math.min(...ys) < y1 - 1e-6;
        const ownN = nrm ? [0, 1, 2].map(j => [nrm.getX(t + j), nrm.getY(t + j), nrm.getZ(t + j)]) : null;
        const pushLocal = (out: number[], outN: number[], piece: V3[], nn: number[][] | null) => piece.forEach((v, j) => {
          q.set(v[0], v[1], v[2]).applyMatrix4(toLocal); out.push(q.x, q.y, q.z);
          const n0 = nn ? nn[j] : [cx / cl, cy / cl, cz / cl]; outN.push(n0[0], n0[1], n0[2]);
        });
        if (!on) { pushLocal(keepPos, keepNrm, tri, ownN); continue; }
        touched = true; colour ??= ((m.material as T.MeshStandardMaterial).color ?? new T.Color('#8a5a44')).clone(); wallMat ??= m.material as T.MeshStandardMaterial;
        // Each rectangle in turn takes its inside; what is left goes on to the next, and the rest stays wall. With one
        // rectangle (no ground) this is the single split of before, triangle for triangle.
        let rest: V3[][] = [tri], pieces = 0;
        for (const [k, r] of rects.entries()) {
          const next: V3[][] = [];
          for (const p of rest) {
            if (k > 0 && !overlaps(p.map(sOf), p.map(v => v[1]), r.rect)) { next.push(p); continue; }
            const [inside, outside] = splitTriangle(p, sOf, r.rect);
            // The grid meshes live in the group's frame (identity matrix under the group).
            for (const piece of inside) for (const v of piece) { r.pos.push(...v); r.nrm.push(cx / cl, cy / cl, cz / cl); }
            pieces += inside.length; next.push(...outside);
          }
          rest = next;
        }
        for (const p of rest) pushLocal(keepPos, keepNrm, p, null);
        added += pieces + rest.length - 1;
      }
      if (!touched) { if (g !== g0) g.dispose(); continue; }
      const ng = new T.BufferGeometry();
      ng.setAttribute('position', new T.Float32BufferAttribute(keepPos, 3));
      ng.setAttribute('normal', new T.Float32BufferAttribute(keepNrm, 3));
      if (g !== g0) g.dispose();
      g0.dispose(); m.geometry = ng;
    }
    if ((drawUpper && !real && !gridPos.length) || !colour) { report.edges.push({ ...base, spanM: +spanM.toFixed(2), ...street, skipped: 'no-wall' }); continue; }
    // The wall's own measured tint and white point carry to the return (pass 5): the front and its return are one brick.
    const stMat = wallSt ? returnWallMaterial(wallSt) : null;
    if (stMat) colour = stMat.color.clone();
    const wallTint = stMat ? measuredOf(stMat) : pass5 && wallMat ? measuredOf(wallMat) : {};
    const stData = wallSt?.finish === 'render' ? { returnSlot: 'stucco' } : {};
    const inv = (group.matrixWorld.clone()).invert();
    // A window stands only where the wall fills its whole box: over a notch, a low wing or a sloping gable edge the cut wall goes back.
    const standing: ReturnOpening[] = [], standingGround: ReturnOpening[] = [], backPos: number[] = [], backNrm: number[] = [];
    cutWindows.forEach((o, i) => {
      const cut = rects[openings.length + i];
      if (triangleArea(cut.pos) >= (o.s1 - o.s0) * (o.y1 - o.y0) * RETURN_WINDOW.wallShare) (i < upper.length ? standing : standingGround).push(o);
      else { backPos.push(...cut.pos); backNrm.push(...cut.nrm); }
    });
    if (backPos.length) {
      const bg = new T.BufferGeometry();
      bg.setAttribute('position', new T.Float32BufferAttribute(backPos, 3));
      bg.setAttribute('normal', new T.Float32BufferAttribute(backNrm, 3));
      const bm = new T.Mesh(bg, stMat ?? wallMat ?? new T.MeshStandardMaterial({ color: colour, roughness: 0.9 }));
      bm.name = 'shell/return-back'; bm.userData = { component: 'shell', surface: 'wall', pandId: facts.pandId, chunkReturn: true, ...stData };
      bm.applyMatrix4(inv); group.add(bm);
    }
    const gridMesh = (posA: number[], nrmA: number[], v0: number, sv: number, extras: Record<string, unknown>, name: string, col: T.Color, tint: Record<string, unknown>, su = WINDOW_GRID_BAY_M / bayM) => {
      const uv: number[] = [];
      for (let i = 0; i < posA.length; i += 3) { const v: V3 = [posA[i], posA[i + 1], posA[i + 2]]; uv.push((sOf(v) - sa) * su, (v[1] - v0) * sv); }
      const gg = new T.BufferGeometry();
      gg.setAttribute('position', new T.Float32BufferAttribute(posA, 3));
      gg.setAttribute('normal', new T.Float32BufferAttribute(nrmA, 3));
      gg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      const mat = new T.MeshStandardMaterial({ color: col, roughness: 0.9 });
      mat.userData = { ...tint, windowGrid: true, chunkReturn: true, ...extras };
      const mesh = new T.Mesh(gg, mat);
      mesh.name = name; mesh.userData = { component: 'shell', surface: 'wall', pandId: facts.pandId, chunkReturn: true, ...stData };
      mesh.applyMatrix4(inv); group.add(mesh);
    };
    // The front's own window in the grid (lane blank-walls pass 4): width over the bay and height over the storey, as
    // material extras the city look reads as uniforms (windowGridGlsl.ts windowGridLook). Pass 5 adds the frame colour the
    // face states (returnFrameHex), absent: the stock frame. Absent W/H, the shader draws WINDOW_GRID_BOX.
    if (drawUpper && !real) gridMesh(gridPos, gridNrm, y0, sv, { ...(extras ?? {}), ...(frame ? { windowGridFrame: frame } : {}) }, 'shell/return-grid', colour, wallTint);
    const windows = real ? standing.length : drawUpper ? bays * k : 0;
    if (stMat && wallPos.length) {
      const wg = new T.BufferGeometry();
      wg.setAttribute('position', new T.Float32BufferAttribute(wallPos, 3));
      wg.setAttribute('normal', new T.Float32BufferAttribute(wallNrm, 3));
      const wm = new T.Mesh(wg, stMat); wm.name = 'shell/return-wall'; wm.userData = { component: 'shell', surface: 'wall', pandId: facts.pandId, chunkReturn: true, ...stData };
      wm.applyMatrix4(inv); group.add(wm);
    }
    if (upperSt?.read === 'blank' && upperSt.oculi && upperSt.oculi > 0) {
      report.trianglesAdded += addReturnOculi(group, inv, upperSt.oculi, { sa, sb, y0, y1, la, d, nL, frame: frame ?? '#ece9e0', pandId: facts.pandId });
    }
    if (standing.length) {
      const n = addReturnOpenings(group, inv, {}, standing, { la, d, nL, tops, pandId: facts.pandId, sa, sb, topY: y1, frame: frame ?? '#ece9e0', reveal: stMat ?? wallMat ?? new T.MeshStandardMaterial({ color: colour, roughness: 0.9 }), revealData: stData });
      report.trianglesAdded += n; report.windowTriangles = (report.windowTriangles ?? 0) + n + standing.length * 8;
    }
    let ground: ReturnGroundReport | undefined;
    if (groundPlan) {
      ground = groundPlan.report;
      if (groundPlan.bays) {
        const gm = groundPlan.finish?.material, fillColour = gm ? gm.color.clone() : colour, fillTint = gm ? measuredOf(gm) : wallTint;
        const gFrame = groundPlan.frame ?? frame;
        if (groundPos.length) gridMesh(groundPos, groundNrm, yg0, WINDOW_GRID_STOREY_M / h[groundN - 1], { ...(gExtras ?? {}), ...(gFrame ? { windowGridFrame: gFrame } : {}) }, 'shell/return-ground', fillColour, fillTint, WINDOW_GRID_BAY_M / gBayM);
        if (finishPos.length && gm) {
          const fg = new T.BufferGeometry();
          fg.setAttribute('position', new T.Float32BufferAttribute(finishPos, 3));
          fg.setAttribute('normal', new T.Float32BufferAttribute(finishNrm, 3));
          // A stated render is stucco (soup.ts recipeSlotFor reads `returnSlot`), one facing across every bay.
          const fm = new T.Mesh(fg, gm); fm.name = 'shell/return-finish'; fm.userData = { component: 'shell', surface: 'wall', pandId: facts.pandId, chunkReturn: true, ...(geom ? { returnSlot: 'stucco' } : {}) };
          fm.applyMatrix4(inv); group.add(fm);
        }
        const wall = { la, d, nL, tops, pandId: facts.pandId };
        // The reveals are the facing the holes cut: the render where there is one, else the wall's own material.
        const reveal: T.Material = gm ?? stMat ?? wallMat ?? new T.MeshStandardMaterial({ color: colour ?? '#8a5a44', roughness: 0.9 });
        if (openings.length || geom?.band) report.trianglesAdded += addReturnOpenings(group, inv, groundPlan, openings, { ...wall, sa, sb, topY: gTop, frame: groundPlan.frame ?? frame ?? '#ece9e0', reveal, revealData: gm && geom ? { returnSlot: 'stucco' } : gm ? {} : stData });
        if (standingGround.length) {
          const n = addReturnOpenings(group, inv, {}, standingGround, { ...wall, sa, sb, topY: gTop, frame: gFrame ?? '#ece9e0', reveal, revealData: stData });
          report.trianglesAdded += n; report.windowTriangles = (report.windowTriangles ?? 0) + n + standingGround.length * 8;
        }
        ground = { ...ground, ...(gExtras && groundPos.length ? { grid: gExtras } : {}) };
      }
    }
    report.windows += windows; report.trianglesAdded += added;
    const mid = at(sa + spanM / 2), midLL = rdToLngLat({ x: mid[0] + NSGI_ALIGNMENT_M.east, y: mid[1] + NSGI_ALIGNMENT_M.north });
    const midLngLat: [number, number] | undefined = pass5 ? [+midLL[0].toFixed(7), +midLL[1].toFixed(7)] : undefined;
    report.edges.push({ ...base, spanM: +spanM.toFixed(2), bays, storeys: k, windows, bayM: +bayM.toFixed(2), storeyM: +storeyM.toFixed(2), ...street, ...(midLngLat ? { midLngLat } : {}), ...(extras && drawUpper ? { grid: extras } : {}), ...(frame ? { frame } : {}), ...(ground ? { ground } : {}), ...(upperReport ? { upper: upperReport } : {}), ...wallReport });
  }
  return report;
}

/** Draw `count` round oculi (stone/frame surround ring + recessed dark glass disc) on a blank return wall. */
function addReturnOculi(
  group: T.Group,
  inv: T.Matrix4,
  count: number,
  w: { sa: number; sb: number; y0: number; y1: number; la: [number, number]; d: readonly number[]; nL: readonly number[]; frame: string; pandId: string },
): number {
  const spanM = w.sb - w.sa, wallH = w.y1 - w.y0;
  if (spanM < 2 || wallH < 2) return 0;
  const rOuter = Math.min(0.65, wallH * 0.14, spanM / (count * 4));
  const rInner = rOuter * 0.78;
  const yMid = w.y0 + wallH * 0.52;
  const segs = 16;
  const frameOut = 0.08, glassOut = 0.04;
  // Determine tangent orientation so (t x up) points along +nL.
  const crossN = (-w.d[1]) * w.nL[0] + w.d[0] * w.nL[1];
  const tSign = crossN >= 0 ? 1 : -1;
  const P = (s: number, y: number, out: number): [number, number, number] => [
    w.la[0] + w.d[0] * s + w.nL[0] * out,
    y,
    w.la[1] + w.d[1] * s + w.nL[1] * out,
  ];
  const ringPos: number[] = [], glassPos: number[] = [];
  const pushTri = (arr: number[], a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    if (tSign > 0) arr.push(...a, ...b, ...c);
    else arr.push(...a, ...c, ...b);
  };
  for (let i = 0; i < count; i++) {
    const cx = w.sa + spanM * (i + 0.5) / count;
    const centre = P(cx, yMid, glassOut);
    for (let k = 0; k < segs; k++) {
      const a0 = (k / segs) * Math.PI * 2, a1 = ((k + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      // Dark glass disc at glassOut (+4 cm proud of wall)
      const g0 = P(cx + c0 * rInner, yMid + s0 * rInner, glassOut);
      const g1 = P(cx + c1 * rInner, yMid + s1 * rInner, glassOut);
      pushTri(glassPos, centre, g0, g1);
      // Frame front annulus at frameOut (+8 cm proud of wall)
      const fo0 = P(cx + c0 * rOuter, yMid + s0 * rOuter, frameOut);
      const fo1 = P(cx + c1 * rOuter, yMid + s1 * rOuter, frameOut);
      const fi0 = P(cx + c0 * rInner, yMid + s0 * rInner, frameOut);
      const fi1 = P(cx + c1 * rInner, yMid + s1 * rInner, frameOut);
      pushTri(ringPos, fi0, fo0, fo1);
      pushTri(ringPos, fi0, fo1, fi1);
      // Outer rim cylinder back to wall (0..frameOut)
      const bo0 = P(cx + c0 * rOuter, yMid + s0 * rOuter, 0);
      const bo1 = P(cx + c1 * rOuter, yMid + s1 * rOuter, 0);
      pushTri(ringPos, fo0, bo0, bo1);
      pushTri(ringPos, fo0, bo1, fo1);
      // Inner reveal cylinder from frameOut back to glassOut
      pushTri(ringPos, g0, fi0, fi1);
      pushTri(ringPos, g0, fi1, g1);
    }
  }
  let tris = 0;
  for (const [pos, col, surface, name] of [
    [ringPos, w.frame, 'trim', 'shell/return-oculi-frame'],
    [glassPos, '#2a3a42', 'glass', 'shell/return-oculi-glass'],
  ] as const) {
    if (!pos.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: col, roughness: surface === 'glass' ? 0.2 : 0.8 }));
    m.name = name;
    m.userData = { component: 'shell', surface, pandId: w.pandId };
    m.applyMatrix4(inv);
    group.add(m);
    tris += pos.length / 9;
  }
  return tris;
}
