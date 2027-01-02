// Base heights for models standing on the relief (pure).
//
// A building's base is the *lowest* relief along its footprint (vertices and
// edge midpoints, plus the centroid): it then never floats, and on a slope the
// uphill side's ground hides the bottom of the wall the way a real dike house
// sits in its bank. Chunked building meshes cannot move per building, so
// buildings are grouped into height bins (one mesh per bin and cell, lifted by
// the bin), which bounds the error at half a bin.

import { hypot2 } from '../hypot2.js';
import type { HeightFn, Vec2 } from './surface.js';

/**
 * The feature whose footprint a building-tile feature stands on. A tower on a podium (`tower:<pand>`, towerPodium.ts)
 * starts at the podium's roof, so it takes the podium's base: under its own outline 40 of the city's 105 stood more than
 * 0.1 m off their building, five more than 1 m, the worst 4.3 m (pand 0363100012096613). Without its podium, its own.
 */
export function standsOn<F extends { properties?: Record<string, unknown> | null }>(feature: F, byId: (id: string) => F | undefined): F {
  const p = feature.properties;
  return typeof p?.pand === 'string' && String(p.id ?? '').startsWith('tower:') ? byId(p.pand) ?? feature : feature;
}

type Outline = { properties?: Record<string, unknown> | null; geometry?: unknown };
/** A piece of a cut building smaller than this share of its ground pieces does not set the building's level (a sliver on a dike). */
export const PIECE_LEVEL_SHARE = 0.1;
/** Twice the area of an outline's outer rings, square degrees: only compared within one building. */
function ringSizes(f: Outline): number {
  const g = f.geometry as { type?: string; coordinates?: unknown } | null | undefined;
  const polys = (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []) as Vec2[][][];
  let total = 0;
  for (const [ring] of polys) {
    let twice = 0;
    // From the first corner, so the small differences of degrees keep their digits.
    for (let i = 1; i + 1 < (ring?.length ?? 0); i++) twice += (ring[i][0] - ring[0][0]) * (ring[i + 1][1] - ring[0][1]) - (ring[i + 1][0] - ring[0][0]) * (ring[i][1] - ring[0][1]);
    total += Math.abs(twice);
  }
  return total;
}

/**
 * The base of one piece of a building cut open for a street (`passage:<pand>:<n>`, buildingPassages.ts). Each piece on its
 * own street level stepped the storeys and roof of 88 of the city's 457 by more than 0.3 m, the worst 3 m. The pieces
 * standing on the ground share the highest base among those of some size, as the uncut building's front rule would
 * (their feet drape down); a deck takes it too, but never less than its own street's, which keeps the headroom.
 * `baseOf` is a piece's own base: undefined (relief not resident) waits, null (outside the relief) stays as it is.
 */
export function pieceBase<F extends Outline>(piece: F, pieces: readonly F[], baseOf: (f: F) => number | null | undefined): number | null | undefined {
  const own = baseOf(piece);
  if (own == null) return own;
  const deck = (f: F): boolean => Number(f.properties?.minHeight) > 0;
  const ground = pieces.filter(f => !deck(f)), sizes = ground.map(ringSizes), least = PIECE_LEVEL_SHARE * sizes.reduce((a, b) => a + b, 0);
  let shared = -Infinity;
  for (let i = 0; i < ground.length; i++) {
    if (sizes[i] < least) continue;
    const base = baseOf(ground[i]);
    if (base === undefined) return undefined;
    if (base !== null && base > shared) shared = base;
  }
  return shared === -Infinity ? own : deck(piece) ? Math.max(shared, own) : shared;
}

export interface BaseHeight { base: number; max: number; mean: number; samples: number }

export function footprintBase(ring: readonly Vec2[], height: HeightFn): BaseHeight {
  // Running min / max / sum in the samples' order (corner, edge midpoint, ..., centroid): the same numbers as collecting
  // them into an array and filtering, without the arrays (desktop-perf 2026-11-27: bases are taken per building on every
  // chunk install and shell re-base).
  // Written out, not a closure over the running values: mutated captured doubles live boxed in a context.
  let cx = 0, cy = 0, min = Infinity, max = -Infinity, sum = 0, n = 0;
  const count = ring.length;
  for (let i = 0; i < count; i++) {
    const a = ring[i], b = ring[(i + 1) % count];
    const z0 = height(a[0], a[1]);
    if (Number.isFinite(z0)) { if (z0 < min) min = z0; if (z0 > max) max = z0; sum += z0; n++; }
    const z1 = height((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    if (Number.isFinite(z1)) { if (z1 < min) min = z1; if (z1 > max) max = z1; sum += z1; n++; }
    cx += a[0] / count; cy += a[1] / count;
  }
  const zc = height(cx, cy);
  if (Number.isFinite(zc)) { if (zc < min) min = zc; if (zc > max) max = zc; sum += zc; n++; }
  if (!n) return { base: 0, max: 0, mean: 0, samples: 0 };
  return { base: min, max, mean: sum / n, samples: n };
}

// Fronts on the street, walls down to the ground (lane F4, feedback 2026-11-13: the Kinkerbrug approach). The lowest
// relief buried the street wall wherever the street stands above the yards behind it: Postjesweg runs 2.5 m over the
// gardens of its blocks, and the pavement covered the ground floor up to the first-floor sills. A building now stands on
// the high ground just outside its walls (`frontBase`: a high quantile of the relief sampled FRONT_OUT_M outside every
// wall, so the street side wins over the yard and the party walls), and the bottom of its walls reaches down to the
// relief under each wall foot (`drapeRange`), so the low sides show a taller plinth, not a gap.

/** Samples sit this far outside each wall, metres (past the wall line, where the relief is the street's own). */
export const FRONT_OUT_M = 0.75;
/** Spacing of the outside samples along a wall, metres (at least the midpoint of every wall). */
export const FRONT_STEP_M = 1.5;
/** At most this many outside samples per footprint (long walls spread them). */
export const FRONT_MAX_SAMPLES = 96;
/** The base is this quantile of the outside samples: the street wall's level, not one spike (a kerb, a lamp's footprint). */
export const FRONT_QUANTILE = 0.9;
/** Never more than this above the lowest relief under the footprint, metres (a dike's or an embankment's crown beside a low house). */
export const FRONT_MAX_RAISE_M = 3;
/** A wall foot drops to the relief only where that lies more than this below the base, metres (flat ground and the street wall: nothing moves). */
export const DRAPE_MIN_M = 0.05;
/**
 * A dropped wall foot sinks this far under the relief at its own point (the ground mesh between the 2 m relief samples
 * may lie a little lower: no hairline under the wall), metres. Only the foot's own point is read: a reach into the
 * footprint would pull the street wall's foot down into the interpolated relief under the building.
 */
export const DRAPE_SINK_M = 0.1;
/** Vertices this close to the building's own ground level (model z 0) are its wall feet, metres. */
export const DRAPE_FOOT_TOL_M = 0.002;

/** Quantile `q` (nearest rank) of the first `n` of a scratch array, sorted in place. */
function quantileInPlace(values: Float64Array, n: number, q: number): number {
  const s = values.subarray(0, n).sort();
  return s[Math.min(n - 1, Math.max(0, Math.round(q * (n - 1))))];
}
/**
 * A small building (under BANK_MAX_AREA_M2) is not lifted by a bank: over BANK_RAISE_M of raise, a sample on ground
 * steeper than BANK_SLOPE does not count, only level ground, as a street is. Dike slopes lifted cabins and sheds of 3 m by
 * 0.6 to 1 m, some by over 2 m, and the draped walls made them towers (Uitdammerdijk, 2026-12-25). Larger footprints keep
 * the rule: a real street often climbs beside them.
 */
export const BANK_MAX_AREA_M2 = 45;
export const BANK_RAISE_M = 0.4;
/** Ground that climbs away from the wall, or runs up or down along it, steeper than this is a bank: no street here is. */
export const BANK_SLOPE = 0.2;
/** The slope is read from the sample to this much further out, and this far to either side of it, metres. */
export const BANK_OUT_M = 1.75, BANK_SIDE_M = 1;
/** frontBase's outside samples (grown as needed, never shrunk; frontBase is not re-entrant through `height`). */
let frontScratch = new Float64Array(256);

/** The FRONT_QUANTILE of the relief FRONT_OUT_M outside the walls, null without samples; `level`: without those on a bank. */
function frontLevel(ring: readonly Vec2[], height: HeightFn, outward: number, step: number, level: boolean): number | null {
  let zs = frontScratch, count = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], len = hypot2(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-6) continue;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, nx = uy * outward, ny = -ux * outward;
    const n = Math.max(1, Math.round(len / step));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t + nx * FRONT_OUT_M, y = a[1] + (b[1] - a[1]) * t + ny * FRONT_OUT_M, z = height(x, y);
      if (!Number.isFinite(z)) continue;
      // Unknown relief beside it (NaN) compares false: the sample counts, as before.
      if (level && (height(x + nx * BANK_OUT_M, y + ny * BANK_OUT_M) - z > BANK_SLOPE * BANK_OUT_M
        || Math.abs(height(x + ux * BANK_SIDE_M, y + uy * BANK_SIDE_M) - height(x - ux * BANK_SIDE_M, y - uy * BANK_SIDE_M)) > BANK_SLOPE * 2 * BANK_SIDE_M)) continue;
      if (count === zs.length) { const grown = new Float64Array(zs.length * 2); grown.set(zs); zs = frontScratch = grown; }
      zs[count++] = z;
    }
  }
  return count ? quantileInPlace(zs, count, FRONT_QUANTILE) : null;
}

/**
 * The street-wall base of a footprint (lane F4): FRONT_QUANTILE of the relief FRONT_OUT_M outside its walls, never below
 * the lowest relief under it (footprintBase.base) nor more than FRONT_MAX_RAISE_M above it. Undefined samples (non-finite
 * relief) are skipped; with none, the lowest relief.
 */
export function frontBase(ring: readonly Vec2[], height: HeightFn): BaseHeight & { front: number; low: number } {
  const low = footprintBase(ring, height);
  if (!low.samples) return { ...low, front: low.base, low: low.base };
  let area = 0, perimeter = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    area += a[0] * b[1] - b[0] * a[1];
    perimeter += hypot2(b[0] - a[0], b[1] - a[1]);
  }
  const outward = area > 0 ? 1 : -1; // CCW ring: the outside is to the right of each edge
  const step = Math.max(FRONT_STEP_M, perimeter / FRONT_MAX_SAMPLES);
  const front = frontLevel(ring, height, outward, step, false);
  if (front === null) return { ...low, front: low.base, low: low.base };
  let raised = Math.min(low.base + FRONT_MAX_RAISE_M, Math.max(low.base, front));
  if (raised - low.base > BANK_RAISE_M && Math.abs(area) / 2 < BANK_MAX_AREA_M2) raised = Math.min(raised, Math.max(low.base, frontLevel(ring, height, outward, step, true) ?? low.base));
  return { ...low, base: raised, front: raised, low: low.base };
}

/**
 * Where a lifted building's wall foot meets the ground (lane F4): where the relief at (x, y) lies more than DRAPE_MIN_M
 * below `base`, that relief sunk DRAPE_SINK_M; else (or where the relief is unknown) `base` itself.
 */
export function drapeFoot(x: number, y: number, base: number, height: HeightFn): number {
  const g = height(x, y);
  return Number.isFinite(g) && g < base - DRAPE_MIN_M ? g - DRAPE_SINK_M : base;
}

/**
 * Lift one building's vertex range from base `prev` to base `next` (metres) with its wall feet draped (lane F4): a
 * vertex at the building's own ground level (within DRAPE_FOOT_TOL_M of `prev`, plus a grid step on an Int16 mesh) goes
 * to drapeFoot, every other vertex moves by `next − prev`. Positions are in model units of `unit` metres (1: Float32
 * metres; 0.1: an Int16 decimetre grid) with x, y in the own ground's local metres once multiplied by `unit` and shifted by
 * `offset`. Pure over `positions`; a later call with prev = this call's next re-lifts from where this one left off
 * (feet keep being feet: a drape only ever lowers a vertex below the moved one). Returns the vertices draped below the base.
 *
 * With `uvs` (the range's uv pairs, same vertex indexing) a draped foot's v follows it down (lane F, feedback 787e77e4
 * "slant", 0363100012157681): the mesher writes a wall quad as foot, foot, top, top (threeBuildingMesh.ts), so the
 * vertex standing over a foot is one to three places after it, at the same x, y; v per metre is read off that pair and
 * the foot's v moves by the drop times it. Each triangle keeps one affine map (before, the two triangles of a quad whose
 * feet dropped unequally took two, and the painted cell bent on the diagonal), and no vertex is added. A foot with no
 * such partner keeps its v.
 *
 * A quad a storey high whose top is no more than LOW_FLOOR_RISE_M over the base is a lower floor (look/lowFloor.ts), not a foot: it moves with
 * the house.
 */
export function drapeRange(positions: Float32Array | Int16Array, start: number, count: number, prev: number, next: number, height: HeightFn | null, unit = 1, offset: readonly [number, number] = [0, 0], uvs: Float32Array | Int16Array | null = null): number {
  const grid = unit !== 1;
  const shift = grid ? Math.round(next / unit) - Math.round(prev / unit) : next - prev;
  const footZ = grid ? Math.round(prev / unit) : prev, tol = grid ? 0.5 : DRAPE_FOOT_TOL_M;
  let draped = 0;
  for (let v = start; v < start + count; v++) {
    const k = v * 3 + 2, z = positions[k];
    if (height && z <= footZ + tol && v + 4 <= start + count && lowFloorQuad(positions, v, footZ + tol, LOW_FLOOR_RISE_M / unit, LOW_FLOOR_MIN_M / unit)) {
      for (let j = v; j < v + 4; j++) positions[j * 3 + 2] += shift;
      v += 3; continue;
    }
    // A foot was at the base (or draped below it): z <= base + tol. Anything above is the building itself.
    const moved = z + shift;
    if (height && z <= footZ + tol) {
      // Drape only ever lowers a foot (a vertex already below its base stays there, moved with it, if that is lower).
      const foot = drapeFoot(positions[v * 3] * unit + offset[0], positions[v * 3 + 1] * unit + offset[1], next, height);
      const f = grid ? Math.round(foot / unit) : foot;
      if (foot < next && f < moved) {
        if (uvs) footV(positions, uvs, v, start + count, f - moved);
        positions[k] = f; draped++; continue;
      }
    }
    positions[k] = moved;
  }
  return draped;
}

/** The lowest storey a quad under the base can be (m): taller than any plinth or step drawn there. */
const LOW_FLOOR_MIN_M = 1.5;
/** How far its top may stand over the base (m). */
const LOW_FLOOR_RISE_M = 0.46;
/** Whether the four vertices from `v` (foot, foot, top, top) are a wall quad that starts a storey under its top and ends at the base. */
function lowFloorQuad(positions: Float32Array | Int16Array, v: number, foot: number, rise: number, minRise: number): boolean {
  const at = (i: number, c: number) => positions[(v + i) * 3 + c];
  return at(2, 2) <= foot + rise && at(0, 2) === at(1, 2) && at(2, 2) === at(3, 2) && at(2, 2) - at(0, 2) >= minRise
    && at(0, 0) === at(3, 0) && at(0, 1) === at(3, 1) && at(1, 0) === at(2, 0) && at(1, 1) === at(2, 1);
}

/** Move foot `v`'s uv v by `dz` (model units, below its rigid move) times the v per unit of the vertex over it. */
function footV(positions: Float32Array | Int16Array, uvs: Float32Array | Int16Array, v: number, end: number, dz: number): void {
  const x = positions[v * 3], y = positions[v * 3 + 1], z = positions[v * 3 + 2];
  for (let j = v + 1; j <= v + 3 && j < end; j++) {
    if (positions[j * 3] !== x || positions[j * 3 + 1] !== y) continue;
    const rise = positions[j * 3 + 2] - z;
    if (!(rise > 0)) continue;
    const dv = (uvs[j * 2 + 1] - uvs[v * 2 + 1]) / rise * dz;
    uvs[v * 2 + 1] = uvs instanceof Int16Array ? Math.max(-32768, Math.min(32767, Math.round(uvs[v * 2 + 1] + dv))) : uvs[v * 2 + 1] + dv;
    return;
  }
}

/** A point model (tree, lamp, the bike): the relief under it. */
export const pointBase = (p: Vec2, height: HeightFn) => height(p[0], p[1]);

/** Group items by base height into bins `binM` wide; returns bin z → items. */
export function binByBase<T>(items: readonly T[], baseOf: (t: T) => number, binM = 0.2): Map<number, T[]> {
  const out = new Map<number, T[]>();
  for (const it of items) {
    // Floor, not round: a model may sink up to one bin, never float.
    const z = Math.floor(baseOf(it) / binM) * binM;
    const k = Math.round(z * 1000) / 1000;
    (out.get(k) ?? out.set(k, []).get(k)!).push(it);
  }
  return out;
}

/**
 * Lift each building's vertices in a merged chunk by its own base height, using
 * the chunk's per-building vertex ranges. Returns how many ranges were lifted.
 */
export function liftRanges(positions: Float32Array, ranges: readonly { id: string; start: number; count: number }[], baseOf: (id: string) => number | undefined): number {
  let lifted = 0;
  for (const r of ranges) {
    const z = baseOf(r.id);
    if (z === undefined || !Number.isFinite(z) || z === 0) continue;
    for (let v = r.start; v < r.start + r.count; v++) positions[v * 3 + 2] += z;
    lifted++;
  }
  return lifted;
}
