/**
 * Direct Elevation Blueprint compiler: `ElevationBlueprint` + 3DBAG `BuildingFacts[]` -> `chunk.glb` + `GroundFloorDraw[]`.
 *
 * Zero coupling to `CanalHouseIntent` or `fit.ts`. Shares only the clean street-chunk output contract:
 *   - `chunkFrame` / `ringToFrame` / `placementFor` (chunk coordinates + anchor)
 *   - `planGround` (shared street NAP ground)
 *   - `findContacts` / `trimPartyWalls` (party wall cleanup)
 *   - `writeChunkGlb` / `buildChunkManifest` (chunk GLB + manifest entry)
 */
import {gzipSync} from 'node:zlib';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {frontFrame, placementFor, ringToFrame, type FrontFrame} from '../buildingRecipe/instances.ts';
import {rdToLngLat} from '../facade/rdNew.ts';
import type {GroundFloorDraw} from '../groundFloor/types.ts';
import {letteringGeometry} from '../buildingRecipe/signage.ts';
import {writeChunkGlb} from '../streetChunks/gltf.ts';
import {planGround} from '../streetChunks/ground.ts';
import {findContacts, trimPartyWalls} from '../streetChunks/party.ts';
import {boundsOf, triangleCount} from '../streetChunks/soup.ts';
import type {BucketMap, ChunkReport, ChunkResult, JointReport, P2, PandMeta} from '../streetChunks/types.ts';
import {
  buildDetailedElevation,
  buildPandShellAndRoof,
  ChunkSoupBuilder,
  makeWallBasis,
  type FacadeBuildInput,
  type WallBasis,
} from './geometry.ts';
import type {
  BlueprintOpening,
  BlueprintPalette,
  BlueprintPlot,
  BlueprintSeries,
  CornerWrapSpec,
  ElevationBlueprint,
  GroundRunSpec,
  RetailMode,
  StoreyRowSpec,
  SubFacadeSpec,
} from './types.ts';

const round = (v: number, d = 3) => +v.toFixed(d);

export interface CompileBlueprintOptions {
  /** Override chunk name (defaults to `face-${blueprint.face}`). */
  chunkName?: string;
  /** Retail aesthetic mode: 'A' (photo-faithful host-owned, default) or 'B' (gameplay-legible bold sign slots). */
  retailMode?: RetailMode;
  /** Whether to drop covered party walls (default true). */
  trimPartyWalls?: boolean;
  /** Party wall coincidence tolerance, m (default 0.05). */
  partyToleranceM?: number;
  /** Optional explicit ground NAP override (e.g. from strip.json). */
  groundNapM?: number;
}

export interface BlueprintPandSummary {
  pand: string;
  address: string;
  eavesM: number;
  widthM: number;
  triangles: number;
  hasRetail: boolean;
  series: string;
  mirror: boolean;
}

export interface CompileBlueprintResult extends ChunkResult {
  retailMode: RetailMode;
  perPand: BlueprintPandSummary[];
  groundFloors: {pandId: string; address: string; draw: GroundFloorDraw}[];
}

function computeChunkFrame(factsList: BuildingFacts[]): FrontFrame {
  const frames = factsList.map(f => frontFrame(f.fronts[0] as any));
  const sum = frames.reduce((s, f) => [s[0] + f.uRD[0], s[1] + f.uRD[1]], [0, 0]);
  const len = Math.hypot(sum[0], sum[1]) || 1;
  const u: P2 = [sum[0] / len, sum[1] / len];
  const n: P2 = [u[1], -u[0]];
  const mid: P2 = [
    frames.reduce((s, f) => s + f.midRD[0], 0) / frames.length,
    frames.reduce((s, f) => s + f.midRD[1], 0) / frames.length,
  ];
  return {midRD: mid, uRD: u, nRD: n};
}

function rdPointToFrame(pt: readonly number[], fr: FrontFrame): P2 {
  const dx = pt[0] - fr.midRD[0], dy = pt[1] - fr.midRD[1];
  return [dx * fr.uRD[0] + dy * fr.uRD[1], dx * fr.nRD[0] + dy * fr.nRD[1]];
}

function hashPand(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 9973;
}

/** Expand compact `StoreyRowSpec[]` into explicit `BlueprintOpening[]`. */
export function expandStoreyRows(rows: StoreyRowSpec[] | undefined): BlueprintOpening[] {
  if (!rows?.length) return [];
  const out: BlueprintOpening[] = [];
  for (const r of rows) {
    for (let i = 0; i < r.bays.length; i++) {
      const c = r.bays[i];
      const w = Array.isArray(r.width) ? (r.width[i] ?? r.width[r.width.length - 1] ?? 0.2) : r.width;
      const [y0, y1] = r.bayY?.[i] ?? [r.y0, r.y1];
      out.push({
        t0: Math.max(0.01, c - w / 2),
        t1: Math.min(0.99, c + w / 2),
        tUnits: 'frac',
        y0,
        y1,
        kind: r.bayKind?.[i] ?? r.kind ?? 'window',
        head: r.bayHead?.[i] ?? r.head ?? 'flat',
        panes: r.bayPanes?.[i] ?? r.panes,
        transomAt: r.transomAt,
        toplightCols: r.toplightCols,
        recessM: r.recessM,
        frameW: r.frameW,
        frameColour: r.frameColour,
        sill: r.sill,
        archRing: r.archRing,
        surround: r.baySurround?.[i] ?? r.surround,
        shutters: r.shutters,
        guardRail: r.guardRailBays?.includes(i) ? true : undefined,
        glassTone: r.bayGlass?.[i],
      });
    }
  }
  return out;
}

function findGroundRun(bp: ElevationBlueprint, plot: BlueprintPlot, plotNum1Based: number): GroundRunSpec | undefined {
  if (!bp.groundRuns?.length) return undefined;
  if (plot.groundRunId) return bp.groundRuns.find(r => r.id === plot.groundRunId);
  return bp.groundRuns.find(r => r.plots.includes(plotNum1Based));
}

function resolvePlotBuildInput(
  bp: ElevationBlueprint,
  seriesById: Map<string, BlueprintSeries>,
  plot: BlueprintPlot,
  plotNum1Based: number,
  F: WallBasis,
  fallbackEavesM: number,
  retailMode: RetailMode,
  pandSeed: number,
): FacadeBuildInput {
  const ser = seriesById.get(plot.series);
  if (!ser) throw new Error(`Plot ${plot.pandId} references unknown series "${plot.series}" in face ${bp.face}`);
  const groundRun = findGroundRun(bp, plot, plotNum1Based);
  const palette: BlueprintPalette = {
    ...ser.palette,
    ...(plot.paletteOverrides ?? {}),
  };
  const eavesM = plot.eavesM ?? ser.eavesM ?? fallbackEavesM;
  const groundHeightM = plot.groundHeightM ?? ser.groundHeightM;
  const plinthH = plot.plinthH ?? ser.plinthH;

  let openings: BlueprintOpening[] = [
    ...expandStoreyRows(plot.storeyRows ?? ser.storeyRows),
    ...(ser.openings ?? []),
  ];
  if (plot.replaceGroundOpenings) {
    const cutY = groundRun?.y1 ?? groundHeightM ?? 3.6;
    openings = openings.filter(o => o.y0 >= cutY - 0.15);
    openings.push(...plot.replaceGroundOpenings);
  }
  if (plot.extraOpenings?.length) {
    openings.push(...plot.extraOpenings);
  }

  const bands = [...(ser.bands ?? []), ...(plot.extraBands ?? [])];
  const wallZones = [...(ser.wallZones ?? []), ...(plot.extraZones ?? [])];
  const balconies = plot.balconies ?? ser.balconies ?? [];
  const erkers = plot.erkers ?? ser.erkers ?? [];
  const cornice = plot.cornice !== undefined ? plot.cornice : ser.cornice;
  const crowns = plot.crowns ?? ser.crowns ?? [];
  const roof = plot.roof !== undefined ? plot.roof : ser.roof;
  const retail = plot.retail !== undefined ? plot.retail : ser.retail;

  return {
    F,
    eavesM,
    palette,
    mirror: !!plot.mirror,
    groundHeightM,
    plinthH,
    wallZones,
    bands,
    openings,
    balconies,
    erkers,
    cornice,
    crowns,
    roof,
    retail,
    groundRun,
    retailMode,
    downpipes: ser.downpipes,
    wallAnchors: ser.wallAnchors,
    pandSeed,
  };
}

/** Find footprint edge indices lying along the front facade line so the shell does not double-draw the detailed front. */
function findFrontEdges(ring: P2[], fA: P2, fB: P2, fN: P2): {frontIdx: number; skipIdxs: Set<number>} {
  const skip = new Set<number>();
  const fDx = fB[0] - fA[0], fDz = fB[1] - fA[1];
  const fLen = Math.hypot(fDx, fDz) || 1;
  const ux = fDx / fLen, uz = fDz / fLen;
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  let bestIdx = 0, bestScore = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const ex = b[0] - a[0], ez = b[1] - a[1], elen = Math.hypot(ex, ez);
    if (elen < 0.05) continue;
    const align = Math.abs((ex * ux + ez * uz) / elen);
    const outX = area > 0 ? ez / elen : -ez / elen;
    const outZ = area > 0 ? -ex / elen : ex / elen;
    const frontDot = outX * fN[0] + outZ * fN[1];
    const facesFront = frontDot > 0.72;
    const signedA = (a[0] - fA[0]) * fN[0] + (a[1] - fA[1]) * fN[1];
    const signedB = (b[0] - fA[0]) * fN[0] + (b[1] - fA[1]) * fN[1];
    const distA = Math.abs(signedA);
    const distB = Math.abs(signedB);
    const projA = (a[0] - fA[0]) * ux + (a[1] - fA[1]) * uz;
    const projB = (b[0] - fA[0]) * ux + (b[1] - fA[1]) * uz;
    const overlap = Math.min(fLen, Math.max(projA, projB)) - Math.max(0, Math.min(projA, projB));
    // Also skip overhanging polygonal bay/erker bumps in BAG footprints that jut IN FRONT of the detailed facade plane!
    const protrudingBay =
      signedA > -0.20 &&
      signedB > -0.20 &&
      Math.max(signedA, signedB) > 0.08 &&
      Math.max(signedA, signedB) < 2.2 &&
      frontDot > 0.12 &&
      overlap > 0.04;
    // Also skip perpendicular front-facade jog steps (e.g. recessed porch or stepped canal-house bay inside [fA..fB])
    const frontStepJog =
      elen < 3.35 && distA < 3.35 && distB < 3.35 && projA > 0.08 && projA < fLen - 0.08 && projB > 0.08 && projB < fLen - 0.08;
    if (
      (align > 0.88 && distA < 0.65 && distB < 0.65 && overlap > 0.15) ||
      (facesFront && distA < 3.35 && distB < 3.35 && overlap > 0.15) ||
      protrudingBay ||
      frontStepJog
    ) {
      skip.add(i);
      const score = overlap - (distA + distB);
      if (score > bestScore) { bestScore = score; bestIdx = i; }
    }
  }
  return {frontIdx: bestIdx, skipIdxs: skip};
}

/** Find an exposed perpendicular side-street edge (left or right of the front edge) for cornerWrap buildings. */
function findCornerSideEdge(ring: P2[], frontBasis: WallBasis, side: 'left' | 'right', skipIdxs: Set<number>): {edgeIdx: number; basis: WallBasis} | null {
  const anchor = side === 'left' ? frontBasis.a : frontBasis.b;
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  let best: {edgeIdx: number; basis: WallBasis; score: number} | null = null;
  for (let i = 0; i < ring.length; i++) {
    if (skipIdxs.has(i)) continue;
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1.8) continue;
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const outHint: P2 = area > 0 ? [dz / len, -dx / len] : [-dz / len, dx / len];
    const sideDot = outHint[0] * frontBasis.tx + outHint[1] * frontBasis.tz;
    if (side === 'left' && sideDot > -0.5) continue;
    if (side === 'right' && sideDot < 0.5) continue;
    const dAnchor = Math.min(Math.hypot(a[0] - anchor[0], a[1] - anchor[1]), Math.hypot(b[0] - anchor[0], b[1] - anchor[1]));
    if (dAnchor > 1.2) continue;
    const score = len - dAnchor * 2;
    if (!best || score > best.score) {
      best = {edgeIdx: i, basis: makeWallBasis(a, b, outHint), score};
    }
  }
  return best ? {edgeIdx: best.edgeIdx, basis: best.basis} : null;
}

/** Build detailed side-street return elevation for a cornerWrap pand. */
function buildCornerWrapElevation(
  soup: ChunkSoupBuilder,
  sideBasis: WallBasis,
  frontInp: FacadeBuildInput,
  wrap: CornerWrapSpec,
  pandSeed: number,
  retailMode: RetailMode,
) {
  const W = Math.min(sideBasis.W, wrap.maxLengthM ?? sideBasis.W);
  const subBasis = W < sideBasis.W - 0.05
    ? makeWallBasis(sideBasis.a, [sideBasis.a[0] + sideBasis.tx * W, sideBasis.a[1] + sideBasis.tz * W], [sideBasis.nx, sideBasis.nz])
    : sideBasis;
  const openings: BlueprintOpening[] = [
    ...expandStoreyRows(wrap.storeyRows),
    ...(wrap.openings ?? []),
  ];
  buildDetailedElevation(soup, {
    F: subBasis,
    eavesM: frontInp.eavesM,
    palette: frontInp.palette,
    mirror: false,
    groundHeightM: frontInp.groundHeightM,
    plinthH: frontInp.plinthH,
    bands: wrap.bands ?? frontInp.bands?.filter(b => (b.t0 ?? 0) <= 0.05 && (b.t1 ?? 1) >= 0.95),
    openings,
    balconies: wrap.balconies,
    cornice: wrap.cornice ?? frontInp.cornice,
    roof: wrap.roof,
    retail: wrap.retail,
    groundRun: frontInp.groundRun,
    retailMode,
    downpipes: false,
    pandSeed: pandSeed + 313,
  });
  if (sideBasis.W > W + 0.05) {
    const remSlot = frontInp.palette.wallMaterial === 'stucco' ? 'stucco' : 'brick';
    soup.wallQuad(sideBasis, W, sideBasis.W, 0, frontInp.eavesM, 0, remSlot, frontInp.palette.wall, 'wall');
  }
}

/** Render a multi-plot continuous sign across a `GroundRunSpec` (e.g. "VOORHEEN EAU DE COLOGNE FABRIEK 4711"). */
function addGroundRunSign(
  soup: ChunkSoupBuilder,
  leftBasis: WallBasis,
  rightBasis: WallBasis,
  run: GroundRunSpec,
) {
  const s = run.runSign;
  if (!s || !s.text.trim()) return;
  const spanBasis = makeWallBasis(leftBasis.a, rightBasis.b, [leftBasis.nx, leftBasis.nz]);
  const t0 = (s.t0 ?? 0.05) * spanBasis.W, t1 = (s.t1 ?? 0.95) * spanBasis.W;
  const w = t1 - t0, h = s.y1 - s.y0;
  if (w < 0.5 || h < 0.12) return;
  const g = letteringGeometry({text: s.text, heightM: Math.min(0.42, h * 0.72), maxWidthM: w * 0.92});
  const cx = (t0 + t1) / 2, cy = (s.y0 + s.y1) / 2;
  const col = s.colour ?? '#2d2b28';
  const out = 0.068;
  for (let i = 0; i < g.positions.length; i += 9) {
    const p0 = soup.pt(spanBasis, cx + g.positions[i], cy + g.positions[i + 1], out);
    const p1 = soup.pt(spanBasis, cx + g.positions[i + 3], cy + g.positions[i + 4], out);
    const p2 = soup.pt(spanBasis, cx + g.positions[i + 6], cy + g.positions[i + 7], out);
    soup.tri('paint', col, 'sign', p0, p1, p2);
  }
}

function facadeProbe(buckets: BucketMap) {
  const brick = [...buckets.values()].filter(b => b.slot === 'brick' || b.slot === 'stucco');
  let minX = Infinity, maxX = -Infinity;
  const faces: {x: number; z: number}[] = [];
  for (const b of brick) for (let t = 0; t < b.positions.length / 9; t++) {
    const n = b.normals.slice(t * 9, t * 9 + 3);
    if (n[2] < 0.85) continue;
    for (let k = 0; k < 3; k++) {
      const x = b.positions[t * 9 + k * 3], z = b.positions[t * 9 + k * 3 + 2];
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); faces.push({x, z});
    }
  }
  return {
    minX,
    maxX,
    depthNear: (x: number) => {
      const near = faces.filter(f => Math.abs(f.x - x) < 0.6);
      return near.length ? Math.max(...near.map(f => f.z)) : NaN;
    },
  };
}

export async function compileElevationBlueprint(
  blueprint: ElevationBlueprint,
  factsByPand: Map<string, BuildingFacts>,
  options: CompileBlueprintOptions = {},
): Promise<CompileBlueprintResult> {
  const t0 = performance.now();
  const retailMode: RetailMode = options.retailMode ?? 'A';
  const chunkName = options.chunkName ?? `face-${blueprint.face}`;
  const seriesById = new Map(blueprint.series.map(s => [s.id, s]));

  const paired = blueprint.plots.map((plot, bpIdx) => {
    const facts = factsByPand.get(plot.pandId);
    if (!facts) throw new Error(`Missing BuildingFacts for pand ${plot.pandId} in face ${blueprint.face}`);
    return {plot, facts, plotNum1Based: bpIdx + 1};
  });
  if (!paired.length) throw new Error(`Blueprint ${blueprint.face} has no plots`);

  const frame = computeChunkFrame(paired.map(p => p.facts));
  const alongOf = (f: BuildingFacts) => {
    const ff = frontFrame(f.fronts[0] as any);
    return (ff.midRD[0] - frame.midRD[0]) * frame.uRD[0] + (ff.midRD[1] - frame.midRD[1]) * frame.uRD[1];
  };
  paired.sort((a, b) => alongOf(a.facts) - alongOf(b.facts));

  const rings: P2[][][] = paired.map(p => {
    const polys = p.facts.surveyFootprintPolygonsRD?.length ? p.facts.surveyFootprintPolygonsRD : [p.facts.bagFootprintRD];
    return polys.map(poly => ringToFrame(poly[0], frame) as P2[]);
  });
  const partyTol = options.partyToleranceM ?? 0.05;
  const contacts = findContacts(rings, partyTol);
  const adjacent = paired.slice(1).map((_, i) => contacts.some(c => (c.a === i && c.b === i + 1) || (c.a === i + 1 && c.b === i)));
  const warnings: string[] = [];
  adjacent.forEach((ok, i) => {
    if (!ok) warnings.push(`${paired[i].plot.pandId} and ${paired[i + 1].plot.pandId} share no party wall`);
  });

  const groundPlan = planGround(paired.map(p => p.facts), adjacent, 1, 0, 0);

  const soups: ChunkSoupBuilder[] = [];
  const frontBases: WallBasis[] = [];
  const resolvedEaves: number[] = [];
  const groundFloors: {pandId: string; address: string; draw: GroundFloorDraw}[] = [];
  const perPand: BlueprintPandSummary[] = [];

  // Pre-compute frontage endpoints in chunk frame. Expand stepped multi-edge BAG fronts (e.g. recessed
  // canal-house bays where `facts.fronts[0]` only captured a 1.5–2.5m protruding stub while leaving
  // 3–10m of adjacent street-facing footprint edges as blank shell walls!) to their true full street span,
  // then stitch cleanly at shared BAG party-wall contacts (`adjacent[i] === true`).
  const origEnds: [P2, P2][] = paired.map(({facts}) => {
    const eps = facts.fronts[0].endpointsRD;
    let fA = rdPointToFrame(eps[0], frame);
    let fB = rdPointToFrame(eps[1], frame);
    if (fA[0] > fB[0]) [fA, fB] = [fB, fA];
    return [fA, fB];
  });
  const rawEnds: [P2, P2][] = paired.map((_, idx) => {
    let [fA, fB] = origEnds[idx];
    const origW = fB[0] - fA[0];
    const leftLim = idx > 0 ? origEnds[idx - 1][1][0] - 0.15 : -Infinity;
    const rightLim = idx + 1 < paired.length ? origEnds[idx + 1][0][0] + 0.15 : Infinity;
    const ring = rings[idx]?.[0];
    if (ring && ring.length >= 4) {
      let area = 0;
      let maxZ = -Infinity;
      for (let k = 0; k < ring.length; k++) {
        const a = ring[k], b = ring[(k + 1) % ring.length];
        area += a[0] * b[1] - b[0] * a[1];
        if (a[1] > maxZ) maxZ = a[1];
      }
      let spanX0 = fA[0], spanX1 = fB[0];
      let zNum = 0, zDen = 0;
      for (let k = 0; k < ring.length; k++) {
        const a = ring[k], b = ring[(k + 1) % ring.length];
        const ex = b[0] - a[0], ez = b[1] - a[1], elen = Math.hypot(ex, ez);
        if (elen < 0.35) continue;
        const outZ = area > 0 ? -ex / elen : ex / elen;
        // Expand across genuine street-facing facade edges (<= 1.35m setback) strictly bounded by [leftLim, rightLim]!
        if (outZ > 0.72 && Math.min(a[1], b[1]) >= maxZ - 1.35) {
          spanX0 = Math.min(spanX0, Math.max(leftLim, a[0]), Math.max(leftLim, b[0]));
          spanX1 = Math.max(spanX1, Math.min(rightLim, a[0]), Math.min(rightLim, b[0]));
          zNum += ((a[1] + b[1]) / 2) * elen;
          zDen += elen;
        }
      }
      const expandedW = spanX1 - spanX0;
      const maxAllowedW = origW < 2.2 ? 9.5 : Math.min(origW * 2.2, origW + 3.5);
      if (expandedW > origW + 0.5 && expandedW >= 2.2 && expandedW <= maxAllowedW && zDen > 0) {
        const domZ = zNum / zDen;
        fA = [spanX0, domZ];
        fB = [spanX1, domZ];
      }
    }
    return [fA, fB];
  });
  for (let i = 0; i < paired.length - 1; i++) {
    if (!adjacent[i]) continue;
    const gapX = rawEnds[i + 1][0][0] - rawEnds[i][1][0];
    const dz = Math.abs(rawEnds[i + 1][0][1] - rawEnds[i][1][1]);
    // Stitch genuine shallow party-wall gaps (<= 2.2m) & slight overlaps without stretching narrow slivers behind neighbors!
    if ((gapX > 0.01 && gapX <= 2.2 && dz < 2.2) || (gapX < -0.02 && gapX > -3.5)) {
      const segs = contacts.filter(c => (c.a === i && c.b === i + 1) || (c.a === i + 1 && c.b === i));
      let meetX = (rawEnds[i][1][0] + rawEnds[i + 1][0][0]) / 2;
      let bestZ = -Infinity;
      const loX = Math.min(rawEnds[i][1][0], rawEnds[i + 1][0][0]) - 0.8;
      const hiX = Math.max(rawEnds[i][1][0], rawEnds[i + 1][0][0]) + 0.8;
      for (const c of segs) {
        for (const s of [c.s0, c.s1]) {
          const px = c.ox + c.dx * s, pz = c.oz + c.dz * s;
          if (pz > bestZ && px >= loX && px <= hiX) {
            bestZ = pz;
            meetX = px;
          }
        }
      }
      if (dz <= 0.35) {
        const meetZ = Math.max(rawEnds[i][1][1], rawEnds[i + 1][0][1]);
        rawEnds[i][1] = [meetX, meetZ];
        rawEnds[i + 1][0] = [meetX, meetZ];
      } else {
        rawEnds[i][1] = [meetX, rawEnds[i][1][1]];
        rawEnds[i + 1][0] = [meetX, rawEnds[i + 1][0][1]];
      }
    }
  }

  const buildInputs = paired.map(({plot, facts, plotNum1Based}, i) => {
    const [fA, fB] = rawEnds[i];
    const frontBasis = makeWallBasis(fA, fB, [0, 1]);
    frontBases.push(frontBasis);
    const pandSeed = hashPand(plot.pandId);
    const buildInp = resolvePlotBuildInput(
      blueprint,
      seriesById,
      plot,
      plotNum1Based,
      frontBasis,
      groundPlan.eavesBefore[i],
      retailMode,
      pandSeed,
    );
    resolvedEaves.push(buildInp.eavesM);
    return {plot, facts, frontBasis, pandSeed, buildInp};
  });

  for (let i = 0; i < buildInputs.length; i++) {
    const {plot, frontBasis, pandSeed, buildInp} = buildInputs[i];
    const soup = new ChunkSoupBuilder(buildInp.palette.whitePoint);
    const ser = seriesById.get(plot.series);
    const rawSubs = ser?.subFacades && ser.subFacades.length >= 2 ? ser.subFacades : null;
    const mainRing = rings[i][0];
    const {frontIdx, skipIdxs} = findFrontEdges(mainRing, frontBasis.a, frontBasis.b, [frontBasis.nx, frontBasis.nz]);
    const myContactSplits = contacts
      .filter(c => c.a === i)
      .map(c => ({ox: c.ox, oz: c.oz, dx: c.dx, dz: c.dz, s0: c.s0, s1: c.s1, nbrEavesM: resolvedEaves[c.b]}));

    if (rawSubs) {
      // Multi-facade single-BAG-pand split: build 2–3 completely independent narrow Amsterdam houses inside one pandId!
      const subs: SubFacadeSpec[] = [...rawSubs]
        .filter(sf => sf.t1 - sf.t0 >= 0.08)
        .sort((a, b) => a.t0 - b.t0)
        .map(sf => ({...sf}));
      if (subs.length >= 2) {
        subs[0].t0 = 0;
        for (let k = 0; k < subs.length - 1; k++) {
          const mid = +((subs[k].t1 + subs[k + 1].t0) / 2).toFixed(4);
          subs[k].t1 = mid;
          subs[k + 1].t0 = mid;
        }
        subs[subs.length - 1].t1 = 1;
      }
      const minEaves = Math.min(...subs.map(sf => sf.eavesM));
      const maxEaves = Math.max(...subs.map(sf => sf.eavesM));
      // Estimate pand depth behind front facade so stepped upper sub-house volumes stay watertight inside the BAG footprint
      let maxDepth = 5.5;
      for (const pt of mainRing) {
        const back = -((pt[0] - frontBasis.a[0]) * frontBasis.nx + (pt[1] - frontBasis.a[1]) * frontBasis.nz);
        if (back > 2.5) maxDepth = Math.max(maxDepth, Math.min(8.5, back * 0.85));
      }
      for (let k = 0; k < subs.length; k++) {
        const sf = subs[k];
        const s0 = sf.t0 * frontBasis.W;
        const s1 = sf.t1 * frontBasis.W;
        const pA: P2 = [frontBasis.a[0] + frontBasis.tx * s0, frontBasis.a[1] + frontBasis.tz * s0];
        const pB: P2 = [frontBasis.a[0] + frontBasis.tx * s1, frontBasis.a[1] + frontBasis.tz * s1];
        const subBasis = makeWallBasis(pA, pB, [frontBasis.nx, frontBasis.nz]);
        const subOps: BlueprintOpening[] = [
          ...expandStoreyRows(sf.storeyRows),
          ...(sf.openings ?? []),
        ];
        const subInp: FacadeBuildInput = {
          F: subBasis,
          eavesM: sf.eavesM,
          palette: {...buildInp.palette, ...sf.palette},
          mirror: false,
          groundHeightM: sf.groundHeightM,
          plinthH: sf.plinthH,
          wallZones: sf.wallZones ?? [],
          bands: sf.bands ?? [],
          openings: subOps,
          balconies: sf.balconies ?? [],
          erkers: sf.erkers ?? [],
          cornice: sf.cornice,
          crowns: sf.crowns ?? [],
          roof: sf.roof,
          retail: sf.retail,
          retailMode,
          downpipes: sf.downpipes,
          pandSeed: pandSeed + k * 7919,
        };
        const {groundFloorDraw} = buildDetailedElevation(soup, subInp);
        if (groundFloorDraw) {
          groundFloors.push({pandId: plot.pandId, address: `${plot.address ?? plot.pandId} #${k + 1}`, draw: groundFloorDraw});
        }
        // Watertight stepped upper-storey box & flat roof cap for sub-houses taller than minEaves!
        if (sf.eavesM > minEaves + 0.12) {
          const wHex = subInp.palette.wall;
          const rHex = subInp.palette.roof ?? '#3c3e40';
          const leftH = k > 0 ? subs[k - 1].eavesM : minEaves;
          const rightH = k + 1 < subs.length ? subs[k + 1].eavesM : minEaves;
          const p = (t: number, y: number, out: number) => soup.pt(subBasis, t, y, out);
          if (sf.eavesM > leftH + 0.10) {
            soup.quad('brick', wHex, 'wall', p(0, leftH, -maxDepth), p(0, leftH, 0), p(0, sf.eavesM, 0), p(0, sf.eavesM, -maxDepth));
          }
          if (sf.eavesM > rightH + 0.10) {
            soup.quad('brick', wHex, 'wall', p(subBasis.W, rightH, 0), p(subBasis.W, rightH, -maxDepth), p(subBasis.W, sf.eavesM, -maxDepth), p(subBasis.W, sf.eavesM, 0));
          }
          // Rear & top cap closing the raised sub-house volume
          soup.quad('brick', wHex, 'wall', p(subBasis.W, minEaves, -maxDepth), p(0, minEaves, -maxDepth), p(0, sf.eavesM, -maxDepth), p(subBasis.W, sf.eavesM, -maxDepth));
          soup.quad('roof', rHex, 'roof', p(0, sf.eavesM, 0), p(subBasis.W, sf.eavesM, 0), p(subBasis.W, sf.eavesM, -maxDepth), p(0, sf.eavesM, -maxDepth));
        }
      }
      buildPandShellAndRoof(soup, mainRing, frontIdx, skipIdxs, minEaves, buildInp.palette, {form: 'flat'}, frontBasis, myContactSplits);
      for (let pi = 1; pi < rings[i].length; pi++) {
        buildPandShellAndRoof(soup, rings[i][pi], -1, new Set(), Math.min(minEaves, 4.2), buildInp.palette, {form: 'flat'}, frontBasis);
      }
      soups.push(soup);
      perPand.push({
        pand: plot.pandId,
        address: plot.address ?? plot.pandId,
        eavesM: round(maxEaves, 2),
        widthM: round(frontBasis.W, 2),
        triangles: 0,
        hasRetail: subs.some(sf => !!sf.retail),
        series: plot.series,
        mirror: !!plot.mirror,
      });
      continue;
    }

    const {groundFloorDraw} = buildDetailedElevation(soup, buildInp);
    if (groundFloorDraw) {
      groundFloors.push({pandId: plot.pandId, address: plot.address ?? plot.pandId, draw: groundFloorDraw});
    }

    if (plot.cornerWrap) {
      const sideMatch = findCornerSideEdge(mainRing, frontBasis, plot.cornerWrap.side, skipIdxs);
      if (sideMatch) {
        skipIdxs.add(sideMatch.edgeIdx);
        buildCornerWrapElevation(soup, sideMatch.basis, buildInp, plot.cornerWrap, pandSeed, retailMode);
      }
    }
    buildPandShellAndRoof(soup, mainRing, frontIdx, skipIdxs, buildInp.eavesM, buildInp.palette, buildInp.roof, frontBasis, myContactSplits);

    for (let pi = 1; pi < rings[i].length; pi++) {
      buildPandShellAndRoof(soup, rings[i][pi], -1, new Set(), Math.min(buildInp.eavesM, 4.2), buildInp.palette, {form: 'flat'}, frontBasis);
    }

    soups.push(soup);
    perPand.push({
      pand: plot.pandId,
      address: plot.address ?? plot.pandId,
      eavesM: round(buildInp.eavesM, 2),
      widthM: round(frontBasis.W, 2),
      triangles: 0,
      hasRetail: !!buildInp.retail,
      series: plot.series,
      mirror: !!plot.mirror,
    });
  }

  // Optional continuous multi-plot ground-run signage (owned by the middle plot of the run)
  if (blueprint.groundRuns?.length) {
    for (const run of blueprint.groundRuns) {
      if (!run.runSign) continue;
      const idxs = paired
        .map((p, i) => ({i, hit: p.plot.groundRunId === run.id || run.plots.includes(p.plotNum1Based)}))
        .filter(x => x.hit)
        .map(x => x.i);
      if (idxs.length) {
        const first = idxs[0], last = idxs[idxs.length - 1], owner = idxs[Math.floor(idxs.length / 2)];
        addGroundRunSign(soups[owner], frontBases[first], frontBases[last], run);
      }
    }
  }

  const buckets: BucketMap[] = soups.map(s => s.buckets);
  const merged = buckets.reduce((s, b) => s + triangleCount(b), 0);
  const tCompile = performance.now();

  const probes = buckets.map(facadeProbe);
  const joints: JointReport[] = paired.slice(1).map((p, i) => {
    const left = paired[i], l = probes[i], r = probes[i + 1];
    const xJoint = (l.maxX + r.minX) / 2, zl = l.depthNear(xJoint), zr = r.depthNear(xJoint);
    const endL = left.facts.fronts[0].endpointsRD[1], endR = p.facts.fronts[0].endpointsRD[0];
    return {
      left: left.plot.pandId,
      right: p.plot.pandId,
      lateralGapM: round(r.minX - l.maxX),
      depthStepM: Number.isFinite(zl + zr) ? round(zr - zl) : 0,
      eavesStepBeforeM: round(resolvedEaves[i + 1] - resolvedEaves[i], 2),
      eavesStepAfterM: round(resolvedEaves[i + 1] - resolvedEaves[i], 2),
      sharedFrontVertex: Math.hypot(endL[0] - endR[0], endL[1] - endR[1]) < 0.02,
    };
  });

  const partyWalls = options.trimPartyWalls === false
    ? []
    : trimPartyWalls(paired.map((p, i) => ({id: p.plot.pandId, buckets: buckets[i]})), contacts, partyTol);
  const tTrim = performance.now();
  const chunkTriangles = buckets.reduce((s, b) => s + triangleCount(b), 0);

  const anchor = rdToLngLat({x: frame.midRD[0], y: frame.midRD[1]});
  const placement = placementFor(frame, false, pt => {
    const ll = rdToLngLat({x: pt[0], y: pt[1]});
    return [ll[0], ll[1]];
  });
  const frameMeta = {
    midRD: frame.midRD,
    uRD: frame.uRD,
    nRD: frame.nRD,
    anchor: [anchor[0], anchor[1]] as [number, number],
    northOffsetDegrees: placement.northOffsetDegrees,
  };

  const pands: PandMeta[] = paired.map((p, i) => {
    const xs = p.facts.fronts[0].endpointsRD.map(pt => (pt[0] - frame.midRD[0]) * frame.uRD[0] + (pt[1] - frame.midRD[1]) * frame.uRD[1]);
    return {
      recipeId: `bp-${blueprint.face}-${p.plot.pandId.slice(-6)}`,
      pandId: p.plot.pandId,
      buildingId: `NL.IMBAG.Pand.${p.plot.pandId}`,
      address: p.plot.address ?? p.plot.pandId,
      sources: [`elevation-blueprint:${blueprint.face}`],
      frontage: {x0: round(Math.min(...xs)), x1: round(Math.max(...xs)), widthM: round(Math.abs(xs[1] - xs[0]))},
      bounds: boundsOf(buckets[i]),
      triangles: 0,
      ranges: [],
      footprint: p.facts.bagFootprintRD.map(ring => ring.map(pt => {
        const ll = rdToLngLat({x: pt[0], y: pt[1]});
        return [+ll[0].toFixed(7), +ll[1].toFixed(7)];
      })),
      eavesM: resolvedEaves[i],
      groundShiftM: groundPlan.shiftsM[i],
    };
  });

  const glb = await writeChunkGlb({
    name: chunkName,
    houses: buckets.map(b => ({buckets: b})),
    pands,
    frame: frameMeta,
  });
  const tWrite = performance.now();

  for (let i = 0; i < perPand.length; i++) {
    perPand[i].triangles = pands[i].triangles;
  }

  const report: ChunkReport = {
    name: chunkName,
    houses: paired.length,
    triangles: {individual: merged, merged, chunk: glb.triangles, partyWallDropped: merged - chunkTriangles},
    primitives: {individual: glb.primitives, chunk: glb.primitives},
    bytes: {individual: glb.bytes.length, chunk: glb.bytes.length},
    gzipBytes: {individual: gzipSync(glb.bytes).length, chunk: gzipSync(glb.bytes).length},
    partyWalls,
    joints,
    ground: {
      sharedNapM: options.groundNapM ?? groundPlan.sharedNapM,
      shiftsM: Object.fromEntries(paired.map((p, i) => [p.plot.pandId, groundPlan.shiftsM[i]])),
    },
    eaves: {
      before: Object.fromEntries(paired.map((p, i) => [p.plot.pandId, resolvedEaves[i]])),
      after: Object.fromEntries(paired.map((p, i) => [p.plot.pandId, resolvedEaves[i]])),
      clusters: [],
    },
    warnings,
    timingsMs: {
      compile: round(tCompile - t0, 1),
      trim: round(tTrim - tCompile, 1),
      write: round(tWrite - tTrim, 1),
    },
  };

  return {
    name: chunkName,
    order: paired.map(p => p.plot.pandId),
    glb: glb.bytes,
    pands,
    frame: frameMeta,
    report,
    retailMode,
    perPand,
    groundFloors,
  };
}
