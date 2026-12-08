import type {BuildingTools} from './cultural-builders';
import {roofHeightAt, slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {longBand, mergeGableHalves, type P2, type Src, type WallGeom} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {levelToCommonGround, snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import type {FR} from './modern-front-kit';

export const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  walnut: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

export type Surface = {type: string; rings: number[][][]};
export type MultiPandSrc = {
  surfaces: Surface[];
  nativeRing: number[][];
  nativeRings: number[][][];
  surfacePand: number[];
  bagId: string;
  extraBagIds: string[];
  groundsNAP?: number[];
};

export const R1: [number, number] = [4.35, 6.75];
export const R2: [number, number] = [7.45, 9.55];
export const R3: [number, number] = [10.25, 11.85];
export const RG: [number, number] = [1.30, 3.85];

export const SASH = (cols = 2, back?: Col): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05], ...(back ? {back} : {})});
export const RIBBON = (cols = 3, rows = 1): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.frame, cols, rows});
export const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
export const SHOP = (cols = 3, back?: Col): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15], ...(back ? {back} : {})});
export const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

/**
 * Strip collinear intermediate vertices on vertical wall edges (T-junction vertices added by
 * 3DBAG/weldTJunctions where a neighbour's lower roof or stoop meets a taller wall), so
 * `wallInfo` does not mistake a mid-wall T-junction for `stepTop` and leave upper storeys unglazed.
 */
export function stripCollinearVerticals(surfaces: Surface[]): Surface[] {
  return surfaces.map(sf => {
    if (sf.type !== 'WallSurface' || sf.rings.length !== 1 || sf.rings[0].length <= 4) return sf;
    const r = sf.rings[0];
    const kept: number[][] = [];
    for (let i = 0; i < r.length; i++) {
      const a = r[(i - 1 + r.length) % r.length], p = r[i], c = r[(i + 1) % r.length];
      const sameA = Math.hypot(p[0] - a[0], p[2] - a[2]) < 0.03;
      const sameC = Math.hypot(p[0] - c[0], p[2] - c[2]) < 0.03;
      const betweenY = (p[1] > Math.min(a[1], c[1]) + 0.05) && (p[1] < Math.max(a[1], c[1]) - 0.05);
      if (sameA && sameC && betweenY) continue;
      kept.push(p);
    }
    return kept.length >= 4 ? {...sf, rings: [kept]} : sf;
  });
}

/** Shared multi-pand shell preprocessing matching the Centrum ensemble conventions. */
export function prepareEnsembleShell(raw0: MultiPandSrc, levelGround = false): MultiPandSrc {
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const levelled = levelGround && raw0.groundsNAP
    ? levelToCommonGround(dd.surfaces as never, dd.pands, raw0.groundsNAP, 0.55)
    : dd.surfaces;
  const feet = (levelled as Surface[]).map(f => ({
    ...f,
    rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p))),
  }));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const welded = weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as Surface[];
  const surfaces = stripCollinearVerticals(welded);
  return {...raw0, surfacePand: pandOf, surfaces};
}

/** Stone stoop platform with cap slab and dark iron handrails. */
export function drawStoop(tools: BuildingTools, F: FR, s: number, w = 2.0, h = 1.25, d = 1.35, rail = true) {
  slab(tools, F.f, s, 0, w, h, d, C.plinth, -0.24);
  slab(tools, F.f, s, h, w + 0.08, 0.14, d + 0.05, C.stone, -0.24);
  if (rail) {
    slab(tools, F.f, s - w * 0.45, h + 0.14, 0.08, 0.78, 0.08, C.walnut, d - 0.30);
    slab(tools, F.f, s + w * 0.45, h + 0.14, 0.08, 0.78, 0.08, C.walnut, d - 0.30);
    slab(tools, F.f, s, h + 0.88, w * 0.94, 0.07, 0.07, C.walnut, d - 0.30);
  }
}

/** Deep classical cornice with optional console brackets and hoist beam. */
export function drawCornice(tools: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, col: Col = C.stone, consoles = 0, hoistS?: number) {
  longBand(tools, F, s0 + 0.04, s1 - 0.04, y0, y1, 0.32, col);
  if (consoles > 0) {
    const step = (s1 - s0) / consoles;
    for (let k = 0; k < consoles; k++) {
      slab(tools, F.f, s0 + (k + 0.5) * step, y0 - 0.38, 0.22, 0.42, 0.30, col, -0.06);
    }
  }
  if (hoistS !== undefined) {
    slab(tools, F.f, hoistS, y1 + 0.04, 0.16, 0.16, 0.95, C.walnut, -0.06);
  }
}

/** Sandstone scroll cheeks, crown pediment, optional loft shutter & hoist beam on a neck/bell gable. */
export function drawGableTrim(tools: BuildingTools, F: FR, sg: number, yb: number, wg: number, yp: number, col: Col = C.stone, withShutter = true) {
  slab(tools, F.f, sg - wg * 0.45, yb, 0.48, (yp - yb) * 0.55, 0.28, col, 0.0);
  slab(tools, F.f, sg + wg * 0.45, yb, 0.48, (yp - yb) * 0.55, 0.28, col, 0.0);
  slab(tools, F.f, sg, yp - 0.50, 1.60, 0.52, 0.28, col, 0.0);
  if (withShutter) {
    slab(tools, F.f, sg, yb + 0.65, 0.85, 1.25, 0.16, C.charcoal, 0.0);
  }
  slab(tools, F.f, sg, yp + 0.05, 0.16, 0.16, 0.95, C.walnut, 0.0);
}

/**
 * Return true if an unmeasured wall should be left plain (no inferred/zoned windows):
 * too narrow/short, or blocked in front (within 2.8 m) by another building/annex roof
 * (lightwells, un-dropped seams, or walls standing behind/above a low annex roof).
 */
export function isBlockedOrNarrowWall(surfaces: Surface[], w: WallGeom, minLen = 2.6, clearM = 2.8): boolean {
  if (w.len < minLen || w.yt - w.yb < 3.4) return true;
  for (const d of [0.4, 1.0, 1.8, clearM]) {
    const rh = roofHeightAt(surfaces as never, w.cx + w.n[0] * d, w.cz + w.n[1] * d);
    if (rh !== null && rh > w.yb + 0.4) return true;
  }
  return false;
}

/**
 * Like `isBlockedOrNarrowWall`, also checks left/right flanks along the wall tangent so a wide
 * courtyard wall partially tucked behind an adjacent rear wing does not place zoned windows behind it.
 */
export function isBlockedAlongWall(surfaces: Surface[], w: WallGeom, minLen = 3.2, clearM = 2.8): boolean {
  if (isBlockedOrNarrowWall(surfaces, w, minLen, clearM)) return true;
  const tx = w.n[1], tz = -w.n[0];
  for (const u of [-0.35, 0.35]) {
    const px = w.cx + tx * (u * w.len), pz = w.cz + tz * (u * w.len);
    for (const d of [0.4, 1.0, 1.8, clearM]) {
      const rh = roofHeightAt(surfaces as never, px + w.n[0] * d, pz + w.n[1] * d);
      if (rh !== null && rh > w.yb + 0.4) return true;
    }
  }
  return false;
}
