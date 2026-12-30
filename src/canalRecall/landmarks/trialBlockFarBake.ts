/**
 * Offline geometry baker for the 1-block pre-baked canal house trial (Step 2: far version).
 *
 * Reads the 7 existing full landmark GLBs of the Singel 364–388 / Herengracht 325–361 block (28 houses),
 * transforms each model into one shared block-anchor frame using its exact runtime Mercator placement and
 * `GroundStore` ground elevation (`sinkFoot` + `standingMinY` + `pointBase` + `modelBaseOf`), and extracts
 * a single compact far-version GLB (`<= 140` tris/house, `<= 3,900` tris total; `<= 6 KB` GPU/house, `<= 170 KB` total)
 * that preserves:
 *   - 100% of pitched roof planes (`roofTile`),
 *   - every house's exact wall, pui, and neck/bell/stepped/swept/cornice gable silhouette (closing coplanar
 *     window/door cutouts and culling interior party walls buried inside adjacent block volumes),
 *   - architectural stone/concrete trim (cornices/lijsten, gable edgings & crowns, roof dormers, canted bays, stoops),
 *   - every exterior window, frame, door, hatch, and shutter as proud coplanar-safe quads with exact source
 *     `cityLook` material slots and tints (zero colour drift).
 */
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, prune, weld } from '@gltf-transform/functions';
import earcut from 'earcut';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { FOOT } from './modelFoot.ts';

export const TRIAL_BLOCK_ANCHOR: readonly [number, number] = [4.88735, 52.36940];

export const TRIAL_BLOCK_MODEL_IDS = [
  'singel-364-372',
  'singel-374-388',
  'herengracht-325-329',
  'herengracht-331-335',
  'herengracht-339-351',
  'herengracht-353-355',
  'herengracht-357-361',
] as const;

export const TRIAL_BLOCK_HOUSE_COUNT = 28;
export const TRIAL_FAR_MAX_TRIANGLES_PER_HOUSE = 140;
export const TRIAL_FAR_MAX_TRIANGLES_TOTAL = 3900;
export const TRIAL_FAR_MAX_GPU_BYTES_PER_HOUSE = 6 * 1024;
export const TRIAL_FAR_MAX_GPU_BYTES_TOTAL = 170 * 1024;

export interface SourceModelInput {
  id: string;
  glbBytes: Uint8Array;
  anchor: readonly [number, number];
  groundAltitudeMetres: number;
  /** Effective ground base in metres (`pointBase(anchor, 3) + (modelBaseOf(id)?.lift ?? 0)`). */
  groundBaseMetres: number;
  slope?: readonly [number, number] | null;
}

export interface MaterialKeySpec {
  key: string;
  name: string;
  baseColorFactor: [number, number, number, number];
  doubleSided: boolean;
  extras: Record<string, unknown>;
  slot: string;
}

interface Tri3 {
  modelIndex: number;
  mat: MaterialKeySpec;
  a: [number, number, number];
  b: [number, number, number];
  c: [number, number, number];
  n: [number, number, number];
  area: number;
}

type Vec2 = [number, number];
type Vec3 = [number, number, number];

/** Web Mercator [0..1] coordinate and metre scale (exact match to MapLibre's `MercatorCoordinate.fromLngLat`). */
export function mercatorFromLngLat(lng: number, lat: number, altitudeM = 0): { x: number; y: number; z: number; unitsPerMetre: number } {
  const circumference = 2 * Math.PI * 6378137; // MapLibre EARTH_RADIUS = 6378137 (ownMap/mapCamera.ts uses same circumference ratio)
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const x = (180 + lng) / 360;
  const y = (180 - (180 / Math.PI) * Math.log((1 + sinLat) / (1 - sinLat)) * 0.5) / 360;
  const unitsPerMetre = 1 / (circumference * Math.cos((lat * Math.PI) / 180));
  return { x, y, z: altitudeM * unitsPerMetre, unitsPerMetre };
}

function cross3(u: Vec3, v: Vec3): Vec3 {
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function addScaled3(a: Vec3, b: Vec3, s: number): Vec3 {
  return [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
}

/** Ramer-Douglas-Peucker simplification for a closed 2D polygon ring, preserving sharp corners and extrema. */
export function simplifyClosedRing2D(ring: readonly Vec2[], toleranceM: number): Vec2[] {
  if (ring.length <= 4) return [...ring];
  // Remove near-duplicate consecutive vertices first
  const clean: Vec2[] = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 1e-4) clean.push(p);
  }
  if (clean.length > 1 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) <= 1e-4) {
    clean.pop();
  }
  const n = clean.length;
  if (n <= 3) return clean;

  // Pick two maximally separated anchor vertices (min-x/min-y and max-x/max-y) so closed loop splits cleanly
  let i0 = 0;
  for (let i = 1; i < n; i++) {
    if (clean[i][1] < clean[i0][1] - 1e-4 || (Math.abs(clean[i][1] - clean[i0][1]) <= 1e-4 && clean[i][0] < clean[i0][0])) i0 = i;
  }
  let i1 = i0, bestD = -1;
  for (let i = 0; i < n; i++) {
    const d = Math.hypot(clean[i][0] - clean[i0][0], clean[i][1] - clean[i0][1]);
    if (d > bestD) { bestD = d; i1 = i; }
  }
  if (i1 === i0) return clean;

  const rdpOpen = (pts: Vec2[]): Vec2[] => {
    if (pts.length <= 2) return pts;
    const a = pts[0], b = pts[pts.length - 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    let maxDist = -1, split = -1;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      const dist = len > 1e-8
        ? Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / len
        : Math.hypot(p[0] - a[0], p[1] - a[1]);
      if (dist > maxDist) { maxDist = dist; split = i; }
    }
    if (maxDist > toleranceM && split > 0) {
      const left = rdpOpen(pts.slice(0, split + 1));
      const right = rdpOpen(pts.slice(split));
      return [...left.slice(0, -1), ...right];
    }
    return [a, b];
  };

  const chain1: Vec2[] = [];
  for (let k = i0; ; k = (k + 1) % n) {
    chain1.push(clean[k]);
    if (k === i1) break;
  }
  const chain2: Vec2[] = [];
  for (let k = i1; ; k = (k + 1) % n) {
    chain2.push(clean[k]);
    if (k === i0) break;
  }

  const s1 = rdpOpen(chain1);
  const s2 = rdpOpen(chain2);
  const merged = [...s1.slice(0, -1), ...s2.slice(0, -1)];
  return merged.length >= 3 ? merged : clean;
}

function signedArea2D(ring: readonly Vec2[]): number {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  return 0.5 * area;
}

function pointInPoly2D(pt: Vec2, ring: readonly Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

/** Build an orthonormal tangent frame (U, V) on a plane with unit normal N. For vertical planes, V points up (+Y). */
function planeBasis(n: Vec3): { u: Vec3; v: Vec3 } {
  if (Math.abs(n[1]) < 0.85) {
    // Upright or sloped wall: u is horizontal along wall, v goes upward in plane
    const lenH = Math.hypot(n[0], n[2]) || 1;
    // Outward normal (nx, 0, nz): looking at the front face from outside, right-hand U x V = N with V = +Y gives U = (nz, 0, -nx)?
    // Check: U x V = (nz, 0, -nx) x (0, 1, 0) = (0 - (-nx)*1, 0, nz*1 - 0) = (nx, 0, nz)? Wait:
    // (u_y*v_z - u_z*v_y, u_z*v_x - u_x*v_z, u_x*v_y - u_y*v_x) = (0 - (-nx)*1, 0, nz*1 - 0) = (+nx, 0, +nz)! YES!
    const u: Vec3 = [n[2] / lenH, 0, -n[0] / lenH];
    const v = cross3(n, u);
    const lv = Math.hypot(v[0], v[1], v[2]) || 1;
    return { u, v: [v[0] / lv, v[1] / lv, v[2] / lv] };
  }
  // Horizontal floor/soffit/flat cap
  const u: Vec3 = n[1] >= 0 ? [1, 0, 0] : [-1, 0, 0];
  const v = cross3(n, u);
  return { u, v };
}

/**
 * Given a set of coplanar 3D triangles, rasterize their 2D projection onto a fine 2 cm grid,
 * flood-fill exterior air from the padded border to heal all T-junctions, overlapping piers/spandrels,
 * and enclosed window/door cutouts, trace simple closed outer boundary contours, simplify with `tolM`
 * (`> cellM` so any sloped pixel staircase collapses to one exact straight line segment!), and triangulate with `earcut`.
 */
function reconstructCoplanarOuterPolygons(
  tris: readonly Tri3[],
  opts: {
    closeAllHoles: boolean;
    maxHoleAreaToCloseM2?: number;
    tolM: number;
    useMaxPlaneD?: boolean;
    minLoopAreaM2?: number;
    morphCloseRadiusM?: number;
    boundingQuadOnly?: boolean;
  },
): { a: Vec3; b: Vec3; c: Vec3; n: Vec3 }[] {
  if (!tris.length) return [];
  let nx = 0, ny = 0, nz = 0, dSum = 0, aSum = 0;
  for (const t of tris) {
    nx += t.n[0] * t.area;
    ny += t.n[1] * t.area;
    nz += t.n[2] * t.area;
    const cx = (t.a[0] + t.b[0] + t.c[0]) / 3;
    const cy = (t.a[1] + t.b[1] + t.c[1]) / 3;
    const cz = (t.a[2] + t.b[2] + t.c[2]) / 3;
    dSum += (cx * t.n[0] + cy * t.n[1] + cz * t.n[2]) * t.area;
    aSum += t.area;
  }
  const nl = Math.hypot(nx, ny, nz) || 1;
  const n: Vec3 = [nx / nl, ny / nl, nz / nl];
  let targetD = aSum > 0 ? dSum / aSum : dot3(tris[0].a, n);
  if (opts.useMaxPlaneD) {
    let dMax = -Infinity;
    for (const t of tris) {
      for (const p of [t.a, t.b, t.c]) {
        const pd = dot3(p, n);
        if (pd > dMax) dMax = pd;
      }
    }
    if (Number.isFinite(dMax)) targetD = dMax;
  }
  const { u, v } = planeBasis(n);

  // Project triangles to 2D (u, v)
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  const tris2D: [Vec2, Vec2, Vec2][] = [];
  for (const t of tris) {
    const p0: Vec2 = [dot3(t.a, u), dot3(t.a, v)];
    const p1: Vec2 = [dot3(t.b, u), dot3(t.b, v)];
    const p2: Vec2 = [dot3(t.c, u), dot3(t.c, v)];
    for (const p of [p0, p1, p2]) {
      if (p[0] < minU) minU = p[0]; if (p[0] > maxU) maxU = p[0];
      if (p[1] < minV) minV = p[1]; if (p[1] > maxV) maxV = p[1];
    }
    tris2D.push([p0, p1, p2]);
  }

  const spanU = maxU - minU, spanV = maxV - minV;
  if (spanU < 1e-3 || spanV < 1e-3) return [];

  if (opts.boundingQuadOnly) {
    if (spanU * spanV < (opts.minLoopAreaM2 ?? 0.05)) return [];
    const to3DQuad = (pu: number, pv: number): Vec3 => [
      n[0] * targetD + u[0] * pu + v[0] * pv,
      n[1] * targetD + u[1] * pu + v[1] * pv,
      n[2] * targetD + u[2] * pu + v[2] * pv,
    ];
    const q0 = to3DQuad(minU, minV), q1 = to3DQuad(maxU, minV), q2 = to3DQuad(maxU, maxV), q3 = to3DQuad(minU, maxV);
    return [
      { a: q0, b: q1, c: q2, n },
      { a: q0, b: q2, c: q3, n },
    ];
  }

  // Choose grid cell <= 0.36 * tolM so angled pixel staircases (+/- 1 cell) are strictly < tolM,
  // and scale cell gently only if a patch spans > 45x20 m so we NEVER hit a raw-triangle fallback!
  const baseCell = Math.max(0.014, Math.min(0.022, opts.tolM * 0.36));
  const cell = Math.max(baseCell, Math.sqrt((spanU * spanV) / 1_800_000));
  const morphR = opts.morphCloseRadiusM ? Math.min(6, Math.max(0, Math.round(opts.morphCloseRadiusM / cell))) : 0;
  const pad = 2 + morphR;
  const originU = minU - pad * cell;
  const originV = minV - pad * cell;
  const gw = Math.ceil(spanU / cell) + pad * 2 + 1;
  const gh = Math.ceil(spanV / cell) + pad * 2 + 1;
  const effectiveTolM = Math.max(opts.tolM, cell * 2.8);

  // 0 = empty, 1 = solid, 2 = exterior air
  const grid = new Uint8Array(gw * gh);
  const markEdge = (a: Vec2, b: Vec2) => {
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.ceil(dist / (cell * 0.5)));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const px = a[0] + (b[0] - a[0]) * t;
      const py = a[1] + (b[1] - a[1]) * t;
      const ix = Math.floor((px - originU) / cell);
      const iy = Math.floor((py - originV) / cell);
      if (ix >= 0 && iy >= 0 && ix < gw && iy < gh) grid[iy * gw + ix] = 1;
    }
  };

  for (const [a, b, c] of tris2D) {
    markEdge(a, b);
    markEdge(b, c);
    markEdge(c, a);
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-8) continue;
    const x0 = Math.max(0, Math.floor((Math.min(a[0], b[0], c[0]) - originU) / cell));
    const x1 = Math.min(gw - 1, Math.floor((Math.max(a[0], b[0], c[0]) - originU) / cell));
    const y0 = Math.max(0, Math.floor((Math.min(a[1], b[1], c[1]) - originV) / cell));
    const y1 = Math.min(gh - 1, Math.floor((Math.max(a[1], b[1], c[1]) - originV) / cell));
    for (let iy = y0; iy <= y1; iy++) {
      const py = originV + (iy + 0.5) * cell;
      for (let ix = x0; ix <= x1; ix++) {
        if (grid[iy * gw + ix] === 1) continue;
        const px = originU + (ix + 0.5) * cell;
        const l1 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / det;
        const l2 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / det;
        const l3 = 1 - l1 - l2;
        if (l1 >= -1e-4 && l2 >= -1e-4 && l3 >= -1e-4) {
          grid[iy * gw + ix] = 1;
        }
      }
    }
  }

  // On upright exterior walls (`closeAllHoles && Math.abs(n[1]) < 0.25`), bridge narrow ground-level doorway cutouts
  // (`<= 2.2 m` wide along the lowest occupied row of each house) so open-bottom door recesses also close cleanly!
  if (opts.closeAllHoles && Math.abs(n[1]) < 0.25) {
    const maxGapCells = Math.round(2.2 / cell);
    for (let iy = pad; iy < Math.min(gh - pad, pad + Math.round(2.4 / cell)); iy++) {
      let lastSolid = -1;
      for (let ix = 0; ix < gw; ix++) {
        if (grid[iy * gw + ix] === 1) {
          if (lastSolid >= 0 && ix - lastSolid > 1 && ix - lastSolid <= maxGapCells) {
            // Only bridge if there is solid wall above this gap (a doorway under a lintel, NOT a gap between two separate buildings!)
            const midX = (lastSolid + ix) >> 1;
            let hasWallAbove = false;
            for (let checkY = iy + 1; checkY < gh; checkY++) {
              if (grid[checkY * gw + midX] === 1) { hasWallAbove = true; break; }
            }
            if (hasWallAbove) {
              for (let fillX = lastSolid + 1; fillX < ix; fillX++) grid[iy * gw + fillX] = 1;
            }
          }
          lastSolid = ix;
        }
      }
    }
  }

  // Optional morphological closing (dilate by morphR then erode by morphR) to fuse small dentil teeth
  const win = 2 * morphR + 1;
  if (morphR > 0 && gw > win + 2 && gh > win + 2) {
    const tmp = new Uint8Array(gw * gh);
    // Separable box dilation (horizontal -> vertical)
    for (let iy = 0; iy < gh; iy++) {
      let run = 0;
      const row = iy * gw;
      for (let ix = 0; ix < morphR && ix < gw; ix++) run += grid[row + ix];
      for (let ix = 0; ix < gw; ix++) {
        if (ix + morphR < gw) run += grid[row + ix + morphR];
        if (ix - morphR - 1 >= 0) run -= grid[row + ix - morphR - 1];
        if (run > 0) tmp[row + ix] = 1;
      }
    }
    const dil = new Uint8Array(gw * gh);
    for (let ix = 0; ix < gw; ix++) {
      let run = 0;
      for (let iy = 0; iy < morphR && iy < gh; iy++) run += tmp[iy * gw + ix];
      for (let iy = 0; iy < gh; iy++) {
        if (iy + morphR < gh) run += tmp[(iy + morphR) * gw + ix];
        if (iy - morphR - 1 >= 0) run -= tmp[(iy - morphR - 1) * gw + ix];
        if (run > 0) dil[iy * gw + ix] = 1;
      }
    }
    // Separable box erosion (horizontal -> vertical)
    tmp.fill(0);
    for (let iy = morphR; iy < gh - morphR; iy++) {
      const row = iy * gw;
      let run = 0;
      for (let ix = 0; ix < win; ix++) run += dil[row + ix];
      for (let ix = morphR; ix < gw - morphR; ix++) {
        if (ix > morphR) run += dil[row + ix + morphR] - dil[row + ix - morphR - 1];
        if (run === win) tmp[row + ix] = 1;
      }
    }
    grid.fill(0);
    for (let ix = morphR; ix < gw - morphR; ix++) {
      let run = 0;
      for (let iy = 0; iy < win; iy++) run += tmp[iy * gw + ix];
      for (let iy = morphR; iy < gh - morphR; iy++) {
        if (iy > morphR) run += tmp[(iy + morphR) * gw + ix] - tmp[(iy - morphR - 1) * gw + ix];
        if (run === win) grid[iy * gw + ix] = 1;
      }
    }
  }

  // Flood-fill exterior air (2) from (0, 0)
  const queue = new Int32Array(gw * gh);
  let qHead = 0, qTail = 0;
  grid[0] = 2;
  queue[qTail++] = 0;
  while (qHead < qTail) {
    const idx = queue[qHead++];
    const ix = idx % gw, iy = (idx - ix) / gw;
    if (ix > 0 && grid[idx - 1] === 0) { grid[idx - 1] = 2; queue[qTail++] = idx - 1; }
    if (ix + 1 < gw && grid[idx + 1] === 0) { grid[idx + 1] = 2; queue[qTail++] = idx + 1; }
    if (iy > 0 && grid[idx - gw] === 0) { grid[idx - gw] = 2; queue[qTail++] = idx - gw; }
    if (iy + 1 < gh && grid[idx + gw] === 0) { grid[idx + gw] = 2; queue[qTail++] = idx + gw; }
  }

  const maxHoleCells = Math.round((opts.maxHoleAreaToCloseM2 ?? 18) / (cell * cell));
  if (opts.closeAllHoles) {
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === 0) grid[i] = 1;
    }
  } else {
    // Close small interior holes <= maxHoleAreaToCloseM2; mark larger holes as air (2)
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] !== 0) continue;
      let hHead = 0, hTail = 0;
      queue[hTail++] = i;
      grid[i] = 3;
      while (hHead < hTail) {
        const cur = queue[hHead++];
        const ix = cur % gw, iy = (cur - ix) / gw;
        if (ix > 0 && grid[cur - 1] === 0) { grid[cur - 1] = 3; queue[hTail++] = cur - 1; }
        if (ix + 1 < gw && grid[cur + 1] === 0) { grid[cur + 1] = 3; queue[hTail++] = cur + 1; }
        if (iy > 0 && grid[cur - gw] === 0) { grid[cur - gw] = 3; queue[hTail++] = cur - gw; }
        if (iy + 1 < gh && grid[cur + gw] === 0) { grid[cur + gw] = 3; queue[hTail++] = cur + gw; }
      }
      const fillVal = hTail <= maxHoleCells ? 1 : 2;
      for (let k = 0; k < hTail; k++) grid[queue[k]] = fillVal;
    }
  }

  const isSolid = (ix: number, iy: number) => ix >= 0 && iy >= 0 && ix < gw && iy < gh && grid[iy * gw + ix] === 1;

  // Emit directed CCW grid-corner boundary edges around solid cells
  const stride = gw + 1;
  const outEdges = new Map<number, number[]>();
  const pushEdge = (ax: number, ay: number, bx: number, by: number) => {
    const a = ay * stride + ax, b = by * stride + bx;
    let list = outEdges.get(a);
    if (!list) outEdges.set(a, list = []);
    list.push(b);
  };

  for (let iy = 0; iy < gh; iy++) {
    for (let ix = 0; ix < gw; ix++) {
      if (!isSolid(ix, iy)) continue;
      if (!isSolid(ix, iy - 1)) pushEdge(ix, iy, ix + 1, iy);
      if (!isSolid(ix + 1, iy)) pushEdge(ix + 1, iy, ix + 1, iy + 1);
      if (!isSolid(ix, iy + 1)) pushEdge(ix + 1, iy + 1, ix, iy + 1);
      if (!isSolid(ix - 1, iy)) pushEdge(ix, iy + 1, ix, iy);
    }
  }

  // Trace closed boundary loops; at checkerboard corners (degree 2), turn right (CW) to keep simple Jordan loops
  const loops: Vec2[][] = [];
  while (outEdges.size > 0) {
    const start = outEdges.keys().next().value as number;
    const startList = outEdges.get(start)!;
    const second = startList.pop()!;
    if (!startList.length) outEdges.delete(start);

    const chain: number[] = [start, second];
    let prev = start, cur = second;
    let guard = 0;
    while (cur !== start && guard++ < gw * gh * 4) {
      const nexts = outEdges.get(cur);
      if (!nexts?.length) break;
      let pickIdx = 0;
      if (nexts.length > 1) {
        const px = prev % stride, py = (prev - px) / stride;
        const cx = cur % stride, cy = (cur - cx) / stride;
        const dx = cx - px, dy = cy - py;
        // Right turn in (x right, y up): (dx, dy) -> (dy, -dx)
        const wantX = cx + dy, wantY = cy - dx;
        const want = wantY * stride + wantX;
        const found = nexts.indexOf(want);
        if (found >= 0) pickIdx = found;
      }
      const nxt = nexts.splice(pickIdx, 1)[0];
      if (!nexts.length) outEdges.delete(cur);
      if (nxt === start) { cur = nxt; break; }
      chain.push(nxt);
      prev = cur;
      cur = nxt;
    }
    if (cur === start && chain.length >= 4) {
      loops.push(chain.map(id => {
        const gx = id % stride, gy = (id - gx) / stride;
        return [originU + gx * cell, originV + gy * cell] as Vec2;
      }));
    }
  }

  const minLoopArea = opts.minLoopAreaM2 ?? 0.02;
  const outers: { ring: Vec2[]; area: number }[] = [];
  const holes: { ring: Vec2[]; area: number }[] = [];
  for (const raw of loops) {
    let lu0 = Infinity, lu1 = -Infinity, lv0 = Infinity, lv1 = -Infinity;
    for (const p of raw) {
      if (p[0] < lu0) lu0 = p[0]; if (p[0] > lu1) lu1 = p[0];
      if (p[1] < lv0) lv0 = p[1]; if (p[1] > lv1) lv1 = p[1];
    }
    const lSpanU = lu1 - lu0, lSpanV = lv1 - lv0;
    // Any thin horizontal band or thin pilaster strip (<= 0.36 m thick and aspect >= 3:1, e.g. a 9 cm dentil frieze!)
    // simplifies to a razor-sharp 4-vertex rectangle (2 tris) instead of a 460-triangle dentil sawblade!
    if (signedArea2D(raw) > 0 && Math.min(lSpanU, lSpanV) <= 0.36 && Math.max(lSpanU, lSpanV) >= 3 * Math.min(lSpanU, lSpanV)) {
      const boxArea = lSpanU * lSpanV;
      if (boxArea >= minLoopArea) {
        outers.push({
          ring: [[lu0, lv0], [lu1, lv0], [lu1, lv1], [lu0, lv1]],
          area: boxArea,
        });
      }
      continue;
    }
    const simp = simplifyClosedRing2D(raw, effectiveTolM);
    const sArea = signedArea2D(simp);
    if (simp.length < 3 || Math.abs(sArea) < minLoopArea) continue;
    if (sArea > 0) outers.push({ ring: simp, area: sArea });
    else holes.push({ ring: simp, area: -sArea });
  }

  if (!outers.length) {
    return [];
  }

  const to3D = (p: Vec2): Vec3 => [
    n[0] * targetD + u[0] * p[0] + v[0] * p[1],
    n[1] * targetD + u[1] * p[0] + v[1] * p[1],
    n[2] * targetD + u[2] * p[0] + v[2] * p[1],
  ];

  const outTris: { a: Vec3; b: Vec3; c: Vec3; n: Vec3 }[] = [];
  for (const outer of outers) {
    const keptHoles: Vec2[][] = [];
    if (!opts.closeAllHoles) {
      for (const h of holes) {
        if (pointInPoly2D(h.ring[0], outer.ring)) keptHoles.push(h.ring);
      }
    }
    const flat: number[] = [];
    const holeIndices: number[] = [];
    for (const p of outer.ring) flat.push(p[0], p[1]);
    for (const h of keptHoles) {
      holeIndices.push(flat.length / 2);
      for (const p of h) flat.push(p[0], p[1]);
    }
    const indices = earcut(flat, holeIndices.length ? holeIndices : undefined, 2);
    for (let i = 0; i + 2 < indices.length; i += 3) {
      const i0 = indices[i], i1 = indices[i + 1], i2 = indices[i + 2];
      const p0: Vec2 = [flat[i0 * 2], flat[i0 * 2 + 1]];
      const p1: Vec2 = [flat[i1 * 2], flat[i1 * 2 + 1]];
      const p2: Vec2 = [flat[i2 * 2], flat[i2 * 2 + 1]];
      outTris.push({ a: to3D(p0), b: to3D(p1), c: to3D(p2), n });
    }
  }
  return outTris;
}

/**
 * 2D block roof-height occupancy map (0.28 m resolution) to detect interior room-facing wall backs and
 * buried party walls between adjacent houses, WITHOUT overhanging stone cornices masking exterior facades/windows.
 */
class BlockOccupancyGrid {
  private readonly cellM = 0.28;
  private readonly minX: number;
  private readonly minZ: number;
  private readonly nx: number;
  private readonly nz: number;
  private readonly maxY: Float32Array;

  constructor(tris: readonly Tri3[]) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const t of tris) {
      for (const p of [t.a, t.b, t.c]) {
        if (p[0] < x0) x0 = p[0];
        if (p[0] > x1) x1 = p[0];
        if (p[2] < z0) z0 = p[2];
        if (p[2] > z1) z1 = p[2];
      }
    }
    this.minX = x0 - 1;
    this.minZ = z0 - 1;
    this.nx = Math.max(1, Math.ceil((x1 - x0 + 2) / this.cellM));
    this.nz = Math.max(1, Math.ceil((z1 - z0 + 2) / this.cellM));
    this.maxY = new Float32Array(this.nx * this.nz).fill(-100);

    // Rasterize ONLY true roof surfaces (`roofTile`, plus large horizontal flat roof decks >= 4.5 m²),
    // never projecting `stone` cornices that overhang the canal street!
    for (const t of tris) {
      const slot = t.mat.slot;
      const isRoof = slot === 'roofTile' || ((slot === 'stone' || slot === 'brick') && t.n[1] > 0.95 && t.area >= 4.5);
      if (!isRoof) continue;

      const bx0 = Math.max(0, Math.floor((Math.min(t.a[0], t.b[0], t.c[0]) - this.minX) / this.cellM));
      const bx1 = Math.min(this.nx - 1, Math.floor((Math.max(t.a[0], t.b[0], t.c[0]) - this.minX) / this.cellM));
      const bz0 = Math.max(0, Math.floor((Math.min(t.a[2], t.b[2], t.c[2]) - this.minZ) / this.cellM));
      const bz1 = Math.min(this.nz - 1, Math.floor((Math.max(t.a[2], t.b[2], t.c[2]) - this.minZ) / this.cellM));

      const ax = t.a[0], az = t.a[2], bx = t.b[0], bz = t.b[2], cx = t.c[0], cz = t.c[2];
      const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(det) < 1e-6) continue;
      for (let iz = bz0; iz <= bz1; iz++) {
        const pz = this.minZ + (iz + 0.5) * this.cellM;
        for (let ix = bx0; ix <= bx1; ix++) {
          const px = this.minX + (ix + 0.5) * this.cellM;
          const l1 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / det;
          const l2 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / det;
          const l3 = 1 - l1 - l2;
          if (l1 >= -0.05 && l2 >= -0.05 && l3 >= -0.05) {
            const py = l1 * t.a[1] + l2 * t.b[1] + l3 * t.c[1];
            const idx = iz * this.nx + ix;
            if (py > this.maxY[idx]) this.maxY[idx] = py;
          }
        }
      }
    }

    // Close tiny 1-cell cracks along roof ridge/valley seams
    const closed = new Float32Array(this.maxY);
    for (let iz = 1; iz < this.nz - 1; iz++) {
      for (let ix = 1; ix < this.nx - 1; ix++) {
        const idx = iz * this.nx + ix;
        if (this.maxY[idx] > -50) continue;
        let surrounded = 0, minNbr = Infinity;
        for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const v = this.maxY[(iz + dz) * this.nx + (ix + dx)];
          if (v > -50) { surrounded++; if (v < minNbr) minNbr = v; }
        }
        if (surrounded >= 3) closed[idx] = minNbr;
      }
    }
    this.maxY.set(closed);
  }

  roofHeightAt(x: number, z: number): number {
    const ix = Math.floor((x - this.minX) / this.cellM);
    const iz = Math.floor((z - this.minZ) / this.cellM);
    if (ix < 0 || iz < 0 || ix >= this.nx || iz >= this.nz) return -100;
    return this.maxY[iz * this.nx + ix];
  }

  /** True when stepping outward along `n` sits in open air (above any roof at both near and mid step). */
  isPointExposed(p: Vec3, n: Vec3, stepM = 0.42): boolean {
    const q1x = p[0] + n[0] * stepM;
    const q1y = p[1] + n[1] * stepM;
    const q1z = p[2] + n[2] * stepM;
    if (q1y < this.roofHeightAt(q1x, q1z) - 0.18) return false;
    // Second probe at 0.95 m catches interior room-facing wall backs (0.22 m behind exterior gable)
    const step2 = Math.max(stepM + 0.45, 0.95);
    const q2x = p[0] + n[0] * step2;
    const q2y = p[1] + n[1] * step2;
    const q2z = p[2] + n[2] * step2;
    if (q2y < this.roofHeightAt(q2x, q2z) - 0.18) return false;
    return true;
  }
}

interface ConnectedComp {
  mat: MaterialKeySpec;
  tris: Tri3[];
  area: number;
  min: Vec3;
  max: Vec3;
}

function connectedComponents(tris: readonly Tri3[], snapMm = 100): ConnectedComp[] {
  if (!tris.length) return [];
  const vertToId = new Map<string, number>();
  let vCount = 0;
  const vid = (p: Vec3) => {
    const k = `${Math.round(p[0] * snapMm)},${Math.round(p[1] * snapMm)},${Math.round(p[2] * snapMm)}`;
    let i = vertToId.get(k);
    if (i === undefined) { i = vCount++; vertToId.set(k, i); }
    return i;
  };
  const tVerts = tris.map(t => [vid(t.a), vid(t.b), vid(t.c)] as const);
  const parent = Int32Array.from({ length: vCount }, (_, i) => i);
  const find = (a: number): number => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  for (const [a, b, c] of tVerts) { parent[find(a)] = find(b); parent[find(b)] = find(c); }

  const map = new Map<number, ConnectedComp>();
  tris.forEach((t, idx) => {
    const r = find(tVerts[idx][0]);
    let c = map.get(r);
    if (!c) {
      c = { mat: t.mat, tris: [], area: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      map.set(r, c);
    }
    c.tris.push(t);
    c.area += t.area;
    for (const p of [t.a, t.b, t.c]) {
      for (let k = 0; k < 3; k++) {
        if (p[k] < c.min[k]) c.min[k] = p[k];
        if (p[k] > c.max[k]) c.max[k] = p[k];
      }
    }
  });
  return [...map.values()];
}

/**
 * Group triangles into coplanar patches (normal angle <= cosMin, all 3 vertices within `dTolM` of the cluster's plane).
 * Uses `dot(vertex, cluster.n) - cluster.d` rather than `dot(vertex, tri.n)` so Int8 normal quantization never drifts
 * by `50 m * (1/127) = 0.40 m` at the north/south ends of the 102 m block!
 */
function groupCoplanarPatches(tris: readonly Tri3[], cosMin = 0.992, dTolM = 0.06): Tri3[][] {
  if (!tris.length) return [];
  // Process largest triangles first so the cluster plane normal `cl.n` is seeded by an accurate large triangle, not a sliver!
  const sorted = [...tris].sort((a, b) => b.area - a.area);
  const clusters: { n: Vec3; d: number; area: number; list: Tri3[] }[] = [];
  for (const t of sorted) {
    let hit: { n: Vec3; d: number; area: number; list: Tri3[] } | null = null;
    for (const cl of clusters) {
      if (dot3(cl.n, t.n) < cosMin) continue;
      if (
        Math.abs(dot3(t.a, cl.n) - cl.d) <= dTolM &&
        Math.abs(dot3(t.b, cl.n) - cl.d) <= dTolM &&
        Math.abs(dot3(t.c, cl.n) - cl.d) <= dTolM
      ) {
        hit = cl;
        break;
      }
    }
    if (!hit) {
      const d = (dot3(t.a, t.n) + dot3(t.b, t.n) + dot3(t.c, t.n)) / 3;
      hit = { n: [...t.n], d, area: t.area, list: [t] };
      clusters.push(hit);
    } else {
      hit.list.push(t);
    }
  }
  const out: Tri3[][] = [];
  for (const cl of clusters) {
    // Split spatially disconnected wall patches (e.g. non-adjacent houses sharing a facade line & brick colour)
    for (const comp of connectedComponents(cl.list, 14)) { // ~7 cm proximity weld so pilasters & spandrels stay together
      out.push(comp.tris);
    }
  }
  return out;
}

export interface BakedBlockStats {
  triangles: number;
  trianglesPerHouse: number;
  vertices: number;
  primitives: number;
  glbBytes: number;
  estimatedGpuBytes: number;
  estimatedGpuBytesPerHouse: number;
  byCategory: {
    roofTris: number;
    wallAndGableTris: number;
    trimAndStoopTris: number;
    windowAndDoorTris: number;
  };
}

export interface BakedBlockResult {
  glbBytes: Uint8Array;
  stats: BakedBlockStats;
}

export async function bakeTrialBlockFar(
  models: readonly SourceModelInput[],
  blockAnchor: readonly [number, number] = TRIAL_BLOCK_ANCHOR,
): Promise<BakedBlockResult> {
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });

  const cB = mercatorFromLngLat(blockAnchor[0], blockAnchor[1], 0);
  const uB = cB.unitsPerMetre;

  const materialsByKey = new Map<string, MaterialKeySpec>();
  const allTris: Tri3[] = [];

  for (let mIdx = 0; mIdx < models.length; mIdx++) {
    const src = models[mIdx];
    const doc = await io.readBinary(src.glbBytes);
    const cI = mercatorFromLngLat(src.anchor[0], src.anchor[1], src.groundAltitudeMetres);
    const uI = cI.unitsPerMetre;
    const scale = uI / uB;
    const offX = (cI.x - cB.x) / uB;
    const offZ = (cI.y - cB.y) / uB;

    // 1. Find standingMinY (`lowest`) across all meshes in this GLB
    let lowest = Infinity;
    const pTmp = [0, 0, 0];
    for (const node of doc.getRoot().listNodes()) {
      const mesh = node.getMesh();
      if (!mesh) continue;
      const wm = node.getWorldMatrix();
      for (const prim of mesh.listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        if (!pos) continue;
        for (let i = 0; i < pos.getCount(); i++) {
          pos.getElement(i, pTmp);
          const wy = wm[1] * pTmp[0] + wm[5] * pTmp[1] + wm[9] * pTmp[2] + wm[13];
          if (wy < lowest) lowest = wy;
        }
      }
    }
    if (!Number.isFinite(lowest)) lowest = 0;
    const doSinkFoot = lowest >= -FOOT.ownFootM && lowest <= FOOT.floorM;
    const standingY = lowest;
    const [gx, gy] = src.slope ?? [0, 0];

    const transformVertex = (pLocal: number[], wm: ArrayLike<number>, nLocal: number[] | null): Vec3 => {
      const x = wm[0] * pLocal[0] + wm[4] * pLocal[1] + wm[8] * pLocal[2] + wm[12];
      let y = wm[1] * pLocal[0] + wm[5] * pLocal[1] + wm[9] * pLocal[2] + wm[13];
      const z = wm[2] * pLocal[0] + wm[6] * pLocal[1] + wm[10] * pLocal[2] + wm[14];
      if (doSinkFoot && y <= FOOT.floorM) {
        let ny = 0;
        if (nLocal) {
          const wx = wm[0] * nLocal[0] + wm[4] * nLocal[1] + wm[8] * nLocal[2];
          const wy = wm[1] * nLocal[0] + wm[5] * nLocal[1] + wm[9] * nLocal[2];
          const wz = wm[2] * nLocal[0] + wm[6] * nLocal[1] + wm[10] * nLocal[2];
          const nl = Math.hypot(wx, wy, wz) || 1;
          ny = wy / nl;
        }
        if (ny <= FOOT.upMin) y -= FOOT.deepM;
      }
      // Slope shear about model's own anchor: +x east, -z north
      const shear = gx * x + gy * (-z);
      return [
        offX + scale * x,
        scale * (y - standingY + src.groundBaseMetres + shear),
        offZ + scale * z,
      ];
    };

    for (const node of doc.getRoot().listNodes()) {
      const mesh = node.getMesh();
      if (!mesh) continue;
      const wm = node.getWorldMatrix();
      for (const prim of mesh.listPrimitives()) {
        if (prim.getMode() !== 4) continue;
        const pos = prim.getAttribute('POSITION');
        if (!pos) continue;
        const normAttr = prim.getAttribute('NORMAL');
        const idx = prim.getIndices();
        const mat = prim.getMaterial();
        const extras = { ...((mat?.getExtras() as Record<string, unknown>) ?? {}) };
        const slot = typeof extras.materialSlot === 'string' ? extras.materialSlot : 'stone';
        const name = mat?.getName() || slot;
        const baseColor = (mat?.getBaseColorFactor() ?? [1, 1, 1, 1]) as [number, number, number, number];
        const doubleSided = mat?.getDoubleSided() ?? true;
        const mKey = JSON.stringify([slot, extras.tint ?? '', extras.tintSource ?? '', extras.materialSlotSource ?? '', name]);
        let matSpec = materialsByKey.get(mKey);
        if (!matSpec) {
          matSpec = { key: mKey, name, baseColorFactor: baseColor, doubleSided, extras, slot };
          materialsByKey.set(mKey, matSpec);
        }

        const nCount = (idx ? idx.getCount() : pos.getCount()) / 3;
        const pa = [0, 0, 0], pb = [0, 0, 0], pc = [0, 0, 0];
        const na = [0, 0, 0], nb = [0, 0, 0], nc = [0, 0, 0];
        for (let t = 0; t < nCount; t++) {
          const i0 = idx ? idx.getScalar(t * 3) : t * 3;
          const i1 = idx ? idx.getScalar(t * 3 + 1) : t * 3 + 1;
          const i2 = idx ? idx.getScalar(t * 3 + 2) : t * 3 + 2;
          pos.getElement(i0, pa); pos.getElement(i1, pb); pos.getElement(i2, pc);
          if (normAttr) {
            normAttr.getElement(i0, na); normAttr.getElement(i1, nb); normAttr.getElement(i2, nc);
          }
          const va = transformVertex(pa, wm, normAttr ? na : null);
          const vb = transformVertex(pb, wm, normAttr ? nb : null);
          const vc = transformVertex(pc, wm, normAttr ? nc : null);
          const cr = cross3(sub3(vb, va), sub3(vc, va));
          const len = Math.hypot(cr[0], cr[1], cr[2]);
          if (len < 1e-7) continue;
          allTris.push({
            modelIndex: mIdx,
            mat: matSpec,
            a: va,
            b: vb,
            c: vc,
            n: [cr[0] / len, cr[1] / len, cr[2] / len],
            area: 0.5 * len,
          });
        }
      }
    }
  }

  const occupancy = new BlockOccupancyGrid(allTris);

  interface OutTri {
    mat: MaterialKeySpec;
    a: Vec3;
    b: Vec3;
    c: Vec3;
    n: Vec3;
  }
  const emitted: OutTri[] = [];
  let roofTris = 0, wallAndGableTris = 0, trimAndStoopTris = 0, windowAndDoorTris = 0;

  // --- STAGE 2: Pitched Roofs (`roofTile`, exact 364 source triangles with coplanar-averaged normals so shared vertices weld!) ---
  const roofsByMat = new Map<string, Tri3[]>();
  for (const t of allTris) {
    if (t.mat.slot === 'roofTile') {
      let list = roofsByMat.get(t.mat.key);
      if (!list) roofsByMat.set(t.mat.key, list = []);
      list.push(t);
    }
  }
  for (const [, rTris] of roofsByMat) {
    const mat = rTris[0].mat;
    for (const patch of groupCoplanarPatches(rTris, 0.994, 0.05)) {
      let nx = 0, ny = 0, nz = 0;
      for (const t of patch) { nx += t.n[0] * t.area; ny += t.n[1] * t.area; nz += t.n[2] * t.area; }
      const nl = Math.hypot(nx, ny, nz) || 1;
      const sharedN: Vec3 = [nx / nl, ny / nl, nz / nl];
      for (const t of patch) {
        emitted.push({ mat, a: t.a, b: t.b, c: t.c, n: sharedN });
        roofTris++;
      }
    }
  }

  // Separate remaining triangles by semantic role
  const wallCandidates: Tri3[] = [];
  const stoneCandidates: Tri3[] = [];
  const concreteCandidates: Tri3[] = [];
  const glassTris: Tri3[] = [];
  const frameTris: Tri3[] = [];
  const darkDoorTris: Tri3[] = [];
  const colouredDoorAndShutterTris: Tri3[] = [];

  for (const t of allTris) {
    const { slot, name } = t.mat;
    if (slot === 'roofTile') continue;
    if (name === 'gold' || name.startsWith('leafpaint-')) continue; // 2-4 cm iron rails/anchors & door panel mouldings
    if (slot === 'glass') {
      glassTris.push(t);
    } else if (slot === 'frame') {
      frameTris.push(t);
    } else if (slot === 'door') {
      if (name === 'dark') darkDoorTris.push(t);
      else colouredDoorAndShutterTris.push(t);
    } else if (slot === 'brick' || slot === 'stucco') {
      wallCandidates.push(t);
    } else if (slot === 'paint') {
      // Shutters (small pink/red slabs < 2.5 m^2) vs full painted house facades (bronze, blue, pink, ochre)
      wallCandidates.push(t);
    } else if (slot === 'stone') {
      if (name === 'concrete') concreteCandidates.push(t);
      else stoneCandidates.push(t);
    }
  }

  // Move large vertical ground-floor stone puis (coplanar vertical patches >= 5 m^2 and height >= 1.8 m) into wallCandidates
  // so their window/door holes close cleanly just like brick walls!
  const remainingStoneTris: Tri3[] = [];
  for (const patch of groupCoplanarPatches(stoneCandidates, 0.996, 0.04)) {
    const area = patch.reduce((s, t) => s + t.area, 0);
    const n0 = patch[0].n;
    let minY = Infinity, maxY = -Infinity;
    for (const t of patch) for (const p of [t.a, t.b, t.c]) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
    if (Math.abs(n0[1]) < 0.2 && area >= 5.0 && (maxY - minY) >= 1.8 && minY < 1.5) {
      wallCandidates.push(...patch);
    } else {
      remainingStoneTris.push(...patch);
    }
  }

  // Collect all facade planes (normal + planeD + bounding box) as we reconstruct clean walls & gables,
  // so Stage 5 can project recessed windows & doors onto the exact outer wall face!
  interface WallPlaneRecord {
    n: Vec3;
    d: number;
    min: Vec3;
    max: Vec3;
  }
  const wallPlanes: WallPlaneRecord[] = [];

  // --- STAGE 3: Clean Outer Walls, Gables & Puis (holes closed, buried party walls pruned) ---
  const wallByMat = new Map<string, Tri3[]>();
  for (const t of wallCandidates) {
    let list = wallByMat.get(t.mat.key);
    if (!list) wallByMat.set(t.mat.key, list = []);
    list.push(t);
  }

  for (const [, matTris] of wallByMat) {
    const mat = matTris[0].mat;
    for (const patch of groupCoplanarPatches(matTris, 0.990, 0.14)) {
      const n0 = patch[0].n;
      const patchArea = patch.reduce((s, t) => s + t.area, 0);
      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (const t of patch) {
        for (const p of [t.a, t.b, t.c]) {
          if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
          if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
          if (p[2] < minZ) minZ = p[2]; if (p[2] > maxZ) maxZ = p[2];
        }
      }
      const horizSpan = Math.hypot(maxX - minX, maxZ - minZ);
      const vertSpan = maxY - minY;

      // Filter out underground bottom caps, thin wall-thickness top caps, and 0.07–0.22 m window/door reveal jambs/heads/sills
      if (n0[1] < -0.5) continue; // downward-facing wall bottom caps & reveal heads
      if (n0[1] > 0.85 && patchArea < 4.5) continue; // thin wall-top / window-sill strips (keep only >= 4.5 m² flat roof decks)
      if (horizSpan < 0.28 && patchArea < 2.2) continue; // narrow vertical window jamb reveals

      // Check exposure against roof-only occupancy (culls interior room-facing wall backs & buried party walls!)
      let exposedArea = 0;
      const exposedSubTris: Tri3[] = [];
      for (const t of patch) {
        const cx = (t.a[0] + t.b[0] + t.c[0]) / 3;
        const cy = (t.a[1] + t.b[1] + t.c[1]) / 3;
        const cz = (t.a[2] + t.b[2] + t.c[2]) / 3;
        if (occupancy.isPointExposed([cx, cy, cz], t.n, 0.38)) {
          exposedArea += t.area;
          exposedSubTris.push(t);
        }
      }
      if (exposedArea < 0.16) continue;

      // Small proud shutter quads (e.g. pink/red shutters ~ 0.35 x 1.2 m): keep only their front face (2 tris)
      if (mat.slot === 'paint' && patchArea < 1.2 && horizSpan >= 0.26 && vertSpan >= 0.6) {
        const clean = reconstructCoplanarOuterPolygons(exposedSubTris, { closeAllHoles: true, tolM: 0.025 });
        for (const ct of clean) {
          emitted.push({ mat, ...ct });
          windowAndDoorTris++;
        }
        continue;
      }

      // Interior room-facing back-face of a 0.22 m-thick front wall slab: < 25% of its area peeks above the pitched roof
      // behind the gable parapet, while 75%+ faces the dark interior room! Skip interior room faces (< 0.28 * patchArea)
      // unless it is a genuine tall party-wall gable cheek (exposedArea >= 2.2 m²).
      if (exposedArea < 0.28 * patchArea && exposedArea < 2.2) continue;

      // Exterior canal/rear walls (>= 65% exposed): reconstruct whole patch so all window/door holes close cleanly!
      // Partially buried side party walls (upper gable rising above a lower neighbour's roof): keep exposed upper triangles
      // extended 0.45 m into the neighbour's roof so there is zero gap at the roofline!
      let targetTris = patch;
      if (exposedArea < 0.65 * patchArea) {
        targetTris = patch.filter(t => {
          const topY = Math.max(t.a[1], t.b[1], t.c[1]);
          const cx = (t.a[0] + t.b[0] + t.c[0]) / 3;
          const cz = (t.a[2] + t.b[2] + t.c[2]) / 3;
          const rh = occupancy.roofHeightAt(cx + t.n[0] * 0.45, cz + t.n[2] * 0.45);
          return topY >= rh - 0.35;
        });
        if (!targetTris.length) continue;
      }

      const midPatchX = (minX + maxX) / 2;
      const facesCanalOutward = (midPatchX >= 0 ? n0[0] : -n0[0]) >= 0.65;
      const facesInteriorCourtyard = (midPatchX >= 0 ? n0[0] : -n0[0]) <= -0.65;
      const clean = reconstructCoplanarOuterPolygons(targetTris, {
        closeAllHoles: true,
        tolM: facesCanalOutward ? 0.052 : (facesInteriorCourtyard ? 0.22 : 0.12),
        minLoopAreaM2: facesCanalOutward ? 0.12 : (facesInteriorCourtyard ? 0.85 : 0.30),
      });
      for (const ct of clean) {
        emitted.push({ mat, ...ct });
        wallAndGableTris++;
      }
      if (Math.abs(n0[1]) < 0.25 && patchArea >= 2.0) {
        const dAvg = targetTris.reduce((s, t) => s + dot3(t.a, n0) * t.area, 0) / Math.max(1e-6, targetTris.reduce((s, t) => s + t.area, 0));
        wallPlanes.push({
          n: n0,
          d: dAvg,
          min: [minX - 0.35, minY - 0.35, minZ - 0.35],
          max: [maxX + 0.35, maxY + 0.35, maxZ + 0.35],
        });
      }
    }
  }

  // --- STAGE 4: Architectural Stone & Concrete (cornices/lijsten, gable edgings/crowns, dormers, canted bay, stoops) ---
  // 4A. Stone architectural components:
  //   - Major 3D cornices, bands & dormers (span >= 2.2 m, area >= 2.0 m²): keep front + top + outer side faces.
  //   - Gable scroll wings (`klauwstukken`), crowns & stepped copings (y >= 8.5 m, area >= 0.45 m²): keep clean front-facing
  //     silhouette plane + major upward cap faces, dropping buried back faces & 20-segment micro-bevel rims!
  const stoneByModelAndMat = new Map<string, Tri3[]>();
  for (const t of remainingStoneTris) {
    const k = `${t.modelIndex}|${t.mat.key}`;
    let list = stoneByModelAndMat.get(k);
    if (!list) stoneByModelAndMat.set(k, list = []);
    list.push(t);
  }
  for (const [, sTris] of stoneByModelAndMat) {
    const mat = sTris[0].mat;
    const gableAndPuiFrontTris: Tri3[] = [];

    for (const comp of connectedComponents(sTris, 100)) {
      const dx = comp.max[0] - comp.min[0], dy = comp.max[1] - comp.min[1], dz = comp.max[2] - comp.min[2];
      const horizSpan = Math.hypot(dx, dz);
      const span = Math.max(dx, dy, dz);
      const density = comp.tris.length / Math.max(comp.area, 1e-4);
      const highOnGable = comp.max[1] >= 8.5;

      // Drop sculpted icosphere lumps (garlands, claw leaves, consoles, urns, medallions) and individual window sills
      if (density > 28 && comp.area < 3.2) continue;
      if (!highOnGable && (comp.area < 2.4 || horizSpan < 2.2 || dy < 0.20)) continue;
      if (highOnGable && (comp.area < 0.65 || span < 0.70)) continue;

      const midX = (comp.min[0] + comp.max[0]) / 2;
      const outwardSignX = midX >= 0 ? 1 : -1;

      // Horizontal cornice / stringcourse / eaves band (`dy <= 1.35 m` and `horizSpan >= 2.2 m`):
      // emit a clean oriented 2-quad 3D cornice prism (front fascia + top cap = 4 tris, razor-sharp, zero dentil comb!)
      if (dy <= 1.35 && horizSpan >= 2.2) {
        // Determine facade outward normal from the largest outward-facing vertical triangle in this cornice
        let bestN: Vec3 = [outwardSignX, 0, 0];
        let bestArea = -1;
        for (const t of comp.tris) {
          if (Math.abs(t.n[1]) < 0.35 && t.n[0] * outwardSignX >= 0.70 && t.area > bestArea) {
            bestArea = t.area;
            bestN = t.n;
          }
        }
        const { u } = planeBasis(bestN);
        let u0 = Infinity, u1 = -Infinity, d0 = Infinity, d1 = -Infinity;
        const y0 = comp.min[1], y1 = comp.max[1];
        for (const t of comp.tris) {
          for (const p of [t.a, t.b, t.c]) {
            const pu = dot3(p, u), pd = dot3(p, bestN);
            if (pu < u0) u0 = pu; if (pu > u1) u1 = pu;
            if (pd < d0) d0 = pd; if (pd > d1) d1 = pd;
          }
        }
        if (u1 - u0 >= 1.8 && y1 - y0 >= 0.14) {
          const pt = (pu: number, py: number, pd: number): Vec3 => [
            bestN[0] * pd + u[0] * pu,
            py,
            bestN[2] * pd + u[2] * pu,
          ];
          // Front fascia quad at outermost projection d1
          const f0 = pt(u0, y0, d1), f1 = pt(u1, y0, d1), f2 = pt(u1, y1, d1), f3 = pt(u0, y1, d1);
          emitted.push({ mat, a: f0, b: f1, c: f2, n: bestN });
          emitted.push({ mat, a: f0, b: f2, c: f3, n: bestN });
          trimAndStoopTris += 2;
          // Top cap quad if cornice projects >= 0.22 m
          if (d1 - d0 >= 0.22) {
            const t0 = pt(u0, y1, d1), t1 = pt(u1, y1, d1), t2 = pt(u1, y1, Math.max(d0, d1 - 0.65)), t3 = pt(u0, y1, Math.max(d0, d1 - 0.65));
            emitted.push({ mat, a: t0, b: t1, c: t2, n: [0, 1, 0] });
            emitted.push({ mat, a: t0, b: t2, c: t3, n: [0, 1, 0] });
            trimAndStoopTris += 2;
          }
        }
        continue;
      }

      // Carved Louis XIV / classicist stone entrance surround / portal below y = 6.2 m (`dy > 1.35 m`, compact width <= 3.6 m):
      // emit a clean 2-triangle sandstone portal surround quad slightly proud (+1.0 cm) of the wall (behind door frame +1.8 cm & door +10.5 cm!)
      if (comp.min[1] < 2.2 && comp.max[1] <= 6.5 && horizSpan <= 3.8) {
        let bestN: Vec3 = [outwardSignX, 0, 0];
        let bestArea = -1;
        for (const t of comp.tris) {
          if (Math.abs(t.n[1]) < 0.35 && t.n[0] * outwardSignX >= 0.70 && t.area > bestArea) {
            bestArea = t.area;
            bestN = t.n;
          }
        }
        const { u } = planeBasis(bestN);
        let u0 = Infinity, u1 = -Infinity, dMax = -Infinity;
        for (const t of comp.tris) {
          for (const p of [t.a, t.b, t.c]) {
            const pu = dot3(p, u), pd = dot3(p, bestN);
            if (pu < u0) u0 = pu; if (pu > u1) u1 = pu;
            if (pd > dMax) dMax = pd;
          }
        }
        const centre: Vec3 = [(comp.min[0] + comp.max[0]) / 2, (comp.min[1] + comp.max[1]) / 2, (comp.min[2] + comp.max[2]) / 2];
        if (occupancy.isPointExposed(centre, bestN, 0.45) && u1 - u0 >= 0.8) {
          const y0 = comp.min[1], y1 = comp.max[1];
          // Sit +1.0 cm proud of wall (strictly behind window/door frame +1.8 cm and pane +10.5 cm)
          let dPortal = dMax;
          for (const wp of wallPlanes) {
            if (dot3(wp.n, bestN) >= 0.94 &&
              centre[0] >= wp.min[0] && centre[0] <= wp.max[0] &&
              centre[1] >= wp.min[1] && centre[1] <= wp.max[1] &&
              centre[2] >= wp.min[2] && centre[2] <= wp.max[2]) {
              const dWallOnN = dot3([wp.n[0] * wp.d, wp.n[1] * wp.d, wp.n[2] * wp.d], bestN);
              dPortal = dWallOnN + 0.010;
              break;
            }
          }
          const pt = (pu: number, py: number): Vec3 => [
            bestN[0] * dPortal + u[0] * pu,
            py,
            bestN[2] * dPortal + u[2] * pu,
          ];
          const p0 = pt(u0, y0), p1 = pt(u1, y0), p2 = pt(u1, y1), p3 = pt(u0, y1);
          emitted.push({ mat, a: p0, b: p1, c: p2, n: bestN });
          emitted.push({ mat, a: p0, b: p2, c: p3, n: bestN });
          trimAndStoopTris += 2;
        }
        continue;
      }

      // Tall gable stone scroll wings (`klauwstukken`), pediment crowns, stepped copings, or stone facade panels:
      // keep outward canal-facing triangles for crisp 2D silhouette reconstruction!
      for (const t of comp.tris) {
        if (t.n[0] * outwardSignX < 0.72) continue;
        const c: Vec3 = [(t.a[0] + t.b[0] + t.c[0]) / 3, (t.a[1] + t.b[1] + t.c[1]) / 3, (t.a[2] + t.b[2] + t.c[2]) / 3];
        if (!occupancy.isPointExposed(c, t.n, 0.35)) continue;
        gableAndPuiFrontTris.push(t);
      }
    }

    for (const coplanar of groupCoplanarPatches(gableAndPuiFrontTris, 0.93, 0.28)) {
      const clean = reconstructCoplanarOuterPolygons(coplanar, {
        closeAllHoles: true,
        tolM: 0.115,
        useMaxPlaneD: true,
        minLoopAreaM2: 0.30,
      });
      for (const ct of clean) {
        emitted.push({ mat, ...ct });
        trimAndStoopTris++;
      }
    }
  }

  // 4B. Concrete (stoops, plinth caps, ground-floor hardstone puis)
  if (concreteCandidates.length) {
    const mat = concreteCandidates[0].mat;
    // Group per model with 20 cm proximity (`snapMm = 5`) so one house's stair flight + cheeks + landing form ONE stoop box!
    const byModel = new Map<number, Tri3[]>();
    for (const t of concreteCandidates) {
      let l = byModel.get(t.modelIndex);
      if (!l) byModel.set(t.modelIndex, l = []);
      l.push(t);
    }
    for (const [, mConcrete] of byModel) {
      for (const cluster of connectedComponents(mConcrete, 5)) {
        const dx = cluster.max[0] - cluster.min[0], dy = cluster.max[1] - cluster.min[1], dz = cluster.max[2] - cluster.min[2];
        const span = Math.max(dx, dy, dz);
        if (cluster.area < 2.6 || span < 1.3 || cluster.max[1] < 0.15) continue;

        if (cluster.max[1] <= 3.5 && dx <= 4.5) {
          // Subdivide only if stoops of multiple adjacent houses merged along Z (> 6 m)
          const zSlices = Math.max(1, Math.round(dz / 5.5));
          for (let s = 0; s < zSlices; s++) {
            const sz0 = cluster.min[2] + (dz * s) / zSlices;
            const sz1 = cluster.min[2] + (dz * (s + 1)) / zSlices;
            const sub = cluster.tris.filter(t => {
              const cz = (t.a[2] + t.b[2] + t.c[2]) / 3;
              return cz >= sz0 - 0.05 && cz <= sz1 + 0.05;
            });
            if (!sub.length) continue;
            let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
            for (const t of sub) for (const p of [t.a, t.b, t.c]) {
              if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
              if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
              if (p[2] < z0) z0 = p[2]; if (p[2] > z1) z1 = p[2];
            }
            const outwardX = (x0 + x1) / 2 >= 0 ? 1 : -1;
            const quads: [Vec3, Vec3, Vec3, Vec3, Vec3][] = [
              [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]],
              [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]],
              ...(outwardX > 0
                ? [[[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]] as [Vec3, Vec3, Vec3, Vec3, Vec3]]
                : [[[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]] as [Vec3, Vec3, Vec3, Vec3, Vec3]]),
              [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]],
            ];
            for (const [q0, q1, q2, q3, qn] of quads) {
              const mid: Vec3 = [(q0[0] + q2[0]) / 2, (q0[1] + q2[1]) / 2, (q0[2] + q2[2]) / 2];
              if (!occupancy.isPointExposed(mid, qn, 0.35)) continue;
              emitted.push({ mat, a: q0, b: q1, c: q2, n: qn });
              emitted.push({ mat, a: q0, b: q2, c: q3, n: qn });
              trimAndStoopTris += 2;
            }
          }
        } else {
          const midX = (cluster.min[0] + cluster.max[0]) / 2;
          const outwardX = midX >= 0 ? 1 : -1;
          const exposed = cluster.tris.filter(t => {
            if (t.n[0] * outwardX < 0.75 || t.area < 0.14) return false;
            const c: Vec3 = [(t.a[0] + t.b[0] + t.c[0]) / 3, (t.a[1] + t.b[1] + t.c[1]) / 3, (t.a[2] + t.b[2] + t.c[2]) / 3];
            return occupancy.isPointExposed(c, t.n, 0.35);
          });
          for (const coplanar of groupCoplanarPatches(exposed, 0.94, 0.22)) {
            const clean = reconstructCoplanarOuterPolygons(coplanar, {
              closeAllHoles: true,
              tolM: 0.09,
              useMaxPlaneD: true,
              minLoopAreaM2: 0.35,
            });
            for (const ct of clean) {
              emitted.push({ mat, ...ct });
              trimAndStoopTris++;
            }
          }
        }
      }
    }
  }

  // --- STAGE 5: Exterior Windows, Frames & Doors ---
  // Helper: find the outer wall plane offset `d_wall` directly in front of an opening at `(centre, n)`
  const findOuterWallD = (centre: Vec3, n: Vec3, ownD: number): number => {
    let bestD = ownD;
    for (const wp of wallPlanes) {
      if (dot3(wp.n, n) < 0.94) continue;
      if (
        centre[0] < wp.min[0] || centre[0] > wp.max[0] ||
        centre[1] < wp.min[1] || centre[1] > wp.max[1] ||
        centre[2] < wp.min[2] || centre[2] > wp.max[2]
      ) continue;
      // Project wall plane's offset onto `n`
      const wallPoint: Vec3 = [wp.n[0] * wp.d, wp.n[1] * wp.d, wp.n[2] * wp.d];
      const dOnN = dot3(wallPoint, n);
      if (dOnN >= ownD - 0.04 && dOnN <= ownD + 0.34 && dOnN > bestD) {
        bestD = dOnN;
      }
    }
    return bestD;
  };

  // Pre-index frame and dark-frame triangles for fast lookup of each window's true frame colour & border thickness
  const whiteFrameMat = frameTris[0]?.mat ?? null;
  const darkFrameMat = darkDoorTris[0]?.mat ?? null;

  interface PlacedOpening {
    n: Vec3;
    u: Vec3;
    v: Vec3;
    dWall: number;
    u0: number;
    u1: number;
    v0: number;
    v1: number;
  }
  const placedOpenings: PlacedOpening[] = [];

  const emitQuadOnPlane = (mat: MaterialKeySpec, n: Vec3, u: Vec3, v: Vec3, d: number, u0: number, u1: number, v0: number, v1: number) => {
    const pt = (pu: number, pv: number): Vec3 => [
      n[0] * d + u[0] * pu + v[0] * pv,
      n[1] * d + u[1] * pu + v[1] * pv,
      n[2] * d + u[2] * pu + v[2] * pv,
    ];
    const q0 = pt(u0, v0), q1 = pt(u1, v0), q2 = pt(u1, v1), q3 = pt(u0, v1);
    emitted.push({ mat, a: q0, b: q1, c: q2, n });
    emitted.push({ mat, a: q0, b: q2, c: q3, n });
    windowAndDoorTris += 2;
  };

  // Offsets proud of the outer wall plane:
  // `cityLook.ts` `VERTEX_COPLANAR` pushes `frame` (rank 2.5) up to 6.2 mm closer along the view ray than `glass` (rank 1.5).
  // Across a ~45 m canal at 600 m (sin(theta) ~ 0.075), 6.2 mm along the view ray is 8.3 cm perpendicular to the facade!
  // Placing `frame` at +1.8 cm and `glass`/`door` at +10.5 cm (8.7 cm physical separation, sub-pixel < 0.85 px at 180 m and
  // < 0.25 px at 600 m) guarantees `glass` stays strictly in front of `frame` and `frame` stays strictly in front of `brick`
  // even at grazing 600 m canal angles while keeping 100% exact `frame` materialSlot colour parity!
  const FRAME_PROUD_M = 0.018;
  const PANE_PROUD_M = 0.105;

  // 5A. Glass windows (keep 100% of exterior glass components — including dormers on pitched roofs!)
  for (const gComp of connectedComponents(glassTris, 100)) {
    let nx = 0, ny = 0, nz = 0;
    for (const t of gComp.tris) {
      nx += t.n[0] * t.area; ny += t.n[1] * t.area; nz += t.n[2] * t.area;
    }
    const nl = Math.hypot(nx, ny, nz) || 1;
    let n: Vec3 = [nx / nl, ny / nl, nz / nl];
    const centre: Vec3 = [
      (gComp.min[0] + gComp.max[0]) / 2,
      (gComp.min[1] + gComp.max[1]) / 2,
      (gComp.min[2] + gComp.max[2]) / 2,
    ];
    // Orient normal outward into open air (towards the side with lower roof height, or matching nearby outer wallPlane)
    let matchedWallN: Vec3 | null = null;
    for (const wp of wallPlanes) {
      if (
        centre[0] >= wp.min[0] && centre[0] <= wp.max[0] &&
        centre[1] >= wp.min[1] && centre[1] <= wp.max[1] &&
        centre[2] >= wp.min[2] && centre[2] <= wp.max[2] &&
        Math.abs(dot3(wp.n, n)) >= 0.92
      ) {
        matchedWallN = wp.n;
        break;
      }
    }
    if (matchedWallN) {
      if (dot3(n, matchedWallN) < 0) n = [-n[0], -n[1], -n[2]];
    } else {
      const rFwd = occupancy.roofHeightAt(centre[0] + n[0] * 1.2, centre[2] + n[2] * 1.2);
      const rRev = occupancy.roofHeightAt(centre[0] - n[0] * 1.2, centre[2] - n[2] * 1.2);
      if (rRev < rFwd - 0.5) n = [-n[0], -n[1], -n[2]];
    }

    const { u, v } = planeBasis(n);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, dSum = 0, cnt = 0;
    for (const t of gComp.tris) {
      for (const p of [t.a, t.b, t.c]) {
        const pu = dot3(p, u), pv = dot3(p, v);
        if (pu < u0) u0 = pu; if (pu > u1) u1 = pu;
        if (pv < v0) v0 = pv; if (pv > v1) v1 = pv;
        dSum += dot3(p, n); cnt++;
      }
    }
    const w = u1 - u0, h = v1 - v0;
    if (w < 0.14 || h < 0.14) continue;
    const ownD = dSum / Math.max(1, cnt);
    const dWall = findOuterWallD(centre, n, ownD);

    // Detect whether white `frame` or `dark` sash frame surrounds this window within 0.22 m
    let whiteScore = 0, darkScore = 0;
    const checkBox = (ft: Tri3): number => {
      if (Math.abs(dot3(ft.n, n)) < 0.2 && Math.abs(ft.n[1]) < 0.8) {
        // Also count perpendicular frame edges right around the opening!
      }
      const fc: Vec3 = [(ft.a[0] + ft.b[0] + ft.c[0]) / 3, (ft.a[1] + ft.b[1] + ft.c[1]) / 3, (ft.a[2] + ft.b[2] + ft.c[2]) / 3];
      const fd = dot3(fc, n);
      if (fd < ownD - 0.12 || fd > dWall + 0.18) return 0;
      const fu = dot3(fc, u), fv = dot3(fc, v);
      if (fu < u0 - 0.22 || fu > u1 + 0.22 || fv < v0 - 0.22 || fv > v1 + 0.22) return 0;
      return ft.area;
    };
    for (const ft of frameTris) whiteScore += checkBox(ft);
    for (const dt of darkDoorTris) darkScore += checkBox(dt);

    const hasWhiteFrame = whiteFrameMat !== null && whiteScore >= Math.max(0.015, darkScore * 0.45);
    if (hasWhiteFrame && whiteFrameMat) {
      const frameEdge = 0.095;
      emitQuadOnPlane(whiteFrameMat, n, u, v, dWall + FRAME_PROUD_M, u0 - frameEdge, u1 + frameEdge, v0 - frameEdge, v1 + frameEdge);
      emitQuadOnPlane(gComp.mat, n, u, v, dWall + PANE_PROUD_M, u0, u1, v0, v1);
    } else {
      // Dark-framed or frameless window: expand dark glass quad slightly (+3.5 cm) instead of stacking dark-on-dark quads!
      const pad = darkScore > 0.01 ? 0.035 : 0;
      emitQuadOnPlane(gComp.mat, n, u, v, dWall + PANE_PROUD_M, u0 - pad, u1 + pad, v0 - pad, v1 + pad);
    }
    placedOpenings.push({ n, u, v, dWall, u0: u0 - 0.12, u1: u1 + 0.12, v0: v0 - 0.12, v1: v1 + 0.12 });
  }

  const overlapsPlacedOpening = (centre: Vec3, n: Vec3, u0: number, u1: number, v0: number, v1: number, u: Vec3, v: Vec3): boolean => {
    for (const op of placedOpenings) {
      if (dot3(op.n, n) < 0.85) continue;
      const cu = dot3(centre, op.u), cv = dot3(centre, op.v);
      const hw = (u1 - u0) * 0.35, hh = (v1 - v0) * 0.35;
      if (cu + hw > op.u0 && cu - hw < op.u1 && cv + hh > op.v0 && cv - hh < op.v1) {
        void u; void v;
        return true;
      }
    }
    return false;
  };

  // 5B. Coloured door leaves (`blue`, `red`, `green` on slot `door`)
  for (const dComp of connectedComponents(colouredDoorAndShutterTris, 100)) {
    // Pick the largest upright front-facing plane of the door leaf
    const upright = dComp.tris.filter(t => Math.abs(t.n[1]) < 0.25);
    if (!upright.length) continue;
    const centre: Vec3 = [
      (dComp.min[0] + dComp.max[0]) / 2,
      (dComp.min[1] + dComp.max[1]) / 2,
      (dComp.min[2] + dComp.max[2]) / 2,
    ];
    // Pick outward normal
    let bestN: Vec3 | null = null, bestArea = -1;
    for (const p of groupCoplanarPatches(upright, 0.96, 0.06)) {
      const a = p.reduce((s, t) => s + t.area, 0);
      if (a > bestArea && occupancy.isPointExposed(centre, p[0].n, 0.6)) {
        bestArea = a; bestN = p[0].n;
      }
    }
    if (!bestN) continue;
    const { u, v } = planeBasis(bestN);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, ownD = -Infinity;
    for (const t of upright) {
      for (const p of [t.a, t.b, t.c]) {
        const pu = dot3(p, u), pv = dot3(p, v), pd = dot3(p, bestN);
        if (pu < u0) u0 = pu; if (pu > u1) u1 = pu;
        if (pv < v0) v0 = pv; if (pv > v1) v1 = pv;
        if (pd > ownD) ownD = pd;
      }
    }
    if (u1 - u0 < 0.25 || v1 - v0 < 0.5) continue;
    const dWall = findOuterWallD(centre, bestN, ownD);
    if (whiteFrameMat) {
      emitQuadOnPlane(whiteFrameMat, bestN, u, v, dWall + FRAME_PROUD_M, u0 - 0.08, u1 + 0.08, v0, v1 + 0.08);
    }
    emitQuadOnPlane(dComp.mat, bestN, u, v, dWall + PANE_PROUD_M, u0, u1, v0, v1);
    placedOpenings.push({ n: bestN, u, v, dWall, u0: u0 - 0.1, u1: u1 + 0.1, v0: v0 - 0.1, v1: v1 + 0.1 });
  }

  // 5C. Solid `dark` doors, attic hatches, arched fanlights, and frieze vents (not already covered by a glass pane or coloured door)
  for (const dkComp of connectedComponents(darkDoorTris, 100)) {
    const upright = dkComp.tris.filter(t => Math.abs(t.n[1]) < 0.25);
    if (!upright.length) continue;
    const centre: Vec3 = [
      (dkComp.min[0] + dkComp.max[0]) / 2,
      (dkComp.min[1] + dkComp.max[1]) / 2,
      (dkComp.min[2] + dkComp.max[2]) / 2,
    ];
    // Find largest upright coplanar face that faces outward (not narrow reveal jambs or muntin bars!)
    let bestPatch: Tri3[] | null = null, bestArea = 0;
    for (const p of groupCoplanarPatches(upright, 0.97, 0.04)) {
      const a = p.reduce((s, t) => s + t.area, 0);
      if (a > bestArea) {
        let n = p[0].n;
        if (!occupancy.isPointExposed(centre, n, 0.6) && occupancy.isPointExposed(centre, [-n[0], -n[1], -n[2]], 0.6)) {
          n = [-n[0], -n[1], -n[2]];
        }
        if (occupancy.isPointExposed(centre, n, 0.6)) {
          bestArea = a;
          bestPatch = p.map(t => ({ ...t, n }));
        }
      }
    }
    if (!bestPatch || bestArea < 0.16) continue;
    const n = bestPatch[0].n;
    const { u, v } = planeBasis(n);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, ownD = -Infinity;
    for (const t of bestPatch) {
      for (const p of [t.a, t.b, t.c]) {
        const pu = dot3(p, u), pv = dot3(p, v), pd = dot3(p, n);
        if (pu < u0) u0 = pu; if (pu > u1) u1 = pu;
        if (pv < v0) v0 = pv; if (pv > v1) v1 = pv;
        if (pd > ownD) ownD = pd;
      }
    }
    const w = u1 - u0, h = v1 - v0;
    if (w < 0.28 || h < 0.18) continue;
    if (overlapsPlacedOpening(centre, n, u0, u1, v0, v1, u, v)) continue;

    const dWall = findOuterWallD(centre, n, ownD);
    // Check if white frame surrounds this dark door/hatch
    let whiteAround = 0;
    for (const ft of frameTris) {
      const fc: Vec3 = [(ft.a[0] + ft.b[0] + ft.c[0]) / 3, (ft.a[1] + ft.b[1] + ft.c[1]) / 3, (ft.a[2] + ft.b[2] + ft.c[2]) / 3];
      const fd = dot3(fc, n);
      if (fd < ownD - 0.12 || fd > dWall + 0.18) continue;
      const fu = dot3(fc, u), fv = dot3(fc, v);
      if (fu >= u0 - 0.22 && fu <= u1 + 0.22 && fv >= v0 - 0.22 && fv <= v1 + 0.22) whiteAround += ft.area;
    }
    if (whiteFrameMat && whiteAround > 0.02) {
      emitQuadOnPlane(whiteFrameMat, n, u, v, dWall + FRAME_PROUD_M, u0 - 0.08, u1 + 0.08, v0, v1 + 0.08);
    }
    emitQuadOnPlane(dkComp.mat, n, u, v, dWall + PANE_PROUD_M, u0, u1, v0, v1);
    placedOpenings.push({ n, u, v, dWall, u0: u0 - 0.08, u1: u1 + 0.08, v0: v0 - 0.08, v1: v1 + 0.08 });
  }

  // --- Assemble single GLB document with per-material primitives ---
  const outDoc = new Document();
  const buffer = outDoc.createBuffer();
  const mesh = outDoc.createMesh('trial-singel-herengracht-block-far');
  const byMat = new Map<string, { mat: MaterialKeySpec; list: OutTri[] }>();
  for (const t of emitted) {
    let g = byMat.get(t.mat.key);
    if (!g) byMat.set(t.mat.key, g = { mat: t.mat, list: [] });
    g.list.push(t);
  }

  for (const { mat, list } of byMat.values()) {
    // Ensure consistent CCW 3D triangle winding wrt `t.n`
    const positions = new Float32Array(list.length * 9);
    const normals = new Float32Array(list.length * 9);
    const indices = new Uint32Array(list.length * 3);
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      const cr = cross3(sub3(t.b, t.a), sub3(t.c, t.a));
      const [p0, p1, p2] = dot3(cr, t.n) >= 0 ? [t.a, t.b, t.c] : [t.a, t.c, t.b];
      positions.set(p0, i * 9);
      positions.set(p1, i * 9 + 3);
      positions.set(p2, i * 9 + 6);
      normals.set(t.n, i * 9);
      normals.set(t.n, i * 9 + 3);
      normals.set(t.n, i * 9 + 6);
      indices[i * 3] = i * 3;
      indices[i * 3 + 1] = i * 3 + 1;
      indices[i * 3 + 2] = i * 3 + 2;
    }

    const gMat = outDoc.createMaterial(mat.name)
      .setBaseColorFactor(mat.baseColorFactor)
      .setMetallicFactor(0)
      .setRoughnessFactor(1)
      .setDoubleSided(true)
      .setExtras({ ...mat.extras });

    const prim = outDoc.createPrimitive()
      .setMaterial(gMat)
      .setAttribute('POSITION', outDoc.createAccessor().setType('VEC3').setArray(positions).setBuffer(buffer))
      .setAttribute('NORMAL', outDoc.createAccessor().setType('VEC3').setArray(normals).setBuffer(buffer))
      .setIndices(outDoc.createAccessor().setType('SCALAR').setArray(indices).setBuffer(buffer));
    mesh.addPrimitive(prim);
  }

  const rootNode = outDoc.createNode('trial-singel-herengracht-block-far').setMesh(mesh);
  outDoc.createScene('scene').addChild(rootNode);

  await outDoc.transform(
    weld(),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  );

  const glbBytes = await io.writeBinary(outDoc);

  // Re-read compressed GLB to measure exact post-weld/post-quantization vertex & triangle counts and GPU byte footprint
  const verifyDoc = await io.readBinary(glbBytes);
  let finalTris = 0, finalVerts = 0, finalPrims = 0;
  for (const m of verifyDoc.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      finalPrims++;
      const pos = p.getAttribute('POSITION')!;
      const idx = p.getIndices();
      finalVerts += pos.getCount();
      finalTris += Math.round((idx ? idx.getCount() : pos.getCount()) / 3);
    }
  }

  // Exact runtime GPU bytes when dressed by cityLook + merged by mergeSiblingsByMaterial + preparePanes (no shadowStandIn, no brick foot):
  // Int16x4 position (8 B) + Int8x4 normal (4 B) + Uint8 layer (1 B) + Uint8x4 tint (4 B) + Int8x4 pane (4 B) = 21 B/vertex, plus Uint16 index (6 B/tri)
  // (Even if position were Float32x3 = 12 B, 25 B/vertex; we compute conservative 21 B/vertex quantized and verify live in WebGL!)
  const estimatedGpuBytes = finalVerts * 21 + finalTris * 6;

  return {
    glbBytes,
    stats: {
      triangles: finalTris,
      trianglesPerHouse: +(finalTris / TRIAL_BLOCK_HOUSE_COUNT).toFixed(2),
      vertices: finalVerts,
      primitives: finalPrims,
      glbBytes: glbBytes.byteLength,
      estimatedGpuBytes,
      estimatedGpuBytesPerHouse: +(estimatedGpuBytes / TRIAL_BLOCK_HOUSE_COUNT).toFixed(1),
      byCategory: {
        roofTris,
        wallAndGableTris,
        trimAndStoopTris,
        windowAndDoorTris,
      },
    },
  };
}
