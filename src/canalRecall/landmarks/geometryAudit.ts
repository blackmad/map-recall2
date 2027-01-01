/**
 * Landmark geometry audit: three mechanical checks that catch what reviewers kept finding by eye.
 *
 *  1. Detached openings (`auditOpenings`): window/door frames, panes, sills, shutters and trim that do not touch the
 *     wall they belong to: floating in front of it, buried behind its surface, or hanging past a wall end / corner
 *     (Oude Lutherse Kerk, 2026-10-10: tracery windows past the gable's edge, axis-aligned side windows half inside a
 *     skewed wall).
 *  1b. Openings within walls (`openingsWithinWalls`, hard gate since 2026-10-16): every opening PART, projected onto its host wall,
 *     lies inside the wall's silhouette (5 cm) and crosses no roof-class surface; the area outside is reported in m2 per part and a
 *     part fails above 0.02 m2 (the Krijtberg's transept lancets rising past the gable rakes). Also run by the kit
 *     (`buildingRecipe/roofChecks.ts`) over block faces and large recipes.
 *  2. Window rhythm (`auditRhythm`): per facade elevation, openings in one storey row should share size, sill and head;
 *     columns should align across storeys; a gap where the row's spacing predicts a window is a missing opening.
 *     On a facade counted from a photo (`<id>-elevations.json`) the rhythm is a FAIL when more than 15% of the openings are
 *     off-size/off-level or any window is predicted missing (`rhythmVerdict`, RHYTHM_FAIL); inferred facades (dominant wall
 *     bearings, no photo spec) stay warnings, since irregular facades exist and nobody has checked them against a photo.
 *     Gated through the baseline: a model may not add failing facades or off-size/missing windows on photo-spec facades.
 *  3. Coplanar z-fighting (`auditZFight`): same-facing coplanar triangles from different parts overlapping by more than a
 *     sliver (H'ART front roof, Rijksmuseum entrance canopy). Same measure as the block-face `zFightArea` (abutment
 *     shrink, convex clip; a test pins the two together) but returning the overlap polygon so hidden overlaps
 *     (inside another solid) can be told from visible ones, plus a near-coplanar band (2-8 cm apart) that z-fights from the air on a 24-bit depth buffer
 *     (Centraal Station's roof strips, 2026-10-13). Coplanar means the smaller face's corners lie within 2 cm of
 *     the larger face's plane.
 *
 * Input is a material soup (one material per triangle) in the GLB's native frame: x east, y up, z south, metres.
 * Pure geometry, no I/O: `scripts/audit-glb-quality.ts` loads GLBs, ranks models and gates against a baseline.
 */
import {clusterWalls, type WallSegment} from './wallPlanes';
import {measureFacade, type FacadeInventory, type MaterialSoup, type MixedRow, type Opening} from './facadeCompare';
import {closestPointOnTriangle, pointTriangleDistSq, rayTriangle, type TriSoup} from './glbQuality';

type V3 = [number, number, number];

export interface GeometryAuditThresholds {
  /** Vertex weld (m) when splitting the model into parts. */
  weld: number;
  /** An opening part closer than this (m) to the wall/host geometry touches it. */
  touchTol: number;
  /** Gap (m) beyond which an opening assembly floats off its wall, 10 cm: window sheets
   *  stand 4.5 cm (frame), 9 cm (glass) and 13.5 cm (bars) proud of an unholed wall on purpose (z-fight clearance, `zTightTol`), so a frame or a
   *  lone pane resting there is mounted, not detached. */
  floatTol: number;
  /** Distance (m) within which opening parts join into one assembly: 10 cm for the layered-sheet models (sheets stack 4.5 cm apart up to 13.5 cm), else touchTol. */
  joinTol: number;
  /** Floating gap (m) beyond which a detached opening is a hard problem (visible shadow line / halo). */
  floatFail: number;
  /** Fraction of an opening's face projected outside its wall's silhouette that counts as overhanging. */
  overhangWarn: number;
  overhangFail: number;
  /** A balcony (slab touching the wall, trim attached to it) may project this far (m) in front of the wall without counting as overhang. */
  balconyMax: number;
  /** Fraction of an opening's face hidden behind the solid wall surface (not a hole) that counts as buried. */
  buriedWarn: number;
  /** A cover part (all `paint` slot, or named awning/canopy/canvas, see `isCoverMaterial`) no taller than this (m) is an
   *  awning, canopy or signboard hung in front of the wall: it hides an opening the way the photo does, so it never counts
   *  as the solid wall an opening is buried behind (morgan-mees, 2026-11-13). A painted timber wall is taller and stays a wall. */
  coverMaxHeight: number;
  /** Opening parts larger than this (bbox diagonal, m) are treated as host geometry (walls, roofs). */
  maxOpeningDiag: number;
  /** A glass/frame assembly whose outward-facing area is at least this (m2) is a glazed facade (curtain wall, glazed atrium, skewed glass tower), not a window: it IS the wall, so overhang/buried against some other wall plane do not apply. */
  glazedSkinArea: number;
  /** Coplanar plane tolerance (m) and abutment shrink (m) for z-fighting. */
  zPlaneTol: number;
  zAbut: number;
  /** Near-coplanar band (m): parallel same-facing faces this close z-fight at distance on a 24-bit depth buffer (the map camera, near 1 m, resolves about 6 cm at 1 km). */
  zNearTol: number;
  /** Two faces may be coplanar when their normals agree within this many degrees (the corner offsets decide; see auditZFight). */
  zAngleTol: number;
  /** Overlap patches (per part pair and facing) smaller than this (m^2) are dropped as slivers. */
  zMinPatch: number;
  /** A new export (no baseline entry) fails above this much visible coplanar + near-coplanar overlap (m^2). */
  zNewExportFail: number;
  /** Inside the near band, faces closer than this (m) still bleed through in renders with the game's projection (zfight-validate.ts
   *  --calibrate, 2026-10-13: 2 cm bleeds 9-17% from a driving camera at 900-1800 m, 3 cm and more never). Counted with the
   *  coplanar area by the gate as `zfight-tight-m2`. */
  zTightTol: number;
  /** Total coplanar overlap area (m^2) that warns / fails. */
  zWarnArea: number;
  zFailArea: number;
  /** Small models warn earlier: the warn area is the smaller of `zWarnArea` and this fraction of the visible surface (never under
   *  `zMinPatch`). A 0.23 m2 plate fighting the top of a 12 m2 statue plinth is the whole picture; on a 10,000 m2 block it is a sliver. */
  zWarnFraction: number;
}

export const GEOMETRY_THRESHOLDS: GeometryAuditThresholds = {
  weld: 0.001, touchTol: 0.03, floatTol: 0.03, joinTol: 0.03, floatFail: 0.1, overhangWarn: 0.12, overhangFail: 0.35, balconyMax: 2, buriedWarn: 0.3, coverMaxHeight: 1.5,
  maxOpeningDiag: 14, glazedSkinArea: 24, zPlaneTol: 0.02, zAbut: 0.005, zNearTol: 0.08, zAngleTol: 2.5, zMinPatch: 0.05, zNewExportFail: 0.5, zTightTol: 0.03, zWarnArea: 0.25, zFailArea: 2, zWarnFraction: 0.005,
};

/** Materials that make up openings and their trim. Kits glaze in `glass`/`dark`, frame in `frame`/`white`. */
export const OPENING_MATERIAL = /^(glass|frame|door|louvre|blind|white|dark|greyframe|shutter|sash|pane|window)/i;

export interface OpeningIssue {
  kind: 'floating' | 'overhang' | 'buried';
  severity: 'fail' | 'warn';
  /** Materials in the assembly. */
  materials: string[];
  min: V3; max: V3; centre: V3;
  /** Closest distance (m) from the assembly to any non-opening geometry. */
  gap: number;
  /** Fraction of the face samples outside the wall silhouette / hidden behind the wall surface. */
  outside: number;
  buried: number;
  wallBearing?: number;
  /** Outward (x, z) unit normal of the wall the assembly was judged against. */
  wallNormal?: [number, number];
  /** Floating: vector from the assembly's closest vertex to the closest host point (its length is `gap`); absent when an edge pierces the host. */
  towardHost?: V3;
  /** Buried: distance (m) along `wallNormal` to clear the nearest surface covering the face (median over the covered samples). */
  clearance?: number;
  triangles: number[];
}

export interface ZFightPatch {
  area: number;
  /** Coplanar (≤ zPlaneTol) or near-coplanar (≤ zNearTol). */
  near: boolean;
  /** Near-coplanar but under zTightTol apart: measured to bleed through from a distance. */
  tight: boolean;
  /** At least 90% of the overlap pairs one material with itself: both faces draw the same colour, so the tie cannot show (reported as
   *  `sameArea`, not counted in `area` / `tightArea`). */
  sameMaterial: boolean;
  /** Area-weighted mean separation (m) of the two faces. */
  gap: number;
  /** Overlapping triangle pairs in the patch. */
  pairs: number;
  orientation: 'roof' | 'wall' | 'underside';
  normal: V3;
  materials: [string, string];
  centre: V3;
  min: V3; max: V3;
  y: number;
  trisA: number[]; trisB: number[];
  /** Area-weighted random overlap centroids used for the visibility test (`area` holds the reservoir key): `p` on the front face,
   *  `q` on the rear face (probed from behind when both materials are double-sided). */
  samples: {p: V3; q: V3; area: number}[];
  /** Both materials double-sided: the pair is drawn, and can fight, seen from behind too. */
  doubleSided: boolean;
  /** Every sampled overlap point lies inside another closed part: never rendered, so not counted. */
  hidden: boolean;
  /** Overlap before the visibility weighting (`area` is the visible share). */
  rawArea?: number;
}

export interface RhythmFacade {
  name: string;
  bearing: number;
  fromSpec: boolean;
  openings: number;
  rows: {y: number; count: number; medianW: number; medianH: number; odd: number}[];
  mismatched: Opening[];
  missing: {t: number; y0: number; y1: number}[];
  misaligned: number;
  specRows?: (number | null)[];
}

export interface GeometryFinding { kind: string; severity: 'fail' | 'warn'; message: string }

export interface GeometryAuditReport {
  openings: {assemblies: number; issues: OpeningIssue[]};
  /** Hard gate: every opening part inside its host wall's silhouette and clear of the roof planes (`openingsWithinWalls`). */
  withinWalls: WithinWallsReport;
  zfight: ZFightResult;
  rhythm: RhythmFacade[];
  /** Share of visible surface area with `materialSlot` + `tint` (see `materialSlotCoverage`). */
  materialSlots: MaterialSlotCoverage;
  /** Inward-facing faces and vertex normals that disagree with their face (`auditNormals`). */
  normals: NormalAudit;
  /** Per-kind counts used by the baseline gate. */
  counts: Record<string, number>;
  findings: GeometryFinding[];
  score: number;
}

// ---------------------------------------------------------------------------------------------------------------
// Shared helpers

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function triVerts(s: MaterialSoup, t: number): [V3, V3, V3] {
  const P = s.positions, I = s.indices;
  const v = (k: number): V3 => [P[I[t * 3 + k] * 3], P[I[t * 3 + k] * 3 + 1], P[I[t * 3 + k] * 3 + 2]];
  return [v(0), v(1), v(2)];
}

function triNormal(a: V3, b: V3, c: V3): {n: V3; area: number} {
  const n = cross(sub(b, a), sub(c, a)), l = Math.hypot(n[0], n[1], n[2]);
  return {n: l > 0 ? [n[0] / l, n[1] / l, n[2] / l] : [0, 0, 0], area: l / 2};
}

/** Welded vertex id per vertex (rounded position at `weld` metres). */
function weldIds(s: MaterialSoup, weld: number): {vid: Int32Array; ids: number} {
  const P = s.positions;
  // Nested maps keep the key collision-free without string building.
  const key = new Map<number, Map<number, number>>();
  const vid = new Int32Array(P.length / 3);
  let ids = 0;
  for (let v = 0; v < vid.length; v++) {
    const kx = Math.round(P[v * 3] / weld), ky = Math.round(P[v * 3 + 1] / weld), kz = Math.round(P[v * 3 + 2] / weld);
    const k1 = kx * 1e7 + ky;
    let m = key.get(k1); if (!m) { m = new Map(); key.set(k1, m); }
    let id = m.get(kz);
    if (id === undefined) { id = ids++; m.set(kz, id); }
    vid[v] = id;
  }
  return {vid, ids};
}

/** Connected parts: triangles sharing a welded vertex. Returns a part id per triangle. */
export function partsOf(s: MaterialSoup, weld = 0.001): Int32Array {
  const nTri = s.indices.length / 3;
  const {vid, ids} = weldIds(s, weld);
  const parent = new Int32Array(ids).map((_, i) => i);
  const find = (a: number): number => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  for (let t = 0; t < nTri; t++) {
    const a = find(vid[s.indices[t * 3]]), b = find(vid[s.indices[t * 3 + 1]]), c = find(vid[s.indices[t * 3 + 2]]);
    parent[a] = c; parent[find(b)] = c;
  }
  const out = new Int32Array(nTri);
  for (let t = 0; t < nTri; t++) out[t] = find(vid[s.indices[t * 3]]);
  return out;
}

/** Parts whose welded edges all pair up (closed solids): only these can hide a surface inside them. */
export function closedParts(s: MaterialSoup, part: Int32Array, weld = 0.001): Set<number> {
  const {vid, ids} = weldIds(s, weld);
  const edges = new Map<number, Map<number, number>>();
  const bad = new Set<number>(), seen = new Set<number>();
  const nTri = s.indices.length / 3;
  for (let t = 0; t < nTri; t++) {
    seen.add(part[t]);
    for (let k = 0; k < 3; k++) {
      const a = vid[s.indices[t * 3 + k]], b = vid[s.indices[t * 3 + (k + 1) % 3]];
      if (a === b) continue;
      const lo = Math.min(a, b), hi = Math.max(a, b);
      let m = edges.get(lo); if (!m) { m = new Map(); edges.set(lo, m); }
      m.set(hi, (m.get(hi) ?? 0) + 1);
    }
  }
  // Edge counts are per part implicitly (welded vertices belong to one part).
  const vPart = new Int32Array(ids);
  for (let t = 0; t < nTri; t++) for (let k = 0; k < 3; k++) vPart[vid[s.indices[t * 3 + k]]] = part[t];
  for (const [lo, m] of edges) for (const c of m.values()) if (c % 2) bad.add(vPart[lo]);
  return new Set([...seen].filter(p => !bad.has(p)));
}

/** Uniform grid over triangle AABBs for proximity queries (numeric cell keys; |coordinate| < 500 m). */
class TriGrid {
  private cells = new Map<number, number[]>();
  /** Triangles whose box spans too many cells to bin (a big diagonal wall or roof): kept aside and tested by box on every query. */
  private big: number[] = [];
  readonly box: Float64Array;
  /** Query number a triangle was last tested in: a stamp per triangle instead of a Set per query (same result, same order). */
  private seen: Int32Array;
  private query = 0;
  private static key = (x: number, y: number, z: number) => ((x + 1024) * 2048 + (y + 1024)) * 2048 + (z + 1024);
  constructor(private s: MaterialSoup, tris: number[], private cell = 1) {
    this.box = new Float64Array((s.indices.length / 3) * 6);
    this.seen = new Int32Array(s.indices.length / 3);
    for (const t of tris) {
      const [a, b, c] = triVerts(s, t);
      for (let k = 0; k < 3; k++) { this.box[t * 6 + k] = Math.min(a[k], b[k], c[k]); this.box[t * 6 + 3 + k] = Math.max(a[k], b[k], c[k]); }
      const lo = [0, 1, 2].map(k => Math.floor(this.box[t * 6 + k] / cell)), hi = [0, 1, 2].map(k => Math.floor(this.box[t * 6 + 3 + k] / cell));
      // A large diagonal wall spans a huge box. It must stay queryable, or its windows read as floating in front of nothing.
      if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 20000) { this.big.push(t); continue; }
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
        const k = TriGrid.key(x, y, z); const l = this.cells.get(k); if (l) l.push(t); else this.cells.set(k, [t]);
      }
    }
  }
  /** Triangles whose AABB intersects [min, max]. */
  near(min: V3, max: V3): number[] {
    const out: number[] = [], c = this.cell, B = this.box, seen = this.seen, q = ++this.query;
    const [ax, ay, az] = min, [bx, by, bz] = max;
    const x1 = Math.floor(bx / c), y1 = Math.floor(by / c), z1 = Math.floor(bz / c), y0 = Math.floor(ay / c), z0 = Math.floor(az / c);
    for (let x = Math.floor(ax / c); x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const l = this.cells.get(TriGrid.key(x, y, z));
      if (!l) continue;
      for (let i = 0; i < l.length; i++) {
        const t = l[i];
        if (seen[t] === q) continue;
        seen[t] = q;
        const k = t * 6;
        if (B[k] > bx || B[k + 3] < ax || B[k + 1] > by || B[k + 4] < ay || B[k + 2] > bz || B[k + 5] < az) continue;
        out.push(t);
      }
    }
    for (const t of this.big) {
      const k = t * 6;
      if (B[k] > bx || B[k + 3] < ax || B[k + 1] > by || B[k + 4] < ay || B[k + 2] > bz || B[k + 5] < az) continue;
      out.push(t);
    }
    return out;
  }
}

function bboxOf(s: MaterialSoup, tris: number[]): {min: V3; max: V3} {
  const min: V3 = [Infinity, Infinity, Infinity], max: V3 = [-Infinity, -Infinity, -Infinity];
  for (const t of tris) for (const v of triVerts(s, t)) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], v[k]); max[k] = Math.max(max[k], v[k]); }
  return {min, max};
}

const centreOf = (b: {min: V3; max: V3}): V3 => [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];

/** Points spread over a triangle at roughly `step` spacing (always includes the centroid). */
function samplesOn(a: V3, b: V3, c: V3, step: number): V3[] {
  const l = Math.max(Math.hypot(...sub(b, a)), Math.hypot(...sub(c, a)), Math.hypot(...sub(c, b)));
  const n = Math.min(24, Math.max(1, Math.ceil(l / step)));
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
    const u = (i + 1 / 3) / (n + 1), v = (j + 1 / 3) / (n + 1);
    if (u + v > 1) continue;
    out.push([a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]), a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]), a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])]);
  }
  return out;
}

function asTriSoup(s: MaterialSoup, tris: number[]): TriSoup {
  const idx = new Uint32Array(tris.length * 3);
  tris.forEach((t, i) => { idx[i * 3] = s.indices[t * 3]; idx[i * 3 + 1] = s.indices[t * 3 + 1]; idx[i * 3 + 2] = s.indices[t * 3 + 2]; });
  return {positions: s.positions instanceof Float32Array ? s.positions : new Float32Array(s.positions), indices: idx};
}

// ---------------------------------------------------------------------------------------------------------------
// 1. Detached openings

interface WallRaster { seg: WallSegment; cell: number; u0: number; v0: number; nu: number; nv: number; occ: Uint8Array; colLo: Float64Array; colHi: Float64Array;
  /** Exact top of the wall per column (m): the highest point of its faces over the column, where `colHi` is the top of the highest
   *  occupied cell (up to a cell over it). `footClearsWall` reads it. */
  colTop: Float64Array; tris: Set<number> }

/** Highest v of triangle `p` (wall-local cell units) over the column strip a <= u <= b, or -Infinity when it does not reach it. */
export function maxVInStrip(p: number[][], a: number, b: number): number {
  let poly = p;
  for (const [k, side] of [[a, 1], [b, -1]] as const) {
    const out: number[][] = [];
    for (let i = 0; i < poly.length; i++) {
      const P = poly[i], Q = poly[(i + 1) % poly.length], fp = (P[0] - k) * side, fq = (Q[0] - k) * side;
      if (fp >= 0) out.push(P);
      if ((fp >= 0) !== (fq >= 0)) { const t = fp / (fp - fq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
    }
    poly = out;
    if (!poly.length) return -Infinity;
  }
  return Math.max(...poly.map(q => q[1]));
}

function rasterWall(s: MaterialSoup, seg: WallSegment, hostTris: number[], cell = 0.1, thinStrips = true): WallRaster {
  const u0 = seg.uMin - cell, v0 = seg.vMin - cell, nu = Math.ceil((seg.uMax - seg.uMin) / cell) + 3, nv = Math.ceil((seg.vMax - seg.vMin) / cell) + 3;
  const occ = new Uint8Array(nu * nv), colTop = new Float64Array(nu).fill(-Infinity);
  for (const ti of seg.tris) {
    const t = hostTris[ti];
    const p = triVerts(s, t).map(v => [(v[0] * seg.t[0] + v[2] * seg.t[1] - u0) / cell, (v[1] - v0) / cell]);
    const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]);
    if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0]))), x1 = Math.min(nu - 1, Math.ceil(Math.max(p[0][0], p[1][0], p[2][0])));
    for (let x = x0; x <= x1; x++) { const top = maxVInStrip(p, x, x + 1); if (top > -Infinity) colTop[x] = Math.max(colTop[x], v0 + top * cell); }
    const y0 = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1]))), y1 = Math.min(nv - 1, Math.ceil(Math.max(p[0][1], p[1][1], p[2][1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const sx = x + 0.5, sy = y + 0.5;
      const w0 = ((p[1][0] - sx) * (p[2][1] - sy) - (p[2][0] - sx) * (p[1][1] - sy)) / area;
      const w1 = ((p[2][0] - sx) * (p[0][1] - sy) - (p[0][0] - sx) * (p[2][1] - sy)) / area;
      if (w0 >= -1e-6 && w1 >= -1e-6 && 1 - w0 - w1 >= -1e-6) occ[y * nu + x] = 1;
    }
    // A strip thinner than a cell covers no cell centre: its edges mark the cells they cross (a 2 cm lintel between a window head
    // and the eaves is the wall's top in that column; Tropenmuseum pavilion, 2026-10-16). Off for the build-time snap (see auditOpenings).
    if (thinStrips) for (let k = 0; k < 3; k++) {
      const a = p[k], b = p[(k + 1) % 3], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2) + 1;
      for (let i = 0; i <= n; i++) {
        const x = Math.floor(a[0] + (b[0] - a[0]) * i / n), y = Math.floor(a[1] + (b[1] - a[1]) * i / n);
        if (x >= 0 && x < nu && y >= 0 && y < nv) occ[y * nu + x] = 1;
      }
    }
  }
  const colLo = new Float64Array(nu).fill(Infinity), colHi = new Float64Array(nu).fill(-Infinity);
  for (let x = 0; x < nu; x++) for (let y = 0; y < nv; y++) if (occ[y * nu + x]) { colLo[x] = Math.min(colLo[x], v0 + y * cell); colHi[x] = Math.max(colHi[x], v0 + (y + 1) * cell); }
  return {seg, cell, u0, v0, nu, nv, occ, colLo, colHi, colTop, tris: new Set(seg.tris.map(i => hostTris[i]))};
}

/** Is (u, v) inside the wall's silhouette (holes ignored), within `tol` metres? */
/** A wall plane whose faces cover under this fraction of its bounding box is sparse (scattered projecting fronts). */
const SPARSE_PLANE = 0.08;
function inSilhouette(w: WallRaster, u: number, v: number, tol: number): boolean {
  const r = Math.ceil(tol / w.cell), x = Math.floor((u - w.u0) / w.cell);
  for (let dx = -r; dx <= r; dx++) {
    const xx = x + dx;
    if (xx < 0 || xx >= w.nu) continue;
    if (v >= w.colLo[xx] - tol && v <= w.colHi[xx] + tol) return true;
  }
  return false;
}

/**
 * Is (u, v) inside the silhouette of a group of parallel wall planes taken as one wall (holes ignored), within `tol`? Per
 * column the lowest and highest occupied v over all of them. One 3DBAG wall is often clustered into several planes: member
 * normals differ by a few tenths of a degree, which moves `d` by decimetres 70 m from the origin (Tropenmuseum, Mauritskade),
 * and the rows above and below a ground-storey window then fall into different planes, none of which covers the window alone.
 */
export function inGroupSilhouette(ws: WallRaster[], q: V3, tol: number): boolean {
  let lo = Infinity, hi = -Infinity;
  const v = q[1];
  for (const w of ws) {
    const u = q[0] * w.seg.t[0] + q[2] * w.seg.t[1], r = Math.ceil(tol / w.cell), x = Math.floor((u - w.u0) / w.cell);
    for (let dx = -r; dx <= r; dx++) {
      const xx = x + dx;
      if (xx < 0 || xx >= w.nu) continue;
      lo = Math.min(lo, w.colLo[xx]); hi = Math.max(hi, w.colHi[xx]);
    }
  }
  return v >= lo - tol && v <= hi + tol;
}

/** Is the wall surface solid at (u, v) (not a cut hole)? */
function solidAt(w: WallRaster, u: number, v: number): boolean {
  const x = Math.floor((u - w.u0) / w.cell), y = Math.floor((v - w.v0) / w.cell);
  return x >= 0 && y >= 0 && x < w.nu && y < w.nv && !!w.occ[y * w.nu + x];
}

/**
 * Opening-material assemblies that are not wall openings (precision sweep 2026-10-13, qa/detached-openings-sweep:
 * 22 of 30 sampled fail-grade issues were these). Returns the class, or undefined for a plausible window/door.
 *  - 'not-vertical': under 40% of its face area is vertical (tilted less than ~9 degrees), or it is a thin plate at least
 *    0.5 m deep both ways: roof glazing, skylight ribs, sawtooth lights, glass canopies, slabs and floor plates modelled in
 *    frame/glass. The check is about openings in walls.
 *  - 'post': a slender vertical bar (both plan dimensions <= 25 cm, at least 3x as tall), a square-ish column
 *    (<= 0.8 m, plan aspect >= 0.6, at least 2x as tall) or a horizontal rail/beam (section <= 20 cm, >= 2 m long):
 *    balusters, railing posts, fence pickets, pilotis, handrails. No window is that shape.
 * Plan dimensions are measured along the assembly's facing axis and across it, so a window on a 45-degree wall is not
 * mistaken for a square column.
 */
/**
 * A raking board: a slim straight bar on a slant in the wall plane (a gable's edge trim, a stair stringer), at most 20 cm
 * across its own length, at least 2 m long and tilted 15-75 degrees. Measured by the principal axis of its vertices in the
 * plane across the facing axis; no window is that shape (maes-113-121's crown-edge trim, lean faces round 17).
 */
function raking(s: MaterialSoup, tris: number[], axis: [number, number]): boolean {
  const pts: [number, number][] = [];
  for (const t of tris) for (const v of triVerts(s, t)) pts.push([-v[0] * axis[1] + v[2] * axis[0], v[1]]);
  if (pts.length < 3) return false;
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  let sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of pts) { sxx += (x - cx) ** 2; sxy += (x - cx) * (y - cy); syy += (y - cy) ** 2; }
  const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy), d: [number, number] = [Math.cos(ang), Math.sin(ang)];
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (const [x, y] of pts) { const a = x * d[0] + y * d[1], b = -x * d[1] + y * d[0]; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
  const tilt = Math.abs(Math.atan2(d[1], d[0]) * 180 / Math.PI) % 180, slant = Math.min(tilt, 180 - tilt);
  return a1 - a0 >= 2 && b1 - b0 <= 0.2 && slant >= 15 && slant <= 75;
}

/**
 * A cornice or fascia board drawn in the window frames' colour: a solid board at least 4 m long, under 0.9 m high and at least six
 * times as long as high, standing no more than 0.6 m out. Solid is what tells it from the frame of a ribbon window: its largest
 * face covers nine tenths of its length times its height. It crowns the wall, so its top edge may stand over the wall's.
 */
export function corniceShape(s: MaterialSoup, tris: number[], axis: [number, number]): boolean {
  let a0 = Infinity, a1 = -Infinity, t0 = Infinity, t1 = -Infinity, y0 = Infinity, y1 = -Infinity, front = 0, back = 0;
  for (const t of tris) {
    const [a, b, c] = triVerts(s, t), {n, area} = triNormal(a, b, c), out = n[0] * axis[0] + n[2] * axis[1];
    if (out > 0.9) front += area; else if (out < -0.9) back += area;
    for (const v of [a, b, c]) {
      const deep = v[0] * axis[0] + v[2] * axis[1], along = -v[0] * axis[1] + v[2] * axis[0];
      a0 = Math.min(a0, deep); a1 = Math.max(a1, deep); t0 = Math.min(t0, along); t1 = Math.max(t1, along); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]);
    }
  }
  const dy = y1 - y0, long = t1 - t0;
  return long >= 4 && dy <= 0.9 && long >= 6 * dy && a1 - a0 <= 0.6 && Math.max(front, back) >= 0.9 * long * dy;
}

export function nonOpeningShape(s: MaterialSoup, tris: number[], axis: [number, number]): 'not-vertical' | 'post' | undefined {
  let vert = 0, total = 0;
  let a0 = Infinity, a1 = -Infinity, t0 = Infinity, t1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const t of tris) {
    const [a, b, c] = triVerts(s, t), {n, area} = triNormal(a, b, c);
    total += area;
    if (Math.abs(n[1]) < 0.15) vert += area;
    for (const v of [a, b, c]) {
      const along = v[0] * axis[0] + v[2] * axis[1], across = -v[0] * axis[1] + v[2] * axis[0];
      a0 = Math.min(a0, along); a1 = Math.max(a1, along); t0 = Math.min(t0, across); t1 = Math.max(t1, across); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]);
    }
  }
  const dy = y1 - y0, hi = Math.max(a1 - a0, t1 - t0), lo = Math.min(a1 - a0, t1 - t0);
  if (hi <= 0.25 && dy >= 3 * hi) return 'post';
  if (hi <= 0.8 && lo >= 0.6 * hi && dy >= 2 * hi) return 'post';
  // A handrail or beam: at most 20 cm in section and at least 2 m long (a loose sill is shorter and stays judged).
  if (dy <= 0.2 && lo <= 0.2 && hi >= 2) return 'post';
  if (lo <= 0.2 && raking(s, tris, axis)) return 'post';
  if (total > 0 && vert < 0.4 * total) return 'not-vertical';
  // A thin plate at least 0.5 m deep both ways (a roof-edge fascia plate, a canopy): a sill is shallower.
  if (dy <= 0.2 && lo >= 0.5) return 'not-vertical';
  return undefined;
}

/**
 * `thinStrips` (default on, the gate): wall rasters also mark the cells a thin strip's edges cross, which grows every wall's silhouette by
 * up to a cell past its end and top and fills the rim of its cut holes. snapOpenings turns it off: it moves and drops assemblies on what a
 * wall really covers. With it on, Valley's terrace balustrade glass (on the slab at a wall's top) fell under the 0.35 drop share and was
 * kept hanging (overhang 6 -> 9, fail 1 -> 3 after 76a26204e; lane valley-felix 2026-10-24). The snap is then stricter than the gate.
 */
export function auditOpenings(s: MaterialSoup, th: GeometryAuditThresholds = GEOMETRY_THRESHOLDS, part = partsOf(s, th.weld), opts: {thinStrips?: boolean; centroidPlane?: boolean} = {}): {assemblies: number; issues: OpeningIssue[]} {
  const nTri = s.indices.length / 3;
  const isOpeningMat = s.materials.map(m => OPENING_MATERIAL.test(m.name));
  // Parts by id.
  const parts = new Map<number, number[]>();
  for (let t = 0; t < nTri; t++) { const l = parts.get(part[t]); if (l) l.push(t); else parts.set(part[t], [t]); }
  const openingParts: {tris: number[]; min: V3; max: V3}[] = [];
  const host: number[] = [];
  for (const tris of parts.values()) {
    const allOpening = tris.every(t => isOpeningMat[s.triMaterial[t]]);
    const bb = bboxOf(s, tris);
    const diag = Math.hypot(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1], bb.max[2] - bb.min[2]);
    if (allOpening && diag <= th.maxOpeningDiag) openingParts.push({tris, ...bb}); else host.push(...tris);
  }
  if (!openingParts.length || !host.length) return {assemblies: 0, issues: []};

  // Assemblies: opening parts whose boxes touch (pane in frame, sill under frame, tracery bars in an arch).
  const pp = openingParts.map((_, i) => i);
  const findA = (a: number): number => { while (pp[a] !== a) { pp[a] = pp[pp[a]]; a = pp[a]; } return a; };
  const tol = th.joinTol; // parts stacked 4.5 cm apart (frame, glass, bars: z-fight clearance) still form one assembly
  const order = openingParts.map((p, i) => i).sort((a, b) => openingParts[a].min[0] - openingParts[b].min[0]);
  for (let ii = 0; ii < order.length; ii++) {
    const A = openingParts[order[ii]];
    for (let jj = ii + 1; jj < order.length; jj++) {
      const B = openingParts[order[jj]];
      if (B.min[0] > A.max[0] + tol) break;
      if (B.min[1] > A.max[1] + tol || A.min[1] > B.max[1] + tol || B.min[2] > A.max[2] + tol || A.min[2] > B.max[2] + tol) continue;
      pp[findA(order[ii])] = findA(order[jj]);
    }
  }
  const groups = new Map<number, number[]>();
  openingParts.forEach((p, i) => { const r = findA(i); const l = groups.get(r); if (l) l.push(...p.tris); else groups.set(r, [...p.tris]); });

  // Gap is measured to everything else in the model (walls and other trim), so a pane 3 cm proud of its tracery reads as 3 cm.
  const grid = new TriGrid(s, Array.from({length: nTri}, (_, i) => i), 1);
  const hostTri = new Uint8Array(nTri);
  for (const t of host) hostTri[t] = 1;
  const hostSoup = asTriSoup(s, host);
  // Walls: vertical host planes at least 1 m tall and wide (rails, cornices and copings are not walls).
  // Planes under 1 m either way never host a part, but they may be a sliver of one (a pand front 1 degree off its row is cut by the
  // greedy clustering into the row plane, a 1.2 m piece and a 0.23 m end strip, Ferdinand Bolstraat 44, #96): they only extend a
  // host's silhouette where they are flush with it (`measure`).
  const segments = clusterWalls(hostSoup, {outwardOnly: false, minArea: 1.5, splitGap: 0.6, centroidPlane: opts.centroidPlane}), isHostSize = (w: WallSegment) => w.vMax - w.vMin >= 1 && w.uMax - w.uMin >= 1;
  const walls = segments.filter(isHostSize), slivers = segments.filter(w => !isHostSize(w));
  // Host triangles that belong to a wall plane; trim touching only other host surfaces (a cartouche, a pediment, a roof) is applied ornament.
  const wallTris = new Set<number>();
  for (const w of walls) for (const i of w.tris) wallTris.add(host[i]);
  const rasters = new Map<WallSegment, WallRaster>();
  const raster = (w: WallSegment) => { let r = rasters.get(w); if (!r) { r = rasterWall(s, w, host, 0.1, opts.thinStrips ?? true); rasters.set(w, r); } return r; };
  // Cover parts (awnings, canopies, signboards) hang in front of the wall. The buried test asks for solid wall behind an opening
  // and for something in front hiding it: cover parts are neither (a raster without them, and blockedAt skips them).
  // Silhouettes (outside / overhang) keep them.
  const isCoverMat = s.materials.map(m => isCoverMaterial(m));
  const coverTri = new Uint8Array(nTri);
  for (const tris of parts.values()) {
    if (!tris.every(t => isCoverMat[s.triMaterial[t]])) continue;
    const bb = bboxOf(s, tris);
    if (bb.max[1] - bb.min[1] <= th.coverMaxHeight) for (const t of tris) coverTri[t] = 1;
  }
  const solidRasters = new Map<WallSegment, WallRaster>();
  const solidRaster = (w: WallSegment) => {
    let r = solidRasters.get(w);
    if (!r) {
      const kept = w.tris.filter(i => !coverTri[host[i]]);
      r = kept.length === w.tris.length ? raster(w) : rasterWall(s, {...w, tris: kept}, host, 0.1, opts.thinStrips ?? true);
      solidRasters.set(w, r);
    }
    return r;
  };

  const issues: OpeningIssue[] = [];
  for (const tris of groups.values()) {
    const bb = bboxOf(s, tris), c = centreOf(bb);
    // Gap to host geometry: vertex-to-triangle distance, zero when an assembly edge pierces a host triangle.
    const near = grid.near([bb.min[0] - 0.6, bb.min[1] - 0.6, bb.min[2] - 0.6], [bb.max[0] + 0.6, bb.max[1] + 0.6, bb.max[2] + 0.6]);
    const own = new Set(tris);
    /** Distance to the first surface covering the ray within L metres (skipping `skip` and cover parts: an awning that hides a
     *  window's head hides it on purpose, as in the photo; it does not make the frame "sunk"), or -1. */
    const blockedAt = (o: V3, d: V3, skip: Set<number>, L = 1.5): number => {
      const e: V3 = [o[0] + d[0] * L, o[1] + d[1] * L, o[2] + d[2] * L];
      let first = -1;
      for (const t of grid.near([Math.min(o[0], e[0]), Math.min(o[1], e[1]), Math.min(o[2], e[2])], [Math.max(o[0], e[0]), Math.max(o[1], e[1]), Math.max(o[2], e[2])])) {
        if (skip.has(t) || coverTri[t]) continue;
        const [a, b, c] = triVerts(s, t);
        const r = rayTriangle(o, d, a, b, c, L);
        if (r >= 0 && (first < 0 || r < first)) first = r; // nearest cover; a second layer behind it is cleared by the next snap pass
      }
      return first;
    };
    const nearTris = near.filter(t => !own.has(t)).map(t => triVerts(s, t));
    /** First host surface along a horizontal ray is the back of a wall (we are inside the building's shell)? */
    const enclosed = (o: V3, d: V3, L = 40): boolean => {
      const st: V3 = [o[0] + d[0] * 0.02, o[1], o[2] + d[2] * 0.02];
      let tBest = Infinity, nBest: V3 | undefined, tie = false;
      const scan = (from: number, to: number, pad: number) => {
        const p: V3 = [st[0] + d[0] * from, st[1], st[2] + d[2] * from], e: V3 = [st[0] + d[0] * to, st[1], st[2] + d[2] * to];
        for (const t of grid.near([Math.min(p[0], e[0]) - pad, st[1] - pad, Math.min(p[2], e[2]) - pad], [Math.max(p[0], e[0]) + pad, st[1] + pad, Math.max(p[2], e[2]) + pad])) {
          if (!hostTri[t]) continue;
          const [a, b, c] = triVerts(s, t), hit = rayTriangle(st, d, a, b, c, L);
          if (hit < 0 || hit > tBest) continue;
          const n = triNormal(a, b, c).n;
          if (hit < tBest) { tBest = hit; nBest = n; tie = false; }
          else if (nBest && n[0] * nBest[0] + n[1] * nBest[1] + n[2] * nBest[2] < 0.999) tie = true;
        }
      };
      // Two metres at a time and no further than the first hit: the box round a slanting 40 m ray holds half the building.
      // Two faces met at the same distance are left to the whole box, whose order has always settled them.
      for (let from = 0; from < L && tBest > from; from += 2) scan(from, Math.min(from + 2, L), 1e-4);
      if (tie) { tBest = Infinity; nBest = undefined; scan(0, L, 0); }
      return !!nBest && nBest[0] * d[0] + nBest[1] * d[1] + nBest[2] * d[2] > 0.2;
    };
    /** Host geometry along a horizontal ray within L metres? */
    const hostWithin = (o: V3, d: V3, L: number): boolean => {
      const e: V3 = [o[0] + d[0] * L, o[1], o[2] + d[2] * L];
      for (const t of grid.near([Math.min(o[0], e[0]), o[1], Math.min(o[2], e[2])], [Math.max(o[0], e[0]), o[1], Math.max(o[2], e[2])])) {
        if (!hostTri[t]) continue;
        const [a, b, c] = triVerts(s, t);
        if (rayTriangle(o, d, a, b, c, L) >= 0) return true;
      }
      return false;
    };
    let gapSq = Infinity, bestV: V3 | undefined, bestH: [V3, V3, V3] | undefined;
    const verts: V3[] = [];
    for (const t of tris) verts.push(...triVerts(s, t));
    vloop: for (const v of verts) for (const h of nearTris) { const d = pointTriangleDistSq(v, h[0], h[1], h[2]); if (d < gapSq) { gapSq = d; bestV = v; bestH = h; if (gapSq <= tol * tol) break vloop; } }
    const towardHost: V3 | undefined = bestV && bestH && gapSq > tol * tol ? sub(closestPointOnTriangle(bestV, bestH[0], bestH[1], bestH[2]), bestV) : undefined;
    if (gapSq > tol * tol) {
      outer: for (const t of tris) {
        const [a, b, cc] = triVerts(s, t);
        for (const [p, q] of [[a, b], [b, cc], [cc, a]] as [V3, V3][]) {
          const d = sub(q, p), L = Math.hypot(d[0], d[1], d[2]);
          if (!(L > 0)) continue;
          const dir: V3 = [d[0] / L, d[1] / L, d[2] / L];
          for (const h of nearTris) if (rayTriangle(p, dir, h[0], h[1], h[2], L) >= 0) { gapSq = 0; break outer; }
        }
      }
    }
    const hostGap = Number.isFinite(gapSq) ? Math.sqrt(gapSq) : 99;
    // Standing on the ground without touching the building: a freestanding railing or gate, not an opening.
    if (bb.min[1] <= 0.02 && hostGap > tol) continue;
    // Nothing at all within 0.6 m: free-standing glazing (a curtain-wall panel, a glass canopy), not a window that
    // came off its wall. Real detached windows stand centimetres to decimetres off.
    if (hostGap > 0.6) continue;
    const gap = hostGap;
    // Facing axis: principal direction of the area-weighted horizontal normals (sign-free, so a box's front and back agree).
    let mxx = 0, mxz = 0, mzz = 0;
    for (const t of tris) {
      const [a, b, cc] = triVerts(s, t), {n, area} = triNormal(a, b, cc);
      if (Math.abs(n[1]) > 0.7) continue;
      mxx += area * n[0] * n[0]; mxz += area * n[0] * n[2]; mzz += area * n[2] * n[2];
    }
    const ang = 0.5 * Math.atan2(2 * mxz, mxx - mzz), axis: [number, number] = [Math.cos(ang), Math.sin(ang)];
    const axisStrength = (mxx + mzz) > 0 ? Math.hypot(mxx - mzz, 2 * mxz) / (mxx + mzz) : 0;
    // Railing posts, balusters, pickets, columns, roof glazing and slabs in opening materials are not wall openings.
    if (nonOpeningShape(s, tris, axis)) continue;

    // Walls this assembly belongs to: vertical host planes within 0.8 m of it whose extent overlaps it. The plane
    // facing the nearest one wins the orientation; every parallel plane in that band counts as wall behind the opening
    // (a window on a pilaster, a buttress or a recessed bay is still on a wall).
    // `any`: every wall plane in reach regardless of orientation (a balcony's rail returns can outweigh its front in the
    // facing-axis estimate, so the balcony rule must not depend on it); `cands`: those within 0.8 m and facing along the assembly's axis.
    const any: {w: WallSegment; sd: number; close: boolean; axisOk: boolean; bare: boolean}[] = [];
    /** Faces of `w` within 0.3 m of the opening's extent (u span of `us`, v from y0 to y1), on its silhouette raster. */
    const nearFaces = (w: WallSegment, us: number[], y0: number, y1: number): boolean => {
      const u0 = Math.min(...us), u1 = Math.max(...us), r = raster(w);
      for (let k = 0; k <= 6; k++) for (const v of [y0, (y0 + y1) / 2, y1]) if (inSilhouette(r, u0 + ((u1 - u0) * k) / 6, v, 0.3)) return true;
      return false;
    };
    for (const w of walls) {
      const axisOk = !(axisStrength > 0.3 && Math.abs(w.n[0] * axis[0] + w.n[1] * axis[1]) < 0.94);
      const sds = [[bb.min[0], bb.min[2]], [bb.max[0], bb.min[2]], [bb.min[0], bb.max[2]], [bb.max[0], bb.max[2]]].map(([x, z]) => w.n[0] * x + w.n[1] * z - w.d);
      const lo = Math.min(...sds), hi = Math.max(...sds);
      // `close` = within 0.8 m (the plain window case); the wider band to `balconyMax` is only used for balconies.
      if (hi < -0.8 || lo > 2 * th.balconyMax) continue;
      const us = [[bb.min[0], bb.min[2]], [bb.max[0], bb.min[2]], [bb.min[0], bb.max[2]], [bb.max[0], bb.max[2]]].map(([x, z]) => x * w.t[0] + z * w.t[1]);
      if (Math.max(...us) < w.uMin - 0.3 || Math.min(...us) > w.uMax + 0.3 || bb.max[1] < w.vMin - 0.3 || bb.min[1] > w.vMax + 0.3) continue;
      // A sparse plane (faces on under SPARSE_PLANE of its box: the coplanar fronts of oriels, aediculae and balconettes
      // along a facade) with no faces where the opening is: `bare`. See the second reading below.
      const bare = w.area < SPARSE_PLANE * (w.uMax - w.uMin) * (w.vMax - w.vMin) && !nearFaces(w, us, bb.min[1], bb.max[1]);
      // Prefer a plane the opening stands on or in front of; a plane it lies wholly behind is usually the inner face of a
      // thin shell (a drum, a tower wall) and only wins when nothing better exists.
      any.push({w, sd: Math.max(0, lo, -hi) + (hi < 0.02 ? 5 : 0), close: lo <= 0.8, axisOk, bare});
    }
    // Planes within 2 cm of each other are a tie: the larger one is the wall (the back face of a pier or band beside a window
    // is not the wall the window is on; sweep 2026-10-13, Rode Hoed).
    any.sort((p, q) => (Math.abs(p.sd - q.sd) > 0.02 ? p.sd - q.sd : q.w.area - p.w.area));
    const cands = any.filter(x => x.close && x.axisOk);

    // Sample the assembly faces turned towards the wall's outside (the visible face of a window) against `group`:
    // the fraction outside the walls' silhouette and the fraction hidden behind solid wall. `reach` is how far in front
    // of a plane (m) a sample still counts as on it.
    const sample = (best: WallSegment, group: WallSegment[], reach: number, facets: WallSegment[] = []): {outside: number; buried: number; clearance?: number} => {
      let nS = 0, nOut = 0, nBur = 0;
      const covers: number[] = [];
      const inward: V3 = [-best.n[0], 0, -best.n[1]], tan: V3 = [best.t[0], 0, best.t[1]];
      let uLo = Infinity, uHi = -Infinity;
      for (const v of verts) { const u = v[0] * best.t[0] + v[2] * best.t[1]; uLo = Math.min(uLo, u); uHi = Math.max(uHi, u); }
      for (const t of tris) {
        const [a, b, cc] = triVerts(s, t), {n, area} = triNormal(a, b, cc);
        if (area < 1e-5 || n[0] * best.n[0] + n[2] * best.n[1] < 0.7) continue;
        for (const p of samplesOn(a, b, cc, 0.15)) {
          nS++;
          let inside = false, behind = false;
          for (const w of group) {
            const u = p[0] * w.t[0] + p[2] * w.t[1], sd = w.n[0] * p[0] + w.n[1] * p[2] - w.d;
            if (sd > reach || sd < -0.8) continue;
            const r = raster(w);
            if (inSilhouette(r, u, p[1], 0.12)) inside = true;
            if (sd < -0.01 && solidAt(solidRaster(w), u, p[1])) behind = true;
          }
          // Curved walls (drums, apses) are many narrow facets: a window spanning two facets is on the wall, not past it.
          for (const w of facets) {
            if (inside) break;
            const sd = w.n[0] * p[0] + w.n[1] * p[2] - w.d;
            if (sd <= reach && sd >= -0.3 && inSilhouette(raster(w), p[0] * w.t[0] + p[2] * w.t[1], p[1], 0.12)) inside = true;
          }
          // Off the wall but enclosed: looking across the opening's plane (either way: the facing estimate can pick a shell's
          // inner face), the first host surface is the inside of the building's own shell. The glazing is the envelope (a
          // curtain wall between fins, a glazed corner), not hanging in the air.
          if (!inside && (enclosed(p, inward) || enclosed(p, [-inward[0], 0, -inward[2]]))) inside = true;
          // Infill: host geometry on both lateral sides within the opening's own extent (glazing spanning between two
          // masses, fins or piers). A window hanging past a wall end has open air on its free side.
          if (!inside) {
            const u = p[0] * best.t[0] + p[2] * best.t[1];
            if (hostWithin(p, tan, uHi - u + 0.3) && hostWithin(p, [-tan[0], 0, -tan[2]], u - uLo + 0.3)) inside = true;
          }
          // Behind the plane and covered by geometry within 1.5 m on the viewer's side: the face never shows.
          if (!inside) nOut++;
          else if (behind) { const r = blockedAt(p, [best.n[0], 0, best.n[1]], own); if (r >= 0) { nBur++; covers.push(r); } }
        }
      }
      covers.sort((x, y) => x - y);
      return nS >= 4 ? {outside: nOut / nS, buried: nBur / nS, clearance: covers.length ? covers[Math.floor(covers.length / 2)] : undefined} : {outside: 0, buried: 0};
    };

    // A grounded part only belongs to a wall it stands against (railings and gates stand off it).
    const best = cands[0] && (bb.min[1] > 0.02 || cands[0].sd <= 0.25) ? cands[0].w : undefined;
    // Facets of a curved wall (a drum or an apse, 11-20 degrees between facets) continue the wall: a window wider than its facet is still on it.
    const group = best ? cands.filter(c => c.w.n[0] * best.n[0] + c.w.n[1] * best.n[1] > 0.94).map(c => c.w) : [];
    let outside = 0, buried = 0, clearance: number | undefined;
    // Facets of a curved wall for the silhouette test: planes in reach turned less than ~37 degrees from the best one.
    const facets = best ? any.filter(c => c.close && c.w.n[0] * best.n[0] + c.w.n[1] * best.n[1] > 0.8).map(c => c.w) : [];
    if (best) ({outside, buried, clearance} = sample(best, group, 0.8, facets));
    // Second reading without the bare sparse planes, kept when it is better (never worse): a plane made of projecting
    // fronts elsewhere on the facade must not host or bury a window on another bay (Hotel Schiller, 2026-11-15: the
    // corner bay's window was hosted by the plane of the oriel balconettes' backs, then read as buried behind the tower).
    if (best && (outside > 0 || buried > 0) && cands.some(c => c.w === best || group.includes(c.w) ? c.bare : false)) {
      const dense = cands.filter(c => !c.bare);
      const best2 = dense[0] && (bb.min[1] > 0.02 || dense[0].sd <= 0.25) ? dense[0].w : undefined;
      if (best2) {
        const group2 = dense.filter(c => c.w.n[0] * best2.n[0] + c.w.n[1] * best2.n[1] > 0.94).map(c => c.w);
        const facets2 = any.filter(c => c.close && !c.bare && c.w.n[0] * best2.n[0] + c.w.n[1] * best2.n[1] > 0.8).map(c => c.w);
        const r = sample(best2, group2, 0.8, facets2);
        if (r.outside + r.buried < outside + buried) ({outside, buried, clearance} = r);
      }
    }

    // Third reading, kept when it is better: only the walls the opening is parallel to (5 degrees), and of those the ones facing the
    // way the larger wall does, seen from outside. A window set into its wall stands behind that wall's face, so the back of the same
    // wall (Museum Van Loon) or of the panes and bands beside it (Andaz Prinsengracht) can be nearer than the wall it is in. A part that
    // touches nothing keeps its plain verdict, and neither share may rise (Rasphuispoort, OBA Oosterdok).
    if (best && gap <= tol && (outside > 0 || buried > 0)) {
      const [ax, az] = axisStrength > 0.3 ? axis : best.n;
      const own3 = cands.filter(x => !x.bare && Math.abs(x.w.n[0] * ax + x.w.n[1] * az) > 0.996 && !enclosed(c, [x.w.n[0], 0, x.w.n[1]])).map(x => x.w);
      const large = own3.reduce<WallSegment | undefined>((a, w) => (a && a.area >= w.area ? a : w), undefined);
      const side = large ? own3.filter(w => w.n[0] * large.n[0] + w.n[1] * large.n[1] > 0) : [];
      if (large && side[0] !== best) {
        const r = sample(side[0], side, 0.8);
        if (r.outside <= outside && r.buried <= buried && r.outside + r.buried < outside + buried) ({outside, buried, clearance} = r);
      }
    }

    // Balcony: trim sitting on a small distinct horizontal slab (within 8 cm of it: rail bars stand a little proud) that sticks out from the wall past 0.8 m.
    // Only consulted where the plain rule has nothing to say or says overhang (a rail face standing in front of the wall
    // can otherwise read as the wall). The slab must touch the wall plane (else the whole balcony floats off it), its
    // projection perpendicular to the wall is capped at `balconyMax`, and the trim must still lie laterally inside the
    // wall's silhouette: a "balcony" 3 m deep, a floating slab, or trim hanging past the wall's side edge all stay overhangs.
    if ((!best || outside > th.overhangWarn) && any.length && (bb.min[1] > 0.02 || any[0].sd <= 0.25)) {
      // Reference walls: the parallel planes the assembly stands in front of, furthest first (the balcony's own rail/fascia
      // face is not the wall; a stepped facade has several planes and the slab must reach one of them).
      const refs = any.map(x => ({w: x.w, d: x.w.n[0] * c[0] + x.w.n[1] * c[2] - x.w.d})).filter(x => x.d >= -0.05).sort((p, q) => q.d - p.d).map(x => x.w);
      const touched = new Set<number>();
      if (refs.length) {
        for (const t of near) {
          if (own.has(t)) continue;
          const tv = triVerts(s, t);
          if (verts.some(v => pointTriangleDistSq(v, tv[0], tv[1], tv[2]) <= 0.08 * 0.08)) touched.add(part[t]);
        }
      }
      let verdict: 'none' | 'ok' | 'bad' = 'none', okRef: WallSegment | undefined;
      for (const ref of refs) {
        if (!touched.size) break;
        let proj = 0, uLo = Infinity, uHi = -Infinity;
        for (const v of verts) { proj = Math.max(proj, ref.n[0] * v[0] + ref.n[1] * v[2] - ref.d); const u = v[0] * ref.t[0] + v[2] * ref.t[1]; uLo = Math.min(uLo, u); uHi = Math.max(uHi, u); }
        // Trim parallel to the wall and at least 0.8 m long (a fascia, a glazed screen), not a post or a fixture that happens to stand near a slab.
        if (proj <= 0.8 || uHi - uLo < 0.8) continue;
        let slabFound = false, slabReaches = false;
        for (const pid of touched) {
          let minSd = Infinity, maxSd = -Infinity, slabArea = 0, y0 = Infinity, y1 = -Infinity, u0 = Infinity, u1 = -Infinity;
          for (const t of parts.get(pid) ?? []) {
            const [a, b, cc] = triVerts(s, t);
            for (const v of [a, b, cc]) {
              const sd = ref.n[0] * v[0] + ref.n[1] * v[2] - ref.d, u = v[0] * ref.t[0] + v[2] * ref.t[1];
              minSd = Math.min(minSd, sd); maxSd = Math.max(maxSd, sd); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); u0 = Math.min(u0, u); u1 = Math.max(u1, u);
            }
            const {n, area} = triNormal(a, b, cc);
            if (n[1] > 0.9 && a[1] >= bb.min[1] - 0.12 && a[1] <= bb.max[1] + 0.15) slabArea += area; // an upward face at the trim's level
          }
          // The trim sits at the slab's outer edge (a fascia, a front screen), not on top of it near the wall.
          // A balcony is a small distinct part: a slab (>= 0.3 m2 of upward face at the trim's level), at most a storey of rail above it,
          // a few metres wide, within 0.6 m of the wall plane (a slab further off is a bay or a porch, not this rule's business).
          if (slabArea >= 0.3 && maxSd >= 0.8 && minSd <= 0.6 && Math.abs(proj - maxSd) <= 0.15 && y1 - y0 <= 1.8 && u1 - u0 <= 8 && maxSd - minSd <= 2 * th.balconyMax + 0.5) { slabFound = true; if (minSd <= tol) slabReaches = true; }
        }
        if (!slabFound) continue;
        if (slabReaches && proj <= th.balconyMax) { verdict = 'ok'; okRef = ref; break; }
        verdict = 'bad';
      }
      if (verdict === 'bad' && !best) { outside = 1; buried = 0; }
      else if (okRef) { const r = sample(okRef, [okRef], th.balconyMax + 0.1); if (!best || r.outside < outside) ({outside, buried, clearance} = r); } // judged laterally; never worsens a plain verdict
    }

    // Guard rail: a balustrade or glazed screen standing on a wall's top edge (a podium roof terrace, a parapet) is not an opening
    // that came off its wall. It must be low (a storey of rail at most), rest on the wall top (its foot within 15 cm below to
    // 10 cm above the top along its whole length) and lie laterally within the wall's extent; a window floating above a wall stays a defect.
    if (best && gap <= tol && outside > th.overhangWarn && bb.max[1] - bb.min[1] <= 1.8) {
      const r = raster(best);
      let u0 = Infinity, u1 = -Infinity;
      for (const v of verts) { const u = v[0] * best.t[0] + v[2] * best.t[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
      const x0 = Math.floor((u0 - r.u0) / r.cell), x1 = Math.floor((u1 - r.u0) / r.cell);
      // A thin post (a balustrade or railing stanchion: <= 15 cm across, <= 1.2 m tall) may stand at the very end of the wall top and on a parapet
      // cap up to 35 cm lower than the silhouette's top cell (rails and copings add a few centimetres of unsilhouetted height).
      const post = Math.max(bb.max[0] - bb.min[0], bb.max[2] - bb.min[2]) <= 0.15 && bb.max[1] - bb.min[1] <= 1.2;
      const lowTol = post ? 0.35 : 0.15, end = post ? 3 : 0;
      let resting = x0 >= 0 - end && x1 < r.nu + end;
      for (let x = Math.max(0, x0); resting && x <= Math.min(r.nu - 1, x1); x++) {
        let hi = r.colHi[x];
        // Within `end` cells of the silhouette's lateral edge the nearest finite column stands in.
        for (let k = 1; !Number.isFinite(hi) && k <= end; k++) hi = Number.isFinite(r.colHi[x + k]) ? r.colHi[x + k] : Number.isFinite(r.colHi[x - k]) ? r.colHi[x - k] : hi;
        resting = Number.isFinite(hi) && bb.min[1] >= hi - lowTol && bb.min[1] <= hi + 0.1;
      }
      if (resting) { outside = 0; buried = 0; clearance = undefined; }
    }

    // Glazed facade: large and made of glazing, so it is the wall itself (a curtain wall, a skewed glass tower face): it cannot overhang or
    // sink behind "the" wall because no other wall is its host. It must still touch the building (floating stays checked above).
    if (outside > 0 || buried > 0) {
      let skin = 0;
      for (const t of tris) { const [a, b, cc] = triVerts(s, t), {n, area} = triNormal(a, b, cc); if (Math.abs(n[1]) < 0.7) skin += area; }
      const glazed = tris.some(t => /^(glass|window|pane|sash)/i.test(s.materials[s.triMaterial[t]].name));
      // Closed glass boxes carry both faces of every pane, so the outward area is about half the summed area.
      if (glazed && skin / 2 >= th.glazedSkinArea) { outside = 0; buried = 0; clearance = undefined; }
    }

    // Small trim whose only contact is with non-wall surfaces (a curved cartouche, a pediment, a roof slope) is ornament applied to that
    // surface, not a window hanging past its wall's end: the wall silhouette does not describe where it may stand.
    if (outside > th.overhangWarn && hostGap <= tol && Math.hypot(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1], bb.max[2] - bb.min[2]) <= 2.5) {
      let touchesWall = false, touchesHost = false;
      probe: for (const v of verts) for (const t of near) {
        if (own.has(t)) continue;
        const [a, b, cc] = triVerts(s, t);
        if (pointTriangleDistSq(v, a, b, cc) > tol * tol) continue;
        touchesHost = true;
        if (wallTris.has(t)) { touchesWall = true; break probe; }
      }
      if (touchesHost && !touchesWall) outside = 0;
    }

    const mats = [...new Set(tris.map(t => s.materials[s.triMaterial[t]].name))].sort();
    const base = {materials: mats, min: bb.min, max: bb.max, centre: c, gap, outside: +outside.toFixed(2), buried: +buried.toFixed(2), wallBearing: best?.bearingDeg, wallNormal: best?.n, towardHost, clearance, triangles: tris};
    // A part sunk wholly inside the wall is buried, not floating, even though no wall surface touches it.
    if (buried > 0.5) issues.push({...base, kind: 'buried', severity: 'warn'});
    // Floating with no wall plane in reach (only roofs, slabs or other trim nearby) is reported but not failed: it is not a
    // window that came off its wall (sweep 2026-10-13: hidden skylight ribs under a glass ridge).
    else if (gap > th.floatTol) issues.push({...base, kind: 'floating', severity: gap > th.floatFail && best ? 'fail' : 'warn'});
    else if (outside > th.overhangWarn) issues.push({...base, kind: 'overhang', severity: outside > th.overhangFail ? 'fail' : 'warn'});
    else if (buried > th.buriedWarn) issues.push({...base, kind: 'buried', severity: 'warn'});
  }
  // Past the wall's edge: read again against the planes clustered by distance, as `openingsWithinWalls` does. The default clustering
  // takes a far-off sliver a degree or two askew into a facade's plane, or the facade into the sliver's, and which it is changes
  // with the triangle order (Klapmutsenveem 30, 75 m from its origin). An opening that hangs past its wall does so in both readings.
  if (!opts.centroidPlane && issues.some(i => i.kind === 'overhang')) {
    const again = auditOpenings(s, th, part, {...opts, centroidPlane: true}).issues, key = (i: OpeningIssue) => [...i.min, ...i.max].join();
    const second = new Map(again.map(i => [key(i), i]));
    const kept = issues.flatMap(i => i.kind !== 'overhang' ? [i] : second.has(key(i)) ? [second.get(key(i))!.kind === 'overhang' ? i : second.get(key(i))!] : []);
    issues.splice(0, issues.length, ...kept);
  }
  return {assemblies: groups.size, issues: issues.sort((a, b) => issueWeight(b) - issueWeight(a))};
}

const extent = (i: {min: V3; max: V3}) => Math.hypot(i.max[0] - i.min[0], i.max[1] - i.min[1], i.max[2] - i.min[2]);

// ---------------------------------------------------------------------------------------------------------------
// 1b. Openings within their walls (hard gate, 2026-10-16: the Krijtberg's transept windows rising past the gable rakes
//     into the roof planes; the De Baarsjes roof-above-parapet case from the other direction).

/** Roof-class materials: the kit's roof slots and the landmark palette's roofing names. */
export const ROOF_MATERIAL = /^(slate|roof|tile|bitumen|copper|zinc|lead|shingle|pantile)/i;
export const ROOF_SLOTS = new Set(['roofTile', 'slate', 'bitumen']);
export function isRoofMaterial(m: {name: string; slot?: string; materialSlot?: string}): boolean {
  const slot = m.materialSlot ?? m.slot;
  return (slot ? ROOF_SLOTS.has(slot) : false) || ROOF_MATERIAL.test(m.name);
}
/** Opening materials by slot (kit exports name their materials `<tint>_<slot>`) or by palette name (landmarks). */
export const OPENING_SLOTS = new Set(['glass', 'frame', 'door']);
/** Materials of parts that hang in front of a wall rather than being one (awnings, canopies, signs): the `paint` slot, or by
 *  name on legacy models without slots. Classed by slot first, like `isOpeningMaterial`. */
export const COVER_SLOTS = new Set(['paint']);
export const COVER_MATERIAL = /^(awning|canopy|canvas|marquee|luifel|zonnescherm)/i;
export function isCoverMaterial(m: {name: string; slot?: string; materialSlot?: string}): boolean {
  const slot = m.materialSlot ?? m.slot;
  return (slot ? COVER_SLOTS.has(slot) : false) || COVER_MATERIAL.test(m.name);
}
/** A furnished room seen through shop glass (blockFace/shopRooms.ts bakes it as `<hex>_paint_room`): behind the front, never a
 *  wall that hosts an opening nor an opening itself. Its back and side walls and shelves joined the wall clustering and moved a
 *  front's planes (hooft-29-63: a cornice frame 16 m up read 2.3 m2 "outside"). */
export const INTERIOR_MATERIAL = /_room$/;
export function isInteriorMaterial(m: {name: string}): boolean { return INTERIOR_MATERIAL.test(m.name); }
export function isOpeningMaterial(m: {name: string; slot?: string; materialSlot?: string}): boolean {
  const slot = m.materialSlot ?? m.slot;
  return (slot ? OPENING_SLOTS.has(slot) : false) || OPENING_MATERIAL.test(m.name);
}

export interface WithinWallsOptions {
  /** Silhouette tolerance (m): a sample this close outside the wall raster still counts as on it. */
  tol: number;
  /** A part with more than this (m2) of its face outside fails. */
  failM2: number;
  /** Spacing (m) of the face samples (each carries its triangle's projected area / sample count). */
  step: number;
}
export const WITHIN_WALLS: WithinWallsOptions = {tol: 0.05, failM2: 0.02, step: 0.05};

export interface OpeningOutsideWall {
  materials: string[];
  min: V3; max: V3; centre: V3;
  /** Area (m2) of the part's face turned to the wall's outside, projected onto the wall plane. */
  faceM2: number;
  /** Area (m2) of that face outside the host wall's silhouette or through a roof-class surface (`roofM2` is the roof share, included). */
  outsideM2: number;
  roofM2: number;
  /** An edge of the part crosses a roof-class triangle. */
  piercesRoof: boolean;
  wallBearing: number;
  wallNormal: [number, number];
  triangles: number[];
}

export interface WithinWallsReport {
  /** Opening-material parts in the model, those judged against a host wall, and those with no vertical wall plane within 0.8 m (reported, not judged). */
  parts: number; judged: number; hostless: number;
  /** Sum of `outsideM2` over the judged parts. */
  outsideM2: number;
  /** Judged parts with any face outside, worst first; `failing` is the subset over `failM2` (or piercing a roof). */
  outside: OpeningOutsideWall[];
  failing: OpeningOutsideWall[];
  options: WithinWallsOptions;
}

/** A part's foot this far over its wall's local top (m) clears the wall: past the silhouette tolerance (5 cm). */
export const FOOT_CLEARS_M = 0.06;
/**
 * Does a part spanning wall-local u `u0..u1` with its foot at `footY` stand wholly above the wall `r` at those columns?
 * The local top is the highest point of the wall's faces over the part's columns (`colTop` when given, else the top of the
 * highest occupied cell, `colHi`); columns with no wall do not count, and a part over no wall column at all is left to the
 * other rules (false). The cell top stands up to a 10 cm cell over the wall: a dormer 8 cm over a 15.93 m attic top read
 * against a 16.0 m cell top and stayed judged by the front below it (bilder-153622-156732, 2.5 m2 "outside").
 */
export function footClearsWall(r: {u0: number; cell: number; nu: number; colHi: ArrayLike<number>; colTop?: ArrayLike<number>}, u0: number, u1: number, footY: number): boolean {
  let top = -Infinity;
  const tops = r.colTop ?? r.colHi;
  for (let x = Math.max(0, Math.floor((u0 - r.u0) / r.cell)); x <= Math.min(r.nu - 1, Math.floor((u1 - r.u0) / r.cell)); x++) if (Number.isFinite(r.colHi[x]) && Number.isFinite(tops[x])) top = Math.max(top, tops[x]);
  return Number.isFinite(top) && footY > top + FOOT_CLEARS_M;
}

/** Within `ROOF_TOUCH_M` of a roof triangle's edges, an opening edge's crossing is a touch, not a pierce (Helmersbuurt cornices, #81). */
export const ROOF_TOUCH_M = 0.005;
const segDistSq = (q: V3, a: V3, b: V3): number => {
  const ab = sub(b, a), aq = sub(q, a), L2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
  const t = L2 > 0 ? Math.max(0, Math.min(1, (aq[0] * ab[0] + aq[1] * ab[1] + aq[2] * ab[2]) / L2)) : 0;
  const d: V3 = [aq[0] - ab[0] * t, aq[1] - ab[1] * t, aq[2] - ab[2] * t];
  return d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
};
/** Is `q` (a point on the triangle's plane) within ROOF_TOUCH_M of one of its edges? */
export function onTriangleBoundary(q: V3, a: V3, b: V3, c: V3): boolean {
  return Math.min(segDistSq(q, a, b), segDistSq(q, b, c), segDistSq(q, c, a)) <= ROOF_TOUCH_M * ROOF_TOUCH_M;
}

/**
 * Every opening part (one connected piece of glass, frame, door, louvre, bar) must lie, projected onto its host wall, inside that
 * wall's silhouette (tol 0.05 m) and must not run through a roof-class surface. Per part the outside area is reported in m2 and a
 * part fails above `failM2` (0.02 m2 = a 2 x 10 cm corner). Unlike `auditOpenings` (assemblies, fractions, soft) this is a hard rule
 * for the build pipeline: parts are judged one by one so a single lancet poking past a gable rake is caught beside twenty good ones.
 *
 * Host wall: the vertical host plane (`clusterWalls`, >= 1 m each way) nearest in front of or behind the part within 0.8 m whose
 * normal agrees with the part's facing axis; parallel planes within that band and curved-wall facets (< 37 degrees off) extend the
 * silhouette as in `auditOpenings`. Exempt: posts/rails/slabs in opening materials (`nonOpeningShape`), glazed skins
 * (>= glazedSkinArea of outward glass: the glass IS the wall), parts with no host wall (counted `hostless`), and a low guard rail
 * standing on the wall's top edge. Roof rule: a roof-class triangle (`isRoofMaterial`, not vertical) that an edge of the part crosses
 * is pierced; the part fails outright, and the share of its face on the roof's upper side within that triangle is reported as
 * `roofM2` (a roof plane drawn over a parapet across a window: the window's top emerges through the slates). A dormer window's roof
 * meets the dormer's own wall and crosses no window, so it is not a pierce.
 */
export function openingsWithinWalls(s: MaterialSoup, th: GeometryAuditThresholds = GEOMETRY_THRESHOLDS, options: Partial<WithinWallsOptions> = {}): WithinWallsReport {
  const opt = {...WITHIN_WALLS, ...options};
  const nTri = s.indices.length / 3;
  const isOpeningMat = s.materials.map(m => isOpeningMaterial(m));
  const isRoofMat = s.materials.map(m => isRoofMaterial(m)), isInterior = s.materials.map(m => isInteriorMaterial(m));
  // Parts are connected pieces of opening material only: a pane shares its outline vertices with the hole in its stone ring (the
  // Krijtberg's lancets, every extruded tracery window), so welded whole-model parts would fold the glass into the ring and judge nothing.
  const host: number[] = [], openTris: number[] = [];
  // An open retail bay's lining (material `retailBay`, buildingRecipe/retailSlot.ts) is the inside of a void the live shop fills:
  // its 4 m jambs and back are not walls, and as host planes they judged an oriel's side lights 0.6 m beside a jamb (Vijzelstraat
  // 83-103) and split the front's clusters. Absent = every triangle as before.
  const bayLining = s.materials.map(m => m.retailBay === true);
  for (let t = 0; t < nTri; t++) { if (bayLining[s.triMaterial[t]] || isInterior[s.triMaterial[t]]) continue; (isOpeningMat[s.triMaterial[t]] ? openTris : host).push(t); }
  const openingParts: {tris: number[]; min: V3; max: V3}[] = [];
  if (openTris.length) {
    const sub = asTriSoup(s, openTris), subPart = partsOf({positions: sub.positions, indices: sub.indices, triMaterial: openTris.map(t => s.triMaterial[t]), materials: s.materials}, th.weld);
    const parts = new Map<number, number[]>();
    openTris.forEach((t, i) => { const l = parts.get(subPart[i]); if (l) l.push(t); else parts.set(subPart[i], [t]); });
    for (const tris of parts.values()) {
      const bb = bboxOf(s, tris);
      if (extent(bb) <= th.maxOpeningDiag) openingParts.push({tris, ...bb}); else host.push(...tris);
    }
  }
  const empty: WithinWallsReport = {parts: openingParts.length, judged: 0, hostless: 0, outsideM2: 0, outside: [], failing: [], options: opt};
  if (!openingParts.length || !host.length) return empty;

  // Roof-class surfaces: roof materials on faces that are not vertical (a slate-clad wall is a wall).
  const roofTri = new Uint8Array(nTri);
  for (const t of host) if (isRoofMat[s.triMaterial[t]]) { const [a, b, c] = triVerts(s, t); if (Math.abs(triNormal(a, b, c).n[1]) >= 0.2) roofTri[t] = 1; }
  const grid = new TriGrid(s, host, 1);
  const hostSoup = asTriSoup(s, host);
  // Planes under 1 m either way never host a part, but they may be a sliver of one (a pand front 1 degree off its row is cut by the
  // greedy clustering into the row plane, a 1.2 m piece and a 0.23 m end strip, Ferdinand Bolstraat 44, #96): they only extend a
  // host's silhouette where they are flush with it (`measure`).
  const segments = clusterWalls(hostSoup, {outwardOnly: false, minArea: 1.5, splitGap: 0.6}), isHostSize = (w: WallSegment) => w.vMax - w.vMin >= 1 && w.uMax - w.uMin >= 1;
  const walls = segments.filter(isHostSize), slivers = segments.filter(w => !isHostSize(w));
  type PlaneSet = {walls: WallSegment[]; slivers: WallSegment[]};
  // The same planes clustered by distance from each cluster's own plane (`centroidPlane`), read only for a part that fails
  // (below): the default clustering joins faces a degree or two apart by their own plane offsets, which far from the origin puts
  // a front in a plane a metre behind it (evertsen-91-135 Jan Evertsenstraat 97: its glass-block band read 8.8 m2 "outside").
  let centroidPlanes: PlaneSet | undefined;
  const centroidSet = (): PlaneSet => centroidPlanes ??= (() => {
    const segs = clusterWalls(hostSoup, {outwardOnly: false, minArea: 1.5, splitGap: 0.6, centroidPlane: true});
    return {walls: segs.filter(isHostSize), slivers: segs.filter(w => !isHostSize(w))};
  })();
  const rasters = new Map<WallSegment, WallRaster>();
  const raster = (w: WallSegment) => { let r = rasters.get(w); if (!r) { r = rasterWall(s, w, host); rasters.set(w, r); } return r; };

  const out: OpeningOutsideWall[] = [];
  let judged = 0, hostless = 0, total = 0;
  // Facing axis (as auditOpenings): principal direction of the area-weighted horizontal normals.
  const facing = (tris: number[]) => {
    let mxx = 0, mxz = 0, mzz = 0, skin = 0;
    for (const t of tris) {
      const [a, b, cc] = triVerts(s, t), {n, area} = triNormal(a, b, cc);
      if (Math.abs(n[1]) > 0.7) continue;
      skin += area;
      mxx += area * n[0] * n[0]; mxz += area * n[0] * n[2]; mzz += area * n[2] * n[2];
    }
    const ang = 0.5 * Math.atan2(2 * mxz, mxx - mzz);
    return {axis: [Math.cos(ang), Math.sin(ang)] as [number, number], strength: (mxx + mzz) > 0 ? Math.hypot(mxx - mzz, 2 * mxz) / (mxx + mzz) : 0, skin};
  };
  const isGlazed = (tris: number[]) => tris.some(t => { const m = s.materials[s.triMaterial[t]]; return (m.materialSlot ?? m.slot) === 'glass' || /^(glass|window|pane|sash)/i.test(m.name); });
  const facings = openingParts.map(p => facing(p.tris)), panes = openingParts.map((p, k) => ({p, f: facings[k]})).filter(x => x.f.strength > 0.3 && isGlazed(x.p.tris));
  for (const [k, p] of openingParts.entries()) {
    const {tris} = p, bb = {min: p.min, max: p.max}, c = centreOf(bb);
    const {axis, strength: axisStrength, skin} = facings[k];
    if (nonOpeningShape(s, tris, axis)) continue;
    const glazed = isGlazed(tris);
    if (!glazed && corniceShape(s, tris, axis)) continue;
    if (glazed && skin / 2 >= th.glazedSkinArea) continue;
    /** The host wall read on a facing `axis` (its `axisStrength`): null when no wall in reach hosts the part. */
    const readHost = (axis: [number, number], axisStrength: number, planes: PlaneSet = {walls, slivers}) => {
    // Candidate host walls: within 0.8 m either way, laterally/vertically overlapping, facing along the part's axis, and at least
    // three times the part's own face (a window's stone ring, a surround or a sill is host material too, but it is not the wall:
    // judged against its own ring every lancet fits).
    const corners = [[bb.min[0], bb.min[2]], [bb.max[0], bb.min[2]], [bb.min[0], bb.max[2]], [bb.max[0], bb.max[2]]];
    const partFace = Math.max(skin / 2, (bb.max[1] - bb.min[1]) * Math.max(bb.max[0] - bb.min[0], bb.max[2] - bb.min[2]) * 0.5);
    const cands: {w: WallSegment; sd: number; sparse: boolean}[] = [], pieces: WallSegment[] = [];
    // Backed: a plane in reach facing as the wall beside it stands under the part's span with its top below the part's foot (a front under a dormer or a
    // roof light). Only such a part, or one turned off the wall (below), may skip a wall it stands wholly beside; any other
    // part is judged against the wall beside it and fails as outside, as before round 17 (a window past a wall's end, wou-12-22; a ground-floor glass box beside its
    // front, apollolaan-4; round 18 audit of the round 17 rule over every landmark and kit GLB).
    const backed = (beside: WallSegment) => [...planes.walls, ...planes.slivers].some(w => {
      if (w === beside || w.n[0] * beside.n[0] + w.n[1] * beside.n[1] < 0.94) return false;
      const sds = corners.map(([x, z]) => w.n[0] * x + w.n[1] * z - w.d);
      if (Math.max(...sds) < -0.8 || Math.min(...sds) > 0.8) return false;
      const us = corners.map(([x, z]) => x * w.t[0] + z * w.t[1]);
      return Math.max(...us) >= w.uMin - opt.tol && Math.min(...us) <= w.uMax + opt.tol && w.vMin <= bb.max[1] + 0.3 && footClearsWall(raster(w), Math.min(...us), Math.max(...us), bb.min[1]);
    });
    // Turned: a part facing more than ~10 degrees off the wall beside it stands on another face (a canted bay's side light
    // beside a corner chamfer, obrecht-75-81: 18 degrees off); a pane parallel to the wall beside it is that wall's.
    const turned = (w: WallSegment) => axisStrength > 0.3 && Math.abs(w.n[0] * axis[0] + w.n[1] * axis[1]) < 0.985;
    for (const w of [...planes.walls, ...planes.slivers]) {
      if (axisStrength > 0.3 && Math.abs(w.n[0] * axis[0] + w.n[1] * axis[1]) < 0.94) continue;
      const sds = corners.map(([x, z]) => w.n[0] * x + w.n[1] * z - w.d), lo = Math.min(...sds), hi = Math.max(...sds);
      if (hi < -0.8 || lo > 0.8) continue;
      const us = corners.map(([x, z]) => x * w.t[0] + z * w.t[1]);
      if (Math.max(...us) < w.uMin - 0.3 || Math.min(...us) > w.uMax + 0.3 || bb.max[1] < w.vMin - 0.3 || bb.min[1] > w.vMax + 0.3) continue;
      // Wholly beside the wall (no wall column within the silhouette tolerance of the part's span): not its host. A window
      // poking past a wall's end still overlaps it and stays judged; a pane standing clear beside it belongs to another wall
      // (a dormer next to a gable on part of the front, heije-40-56; a canted bay's side light next to a corner chamfer,
      // obrecht-75-81) and is judged there or counted hostless. Lean faces round 17; only when backed (round 18).
      if ((turned(w) || backed(w)) && (Math.max(...us) < w.uMin - opt.tol || Math.min(...us) > w.uMax + opt.tol)) continue;
      // Wholly above the wall where the part stands: a dormer pane behind the cornice of a low house whose row cluster also
      // holds taller fronts (the cluster's vMax is the tallest member's; Eerste Helmersstraat 217-229 beside 213-215, #81).
      // A window rising past the wall top has its foot inside the wall; a part whose foot clears the wall's local top is a
      // dormer or roof light, not this wall's opening.
      if (footClearsWall(raster(w), Math.min(...us), Math.max(...us), bb.min[1])) continue;
      // smaller planes in reach: fragments of a host wall (they extend its silhouette, see `measure`), never hosts themselves
      if (w.area < 3 * partFace || !isHostSize(w)) { pieces.push(w); continue; }
      cands.push({w, sd: Math.max(0, lo, -hi) + (hi < 0.02 ? 5 : 0), sparse: w.area < SPARSE_PLANE * (w.uMax - w.uMin) * (w.vMax - w.vMin)});
    }
    cands.sort((p, q) => (Math.abs(p.sd - q.sd) > 0.02 ? p.sd - q.sd : q.w.area - p.w.area));
    if (!cands.length) return null;
    /** The part's face turned to `w`'s outside, sampled against the parallel planes and curved facets around `w`: projected area and the share outside. */
    const measure = (w: WallSegment): {faceM2: number; outsideM2: number; samples: V3[]; weights: number[]} => {
      // Fragments of the same wall: one 3DBAG wall is often clustered into several planes (member normals a few tenths of a degree
      // apart move `d` by decimetres 70 m from the origin), so the rows above and below a window can each be a plane too small to
      // host it. A piece within 3 cm of `w`'s plane at the part joins the silhouette; a stone ring or surround stands prouder.
      // "At the part" is where the piece meets it: the piece's own surface at the end of its span nearest the part's centre (a
      // pand front a degree off its row's plane is split where it drifts past the cluster tolerance; judged at a part centre 1.5 m
      // away, or through the tilted plane's d far from the origin, the flush remainder read 3-4 cm off, Ferdinand Bolstraat 44, #96).
      const at = (g: WallSegment) => g.n[0] * c[0] + g.n[1] * c[2] - g.d, sw = at(w);
      const flush = (g: WallSegment) => {
        const us = corners.map(([x, z]) => x * g.t[0] + z * g.t[1]), cu = c[0] * g.t[0] + c[2] * g.t[1], lo = Math.max(g.uMin, Math.min(...us)), hi = Math.min(g.uMax, Math.max(...us));
        const u = lo <= hi ? Math.min(hi, Math.max(lo, cu)) : cu, q = [g.n[0] * g.d + u * g.t[0], g.n[1] * g.d + u * g.t[1]];
        return Math.abs(w.n[0] * q[0] + w.n[1] * q[1] - w.d) <= 0.03;
      };
      const group = [...cands.map(x => x.w), ...pieces].filter(g => g.n[0] * w.n[0] + g.n[1] * w.n[1] > 0.94 && (g === w || cands.some(x => x.w === g) || flush(g))), groupRasters = group.map(raster);
      // Facets of a curved or polygonal wall continue it: neighbours turned less than ~46 degrees (an octagonal tower's facets are 45 apart).
      const facets = cands.filter(x => x.w.n[0] * w.n[0] + x.w.n[1] * w.n[1] > 0.7).map(x => x.w);
      let faceM2 = 0, outsideM2 = 0;
      const samples: V3[] = [], weights: number[] = [];
      for (const t of tris) {
        const [a, b, cc] = triVerts(s, t), {n, area} = triNormal(a, b, cc);
        const facing = n[0] * w.n[0] + n[2] * w.n[1];
        if (area < 1e-6 || facing < 0.7) continue;
        const pts = samplesOn(a, b, cc, opt.step), wgt = area * facing / pts.length;
        for (const q of pts) {
          faceM2 += wgt;
          let inside = false;
          if (inGroupSilhouette(groupRasters, q, opt.tol)) inside = true;
          for (const g of facets) { if (inside) break; const sd = g.n[0] * q[0] + g.n[1] * q[2] - g.d; if (sd <= 0.8 && sd >= -0.3 && inSilhouette(raster(g), q[0] * g.t[0] + q[2] * g.t[1], q[1], opt.tol)) inside = true; }
          if (!inside) outsideM2 += wgt; else { samples.push(q); weights.push(wgt); }
        }
      }
      return {faceM2, outsideM2, samples, weights};
    };
    // Host wall: of the planes in reach (nearest first, at most six), the one the part fits best. A kit window sits 20-30 cm behind its
    // wall plane inside the reveal, so "in front of" cannot decide; a closed pane's back face must not be judged against an inner plane.
    const measured = new Map<WallSegment, ReturnType<typeof measure>>();
    // A sparse plane (faces on under SPARSE_PLANE of its box) is scattered fragments clustered into one plane, not a wall: it hosts
    // only a part that mostly stands on it, as in auditOpenings' bare-plane reading (Hotel Schiller). ruysch-307-393 162696: a
    // stone dormer's pane judged against 8.1 m2 over a 9 x 16.6 m box (5 %), the dormer's pediment 15 m over two door reveals,
    // the pane wholly under the pediment and so "outside"; before the door reveals that plane did not exist and the pane was hostless.
    const offSparse = (c: {sparse: boolean}, m: {faceM2: number; outsideM2: number}) => c.sparse && m.outsideM2 > m.faceM2 / 2;
    const select = (skipSparse: boolean) => {
      let best: WallSegment | undefined, fit: ReturnType<typeof measure> | undefined, sparse = false;
      for (const cnd of cands.slice(0, 6)) {
        let m = measured.get(cnd.w);
        if (!m) measured.set(cnd.w, m = measure(cnd.w));
        if (m.faceM2 <= 0) continue;
        if (skipSparse && offSparse(cnd, m)) continue;
        if (!fit || m.outsideM2 < fit.outsideM2 - 1e-6) { best = cnd.w; fit = m; sparse = offSparse(cnd, m); }
        if (fit.outsideM2 <= 1e-6) break;
      }
      return best && fit ? {best, fit, sparse} : null;
    };
    // Read with every plane first; a host that is such a sparse plane is read again without them, kept when better (never worse):
    // no other plane in reach leaves the part hostless.
    const all = select(false);
    if (all?.sparse) { const dense = select(true); if (!dense || dense.fit.outsideM2 < all.fit.outsideM2) return dense; }
    return all;
    };
    let host = readHost(axis, axisStrength);
    // A frame ring's own axis is weak: its reveal and edge faces weigh about as much as its front and back (schuyt-18-34, a canted
    // erker's return light at the corner: 0.08, its pane 0.92), so walls turned well off its pane stay in reach and judge it
    // (the corner's side wall, 24 degrees off its pane, and a sparse plane of the erker's back faces), while its pane is hostless.
    // A frame that fails on its own axis is read again facing as the pane it encloses (the pane's box inside its own, 3 cm); the
    // second reading is kept only when better (never worse), so no part that passes today changes.
    if (host && host.fit.outsideM2 > opt.failM2 && !glazed && axisStrength <= 0.3) {
      const pane = panes.find(x => [0, 1, 2].every(a => x.p.min[a] >= p.min[a] - 0.03 && x.p.max[a] <= p.max[a] + 0.03));
      const again = pane ? readHost(pane.f.axis, pane.f.strength) : undefined;
      if (pane && (!again || again.fit.outsideM2 < host.fit.outsideM2)) host = again ?? null;
    }
    // The jamb or head board of a frame deeper than it is wide faces its pane, not the street: with the window set in, the reveals of the
    // holes above and below it line up into a "wall" beside it that ends at every sill (Huis met de Kabouters). It is read again
    // facing as the pane it runs along, kept only when better.
    if (host && host.fit.outsideM2 > opt.failM2 && !glazed && axisStrength > 0.3) {
      const beside = panes.find(x => Math.abs(x.f.axis[0] * axis[0] + x.f.axis[1] * axis[1]) < 0.2 && [0, 1, 2].every(a => x.p.min[a] <= p.max[a] + 0.03 && x.p.max[a] >= p.min[a] - 0.03)
        && Math.min(x.p.max[1], p.max[1]) - Math.max(x.p.min[1], p.min[1]) > 0.8 * (p.max[1] - p.min[1]));
      const again = beside ? readHost(beside.f.axis, beside.f.strength) : undefined;
      if (again && again.fit.outsideM2 < host.fit.outsideM2) host = again;
    }
    /** Guard rail on the wall's top edge: low (<= 1.8 m), its foot within 15 cm below to 10 cm above `w`'s top along its whole length. */
    const restsOnTop = (w: WallSegment): boolean => {
      if (bb.max[1] - bb.min[1] > 1.8) return false;
      const r = raster(w);
      let u0 = Infinity, u1 = -Infinity;
      for (const t of tris) for (const v of triVerts(s, t)) { const u = v[0] * w.t[0] + v[2] * w.t[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
      const x0 = Math.floor((u0 - r.u0) / r.cell), x1 = Math.floor((u1 - r.u0) / r.cell);
      let resting = x0 >= 0 && x1 < r.nu;
      for (let x = Math.max(0, x0); resting && x <= Math.min(r.nu - 1, x1); x++) resting = Number.isFinite(r.colHi[x]) && bb.min[1] >= r.colHi[x] - 0.15 && bb.min[1] <= r.colHi[x] + 0.1;
      return resting;
    };
    // Still failing: read again against the planes clustered by distance (`centroidSet`), kept only when better and when the
    // first reading is not a guard rail on its wall's top (exempt there), so no part that passes today changes.
    if (host && host.fit.outsideM2 > opt.failM2 && !restsOnTop(host.best)) {
      const again = readHost(axis, axisStrength, centroidSet());
      if (again && again.fit.outsideM2 < host.fit.outsideM2) host = again;
    }
    if (!host) { hostless++; continue; }
    judged++;
    const {best, fit} = host;
    // Pierced roof planes: an edge of the part crosses a roof-class triangle (a roof drawn across a window, a lancet through a rake).
    const pierced: {n: V3; d: number; a: V3; b: V3; c: V3}[] = [];
    const nearRoof = grid.near([bb.min[0] - 0.05, bb.min[1] - 0.05, bb.min[2] - 0.05], [bb.max[0] + 0.05, bb.max[1] + 0.05, bb.max[2] + 0.05]).filter(t => roofTri[t]);
    for (const t of nearRoof) {
      const [ra, rb, rc] = triVerts(s, t);
      let crossed = false;
      edges: for (const pt of tris) {
        const v = triVerts(s, pt);
        for (const [p0, p1] of [[v[0], v[1]], [v[1], v[2]], [v[2], v[0]]] as [V3, V3][]) {
          const d = sub(p1, p0), L = Math.hypot(d[0], d[1], d[2]);
          if (!(L > 0)) continue;
          const dir: V3 = [d[0] / L, d[1] / L, d[2] / L], hit = rayTriangle(p0, dir, ra, rb, rc, L);
          // A hit on the roof triangle's own boundary (a cornice whose top edge IS the eave edge of the roof drawn from it, a
          // cornice end through the vertex of the neighbour's eaves ledge one eaves step higher) is a touch, 0 m2: not a pierce.
          if (hit > 0.002 && hit < L - 0.002 && !onTriangleBoundary([p0[0] + dir[0] * hit, p0[1] + dir[1] * hit, p0[2] + dir[2] * hit], ra, rb, rc)) { crossed = true; break edges; }
        }
      }
      if (!crossed) continue;
      let rn = triNormal(ra, rb, rc).n;
      if (rn[1] < 0) rn = [-rn[0], -rn[1], -rn[2]]; // the roof's outer side is up
      pierced.push({n: rn, d: rn[0] * ra[0] + rn[1] * ra[1] + rn[2] * ra[2], a: ra, b: rb, c: rc});
    }
    /** Is the sample on the outer (upper) side of a pierced roof plane, within that triangle's footprint? */
    const throughRoof = (q: V3): boolean => {
      for (const r of pierced) {
        const sd = r.n[0] * q[0] + r.n[1] * q[1] + r.n[2] * q[2] - r.d;
        if (sd <= 0.005) continue;
        const foot: V3 = [q[0] - r.n[0] * sd, q[1] - r.n[1] * sd, q[2] - r.n[2] * sd];
        if (pointTriangleDistSq(foot, r.a, r.b, r.c) <= 1e-6) return true;
      }
      return false;
    };
    const faceM2 = fit.faceM2;
    let outsideM2 = fit.outsideM2, roofM2 = 0;
    // Inside the wall's outline but emerging through a roof plane drawn across it: the share above the roof.
    if (pierced.length) fit.samples.forEach((q, i) => { if (throughRoof(q)) { roofM2 += fit!.weights[i]; outsideM2 += fit!.weights[i]; } });
    // Guard rail on the wall's top edge: low (<= 1.8 m), its foot within 15 cm below to 10 cm above the top along its whole length.
    if (outsideM2 > 0 && restsOnTop(best)) continue;
    const piercesRoof = pierced.length > 0;
    total += outsideM2;
    if (outsideM2 > 1e-6 || piercesRoof) {
      const mats = [...new Set(tris.map(t => s.materials[s.triMaterial[t]].name))].sort();
      out.push({materials: mats, min: bb.min, max: bb.max, centre: c, faceM2: +faceM2.toFixed(3), outsideM2: +outsideM2.toFixed(3), roofM2: +roofM2.toFixed(3), piercesRoof, wallBearing: best.bearingDeg, wallNormal: best.n, triangles: tris});
    }
  }
  out.sort((a, b) => b.outsideM2 - a.outsideM2 || Number(b.piercesRoof) - Number(a.piercesRoof));
  return {parts: openingParts.length, judged, hostless, outsideM2: +total.toFixed(3), outside: out, failing: out.filter(o => o.outsideM2 > opt.failM2 || o.piercesRoof), options: opt};
}

function issueWeight(i: OpeningIssue): number {
  const size = extent(i);
  return (i.severity === 'fail' ? 10 : 1) * size * (i.kind === 'floating' ? Math.min(1, i.gap) * 4 : i.kind === 'overhang' ? i.outside * 3 : i.buried);
}

/** Shrink a triangle toward its incentre by `abut` metres (zFightArea's abutment tolerance); null when it vanishes. */
function shrinkTri(p: V3[], abut: number): V3[] | null {
  if (!abut) return p;
  const d = (u: V3, v: V3) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]);
  const la = d(p[1], p[2]), lb = d(p[0], p[2]), lc = d(p[0], p[1]), per = la + lb + lc;
  const area = triNormal(p[0], p[1], p[2]).area, r = (2 * area) / per;
  if (r <= abut) return null;
  const c = [0, 1, 2].map(k => (la * p[0][k] + lb * p[1][k] + lc * p[2][k]) / per), f = (r - abut) / r;
  return p.map(v => v.map((x, j) => c[j] + f * (x - c[j])) as V3);
}

/** Sutherland-Hodgman clip of convex polygon a by convex polygon b (2D). */
function clipConvex(a: number[][], b: number[][]): number[][] {
  let out = a;
  for (let i = 0; i < b.length && out.length; i++) {
    const p = b[i], q = b[(i + 1) % b.length], side = (v: number[]) => (q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0]);
    const orient = Math.sign(side(b[(i + 2) % b.length])) || 1, input = out; out = [];
    for (let k = 0; k < input.length; k++) {
      const c = input[k], d = input[(k + 1) % input.length], sc = side(c) * orient, sd = side(d) * orient;
      if (sc >= 0) out.push(c);
      if ((sc >= 0) !== (sd >= 0)) { const t = sc / (sc - sd); out.push([c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]); }
    }
  }
  return out;
}

/**
 * Overlap of two same-facing coplanar triangles after the abutment shrink: area (m^2, true 3D area) and the overlap
 * centroid on A's plane. Same measure as blockFace `zFightArea` for one pair.
 */
export function coplanarOverlap(pa: V3[], pb: V3[], n: V3, abut: number): {area: number; centroid: V3; pieces: {centroid: V3; area: number}[]} | null {
  const a = shrinkTri(pa, abut), b = shrinkTri(pb, abut);
  if (!a || !b) return null;
  const ax = Math.abs(n[0]) > Math.abs(n[1]) && Math.abs(n[0]) > Math.abs(n[2]) ? [1, 2] : Math.abs(n[1]) > Math.abs(n[2]) ? [0, 2] : [0, 1];
  const drop = 3 - ax[0] - ax[1];
  const poly = clipConvex(a.map(v => [v[ax[0]], v[ax[1]]]), b.map(v => [v[ax[0]], v[ax[1]]]));
  if (poly.length < 3) return null;
  let s2 = 0, cx = 0, cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], c = p[0] * q[1] - q[0] * p[1];
    s2 += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c;
  }
  if (Math.abs(s2) < 1e-12) return null;
  const scale = 1 / Math.max(Math.abs(n[drop]), 1e-6);
  const centroid: V3 = [0, 0, 0];
  centroid[ax[0]] = cx / (3 * s2); centroid[ax[1]] = cy / (3 * s2);
  // Recover the dropped coordinate from A's plane.
  const dA = n[0] * pa[0][0] + n[1] * pa[0][1] + n[2] * pa[0][2];
  const lift = (u: number, v: number): V3 => {
    const q: V3 = [0, 0, 0];
    q[ax[0]] = u; q[ax[1]] = v;
    q[drop] = (dA - n[ax[0]] * u - n[ax[1]] * v) / (Math.abs(n[drop]) > 1e-6 ? n[drop] : 1);
    return q;
  };
  centroid[drop] = lift(centroid[ax[0]], centroid[ax[1]])[drop];
  // Fan pieces about the centroid: the visibility probe samples each piece, so a big overlap that is covered in the middle
  // (a turret's flat top under its drum) but bare at the corners still reads as seen (Magna Plaza, 2026-10-17).
  const pieces: {centroid: V3; area: number}[] = [];
  const c2 = [centroid[ax[0]], centroid[ax[1]]];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const a2 = Math.abs((p[0] - c2[0]) * (q[1] - c2[1]) - (q[0] - c2[0]) * (p[1] - c2[1])) / 2;
    if (a2 < 1e-9) continue;
    // Spread samples over the fan triangle (about 1 m apart, at most 4 per edge), each carrying its share of the area.
    const pts = samplesOn(lift(c2[0], c2[1]), lift(p[0], p[1]), lift(q[0], q[1]), Math.max(1, Math.sqrt(a2 * scale) / 2));
    for (const pt of pts) pieces.push({centroid: pt, area: (a2 * scale) / pts.length});
  }
  return {area: (Math.abs(s2) / 2) * scale, centroid, pieces};
}

// ---------------------------------------------------------------------------------------------------------------
// 3. Coplanar z-fighting

export interface ZFightResult {
  /** Visible coplanar overlap (m^2): same-facing faces at most zPlaneTol apart, different materials (see `sameArea`). */
  area: number;
  /** Visible near-coplanar overlap (m^2): same-facing faces zPlaneTol..zNearTol apart. */
  nearArea: number;
  /** The part of `nearArea` under zTightTol apart (bleeds through at distance), different materials only. */
  tightArea: number;
  /** Coplanar + tight overlap of a material with itself (cannot show; reported, not gated). */
  sameArea: number;
  /** Overlap never drawn (inside another solid, under a cap). */
  hiddenArea: number;
  /** Overlapping triangle pairs behind `area` / `nearArea` (visible patches only). */
  pairs: number;
  nearPairs: number;
  patches: ZFightPatch[];
  /** Patches dropped as never drawn (or too small once weighted), largest raw overlap first: evidence for the visibility test. */
  hidden: ZFightPatch[];
}

/**
 * Coplanar overlap (lane zfight-audit 2026-10-13). Every pair of same-facing triangles whose normals agree within `zAngleTol`
 * and whose smaller triangle's corners all lie within `zNearTol` of the larger one's plane is clipped in 2-D; the offset
 * where the two overlap (under `zPlaneTol`: coplanar, else near-coplanar) is the gap. The corner test, not the angle, is what makes two faces
 * coplanar: 2.5 degrees only admits the noisy normals of narrow strips in quantised GLBs. Pairs from different parts or
 * materials always count; pairs of one part and one material count too (adjacent triangles share an edge, so the abutment
 * shrink leaves them no overlap; what remains is a doubled face). Overlap is summed per part pair and facing into patches;
 * patches under `zMinPatch` m^2 are dropped, and each surviving patch is weighted by its visible share.
 *
 * Candidates come from a spatial hash: quantised normal (bins as wide as the angle tolerance), 2 m cell, and the signed
 * distance from that cell's centre to the plane (0.1 m bins). Measuring the offset at the cell rather than at the origin keeps
 * two planes 2 degrees apart and 300 m from the origin in neighbouring bins (their origin offsets differ by metres).
 *
 * `flickerOnly` measures `area` and `tightArea` alone, several times faster: pairs of one material and pairs over `zTightTol` apart are skipped.
 */
export function auditZFight(s: MaterialSoup, th: GeometryAuditThresholds = GEOMETRY_THRESHOLDS, part = partsOf(s, th.weld), flickerOnly = false): ZFightResult {
  const nTri = s.indices.length / 3;
  interface T { i: number; p: V3[]; n: V3; d: number; area: number; min: V3; max: V3 }
  const tris: T[] = [];
  const C = 2, N_BIN = Math.max(0.02, 2 * Math.sin((th.zAngleTol * Math.PI) / 180)), D_BIN = Math.max(0.1, th.zNearTol * 1.25), HALF_DIAG = (C * Math.sqrt(3)) / 2;
  const cosTol = Math.cos((th.zAngleTol * Math.PI) / 180);
  const nKey = (a: number, b: number, c: number) => ((a + 64) * 128 + (b + 64)) * 128 + (c + 64);
  const cellKey = (x: number, y: number, z: number) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  // normal bin -> (offset bin, cell) -> triangle indices
  const bins = new Map<number, Map<number, number[]>>();
  const inner = (db: number, ck: number) => (db + 512) * 1073741824 + ck;
  /** (cell key, offset bin) for every 2 m cell the triangle's plane passes near. */
  const cellsOf = (t: T): [number, number][] => {
    const out: [number, number][] = [];
    for (let x = Math.floor(t.min[0] / C); x <= Math.floor(t.max[0] / C); x++) for (let y = Math.floor(t.min[1] / C); y <= Math.floor(t.max[1] / C); y++) for (let z = Math.floor(t.min[2] / C); z <= Math.floor(t.max[2] / C); z++) {
      const dist = t.n[0] * (x + 0.5) * C + t.n[1] * (y + 0.5) * C + t.n[2] * (z + 0.5) * C - t.d;
      if (Math.abs(dist) > HALF_DIAG + th.zNearTol) continue; // the plane misses this cell
      out.push([cellKey(x, y, z), Math.round(dist / D_BIN)]);
    }
    return out;
  };
  const tCells: [number, number][][] = [];
  for (let t = 0; t < nTri; t++) {
    const p = triVerts(s, t), {n, area} = triNormal(p[0], p[1], p[2]);
    if (area < 1e-4) continue;
    const d = n[0] * p[0][0] + n[1] * p[0][1] + n[2] * p[0][2];
    const min: V3 = [0, 1, 2].map(k => Math.min(p[0][k], p[1][k], p[2][k])) as V3, max: V3 = [0, 1, 2].map(k => Math.max(p[0][k], p[1][k], p[2][k])) as V3;
    const idx = tris.length, T0: T = {i: t, p, n, d, area, min, max};
    tris.push(T0);
    const nk = nKey(Math.round(n[0] / N_BIN), Math.round(n[1] / N_BIN), Math.round(n[2] / N_BIN));
    let m = bins.get(nk); if (!m) { m = new Map(); bins.set(nk, m); }
    const cells = cellsOf(T0);
    tCells.push(cells);
    for (const [ck, db] of cells) { const k = inner(db, ck), l = m.get(k); if (l) l.push(idx); else m.set(k, [idx]); }
  }
  const patches = new Map<string, ZFightPatch>();
  // Overlap per material pair inside each patch: one welded roof can carry slate and glass cells, so the patch is labelled with
  // the pair that covers the most area, not the first one met.
  const matArea = new Map<ZFightPatch, Map<string, number>>();
  const stamp = new Int32Array(tris.length).fill(-1);
  let rng = 0x5eed;
  for (let a = 0; a < tris.length; a++) {
    const A = tris[a], qa = [Math.round(A.n[0] / N_BIN), Math.round(A.n[1] / N_BIN), Math.round(A.n[2] / N_BIN)];
    const maps: Map<number, number[]>[] = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const m = bins.get(nKey(qa[0] + i, qa[1] + j, qa[2] + k)); if (m) maps.push(m); }
    for (const m of maps) for (const [ck, db] of tCells[a]) for (let dd = -1; dd <= 1; dd++) for (const b of m.get(inner(db + dd, ck)) ?? []) {
      if (b <= a || stamp[b] === a) continue;
      stamp[b] = a;
      const B = tris[b];
      // Same-facing only. A part resting flat on another (a plate on a plinth: opposite normals on one plane) cannot show its
      // tie: the resting part's own top covers it from above and the host covers it from below (checked 2026-10-23, Anne
      // Frank's foot plate); what shows on such a model is the near band, the plate's top 5 cm over the plinth top.
      if (A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2] < cosTol) continue;
      if (B.min[0] > A.max[0] + th.zNearTol || A.min[0] > B.max[0] + th.zNearTol || B.min[1] > A.max[1] + th.zNearTol || A.min[1] > B.max[1] + th.zNearTol || B.min[2] > A.max[2] + th.zNearTol || A.min[2] > B.max[2] + th.zNearTol) continue;
      // The larger triangle carries the plane; the smaller one's corners are measured against it. A narrow strip's own normal
      // is noisy in a quantised GLB (3 mm of position error over a 20 cm strip tilts it 1.5 degrees), and extrapolating that
      // plane across a big roof cell would turn the error into centimetres. All corners must lie within the band; the (signed)
      // offset where the two overlap says how far apart they are and which face is in front. (Until 2026-12-25 it was the mean over the
      // three corners, which for a 60 m rail over a short wall panel measures metres away from the overlap.)
      const R = A.area >= B.area ? A : B, Q = R === A ? B : A;
      let offMax = 0;
      for (const q of Q.p) offMax = Math.max(offMax, Math.abs(R.n[0] * q[0] + R.n[1] * q[1] + R.n[2] * q[2] - R.d));
      if (offMax > th.zNearTol) continue;
      // A material over itself cannot show, so it gets its own patch: in a mixed one it either counted as flicker or hid some.
      const same = s.materials[s.triMaterial[A.i]].name === s.materials[s.triMaterial[B.i]].name;
      if (flickerOnly && same) continue;
      const ov = coplanarOverlap(R.p, Q.p, R.n, th.zAbut);
      if (!ov || ov.area < 1e-4) continue;
      const oc = ov.centroid, sd = (Q.d - Q.n[0] * oc[0] - Q.n[1] * oc[1] - Q.n[2] * oc[2]) / (Q.n[0] * R.n[0] + Q.n[1] * R.n[1] + Q.n[2] * R.n[2]);
      const near = Math.abs(sd) > th.zPlaneTol, tight = near && Math.abs(sd) < th.zTightTol, o = ov.area;
      if (flickerOnly && near && !tight) continue;
      const pa = part[A.i], pb = part[B.i], k = `${same ? '=' : ''}${Math.min(pa, pb)}|${Math.max(pa, pb)}|${near ? (tight ? 1 : 2) : 0}|${Math.round(R.n[0] * 20)},${Math.round(R.n[1] * 20)},${Math.round(R.n[2] * 20)}`;
      let P = patches.get(k);
      if (!P) {
        const ma = s.materials[s.triMaterial[A.i]].name, mb = s.materials[s.triMaterial[B.i]].name;
        P = {area: 0, near, tight, orientation: R.n[1] > 0.5 ? 'roof' : R.n[1] < -0.5 ? 'underside' : 'wall', normal: R.n, materials: [ma, mb].sort() as [string, string],
          centre: [0, 0, 0], min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], y: 0, gap: 0, pairs: 0, trisA: [], trisB: [], samples: [], hidden: false, sameMaterial: false,
          doubleSided: !!(s.materials[s.triMaterial[A.i]].doubleSided && s.materials[s.triMaterial[B.i]].doubleSided)};
        patches.set(k, P);
      }
      // The overlap centroid lies on R's plane; the visibility probe starts from whichever face is in front, or a strip
      // floating 2 cm over a roof would hide the roof under it and read as never drawn.
      // Each fan piece of the overlap is a sample, so a pair covered in the middle but bare at its corners is not all hidden.
      for (const piece of ov.pieces.length ? ov.pieces : [{centroid: ov.centroid, area: o}]) {
        const c = piece.centroid, cq: V3 = [c[0] + R.n[0] * sd, c[1] + R.n[1] * sd, c[2] + R.n[2] * sd];
        const g = sd > 0 ? cq : c, rear = sd > 0 ? c : cq;
        // Area-weighted reservoir (A-Res, deterministic LCG): the kept samples estimate the visible share of the patch.
        rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
        const key = Math.pow((rng + 1) / 4294967297, 1 / piece.area);
        if (P.samples.length < 64 || key > P.samples[P.samples.length - 1].area) { P.samples.push({p: g, q: rear, area: key}); P.samples.sort((x, y) => y.area - x.area); P.samples.length = Math.min(64, P.samples.length); }
      }
      for (let k2 = 0; k2 < 3; k2++) { P.centre[k2] = (P.centre[k2] * P.area + ov.centroid[k2] * o) / (P.area + o); P.min[k2] = Math.min(P.min[k2], A.min[k2], B.min[k2]); P.max[k2] = Math.max(P.max[k2], A.max[k2], B.max[k2]); }
      P.gap = (P.gap * P.area + Math.abs(sd) * o) / (P.area + o);
      P.area += o;
      P.pairs++;
      { const mk = [s.materials[s.triMaterial[A.i]].name, s.materials[s.triMaterial[B.i]].name].sort().join('\u0000'); let m = matArea.get(P); if (!m) { m = new Map(); matArea.set(P, m); } m.set(mk, (m.get(mk) ?? 0) + o); }
      // trisA: the lower part id's side, trisB: the other part's (the two fighting surfaces, for evidence renders).
      const [ta, tb] = pa <= pb ? [A.i, B.i] : [B.i, A.i];
      if (P.trisA.length < 400 && !P.trisA.includes(ta)) P.trisA.push(ta);
      if (P.trisB.length < 400 && !P.trisB.includes(tb)) P.trisB.push(tb);
    }
  }
  for (const [P, m] of matArea) {
    const ranked = [...m.entries()].sort((x, y) => y[1] - x[1]), total = ranked.reduce((t, e) => t + e[1], 0);
    P.materials = ranked[0][0].split('\u0000') as [string, string];
    P.sameMaterial = ranked.filter(([k]) => { const [a, b] = k.split('\u0000'); return a === b; }).reduce((t, e) => t + e[1], 0) >= 0.9 * total;
  }
  const list = [...patches.values()].filter(p => p.area >= th.zMinPatch).map(p => ({...p, area: +p.area.toFixed(3), gap: +p.gap.toFixed(3), y: +p.centre[1].toFixed(2)}));
  // Visibility: an overlap piece is seen when at least one of seven rays (along the surface normal and six at 55
  // degrees around it), started 2 cm off the front face, leaves the model without hitting anything or the ground. A drum
  // cap under its dome, a band end buried in a pilaster or a slab inside a wall mass never reaches the screen. When both
  // materials are double-sided the rear face is probed the other way too: Centraal's shed roof cells face down and are
  // seen from the air through their back sides.
  const grid = new TriGrid(s, Array.from({length: nTri}, (_, i) => i), 2);
  const bmin: V3 = [Infinity, Infinity, Infinity], bmax: V3 = [-Infinity, -Infinity, -Infinity];
  for (const t of tris) for (let k = 0; k < 3; k++) { bmin[k] = Math.min(bmin[k], t.min[k]); bmax[k] = Math.max(bmax[k], t.max[k]); }
  const escapes = (o: V3, d: V3): boolean => {
    let tExit = Infinity;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(d[k]) < 1e-9) continue;
      tExit = Math.min(tExit, Math.max((bmin[k] - 0.1 - o[k]) / d[k], (bmax[k] + 0.1 - o[k]) / d[k]));
    }
    if (d[1] < -1e-6) tExit = Math.min(tExit, (0 - o[1]) / d[1]); // reaching the ground counts as blocked below
    const tested = new Set<number>();
    for (let t = 0; t < tExit; t += 1) {
      const t1 = Math.min(tExit, t + 1);
      const lo: V3 = [0, 1, 2].map(k => Math.min(o[k] + d[k] * t, o[k] + d[k] * t1) - 0.01) as V3, hi: V3 = [0, 1, 2].map(k => Math.max(o[k] + d[k] * t, o[k] + d[k] * t1) + 0.01) as V3;
      for (const tri of grid.near(lo, hi)) {
        if (tested.has(tri)) continue;
        tested.add(tri);
        const [a, b, c] = triVerts(s, tri);
        if (rayTriangle(o, d, a, b, c, tExit) >= 0) return false;
      }
    }
    return d[1] >= -1e-6;
  };
  const seenFrom = (p: V3, n: V3): boolean => {
    const o: V3 = [p[0] + n[0] * 0.02, p[1] + n[1] * 0.02, p[2] + n[2] * 0.02];
    // Orthonormal frame around n.
    const u0: V3 = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = cross(n, u0), ul = Math.hypot(...u), U: V3 = [u[0] / ul, u[1] / ul, u[2] / ul], W = cross(n, U);
    const dirs: V3[] = [n];
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3, c = Math.cos(55 * Math.PI / 180), sn = Math.sin(55 * Math.PI / 180);
      dirs.push([n[0] * c + (U[0] * Math.cos(a) + W[0] * Math.sin(a)) * sn, n[1] * c + (U[1] * Math.cos(a) + W[1] * Math.sin(a)) * sn, n[2] * c + (U[2] * Math.cos(a) + W[2] * Math.sin(a)) * sn]);
    }
    return dirs.some(d => escapes(o, d));
  };
  for (const P of list) {
    // Visible share of the patch, weighted by the sampled overlap pieces (a drum cap under its dome is hidden except
    // for the gutter ring that shows past the dome's foot).
    let seenArea = 0, sampled = 0;
    for (const sm of P.samples) {
      sampled++;
      if (seenFrom(sm.p, P.normal) || (P.doubleSided && seenFrom(sm.q, [-P.normal[0], -P.normal[1], -P.normal[2]]))) seenArea++;
    }
    const f = sampled > 0 ? seenArea / sampled : 1;
    P.rawArea = P.area;
    P.area = +(P.area * f).toFixed(3);
    P.hidden = f === 0;
  }
  // Underside overlaps on the ground plane are never seen.
  const seen = list.filter(p => !p.hidden && p.area >= th.zMinPatch && !(p.orientation === 'underside' && p.max[1] <= 0.05));
  seen.sort((a, b) => b.area - a.area);
  const sum = (l: ZFightPatch[]) => +l.reduce((t, p) => t + p.area, 0).toFixed(2);
  return {area: sum(seen.filter(p => !p.near && !p.sameMaterial)), nearArea: sum(seen.filter(p => p.near)), tightArea: sum(seen.filter(p => p.tight && !p.sameMaterial)),
    sameArea: sum(seen.filter(p => (!p.near || p.tight) && p.sameMaterial)), hiddenArea: +list.reduce((t, p) => t + (p.rawArea ?? p.area) - p.area, 0).toFixed(2),
    pairs: seen.filter(p => !p.near).reduce((t, p) => t + p.pairs, 0), nearPairs: seen.filter(p => p.near).reduce((t, p) => t + p.pairs, 0), patches: seen,
    hidden: list.filter(p => !seen.includes(p)).sort((a, b) => (b.rawArea ?? 0) - (a.rawArea ?? 0))};
}

// ---------------------------------------------------------------------------------------------------------------
// 2. Window rhythm

/**
 * Photo-spec facades fail the rhythm check above these limits. 15%: a facade with one deliberately different opening per
 * ~7 (a door in a row of windows, an entrance arch among cafe arches) still passes, while the American Hotel's canal side
 * before 2026-10-11 (42 of 69 off-size) or its Leidseplein front (22 of 55) fail. Any predicted-missing window fails: it is
 * a gap exactly where the row's own spacing says a window stands, which is what reviewers keep finding by eye.
 */
export const RHYTHM_FAIL = {oddFraction: 0.15, missing: 1};

/** Fail/warn verdict for one measured facade: only photo-spec facades can fail. */
export function rhythmVerdict(f: Pick<RhythmFacade, 'fromSpec' | 'openings' | 'mismatched' | 'missing'>): {fail: boolean; oddFraction: number} {
  const oddFraction = f.openings ? f.mismatched.length / f.openings : 0;
  return {fail: f.fromSpec && (oddFraction > RHYTHM_FAIL.oddFraction || f.missing.length >= RHYTHM_FAIL.missing), oddFraction};
}

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };

/** Facades to inspect when there is no photo inventory: the dominant outward wall bearings (≥ minArea m^2). */
export function dominantFacades(s: MaterialSoup, minArea = 60): FacadeInventory[] {
  const walls = clusterWalls(asTriSoup(s, Array.from({length: s.indices.length / 3}, (_, i) => i)), {minArea: 4});
  const byBearing: {bearing: number; area: number}[] = [];
  for (const w of walls) {
    const hit = byBearing.find(b => Math.min(Math.abs(b.bearing - w.bearingDeg), 360 - Math.abs(b.bearing - w.bearingDeg)) <= 12);
    if (hit) { hit.bearing = (hit.bearing * hit.area + w.bearingDeg * w.area) / (hit.area + w.area); hit.area += w.area; }
    else byBearing.push({bearing: w.bearingDeg, area: w.area});
  }
  return byBearing.filter(b => b.area >= minArea).sort((a, b) => b.area - a.area).slice(0, 4)
    .map(b => ({name: `wall facing ${Math.round(b.bearing)}`, bearing: Math.round(b.bearing), depthBand: 4}));
}

/**
 * `staggered`: the photo shows a deliberately staggered pattern (a diamond lattice of small windows, Opstandingskerk east
 * gable). Rows then chain together through the half-pitch offsets, so level, missing-column and column-alignment checks do
 * not apply; sizes still must match each other.
 */
/**
 * `alternating`: every row alternates two opening sizes (a wide window pair, then a small square window, Byzantium's
 * Stadhouderskade front). Size and level are then judged against the median of the opening's own class (even or odd index
 * along the row) instead of the whole row, and the missing-window check uses the spacing between same-class openings.
 */
/**
 * `symmetric`: the photo inventory declares a mirror-symmetric front. In a row with an odd count the centre opening is
 * then the composition's axis (a door running to the ground under the perron, a wider centre window, the light over the
 * bel-etage door: Academie van Bouwkunst risalit) and neither its size nor its level is an error; its column alignment
 * is still checked, and every other opening is judged as usual.
 */
/**
 * `mixedRows`: rows the photo inventory declares as deliberately mixed (`rowSizes: 'mixed'`, with evidence and the openings'
 * kinds and widths in order, Morgan & Mees east face). In a declared row each opening's width is judged against its listed
 * width, and its height and levels against the openings of the same listed kind (a balcony door against the other doors,
 * not against the windows); no missing-window check runs there. A declared row whose opening count differs from its list
 * has every opening mismatched: the declaration describes a different row.
 */
export function checkMixedRows(rows: MixedRow[] | undefined): MixedRow[] {
  for (const m of rows ?? []) {
    if (m.rowSizes !== 'mixed') throw Error(`mixedRows[${m.row}]: rowSizes must be 'mixed'`);
    if (!m.evidence?.trim()) throw Error(`mixedRows[${m.row}]: evidence (photo or capture id) is required`);
    if (!m.openings?.length || m.openings.some(o => !o.kind || !(o.w > 0))) throw Error(`mixedRows[${m.row}]: openings need a kind and a width`);
  }
  return rows ?? [];
}

export function analyseRhythm(openings: Opening[], opts: {staggered?: boolean; symmetric?: boolean; alternating?: boolean; mixedRows?: MixedRow[]} = {}): Pick<RhythmFacade, 'rows' | 'mismatched' | 'missing' | 'misaligned'> {
  const mixed = checkMixedRows(opts.mixedRows);
  // Rows: cluster by vertical centre (half the median opening height, ≥ 0.9 m), as facadeCompare does.
  const medH = median(openings.map(o => o.y1 - o.y0)) || 1;
  const sorted = [...openings].sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1));
  const rows: Opening[][] = [];
  for (const o of sorted) {
    const r = rows[rows.length - 1], c = (o.y0 + o.y1) / 2;
    if (r && c - (r[r.length - 1].y0 + r[r.length - 1].y1) / 2 <= Math.max(0.9, medH * 0.5)) r.push(o); else rows.push([o]);
  }
  const mismatched: Opening[] = [], missing: {t: number; y0: number; y1: number}[] = [];
  const rowOut: RhythmFacade['rows'] = [];
  const rowCentres: number[][] = [];
  for (const [ri, r] of rows.entries()) {
    r.sort((a, b) => a.t0 - b.t0);
    const decl = mixed.find(m => m.row === ri);
    const mw = median(r.map(o => o.t1 - o.t0)), mh = median(r.map(o => o.y1 - o.y0)), ms = median(r.map(o => o.y0)), mt = median(r.map(o => o.y1));
    let odd = 0;
    const axis = !decl && opts.symmetric && r.length % 2 === 1 ? r[(r.length - 1) / 2] : null;
    // Reference size and level per opening: the whole row, or under `alternating` the openings of the same parity.
    // Under a `mixedRows` declaration, the openings of the same listed kind; the width comes from the list.
    const cls = (i: number) => decl ? r.filter((_, j) => decl.openings[j].kind === decl.openings[i].kind) : opts.alternating ? r.filter((_, j) => j % 2 === i % 2) : r;
    const declMatches = !decl || decl.openings.length === r.length;
    const ref = r.map((_, i) => { if (!declMatches) return {w: 0, h: 0, s: 0, t: 0}; const c = cls(i); return {w: decl ? decl.openings[i].w : median(c.map(o => o.t1 - o.t0)), h: median(c.map(o => o.y1 - o.y0)), s: median(c.map(o => o.y0)), t: median(c.map(o => o.y1))}; });
    if (!declMatches) r.forEach(o => { odd++; mismatched.push(o); });
    else if (r.length >= 3 || decl) r.forEach((o, i) => {
      const {w: cw, h: ch, s: cs0, t: ct} = ref[i];
      const dw = Math.abs(o.t1 - o.t0 - cw), dh = Math.abs(o.y1 - o.y0 - ch);
      const bad = o !== axis && ((dw > 0.3 && dw > 0.25 * cw) || (dh > 0.4 && dh > 0.25 * ch) || (!opts.staggered && (Math.abs(o.y0 - cs0) > 0.35 || Math.abs(o.y1 - ct) > 0.35)));
      if (bad) { odd++; mismatched.push(o); }
    });
    // Missing: a gap that is a whole multiple of the regular spacing, between two regular windows of the same size.
    const cs = r.map(o => (o.t0 + o.t1) / 2);
    rowCentres.push(cs);
    if (r.length >= 3 && !opts.staggered && !opts.alternating && !decl) {
      const gaps = cs.slice(1).map((c, i) => c - cs[i]);
      const sp = median(gaps);
      gaps.forEach((g, i) => {
        const k = Math.round(g / sp);
        if (!(sp > 0.8 && k >= 2 && k <= 3 && Math.abs(g - k * sp) < 0.2 * sp)) return;
        // Only between two regular windows: an odd-sized neighbour (a wide entrance bay) is not a gap in the rhythm.
        if (mismatched.includes(r[i]) || mismatched.includes(r[i + 1])) return;
        for (let j = 1; j < k; j++) {
          const t = cs[i] + j * sp;
          // Not missing when the wall there already carries an opening of any size at that level (a 17 m glazed bay
          // between two regular windows, Olympisch Stadion w01).
          if (openings.some(o => o !== r[i] && o !== r[i + 1] && o.t0 - 0.1 <= t && t <= o.t1 + 0.1 && o.y1 > ms && o.y0 < mt)) continue;
          missing.push({t: +t.toFixed(2), y0: +ms.toFixed(2), y1: +mt.toFixed(2)});
        }
      });
    }
    rowOut.push({y: +((ms + mt) / 2).toFixed(1), count: r.length, medianW: +mw.toFixed(2), medianH: +mh.toFixed(2), odd});
  }
  // Column alignment: openings in a row with the same count as the row below should sit over its axes.
  let misaligned = 0;
  for (let i = 1; i < rowCentres.length; i++) {
    const a = rowCentres[i - 1], b = rowCentres[i];
    if (opts.staggered || a.length < 3 || a.length !== b.length) continue;
    const sp = median(a.slice(1).map((c, k) => c - a[k]));
    b.forEach((c, k) => { const d = Math.abs(c - a[k]); if (d > 0.25 && d < sp * 0.5) misaligned++; });
  }
  return {rows: rowOut, mismatched, missing, misaligned};
}

export function auditRhythm(s: MaterialSoup, facades: FacadeInventory[], fromSpec: boolean): RhythmFacade[] {
  const out: RhythmFacade[] = [];
  for (const f of facades) {
    const m = measureFacade(s, f, 0.1);
    const r = analyseRhythm(m.openings, {staggered: f.staggered, symmetric: f.symmetric, alternating: f.alternating, mixedRows: f.mixedRows});
    out.push({name: f.name, bearing: f.bearing, fromSpec, openings: m.openings.length, ...r, specRows: f.rows});
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------

/**
 * Edge-connected shells: triangles joined only through a welded edge they share. Unlike `partsOf` (any shared vertex) two boxes
 * that merely touch stay separate shells, so a face resting against a neighbour is not mistaken for an inward one.
 * `closed` marks shells whose every edge is shared an even number of times.
 */
export function shellsOf(s: MaterialSoup, weld = 0.001): {shell: Int32Array; closed: Set<number>} {
  const nTri = s.indices.length / 3;
  const {vid} = weldIds(s, weld);
  const parent = new Int32Array(nTri).map((_, i) => i);
  const find = (a: number): number => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  const first = new Map<number, number>(), count = new Map<number, number>();
  const edgeKey = (a: number, b: number) => Math.min(a, b) * 4194304 + Math.max(a, b);
  for (let t = 0; t < nTri; t++) for (let k = 0; k < 3; k++) {
    const a = vid[s.indices[t * 3 + k]], b = vid[s.indices[t * 3 + (k + 1) % 3]];
    if (a === b) continue;
    const key = edgeKey(a, b), f = first.get(key);
    count.set(key, (count.get(key) ?? 0) + 1);
    if (f === undefined) first.set(key, t); else parent[find(t)] = find(f);
  }
  const shell = new Int32Array(nTri), open = new Set<number>();
  for (let t = 0; t < nTri; t++) shell[t] = find(t);
  for (const [key, t] of first) if ((count.get(key) ?? 0) % 2) open.add(shell[t]);
  return {shell, closed: new Set([...new Set(shell)].filter(x => !open.has(x)))};
}

export const NORMAL_WARN = 0.02;
export interface NormalAudit {
  /** Share of triangle area whose face normal points into the model (ray parity from just outside the face), over sampled triangles. */
  inwardShare: number;
  /** Area-weighted share of vertex normals more than 90 degrees from their face normal; 0 when the soup has no normals. */
  badNormalShare: number;
  /** Share of area in shells that are not closed solids (parity cannot judge them; not counted in `inwardShare`). */
  openShare: number;
  hasNormals: boolean;
  /** Sampled triangles judged inward (first 400, largest material groups first come by order of testing): evidence for builders. */
  inwardTriangles: number[];
  materials: {name: string; area: number; inwardArea: number; openArea: number; inwardShare: number; badNormalShare: number; sampled: number}[];
}

/**
 * Face normals that point into the model, and vertex normals that disagree with their face normal by more than 90 degrees.
 * Inward test (closed edge-connected shells only, `shellsOf`; an open shell cannot say inside from outside; a face resting flat against an opposite-facing face of a neighbouring solid is a hidden interface and not counted): a ray from just outside the face (centre + 2 mm along the face normal) along the normal crosses the model's
 * surface an odd number of times when that point is inside the solid, i.e. the face looks inward. Open shells make parity
 * approximate, so it is a ranking signal (warn), not a proof. About `maxSamples` triangles are tested, split across materials by area and taken at an even
 * stride of each material's area-sorted order so large and small faces both appear; each sample stands for the area it represents.
 * Vertex normals are checked on every triangle (cheap).
 */
export function auditNormals(s: MaterialSoup, maxSamples = 1200): NormalAudit {
  const P = s.positions, I = s.indices, nTri = I.length / 3, N = s.normals;
  const nMat = s.materials.length;
  const area = new Float64Array(nMat), inward = new Float64Array(nMat), bad = new Float64Array(nMat), sampled = new Int32Array(nMat), open = new Float64Array(nMat);
  const nx = new Float64Array(nTri), ny = new Float64Array(nTri), nz = new Float64Array(nTri), ar = new Float64Array(nTri);
  for (let t = 0; t < nTri; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z);
    if (!(l > 1e-9)) continue;
    nx[t] = x / l; ny[t] = y / l; nz[t] = z / l; ar[t] = l / 2;
    const m = s.triMaterial[t] ?? 0;
    area[m] += ar[t];
    if (N) {
      let k = 0;
      for (const v of [a, b, c]) if (N[v] * nx[t] + N[v + 1] * ny[t] + N[v + 2] * nz[t] < 0) k++;
      bad[m] += ar[t] * k / 3;
    }
  }
  const {shell: part, closed} = shellsOf(s);
  const trisOfPart = new Map<number, number[]>();
  for (let t = 0; t < nTri; t++) if (ar[t] > 0) { const l = trisOfPart.get(part[t]); if (l) l.push(t); else trisOfPart.set(part[t], [t]); }
  const total0 = area.reduce((x, y) => x + y, 0);
  const byMat: number[][] = Array.from({length: nMat}, () => []);
  for (let t = 0; t < nTri; t++) if (ar[t] > 0 && closed.has(part[t])) byMat[s.triMaterial[t] ?? 0].push(t);
  for (let t = 0; t < nTri; t++) if (ar[t] > 0 && !closed.has(part[t])) open[s.triMaterial[t] ?? 0] += ar[t];
  const eps = 0.002;
  const inwardTriangles: number[] = [];
  const work: {t: number; group: number; m: number}[] = [];
  byMat.forEach((order, m) => {
    order.sort((p, q) => ar[p] - ar[q]);
    const stride = Math.max(1, Math.ceil(order.length / Math.max(20, Math.min(600, Math.ceil(maxSamples * area[m] / (total0 || 1))))));
    for (let o = 0; o < order.length; o += stride) {
      let group = 0;
      for (let g = o; g < Math.min(order.length, o + stride); g++) group += ar[order[g]];
      work.push({t: order[o], group, m});
    }
  });
  for (const {t, group, m} of work) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    // Barycentre nudged off the exact centre: a centre ray often runs along a quad's diagonal on the opposite face and double-counts.
    const ox = 0.41 * P[a] + 0.33 * P[b] + 0.26 * P[c] + nx[t] * eps, oy = 0.41 * P[a + 1] + 0.33 * P[b + 1] + 0.26 * P[c + 1] + ny[t] * eps, oz = 0.41 * P[a + 2] + 0.33 * P[b + 2] + 0.26 * P[c + 2] + nz[t] * eps;
    const dx = nx[t], dy = ny[t], dz = nz[t];
    let hits = 0, interfaceFace = false;
    for (const u of trisOfPart.get(part[t])!) {
      if (u === t) continue;
      const i = I[u * 3] * 3, j = I[u * 3 + 1] * 3, k = I[u * 3 + 2] * 3;
      const e1x = P[j] - P[i], e1y = P[j + 1] - P[i + 1], e1z = P[j + 2] - P[i + 2], e2x = P[k] - P[i], e2y = P[k + 1] - P[i + 1], e2z = P[k + 2] - P[i + 2];
      const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x;
      const det = e1x * hx + e1y * hy + e1z * hz;
      if (Math.abs(det) < 1e-12) continue;
      const inv = 1 / det, sx = ox - P[i], sy = oy - P[i + 1], sz = oz - P[i + 2];
      const uu = (sx * hx + sy * hy + sz * hz) * inv;
      if (uu < 0 || uu > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
      const vv = (dx * qx + dy * qy + dz * qz) * inv;
      if (vv < 0 || uu + vv > 1) continue;
      const tHit = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (tHit > 1e-6) hits++;
      // The face just behind the sample, looking the other way: two solids resting on each other (a roof's base on the box beneath it). That interface is hidden, not an inward-facing surface.
      else if (tHit > -0.005 && nx[u] * dx + ny[u] * dy + nz[u] * dz < -0.99) interfaceFace = true;
    }
    sampled[m]++;
    if (hits % 2 === 1 && !interfaceFace) { inward[m] += group; if (inwardTriangles.length < 400) inwardTriangles.push(t); }
  }
  const sum = (a: Float64Array) => a.reduce((x, y) => x + y, 0);
  const total = sum(area);
  return {
    inwardShare: total - sum(open) > 0 ? sum(inward) / (total - sum(open)) : 0, openShare: total > 0 ? sum(open) / total : 0, badNormalShare: total > 0 ? sum(bad) / total : 0, hasNormals: !!N, inwardTriangles,
    materials: s.materials.map((m, i) => ({name: m.name, area: +area[i].toFixed(2), inwardArea: +inward[i].toFixed(2), openArea: +open[i].toFixed(2), inwardShare: area[i] - open[i] > 0 ? Math.min(1, inward[i] / (area[i] - open[i])) : 0, badNormalShare: area[i] > 0 ? bad[i] / area[i] : 0, sampled: sampled[i]})).filter(m => m.area > 0),
  };
}

export function geometryAudit(s: MaterialSoup, opts: {facades?: FacadeInventory[]; th?: Partial<GeometryAuditThresholds>; skipRhythm?: boolean} = {}): GeometryAuditReport {
  const th = {...GEOMETRY_THRESHOLDS, ...opts.th};
  const part = partsOf(s, th.weld);
  const T = Date.now();
  const openings = auditOpenings(s, th, part);
  const T1 = Date.now();
  const withinWalls = openingsWithinWalls(s, th);
  const T2 = Date.now();
  const zfight = auditZFight(s, th, part);
  if (process.env.GEO_TIMING) console.log(`openings ${T1 - T} ms, within-walls ${T2 - T1} ms, zfight ${Date.now() - T2} ms`);
  const fromSpec = !!opts.facades?.length;
  const rhythm = opts.skipRhythm ? [] : auditRhythm(s, fromSpec ? opts.facades! : dominantFacades(s), fromSpec);

  const findings: GeometryFinding[] = [];
  const byKind = (k: OpeningIssue['kind']) => openings.issues.filter(i => i.kind === k);
  const fmt = (i: OpeningIssue) => `${i.materials.join('+')} at (${i.centre.map(v => v.toFixed(1)).join(', ')})`;
  for (const k of ['floating', 'overhang', 'buried'] as const) {
    const l = byKind(k);
    if (!l.length) continue;
    const fail = l.filter(i => i.severity === 'fail').length;
    const what = k === 'floating' ? `not touching any wall (worst gap ${Math.max(...l.map(i => i.gap)).toFixed(2)} m)` : k === 'overhang' ? `sticking out past the wall's edge (worst ${Math.round(100 * Math.max(...l.map(i => i.outside)))}% of the face off the wall)` : `sunk behind the solid wall surface (worst ${Math.round(100 * Math.max(...l.map(i => i.buried)))}% hidden)`;
    findings.push({kind: `opening-${k}`, severity: fail ? 'fail' : 'warn', message: `${l.length} opening/trim assemblies ${what}; e.g. ${fmt(l[0])}`});
  }
  if (withinWalls.failing.length) {
    const w = withinWalls.failing[0];
    findings.push({kind: 'opening-outside', severity: 'fail', message: `${withinWalls.failing.length} of ${withinWalls.judged} opening parts reach past their wall's silhouette or through a roof plane (${withinWalls.outsideM2} m2 in all; worst ${w.outsideM2} m2 ${w.materials.join('+')} at (${w.centre.map(v => v.toFixed(1)).join(', ')})${w.roofM2 ? `, ${w.roofM2} m2 of it through a roof` : ''}${w.piercesRoof ? ', pierces a roof' : ''})`});
  } else if (withinWalls.outside.length) {
    findings.push({kind: 'opening-outside', severity: 'warn', message: `${withinWalls.outside.length} opening parts a sliver (<= ${withinWalls.options.failM2} m2) past their wall (${withinWalls.outsideM2} m2 in all)`});
  }
  const real = zfight.patches.filter(p => !p.near && !p.sameMaterial), near = zfight.patches.filter(p => p.near);
  const slots = materialSlotCoverage(s);
  // Small models warn earlier (zWarnFraction of the visible surface): a 0.2 m2 fight is the whole top of a statue plinth.
  const zWarn = Math.max(th.zMinPatch, Math.min(th.zWarnArea, th.zWarnFraction * slots.area));
  if (zfight.area >= zWarn) {
    const top = real[0];
    findings.push({kind: 'zfight', severity: zfight.area >= th.zFailArea ? 'fail' : 'warn', message: `${zfight.area.toFixed(1)} m2 coplanar overlap in ${real.length} patches (${zfight.pairs} triangle pairs); worst ${top.area.toFixed(1)} m2 ${top.orientation} ${top.materials.join('/')} at (${top.centre.map(v => v.toFixed(1)).join(', ')})`});
  }
  const tight = zfight.patches.filter(p => p.tight && !p.sameMaterial);
  if (zfight.tightArea >= th.zWarnArea) findings.push({kind: 'zfight-tight', severity: zfight.tightArea >= th.zFailArea ? 'fail' : 'warn', message: `${zfight.tightArea.toFixed(1)} m2 of same-facing faces ${th.zPlaneTol * 100}-${th.zTightTol * 100} cm apart in ${tight.length} patches (bleeds through at distance); worst ${tight[0].area.toFixed(1)} m2 ${tight[0].orientation} ${tight[0].materials.join('/')} ${Math.round(tight[0].gap * 1000)} mm apart at (${tight[0].centre.map(v => v.toFixed(1)).join(', ')})`});
  if (zfight.nearArea >= th.zFailArea) findings.push({kind: 'zfight-near', severity: 'warn', message: `${zfight.nearArea.toFixed(1)} m2 of same-facing faces ${th.zPlaneTol * 100}-${th.zNearTol * 100} cm apart (${near.length} patches, ${zfight.nearPairs} triangle pairs; may z-fight at long range); worst ${near[0].area.toFixed(1)} m2 ${near[0].orientation} ${near[0].materials.join('/')} ${Math.round(near[0].gap * 100)} cm apart at (${near[0].centre.map(v => v.toFixed(1)).join(', ')})`});
  for (const f of rhythm) {
    const odd = f.mismatched.length, miss = f.missing.length;
    if (odd + miss + f.misaligned === 0) continue;
    const v = rhythmVerdict(f);
    findings.push({kind: 'window-rhythm', severity: v.fail ? 'fail' : 'warn', message: `${f.name}: ${f.openings} openings in ${f.rows.length} rows; ${odd} off-size/off-level (${Math.round(v.oddFraction * 100)}%), ${miss} predicted missing, ${f.misaligned} off-axis${f.fromSpec ? ` (photo-spec facade; fails above ${RHYTHM_FAIL.oddFraction * 100}% off-size or any missing)` : ' (inferred facade)'}`});
  }
  if (slots.ratio < 1) {
    findings.push({kind: 'material-slot-coverage', severity: 'warn', message: `${(slots.ratio * 100).toFixed(1)}% of ${slots.area} m2 visible surface carries materialSlot+tint; untagged: ${slots.untagged.slice(0, 4).map(u => `${u.material} ${u.area} m2`).join(', ')}`});
  }
  const normals = auditNormals(s);
  for (const m of normals.materials.filter(m => m.area >= 1 && (m.inwardShare >= NORMAL_WARN || m.badNormalShare >= NORMAL_WARN)).sort((a, b) => b.inwardArea - a.inwardArea).slice(0, 4)) {
    findings.push({kind: 'normals', severity: 'warn', message: `material ${m.name}: ${(m.inwardShare * 100).toFixed(1)}% of ${m.area.toFixed(0)} m2 faces point into the model (ray parity, ${m.sampled} sampled), ${(m.badNormalShare * 100).toFixed(1)}% of vertex normals disagree with their face by more than 90 degrees`});
  }
  const counts: Record<string, number> = {
    'normals-inward-permille': Math.round(normals.inwardShare * 1000), 'normals-bad-permille': Math.round(normals.badNormalShare * 1000),
    // Share of visible surface WITHOUT a materialSlot+tint, in tenths of a percent (0 = fully tagged). Gated only for new exports and recorded models.
    'material-slot-untagged-permille': Math.round((1 - slots.ratio) * 1000),
    'opening-floating': byKind('floating').length, 'opening-floating-fail': byKind('floating').filter(i => i.severity === 'fail').length,
    'opening-overhang': byKind('overhang').length, 'opening-overhang-fail': byKind('overhang').filter(i => i.severity === 'fail').length,
    'opening-buried': byKind('buried').length,
    // Hard gate (2026-10-16): opening parts past their wall's silhouette / through a roof plane, and the area outside in m2 (openingsWithinWalls).
    'opening-outside-parts': withinWalls.failing.length,
    'opening-outside-m2': Math.round(withinWalls.outsideM2 * 100) / 100,
    'zfight-m2': Math.round(zfight.area * 10) / 10,
    'zfight-near-m2': Math.round(zfight.nearArea * 10) / 10,
    'zfight-tight-m2': Math.round(zfight.tightArea * 10) / 10,
    // Reported only: a material overlapping itself draws the same colour whichever face wins.
    'zfight-same-m2': Math.round(zfight.sameArea * 10) / 10,
    'window-mismatch': rhythm.reduce((t, f) => t + f.mismatched.length, 0),
    'window-missing': rhythm.reduce((t, f) => t + f.missing.length, 0),
    'window-misaligned': rhythm.reduce((t, f) => t + f.misaligned, 0),
    // Gated: photo-spec facades only.
    'window-rhythm-fail': rhythm.filter(f => rhythmVerdict(f).fail).length,
    'window-mismatch-spec': rhythm.filter(f => f.fromSpec).reduce((t, f) => t + f.mismatched.length, 0),
    'window-missing-spec': rhythm.filter(f => f.fromSpec).reduce((t, f) => t + f.missing.length, 0),
  };
  const score = openings.issues.reduce((t, i) => t + issueWeight(i), 0) + withinWalls.failing.length * 2 + Math.min(withinWalls.outsideM2, 50) + Math.min(zfight.area, 100) * 2 + Math.min(zfight.tightArea, 100) * 1 + Math.min(zfight.nearArea, 100) * 0.3 + counts['window-mismatch'] * 0.5 + counts['window-missing'] + counts['window-misaligned'] * 0.3;
  return {openings, withinWalls, zfight, rhythm, materialSlots: slots, normals, counts, findings, score: +score.toFixed(1)};
}

export interface MaterialSlotCoverage {
  /** Visible surface area (m2): everything except downward faces and the ground plate. */
  area: number;
  /** Area (m2) whose material carries both `materialSlot` and `tint`. */
  tagged: number;
  /** tagged / area, 0..1 (1 for an empty model). */
  ratio: number;
  /** Untagged materials by visible area, largest first. */
  untagged: {material: string; area: number}[];
}

/**
 * Share of visible surface area whose material carries `materialSlot` + `tint` extras: the contract that lets the shared city look (atlas
 * brick, glass gradient, roof cells) dress a model instead of the flat paint it was exported with. Downward faces and triangles lying on the
 * ground plate are not visible and do not count.
 */
export function materialSlotCoverage(s: MaterialSoup): MaterialSlotCoverage {
  const byMat = new Map<number, number>();
  const nTri = s.indices.length / 3;
  for (let t = 0; t < nTri; t++) {
    const [a, b, c] = triVerts(s, t), {n, area} = triNormal(a, b, c);
    if (!(area > 0) || n[1] < -0.9 || (a[1] <= 0.02 && b[1] <= 0.02 && c[1] <= 0.02)) continue;
    byMat.set(s.triMaterial[t], (byMat.get(s.triMaterial[t]) ?? 0) + area);
  }
  let area = 0, tagged = 0;
  const untagged: {material: string; area: number}[] = [];
  for (const [m, a] of byMat) {
    const mat = s.materials[m];
    if (mat?.signLabel) continue; // lettering draws from the sign-font atlas: it must not carry a wall slot
    area += a;
    if (mat?.slot && mat.tint) tagged += a; else untagged.push({material: mat?.name ?? 'unnamed', area: +a.toFixed(1)});
  }
  untagged.sort((p, q) => q.area - p.area);
  return {area: +area.toFixed(1), tagged: +tagged.toFixed(1), ratio: area > 0 ? tagged / area : 1, untagged};
}

/**
 * Gate: which counts grew beyond the recorded baseline (plus slack)? Empty = no new regression.
 * Coplanar overlap since lane zfight-audit 2026-10-13: a new export (no baseline entry) fails above
 * GEOMETRY_THRESHOLDS.zNewExportFail m2 of `zfight-m2` (under 2 cm apart) plus `zfight-tight-m2` (2-3 cm, still bleeds through
 * at distance); the 3-8 cm rest of `zfight-near-m2` is reported, not failed, since renders with the game's projection never
 * showed it bleed. A recorded model may not grow `zfight-m2` or `zfight-tight-m2` past its entry (plus slack). `zfight-near-m2` is never
 * gated: the fix for a 2-3 cm overlay is to lift it to ~5 cm, which moves its area into the near band.
 */
export function regressions(counts: Record<string, number>, baseline: Record<string, number> | undefined): string[] {
  const slack: Record<string, number> = {'zfight-m2': 0.3, 'zfight-tight-m2': 0.3, 'window-mismatch': 1, 'window-missing': 1, 'window-misaligned': 1, 'opening-outside-m2': 0.02};
  const hard = new Set(['opening-floating-fail', 'opening-overhang-fail', 'zfight-m2', 'zfight-tight-m2', 'window-rhythm-fail', 'window-mismatch-spec', 'window-missing-spec',
    // Since the 2026-10-13 cleanup pass every detached or sunk window counts, not only the 10 cm fails; a recorded model may not add any.
    'opening-floating', 'opening-buried', 'opening-overhang',
    // Since 2026-10-16 (Krijtberg gable windows): no opening part past its wall's silhouette or through a roof plane. A new export must
    // have none; a recorded model may not add one, nor grow its outside area past the entry (plus 0.02 m2).
    'opening-outside-parts', 'opening-outside-m2']);
  // Recorded-only: a model without the key in its entry predates the gate (legacy, reported as a warning); a model with NO entry is a new
  // export and must be 100% tagged.
  const recordedOnly = new Set(['material-slot-untagged-permille', 'opening-floating', 'opening-buried', 'opening-overhang', 'zfight-tight-m2', 'opening-outside-parts', 'opening-outside-m2']);
  const out: string[] = [];
  if (!baseline) {
    const z = (counts['zfight-m2'] ?? 0) + (counts['zfight-tight-m2'] ?? 0);
    if (z > GEOMETRY_THRESHOLDS.zNewExportFail) out.push(`coplanar overlap ${+z.toFixed(1)} m2 (under 2 cm ${counts['zfight-m2'] ?? 0} + 2-3 cm ${counts['zfight-tight-m2'] ?? 0}) > ${GEOMETRY_THRESHOLDS.zNewExportFail} m2 allowed for a new export`);
  }
  for (const [k, v] of Object.entries(counts)) {
    const gated = hard.has(k) || k === 'material-slot-untagged-permille';
    if (!gated) continue; // warn-level counts are reported, not gated
    if (!baseline && k.startsWith('zfight-')) continue; // new export: the combined gate above
    if (recordedOnly.has(k) && baseline && baseline[k] === undefined) continue;
    const b = baseline?.[k] ?? 0;
    if (v > b + (slack[k] ?? 0)) out.push(`${k} ${v} > baseline ${b}`);
  }
  return out;
}
