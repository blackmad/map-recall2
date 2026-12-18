// Ground v2 phase 1: where the worker keeps its own surface (lane ground-v2-reland-20261217, the frames' regressions).
//
// The bake (G2a) knows the relief (with the register's floor caps) but not the decks, their ends and bank climbs, the
// tunnel cuts or the rail viaducts: that is G2c. The worker's surface stands on `surface.height` / `streetHeight` /
// `ground`, which lift it onto the decks and sink it into the cuts. Where those differ from the relief, the baked
// surface is at the wrong height: the 2026-12-17 frames showed it as a sawtooth band where a ramp's road met the
// baked ground at the 0.6 m swap threshold, the deck top showing through where the ramp's road band was dropped,
// holes at deck edges and a pale baked floor drawn over the Oosterdok tunnel trench.
//
// So, per cell, a 1 m "own" zone: every texel where the worker's heights differ from the relief (or a cut's strip
// holds it, or a rail viaduct's block stands), dilated. The loader drops every baked triangle touching the zone and
// keeps every worker triangle touching the zone or what those dropped baked triangles covered (`keep`). G2b builds its
// skipped surface passes (land grid, OSM fills, courtyards, open ground) only where `keep` reaches, so a cell with no
// decks or cuts costs nothing more.
//
// Pure: no THREE, no DOM.

import type { CellInput } from './groundCell.js';
import type { Rect } from './groundStore.js';
import { DECK_BLEND_M, BANK_SIDE_MAX_M } from './surface.js';
import { RAIL_VIADUCTS, CAP_M } from './railViaducts.js';
import { unitX, unitY, type Grd2Decoded } from './groundV2Format.js';
import { cappedRelief, type FloorCap } from './groundV2Caps.js';
import { v2Heights } from './groundV2Height.js';

/** Texel size of the zone, metres. */
export const V2_KEEP_RES_M = 1;
/** A worker height this far from the relief is the worker's own (decks, ramps, cuts). */
export const V2_OWN_DZ_M = 0.02;
/** The zone grows by this many texels (the worker's grid quads and fills reach past where the heights part). */
export const V2_OWN_GROW = 2;
/** The heights are compared every this many texels (each block set whole when a corner differs). */
export const V2_SAMPLE = 2;

/** A 1 m raster over a cell's rect (1: set), with a summed-area table for box queries. */
export interface V2Raster { x0: number; y0: number; res: number; nx: number; ny: number; bits: Uint8Array; sat?: Uint32Array }

function raster(rect: Rect): V2Raster {
  const nx = Math.ceil((rect[2] - rect[0]) / V2_KEEP_RES_M), ny = Math.ceil((rect[3] - rect[1]) / V2_KEEP_RES_M);
  return { x0: rect[0], y0: rect[1], res: V2_KEEP_RES_M, nx, ny, bits: new Uint8Array(nx * ny) };
}
const ix = (r: V2Raster, x: number) => Math.floor((x - r.x0) / r.res), iy = (r: V2Raster, y: number) => Math.floor((y - r.y0) / r.res);

/** Is (x, y)'s texel set (false outside the raster)? */
export function rasterAt(r: V2Raster, x: number, y: number): boolean {
  const i = ix(r, x), j = iy(r, y);
  return i >= 0 && j >= 0 && i < r.nx && j < r.ny && r.bits[j * r.nx + i] === 1;
}

/** Any set texel in the box (summed-area table, built on first use)? */
export function rasterAny(r: V2Raster, x0: number, y0: number, x1: number, y1: number): boolean {
  if (!r.sat) {
    const w = r.nx + 1, s = new Uint32Array(w * (r.ny + 1));
    for (let j = 0; j < r.ny; j++) { let row = 0; for (let i = 0; i < r.nx; i++) { row += r.bits[j * r.nx + i]; s[(j + 1) * w + i + 1] = s[j * w + i + 1] + row; } }
    r.sat = s;
  }
  const i0 = Math.max(0, ix(r, x0)), j0 = Math.max(0, iy(r, y0)), i1 = Math.min(r.nx - 1, ix(r, x1)), j1 = Math.min(r.ny - 1, iy(r, y1));
  if (i0 > i1 || j0 > j1) return false;
  const w = r.nx + 1, s = r.sat;
  return s[(j1 + 1) * w + i1 + 1] - s[j0 * w + i1 + 1] - s[(j1 + 1) * w + i0] + s[j0 * w + i0] > 0;
}

/** Is any texel set? */
export function rasterEmpty(r: V2Raster): boolean { for (let k = 0; k < r.bits.length; k++) if (r.bits[k]) return false; return true; }

function grow(r: V2Raster, n: number): void {
  for (let pass = 0; pass < n; pass++) {
    const b = r.bits, o = b.slice();
    for (let j = 0; j < r.ny; j++) for (let i = 0; i < r.nx; i++) {
      if (b[j * r.nx + i]) continue;
      if ((i > 0 && b[j * r.nx + i - 1]) || (i + 1 < r.nx && b[j * r.nx + i + 1]) || (j > 0 && b[(j - 1) * r.nx + i]) || (j + 1 < r.ny && b[(j + 1) * r.nx + i])
        || (i > 0 && j > 0 && b[(j - 1) * r.nx + i - 1]) || (i + 1 < r.nx && j > 0 && b[(j - 1) * r.nx + i + 1]) || (i > 0 && j + 1 < r.ny && b[(j + 1) * r.nx + i - 1]) || (i + 1 < r.nx && j + 1 < r.ny && b[(j + 1) * r.nx + i + 1])) o[j * r.nx + i] = 1;
    }
    r.bits = o;
  }
  r.sat = undefined;
}

/**
 * The cell's own zone: texels where the worker's surface does not stand on the surface the bake used (`caps`: the
 * register's floor caps near the cell, groundV2Caps.ts floorCapsNear, as the bake read them). Candidates are the
 * texels near a deck's stations (its widest reach plus the bank side and blend), in a cut's or a cap's box and in a
 * rail viaduct's block; each candidate is tested on the surface's own functions. Null when nothing is set.
 *
 * `workerSurface` (G2c, lane ground-v2-g2c-20261218: a file baked with FLAG_WORKER_SURFACE, on a store whose decks and
 * cuts are the bake's own): the bake stood on the worker's riding surface (groundV2Height.ts: `height` with the floor
 * caps), its mesh broken at every open cut strip's walls and portals. A texel is then the worker's own only where
 * `height` or `streetHeight` (a street under a deck's hole range) leaves that surface (a cap ring, a deck's hole), under
 * a covered passage's roof (the passage's floor surfaces lie under the baked lid), or in a rail viaduct's block. A deck's
 * ramp, its bank climb and an open cut's strip are the bake's. Without it: the G2a rule, against the capped relief,
 * every open cut strip the worker's.
 */
export function v2OwnZone(input: Pick<CellInput, 'rect' | 'surface' | 'decks' | 'cuts' | 'project'>, caps: readonly FloorCap[] = [], workerSurface = false): V2Raster | null {
  const { rect, surface } = input, z = raster(rect), cand = new Uint8Array(z.nx * z.ny);
  // The relief the bake stood on: the register's floor caps applied (groundV2BakeCell.ts). The worker's relief has them
  // only with `dryWayDecks: 'registered'`; elsewhere a cap ring is the worker's own (its streets and rails on the relief).
  const relief = workerSurface ? v2Heights(surface, input.cuts ?? [], caps).ground : cappedRelief(surface.relief, caps);
  let any = false;
  const stampBox = (x0: number, y0: number, x1: number, y1: number) => {
    const i0 = Math.max(0, ix(z, x0)), j0 = Math.max(0, iy(z, y0)), i1 = Math.min(z.nx - 1, ix(z, x1)), j1 = Math.min(z.ny - 1, iy(z, y1));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { cand[j * z.nx + i] = 1; any = true; }
  };
  for (const d of input.decks) {
    const p = d.profile, [bx0, by0, bx1, by1] = p.bbox, pad = BANK_SIDE_MAX_M + DECK_BLEND_M + 6;
    if (bx1 + pad + 40 < rect[0] || bx0 - pad - 40 > rect[2] || by1 + pad + 40 < rect[1] || by0 - pad - 40 > rect[3]) continue;
    let lx = NaN, ly = NaN;
    for (let i = 0; i < p.x.length; i++) {
      const last = i === p.x.length - 1;
      if (!last && Math.hypot(p.x[i] - lx, p.y[i] - ly) < 2) continue;
      lx = p.x[i]; ly = p.y[i];
      const w = Math.max(p.halfWidth[i], p.edges ? Math.max(p.edges.left[i], p.edges.right[i]) : 0, p.caps ? Math.max(p.caps.left[i], p.caps.right[i]) : 0) + pad;
      stampBox(lx - w, ly - w, lx + w, ly + w);
    }
  }
  for (const c of input.cuts ?? []) stampBox(c.bbox[0] - 3, c.bbox[1] - 3, c.bbox[2] + 3, c.bbox[3] + 3);
  for (const c of caps) stampBox(c.box[0] - 1, c.box[1] - 1, c.box[2] + 1, c.box[3] + 1);
  const viaducts: number[][] = [];
  for (const v of RAIL_VIADUCTS) {
    const r = [...v.ring, ...v.deck].map(input.project);
    const b = [Math.min(...r.map(q => q[0])) - CAP_M, Math.min(...r.map(q => q[1])) - CAP_M, Math.max(...r.map(q => q[0])) + CAP_M, Math.max(...r.map(q => q[1])) + CAP_M];
    if (b[2] < rect[0] || b[0] > rect[2] || b[3] < rect[1] || b[1] > rect[3]) continue;
    viaducts.push(b);
  }
  if (!any && !viaducts.length) return null;
  // Sampled at the corners of 2 × 2 texel blocks (V2_SAMPLE texels): a block is set when any corner differs.
  let set = false;
  const S = V2_SAMPLE, mx = Math.ceil(z.nx / S), my = Math.ceil(z.ny / S), at = new Int8Array((mx + 1) * (my + 1)).fill(-1);
  const differs = (a: number, b: number): number => {
    const k = b * (mx + 1) + a;
    if (at[k] < 0) {
      const x = z.x0 + a * S * z.res, y = z.y0 + b * S * z.res, r = relief(x, y);
      if (workerSurface) { const cf = surface.coverFloor(x, y, 1); at[k] = Math.abs(surface.height(x, y) - r) > V2_OWN_DZ_M || Math.abs(surface.streetHeight(x, y) - r) > V2_OWN_DZ_M || cf === cf ? 1 : 0; }
      else at[k] = Math.abs(surface.height(x, y) - r) > V2_OWN_DZ_M || Math.abs(surface.streetHeight(x, y) - r) > V2_OWN_DZ_M || Math.abs(surface.ground(x, y) - r) > V2_OWN_DZ_M || surface.cutFloor(x, y) === surface.cutFloor(x, y) ? 1 : 0;
    }
    return at[k];
  };
  for (let b = 0; b < my; b++) for (let a = 0; a < mx; a++) {
    let c = false;
    for (let j = b * S; j < Math.min(z.ny, (b + 1) * S) && !c; j++) for (let i = a * S; i < Math.min(z.nx, (a + 1) * S); i++) if (cand[j * z.nx + i]) { c = true; break; }
    if (!c || !(differs(a, b) | differs(a + 1, b) | differs(a, b + 1) | differs(a + 1, b + 1))) continue;
    for (let j = b * S; j < Math.min(z.ny, (b + 1) * S); j++) for (let i = a * S; i < Math.min(z.nx, (a + 1) * S); i++) z.bits[j * z.nx + i] = 1;
    set = true;
  }
  // A rail viaduct's passage, walls and blocks (railViaducts.ts viaductMesh draws its own land top there).
  for (const b of viaducts) {
    const i0 = Math.max(0, ix(z, b[0])), j0 = Math.max(0, iy(z, b[1])), i1 = Math.min(z.nx - 1, ix(z, b[2])), j1 = Math.min(z.ny - 1, iy(z, b[3]));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { z.bits[j * z.nx + i] = 1; set = true; }
  }
  if (!set) return null;
  grow(z, V2_OWN_GROW);
  return z;
}

export interface V2Keep {
  /** Per baked triangle: 1 = not drawn (it touches the own zone). */
  drop: Uint8Array;
  dropped: number;
  /** Where the worker keeps its own surface: the zone plus what the dropped baked triangles covered, grown one texel. */
  keep: V2Raster;
}

/** Which baked triangles the zone takes, and where the worker's surface must stay in their place. */
export function groundV2Keep(dec: Grd2Decoded, rect: Rect, zone: V2Raster): V2Keep {
  const T = dec.indices.length / 3, drop = new Uint8Array(T), keep = raster(rect);
  keep.bits.set(zone.bits);
  let dropped = 0;
  const X = (i: number) => unitX(rect, dec.u[i]), Y = (i: number) => unitY(rect, dec.v[i]);
  for (let t = 0; t < T; t++) {
    const a = dec.indices[3 * t], b = dec.indices[3 * t + 1], c = dec.indices[3 * t + 2];
    const ax = X(a), ay = Y(a), bx = X(b), by = Y(b), cx = X(c), cy = Y(c);
    // Touching: a corner, the centroid, or any texel of its box that it covers (large triangles cross the zone).
    let hit = rasterAt(zone, ax, ay) || rasterAt(zone, bx, by) || rasterAt(zone, cx, cy) || rasterAt(zone, (ax + bx + cx) / 3, (ay + by + cy) / 3);
    if (!hit && rasterAny(zone, Math.min(ax, bx, cx), Math.min(ay, by, cy), Math.max(ax, bx, cx), Math.max(ay, by, cy))) hit = coversAny(zone, ax, ay, bx, by, cx, cy);
    if (!hit) continue;
    drop[t] = 1; dropped++;
    paint(keep, ax, ay, bx, by, cx, cy);
  }
  grow(keep, 1);
  return { drop, dropped, keep };
}

/** Does the triangle cover any set texel centre (or hold a set texel's corner within it)? */
function coversAny(r: V2Raster, ax: number, ay: number, bx: number, by: number, cx: number, cy: number): boolean {
  let hit = false;
  eachTexel(r, ax, ay, bx, by, cx, cy, k => { if (r.bits[k]) hit = true; });
  return hit;
}
function paint(r: V2Raster, ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void {
  for (const [x, y] of [[ax, ay], [bx, by], [cx, cy], [(ax + bx + cx) / 3, (ay + by + cy) / 3]]) { const i = ix(r, x), j = iy(r, y); if (i >= 0 && j >= 0 && i < r.nx && j < r.ny) r.bits[j * r.nx + i] = 1; }
  eachTexel(r, ax, ay, bx, by, cx, cy, k => { r.bits[k] = 1; });
}
/** Every texel whose centre the triangle covers. */
function eachTexel(r: V2Raster, ax: number, ay: number, bx: number, by: number, cx: number, cy: number, f: (k: number) => void): void {
  const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (!d) return;
  const i0 = Math.max(0, ix(r, Math.min(ax, bx, cx))), i1 = Math.min(r.nx - 1, ix(r, Math.max(ax, bx, cx)));
  const j0 = Math.max(0, iy(r, Math.min(ay, by, cy))), j1 = Math.min(r.ny - 1, iy(r, Math.max(ay, by, cy)));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const px = r.x0 + (i + 0.5) * r.res, py = r.y0 + (j + 0.5) * r.res;
    const w1 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / d, w2 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / d;
    if (w1 >= 0 && w2 >= 0 && 1 - w1 - w2 >= 0) f(j * r.nx + i);
  }
}

/** The tight box of the set texels inside [x0, x1] × [y0, y1] (texel edges), or null when none is set. */
export function rasterBoxIn(r: V2Raster, x0: number, y0: number, x1: number, y1: number): [number, number, number, number] | null {
  if (!rasterAny(r, x0, y0, x1, y1)) return null;
  let i0 = Math.max(0, ix(r, x0)), j0 = Math.max(0, iy(r, y0)), i1 = Math.min(r.nx - 1, ix(r, x1)), j1 = Math.min(r.ny - 1, iy(r, y1));
  const X = (i: number) => r.x0 + (i + 0.5) * r.res, Y = (j: number) => r.y0 + (j + 0.5) * r.res;
  while (i0 < i1 && !rasterAny(r, X(i0), Y(j0), X(i0), Y(j1))) i0++;
  while (i1 > i0 && !rasterAny(r, X(i1), Y(j0), X(i1), Y(j1))) i1--;
  while (j0 < j1 && !rasterAny(r, X(i0), Y(j0), X(i1), Y(j0))) j0++;
  while (j1 > j0 && !rasterAny(r, X(i0), Y(j1), X(i1), Y(j1))) j1--;
  return [r.x0 + i0 * r.res, r.y0 + j0 * r.res, r.x0 + (i1 + 1) * r.res, r.y0 + (j1 + 1) * r.res];
}

/** A ring clipped to an axis-aligned box (Sutherland–Hodgman; open ring in, open ring out). */
export function clipRingToBox<P extends readonly [number, number] | [number, number]>(ring: readonly P[], b: readonly [number, number, number, number]): [number, number][] {
  let out: [number, number][] = ring.map(p => [p[0], p[1]]);
  const planes: [number, number, number][] = [[0, 1, b[0]], [0, -1, -b[2]], [1, 1, b[1]], [1, -1, -b[3]]];
  for (const [axis, sign, lim] of planes) {
    if (!out.length) break;
    const inside = (p: [number, number]) => sign * p[axis] >= lim, next: [number, number][] = [];
    for (let i = 0; i < out.length; i++) {
      const p = out[i], q = out[(i + 1) % out.length], pi = inside(p), qi = inside(q);
      if (pi) next.push(p);
      if (pi !== qi) { const t = (lim - sign * p[axis]) / (sign * (q[axis] - p[axis])); next.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
    }
    out = next;
  }
  return out;
}
