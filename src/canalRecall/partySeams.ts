/**
 * Open seams (lane party-seams, 2026-12-12): places on a pand's outline where the built chunk has no vertical surface
 * and the outline does not back onto another building, so the eye looks straight into the block. David's notes
 * 12d40e24 ("gap shouldn't be here", AH | Mendoza) and 65294b6d ("striped gap", Damstraat) were 6.8 cm BAG edges at the
 * seam between two fronts that the mesher took for party walls and left out (threeBuildingMesh.ts hiddenByNeighbour).
 *
 * Pure arithmetic on a chunk's arrays and the footprints in chunk metres; draws nothing. For the census
 * (scripts/look/open-seam-census.ts) and the regression check (scripts/check-wall-mesh-defects.ts).
 */

import { RECESS_MAX_M } from './bentFrontFacets.js';

type ChunkArrays = { positions: Float32Array; indices: Uint32Array };
/** A building's outline in chunk metres (outer ring first, holes after; closed or not) and its wall's vertical extent. */
export type SeamFootprint = { id: string; rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>; minM: number; topM: number; /** Where a pitched roof starts: no wall to find above it. */ eavesM?: number };
export type OpenSeam = { id: string; ring: number; edge: number; lenM: number; at: [number, number, number] };

/** How far off the outline (m) a surface may lie and still close it, and how far out the "is a neighbour there" probe looks. */
export const SEAM_SURFACE_M = 0.03, SEAM_PROBE_M = 0.03;
/** The probe's height: above a recessed shop front's ground storey, under the eaves of a low house. */
export const SEAM_PROBE_Z_M = 4.5;

function inRing(x: number, y: number, ring: ReadonlyArray<readonly [number, number]>): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
/** Inside the footprint (in the outer ring, in no hole). */
function inside(x: number, y: number, f: SeamFootprint): boolean {
  if (!f.rings.length || !inRing(x, y, f.rings[0])) return false;
  for (let r = 1; r < f.rings.length; r++) if (inRing(x, y, f.rings[r])) return false;
  return true;
}
const ringArea2 = (ring: ReadonlyArray<readonly [number, number]>) => { let a = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]; return a; };

/**
 * Every footprint edge (5 mm or longer) whose midpoint, at the probe height within the building's wall, has no vertical
 * triangle of `ch` within SEAM_SURFACE_M, where the ground just outside the edge (SEAM_PROBE_M out) is not inside any
 * footprint standing at that height (a party wall or a neighbour's volume closes it). `footprints` should hold the
 * chunk's own buildings and the neighbours around them; `tested` picks the ones the chunk draws (a landmark-covered or
 * dropped pand has no walls to find).
 */
export function openSeams(ch: ChunkArrays, footprints: readonly SeamFootprint[], tested: (f: SeamFootprint) => boolean = () => true): OpenSeam[] {
  const P = ch.positions;
  // Vertical triangles in 1 m plan cells.
  const cells = new Map<string, number[]>();
  for (let t = 0; t < ch.indices.length; t += 3) {
    const a = ch.indices[t], b = ch.indices[t + 1], c = ch.indices[t + 2];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nz = ux * vy - uy * vx, l = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, nz);
    if (l < 1e-9 || Math.abs(nz / l) > 0.02) continue;
    const xs = [P[a * 3], P[b * 3], P[c * 3]], ys = [P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]];
    for (let x = Math.floor(Math.min(...xs) - SEAM_SURFACE_M); x <= Math.floor(Math.max(...xs) + SEAM_SURFACE_M); x++)
      for (let y = Math.floor(Math.min(...ys) - SEAM_SURFACE_M); y <= Math.floor(Math.max(...ys) + SEAM_SURFACE_M); y++) {
        const k = `${x},${y}`; let list = cells.get(k); if (!list) cells.set(k, list = []); list.push(t);
      }
  }
  // `behindM`: also a wall the point stands behind (its outer side away from the point) by up to that much, across the
  // wall's own span: a shallow recess drawn flush (bentFrontFacets.ts flattenRecesses) is closed by the wall before it.
  const covered = (x: number, y: number, z: number, behindM = 0): boolean => {
    const near = new Set<number>();
    for (const dx of behindM ? [-behindM, 0, behindM] : [0]) for (const dy of behindM ? [-behindM, 0, behindM] : [0]) for (const t of cells.get(`${Math.floor(x + dx)},${Math.floor(y + dy)}`) ?? []) near.add(t);
    for (const t of near) {
      const ia = ch.indices[t], ib = ch.indices[t + 1], ic = ch.indices[t + 2];
      const ax = P[ia * 3], ay = P[ia * 3 + 1], az = P[ia * 3 + 2];
      const e1 = [P[ib * 3] - ax, P[ib * 3 + 1] - ay, P[ib * 3 + 2] - az], e2 = [P[ic * 3] - ax, P[ic * 3 + 1] - ay, P[ic * 3 + 2] - az];
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(n[0], n[1], n[2]);
      const w = [x - ax, y - ay, z - az], off = (w[0] * n[0] + w[1] * n[1] + w[2] * n[2]) / nl;
      if (off > SEAM_SURFACE_M || off < -Math.max(SEAM_SURFACE_M, behindM)) continue;
      // Barycentric on the plane, with a centimetre of slack at the triangle's edges.
      const q = [w[0] - n[0] / nl * off, w[1] - n[1] / nl * off, w[2] - n[2] / nl * off];
      const d00 = e1[0] * e1[0] + e1[1] * e1[1] + e1[2] * e1[2], d01 = e1[0] * e2[0] + e1[1] * e2[1] + e1[2] * e2[2], d11 = e2[0] * e2[0] + e2[1] * e2[1] + e2[2] * e2[2];
      const d20 = q[0] * e1[0] + q[1] * e1[1] + q[2] * e1[2], d21 = q[0] * e2[0] + q[1] * e2[1] + q[2] * e2[2], den = d00 * d11 - d01 * d01;
      if (Math.abs(den) < 1e-12) continue;
      const s = (d11 * d20 - d01 * d21) / den, r = (d00 * d21 - d01 * d20) / den;
      const slack = 0.01 / Math.sqrt(Math.max(d00, d11));
      if (s >= -slack && r >= -slack && s + r <= 1 + slack) return true;
    }
    return false;
  };
  // Footprints in 10 m cells for the neighbour probe.
  const fcells = new Map<string, SeamFootprint[]>();
  for (const f of footprints) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of f.rings[0] ?? []) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    for (let x = Math.floor(x0 / 10); x <= Math.floor(x1 / 10); x++) for (let y = Math.floor(y0 / 10); y <= Math.floor(y1 / 10); y++) {
      const k = `${x},${y}`; let list = fcells.get(k); if (!list) fcells.set(k, list = []); list.push(f);
    }
  }
  const solidAt = (x: number, y: number, z: number) => (fcells.get(`${Math.floor(x / 10)},${Math.floor(y / 10)}`) ?? []).some(f => f.minM <= z && f.topM >= z && inside(x, y, f));
  const out: OpenSeam[] = [];
  for (const f of footprints) {
    if (!tested(f)) continue;
    const z = f.minM + Math.min(SEAM_PROBE_Z_M, (f.topM - f.minM) * 0.6, ((f.eavesM ?? Infinity) - f.minM) * 0.9);
    f.rings.forEach((raw, ri) => {
      const ring = raw.length > 1 && raw[0][0] === raw[raw.length - 1][0] && raw[0][1] === raw[raw.length - 1][1] ? raw.slice(0, -1) : raw;
      // Outward is the right of travel on a counter-clockwise outer ring and on a clockwise hole.
      const outward = (ringArea2(ring) > 0) === (ri === 0) ? 1 : -1;
      for (let i = 0; i < ring.length; i++) {
        const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % ring.length], len = Math.hypot(x1 - x0, y1 - y0);
        if (len < 0.005) continue;
        const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, nx = (y1 - y0) / len * outward, ny = -(x1 - x0) / len * outward;
        if (solidAt(mx + nx * SEAM_PROBE_M, my + ny * SEAM_PROBE_M, z)) continue;
        if (!covered(mx, my, z) && !covered(mx + nx * SEAM_PROBE_M, my + ny * SEAM_PROBE_M, z, RECESS_MAX_M)) out.push({ id: f.id, ring: ri, edge: i, lenM: len, at: [mx, my, z] });
      }
    });
  }
  return out;
}
