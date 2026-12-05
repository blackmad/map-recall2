/**
 * Glazing systems for late-20th-century fronts that read by bands rather than holes (added for the Academie voor
 * Theater en Dans rebuild, 2026-12-05): storey ribbons with spandrel bands, framed curtain grids, two-tier shopfronts
 * under a cantilever, punched windows on an uncut shell, and free-standing round columns.
 *
 * Conventions are nearbar-kit's: a Frame runs along the wall tangent (viewer's right seen from outside), y is up from
 * the street, `out` is metres out of the wall plane. Every part is a solid or a lean box (no back, no bottom) whose back sits on
 * or behind the wall plane, so nothing floats. Layers stand at least 5 cm apart (glass 8.5 cm out, mullions 15 cm,
 * spandrels 22 cm by default) so the coplanar-overlap audit never sees a 1-3 cm sandwich.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {leanSlab, slab, type Frame} from './nearbar-kit';

export type Col = Parameters<BuildingTools['add']>[1];
/** Glass sheets stand 8.5 cm out: clear of the wall (audit tight band 2-3 cm, near band to 8 cm) and 6.5 cm behind the bars. */
const GLASS_OUT = 0.085;

/**
 * Glass sheet whose front stands `out` metres proud, drawn as a lean box running back to the wall plane (front, top and
 * sides; no back or bottom). A lone plane on a wall that is not axis-aligned is a thick component with four open edges
 * to the GLB audit and a see-through slit from oblique views; the box closes both, the sides reading as the reveal.
 */
export function glassPane(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, col: Col, out = GLASS_OUT): void {
  leanSlab(b, f, t, y, w, h, out, col);
}

/** Evenly spaced positions from t0 to t1 inclusive, the span divided into round((t1 - t0) / pitch) equal parts (at least one). */
export function divisions(t0: number, t1: number, pitch: number): number[] {
  if (!(t1 > t0) || !(pitch > 0)) return [];
  const n = Math.max(1, Math.round((t1 - t0) / pitch));
  return Array.from({length: n + 1}, (_, i) => t0 + (t1 - t0) * i / n);
}

/** Bar centres from divisions(), the end bars pulled in by half a bar so no member hangs past the span (or its wall's edge). */
function barsWithin(t0: number, t1: number, pitch: number, bar: number): number[] {
  return divisions(t0, t1, pitch).map(t => Math.min(t1 - bar / 2, Math.max(t0 + bar / 2, t)));
}

export type RibbonOpts = {
  t0: number; t1: number;
  /** Bottom of the first storey band and the storey pitch. */
  y0: number; storeyH: number; storeys: number;
  /** Height of the opaque band at the bottom of each storey; the rest of the storey is glass. */
  spandrelH: number;
  mullionPitch: number;
  glass: Col; mullion: Col; spandrel: Col;
  /** Clip every storey at this height (a parapet or coping above). */
  topY?: number;
  /** Projection of the spandrel bands (default 0.22 m) and the mullions (0.15 m). */
  spandrelOut?: number; mullionOut?: number;
  /** Dark casement frames inside a glass field: every `every`-th bay, staggered per storey. */
  casement?: {every: number; col: Col; w: number; h: number};
};

/**
 * Storey ribbons: per storey an opaque spandrel band, then a glass ribbon divided by mullions. Returns the number of
 * storeys drawn (storeys whose glass would be shorter than 0.6 m under `topY` are dropped).
 */
export function ribbonStoreys(b: BuildingTools, f: Frame, o: RibbonOpts): number {
  const w = o.t1 - o.t0, mid = (o.t0 + o.t1) / 2, top = o.topY ?? Infinity;
  const sOut = o.spandrelOut ?? 0.22, mOut = o.mullionOut ?? 0.15;
  const mullions = barsWithin(o.t0, o.t1, o.mullionPitch, 0.07);
  let drawn = 0;
  for (let k = 0; k < o.storeys; k++) {
    const y = o.y0 + k * o.storeyH, gy = y + o.spandrelH, gTop = Math.min(y + o.storeyH, top);
    if (gTop - gy < 0.6) break;
    slab(b, f, mid, y, w, o.spandrelH, sOut, o.spandrel);
    glassPane(b, f, mid, gy, w, gTop - gy, o.glass);
    for (const t of mullions) leanSlab(b, f, t, gy, 0.07, gTop - gy, mOut, o.mullion);
    if (o.casement) {
      const c = o.casement;
      for (let i = (k % 2); i < mullions.length - 1; i += c.every) {
        const ct = (mullions[i] + mullions[i + 1]) / 2, cy = gy + Math.max(0.15, (gTop - gy - c.h) / 2), ch = Math.min(c.h, gTop - gy - 0.3);
        if (ch < 0.4) continue;
        for (const s of [-1, 1]) leanSlab(b, f, ct + s * (c.w / 2 - 0.035), cy, 0.07, ch, mOut, c.col);
        for (const yy of [cy, cy + ch - 0.07]) leanSlab(b, f, ct, yy, c.w, 0.07, mOut, c.col);
      }
    }
    drawn++;
  }
  return drawn;
}

export type GridOpts = {
  t0: number; t1: number; y0: number; y1: number;
  colPitch: number; rowYs: number[];
  glass: Col; frame: Col;
  /** Frame member width (default 0.09 m) and projection (default 0.15 m). */
  bar?: number; out?: number;
  /** Opaque band at each row line (a floor edge seen through the grid), drawn as a deeper strip. */
  floorBand?: {h: number; col: Col};
};

/** Framed curtain grid: one glass panel over the whole field, vertical frames at `colPitch`, horizontal frames at `rowYs`. */
export function curtainGrid(b: BuildingTools, f: Frame, o: GridOpts): void {
  const w = o.t1 - o.t0, mid = (o.t0 + o.t1) / 2, bar = o.bar ?? 0.09, out = o.out ?? 0.15;
  glassPane(b, f, mid, o.y0, w, o.y1 - o.y0, o.glass);
  for (const t of barsWithin(o.t0, o.t1, o.colPitch, bar)) leanSlab(b, f, t, o.y0, bar, o.y1 - o.y0, out, o.frame);
  for (const y of [o.y0, ...o.rowYs, o.y1 - bar]) {
    if (o.floorBand && y > o.y0 && y < o.y1 - bar) slab(b, f, mid, y - o.floorBand.h / 2, w, o.floorBand.h, out + 0.06, o.floorBand.col);
    else leanSlab(b, f, mid, y, w, bar, out, o.frame);
  }
}

export type ShopfrontOpts = {
  t0: number; t1: number;
  /** Timber or stone plinth, lower glazing, opaque band, upper (clerestory) glazing; heights stack from y = 0. */
  plinthH: number; lowerH: number; bandH: number; upperH: number;
  lowerPitch: number; upperPitch: number;
  glass: Col; frame: Col; band: Col; plinth: Col;
  /** Door leaves (centre t, width) drawn as dark panels in the lower tier. */
  doors?: {t: number; w: number; col: Col}[];
};

/** Two-tier shopfront: plinth, mullioned lower glazing, a solid band, mullioned clerestory, a head frame. Returns its top. */
export function twoTierShopfront(b: BuildingTools, f: Frame, o: ShopfrontOpts): number {
  const w = o.t1 - o.t0, mid = (o.t0 + o.t1) / 2;
  const yL = o.plinthH, yB = yL + o.lowerH, yU = yB + o.bandH, yTop = yU + o.upperH;
  slab(b, f, mid, 0, w, o.plinthH, 0.12, o.plinth);
  glassPane(b, f, mid, yL, w, o.lowerH, o.glass);
  slab(b, f, mid, yB, w, o.bandH, 0.22, o.band);
  glassPane(b, f, mid, yU, w, o.upperH, o.glass);
  for (const t of barsWithin(o.t0, o.t1, o.lowerPitch, 0.09)) leanSlab(b, f, t, yL, 0.09, o.lowerH, 0.15, o.frame);
  for (const t of barsWithin(o.t0, o.t1, o.upperPitch, 0.08)) leanSlab(b, f, t, yU, 0.08, o.upperH, 0.15, o.frame);
  leanSlab(b, f, mid, yU + o.upperH * 0.55, w, 0.07, 0.15, o.frame);
  slab(b, f, mid, yTop, w, 0.18, 0.12, o.frame);
  for (const d of o.doors ?? []) slab(b, f, d.t, yL, d.w, Math.min(2.4, o.lowerH - 0.1), 0.15, d.col);
  return yTop + 0.18;
}

export type PunchedOpts = {ts: number[]; ys: number[]; w: number; h: number; glass: Col; frame: Col; sill?: Col; transomAt?: number; split?: boolean};

/** Punched windows laid on an uncut wall: a frame surround, the glass a little behind its face, an optional sill and transom. */
export function punchedWindows(b: BuildingTools, f: Frame, o: PunchedOpts): number {
  let n = 0;
  for (const y of o.ys) for (const t of o.ts) {
    slab(b, f, t, y - 0.08, o.w + 0.16, o.h + 0.16, 0.06, o.frame);
    glassPane(b, f, t, y, o.w, o.h, o.glass, 0.12);
    if (o.split) leanSlab(b, f, t, y, 0.06, o.h, 0.18, o.frame);
    if (o.transomAt !== undefined) leanSlab(b, f, t, y + o.h * o.transomAt, o.w, 0.06, 0.18, o.frame);
    if (o.sill) slab(b, f, t, y - 0.16, o.w + 0.3, 0.09, 0.24, o.sill);
    n++;
  }
  return n;
}

/** Free-standing round columns (pilotis) from y0 to y1 at plan points (x, z). */
export function roundColumns(b: BuildingTools, pts: [number, number][], y0: number, y1: number, r: number, col: Col, segments = 12): void {
  for (const [x, z] of pts) {
    const g = new T.CylinderGeometry(r, r, y1 - y0, segments, 1, true);
    b.add(g, col, x, (y0 + y1) / 2, z);
  }
}
