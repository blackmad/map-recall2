/**
 * Low-poly 2.5D architectural geometry builder for `ElevationBlueprint`.
 *
 * Key design choices:
 *  - Front walls are partitioned on an exact 2D grid of opening & contact-shadow cuts -> ZERO coplanar
 *    wall-behind-window overlap, ZERO z-fighting, and real 18-24 cm deep recessed reveals.
 *  - Baked geometric contact shading (dark soffits/jambs inside openings, shadow bands directly in the wall
 *    mesh under cornices, balconies, erkers, and heavy bands) -> crisp architectural depth with zero textures.
 *  - Native `cityLook` material buckets (`materialSlot` + `tintSource: 'measured'`), directly consumable by
 *    `writeChunkGlb`, `trimPartyWalls`, `pano-view.ts`, and the live browser 3D engine.
 *  - Unified Ground-Floor Retail Slots supporting both Mode A (photo-faithful) and Mode B (gameplay-legible),
 *    plus `GroundFloorDraw` export (`src/canalRecall/groundFloor/types.ts`).
 */
import * as T from 'three';
import {metreBoxUvs, paneUvs} from '../../../scripts/canalhouse-recipes/export-glb.ts';
import {canalhouseRoofUvs} from '../canalhouseRoofMaterials.ts';
import type {Bucket, BucketMap, P2} from '../streetChunks/types.ts';
import type {GroundFloorDraw} from '../groundFloor/types.ts';
import {
  buildRetailOpening,
  buildRetailSignAndAwning,
  exportGroundFloorDraw,
} from './retailGeometry.ts';
export {exportGroundFloorDraw};
import type {
  BalconySpec,
  BandSpec,
  BlueprintOpening,
  BlueprintPalette,
  BlueprintRetailHost,
  CorniceSpec,
  CrownSpec,
  DormerSpec,
  ErkerSpec,
  GroundRunSpec,
  HeadShape,
  RetailMode,
  RoofMaterialKind,
  RoofSpec,
  StoreyRowSpec,
  WallSlotKind,
  WallZoneSpec,
} from './types.ts';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round3 = (v: number) => Math.round(v * 1000) / 1000;

export function parseHex(hex: string): [number, number, number] {
  const s = hex.replace('#', '').trim();
  const v = parseInt(s.length === 3 ? s.split('').map(c => c + c).join('') : s, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function toHex([r, g, b]: [number, number, number]): string {
  return '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
}

export function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = parseHex(hex);
  return toHex([r * factor, g * factor, b * factor]);
}

export function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a), [br, bg, bb] = parseHex(b);
  return toHex([ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t]);
}

export function lumaOf(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function wallSlotOf(kind?: WallSlotKind | 'stone' | 'frame' | 'paint' | 'door'): string {
  if (!kind || kind === 'brick' || kind === 'painted-brick') return 'brick';
  return kind;
}

export function roofSlotOf(mat?: RoofMaterialKind): string {
  if (!mat || mat === 'slate' || mat === 'zinc') return 'slate';
  if (mat === 'bitumen') return 'bitumen';
  return 'roofTile';
}

export const DEFAULT_ROOF_HEX: Record<RoofMaterialKind, string> = {
  slate: '#4b5058',
  'black-tile': '#393b3f',
  'red-tile': '#8f4a36',
  zinc: '#7d838a',
  bitumen: '#585a60',
};

/** Local wall frame inside chunk coordinates (`x` along chunk uRD, `y` up, `z` along chunk nRD). */
export interface WallBasis {
  /** Left endpoint [x, z] in chunk coordinates. */
  a: P2;
  /** Right endpoint [x, z] in chunk coordinates. */
  b: P2;
  /** Length W = |b - a|. */
  W: number;
  /** Unit tangent along the wall from a -> b in XZ. */
  tx: number;
  tz: number;
  /** Unit outward normal in XZ (toward street). */
  nx: number;
  nz: number;
}

export function makeWallBasis(a: P2, b: P2, outwardHint?: P2): WallBasis {
  const dx = b[0] - a[0], dz = b[1] - a[1], W = Math.hypot(dx, dz) || 1;
  let tx = dx / W, tz = dz / W;
  // In right-handed (x, y, z) where +x is right and +y is up, front normal (+out) is (-tz, +tx) or (+tz, -tx):
  // Test with a=(0,0), b=(1,0) => tx=1, tz=0; outward should be +z => nx=0, nz=+1 => (nx, nz) = (-tz, tx)!
  let nx = -tz, nz = tx;
  if (outwardHint && nx * outwardHint[0] + nz * outwardHint[1] < 0) {
    // Flip direction so tangent runs left-to-right when looking at the wall from outside.
    return makeWallBasis(b, a, outwardHint);
  }
  return {a, b, W, tx, tz, nx, nz};
}

/** Deterministic bucket accumulator in chunk coordinates, ready for `writeChunkGlb`. */
export class ChunkSoupBuilder {
  readonly buckets: BucketMap = new Map();
  private whitePoint?: string;

  constructor(whitePoint?: string) {
    this.whitePoint = whitePoint;
  }

  private bucket(slot: string, hex: string, surface: string, measured = true): Bucket {
    // Live-game CityLook PBR calibration:
    //  1. Lift dark photo-sampled glass gently toward Amsterdam sky-blue/grey so panes match Old Kit & building-types.
    //  2. Floor near-black overcast brick/paint slightly (luma >= 0.14) so dark Dutch walls don't crush to void in shade.
    //  3. Quantize minor RGB deltas (±2% walls/stone/paint, ±4% glass) so chunks emit ~35-65 draw calls instead of 350+.
    let adjHex = hex;
    let cleanHex: string;
    if (slot === 'glass') {
      // Curated neutral-cool Amsterdam glass luminance ramp (6 stops):
      // eliminates independent per-channel RGB quantization drift that turned slate glass into violet or teal!
      if (lumaOf(adjHex) < 0.42) adjHex = mixHex(adjHex, '#485a68', 0.28);
      const GLASS_RAMP = ['#29343e', '#323f4a', '#3c4b58', '#485866', '#586977', '#6c7e8c'];
      const lum = clamp(lumaOf(adjHex), 0.14, 0.56);
      const idx = clamp(Math.round(((lum - 0.14) / 0.42) * (GLASS_RAMP.length - 1)), 0, GLASS_RAMP.length - 1);
      cleanHex = GLASS_RAMP[idx];
    } else {
      if ((slot === 'brick' || slot === 'paint') && lumaOf(adjHex) < 0.14) {
        adjHex = mixHex(adjHex, '#383838', 0.32);
      } else if (slot === 'brick') {
        // Gently tame over-saturated orange-red brick drift into weathered Amsterdam umber-terracotta
        const [br, bg, bb] = parseHex(adjHex);
        if (br > 118 && br - bg > 36 && br - bb > 52) {
          adjHex = mixHex(adjHex, '#5d4a42', 0.20);
        }
      } else if (slot === 'frame' && lumaOf(adjHex) > 0.84) {
        // Soften blazing pure-white PVC glare into realistic painted Dutch off-white timber
        adjHex = mixHex(adjHex, '#d6cfc2', 0.45);
      }
      const step = 12;
      const [r, g, b] = parseHex(adjHex);
      const q = (v: number) => (v >= 250 ? 255 : Math.min(255, Math.round(v / step) * step));
      cleanHex = toHex([q(r), q(g), q(b)]).toLowerCase();
    }
    // Gentle overcast whitePoint ONLY for crushed very-dark bricks (luma < 0.22) without an explicit strip whitePoint:
    // preserves authentic dark brown / plum Amsterdam brick instead of blowing it out to bright orange-red!
    const wp = measured && slot === 'brick'
      ? (this.whitePoint ?? (lumaOf(cleanHex) < 0.22 ? '#dcdad6' : undefined))
      : undefined;
    const key = `${cleanHex.replace('#', '')}_${slot}${measured ? '_measured' : ''}${wp ? `_wp${wp.replace('#', '')}` : ''}`;
    let bkt = this.buckets.get(key);
    if (!bkt) {
      bkt = {
        key,
        slot,
        tint: cleanHex,
        surface,
        positions: [],
        normals: [],
        uvs: [],
        ...(measured ? {tintSource: 'measured' as const} : {}),
        ...(wp ? {tintWhitePoint: wp} : {}),
      };
      this.buckets.set(key, bkt);
    }
    return bkt;
  }

  /** Push one triangle (CCW when viewed from outside) in chunk XYZ coordinates. */
  tri(slot: string, hex: string, surface: string, p0: [number, number, number], p1: [number, number, number], p2: [number, number, number], uvMode: 'box' | 'pane' | 'roof' = 'box', customUvs?: [number, number, number, number, number, number], measured = true) {
    const e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e1z = p1[2] - p0[2];
    const e2x = p2[0] - p0[0], e2y = p2[1] - p0[1], e2z = p2[2] - p0[2];
    const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-8) return;
    const b = this.bucket(slot, hex, surface, measured);
    const pos = [p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]];
    b.positions.push(...pos);
    const ux = nx / nl, uy = ny / nl, uz = nz / nl;
    b.normals.push(ux, uy, uz, ux, uy, uz, ux, uy, uz);
    if (customUvs) {
      b.uvs.push(...customUvs);
    } else if (uvMode === 'pane') {
      b.uvs.push(...paneUvs(pos));
    } else if (uvMode === 'roof') {
      const rnx = uy < 0 ? -ux : ux, rny = uy < 0 ? -uy : uy, rnz = uy < 0 ? -uz : uz;
      let ax = rnz, az = -rnx;
      const al = Math.hypot(ax, az);
      if (al < 1e-5) { ax = 1; az = 0; } else { ax /= al; az /= al; }
      const bx = rny * az, by = rnz * ax - rnx * az, bz = -rny * ax;
      const bl = Math.hypot(bx, by, bz) || 1;
      for (const pt of [p0, p1, p2]) {
        b.uvs.push(pt[0] * ax + pt[2] * az, (pt[0] * bx + pt[1] * by + pt[2] * bz) / bl);
      }
    } else {
      b.uvs.push(...metreBoxUvs(pos));
    }
  }

  /** Push a CCW quad (p0, p1, p2, p3). */
  quad(slot: string, hex: string, surface: string, p0: [number, number, number], p1: [number, number, number], p2: [number, number, number], p3: [number, number, number], uvMode: 'box' | 'pane' | 'roof' = 'box', measured = true) {
    if (uvMode === 'pane') {
      this.tri(slot, hex, surface, p0, p1, p2, 'pane', [0, 0, 1, 0, 1, 1], measured);
      this.tri(slot, hex, surface, p0, p2, p3, 'pane', [0, 0, 1, 1, 0, 1], measured);
    } else {
      this.tri(slot, hex, surface, p0, p1, p2, uvMode, undefined, measured);
      this.tri(slot, hex, surface, p0, p2, p3, uvMode, undefined, measured);
    }
  }

  /** Wall-local point `(t, y, out)` -> chunk XYZ. */
  pt(F: WallBasis, t: number, y: number, out: number): [number, number, number] {
    return [F.a[0] + F.tx * t + F.nx * out, y, F.a[1] + F.tz * t + F.nz * out];
  }

  /** Front-facing (+out) rectangle on wall `F`. */
  wallQuad(F: WallBasis, t0: number, t1: number, y0: number, y1: number, out: number, slot: string, hex: string, surface: string, uvMode: 'box' | 'pane' | 'roof' = 'box', measured = true) {
    if (t1 - t0 < 1e-4 || y1 - y0 < 1e-4) return;
    this.quad(slot, hex, surface, this.pt(F, t0, y0, out), this.pt(F, t1, y0, out), this.pt(F, t1, y1, out), this.pt(F, t0, y1, out), uvMode, measured);
  }

  /** Solid box on wall `F` over `[t0, t1] × [y0, y1] × [out0, out1]`. */
  wallBox(
    F: WallBasis,
    t0: number,
    t1: number,
    y0: number,
    y1: number,
    out0: number,
    out1: number,
    slot: string,
    hex: string,
    surface: string,
    skip: Partial<Record<'front' | 'back' | 'left' | 'right' | 'top' | 'bottom', boolean>> = {},
    shadeSides = false,
  ) {
    if (t1 - t0 < 1e-4 || y1 - y0 < 1e-4 || out1 - out0 < 1e-4) return;
    const p = (t: number, y: number, o: number) => this.pt(F, t, y, o);
    const sideHex = shadeSides ? shadeHex(hex, 0.88) : hex;
    const botHex = shadeSides ? shadeHex(hex, 0.68) : hex;
    const topHex = shadeSides ? shadeHex(hex, 1.04) : hex;
    if (!skip.front) this.quad(slot, hex, surface, p(t0, y0, out1), p(t1, y0, out1), p(t1, y1, out1), p(t0, y1, out1));
    if (!skip.back) this.quad(slot, hex, surface, p(t1, y0, out0), p(t0, y0, out0), p(t0, y1, out0), p(t1, y1, out0));
    if (!skip.left) this.quad(slot, sideHex, surface, p(t0, y0, out0), p(t0, y0, out1), p(t0, y1, out1), p(t0, y1, out0));
    if (!skip.right) this.quad(slot, sideHex, surface, p(t1, y0, out1), p(t1, y0, out0), p(t1, y1, out0), p(t1, y1, out1));
    if (!skip.top) this.quad(slot, topHex, surface, p(t0, y1, out1), p(t1, y1, out1), p(t1, y1, out0), p(t0, y1, out0));
    if (!skip.bottom) this.quad(slot, botHex, surface, p(t0, y0, out0), p(t1, y0, out0), p(t1, y0, out1), p(t0, y0, out1));
  }

  /** Extruded 2D polygon `[t, y][]` on wall `F` from `out0` to `out1` (handles arbitrary gables, battered piers, crowns!). */
  wallPoly(F: WallBasis, pts: [number, number][], out0: number, out1: number, slot: string, hex: string, surface: string, skipBack = false, holes: [number, number][][] = []) {
    if (pts.length < 3) return;
    const contour = pts.map(([t, y]) => new T.Vector2(t, y));
    // Ensure CCW contour for ShapeUtils
    let area = 0;
    for (let i = 0; i < contour.length; i++) {
      const a = contour[i], b = contour[(i + 1) % contour.length];
      area += a.x * b.y - b.x * a.y;
    }
    const ccw = area >= 0 ? contour : [...contour].reverse();
    const holeVecs = holes.map(h => {
      const v = h.map(([t, y]) => new T.Vector2(t, y));
      let ha = 0;
      for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length]; ha += a.x * b.y - b.x * a.y; }
      return ha <= 0 ? v : [...v].reverse();
    });
    const allPts: T.Vector2[] = [...ccw, ...holeVecs.flat()];
    const faces = T.ShapeUtils.triangulateShape(ccw, holeVecs);
    for (const [i0, i1, i2] of faces) {
      const a = allPts[i0], b = allPts[i1], c = allPts[i2];
      // Front face (+out)
      this.tri(slot, hex, surface, this.pt(F, a.x, a.y, out1), this.pt(F, b.x, b.y, out1), this.pt(F, c.x, c.y, out1));
      if (!skipBack) {
        this.tri(slot, hex, surface, this.pt(F, a.x, a.y, out0), this.pt(F, c.x, c.y, out0), this.pt(F, b.x, b.y, out0));
      }
    }
    // Side walls along contour edges
    const sideHex = shadeHex(hex, 0.84);
    if (out1 - out0 > 1e-4) {
      for (let i = 0; i < ccw.length; i++) {
        const a = ccw[i], b = ccw[(i + 1) % ccw.length];
        if (Math.hypot(b.x - a.x, b.y - a.y) < 1e-4) continue;
        this.quad(slot, sideHex, surface, this.pt(F, a.x, a.y, out0), this.pt(F, b.x, b.y, out0), this.pt(F, b.x, b.y, out1), this.pt(F, a.x, a.y, out1));
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Opening expansion, mirroring, and arch geometry
// ---------------------------------------------------------------------------------------------------------------------

export function expandStoreyRows(rows: StoreyRowSpec[] | undefined): BlueprintOpening[] {
  if (!rows?.length) return [];
  const out: BlueprintOpening[] = [];
  for (const r of rows) {
    r.bays.forEach((c, idx) => {
      const w = Array.isArray(r.width) ? r.width[idx] ?? r.width[0] : r.width;
      const [y0, y1] = r.bayY?.[idx] ?? [r.y0, r.y1];
      out.push({
        t0: c - w / 2,
        t1: c + w / 2,
        tUnits: 'frac',
        y0,
        y1,
        kind: r.bayKind?.[idx] ?? r.kind ?? 'window',
        head: r.bayHead?.[idx] ?? r.head ?? 'flat',
        panes: r.bayPanes?.[idx] ?? r.panes,
        transomAt: r.transomAt,
        toplightCols: r.toplightCols,
        recessM: r.recessM,
        frameW: r.frameW,
        frameColour: r.frameColour,
        sill: r.sill,
        archRing: r.bayHead?.[idx] === 'flat' && r.head !== 'flat' ? undefined : r.archRing,
        surround: r.baySurround?.[idx] ?? r.surround,
        shutters: r.shutters,
        guardRail: r.guardRailBays?.includes(idx),
        glassTone: r.bayGlass?.[idx],
      });
    });
  }
  return out;
}

export function resolveOpeningMetres(o: BlueprintOpening, W: number, mirror: boolean): ResolvedOpening {
  let t0 = o.tUnits === 'm' ? o.t0 : o.t0 * W;
  let t1 = o.tUnits === 'm' ? o.t1 : o.t1 * W;
  if (mirror) { const nt0 = W - t1, nt1 = W - t0; t0 = nt0; t1 = nt1; }
  t0 = clamp(t0, 0.04, W - 0.12);
  t1 = clamp(t1, t0 + 0.12, W - 0.04);
  const w = t1 - t0, h = o.y1 - o.y0;
  const head: HeadShape = o.head ?? 'flat';
  const defaultRise = head === 'round' ? Math.min(w / 2, h * 0.30, 0.42)
    : head === 'segmental' ? Math.min(w * 0.15, 0.24, h * 0.22)
    : head === 'pointed' ? Math.min(w * 0.48, h * 0.36, 0.55)
    : 0;
  const rise = head === 'flat' || head === 'relieving' ? 0 : (o.archRiseM ?? defaultRise);
  return {
    ...o,
    t0,
    t1,
    w,
    h,
    head,
    archRiseM: rise,
    springY: o.y1 - rise,
    recessM:
      o.stoop?.flight === 'inset'
        ? Math.max(o.recessM ?? 0, o.stoop.depthM ?? 0.98)
        : (o.recessM ?? (o.kind === 'door' || o.kind === 'shop-door' ? 0.24 : o.kind === 'shop-window' ? 0.22 : 0.18)),
  };
}

export interface ResolvedOpening extends BlueprintOpening {
  w: number;
  h: number;
  head: HeadShape;
  archRiseM: number;
  springY: number;
  recessM: number;
}

/** Points along an arch from left (t0, springY) to right (t1, springY) peaking at y1. */
export function archCurve(t0: number, t1: number, springY: number, y1: number, head: HeadShape, segs = 5): [number, number][] {
  const rise = y1 - springY, w = t1 - t0, mid = (t0 + t1) / 2;
  if (rise <= 1e-3 || head === 'flat' || head === 'relieving') return [[t0, y1], [t1, y1]];
  if (head === 'pointed') {
    const out: [number, number][] = [];
    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const x = t0 + w * f;
      const d = Math.abs(f - 0.5) * 2;
      const y = springY + rise * Math.pow(1 - d, 0.72);
      out.push([x, y]);
    }
    return out;
  }
  const R = (w * w) / (8 * rise) + rise / 2;
  const cy = y1 - R;
  const out: [number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const u = -w / 2 + (w * i) / segs;
    const dy = Math.sqrt(Math.max(0, R * R - u * u));
    out.push([mid + u, cy + dy]);
  }
  return out;
}

function neutralizeGlassHex(hex: string): string {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  if (Number.isNaN(n)) return '#3d4c58';
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const lum = Math.max(38, Math.min(112, Math.round(0.299 * r + 0.587 * g + 0.114 * b)));
  const neutral = `#${[Math.round(lum * 0.92), Math.round(lum * 0.98), Math.round(Math.min(255, lum * 1.09))].map(v => v.toString(16).padStart(2, '0')).join('')}`;
  return mixHex(neutral, '#3b4a58', 0.45);
}

/** Deterministic subtle per-pane glass tint so windows don't look copy-pasted (never neon green/purple/yellow!). */
function paneGlassHex(baseGlass: string, seed: number, isUpper: boolean, override?: string): string {
  const cleanBase = neutralizeGlassHex(baseGlass);
  if (override && override.startsWith('#')) {
    return neutralizeGlassHex(override);
  }
  if (override === 'sky') return mixHex(cleanBase, '#b4c6d4', 0.35);
  if (override === 'dark') return shadeHex(cleanBase, 0.7);
  if (override === 'warm') return mixHex(cleanBase, '#c4ba9e', 0.32);
  const h = Math.abs(Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1;
  if (isUpper) {
    // Upper toplights reflect brighter sky
    return h < 0.2 ? mixHex(cleanBase, '#c2ccd4', 0.25) : mixHex(cleanBase, '#9fb0be', 0.18);
  }
  if (h < 0.16) return mixHex(cleanBase, '#9ea5aa', 0.24); // subtle pale net curtain / blind
  if (h < 0.42) return shadeHex(cleanBase, 0.82); // deeper shadowed room interior
  if (h < 0.72) return shadeHex(cleanBase, 0.92);
  return mixHex(cleanBase, '#8d9ca8', 0.14);
}

// ---------------------------------------------------------------------------------------------------------------------
// Main Facade Wall + Cutouts + Contact Shade + Architectural Details
// ---------------------------------------------------------------------------------------------------------------------

export interface ShadowRegion {
  t0: number;
  t1: number;
  y0: number;
  y1: number;
  strength: number; // e.g. 0.58 = darken wall to 58%
}

export interface FacadeBuildInput {
  F: WallBasis;
  eavesM: number;
  palette: BlueprintPalette;
  mirror: boolean;
  groundHeightM?: number;
  plinthH?: number;
  wallZones?: WallZoneSpec[];
  bands?: BandSpec[];
  openings: BlueprintOpening[];
  balconies?: BalconySpec[];
  erkers?: ErkerSpec[];
  cornice?: CorniceSpec;
  crowns?: CrownSpec[];
  roof?: RoofSpec;
  retail?: BlueprintRetailHost | null;
  groundRun?: GroundRunSpec;
  retailMode: RetailMode;
  downpipes?: boolean;
  wallAnchors?: boolean;
  pandSeed: number;
}

/** Resolve `[t0, t1]` fractional coordinates with optional horizontal mirror. */
function spanT(t0: number, t1: number, W: number, mirror: boolean): [number, number] {
  const a = mirror ? (1 - t1) * W : t0 * W;
  const b = mirror ? (1 - t0) * W : t1 * W;
  return [clamp(Math.min(a, b), 0, W), clamp(Math.max(a, b), 0, W)];
}

/** Build the complete detailed street elevation (plus crowns, roof, dormers, retail slots) into `soup`. */
export function buildDetailedElevation(soup: ChunkSoupBuilder, inp: FacadeBuildInput): {
  crownSpans: [number, number][];
  groundFloorDraw?: GroundFloorDraw;
} {
  const {F, eavesM, palette, mirror, retailMode} = inp;
  const W = F.W;
  const wallSlot = wallSlotOf(palette.wallMaterial);
  const wallHex = palette.wall;
  const groundH = inp.groundRun ? inp.groundRun.y1 : inp.retail ? inp.retail.y1 : (inp.groundHeightM ?? 0);
  const groundHex = inp.groundRun ? inp.groundRun.colour : inp.retail ? inp.retail.puiColour : (palette.groundWall ?? wallHex);
  const groundSlot = inp.groundRun ? wallSlotOf(inp.groundRun.material) : inp.retail ? wallSlotOf(inp.retail.puiMaterial) : wallSlotOf(palette.groundWallMaterial ?? palette.wallMaterial);
  const plinthH = inp.groundRun?.plinthH ?? inp.retail?.plinthH ?? inp.plinthH ?? 0;
  const plinthHex = inp.groundRun?.plinthColour ?? inp.retail?.plinthColour ?? palette.plinth ?? shadeHex(groundHex, 0.72);
  const frameHex = palette.frame ?? '#e6e2d8';
  const stoneHex = palette.stone ?? '#ded8ca';
  const bandHex = palette.band ?? stoneHex;
  const glassBase = palette.glass ?? '#5a6a74';
  const doorHex = palette.door ?? '#2d2926';
  const corniceHex = palette.cornice ?? stoneHex;

  // 1. Collect all openings on the main wall (regular + retail host openings).
  const rawOpenings: BlueprintOpening[] = [...inp.openings];
  if (inp.retail) {
    // Retail host owns ground-floor openings; drop any regular opening inside the retail band.
    const ry0 = inp.retail.y0 ?? 0, ry1 = inp.retail.y1;
    for (let i = rawOpenings.length - 1; i >= 0; i--) {
      if (rawOpenings[i].y0 < ry1 - 0.15 && rawOpenings[i].y1 > ry0) rawOpenings.splice(i, 1);
    }
    for (const ro of inp.retail.openings) {
      rawOpenings.push({
        t0: ro.t0,
        t1: ro.t1,
        tUnits: 'frac',
        y0: ro.y0,
        y1: ro.y1,
        kind: ro.kind === 'residential-door' ? 'door' : ro.kind,
        head: ro.head ?? (inp.retail.shopStyle === 'arched-arcade' ? 'round' : 'flat'),
        panes: ro.panes,
        transomAt: ro.transomAt,
        toplightCols: ro.toplightCols,
        frameColour: (() => {
          const rf = ro.frameColour ?? inp.retail.puiColour;
          return lumaOf(rf) < 0.29 && Math.abs(lumaOf(rf) - lumaOf(inp.retail.puiColour)) < 0.16
            ? mixHex(rf, '#a4a098', 0.38)
            : rf;
        })(),
        recessM: ro.recessM ?? (ro.kind === 'shop-window' || ro.kind === 'shop-door' ? 0.24 : 0.22),
        glassTone: ro.curtainColour ? `curtain:${ro.curtainColour}` : undefined,
        sill: false,
      });
    }
  }
  const facadeCeiling =
    inp.cornice && inp.cornice.style !== 'none'
      ? Math.min(eavesM, inp.cornice.y0)
      : eavesM;
  const maxOpeningTop = Math.max(groundH + 0.5, facadeCeiling - 0.14);
  const erkerBoxes = (inp.erkers ?? []).map(er => {
    const [et0, et1] = spanT(er.t0, er.t1, W, mirror);
    return {t0: et0, t1: et1, y0: er.y0, y1: er.y1};
  });
  const rawResolved = rawOpenings
    .filter(o => o.y0 < maxOpeningTop - 0.45)
    .map(o => resolveOpeningMetres({...o, y1: Math.min(o.y1, maxOpeningTop)}, W, mirror))
    .filter(o => {
      if (o.h < 0.45) return false;
      if (erkerBoxes.length && (o.kind === 'window' || o.kind === 'french')) {
        if (
          erkerBoxes.some(eb => {
            const xOv = Math.min(o.t1, eb.t1) - Math.max(o.t0, eb.t0);
            const yOv = Math.min(o.y1, eb.y1) - Math.max(o.y0, eb.y0);
            return xOv > o.w * 0.22 && yOv > 0.15;
          })
        ) {
          return false;
        }
      }
      return true;
    });

  // Strict compiler-level non-overlap invariant: doors NEVER collide with windows or duplicate doors!
  const isDoorLike = (k: BlueprintOpening['kind']) => k === 'door' || k === 'shop-door' || k === 'garage';
  const openings: ResolvedOpening[] = [];
  // Place doors first so windows trim cleanly around them with a crisp brick pier margin
  const ordered = [
    ...rawResolved.filter(o => isDoorLike(o.kind)).sort((a, b) => b.w - a.w),
    ...rawResolved.filter(o => !isDoorLike(o.kind)).sort((a, b) => b.w - a.w),
  ];
  const PIER_GAP_M = 0.16;
  for (const cand of ordered) {
    let cur = cand;
    let drop = false;
    for (const ex of openings) {
      const yOv = Math.min(cur.y1, ex.y1) - Math.max(cur.y0, ex.y0);
      if (yOv <= 0.06) continue;
      const tOv = Math.min(cur.t1, ex.t1) - Math.max(cur.t0, ex.t0);
      if (tOv <= -0.02) continue;
      if (isDoorLike(cur.kind) && isDoorLike(ex.kind)) {
        // Overlapping duplicate door -> drop smaller duplicate
        drop = true;
        break;
      }
      // Trim window back cleanly from the door (or overlapping window) leaving a crisp pier gap
      const curMid = (cur.t0 + cur.t1) / 2, exMid = (ex.t0 + ex.t1) / 2;
      let nt0 = cur.t0, nt1 = cur.t1;
      if (curMid >= exMid) nt0 = Math.max(nt0, ex.t1 + PIER_GAP_M);
      else nt1 = Math.min(nt1, ex.t0 - PIER_GAP_M);
      if (nt1 - nt0 < 0.34) {
        drop = true;
        break;
      }
      cur = {...cur, t0: nt0, t1: nt1, w: nt1 - nt0};
    }
    if (!drop) openings.push(cur);
  }

  // Architectural balcony-to-bay alignment:
  // A balcony slab sits AT OR BELOW the bottom of its walk-out French door (NEVER slicing across mid-glass!),
  // frames ONLY its covered bay(s) without clipping halfway across left/right neighbour windows,
  // and lowers the covered window cleanly into a walk-out French balcony door!
  const alignedBalconies: BalconySpec[] = (inp.balconies ?? []).map(b => {
    const [bt0, bt1] = spanT(b.t0, b.t1, W, mirror);
    const sameStorey = openings.filter(
      o => o.kind === 'window' || o.kind === 'french'
        ? Math.abs(o.y0 - b.floorY) <= 0.95 || (b.floorY >= o.y0 - 0.5 && b.floorY <= o.y1 - 0.45)
        : false,
    );
    const covered = sameStorey.filter(o => {
      const ov = Math.min(bt1, o.t1) - Math.max(bt0, o.t0);
      return ov >= o.w * 0.48;
    });
    if (!covered.length) return b;
    const minSill = Math.min(...covered.map(o => o.y0));
    const rawSlabH = b.slabH ?? 0.13;
    let belowTop = 0;
    for (const o of openings) {
      if (o.t1 > bt0 - 0.04 && o.t0 < bt1 + 0.04 && o.y0 < minSill - 0.35 && o.y1 <= minSill + 0.05) {
        const trimH =
          (o.archRing ? (o.archRing.thicknessM ?? 0.20) * 0.75 : 0) +
          (o.surround && o.surround.kind !== 'none' ? (o.surround.widthM ?? 0.10) + 0.04 : 0);
        belowTop = Math.max(belowTop, o.y1 + trimH);
      }
    }
    // Lower the balcony door gently below the storey's window sills ONLY when there is clean masonry clearance above the window below!
    const minClearFloor = belowTop > 0 ? belowTop + rawSlabH + 0.14 : groundH + 0.15;
    const floorY = +Math.min(minSill, Math.max(groundH + 0.15, minClearFloor, minSill - 0.24)).toFixed(2);
    for (const o of covered) {
      if (o.y0 > floorY) {
        o.y0 = floorY;
        o.h = o.y1 - o.y0;
        o.sill = false;
      }
      if (o.kind === 'window') o.kind = 'french';
    }
    const nonCov = sameStorey.filter(o => !covered.includes(o));
    let nt0 = Math.min(...covered.map(o => o.t0)) - 0.16;
    let nt1 = Math.max(...covered.map(o => o.t1)) + 0.16;
    for (const nb of nonCov) {
      if (nb.t1 <= Math.min(...covered.map(o => o.t0))) nt0 = Math.max(nt0, nb.t1 + 0.05);
      if (nb.t0 >= Math.max(...covered.map(o => o.t1))) nt1 = Math.min(nt1, nb.t0 - 0.05);
    }
    nt0 = clamp(nt0, 0.04, W - 0.4);
    nt1 = clamp(nt1, nt0 + 0.35, W - 0.04);
    const frac0 = mirror ? 1 - nt1 / W : nt0 / W;
    const frac1 = mirror ? 1 - nt0 / W : nt1 / W;
    return {...b, t0: +frac0.toFixed(3), t1: +frac1.toFixed(3), floorY};
  });

  // 2. Determine crown spans that break the eaves cornice.
  const crownSpans: [number, number][] = [];
  for (const c of inp.crowns ?? []) {
    if (c.breaksCornice === false) continue;
    const [ct0, ct1] = spanT(c.t0 ?? 0, c.t1 ?? 1, W, mirror);
    crownSpans.push([ct0, ct1]);
  }
  const corniceRuns = subtractIntervals([0, W], inp.cornice?.stopAtCrowns === false ? [] : crownSpans);

  // 3. Collect baked contact-shadow regions DIRECTLY on the wall grid (zero coplanar overlap!).
  const shadows: ShadowRegion[] = [];
  if (inp.cornice && inp.cornice.style !== 'none') {
    const sh = inp.cornice.shadowUnderM ?? (inp.cornice.style === 'entablature' || inp.cornice.style === 'overhang' ? 0.28 : 0.2);
    if (sh > 0.02) {
      for (const [r0, r1] of corniceRuns) {
        shadows.push({t0: r0, t1: r1, y0: Math.max(0, inp.cornice.y0 - sh), y1: inp.cornice.y0, strength: 0.62});
      }
    }
  }
  for (const b of alignedBalconies) {
    const [bt0, bt1] = spanT(b.t0, b.t1, W, mirror);
    const sh = b.shadowUnderM ?? 0.32;
    const slabBot = b.floorY - (b.slabH ?? 0.13);
    let belowTop = 0;
    for (const o of openings) {
      if (o.t1 > bt0 - 0.04 && o.t0 < bt1 + 0.04 && o.y0 < b.floorY - 0.35 && o.y1 <= b.floorY + 0.08) {
        belowTop = Math.max(belowTop, o.y1);
      }
    }
    const shBot = Math.max(belowTop > 0 ? belowTop + 0.03 : 0, slabBot - sh);
    if (slabBot - shBot > 0.02) shadows.push({t0: bt0, t1: bt1, y0: shBot, y1: slabBot, strength: 0.56});
  }
  for (const er of inp.erkers ?? []) {
    const [et0, et1] = spanT(er.t0, er.t1, W, mirror);
    const sh = er.shadowUnderM ?? 0.38;
    if (sh > 0.02) shadows.push({t0: et0, t1: et1, y0: Math.max(0, er.y0 - sh), y1: er.y0, strength: 0.56});
  }
  const visibleBands = (inp.bands ?? []).filter(b => b.y0 < facadeCeiling - 0.04 && b.y1 <= facadeCeiling + 0.02);
  for (const band of visibleBands) {
    const outM = band.outM ?? 0.06;
    const sh = band.shadowUnderM ?? (outM >= 0.05 ? 0.07 : 0);
    if (sh > 0.02) {
      const [bt0, bt1] = spanT(band.t0 ?? 0, band.t1 ?? 1, W, mirror);
      shadows.push({t0: bt0, t1: bt1, y0: Math.max(0, band.y0 - sh), y1: band.y0, strength: 0.72});
    }
  }
  for (const o of openings) {
    if (o.sill !== false && o.kind !== 'door' && o.kind !== 'shop-door' && o.kind !== 'shop-window' && o.kind !== 'garage') {
      const sh = o.sill?.shadowM ?? 0.07;
      if (sh > 0.02) shadows.push({t0: Math.max(0, o.t0 - 0.04), t1: Math.min(W, o.t1 + 0.04), y0: Math.max(0, o.y0 - (o.sill?.h ?? 0.1) - sh), y1: Math.max(0, o.y0 - (o.sill?.h ?? 0.1)), strength: 0.72});
    }
  }

  // 4. Build exact 2D grid-partitioned front wall with clean opening cutouts, flush sub-facade color zones, & baked shadow bands!
  const flushZones = (inp.wallZones ?? [])
    .filter(z => z.kind === 'rect' && (z.outM ?? 0.06) <= 0.015 && z.colour)
    .map(z => {
      const [zt0, zt1] = spanT(z.t0 ?? 0, z.t1 ?? 1, W, mirror);
      return {
        t0: zt0,
        t1: zt1,
        y0: z.y0 ?? 0,
        y1: z.y1 ?? eavesM,
        slot: z.slot ? wallSlotOf(z.slot) : wallSlot,
        hex: z.colour!,
      };
    });
  const tSet = new Set<number>([0, W]);
  const ySet = new Set<number>([0, eavesM]);
  if (plinthH > 0.02 && plinthH < eavesM) ySet.add(round3(plinthH));
  if (groundH > 0.05 && groundH < eavesM) ySet.add(round3(groundH));
  for (const fz of flushZones) {
    tSet.add(round3(clamp(fz.t0, 0, W))); tSet.add(round3(clamp(fz.t1, 0, W)));
    ySet.add(round3(clamp(fz.y0, 0, eavesM))); ySet.add(round3(clamp(fz.y1, 0, eavesM)));
  }
  for (const o of openings) {
    tSet.add(round3(o.t0)); tSet.add(round3(o.t1));
    ySet.add(round3(o.y0)); ySet.add(round3(o.y1));
    if (o.archRiseM > 1e-3) ySet.add(round3(o.springY));
  }
  for (const s of shadows) {
    tSet.add(round3(clamp(s.t0, 0, W))); tSet.add(round3(clamp(s.t1, 0, W)));
    ySet.add(round3(clamp(s.y0, 0, eavesM))); ySet.add(round3(clamp(s.y1, 0, eavesM)));
  }
  const ts = [...tSet].sort((a, b) => a - b).filter((v, i, arr) => i === 0 || v - arr[i - 1] > 1e-3);
  const ys = [...ySet].sort((a, b) => a - b).filter((v, i, arr) => i === 0 || v - arr[i - 1] > 1e-3);

  // 2D greedy rectangle merging of non-opening wall cells: identical geometry, ~8x fewer triangles!
  type CellMat = {slot: string; hex: string} | null;
  const rows = ys.length - 1, cols = ts.length - 1;
  const grid: CellMat[][] = [];
  for (let iy = 0; iy < rows; iy++) {
    const ya = ys[iy], yb = ys[iy + 1], ym = (ya + yb) / 2;
    const row: CellMat[] = [];
    for (let ix = 0; ix < cols; ix++) {
      const xa = ts[ix], xb = ts[ix + 1], xm = (xa + xb) / 2;
      const hit = openings.find(o => xm > o.t0 + 1e-4 && xm < o.t1 - 1e-4 && ym > o.y0 + 1e-4 && ym < o.y1 - 1e-4);
      if (hit) { row.push(null); continue; }
      let slot = wallSlot, hex = wallHex;
      if (plinthH > 0.02 && ym <= plinthH) { slot = 'stone'; hex = plinthHex; }
      else if (groundH > 0.05 && ym <= groundH) { slot = groundSlot; hex = groundHex; }
      for (const fz of flushZones) {
        if (xm > fz.t0 + 1e-4 && xm < fz.t1 - 1e-4 && ym > fz.y0 + 1e-4 && ym < fz.y1 - 1e-4) {
          slot = fz.slot;
          hex = fz.hex;
        }
      }
      let shade = 1;
      for (const s of shadows) {
        if (xm > s.t0 + 1e-4 && xm < s.t1 - 1e-4 && ym > s.y0 + 1e-4 && ym < s.y1 - 1e-4) {
          shade = Math.min(shade, s.strength);
        }
      }
      const finalHex = shade < 0.99 ? shadeHex(hex, shade) : hex;
      row.push({slot, hex: finalHex});
    }
    grid.push(row);
  }
  const visited: boolean[][] = Array.from({length: rows}, () => Array(cols).fill(false));
  for (let iy = 0; iy < rows; iy++) {
    for (let ix = 0; ix < cols; ix++) {
      const cell = grid[iy][ix];
      if (!cell || visited[iy][ix]) continue;
      // Expand horizontally as far as same material
      let xEnd = ix + 1;
      while (xEnd < cols && !visited[iy][xEnd] && grid[iy][xEnd]?.slot === cell.slot && grid[iy][xEnd]?.hex === cell.hex) xEnd++;
      // Expand vertically as far as the entire horizontal run matches
      let yEnd = iy + 1;
      while (yEnd < rows) {
        let ok = true;
        for (let k = ix; k < xEnd; k++) {
          if (visited[yEnd][k] || grid[yEnd][k]?.slot !== cell.slot || grid[yEnd][k]?.hex !== cell.hex) { ok = false; break; }
        }
        if (!ok) break;
        yEnd++;
      }
      for (let yy = iy; yy < yEnd; yy++) for (let xx = ix; xx < xEnd; xx++) visited[yy][xx] = true;
      soup.wallQuad(F, ts[ix], ts[xEnd], ys[iy], ys[yEnd], 0, cell.slot, cell.hex, 'wall');
    }
  }

  // Emit exact arch spandrels for arched openings so masonry meets the curve cleanly.
  for (const o of openings) {
    if (o.archRiseM <= 1e-3) continue;
    const baseSlot = groundH > 0.05 && o.y1 <= groundH + 0.05 ? groundSlot : wallSlot;
    const baseHex = groundH > 0.05 && o.y1 <= groundH + 0.05 ? groundHex : wallHex;
    const curve = archCurve(o.t0, o.t1, o.springY, o.y1, o.head, 5);
    for (let i = 0; i < curve.length - 1; i++) {
      const [x0, y0] = curve[i], [x1, y1] = curve[i + 1];
      soup.quad(baseSlot, baseHex, 'wall', soup.pt(F, x0, y0, 0), soup.pt(F, x1, y1, 0), soup.pt(F, x1, o.y1, 0), soup.pt(F, x0, o.y1, 0));
    }
  }

  // 5. Extra wall zones (battered Amsterdam School piers, spandrel panels, pilasters, quoins, stripes, downpipes).
  for (const z of inp.wallZones ?? []) {
    if (z.kind === 'rect' && (z.outM ?? 0.06) <= 0.015 && z.colour) continue; // baked flush into front wall grid
    buildWallZone(soup, F, z, W, mirror, wallHex, stoneHex, bandHex, wallSlot);
  }
  if (inp.downpipes !== false) {
    // Crisp dark zinc downpipe at left party edge (instant real-Amsterdam vertical rhythm!)
    soup.wallBox(F, 0.02, 0.095, 0, eavesM - 0.1, 0, 0.075, 'paint', '#3a3d40', 'paint', {back: true});
  }
  if (inp.wallAnchors) {
    // Classic 17th-c Dutch wrought-iron floor-tie wall anchors (muurankers) on piers between windows
    const rowTops = [...new Set(openings.filter(o => o.y0 > 2.8 && o.y1 < eavesM - 0.1).map(o => Math.round(o.y0 * 4) / 4))];
    for (const ry of rowTops) {
      const ay = ry - 0.22;
      if (ay < 2.2 || ay > eavesM - 0.35) continue;
      const nAnch = Math.max(2, Math.min(5, Math.round(W / 1.65)));
      for (let k = 0; k < nAnch; k++) {
        const ax = 0.24 + ((W - 0.48) * k) / Math.max(1, nAnch - 1);
        const hitsOp = openings.some(o => ax >= o.t0 - 0.12 && ax <= o.t1 + 0.12 && ay + 0.22 >= o.y0 && ay - 0.22 <= o.y1);
        if (hitsOp) continue;
        soup.wallBox(F, ax - 0.02, ax + 0.02, ay - 0.18, ay + 0.18, 0, 0.04, 'paint', '#242528', 'paint', {back: true});
        soup.wallBox(F, ax - 0.055, ax + 0.055, ay - 0.022, ay + 0.022, 0, 0.045, 'paint', '#242528', 'paint', {back: true});
      }
    }
  }

  // 6. Horizontal architectural bands & ground-run cap band (automatically clipped around openings & below cornice/eaves!).
  for (const b of visibleBands) {
    buildBand(soup, F, b, W, mirror, bandHex, openings);
  }
  const cap = inp.groundRun?.capBand ?? inp.retail?.capBand;
  if (cap && groundH > 0.2) {
    const capCol = cap.colour ?? stoneHex;
    soup.wallBox(F, 0, W, groundH - cap.h, groundH, 0, cap.outM ?? 0.1, 'stone', capCol, 'stone', {back: true});
  }

  // 7. Recessed openings (windows, doors, french windows, garage doors, AND retail slots!).
  let shopIdx = 0;
  for (let i = 0; i < openings.length; i++) {
    const o = openings[i];
    const wallAtO = groundH > 0.05 && (o.y0 + o.y1) / 2 <= groundH ? groundHex : wallHex;
    if ((o.kind === 'shop-window' || o.kind === 'shop-door') && inp.retail) {
      buildRetailOpening(soup, F, o, inp.retail, retailMode, shopIdx++, inp.pandSeed * 31 + i);
    } else {
      buildStandardOpening(soup, F, o, {
        wallHex: wallAtO,
        frameHex: o.frameColour ?? frameHex,
        sashHex: o.sashColour ?? o.frameColour ?? palette.sash ?? frameHex,
        stoneHex,
        archHex: palette.arch ?? shadeHex(wallAtO, 0.78),
        tympanumHex: palette.tympanum ?? shadeHex(wallAtO, 0.45),
        doorHex: o.doorColour ?? doorHex,
        glassBase,
        railHex: palette.rail ?? '#26282a',
        seed: inp.pandSeed * 97 + i * 13,
        allOpenings: openings,
      });
    }
  }

  // 8. Retail host sign slot + awning (Mode A & Mode B!).
  let groundFloorDraw: GroundFloorDraw | undefined;
  if (inp.retail) {
    buildRetailSignAndAwning(soup, F, inp.retail, W, mirror, retailMode);
    groundFloorDraw = exportGroundFloorDraw(inp.retail, W, mirror);
  }

  // 9. Continuous ground-run lettering is emitted once across the multi-plot run in compile.ts!

  // 10. Projecting balconies (clamped strictly above any windows below so brackets never touch lower glass/frames!).
  for (const b of alignedBalconies) {
    const isLightBal = b.rail === 'stone-balustrade' || (b.rail as string) === 'balustrade' || b.rail === 'solid';
    buildBalcony(
      soup,
      F,
      b,
      W,
      mirror,
      isLightBal ? (palette.stone ?? '#e4dfd4') : (palette.balcony ?? '#2e3134'),
      isLightBal ? (palette.stone ?? '#e6e1d6') : (palette.rail ?? '#222426'),
      openings,
    );
  }

  // 11. Projecting bay windows (erkers).
  for (const er of inp.erkers ?? []) {
    buildErker(soup, F, er, W, mirror, palette.erker ?? frameHex, frameHex, glassBase, palette.rail ?? '#242628', inp.pandSeed);
  }

  // 12. Profiled cornice (automatically stopped at crown spans!).
  if (inp.cornice && inp.cornice.style !== 'none') {
    for (const [r0, r1] of corniceRuns) {
      if (r1 - r0 < 0.15) continue;
      buildCorniceRun(soup, F, r0, r1, inp.cornice, corniceHex, palette.frieze ?? corniceHex);
    }
  }

  // 13. Crowns (traced gable polygons or architectural presets + attic openings + coping + ornament).
  for (let ci = 0; ci < (inp.crowns ?? []).length; ci++) {
    buildCrown(soup, F, inp.crowns![ci], W, eavesM, mirror, {
      wallSlot,
      wallHex,
      stoneHex,
      frameHex,
      glassBase,
      seed: inp.pandSeed * 53 + ci * 17,
    });
  }

  // 14. Roof (mansard / saddle / flat / hip) + dormers + chimneys!
  if (inp.roof) {
    buildFrontRoofExtras(soup, F, inp.roof, W, eavesM, mirror, palette, inp.pandSeed);
  }

  // 15. Watertight thin interior backing baffle behind front wall (stops street-height see-through rays
  // through recessed openings/curved edges with zero open boundary loops, always sitting BEHIND the deepest
  // recessed door, inset portiek staircase, or retail bay so it NEVER slices across a recessed doorway!).
  const deepGroundOps = openings.filter(o => o.y0 < groundH && o.recessM >= 0.36);
  const splitGroundBaffle = !!inp.retail || deepGroundOps.length > 0;
  const backMinY = splitGroundBaffle
    ? Math.min(eavesM - 0.1, Math.max(inp.retail?.y1 ?? 0, groundH, ...deepGroundOps.map(o => o.y1 + 0.04)))
    : 0;
  const upperBaffleFrontZ = Math.max(0.42, ...openings.filter(o => o.y0 >= backMinY - 0.05).map(o => o.recessM + 0.06));
  const groundBaffleFrontZ = Math.max(1.22, ...openings.filter(o => o.y0 < backMinY + 0.05).map(o => o.recessM + 0.08));
  if (eavesM > backMinY + 0.25 && W > 0.4) {
    soup.wallBox(F, 0.04, W - 0.04, backMinY, eavesM - 0.04, -(upperBaffleFrontZ + 0.06), -upperBaffleFrontZ, 'paint', '#1d2023', 'wall');
  }
  if (splitGroundBaffle && backMinY > 0.25 && W > 0.4) {
    soup.wallBox(F, 0.04, W - 0.04, 0, backMinY - 0.04, -(groundBaffleFrontZ + 0.06), -groundBaffleFrontZ, 'paint', '#1d2023', 'wall');
  }

  return {crownSpans, groundFloorDraw};
}

function subtractIntervals(base: [number, number], cuts: [number, number][]): [number, number][] {
  let runs: [number, number][] = [base];
  for (const [c0, c1] of cuts) {
    const next: [number, number][] = [];
    for (const [a, b] of runs) {
      if (c1 <= a + 0.02 || c0 >= b - 0.02) { next.push([a, b]); continue; }
      if (c0 > a + 0.05) next.push([a, c0]);
      if (c1 < b - 0.05) next.push([c1, b]);
    }
    runs = next;
  }
  return runs;
}

// ---------------------------------------------------------------------------------------------------------------------
// Detailed Component Builders
// ---------------------------------------------------------------------------------------------------------------------

function buildWallZone(soup: ChunkSoupBuilder, F: WallBasis, z: WallZoneSpec, W: number, mirror: boolean, wallHex: string, stoneHex: string, bandHex: string, wallSlot: string) {
  const slot = wallSlotOf(z.slot ?? 'stone');
  const col = z.colour ?? (z.kind === 'downpipe' ? '#383b3e' : stoneHex);
  const out = z.outM ?? 0.06;
  if (z.kind === 'polygon' && z.pts && z.pts.length >= 3) {
    const pts: [number, number][] = z.pts.map(([tf, y]) => [mirror ? (1 - tf) * W : tf * W, y]);
    soup.wallPoly(F, pts, 0, out, slot, col, slot);
    return;
  }
  if (z.kind === 'downpipe') {
    const t = (mirror ? 1 - (z.t ?? 0.015) : (z.t ?? 0.015)) * W;
    soup.wallBox(F, Math.max(0, t - 0.035), Math.min(W, t + 0.035), z.y0 ?? 0, z.y1 ?? 14, 0, 0.075, 'paint', col, 'paint', {back: true});
    return;
  }
  const [t0, t1] = spanT(z.t0 ?? 0, z.t1 ?? 1, W, mirror);
  const y0 = z.y0 ?? 0, y1 = z.y1 ?? 4;
  if (z.kind === 'stripes') {
    const pitch = z.pitchM ?? 0.45, sh = z.stripeM ?? 0.1;
    for (let y = y0; y + sh <= y1 + 1e-3; y += pitch) {
      soup.wallBox(F, t0, t1, y, y + sh, 0, z.outM ?? 0.055, 'stone', z.colour ?? bandHex, 'stone', {back: true});
    }
    return;
  }
  if (z.kind === 'quoins') {
    const course = 0.42, n = Math.max(2, Math.round((y1 - y0) / course)), ch = (y1 - y0) / n;
    const isLeft = (t0 + t1) / 2 < W / 2;
    for (let i = 0; i < n; i++) {
      const long = i % 2 === 0;
      const qw = (t1 - t0) * (long ? 1 : 0.65);
      const q0 = isLeft ? t0 : t1 - qw, q1 = isLeft ? t0 + qw : t1;
      soup.wallBox(F, q0, q1, y0 + i * ch + 0.02, y0 + (i + 1) * ch - 0.02, 0, out, 'stone', col, 'stone', {back: true});
    }
    return;
  }
  if (z.kind === 'pilaster') {
    soup.wallBox(F, t0, t1, y0, y1, 0, out, slot, col, slot, {back: true});
    // Base & capital
    soup.wallBox(F, Math.max(0, t0 - 0.04), Math.min(W, t1 + 0.04), y0, Math.min(y1, y0 + 0.25), 0, out + 0.03, slot, col, slot, {back: true});
    soup.wallBox(F, Math.max(0, t0 - 0.05), Math.min(W, t1 + 0.05), Math.max(y0, y1 - 0.22), y1, 0, out + 0.04, slot, col, slot, {back: true});
    return;
  }
  soup.wallBox(F, t0, t1, y0, y1, 0, out, slot === 'brick' ? wallSlot : slot, col, slot, {back: true});
}

function buildBand(soup: ChunkSoupBuilder, F: WallBasis, b: BandSpec, W: number, mirror: boolean, defaultHex: string, openings: ResolvedOpening[] = []) {
  const [t0, t1] = spanT(b.t0 ?? 0, b.t1 ?? 1, W, mirror);
  const cuts: [number, number][] = [];
  for (const o of openings) {
    if (o.y1 > b.y0 + 0.01 && o.y0 < b.y1 - 0.01) cuts.push([o.t0, o.t1]);
  }
  const runs = cuts.length ? subtractIntervals([t0, t1], cuts) : [[t0, t1] as [number, number]];
  const hex = b.colour ?? defaultHex;
  const out = b.outM ?? 0.065;
  const slot = b.slot ? wallSlotOf(b.slot) : 'stone';
  for (const [r0, r1] of runs) {
    if (r1 - r0 < 0.04) continue;
    if (b.style === 'dentil') {
      soup.wallBox(F, r0, r1, b.y0, b.y1, 0, out * 0.6, slot, hex, slot, {back: true});
      const pitch = 0.22;
      for (let x = r0 + 0.05; x + 0.1 < r1; x += pitch) {
        soup.wallBox(F, x, x + 0.09, b.y0, b.y1 - 0.02, out * 0.6, out + 0.03, slot, hex, slot, {back: true});
      }
    } else if (b.style === 'tile-accent') {
      soup.wallBox(F, r0, r1, b.y0, b.y1, 0, out, 'paint', hex, 'paint', {back: true});
    } else {
      soup.wallBox(F, r0, r1, b.y0, b.y1, 0, out, slot, hex, slot, {back: true});
    }
  }
}

function buildStandardOpening(
  soup: ChunkSoupBuilder,
  F: WallBasis,
  o: ResolvedOpening,
  ctx: {
    wallHex: string;
    frameHex: string;
    sashHex: string;
    stoneHex: string;
    archHex: string;
    tympanumHex: string;
    doorHex: string;
    glassBase: string;
    railHex: string;
    seed: number;
    allOpenings?: ResolvedOpening[];
  },
) {
  const {t0, t1, y0, y1, w, h, recessM, head, springY} = o;
  const revSide = shadeHex(ctx.wallHex, 0.56);
  const revTop = shadeHex(ctx.wallHex, 0.36);
  const revBot = shadeHex(ctx.wallHex, 0.72);
  const p = (t: number, y: number, out: number) => soup.pt(F, t, y, out);

  // 1. Real 3D recessed reveal walls (left jamb, right jamb, top soffit/arch intrados, bottom sill shelf)
  soup.quad('paint', revSide, 'wall', p(t0, y0, -recessM), p(t0, y0, 0), p(t0, springY, 0), p(t0, springY, -recessM));
  soup.quad('paint', revSide, 'wall', p(t1, y0, 0), p(t1, y0, -recessM), p(t1, springY, -recessM), p(t1, springY, 0));
  if (o.archRiseM > 1e-3) {
    const curve = archCurve(t0, t1, springY, y1, head, 5);
    for (let i = 0; i < curve.length - 1; i++) {
      const [x0, cy0] = curve[i], [x1, cy1] = curve[i + 1];
      soup.quad('paint', revTop, 'wall', p(x0, cy0, 0), p(x0, cy0, -recessM), p(x1, cy1, -recessM), p(x1, cy1, 0));
    }
  } else {
    soup.quad('paint', revTop, 'wall', p(t0, y1, 0), p(t0, y1, -recessM), p(t1, y1, -recessM), p(t1, y1, 0));
  }
  soup.quad('paint', revBot, 'wall', p(t0, y0, -recessM), p(t1, y0, -recessM), p(t1, y0, 0), p(t0, y0, 0));

  // 2. Blind opening
  if (o.kind === 'blind') {
    soup.wallQuad(F, t0, t1, y0, springY, -recessM + 0.01, 'brick', shadeHex(ctx.wallHex, 0.78), 'wall');
    return;
  }

  // 3. Garage / historic Amsterdam warehouse carriage doors (falls through so archRing / surround render!)
  if (o.kind === 'garage') {
    const dOut = -recessM + 0.05;
    const mid = (t0 + t1) / 2;
    const leafCol = ctx.doorHex;
    const panelCol = shadeHex(leafCol, 0.80);
    const seamCol = shadeHex(leafCol, 0.55);
    soup.wallBox(F, t0, t1, y0, springY, -recessM, dOut, 'door', leafCol, 'door', {back: true});
    if (o.archRiseM > 1e-3) {
      const curve = archCurve(t0, t1, springY, y1, head, 6);
      const glazedArch = (o.glazedUpper ?? 0) > 0.05;
      const archSlot = glazedArch ? 'glass' : 'door';
      const archCol = glazedArch ? shadeHex(ctx.glassBase, 0.75) : leafCol;
      for (let i = 0; i < curve.length - 1; i++) {
        const [x0, cy0] = curve[i], [x1, cy1] = curve[i + 1];
        soup.quad(archSlot, archCol, archSlot, p(x0, springY, dOut), p(x1, springY, dOut), p(x1, cy1, dOut), p(x0, cy0, dOut), glazedArch ? 'pane' : undefined);
      }
    }
    // Center meeting stile between double carriage leaves (runs full height to arch crown!)
    soup.wallBox(F, mid - 0.028, mid + 0.028, y0, y1 - 0.02, dOut, dOut + 0.028, 'door', seamCol, 'door', {back: true});
    // Subtle raised timber carriage panels on each leaf
    if (w > 1.3 && springY - y0 > 1.2) {
      const pad = Math.min(0.14, w * 0.075);
      for (const [lx0, lx1] of [[t0 + pad, mid - pad * 0.7], [mid + pad * 0.7, t1 - pad]]) {
        if (lx1 - lx0 > 0.22) {
          soup.wallBox(F, lx0, lx1, y0 + 0.22, springY - 0.14, dOut, dOut + 0.022, 'door', panelCol, 'door', {back: true});
        }
      }
    }
  } else if (o.kind === 'door') {
    // 4. Doors (house entrance, paired doors, glazed upper, fanlight, exterior parallel stoop OR inset recessed staircase)
    const fw = o.frameW ?? 0.08;
    const isInsetStoop = o.stoop?.flight === 'inset' && o.stoop.landingH > 0.25;
    const insetH = isInsetStoop ? clamp(o.stoop!.landingH, 0.35, Math.max(0.35, y1 - y0 - 1.85)) : 0;
    const doorY0 = y0 + insetH;
    const doorSpanH = Math.max(1.2, y1 - doorY0);
    const dOut = -recessM + 0.05;
    // Keep door leaves realistic human height (~2.28m) on tall bel-etage doorways so everything above becomes an authentic tall Dutch bovenlicht fanlight!
    const maxLeafH = doorSpanH >= 2.85 ? 2.28 : 2.55;
    const rawFanH = o.fanlight
      ? Math.max(o.fanlight.h, doorSpanH >= 2.85 ? doorSpanH - maxLeafH : o.fanlight.h)
      : doorSpanH >= 2.85
        ? doorSpanH - maxLeafH
        : Math.min(0.55, Math.max(0.28, doorSpanH * 0.18));
    const fanH = clamp(rawFanH, 0.24, Math.max(0.24, doorSpanH - 1.95));
    const doorTop = Math.min(springY - 0.04, y1 - fanH);

    // Recessed Amsterdam portiek inset staircase climbing perpendicular INTO the building (z=0 -> -recessM)
    if (isInsetStoop && insetH > 0.25) {
      const stone = o.stoop!.stoneColour ?? mixHex('#6d7176', ctx.stoneHex, 0.14);
      const riserCol = shadeHex(stone, 0.78);
      const treadCol = mixHex(stone, '#8e9296', 0.22);
      const nSteps = o.stoop!.steps ?? Math.max(3, Math.min(7, Math.round(insetH / 0.21)));
      const landDepth = Math.min(0.28, recessM * 0.30);
      const runDepth = Math.max(0.22, recessM - landDepth);
      const tread = runDepth / Math.max(1, nSteps - 1);
      for (let i = 0; i < nSteps; i++) {
        const sy = y0 + insetH * ((i + 1) / nSteps);
        const depthFade = 1.0 - (i / Math.max(1, nSteps)) * 0.48;
        const stepRiser = shadeHex(riserCol, 0.72 * depthFade);
        const stepTread = shadeHex(treadCol, 0.78 * depthFade);
        // Strictly recessed INSIDE the wall opening (z <= -0.02), never sticking out onto the sidewalk!
        const zFront = -0.02 - i * tread;
        const zBack = i === nSteps - 1 ? -recessM : -0.02 - (i + 1) * tread;
        const nosingH = Math.min(0.036, (insetH / nSteps) * 0.25);
        soup.wallBox(F, t0 + 0.01, t1 - 0.01, y0, Math.max(y0 + 0.02, sy - nosingH), zBack, zFront, 'stone', stepRiser, 'stone', {back: true, left: true, right: true});
        soup.wallBox(F, t0 + 0.008, t1 - 0.008, Math.max(y0 + 0.02, sy - nosingH), sy, zBack, zFront + 0.01, 'stone', stepTread, 'stone', {back: true, left: true, right: true});
      }
      // Classic 1890s Oud-West recessed round-arched brick portiek stone impost/springer blocks (e.g. Potgieterstraat 25-31, Da Costakade 59-73)
      if (o.archRiseM > 0.05 && o.stoop!.impostColour) {
        const impCol = o.stoop!.impostColour;
        const impSlot = lumaOf(impCol) > 0.50 ? 'stone' : 'paint';
        soup.wallBox(F, t0 - 0.09, t0 + 0.04, springY - 0.11, springY + 0.04, -0.04, 0.075, impSlot, impCol, impSlot, {back: true});
        soup.wallBox(F, t1 - 0.04, t1 + 0.09, springY - 0.11, springY + 0.04, -0.04, 0.075, impSlot, impCol, impSlot, {back: true});
      }
    }

    // Outer frame (sits on top of inset landing when inset stairs are present)
    soup.wallBox(F, t0, t0 + fw, doorY0, springY, -recessM, dOut + 0.03, 'frame', ctx.frameHex, 'frame', {back: true});
    soup.wallBox(F, t1 - fw, t1, doorY0, springY, -recessM, dOut + 0.03, 'frame', ctx.frameHex, 'frame', {back: true});
    soup.wallBox(F, t0, t1, doorTop, doorTop + 0.07, -recessM, dOut + 0.04, 'frame', ctx.frameHex, 'frame', {back: true});
    if (o.archRiseM <= 1e-3) soup.wallBox(F, t0, t1, y1 - fw, y1, -recessM, dOut + 0.03, 'frame', ctx.frameHex, 'frame', {back: true});
    // Door leaves
    const leaves = o.leaves ?? (w > 1.35 ? 2 : 1);
    const in0 = t0 + fw, in1 = t1 - fw, lw = (in1 - in0) / leaves;
    const doorH = doorTop - doorY0;
    const glazedShare = o.glazedUpper ?? 0.35;
    for (let l = 0; l < leaves; l++) {
      const lx0 = in0 + l * lw + 0.015, lx1 = in0 + (l + 1) * lw - 0.015;
      soup.wallBox(F, lx0, lx1, doorY0, doorTop, -recessM, dOut, 'door', ctx.doorHex, 'door', {back: true});
      if (o.panels !== false && doorH > 1.4) {
        const panelCol = shadeHex(ctx.doorHex, 0.78);
        const pad = Math.min(0.11, (lx1 - lx0) * 0.18);
        if (glazedShare > 0.08) {
          const gTop = doorTop - 0.14, gBot = gTop - doorH * glazedShare;
          // Recessed frame around glazed upper panel (zero coplanar overlap!)
          soup.wallBox(F, lx0, lx0 + pad, gBot, gTop, dOut, dOut + 0.05, 'door', ctx.doorHex, 'door', {back: true, left: true});
          soup.wallBox(F, lx1 - pad, lx1, gBot, gTop, dOut, dOut + 0.05, 'door', ctx.doorHex, 'door', {back: true, right: true});
          soup.wallBox(F, lx0, lx1, gTop, doorTop, dOut, dOut + 0.05, 'door', ctx.doorHex, 'door', {back: true});
          soup.wallBox(F, lx0, lx1, doorY0, gBot, dOut, dOut + 0.05, 'door', ctx.doorHex, 'door', {back: true});
          soup.wallQuad(F, lx0 + pad, lx1 - pad, gBot, gTop, dOut + 0.046, 'glass', paneGlassHex(ctx.glassBase, ctx.seed + l, false, 'dark'), 'glass', 'pane');
        } else {
          const midY = doorY0 + doorH * 0.46;
          soup.wallBox(F, lx0 + pad, lx1 - pad, doorY0 + 0.18, midY - 0.08, dOut, dOut + 0.048, 'door', panelCol, 'door', {back: true});
          soup.wallBox(F, lx0 + pad, lx1 - pad, midY + 0.08, doorTop - 0.14, dOut, dOut + 0.048, 'door', panelCol, 'door', {back: true});
        }
      }
    }
    if (leaves === 2) {
      soup.wallBox(F, in0 + lw - 0.025, in0 + lw + 0.025, doorY0, doorTop, dOut, dOut + 0.035, 'frame', ctx.frameHex, 'frame', {back: true});
    }
    // Fanlight above door
    const fBot = doorTop + 0.07;
    if (y1 - fBot > 0.12) {
      const fanGlass = paneGlassHex(ctx.glassBase, ctx.seed + 7, true);
      if (o.archRiseM > 1e-3) {
        const curve = archCurve(in0, in1, Math.max(fBot, springY), y1 - 0.04, head, 8);
        if (springY > fBot + 0.02) soup.wallQuad(F, in0, in1, fBot, springY, dOut, 'glass', fanGlass, 'glass', 'pane');
        for (let i = 0; i < curve.length - 1; i++) {
          const [x0, cy0] = curve[i], [x1, cy1] = curve[i + 1];
          soup.quad('glass', fanGlass, 'glass', p(x0, Math.max(fBot, springY), dOut), p(x1, Math.max(fBot, springY), dOut), p(x1, cy1, dOut), p(x0, cy0, dOut), 'pane');
        }
      } else {
        soup.wallQuad(F, in0, in1, fBot, y1 - fw, dOut, 'glass', fanGlass, 'glass', 'pane');
      }
      const fp = o.fanlight?.panes ?? (w > 1.3 ? 3 : 2);
      const fanTopY = Math.min(springY, y1 - fw);
      const fanClearH = fanTopY - fBot;
      for (let k = 1; k < fp; k++) {
        const bx = in0 + ((in1 - in0) * k) / fp;
        soup.wallBox(F, bx - 0.02, bx + 0.02, fBot, Math.min(springY, y1 - 0.06), dOut, dOut + 0.032, 'frame', ctx.sashHex, 'frame', {back: true});
      }
      // Tall Amsterdam bel-etage bovenlicht (>= 0.72m) gets horizontal roeden cross-bars too!
      if (fanClearH >= 0.72) {
        const hRows = fanClearH >= 1.25 ? 3 : 2;
        for (let r = 1; r < hRows; r++) {
          const fy = fBot + (fanClearH * r) / hRows;
          soup.wallBox(F, in0, in1, fy - 0.02, fy + 0.02, dOut, dOut + 0.032, 'frame', ctx.sashHex, 'frame', {back: true});
        }
      }
    }
    // Optional exterior stoop (skipped when inset stairs were already built inside the recess!)
    if (o.stoop && !isInsetStoop) buildStoop(soup, F, t0, t1, o.stoop, ctx.stoneHex, ctx.railHex);
  } else {
    // 5. Windows & French doors — crisp recessed Dutch timber sash proportions (lightweight, never chunky PVC!)
    const fw = Math.min(o.frameW ?? 0.056, w * 0.068, h * 0.065);
    const fOut = -recessM + 0.054;
    const gOut = -recessM + 0.016;
    const in0 = t0 + fw, in1 = t1 - fw;
    const inY0 = y0 + fw * 0.82, inY1 = y1 - fw * 0.82;
    // Keep interior glazing bars crisp and legible at street cycling distance — even on dark steel/timber frames against dark glass!
    const sashLuma = lumaOf(ctx.sashHex);
    const innerBarCol =
      sashLuma > 0.55
        ? ctx.sashHex
        : sashLuma < 0.32
          ? mixHex(ctx.sashHex, '#a8a49c', 0.34)
          : mixHex(ctx.sashHex, '#9e9a92', 0.12);
    const transBarCol = ctx.frameHex;
    // Frame perimeter (skip hidden wall-abutting faces -> crisp 3D depth at ~60% fewer tris)
    soup.wallBox(F, t0, in0, y0, springY, -recessM, fOut, 'frame', ctx.frameHex, 'frame', {back: true, left: true, top: true, bottom: true});
    soup.wallBox(F, in1, t1, y0, springY, -recessM, fOut, 'frame', ctx.frameHex, 'frame', {back: true, right: true, top: true, bottom: true});
    soup.wallBox(F, t0, t1, y0, inY0, -recessM, fOut, 'frame', ctx.frameHex, 'frame', {back: true, bottom: true, left: true, right: true});
    if (o.archRiseM <= 1e-3) {
      soup.wallBox(F, t0, t1, inY1, y1, -recessM, fOut, 'frame', ctx.frameHex, 'frame', {back: true, top: true, left: true, right: true});
    } else {
      // Curved arch frame band
      const outer = archCurve(t0, t1, springY, y1, head, 5);
      const inner = archCurve(in0, in1, springY, y1 - fw * 0.85, head, 5);
      const segN = Math.min(outer.length, inner.length) - 1;
      for (let i = 0; i < segN; i++) {
        soup.quad('frame', ctx.frameHex, 'frame', p(inner[i][0], inner[i][1], fOut), p(outer[i][0], outer[i][1], fOut), p(outer[i + 1][0], outer[i + 1][1], fOut), p(inner[i + 1][0], inner[i + 1][1], fOut));
      }
    }
    // Glass + transom + slender glazing bars — respect each house's authored window archetype
    // (top-transom, t-sash, two-pane-h, four-pane, six-pane roeden, multi-pane, single-pane, casement, wide-ribbon, french-doors)!
    const isFrench = o.kind === 'french';
    const [rawCols, rawRows] = o.panes ?? (w > 1.25 ? [2, 1] : [1, 1]);
    const cols = isFrench ? Math.max(2, rawCols) : rawCols;
    const rows = isFrench ? 1 : rawRows;
    const kickH = isFrench ? Math.min(0.34, h * 0.16) : 0;
    const glassY0 = inY0 + kickH;
    if (kickH > 0.05) {
      // Authentic Dutch balcony French-door solid lower kick-rail panel
      soup.wallBox(F, in0, in1, inY0, glassY0, gOut - 0.004, fOut - 0.008, 'frame', ctx.frameHex, 'frame', {back: true, left: true, right: true, bottom: true});
    }
    const transY = isFrench
      ? y0 + h * (o.transomAt && o.transomAt > 0 ? o.transomAt : 0.76)
      : o.transomAt === 0
        ? undefined
        : o.transomAt !== undefined
          ? y0 + h * o.transomAt
          : rows > 1
            ? undefined
            : h > 1.35 && cols <= 2
              ? y0 + h * 0.70
              : undefined;
    const mw = Math.min(o.mullionW ?? 0.022, w * 0.028);
    const barOut = fOut - 0.004;

    const drawGlassRect = (gx0: number, gx1: number, gy0: number, gy1: number, isUpper: boolean, subSeed: number) => {
      if (gx1 - gx0 < 0.02 || gy1 - gy0 < 0.02) return;
      const hex = paneGlassHex(ctx.glassBase, subSeed, isUpper, o.glassTone);
      soup.wallQuad(F, gx0, gx1, gy0, gy1, gOut, 'glass', hex, 'glass', 'pane');
    };

    if (o.archRiseM > 1e-3) {
      const topGlass = paneGlassHex(ctx.glassBase, ctx.seed + 3, true, o.glassTone);
      const inner = archCurve(in0, in1, springY, y1 - fw * 0.85, head, 5);
      for (let i = 0; i < inner.length - 1; i++) {
        soup.quad('glass', topGlass, 'glass', p(inner[i][0], springY, gOut), p(inner[i + 1][0], springY, gOut), p(inner[i + 1][0], inner[i + 1][1], gOut), p(inner[i][0], inner[i][1], gOut), 'pane');
      }
      if (transY && transY < springY - 0.1) {
        const transHalf = Math.max(0.024, mw * 1.05);
        drawGlassRect(in0, in1, transY + transHalf * 0.85, springY, true, ctx.seed + 5);
        drawGlassRect(in0, in1, glassY0, transY - transHalf * 0.85, false, ctx.seed);
        soup.wallBox(F, in0, in1, transY - transHalf, transY + transHalf, gOut, fOut, 'frame', transBarCol, 'frame', {back: true, left: true, right: true});
        for (let c = 1; c < cols; c++) {
          const bx = in0 + ((in1 - in0) * c) / cols;
          const bw = isFrench ? Math.max(0.017, mw * 0.72) : Math.max(0.014, mw * 0.62);
          soup.wallBox(F, bx - bw, bx + bw, glassY0, transY - transHalf, gOut, barOut, 'frame', innerBarCol, 'frame', {back: true, top: true, bottom: true});
        }
      } else {
        drawGlassRect(in0, in1, glassY0, springY, false, ctx.seed);
        for (let c = 1; c < cols; c++) {
          const bx = in0 + ((in1 - in0) * c) / cols;
          const bw = rows >= 2 ? Math.max(0.017, mw * 0.76) : Math.max(0.016, mw * 0.70);
          soup.wallBox(F, bx - bw, bx + bw, glassY0, springY, gOut, barOut, 'frame', innerBarCol, 'frame', {back: true, top: true, bottom: true});
        }
        for (let r = 1; r < rows; r++) {
          const by = glassY0 + ((springY - glassY0) * r) / rows;
          const rh = rows === 2 || r === Math.ceil(rows / 2) ? Math.max(0.021, mw * 0.92) : Math.max(0.016, mw * 0.72);
          soup.wallBox(F, in0, in1, by - rh, by + rh, gOut, barOut, 'frame', innerBarCol, 'frame', {back: true, left: true, right: true});
        }
      }
    } else if (transY && transY > glassY0 + 0.25 && transY < inY1 - 0.18) {
      // Lower lights + upper toplight with authentic bold Dutch horizontal transom rail
      const transHalf = Math.max(0.024, mw * 1.05);
      drawGlassRect(in0, in1, transY + transHalf * 0.85, inY1, true, ctx.seed + 11);
      drawGlassRect(in0, in1, glassY0, transY - transHalf * 0.85, false, ctx.seed);
      soup.wallBox(F, in0, in1, transY - transHalf, transY + transHalf, gOut, fOut, 'frame', transBarCol, 'frame', {back: true, left: true, right: true});
      const tCols = o.toplightCols ?? (cols > 2 ? cols : 1);
      for (let c = 1; c < tCols; c++) {
        const bx = in0 + ((in1 - in0) * c) / tCols;
        soup.wallBox(F, bx - Math.max(0.013, mw * 0.56), bx + Math.max(0.013, mw * 0.56), transY + transHalf, inY1, gOut, barOut - 0.002, 'frame', innerBarCol, 'frame', {back: true, top: true, bottom: true});
      }
      for (let c = 1; c < cols; c++) {
        const bx = in0 + ((in1 - in0) * c) / cols;
        const bw = isFrench ? Math.max(0.018, mw * 0.78) : Math.max(0.015, mw * 0.65);
        soup.wallBox(F, bx - bw, bx + bw, glassY0, transY - transHalf, gOut, barOut, 'frame', innerBarCol, 'frame', {back: true, top: true, bottom: true});
      }
      for (let r = 1; r < rows; r++) {
        const by = glassY0 + ((transY - transHalf - glassY0) * r) / rows;
        soup.wallBox(F, in0, in1, by - Math.max(0.014, mw * 0.62), by + Math.max(0.014, mw * 0.62), gOut, barOut - 0.002, 'frame', innerBarCol, 'frame', {back: true, left: true, right: true});
      }
    } else {
      drawGlassRect(in0, in1, glassY0, inY1, false, ctx.seed);
      for (let c = 1; c < cols; c++) {
        const bx = in0 + ((in1 - in0) * c) / cols;
        // Authentic Amsterdam timber roeden: crisp, bright, and unmistakable at 20m street distance!
        const bw = isFrench ? Math.max(0.019, mw * 0.82) : rows >= 2 ? Math.max(0.017, mw * 0.76) : Math.max(0.016, mw * 0.70);
        soup.wallBox(F, bx - bw, bx + bw, glassY0, inY1, gOut, barOut, 'frame', innerBarCol, 'frame', {back: true, top: true, bottom: true});
      }
      for (let r = 1; r < rows; r++) {
        const by = glassY0 + ((inY1 - glassY0) * r) / rows;
        // Authentic Dutch roeden: main sash meeting rail slightly crisper (4.2cm), secondary roeden bars crisp (3.2cm)
        const rh = rows === 2 || r === Math.ceil(rows / 2) ? Math.max(0.021, mw * 0.92) : Math.max(0.016, mw * 0.72);
        soup.wallBox(F, in0, in1, by - rh, by + rh, gOut, barOut, 'frame', innerBarCol, 'frame', {back: true, left: true, right: true});
      }
    }

    // Optional low sill-height iron window guard rail
    if (o.guardRail) {
      const gy0 = y0 + 0.05, gy1 = y0 + 0.48, gout = 0.07;
      soup.wallBox(F, t0 + 0.02, t1 - 0.02, gy1 - 0.03, gy1, 0, gout, 'paint', ctx.railHex, 'paint', {back: true});
      soup.wallBox(F, t0 + 0.02, t1 - 0.02, gy0, gy0 + 0.03, 0, gout, 'paint', ctx.railHex, 'paint', {back: true});
      const nBars = Math.max(3, Math.round(w / 0.16));
      for (let k = 0; k <= nBars; k++) {
        const bx = t0 + 0.04 + ((w - 0.08) * k) / nBars;
        soup.wallBox(F, bx - 0.012, bx + 0.012, gy0, gy1, gout - 0.025, gout, 'paint', ctx.railHex, 'paint', {back: true});
      }
    }
  }

  // 6. Sill (delicate weathered stone/bluestone ledge — never a heavy bright-white block!)
  if (o.sill !== false && o.kind !== 'door' && o.kind !== 'garage') {
    const sh = o.sill?.h ?? 0.058, sout = o.sill?.out ?? 0.062;
    const scol = o.sill?.colour ?? mixHex(ctx.stoneHex, '#6c7074', 0.42);
    soup.wallBox(F, t0 - 0.025, t1 + 0.025, y0 - sh, y0, 0, sout, 'stone', scol, 'stone', {back: true});
    if (o.sill?.consoles) {
      for (const cx of [t0 + 0.06, t1 - 0.06]) {
        soup.wallBox(F, cx - 0.05, cx + 0.05, y0 - sh - 0.14, y0 - sh, 0, sout - 0.015, 'stone', scol, 'stone', {back: true});
      }
    }
  }

  // 7. Relieving arch ring / keystone / springers (independent arch colour — supports brick-only, polychrome blocks, and wide shallow relieving arches!)
  if (o.archRing) {
    const ar = o.archRing;
    const arHex = ar.colour ?? ctx.archHex;
    const th = ar.thicknessM ?? 0.22;
    const arOut = 0.075;
    // Wide tripartite bays (w >= 2.0m) get graceful shallow segmental relieving arches (rise <= 0.28m, never tall mushroom humps!)
    const rise =
      head === 'relieving'
        ? clamp(w >= 2.0 ? w * 0.095 : w * 0.18, 0.14, 0.28)
        : (o.archRiseM > 1e-3 ? o.archRiseM : Math.min(w * 0.20, 0.28));
    const spY = head === 'relieving' ? y1 : springY;
    const segs = w >= 2.0 ? 8 : 6;
    const inner = archCurve(t0 - 0.02, t1 + 0.02, spY, spY + rise, head === 'round' ? 'round' : 'segmental', segs);
    const outer = archCurve(t0 - 0.02 - th * 0.45, t1 + 0.02 + th * 0.45, spY, spY + rise + th, head === 'round' ? 'round' : 'segmental', segs);
    // Tympanum (boogtrommel) inside relieving arch — defaults to dark recessed brick shadow unless explicitly 'none'
    const tymp = ar.tympanum ?? (head === 'relieving' ? 'dark' : undefined);
    if (head === 'relieving' && tymp && tymp !== 'none') {
      const tCol = tymp === 'dark' ? ctx.tympanumHex : tymp === 'wall' ? shadeHex(ctx.wallHex, 0.85) : tymp;
      for (let i = 0; i < inner.length - 1; i++) {
        soup.quad('paint', tCol, 'accent', p(inner[i][0], y1, 0.025), p(inner[i + 1][0], y1, 0.025), p(inner[i + 1][0], inner[i + 1][1], 0.025), p(inner[i][0], inner[i][1], 0.025));
      }
    }
    // Arch ring segments (solid dark brick OR polychrome alternating buff/brick voussoirs like Da Costakade 97-103!)
    const blockAltHex = ar.style === 'blocks' ? (ar.colour ?? mixHex(ctx.stoneHex, '#d9c598', 0.55)) : ctx.stoneHex;
    const brickBaseHex = ar.style === 'blocks' ? shadeHex(ctx.wallHex, 0.78) : arHex;
    for (let i = 0; i < inner.length - 1; i++) {
      const isAlt = ar.style === 'blocks' && i % 2 === 1;
      const c = isAlt ? blockAltHex : brickBaseHex;
      const slot = isAlt ? 'stone' : 'brick';
      soup.quad(slot, c, 'accent', p(inner[i][0], inner[i][1], arOut), p(inner[i + 1][0], inner[i + 1][1], arOut), p(outer[i + 1][0], outer[i + 1][1], arOut), p(outer[i][0], outer[i][1], arOut));
      // Top bevel return back to wall
      soup.quad(slot, shadeHex(c, 0.85), 'accent', p(outer[i][0], outer[i][1], arOut), p(outer[i + 1][0], outer[i + 1][1], arOut), p(outer[i + 1][0], outer[i + 1][1], 0), p(outer[i][0], outer[i][1], 0));
    }
    const stoneAccent = mixHex(ctx.stoneHex, '#c8c2b4', 0.35);
    if (ar.keystone) {
      const mid = (t0 + t1) / 2;
      soup.wallBox(F, mid - 0.068, mid + 0.068, spY + rise - 0.02, spY + rise + th + 0.05, 0, arOut + 0.022, 'stone', stoneAccent, 'stone', {back: true});
    }
    if (ar.springers) {
      for (const sx of [t0 - 0.055, t1 - 0.035]) {
        soup.wallBox(F, sx, sx + 0.09, spY - 0.04, spY + 0.08, 0, arOut + 0.015, 'stone', stoneAccent, 'stone', {back: true});
      }
    }
  }

  // 8. Window surrounds (lintel, keystone, eared, jack-blocks, full-frame, pilasters, hood, aedicule)
  if (o.surround && o.surround.kind !== 'none') {
    const sr = o.surround;
    const col = sr.colour ?? ctx.stoneHex;
    const k = sr.kind as string;
    const sw = sr.widthM ?? (k === 'architrave' ? 0.068 : 0.14);
    const sout = sr.outM ?? (k === 'architrave' ? 0.045 : 0.07);
    const mid = (t0 + t1) / 2;
    if (k === 'lintel' || k === 'keystone' || k === 'keystones') {
      soup.wallBox(F, t0 - 0.08, t1 + 0.08, y1, y1 + sw + 0.04, 0, sout, 'stone', col, 'stone', {back: true});
      if (k === 'keystone' || k === 'keystones') soup.wallBox(F, mid - 0.09, mid + 0.09, y1 - 0.02, y1 + sw + 0.1, 0, sout + 0.03, 'stone', col, 'stone', {back: true});
    } else if (sr.kind === 'jack-blocks') {
      // Iconic 17th-c Dutch Renaissance white sandstone blocks: tall central keystone (sluitsteen)
      // + left/right corner springing blocks (aanzetstenen) cleanly separated from the window frame by dark brick!
      const blockCol = mixHex(col, '#f2eee4', 0.32);
      const ksW = Math.min(0.095, w * 0.135);
      const spW = Math.min(0.095, w * 0.145);
      const gap = 0.045;
      // Left & right corner springing blocks (aanzetstenen)
      soup.wallBox(F, t0 - 0.085, t0 + spW, y1 + gap, y1 + gap + 0.20, 0, sout + 0.020, 'stone', blockCol, 'stone', {back: true});
      soup.wallBox(F, t1 - spW, t1 + 0.085, y1 + gap, y1 + gap + 0.20, 0, sout + 0.020, 'stone', blockCol, 'stone', {back: true});
      // Central taller proud keystone (sluitsteen)
      soup.wallBox(F, mid - ksW, mid + ksW, y1 + gap - 0.01, y1 + gap + 0.26, 0, sout + 0.032, 'stone', blockCol, 'stone', {back: true});
      // Subtle matching pale sandstone sill-corner blocks underneath windows (classic Hendrick de Keyser rhythm!)
      if (o.kind !== 'door' && y0 > 0.35) {
        soup.wallBox(F, t0 - 0.065, t0 + 0.08, y0 - 0.17, y0 - 0.075, 0, sout + 0.010, 'stone', blockCol, 'stone', {back: true});
        soup.wallBox(F, t1 - 0.08, t1 + 0.065, y0 - 0.17, y0 - 0.075, 0, sout + 0.010, 'stone', blockCol, 'stone', {back: true});
      }
    } else if (k === 'architrave' || sr.kind === 'eared' || sr.kind === 'full-frame' || sr.kind === 'pilasters' || sr.kind === 'aedicule') {
      soup.wallBox(F, t0 - sw, t0, y0, y1 + sw, 0, sout, 'stone', col, 'stone', {back: true});
      soup.wallBox(F, t1, t1 + sw, y0, y1 + sw, 0, sout, 'stone', col, 'stone', {back: true});
      soup.wallBox(F, t0 - sw - (sr.kind === 'eared' ? 0.08 : 0), t1 + sw + (sr.kind === 'eared' ? 0.08 : 0), y1, y1 + sw + 0.04, 0, sout + 0.015, 'stone', col, 'stone', {back: true});
      if (sr.kind === 'eared') {
        soup.wallBox(F, mid - 0.09, mid + 0.09, y1, y1 + sw + 0.12, 0, sout + 0.04, 'stone', col, 'stone', {back: true});
      }
      if (sr.kind === 'aedicule') {
        // Pediment hood over sculpted surround (e.g. Frans Halsstraat right-side houses!)
        const pedY = y1 + sw + 0.04;
        soup.wallBox(F, t0 - sw - 0.08, t1 + sw + 0.08, pedY, pedY + 0.12, 0, sout + 0.12, 'stone', col, 'stone', {back: true});
        soup.wallPoly(F, [[t0 - sw - 0.05, pedY + 0.12], [t1 + sw + 0.05, pedY + 0.12], [mid, pedY + 0.45]], 0, sout + 0.09, 'stone', col, 'stone');
      }
    } else if (sr.kind === 'hood') {
      soup.wallBox(F, t0 - 0.12, t1 + 0.12, y1 + 0.04, y1 + 0.2, 0, sout + 0.14, 'stone', col, 'stone', {back: true});
    }
  }

  // 9. Traditional Amsterdam timber window shutters (luiken) flanking the opening —
  // pier-aware & neighbor-aware so shutters NEVER collide/overlap or spill past party walls [0, W]!
  if (o.shutters && o.kind !== 'door' && o.kind !== 'garage') {
    const shCol = o.shutters.colour;
    const shPanel = shadeHex(shCol, 0.80);
    const shSide = o.shutters.side ?? 'both';
    const desiredShW = Math.max(0.24, Math.min(0.46, w * 0.44));
    const shOut = 0.045;
    const hingeGap = 0.02;
    const minPierGap = 0.06;
    const edgePad = 0.03;
    const minLeafW = 0.16;

    // Locate nearest same-row neighbors (overlapping vertically by > 12 cm)
    let leftNb: ResolvedOpening | undefined;
    let rightNb: ResolvedOpening | undefined;
    for (const nb of ctx.allOpenings ?? []) {
      if (nb === o) continue;
      const ovY = Math.min(nb.y1, y1) - Math.max(nb.y0, y0);
      if (ovY <= 0.12) continue;
      if (nb.t1 <= t0 + 0.02 && (!leftNb || nb.t1 > leftNb.t1)) leftNb = nb;
      if (nb.t0 >= t1 - 0.02 && (!rightNb || nb.t0 < rightNb.t0)) rightNb = nb;
    }

    const computeAvail = (nb: ResolvedOpening | undefined, pierSpan: number): number => {
      if (!nb) return Math.max(0, pierSpan - hingeGap - edgePad);
      const nbHasShutters = Boolean(nb.shutters && nb.kind !== 'door' && nb.kind !== 'garage');
      if (!nbHasShutters) return Math.max(0, pierSpan - hingeGap - 0.05);
      // Historic Dutch warehouse rule: when a tall/wide center hoist window sits next to smaller outer windows,
      // the grand center bay keeps BOTH flanking shutters while the small outer bays drop their inner shutter
      // and keep ONLY their outer shutter — zero overlap!
      const oDominates = h > nb.h + 0.25 || w > nb.w + 0.12;
      const nbDominates = nb.h > h + 0.25 || nb.w > w + 0.12;
      if (oDominates && !nbDominates) return Math.max(0, pierSpan - hingeGap - minPierGap);
      if (nbDominates && !oDominates) return 0;
      return Math.max(0, (pierSpan - 2 * hingeGap - minPierGap) / 2);
    };

    const availL = computeAvail(leftNb, leftNb ? Math.max(0, t0 - leftNb.t1) : t0);
    const availR = computeAvail(rightNb, rightNb ? Math.max(0, rightNb.t0 - t1) : Math.max(0, F.W - t1));
    const leftW = (shSide === 'both' || shSide === 'left') && availL >= minLeafW ? Math.min(desiredShW, availL) : 0;
    const rightW = (shSide === 'both' || shSide === 'right') && availR >= minLeafW ? Math.min(desiredShW, availR) : 0;
    const singleLeaf = (leftW > 0) !== (rightW > 0);

    const drawLeaf = (sx0: number, sx1: number, side: 'left' | 'right') => {
      const sw = sx1 - sx0;
      const botY = y0 + 0.02;
      const topY = y1 - 0.02;
      if (o.archRiseM > 0.04 && topY > springY + 0.03) {
        // Authentic curved shutter top mirroring the arched window when swung 180° open!
        const pts: [number, number][] = [[sx0, botY], [sx1, botY]];
        if (singleLeaf) {
          // Single full-width arched shutter (e.g. small warehouse side windows): symmetric rounded arch top
          const arc = archCurve(sx0, sx1, springY, topY, head, 6);
          for (let i = arc.length - 1; i >= 0; i--) pts.push(arc[i]);
        } else if (side === 'left') {
          // Left folding half-shutter: hinge at sx1 (springY), outer peak at sx0 (topY)
          const segs = 5;
          for (let i = 0; i <= segs; i++) {
            const th = (Math.PI / 2) * (i / segs);
            pts.push([sx0 + sw * Math.cos(th), springY + (topY - springY) * Math.sin(th)]);
          }
        } else {
          // Right folding half-shutter: outer peak at sx1 (topY), hinge at sx0 (springY)
          const segs = 5;
          for (let i = 0; i <= segs; i++) {
            const th = (Math.PI / 2) * (1 - i / segs);
            pts.push([sx1 - sw * Math.cos(th), springY + (topY - springY) * Math.sin(th)]);
          }
        }
        soup.wallPoly(F, pts, 0, shOut, 'paint', shCol, 'paint', true);
        const pad = Math.min(0.055, sw * 0.22);
        if (springY - botY > 0.55 && sw > pad * 2.4) {
          soup.wallBox(F, sx0 + pad, sx1 - pad, botY + 0.07, springY - 0.05, shOut, shOut + 0.012, 'paint', shPanel, 'paint', {back: true});
        }
      } else {
        soup.wallBox(F, sx0, sx1, botY, topY, 0, shOut, 'paint', shCol, 'paint', {back: true});
        const pad = Math.min(0.055, sw * 0.22);
        const midY = (y0 + y1) / 2;
        if (y1 - y0 > 0.8 && sw > pad * 2.4) {
          soup.wallBox(F, sx0 + pad, sx1 - pad, y0 + 0.09, midY - 0.035, shOut, shOut + 0.012, 'paint', shPanel, 'paint', {back: true});
          soup.wallBox(F, sx0 + pad, sx1 - pad, midY + 0.035, y1 - 0.09, shOut, shOut + 0.012, 'paint', shPanel, 'paint', {back: true});
        }
      }
    };
    if (leftW > 0) drawLeaf(t0 - hingeGap - leftW, t0 - hingeGap, 'left');
    if (rightW > 0) drawLeaf(t1 + hingeGap, t1 + hingeGap + rightW, 'right');
  }
}

function buildStoop(soup: ChunkSoupBuilder, F: WallBasis, t0: number, t1: number, st: NonNullable<BlueprintOpening['stoop']>, defaultStone: string, defaultRail: string) {
  if (st.flight === 'inset') return;
  // Authentic weathered Belgian bluestone (hardsteen) by default — never blinding white blocks!
  const stone = st.stoneColour ?? mixHex('#6d7176', defaultStone, 0.12);
  const stoneCap = mixHex(stone, '#8e9296', 0.24);
  const rail = st.railColour ?? defaultRail;
  const top = st.landingH;
  // Keep exterior stoops compactly tucked against the facade (<= 0.86m), never blocking the sidewalk!
  const d = Math.min(st.depthM ?? 0.82, 0.86);
  const lt0 = clamp(t0 - 0.12, 0.03, F.W - 0.25), lt1 = clamp(t1 + 0.12, lt0 + 0.22, F.W - 0.03);
  const doorMid = (t0 + t1) / 2;

  // Amsterdam rule: exterior raised stoops (>0.45m / >2 steps) ALWAYS run PARALLEL to the sidewalk (bordestrap),
  // NEVER perpendicular jutting out across the pavement! Only low 1-2 step thresholds may step forward.
  let flight: 'front' | 'left' | 'right' | 'double' = st.flight ?? (top > 0.45 ? 'right' : 'front');
  if (top > 0.45) {
    if (!st.flight || st.flight === 'front') {
      flight =
        doorMid < F.W * 0.44
          ? 'right'
          : doorMid > F.W * 0.56
            ? 'left'
            : F.W >= 4.8
              ? 'double'
              : F.W - lt1 >= lt0
                ? 'right'
                : 'left';
    }
    // Never sprawl onto the neighboring house's frontage; always flip toward the wider side of THIS house!
    if (flight === 'left' && lt0 < 0.72 && F.W - lt1 > lt0) flight = 'right';
    else if (flight === 'right' && F.W - lt1 < 0.72 && lt0 > F.W - lt1) flight = 'left';
  } else {
    if (flight === 'left' && lt0 < 0.55 && F.W - lt1 >= 0.55) flight = 'right';
    else if (flight === 'right' && F.W - lt1 < 0.55 && lt0 >= 0.55) flight = 'left';
  }

  // Landing plinth + slightly lighter bluestone cap slab
  const capH = Math.min(0.06, top * 0.18);
  soup.wallBox(F, lt0, lt1, 0, Math.max(0.02, top - capH), 0, d, 'stone', stone, 'stone', {back: true});
  soup.wallBox(F, lt0 - 0.015, lt1 + 0.015, Math.max(0.02, top - capH), top, 0, d + 0.02, 'stone', stoneCap, 'stone', {back: true});
  const n = st.steps ?? Math.max(2, Math.round(top / 0.2));
  const p = (t: number, y: number, out: number) => soup.pt(F, t, y, out);

  if (flight === 'left' || flight === 'right' || flight === 'double') {
    // Classic Amsterdam parallel canal-side bordestrap stairs running sideways along the facade (strictly inside [0.03, F.W-0.03])
    const runSide = (dir: -1 | 1) => {
      const startX = dir === 1 ? lt1 : lt0;
      const avail = dir === 1 ? Math.max(0.24, F.W - 0.04 - startX) : Math.max(0.24, startX - 0.04);
      const tread = Math.min(0.25, avail / Math.max(1, n));
      for (let i = 0; i < n; i++) {
        const sy = top * ((n - i) / (n + 1));
        const xA = clamp(startX + dir * i * tread, 0.03, F.W - 0.03);
        const xB = clamp(startX + dir * (i + 1) * tread, 0.03, F.W - 0.03);
        if (Math.abs(xB - xA) > 0.02) {
          const sx0 = Math.min(xA, xB), sx1 = Math.max(xA, xB);
          const sCap = Math.min(0.045, sy * 0.22);
          soup.wallBox(F, sx0, sx1, 0, Math.max(0.02, sy - sCap), 0, d, 'stone', stone, 'stone', {back: true});
          soup.wallBox(F, sx0, sx1, Math.max(0.02, sy - sCap), sy, 0, d + 0.015, 'stone', stoneCap, 'stone', {back: true});
          if (st.rail !== 'none' && (i % 2 === 0 || i === n - 1)) {
            const bx = (sx0 + sx1) / 2;
            soup.wallBox(F, bx - 0.014, bx + 0.014, sy, sy + 0.84, d - 0.042, d - 0.01, 'paint', rail, 'paint');
          }
        }
      }
      if (st.rail !== 'none') {
        const endX = clamp(startX + dir * n * tread, 0.05, F.W - 0.05);
        // Sturdy bottom wrought-iron newel post
        soup.wallBox(F, endX - 0.022, endX + 0.022, 0, 0.89, d - 0.052, d, 'paint', rail, 'paint');
        // Sloped diagonal handrail cleanly connecting landing rail down to bottom newel post
        const xL = Math.min(startX, endX), xR = Math.max(startX, endX);
        const yL = xL === startX ? top + 0.86 : 0.86;
        const yR = xR === startX ? top + 0.86 : 0.86;
        const rh = 0.024, z0 = d - 0.052, z1 = d;
        soup.quad('paint', rail, 'paint', p(xL, yL - rh, z1), p(xR, yR - rh, z1), p(xR, yR + rh, z1), p(xL, yL + rh, z1));
        soup.quad('paint', rail, 'paint', p(xR, yR - rh, z0), p(xL, yL - rh, z0), p(xL, yL + rh, z0), p(xR, yR + rh, z0));
        soup.quad('paint', rail, 'paint', p(xL, yL + rh, z1), p(xR, yR + rh, z1), p(xR, yR + rh, z0), p(xL, yL + rh, z0));
        soup.quad('paint', rail, 'paint', p(xL, yL - rh, z0), p(xR, yR - rh, z0), p(xR, yR - rh, z1), p(xL, yL - rh, z1));
      }
    };
    if (flight === 'left' || flight === 'double') runSide(-1);
    if (flight === 'right' || flight === 'double') runSide(1);
    if (st.rail !== 'none') {
      // Front landing balustrade (top rail, bottom bar, vertical balusters)
      soup.wallBox(F, lt0, lt1, top + 0.835, top + 0.885, d - 0.052, d, 'paint', rail, 'paint');
      soup.wallBox(F, lt0, lt1, top + 0.06, top + 0.095, d - 0.045, d - 0.008, 'paint', rail, 'paint');
      const nBal = Math.max(3, Math.round((lt1 - lt0) / 0.24));
      for (let k = 0; k <= nBal; k++) {
        const rx = lt0 + 0.03 + ((lt1 - lt0 - 0.06) * k) / nBal;
        soup.wallBox(F, rx - 0.015, rx + 0.015, top, top + 0.86, d - 0.044, d - 0.008, 'paint', rail, 'paint');
      }
      // Side return rail back to the wall on the non-stair end of the landing
      if (flight === 'right') {
        soup.wallBox(F, lt0, lt0 + 0.045, top + 0.835, top + 0.885, 0, d, 'paint', rail, 'paint');
        soup.wallBox(F, lt0, lt0 + 0.04, top, top + 0.86, d * 0.45, d * 0.45 + 0.032, 'paint', rail, 'paint');
      } else if (flight === 'left') {
        soup.wallBox(F, lt1 - 0.045, lt1, top + 0.835, top + 0.885, 0, d, 'paint', rail, 'paint');
        soup.wallBox(F, lt1 - 0.04, lt1, top, top + 0.86, d * 0.45, d * 0.45 + 0.032, 'paint', rail, 'paint');
      }
    }
  } else {
    // Low 1-2 step threshold only (<= 0.45m high, compact projection)
    const stepTread = 0.22;
    const lowD = Math.min(d, 0.44);
    for (let i = 0; i < Math.min(2, n); i++) {
      const sy = top * ((n - i) / (n + 1));
      const sd = lowD + (i + 1) * stepTread;
      soup.wallBox(F, lt0, lt1, 0, sy, lowD + i * stepTread, sd, 'stone', stone, 'stone', {back: true});
    }
    if (st.rail !== 'none' && top > 0.35) {
      for (const rx of [lt0 + 0.03, lt1 - 0.06]) {
        soup.wallBox(F, rx, rx + 0.035, top, top + 0.88, lowD - 0.05, lowD, 'paint', rail, 'paint');
        soup.wallBox(F, rx, rx + 0.035, top + 0.85, top + 0.9, 0, lowD, 'paint', rail, 'paint');
      }
    }
  }
}

function buildBalcony(
  soup: ChunkSoupBuilder,
  F: WallBasis,
  b: BalconySpec,
  W: number,
  mirror: boolean,
  defaultCol: string,
  defaultRail: string,
  openings: ResolvedOpening[] = [],
) {
  const [t0, t1] = spanT(b.t0, b.t1, W, mirror);
  const w = t1 - t0;
  if (w < 0.3) return;
  const depth = b.depthM ?? 0.65, rawSlabH = b.slabH ?? 0.13, railH = b.railH ?? 0.92;
  const col = b.colour ?? defaultCol, rCol = b.railColour ?? defaultRail;
  const isStoneBal = b.rail === 'stone-balustrade' || (b.rail as string) === 'balustrade';
  const slot = b.brackets === 'stone-console' || isStoneBal ? 'stone' : 'paint';

  // Find highest opening directly underneath this balcony so neither slab nor brackets ever touch/stab lower windows!
  let belowTop = 0;
  for (const o of openings) {
    if (o.t1 > t0 - 0.04 && o.t0 < t1 + 0.04 && o.y0 < b.floorY - 0.35 && o.y1 <= b.floorY + 0.08) {
      const trimH =
        (o.archRing ? (o.archRing.thicknessM ?? 0.20) * 0.75 : 0) +
        (o.surround && o.surround.kind !== 'none' ? (o.surround.widthM ?? 0.10) + 0.04 : 0);
      belowTop = Math.max(belowTop, o.y1 + trimH);
    }
  }
  const slabH = belowTop > 0 ? Math.min(rawSlabH, Math.max(0.08, b.floorY - belowTop - 0.08)) : rawSlabH;
  const slabBot = b.floorY - slabH;

  // Floor slab
  soup.wallBox(F, t0, t1, slabBot, b.floorY, 0, depth, slot, col, slot, {back: true});

  // Brackets / consoles underneath (clamped cleanly >= 10cm above lower window heads/surrounds!)
  if (b.brackets !== 'none') {
    const nB = b.brackets === 'stone-console' ? 2 : Math.max(2, Math.round(w / 1.1) + 1);
    const bw = b.brackets === 'iron' ? 0.045 : b.brackets === 'timber' ? 0.09 : 0.13;
    const defaultBh = b.brackets === 'iron' ? 0.32 : 0.36;
    const availBh = belowTop > 0 ? Math.max(0, slabBot - belowTop - 0.10) : defaultBh;
    const bh = Math.min(defaultBh, availBh);
    const inset = Math.min(0.18, w * 0.15);
    if (bh >= 0.09) {
      for (let k = 0; k < nB; k++) {
        const cx = t0 + inset + ((w - 2 * inset) * k) / Math.max(1, nB - 1);
        if (bh >= 0.18) {
          // Stepped corbel profile (2 boxes = clean low-poly silhouette)
          soup.wallBox(F, cx - bw / 2, cx + bw / 2, slabBot - bh * 0.45, slabBot, 0, depth * 0.88, slot, shadeHex(col, 0.85), slot, {back: true});
          soup.wallBox(F, cx - bw / 2, cx + bw / 2, slabBot - bh, slabBot - bh * 0.45, 0, depth * 0.42, slot, shadeHex(col, 0.72), slot, {back: true});
        } else {
          // Compact single corbel block when spandrel clearance is tight
          soup.wallBox(F, cx - bw / 2, cx + bw / 2, slabBot - bh, slabBot, 0, depth * 0.76, slot, shadeHex(col, 0.82), slot, {back: true});
        }
      }
    }
  }

  // Guard rail
  const ry0 = b.floorY, ry1 = b.floorY + railH;
  if (b.rail === 'solid') {
    soup.wallBox(F, t0, t1, ry0, ry1, depth - 0.12, depth, slot, col, slot);
    soup.wallBox(F, t0, t0 + 0.12, ry0, ry1, 0, depth - 0.12, slot, col, slot, {back: true});
    soup.wallBox(F, t1 - 0.12, t1, ry0, ry1, 0, depth - 0.12, slot, col, slot, {back: true});
  } else if ((b.rail as string) === 'glass') {
    // Sleek modern glass balcony panel with top handrail & corner posts
    soup.wallBox(F, t0, t1, ry1 - 0.045, ry1, depth - 0.055, depth, 'paint', rCol, 'paint');
    soup.wallBox(F, t0, t0 + 0.04, ry0, ry1, depth - 0.05, depth, 'paint', rCol, 'paint');
    soup.wallBox(F, t1 - 0.04, t1, ry0, ry1, depth - 0.05, depth, 'paint', rCol, 'paint');
    soup.wallQuad(F, t0 + 0.04, t1 - 0.04, ry0 + 0.04, ry1 - 0.045, depth - 0.02, 'glass', '#7c93a3', 'glass', 'pane');
    soup.wallBox(F, t0, t0 + 0.04, ry1 - 0.045, ry1, 0, depth - 0.05, 'paint', rCol, 'paint', {back: true});
    soup.wallBox(F, t1 - 0.04, t1, ry1 - 0.045, ry1, 0, depth - 0.05, 'paint', rCol, 'paint', {back: true});
  } else {
    const rSlot = isStoneBal ? 'stone' : 'paint';
    const postW = isStoneBal ? 0.072 : b.rail === 'turned' ? 0.04 : 0.026;
    // Top & bottom rails (front + both sides)
    soup.wallBox(F, t0, t1, ry1 - 0.055, ry1, depth - 0.065, depth, rSlot, rCol, rSlot);
    soup.wallBox(F, t0, t1, ry0 + 0.04, ry0 + 0.095, depth - 0.055, depth - 0.008, rSlot, rCol, rSlot);
    soup.wallBox(F, t0, t0 + 0.05, ry1 - 0.055, ry1, 0, depth - 0.055, rSlot, rCol, rSlot, {back: true});
    soup.wallBox(F, t1 - 0.05, t1, ry1 - 0.055, ry1, 0, depth - 0.055, rSlot, rCol, rSlot, {back: true});
    const nPosts = Math.max(4, Math.min(10, Math.round(w / (isStoneBal ? 0.22 : 0.24))));
    for (let k = 0; k <= nPosts; k++) {
      const px = t0 + 0.04 + ((w - 0.08) * k) / nPosts;
      soup.wallBox(F, px - postW / 2, px + postW / 2, ry0, ry1 - 0.04, depth - 0.055, depth - 0.008, rSlot, rCol, rSlot, {top: true, bottom: true});
    }
    // Side balusters
    for (const sx of [t0 + 0.02, t1 - 0.02]) {
      soup.wallBox(F, sx - 0.018, sx + 0.018, ry0, ry1 - 0.04, depth * 0.45, depth * 0.45 + 0.035, rSlot, rCol, rSlot, {top: true, bottom: true});
    }
  }
}

function buildErker(soup: ChunkSoupBuilder, F: WallBasis, er: ErkerSpec, W: number, mirror: boolean, defaultCol: string, frameHex: string, glassBase: string, railHex: string, seed: number) {
  const [t0, t1] = spanT(er.t0, er.t1, W, mirror);
  const w = t1 - t0, d = er.depthM ?? 0.72;
  const col = er.colour ?? defaultCol, apronCol = er.apronColour ?? col, fCol = er.frameColour ?? frameHex;
  const storeys: [number, number][] = er.storeys ?? [[er.y0, er.y1]];
  const canted = er.plan === 'canted' || er.plan === 'segmental';
  const chamfer = canted ? Math.min(0.42, w * 0.22) : 0;
  const wallSlot = lumaOf(apronCol) < 0.48 ? 'brick' : 'paint';
  const p = (t: number, y: number, o: number) => soup.pt(F, t, y, o);

  // Helper to extrude a true 3-faceted canted bay prism (or rectangular box) between yA..yB
  const bayPrism = (yA: number, yB: number, depth: number, ch: number, hex: string, slot: string) => {
    const lt0 = t0, lt1 = t0 + ch, rt0 = t1 - ch, rt1 = t1;
    const sideHex = shadeHex(hex, 0.84);
    const topHex = shadeHex(hex, 0.92);
    const botHex = shadeHex(hex, 0.68);
    // Front face
    soup.quad(slot, hex, slot, p(lt1, yA, depth), p(rt0, yA, depth), p(rt0, yB, depth), p(lt1, yB, depth));
    // Left angled/side cheek
    soup.quad(slot, sideHex, slot, p(lt0, yA, 0), p(lt1, yA, depth), p(lt1, yB, depth), p(lt0, yB, 0));
    // Right angled/side cheek
    soup.quad(slot, sideHex, slot, p(rt0, yA, depth), p(rt1, yA, 0), p(rt1, yB, 0), p(rt0, yB, depth));
    // Top & bottom trapezoidal caps (watertight!)
    soup.quad(slot, topHex, slot, p(lt0, yB, 0), p(lt1, yB, depth), p(rt0, yB, depth), p(rt1, yB, 0));
    soup.quad(slot, botHex, slot, p(lt0, yA, 0), p(rt1, yA, 0), p(rt0, yA, depth), p(lt1, yA, depth));
  };

  // Under-erker base apron / corbel soffit
  bayPrism(er.y0 - 0.14, er.y0, d * 0.88, chamfer * 0.85, shadeHex(apronCol, 0.72), wallSlot);

  for (let si = 0; si < storeys.length; si++) {
    const [sy0, sy1] = storeys[si];
    const sh = sy1 - sy0;
    // Sleek authentic Amsterdam bay-window proportions (~74% crisp multi-pane glazing, never chunky white stripes!)
    const apronH = Math.min(er.apronH ?? 0.54, sh * 0.22, 0.58);
    const headH = Math.min(er.headH ?? 0.18, sh * 0.08, 0.20);
    const gY0 = sy0 + apronH, gY1 = sy1 - headH;
    const softApron = lumaOf(apronCol) > 0.80 ? mixHex(apronCol, '#d4cdc0', 0.45) : apronCol;
    const softCol = lumaOf(col) > 0.80 ? mixHex(col, '#d4cdc0', 0.45) : col;
    // Lower solid apron + upper fascia (brick on brick bays, warm painted timber on light bays!)
    bayPrism(sy0, gY0, d, chamfer, softApron, wallSlot);
    bayPrism(gY1, sy1, d + 0.025, chamfer, softCol, wallSlot);

    const gCol = paneGlassHex(glassBase, seed + si * 7, false);
    const lt1 = t0 + chamfer, rt0 = t1 - chamfer;
    const fw = 0.048;

    // Solid shadowed interior backing inset cleanly behind both front & side glazing (zero coplanar z-fighting!)
    if (canted) {
      bayPrism(gY0 + 0.02, gY1 - 0.02, Math.max(0.08, d - 0.12), chamfer * 0.88, '#23282d', 'paint');
    } else {
      soup.wallBox(F, t0 + 0.08, t1 - 0.08, gY0 + 0.02, gY1 - 0.02, 0.04, Math.max(0.10, d - 0.10), 'paint', '#23282d', 'paint', {back: true});
    }
    // Front recessed glass + proud 4-bar frame + mullions (crisp white/dark frames visible from street!)
    soup.quad('glass', gCol, 'glass', p(lt1 + fw, gY0 + fw, d - 0.04), p(rt0 - fw, gY0 + fw, d - 0.04), p(rt0 - fw, gY1 - fw, d - 0.04), p(lt1 + fw, gY1 - fw, d - 0.04), 'pane');
    soup.wallBox(F, lt1, lt1 + fw, gY0, gY1, d - 0.07, d + 0.01, 'frame', fCol, 'frame');
    soup.wallBox(F, rt0 - fw, rt0, gY0, gY1, d - 0.07, d + 0.01, 'frame', fCol, 'frame');
    soup.wallBox(F, lt1 + fw, rt0 - fw, gY0, gY0 + fw, d - 0.07, d + 0.01, 'frame', fCol, 'frame', {left: true, right: true});
    soup.wallBox(F, lt1 + fw, rt0 - fw, gY1 - fw, gY1, d - 0.07, d + 0.01, 'frame', fCol, 'frame', {left: true, right: true});
    const frontW = rt0 - lt1;
    const [cols] = er.panes ?? [Math.max(2, Math.round(frontW / 0.72)), 1];
    for (let c = 1; c < cols; c++) {
      const mx = lt1 + fw + ((frontW - 2 * fw) * c) / cols;
      soup.wallBox(F, mx - 0.02, mx + 0.02, gY0 + fw, gY1 - fw, d - 0.04, d + 0.006, 'frame', fCol, 'frame', {back: true, top: true, bottom: true});
    }
    const trFrac = er.transomAt ?? 0.74;
    const ty = gY0 + (gY1 - gY0) * trFrac;
    soup.wallBox(F, lt1 + fw, rt0 - fw, ty - 0.02, ty + 0.02, d - 0.04, d + 0.008, 'frame', fCol, 'frame', {back: true, left: true, right: true});

    // Side cheeks: angled canted glass + mullions when canted, perpendicular side glass when box!
    if (canted && chamfer > 0.06) {
      // Inset angled cheek glass slightly inward along cheek normal
      const lx0 = t0 + 0.04, lo0 = 0.06, lx1 = lt1 - 0.02, lo1 = d - 0.04;
      const rx0 = rt0 + 0.02, ro0 = d - 0.04, rx1 = t1 - 0.04, ro1 = 0.06;
      // Solid frame border strips along angled cheeks + recessed side glass
      soup.quad('frame', shadeHex(fCol, 0.9), 'frame', p(t0, gY0, 0), p(lt1, gY0, d), p(lt1, gY0 + fw, d), p(t0, gY0 + fw, 0));
      soup.quad('frame', shadeHex(fCol, 0.9), 'frame', p(t0, gY1 - fw, 0), p(lt1, gY1 - fw, d), p(lt1, gY1, d), p(t0, gY1, 0));
      soup.quad('glass', shadeHex(gCol, 0.80), 'glass', p(lx0, gY0 + fw, lo0), p(lx1, gY0 + fw, lo1), p(lx1, gY1 - fw, lo1), p(lx0, gY1 - fw, lo0), 'pane');

      soup.quad('frame', shadeHex(fCol, 0.9), 'frame', p(rt0, gY0, d), p(t1, gY0, 0), p(t1, gY0 + fw, 0), p(rt0, gY0 + fw, d));
      soup.quad('frame', shadeHex(fCol, 0.9), 'frame', p(rt0, gY1 - fw, d), p(t1, gY1 - fw, 0), p(t1, gY1, 0), p(rt0, gY1, d));
      soup.quad('glass', shadeHex(gCol, 0.80), 'glass', p(rx0, gY0 + fw, ro0), p(rx1, gY0 + fw, ro1), p(rx1, gY1 - fw, ro1), p(rx0, gY1 - fw, ro0), 'pane');
    } else {
      soup.wallBox(F, t0, t0 + 0.08, gY0, gY1, 0, 0.08, 'frame', fCol, 'frame', {back: true});
      soup.wallBox(F, t1 - 0.08, t1, gY0, gY1, 0, 0.08, 'frame', fCol, 'frame', {back: true});
      soup.quad('glass', shadeHex(gCol, 0.82), 'glass', p(t0 + 0.02, gY0, 0.08), p(t0 + 0.02, gY0, d - 0.08), p(t0 + 0.02, gY1, d - 0.08), p(t0 + 0.02, gY1, 0.08), 'pane');
      soup.quad('glass', shadeHex(gCol, 0.82), 'glass', p(t1 - 0.02, gY0, d - 0.08), p(t1 - 0.02, gY0, 0.08), p(t1 - 0.02, gY1, 0.08), p(t1 - 0.02, gY1, d - 0.08), 'pane');
    }
  }

  // Top cap / balcony rail
  if (er.cap !== 'none') {
    bayPrism(er.y1, er.y1 + 0.12, d + 0.06, chamfer, col, wallSlot);
    if (er.cap === 'balcony') {
      buildBalcony(soup, F, {t0: er.t0, t1: er.t1, floorY: er.y1 + 0.12, depthM: d + 0.04, slabH: 0, brackets: 'none', rail: 'iron', railH: er.railH ?? 0.88, colour: col, railColour: er.railColour ?? railHex, shadowUnderM: 0}, W, mirror, col, railHex);
    }
  }
}

function buildCorniceRun(soup: ChunkSoupBuilder, F: WallBasis, r0: number, r1: number, c: CorniceSpec, corniceHex: string, friezeHex: string) {
  const h = Math.max(0.14, c.y1 - c.y0), proj = c.projM ?? (c.style === 'entablature' ? 0.38 : c.style === 'overhang' ? 0.42 : c.style === 'brick-corbel' ? 0.16 : 0.24);
  const slot = c.material ?? (c.style === 'brick-corbel' ? 'brick' : lumaOf(corniceHex) > 0.55 ? 'stone' : 'paint');
  if (c.style === 'brick-corbel') {
    // Authentic 1890s Oud-West dark moody red-brick corbelled eaves (tandlijst — e.g. Da Costakade 59-73, De Clercqstraat 59-75!)
    const darkBrick = shadeHex(corniceHex, 0.84);
    const toothH = Math.min(0.14, h * 0.42);
    soup.wallBox(F, r0, r1, c.y1 - toothH, c.y1, 0, proj, 'brick', corniceHex, 'brick', {back: true});
    soup.wallBox(F, r0, r1, c.y0, c.y1 - toothH, 0, proj * 0.42, 'brick', darkBrick, 'brick', {back: true});
    for (let x = r0 + 0.05; x + 0.09 < r1; x += 0.18) {
      soup.wallBox(F, x, x + 0.09, c.y0 + 0.02, c.y1 - toothH, proj * 0.42, proj * 0.86, 'brick', darkBrick, 'brick', {back: true});
    }
    return;
  }
  if (c.style === 'frieze') {
    // Classic 1890s polychrome Dutch Neo-Renaissance brick/buff frieze under eaves (e.g. Da Costakade 97-109!)
    const capH = Math.min(0.15, h * 0.30);
    const frY0 = c.y0 + 0.06, frY1 = c.y1 - capH;
    soup.wallBox(F, r0, r1, c.y0, frY0, 0, proj * 0.45, 'stone', friezeHex, 'stone', {back: true});
    soup.wallBox(F, r0, r1, frY0, frY1, 0, proj * 0.22, 'brick', shadeHex(corniceHex, 0.85), 'brick', {back: true});
    soup.wallBox(F, r0, r1, frY1, c.y1, 0, proj, slot, corniceHex, slot, {back: true});
    for (let x = r0 + 0.06; x + 0.10 < r1; x += 0.22) {
      soup.wallBox(F, x, x + 0.10, frY0 + 0.03, frY1 - 0.02, proj * 0.22, proj * 0.52, 'stone', friezeHex, 'stone', {back: true});
    }
    return;
  }
  if (c.style === 'parapet') {
    soup.wallBox(F, r0, r1, c.y0, c.y1, 0, proj * 0.45, slot, corniceHex, slot, {back: true});
    return;
  }
  if (c.style === 'simple' || c.style === 'overhang') {
    soup.wallBox(F, r0, r1, c.y0, c.y0 + h * 0.45, 0, proj * 0.5, slot, shadeHex(corniceHex, 0.88), slot, {back: true});
    soup.wallBox(F, r0, r1, c.y0 + h * 0.45, c.y1, 0, proj, slot, corniceHex, slot, {back: true});
    return;
  }
  // Profiled cornice or full entablature (architrave + frieze + consoles + projecting corona)
  const archH = h * 0.14, capH = h * 0.34, friezeY0 = c.y0 + archH, friezeY1 = c.y1 - capH;
  soup.wallBox(F, r0, r1, c.y0, friezeY0, 0, proj * 0.35, slot, corniceHex, slot, {back: true});
  if (friezeY1 > friezeY0 + 0.04) {
    soup.wallBox(F, r0, r1, friezeY0, friezeY1, 0, proj * 0.25, slot, friezeHex, slot, {back: true});
  }
  // Projecting corona
  soup.wallBox(F, r0, r1, friezeY1, friezeY1 + capH * 0.42, 0, proj * 0.65, slot, shadeHex(corniceHex, 0.92), slot, {back: true});
  soup.wallBox(F, r0, r1, friezeY1 + capH * 0.42, c.y1, 0, proj, slot, corniceHex, slot, {back: true});
  // Consoles / brackets
  const nC = c.consoles ?? (c.style === 'entablature' ? Math.max(3, Math.round((r1 - r0) / 0.85)) : 0);
  if (nC >= 2 && friezeY1 > friezeY0 + 0.08) {
    const pad = Math.min(0.25, (r1 - r0) * 0.1);
    for (let k = 0; k < nC; k++) {
      const cx = r0 + pad + ((r1 - r0 - 2 * pad) * k) / (nC - 1);
      soup.wallBox(F, cx - 0.07, cx + 0.07, friezeY0 + 0.02, friezeY1, proj * 0.25, proj * 0.82, slot, shadeHex(corniceHex, 0.9), slot, {back: true});
    }
  }
  if (c.dentils) {
    for (let x = r0 + 0.06; x + 0.08 < r1; x += 0.2) {
      soup.wallBox(F, x, x + 0.08, friezeY1 - 0.12, friezeY1, proj * 0.25, proj * 0.58, slot, shadeHex(corniceHex, 0.86), slot, {back: true});
    }
  }
}

function sampleCubic(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  segs: number,
  includeStart = true,
): [number, number][] {
  const out: [number, number][] = [];
  for (let i = includeStart ? 0 : 1; i <= segs; i++) {
    const t = i / segs, mt = 1 - t;
    const x = mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0];
    const y = mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1];
    out.push([x, y]);
  }
  return out;
}

function mirrorHalfProfile(leftHalf: [number, number][]): [number, number][] {
  const out: [number, number][] = [...leftHalf];
  for (let i = leftHalf.length - 1; i >= 0; i--) {
    const [u, y] = leftHalf[i];
    if (Math.abs(u - 0.5) < 1e-4) continue;
    out.push([1 - u, y]);
  }
  return out;
}

/**
 * Smooth, strictly symmetric canonical Dutch gable outlines `[u in 0..1, dy in metres]`.
 * Shared between `buildCrown()`, the `$0` local template fitter, and the 1-shot Opus patcher
 * so rooflines are ALWAYS clean architectural geometry instead of noisy pixel-traced blobs.
 */
export function canonicalGableOutline(
  kind: string,
  riseM: number,
  opts?: { steps?: number; neckFrac?: number; shoulderM?: number; flatTopFrac?: number; towerCap?: 'stepped' | 'curved' | 'flat' },
): [number, number][] {
  const h = Math.max(0.45, riseM);
  switch (kind) {
    case 'pointed':
    case 'triangular':
    case 'bargeboard':
      return [[0, 0], [0.5, h], [1, 0]];
    case 'spout':
      return [[0, 0], [0, h * 0.1], [0.42, h], [0.58, h], [1, h * 0.1], [1, 0]];
    case 'parapet-block':
      return [[0, 0], [0, h], [1, h], [1, 0]];
    case 'pedimented-box':
      // Classic Amsterdam rectangular dormer box topped cleanly by a triangular pediment (e.g. Da Costakade 21/23, Potgieterstraat!)
      return [[0, 0], [0, h * 0.66], [0.5, h], [1, h * 0.66], [1, 0]];
    case 'brick-tower': {
      // Authentic 1890s Oud-West / Jordaan flush brick hoist tower (bakstenen topgevel — Da Costakade 59-69, De Clercqstraat 59-75, Westerstraat 26-28!)
      const cap = opts?.towerCap ?? 'stepped';
      if (cap === 'curved') {
        const left: [number, number][] = [[0, 0], [0, h * 0.72]];
        const segs = 6;
        for (let i = 1; i <= segs; i++) {
          const f = i / segs;
          left.push([0.5 * f, h * (0.72 + 0.28 * Math.sin((Math.PI / 2) * f))]);
        }
        return mirrorHalfProfile(left);
      }
      if (cap === 'flat') {
        return [[0, 0], [0, h], [1, h], [1, 0]];
      }
      // Classic 2-step brick hoist tower (e.g. De Clercqstraat 61-75, Westerstraat 26-28)
      return mirrorHalfProfile([[0, 0], [0, h * 0.56], [0.16, h * 0.56], [0.16, h * 0.80], [0.32, h * 0.80], [0.32, h]]);
    }
    case 'trapezoid': {
      // Crisp 1890s Oud-West vertical brick attic pier / flat-topped masonry dormer gable (never a pointy pyramid!)
      const ft = opts?.flatTopFrac ?? 0.78;
      const ml = (1 - ft) / 2;
      return [[0, 0], [ml * 0.85, h * 0.32], [ml, h], [1 - ml, h], [1 - ml * 0.85, h * 0.32], [1, 0]];
    }
    case 'dormer':
      // Classic Amsterdam vertical-cheek pedimented dormer (NOT a steep pointy chevron hut!)
      return [[0, 0], [0.02, h * 0.78], [0.5, h], [0.98, h * 0.78], [1, 0]];
    case 'pediment': {
      const sh = opts?.shoulderM ?? h * 0.38;
      return [[0, 0], [0, sh], [0.5, h], [1, sh], [1, 0]];
    }
    case 'shouldered': {
      const sh = opts?.shoulderM ?? Math.min(0.55, h * 0.25);
      const ft = opts?.flatTopFrac ?? 0.34;
      return [[0, 0], [0, sh], [(1 - ft) / 2, h], [(1 + ft) / 2, h], [1, sh], [1, 0]];
    }
    case 'stepped':
    case 'step': {
      const steps = opts?.steps ?? 3;
      const topW = opts?.flatTopFrac ?? 0.22;
      const stepW = (1 - topW) / (2 * steps);
      const stepH = h / (steps + 1);
      const left: [number, number][] = [[0, 0]];
      for (let i = 0; i < steps; i++) {
        left.push([i * stepW, (i + 1) * stepH], [(i + 1) * stepW, (i + 1) * stepH]);
      }
      left.push([(1 - topW) / 2, h]);
      return mirrorHalfProfile(left);
    }
    case 'arch-crest': {
      // Smooth neoclassical semicircular lunette crest sitting on a short cornice shoulder (e.g. Amstel P4/P9)
      const left: [number, number][] = [[0, 0], [0, h * 0.18], [0.14, h * 0.22]];
      const rx = 0.36, ry = h * 0.78, y0 = h * 0.22;
      const segs = 8;
      for (let i = 1; i <= segs; i++) {
        const ang = Math.PI - (Math.PI / 2) * (i / segs);
        left.push([0.5 + Math.cos(ang) * rx, y0 + Math.sin(ang) * ry]);
      }
      return mirrorHalfProfile(left);
    }
    case 'segmental': {
      // Gentle arched baroque/neoclassical pediment crest
      const left: [number, number][] = [[0, 0], [0, h * 0.26]];
      const segs = 8;
      for (let i = 1; i <= segs; i++) {
        const f = i / segs;
        const u = 0.5 * f;
        const y = h * (0.26 + 0.74 * Math.sin((Math.PI / 2) * f));
        left.push([u, y]);
      }
      return mirrorHalfProfile(left);
    }
    case 'crest': {
      // Ornamental Amsterdam lijstgevel cornice crest: graceful concave scrolled volutes rising to a classical central arch/pediment!
      const left: [number, number][] = [[0, 0], [0, h * 0.16]];
      left.push(
        ...sampleCubic([0, h * 0.16], [0.16, h * 0.18], [0.22, h * 0.62], [0.34, h * 0.72], 6, false),
      );
      const capSegs = 5;
      for (let i = 1; i <= capSegs; i++) {
        const f = i / capSegs;
        left.push([0.34 + 0.16 * f, h * (0.72 + 0.28 * Math.sin((Math.PI / 2) * f))]);
      }
      return mirrorHalfProfile(left);
    }
    case 'neck': {
      // Authentic 17th-c Amsterdam halsgevel: PURE tall slender vertical brick neck (~44% width, NO fat brick wings!)
      // Carved white sandstone klauwstukken scrolls + classical pediment cap are sculpted separately in buildCrown!
      const nw = opts?.neckFrac ?? 0.44;
      const nl = (1 - nw) / 2;
      const left: [number, number][] = [
        [nl, 0],
        [nl, h * 0.86],
        [0.5, h * 0.86],
      ];
      return mirrorHalfProfile(left);
    }
    case 'bell':
    default: {
      // Authentic 18th-c Amsterdam klokgevel: graceful S-curve concave base -> slender convex waist -> refined rounded crown (never bulbous!)
      const nw = opts?.neckFrac ?? 0.38;
      const nl = (1 - nw) / 2;
      const left: [number, number][] = [[0, 0], [0, h * 0.08]];
      // Sweeping S-curve bell shoulder
      left.push(
        ...sampleCubic([0, h * 0.08], [nl * 0.78, h * 0.10], [nl * 0.56, h * 0.66], [nl, h * 0.82], 8, false),
      );
      // Refined semicircular bell crown
      const capSegs = 6;
      for (let i = 1; i <= capSegs; i++) {
        const ang = Math.PI - (Math.PI / 2) * (i / capSegs);
        left.push([0.5 + Math.cos(ang) * (nw / 2), h * 0.82 + Math.sin(ang) * (h * 0.18)]);
      }
      return mirrorHalfProfile(left);
    }
  }
}

function crownOutlinePoints(c: CrownSpec, spanW: number): [number, number][] {
  if (c.outline && c.outline.length >= 3) {
    return c.outline.map(([u, dy]) => [u * spanW, dy]);
  }
  const kind = c.kind ?? 'pointed';
  // Prevent narrow semicircular arch-crests from stretching into "cream eggs",
  // and narrow pointed/neck/bell gables from stretching into needle spikes / bullet towers!
  const rawRise = c.riseM ?? 2.2;
  const rise =
    kind === 'arch-crest' || kind === 'segmental'
      ? Math.min(rawRise, Math.max(0.55, spanW * 0.42))
      : kind === 'brick-tower'
        ? Math.min(rawRise, 3.15, Math.max(2.55, spanW * 1.32))
        : Math.min(rawRise, Math.max(1.85, spanW * 0.90));
  return canonicalGableOutline(kind, rise, {
    steps: c.steps,
    neckFrac: c.neckFrac,
    shoulderM: c.shoulderM,
    flatTopFrac: c.flatTopFrac,
    towerCap: c.towerCap,
  }).map(([u, dy]) => [u * spanW, dy]);
}

function buildCrown(
  soup: ChunkSoupBuilder,
  F: WallBasis,
  c: CrownSpec,
  W: number,
  eavesM: number,
  mirror: boolean,
  ctx: {wallSlot: string; wallHex: string; stoneHex: string; frameHex: string; glassBase: string; seed: number},
) {
  const [ct0, ct1] = spanT(c.t0 ?? 0, c.t1 ?? 1, W, mirror);
  const spanW = ct1 - ct0;
  if (spanW < 0.5) return;
  let pts = crownOutlinePoints(c, spanW);
  if (mirror && c.outline) {
    pts = pts.map(([u, dy]) => [spanW - u, dy] as [number, number]).reverse();
  }
  const absPts: [number, number][] = pts.map(([u, dy]) => [ct0 + u, eavesM + dy]);
  const slot = c.wallSlot ? wallSlotOf(c.wallSlot) : ctx.wallSlot;
  const hex = c.wallColour ?? ctx.wallHex;
  const thick = 0.36;

  // Extruded brick/stucco gable wall (back at -thick, front at 0 — seamlessly flush with the main wall!)
  soup.wallPoly(F, absPts, -thick, 0, slot, hex, 'wall');

  // Continuous mitered stone coping ribbon along the upper gable curve (skipped on neck gables which use
  // dedicated sculpted sandstone klauwstukken scrolls + classical top pediment, and on brick-tower / pedimented-box
  // which emit their own crisp architectural brick caps or triangular pediments!)
  if (c.kind !== 'neck' && c.kind !== 'brick-tower' && c.kind !== 'pedimented-box') {
    const copCol = c.coping?.colour ?? (c.kind === 'bargeboard' ? '#36322e' : shadeHex(ctx.stoneHex, 0.85));
    const copH = c.coping?.h ?? (c.kind === 'bargeboard' ? 0.14 : c.kind === 'dormer' ? 0.075 : 0.11);
    const copOut = c.coping?.outM ?? (c.kind === 'bargeboard' ? 0.22 : c.kind === 'dormer' ? 0.08 : 0.12);
    const copSlot = lumaOf(copCol) > 0.52 ? 'stone' : 'paint';
    // Extract the continuous upper edge chain (skipping only degenerate endpoints right at eaves)
    const edgeNormals: ([number, number] | null)[] = [];
    for (let i = 0; i < absPts.length - 1; i++) {
      const [x0, y0] = absPts[i], [x1, y1] = absPts[i + 1];
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
      const isBase = y0 <= eavesM + 0.01 && y1 <= eavesM + 0.01;
      if (isBase || len < 0.02) {
        edgeNormals.push(null);
      } else {
        const nx = -dy / len, ny = dx / len;
        edgeNormals.push(ny >= -0.35 ? [nx, ny] : null);
      }
    }
    const miterOffset = (vi: number): [number, number] | null => {
      const prev = vi > 0 ? edgeNormals[vi - 1] : null;
      const next = vi < edgeNormals.length ? edgeNormals[vi] : null;
      if (!prev && !next) return null;
      if (prev && !next) return [prev[0] * copH, prev[1] * copH];
      if (!prev && next) return [next[0] * copH, next[1] * copH];
      const sx = prev![0] + next![0], sy = prev![1] + next![1];
      const sl = Math.hypot(sx, sy);
      if (sl < 1e-3) return [next![0] * copH, next![1] * copH];
      const ux = sx / sl, uy = sy / sl;
      const dot = Math.max(0.55, ux * next![0] + uy * next![1]); // cap sharp bevel miters
      const m = copH / dot;
      return [ux * m, uy * m];
    };
    for (let i = 0; i < edgeNormals.length; i++) {
      if (!edgeNormals[i]) continue;
      const [x0, y0] = absPts[i], [x1, y1] = absPts[i + 1];
      const o0 = miterOffset(i) ?? [edgeNormals[i]![0] * copH, edgeNormals[i]![1] * copH];
      const o1 = miterOffset(i + 1) ?? [edgeNormals[i]![0] * copH, edgeNormals[i]![1] * copH];
      const poly: [number, number][] = [
        [x0, y0],
        [x1, y1],
        [x1 + o1[0], y1 + o1[1]],
        [x0 + o0[0], y0 + o0[1]],
      ];
      soup.wallPoly(F, poly, -thick * 0.45, copOut, copSlot, copCol, copSlot);
    }
  }

  // Optional classic Amsterdam hoisting beam (hijsbalk) just below the gable peak (neck gables emit their own under cornice)
  if (c.hoistBeam && c.kind !== 'neck') {
    let peakX = (ct0 + ct1) / 2, peakY = eavesM;
    for (const [x, y] of absPts) if (y > peakY) { peakY = y; peakX = x; }
    const rise = peakY - eavesM;
    if (rise >= 1.1) {
      const yFrac = typeof c.hoistBeam === 'object' ? (c.hoistBeam.yFrac ?? 0.80) : 0.80;
      const bCol = typeof c.hoistBeam === 'object' ? (c.hoistBeam.colour ?? '#2a2623') : '#2a2623';
      const by = eavesM + rise * yFrac;
      soup.wallBox(F, peakX - 0.08, peakX + 0.08, by - 0.08, by + 0.08, 0, 0.72, 'paint', bCol, 'paint', {back: true});
      soup.wallBox(F, peakX - 0.03, peakX + 0.03, by - 0.24, by - 0.08, 0.56, 0.64, 'paint', '#1e1f21', 'paint');
    }
  }

  // Optional horizontal bands clipped to crown span
  for (const b of c.bands ?? []) {
    const by = eavesM + b.yAboveEavesM;
    const span = crownHorizontalSpanAt(absPts, by + b.h / 2);
    if (span && span[1] - span[0] > 0.2) {
      soup.wallBox(F, span[0], span[1], by, by + b.h, 0, 0.06, 'stone', b.colour ?? ctx.stoneHex, 'stone', {back: true});
    }
  }

  // Optional finial at peak
  if (c.finial) {
    let peakX = (ct0 + ct1) / 2, peakY = eavesM;
    for (const [x, y] of absPts) if (y > peakY) { peakY = y; peakX = x; }
    const fh = c.finial.h ?? 0.45, fCol = c.finial.colour ?? ctx.stoneHex;
    const fSlot = lumaOf(fCol) > 0.55 ? 'stone' : 'paint';
    if (c.finial.style === 'spike') {
      soup.wallBox(F, peakX - 0.035, peakX + 0.035, peakY - 0.05, peakY + fh, -0.05, 0.06, fSlot, fCol, fSlot);
    } else if (c.finial.style === 'pediment' || c.finial.style === 'crest') {
      soup.wallBox(F, peakX - spanW * 0.24, peakX + spanW * 0.24, peakY - 0.05, peakY + fh * 0.45, -0.1, 0.14, fSlot, fCol, fSlot);
      soup.wallPoly(F, [[peakX - spanW * 0.22, peakY + fh * 0.45], [peakX + spanW * 0.22, peakY + fh * 0.45], [peakX, peakY + fh]], -0.08, 0.12, fSlot, fCol, fSlot);
    } else {
      soup.wallBox(F, peakX - 0.12, peakX + 0.12, peakY - 0.04, peakY + fh * 0.45, -0.08, 0.1, fSlot, fCol, fSlot);
      soup.wallBox(F, peakX - 0.08, peakX + 0.08, peakY + fh * 0.45, peakY + fh, -0.06, 0.08, fSlot, fCol, fSlot);
    }
  }

  const actualPeakY = absPts.reduce((m, pt) => Math.max(m, pt[1]), eavesM + 0.5);
  const actualRise = Math.max(0.5, actualPeakY - eavesM);

  // Crisp overhanging top cap cornice on flat-topped square box dormers (parapet-block), flush brick hoist towers (brick-tower),
  // pedimented box dormers (pedimented-box), and sculpted classical dormers
  if (c.kind === 'parapet-block') {
    const capCol = c.coping?.colour ?? shadeHex(ctx.stoneHex, 0.88);
    const capSlot = lumaOf(capCol) > 0.52 ? 'stone' : 'paint';
    soup.wallBox(F, ct0 - 0.10, ct1 + 0.10, actualPeakY - 0.08, actualPeakY + 0.12, -thick * 0.6, 0.18, capSlot, capCol, capSlot, {back: true});
  } else if (c.kind === 'brick-tower') {
    // Authentic 1890s Oud-West / Jordaan flush brick hoist tower (bakstenen topgevel): dark brick coping + corbelled shoulder — ZERO white Baroque scrolls!
    const brickCap = c.coping?.colour ?? shadeHex(hex, 0.80);
    const capSlot = lumaOf(brickCap) > 0.55 ? 'stone' : 'brick';
    const capH = 0.095;
    for (let i = 0; i < absPts.length - 1; i++) {
      const [x0, y0] = absPts[i], [x1, y1] = absPts[i + 1];
      if (y0 <= eavesM + 0.02 && y1 <= eavesM + 0.02) continue;
      if (Math.abs(x1 - x0) < 0.03) continue; // skip vertical cheeks; cap horizontal & curved top runs cleanly
      soup.wallPoly(
        F,
        [[x0 - 0.02, y0], [x1 + 0.02, y1], [x1 + 0.02, y1 + capH], [x0 - 0.02, y0 + capH]],
        -thick * 0.55,
        0.13,
        capSlot,
        brickCap,
        capSlot,
      );
    }
    // Subtle recessed brick edge pilasters framing the hoist tower cheeks
    const pilW = Math.min(0.16, spanW * 0.09);
    soup.wallBox(F, ct0, ct0 + pilW, eavesM, eavesM + actualRise * 0.58, 0, 0.055, 'brick', shadeHex(hex, 0.88), 'brick', {back: true});
    soup.wallBox(F, ct1 - pilW, ct1, eavesM, eavesM + actualRise * 0.58, 0, 0.055, 'brick', shadeHex(hex, 0.88), 'brick', {back: true});
  } else if (c.kind === 'pedimented-box') {
    // Classic Amsterdam rectangular dormer box with crisp overhanging cornice + triangular pediment on top (Da Costakade 21/23, Potgieterstraat!)
    const trimCol = c.coping?.colour ?? ctx.frameHex;
    const trimSlot = lumaOf(trimCol) > 0.52 ? 'stone' : 'paint';
    const boxTopY = eavesM + actualRise * 0.66;
    const midX = (ct0 + ct1) / 2;
    // Horizontal cornice separating the rectangular box from the triangular pediment above
    soup.wallBox(F, ct0 - 0.12, ct1 + 0.12, boxTopY - 0.06, boxTopY + 0.08, -thick * 0.5, 0.18, trimSlot, trimCol, trimSlot, {back: true});
    // Crisp triangular pediment raking cornice + shadowed tympanum
    const raking = 0.095;
    soup.wallPoly(
      F,
      [[ct0 - 0.11, boxTopY + 0.06], [midX, actualPeakY + raking], [ct1 + 0.11, boxTopY + 0.06], [ct1 + 0.02, boxTopY + 0.06], [midX, actualPeakY - 0.02], [ct0 - 0.02, boxTopY + 0.06]],
      -thick * 0.45,
      0.16,
      trimSlot,
      trimCol,
      trimSlot,
    );
    soup.wallPoly(
      F,
      [[ct0 + 0.05, boxTopY + 0.08], [ct1 - 0.05, boxTopY + 0.08], [midX, actualPeakY - 0.04]],
      0.0,
      0.06,
      trimSlot,
      shadeHex(trimCol, 0.80),
      trimSlot,
    );
    // Crisp side pilasters on the rectangular box cheeks
    const pilW = Math.min(0.11, spanW * 0.065);
    soup.wallBox(F, ct0, ct0 + pilW, eavesM, boxTopY - 0.06, 0, 0.065, trimSlot, trimCol, trimSlot, {back: true});
    soup.wallBox(F, ct1 - pilW, ct1, eavesM, boxTopY - 0.06, 0, 0.065, trimSlot, trimCol, trimSlot, {back: true});
    // Authentic Amsterdam wooden dormer hoisting beam (hijsbalk) protruding from the pediment peak!
    if (c.hoistBeam !== false) {
      const bCol = typeof c.hoistBeam === 'object' ? (c.hoistBeam.colour ?? trimCol) : trimCol;
      const by = actualPeakY - 0.10;
      soup.wallBox(F, midX - 0.06, midX + 0.06, by - 0.06, by + 0.06, 0, 0.62, trimSlot, bCol, trimSlot, {back: true});
      soup.wallBox(F, midX - 0.025, midX + 0.025, by - 0.20, by - 0.06, 0.48, 0.55, 'paint', '#1e1f21', 'paint');
    }
  } else if (c.kind === 'dormer') {
    const isBrickDormer = lumaOf(hex) < 0.44 && (c.wallSlot === 'brick' || (!c.wallSlot && (slot === 'brick' || hex.toLowerCase() === ctx.wallHex.toLowerCase())));
    if (isBrickDormer) {
      // Authentic 1890s Oud-West / Amsterdam flat-topped corbelled brick hoist-tower dormer (hijskap) — NOT a white wooden pediment!
      const capCol = c.coping?.colour ?? shadeHex(hex, 0.86);
      const capSlot = lumaOf(capCol) > 0.52 ? 'stone' : 'brick';
      const eaveH = Math.min(0.16, actualRise * 0.11);
      soup.wallBox(F, ct0 - 0.08, ct1 + 0.08, actualPeakY - eaveH, actualPeakY + 0.08, -thick * 0.55, 0.16, capSlot, capCol, capSlot, {back: true});
      soup.wallBox(F, ct0 - 0.03, ct1 + 0.03, actualPeakY - eaveH * 1.9, actualPeakY - eaveH, -thick * 0.2, 0.07, capSlot, shadeHex(capCol, 0.92), capSlot, {back: true});
      // Classic protruding dark timber hoist beam right under the brick tower cap
      const midX = (ct0 + ct1) / 2;
      const beamY = actualPeakY - eaveH * 0.95;
      soup.wallBox(F, midX - 0.055, midX + 0.055, beamY - 0.055, beamY + 0.055, 0, 0.58, 'paint', '#2d2a27', 'paint', {back: true});
    } else {
      const trimCol = c.coping?.colour ?? ctx.frameHex;
      const trimSlot = lumaOf(trimCol) > 0.52 ? 'stone' : 'paint';
      // Classic Amsterdam wooden roof-dormer projecting cornice + sculpted pointed pediment + slim cheek pilasters & side scrolls
      const eaveH = Math.min(0.14, actualRise * 0.10);
      soup.wallBox(F, ct0 - 0.11, ct1 + 0.11, actualPeakY - eaveH, actualPeakY + 0.04, -thick * 0.5, 0.17, trimSlot, trimCol, trimSlot, {back: true});
      const pedH = Math.min(0.52, Math.max(0.28, spanW * 0.24));
      const midX = (ct0 + ct1) / 2;
      soup.wallPoly(
        F,
        [[ct0 - 0.08, actualPeakY + 0.04], [ct1 + 0.08, actualPeakY + 0.04], [midX, actualPeakY + 0.04 + pedH]],
        -thick * 0.45,
        0.14,
        trimSlot,
        trimCol,
        trimSlot,
      );
      // Subtle recessed tympanum inside the pediment for crisp 3D shadow contrast
      soup.wallPoly(
        F,
        [[ct0 + 0.06, actualPeakY + 0.08], [ct1 - 0.06, actualPeakY + 0.08], [midX, actualPeakY + 0.04 + pedH * 0.72]],
        0.08,
        0.145,
        trimSlot,
        shadeHex(trimCol, 0.84),
        trimSlot,
      );
      const pilW = Math.min(0.11, spanW * 0.065);
      soup.wallBox(F, ct0, ct0 + pilW, eavesM, actualPeakY - eaveH, 0, 0.065, trimSlot, trimCol, trimSlot, {back: true});
      soup.wallBox(F, ct1 - pilW, ct1, eavesM, actualPeakY - eaveH, 0, 0.065, trimSlot, trimCol, trimSlot, {back: true});
      // Small carved side scroll cheeks (wangstukken) anchoring the dormer onto the roof slope
      const scrollW = Math.min(0.14, spanW * 0.10);
      const scrollH = Math.min(0.42, actualRise * 0.30);
      soup.wallPoly(F, [[ct0 - scrollW, eavesM], [ct0, eavesM], [ct0, eavesM + scrollH]], -0.10, 0.05, trimSlot, trimCol, trimSlot);
      soup.wallPoly(F, [[ct1, eavesM], [ct1 + scrollW, eavesM], [ct1, eavesM + scrollH]], -0.10, 0.05, trimSlot, trimCol, trimSlot);
    }
  } else if (c.kind === 'crest') {
    // Sculpted ornamental cartouche & pediment cap on classical Amsterdam cornice crests
    const cCol = c.coping?.colour ?? ctx.stoneHex;
    const cSlot = lumaOf(cCol) > 0.52 ? 'stone' : 'paint';
    const midX = (ct0 + ct1) / 2;
    const cw = Math.min(0.55, spanW * 0.26);
    soup.wallBox(F, midX - cw * 0.55, midX + cw * 0.55, eavesM + actualRise * 0.22, eavesM + actualRise * 0.72, 0, 0.08, cSlot, shadeHex(cCol, 0.92), cSlot, {back: true});
    soup.wallBox(F, ct0, ct1, eavesM, eavesM + Math.min(0.16, actualRise * 0.20), 0, 0.09, cSlot, cCol, cSlot, {back: true});
  } else if (c.kind === 'bell') {
    // Sculpted classical limestone crown crest at the peak of 17th/18th-c Amsterdam bell gables
    const cCol = c.coping?.colour ?? ctx.stoneHex;
    const cSlot = lumaOf(cCol) > 0.52 ? 'stone' : 'paint';
    const midX = (ct0 + ct1) / 2;
    const capW = Math.min(1.05, spanW * 0.24);
    const capH = Math.min(0.28, actualRise * 0.10);
    soup.wallBox(F, midX - capW / 2, midX + capW / 2, actualPeakY - 0.04, actualPeakY + capH * 0.45, -0.12, 0.16, cSlot, cCol, cSlot, {back: true});
    soup.wallPoly(
      F,
      [[midX - capW * 0.44, actualPeakY + capH * 0.45], [midX + capW * 0.44, actualPeakY + capH * 0.45], [midX + capW * 0.22, actualPeakY + capH * 1.15], [midX - capW * 0.22, actualPeakY + capH * 1.15]],
      -0.10,
      0.14,
      cSlot,
      cCol,
      cSlot,
    );
  }

  // Sculpted sandstone klauwstukken scrolls + classical horizontal cornice & curved segmental pediment on neck gables (halsgevels)!
  if (c.kind === 'neck') {
    const sCol = c.scrolls?.colour ?? c.coping?.colour ?? mixHex(ctx.stoneHex, '#e8e3d8', 0.35);
    const sShade = shadeHex(sCol, 0.86);
    const nw = (c.neckFrac ?? 0.44) * spanW;
    const midX = (ct0 + ct1) / 2;
    const nlAbs = midX - nw / 2;
    const nrAbs = midX + nw / 2;
    const neckH = actualRise; // top of brick neck (eavesM + neckH = actualPeakY)
    const scrollH = Math.min(neckH * 0.84, Math.max(1.15, neckH * 0.72));
    const wingW = Math.max(0.28, nlAbs - ct0);

    // Subtle sandstone eaves plinth strip anchoring the klauwstukken on both shoulders
    soup.wallBox(F, ct0, nlAbs + 0.02, eavesM, eavesM + 0.14, -0.22, 0.08, 'stone', sCol, 'stone', {back: true});
    soup.wallBox(F, nrAbs - 0.02, ct1, eavesM, eavesM + 0.14, -0.22, 0.08, 'stone', sCol, 'stone', {back: true});

    // Left & right carved Baroque sandstone klauwstukken sweeping cleanly from outer eaves flush into the vertical brick neck!
    const leftScrollCurve = sampleCubic(
      [ct0 + 0.04, eavesM + 0.14],
      [ct0 + wingW * 0.36, eavesM + 0.22],
      [ct0 + wingW * 0.56, eavesM + scrollH * 0.82],
      [nlAbs + 0.02, eavesM + scrollH],
      7,
      true,
    );
    const leftScrollPoly: [number, number][] = [
      [ct0 + 0.04, eavesM + 0.14],
      [nlAbs + 0.02, eavesM + 0.14],
      [nlAbs + 0.02, eavesM + scrollH],
      ...[...leftScrollCurve].reverse().slice(1, -1),
    ];
    soup.wallPoly(F, leftScrollPoly, -0.24, 0.08, 'stone', sCol, 'stone');
    // Stepped carved stone cheek beading along the vertical neck edge (classic Amsterdam halsgevel detail!)
    soup.wallBox(F, nlAbs - 0.07, nlAbs + 0.02, eavesM + 0.14, eavesM + neckH, -0.06, 0.07, 'stone', sCol, 'stone', {back: true});

    const rightScrollCurve = sampleCubic(
      [nrAbs - 0.02, eavesM + scrollH],
      [ct1 - wingW * 0.56, eavesM + scrollH * 0.82],
      [ct1 - wingW * 0.36, eavesM + 0.22],
      [ct1 - 0.04, eavesM + 0.14],
      7,
      true,
    );
    const rightScrollPoly: [number, number][] = [
      [nrAbs - 0.02, eavesM + 0.14],
      [ct1 - 0.04, eavesM + 0.14],
      ...[...rightScrollCurve].reverse().slice(1, -1),
      [nrAbs - 0.02, eavesM + scrollH],
    ];
    soup.wallPoly(F, rightScrollPoly, -0.24, 0.08, 'stone', sCol, 'stone');
    soup.wallBox(F, nrAbs - 0.02, nrAbs + 0.07, eavesM + 0.14, eavesM + neckH, -0.06, 0.07, 'stone', sCol, 'stone', {back: true});

    // Small sandstone corner urn/ball finials at the outer feet of the klauwstukken
    for (const fx of [ct0 + 0.10, ct1 - 0.10]) {
      soup.wallBox(F, fx - 0.06, fx + 0.06, eavesM + 0.14, eavesM + 0.32, -0.14, 0.09, 'stone', sCol, 'stone', {back: true});
    }

    // Crisp overhanging classical sandstone cornice shelf + curved segmental pediment (fronton) capping the neck!
    const corY = eavesM + neckH;
    soup.wallBox(F, nlAbs - 0.15, nrAbs + 0.15, corY - 0.04, corY + 0.12, -0.26, 0.18, 'stone', sCol, 'stone', {back: true});
    const pedH = Math.min(0.46, Math.max(0.24, nw * 0.21));
    const pedPts: [number, number][] = [[nlAbs - 0.10, corY + 0.12], [nrAbs + 0.10, corY + 0.12]];
    for (let k = 6; k >= 0; k--) {
      const f = k / 6;
      const px = nlAbs - 0.10 + (nw + 0.20) * f;
      const py = corY + 0.12 + pedH * Math.sin(Math.PI * f);
      pedPts.push([px, py]);
    }
    soup.wallPoly(F, pedPts, -0.22, 0.15, 'stone', sCol, 'stone');
    // Subtle recessed tympanum inside the curved pediment for rich shadow depth
    const tympPts: [number, number][] = [[nlAbs + 0.06, corY + 0.14], [nrAbs - 0.06, corY + 0.14]];
    for (let k = 4; k >= 0; k--) {
      const f = k / 4;
      const px = nlAbs + 0.06 + Math.max(0.2, nw - 0.12) * f;
      const py = corY + 0.14 + pedH * 0.68 * Math.sin(Math.PI * f);
      tympPts.push([px, py]);
    }
    soup.wallPoly(F, tympPts, 0.08, 0.156, 'stone', sShade, 'stone');
    // Subtle sculpted frieze/hoist beam right under the top cornice
    soup.wallBox(F, midX - 0.06, midX + 0.06, corY - 0.18, corY - 0.06, 0, 0.56, 'paint', '#2a2623', 'paint', {back: true});
  } else if (c.scrolls) {
    const sCol = c.scrolls.colour ?? ctx.stoneHex;
    const sh = c.scrolls.h ?? Math.min(1.18, actualRise * 0.48);
    const sw = Math.min(0.62, spanW * 0.23);
    soup.wallPoly(F, [[ct0, eavesM], [ct0 + sw, eavesM], [ct0 + sw, eavesM + sh], [ct0 + sw * 0.45, eavesM + sh * 0.72], [ct0 + sw * 0.22, eavesM + sh * 0.36]], -0.15, 0.10, 'stone', sCol, 'stone');
    soup.wallPoly(F, [[ct1 - sw, eavesM], [ct1, eavesM], [ct1 - sw * 0.22, eavesM + sh * 0.36], [ct1 - sw * 0.45, eavesM + sh * 0.72], [ct1 - sw, eavesM + sh]], -0.15, 0.10, 'stone', sCol, 'stone');
  }

  // Attic openings inside the crown: supports oculus (round), semicircular fanlight, wide/paired loft windows, and hoist shutters!
  const crownPeakY = absPts.reduce((m, [, y]) => Math.max(m, y), eavesM);
  const crownRise = Math.max(0.5, crownPeakY - eavesM);
  const isCompactDormer = (c.kind === 'dormer' || c.kind === 'parapet-block' || c.kind === 'pedimented-box' || c.kind === 'brick-tower') && spanW < 3.6;
  const allowWide = !!c.wideAttic || (c.openings?.length ?? 0) >= 2;
  for (let i = 0; i < (c.openings ?? []).length; i++) {
    const rawAo = resolveOpeningMetres(c.openings![i], W, mirror);
    const isOculus = rawAo.head === 'oculus';
    const isFanlight = rawAo.head === 'round';
    // Clamp attic opening inside realistic Dutch loft / dormer / fanlight dimensions & gable bounds
    const maxAtticH = isOculus
      ? Math.min(0.95, Math.max(0.45, crownRise * 0.42))
      : c.kind === 'pedimented-box'
        ? Math.min(1.25, Math.max(0.65, crownRise * 0.50))
        : c.kind === 'brick-tower'
          ? Math.min(1.85, Math.max(1.05, crownRise * 0.68))
          : isCompactDormer
            ? Math.min(1.55, Math.max(0.85, crownRise * 0.68))
            : isFanlight || allowWide
              ? Math.min(1.45, Math.max(0.80, crownRise * 0.58))
              : Math.min(1.25, Math.max(0.75, crownRise * 0.44));
    const maxPeakForOp =
      c.kind === 'pedimented-box'
        ? eavesM + crownRise * 0.62
        : c.kind === 'brick-tower'
          ? crownPeakY - Math.min(0.42, crownRise * 0.16)
          : crownPeakY - (isCompactDormer ? 0.16 : 0.22);
    const cy0 = clamp(rawAo.y0, eavesM + 0.08, Math.max(eavesM + 0.10, maxPeakForOp - 0.38));
    const cy1 = clamp(Math.min(rawAo.y1, cy0 + maxAtticH), cy0 + 0.35, maxPeakForOp);
    const spanAtTop = crownHorizontalSpanAt(absPts, cy1 - 0.05) ?? [ct0 + 0.12, ct1 - 0.12];
    const spanAtBot = crownHorizontalSpanAt(absPts, cy0 + 0.05) ?? [ct0 + 0.12, ct1 - 0.12];
    const minT = Math.max(ct0 + 0.08, spanAtTop[0] + 0.06, spanAtBot[0] + 0.06);
    const maxT = Math.min(ct1 - 0.08, spanAtTop[1] - 0.06, spanAtBot[1] - 0.06);
    let ctA = clamp(rawAo.t0, minT, maxT);
    let ctB = clamp(rawAo.t1, minT, maxT);
    const maxAtticW = isOculus
      ? Math.min(0.95, Math.max(0.48, (cy1 - cy0) * 1.12))
      : isCompactDormer
        ? Math.min(1.55, Math.max(0.82, spanW * 0.64))
        : isFanlight || allowWide
          ? Math.min(2.15, Math.max(1.05, spanW * 0.56))
          : Math.min(1.05, Math.max(0.65, spanW * 0.26));
    if (ctB - ctA > maxAtticW) {
      const mid = (ctA + ctB) / 2;
      ctA = clamp(mid - maxAtticW / 2, minT, maxT);
      ctB = clamp(mid + maxAtticW / 2, minT, maxT);
    }
    if (ctB - ctA < 0.24 || cy1 - cy0 < 0.32) continue;
    const ao = {...rawAo, t0: ctA, t1: ctB, w: ctB - ctA, y0: cy0, y1: cy1, h: cy1 - cy0};
    const fw = Math.min(ao.frameW ?? 0.048, ao.w * 0.12);
    const fCol = ao.frameColour ?? ctx.frameHex;
    const barCol = mixHex(fCol, '#8e8a82', lumaOf(fCol) > 0.55 ? 0.24 : 0.10);
    const gHex = paneGlassHex(ctx.glassBase, ctx.seed + i * 19, true, ao.glassTone);

    if (isOculus) {
      // Authentic 17th/18th-c Amsterdam circular/oval oculus window with stone ring + cross glazing bars!
      const cx = (ao.t0 + ao.t1) / 2, cy = (ao.y0 + ao.y1) / 2;
      const rx = ao.w / 2, ry = ao.h / 2;
      const irx = Math.max(0.08, rx - fw * 1.35), iry = Math.max(0.08, ry - fw * 1.35);
      const segs = 12;
      const p = (x: number, y: number, out: number) => soup.pt(F, x, y, out);
      for (let s = 0; s < segs; s++) {
        const a0 = (Math.PI * 2 * s) / segs, a1 = (Math.PI * 2 * (s + 1)) / segs;
        const ox0 = cx + Math.cos(a0) * rx, oy0 = cy + Math.sin(a0) * ry;
        const ox1 = cx + Math.cos(a1) * rx, oy1 = cy + Math.sin(a1) * ry;
        const ix0 = cx + Math.cos(a0) * irx, iy0 = cy + Math.sin(a0) * iry;
        const ix1 = cx + Math.cos(a1) * irx, iy1 = cy + Math.sin(a1) * iry;
        // Outer stone/timber oculus ring
        soup.quad('stone', fCol, 'frame', p(ix0, iy0, 0.072), p(ox0, oy0, 0.072), p(ox1, oy1, 0.072), p(ix1, iy1, 0.072));
        // Circular recessed glass wedge
        soup.tri('glass', gHex, 'glass', p(cx, cy, 0.052), p(ix0, iy0, 0.052), p(ix1, iy1, 0.052));
      }
      // Classic cross muntin bars inside the oculus
      soup.wallBox(F, cx - 0.014, cx + 0.014, cy - iry, cy + iry, 0.055, 0.072, 'paint', barCol, 'frame', {back: true});
      soup.wallBox(F, cx - irx, cx + irx, cy - 0.014, cy + 0.014, 0.055, 0.072, 'paint', barCol, 'frame', {back: true});
      continue;
    }

    if (isFanlight) {
      // Semicircular arched attic fanlight window (e.g. Nieuwe Prinsengracht / Lindengracht / Westerstraat!)
      const mid = (ao.t0 + ao.t1) / 2;
      const rise = Math.min(ao.w / 2, ao.h * 0.72);
      const spY = ao.y1 - rise;
      const segs = 10;
      const p = (x: number, y: number, out: number) => soup.pt(F, x, y, out);
      const rx = ao.w / 2, ry = rise;
      const irx = Math.max(0.08, rx - fw), iry = Math.max(0.08, ry - fw);
      // Lower rectangular base if spY > ao.y0 + fw
      if (spY > ao.y0 + fw * 1.2) {
        soup.wallBox(F, ao.t0, ao.t0 + fw, ao.y0, spY, 0, 0.075, 'frame', fCol, 'frame', {back: true});
        soup.wallBox(F, ao.t1 - fw, ao.t1, ao.y0, spY, 0, 0.075, 'frame', fCol, 'frame', {back: true});
        soup.wallQuad(F, ao.t0 + fw, ao.t1 - fw, ao.y0 + fw, spY, 0.052, 'glass', gHex, 'glass', 'pane');
        // Crisp Dutch arched-loft transom bar at springline + center vertical mullion when tall
        soup.wallBox(F, ao.t0 + fw * 0.5, ao.t1 - fw * 0.5, spY - 0.022, spY + 0.022, 0.054, 0.074, 'frame', fCol, 'frame', {back: true});
        if (ao.w >= 0.62 && spY - ao.y0 >= 0.42) {
          soup.wallBox(F, mid - 0.018, mid + 0.018, ao.y0 + fw, spY, 0.054, 0.074, 'frame', fCol, 'frame', {back: true});
        }
      }
      soup.wallBox(F, ao.t0, ao.t1, ao.y0, ao.y0 + fw, 0, 0.075, 'frame', fCol, 'frame', {back: true});
      for (let s = 0; s < segs; s++) {
        const a0 = Math.PI - (Math.PI * s) / segs, a1 = Math.PI - (Math.PI * (s + 1)) / segs;
        const ox0 = mid + Math.cos(a0) * rx, oy0 = spY + Math.sin(a0) * ry;
        const ox1 = mid + Math.cos(a1) * rx, oy1 = spY + Math.sin(a1) * ry;
        const ix0 = mid + Math.cos(a0) * irx, iy0 = spY + Math.sin(a0) * iry;
        const ix1 = mid + Math.cos(a1) * irx, iy1 = spY + Math.sin(a1) * iry;
        soup.quad('frame', fCol, 'frame', p(ix0, iy0, 0.075), p(ox0, oy0, 0.075), p(ox1, oy1, 0.075), p(ix1, iy1, 0.075));
        soup.tri('glass', gHex, 'glass', p(mid, spY, 0.052), p(ix1, iy1, 0.052), p(ix0, iy0, 0.052));
      }
      // Radiating fanlight glazing spokes
      for (const ang of [Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75]) {
        const ex = mid + Math.cos(ang) * irx, ey = spY + Math.sin(ang) * iry;
        soup.quad('paint', barCol, 'frame', p(mid - 0.012, spY, 0.068), p(mid + 0.012, spY, 0.068), p(ex + 0.012, ey, 0.068), p(ex - 0.012, ey, 0.068));
      }
      if (ao.sill !== false) {
        const scol = ao.sill?.colour ?? mixHex(ctx.stoneHex, '#6c7074', 0.42);
        soup.wallBox(F, ao.t0 - 0.03, ao.t1 + 0.03, ao.y0 - 0.055, ao.y0, 0, 0.065, 'stone', scol, 'stone', {back: true});
      }
      continue;
    }

    soup.wallBox(F, ao.t0, ao.t0 + fw, ao.y0, ao.y1, 0, 0.075, 'frame', fCol, 'frame', {back: true});
    soup.wallBox(F, ao.t1 - fw, ao.t1, ao.y0, ao.y1, 0, 0.075, 'frame', fCol, 'frame', {back: true});
    soup.wallBox(F, ao.t0 + fw, ao.t1 - fw, ao.y0, ao.y0 + fw, 0, 0.075, 'frame', fCol, 'frame', {back: true, left: true, right: true});
    soup.wallBox(F, ao.t0 + fw, ao.t1 - fw, ao.y1 - fw, ao.y1, 0, 0.075, 'frame', fCol, 'frame', {back: true, left: true, right: true});
    soup.wallQuad(F, ao.t0 + fw, ao.t1 - fw, ao.y0 + fw, ao.y1 - fw, 0.052, 'glass', gHex, 'glass', 'pane');
    const [cols, rows] = ao.panes ?? [ao.w > 0.85 ? 2 : 1, 2];
    for (let k = 1; k < cols; k++) {
      const bx = ao.t0 + fw + ((ao.w - 2 * fw) * k) / cols;
      soup.wallBox(F, bx - 0.012, bx + 0.012, ao.y0 + fw, ao.y1 - fw, 0.055, 0.075, 'paint', barCol, 'frame', {back: true, top: true, bottom: true});
    }
    for (let r = 1; r < rows; r++) {
      const by = ao.y0 + fw + ((ao.h - 2 * fw) * r) / rows;
      soup.wallBox(F, ao.t0 + fw, ao.t1 - fw, by - 0.012, by + 0.012, 0.055, 0.075, 'paint', barCol, 'frame', {back: true, left: true, right: true});
    }
    // Optional classic Amsterdam wooden loft/hoist shutters flanking the attic opening!
    if (ao.shutters?.colour) {
      const shCol = ao.shutters.colour;
      const shW = Math.min(0.46, ao.w * 0.48);
      if (ao.shutters.side !== 'right' && ao.t0 - shW >= minT - 0.12) {
        soup.wallBox(F, ao.t0 - shW, ao.t0 - 0.01, ao.y0, ao.y1, 0, 0.065, 'paint', shCol, 'door', {back: true});
      }
      if (ao.shutters.side !== 'left' && ao.t1 + shW <= maxT + 0.12) {
        soup.wallBox(F, ao.t1 + 0.01, ao.t1 + shW, ao.y0, ao.y1, 0, 0.065, 'paint', shCol, 'door', {back: true});
      }
    }
    if (ao.sill !== false) {
      const scol = ao.sill?.colour ?? mixHex(ctx.stoneHex, '#6c7074', 0.42);
      soup.wallBox(F, ao.t0 - 0.025, ao.t1 + 0.025, ao.y0 - 0.052, ao.y0, 0, 0.06, 'stone', scol, 'stone', {back: true});
    }
  }
}

function crownHorizontalSpanAt(pts: [number, number][], y: number): [number, number] | null {
  const xs: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
      xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
    }
  }
  if (xs.length < 2) return null;
  return [Math.min(...xs), Math.max(...xs)];
}

function buildFrontRoofExtras(soup: ChunkSoupBuilder, F: WallBasis, r: RoofSpec, W: number, eavesM: number, mirror: boolean, pal: BlueprintPalette, seed: number) {
  const rMat = r.material ?? pal.roofMaterial ?? 'slate';
  const rSlot = roofSlotOf(rMat);
  const rHex = r.colour ?? pal.roof ?? DEFAULT_ROOF_HEX[rMat];
  const frameHex = pal.frame ?? '#e6e2d8';
  const stoneHex = pal.stone ?? '#ded8ca';
  const glassBase = pal.glass ?? '#5a6a74';

  // Dormers
  for (let i = 0; i < (r.dormers ?? []).length; i++) {
    const d: DormerSpec = r.dormers![i];
    const tc = (mirror ? 1 - d.tCenter : d.tCenter) * W;
    const dw = d.widthM, dh = d.riseM, sb = -(d.setbackM ?? 0.55);
    const dt0 = clamp(tc - dw / 2, 0.1, W - 0.1 - dw), dt1 = dt0 + dw;
    const dy0 = d.sillY, dy1 = dy0 + dh;
    const bCol = d.bodyColour ?? pal.dormer ?? stoneHex;
    const tCol = d.trimColour ?? pal.dormerTrim ?? frameHex;
    const capCol = d.roofColour ?? rHex;
    const bSlot = lumaOf(bCol) > 0.52 ? 'stone' : 'paint';
    const depth = 1.1;

    // Dormer body box (sits cleanly back into the roof slope!)
    soup.wallBox(F, dt0, dt1, dy0, dy1, sb - depth, sb, bSlot, bCol, bSlot);
    // Window on dormer front
    const fw = Math.min(0.14, dw * 0.14);
    const wy0 = dy0 + 0.14, wy1 = dy1 - (d.style === 'pediment' || d.style === 'pagoda' ? 0.25 : 0.16);
    soup.wallBox(F, dt0 + fw, dt1 - fw, wy0, wy1, sb, sb + 0.04, 'frame', tCol, 'frame', {back: true});
    soup.wallQuad(F, dt0 + fw + 0.06, dt1 - fw - 0.06, wy0 + 0.06, wy1 - 0.06, sb + 0.045, 'glass', paneGlassHex(glassBase, seed + i * 29, true), 'glass', 'pane');
    const [cols] = d.panes ?? [dw > 1.05 ? 2 : 1, 1];
    for (let k = 1; k < cols; k++) {
      const bx = dt0 + fw + 0.06 + ((dw - 2 * fw - 0.12) * k) / cols;
      soup.wallBox(F, bx - 0.02, bx + 0.02, wy0 + 0.06, wy1 - 0.06, sb + 0.04, sb + 0.06, 'frame', tCol, 'frame', {back: true});
    }
    // Dormer cap / roof style
    const capSlot = roofSlotOf(rMat);
    if (d.style === 'pediment' || d.style === 'pointed' || d.style === 'bargeboard') {
      const pedH = d.style === 'pointed' ? dw * 0.72 : d.style === 'bargeboard' ? dw * 0.65 : dw * 0.36;
      soup.wallBox(F, dt0 - 0.1, dt1 + 0.1, dy1, dy1 + 0.1, sb - depth, sb + 0.12, bSlot, tCol, bSlot);
      soup.wallPoly(F, [[dt0 - 0.08, dy1 + 0.1], [dt1 + 0.08, dy1 + 0.1], [tc, dy1 + 0.1 + pedH]], sb - depth * 0.9, sb + 0.1, d.style === 'bargeboard' ? 'paint' : bSlot, d.style === 'bargeboard' ? capCol : bCol, 'roof');
      if (d.style === 'bargeboard') {
        // Dark projecting raking bargeboards + finial spire!
        soup.wallBox(F, tc - 0.03, tc + 0.03, dy1 + 0.1 + pedH, dy1 + 0.1 + pedH + 0.45, sb - 0.02, sb + 0.1, 'paint', '#2d2b29', 'paint');
      }
    } else if (d.style === 'pagoda') {
      // Classic Oud-West pagoda dormer (white stepped cornice + concave dark roof + finial!)
      soup.wallBox(F, dt0 - 0.12, dt1 + 0.12, dy1, dy1 + 0.14, sb - depth, sb + 0.14, 'stone', tCol, 'stone');
      soup.wallPoly(F, [[dt0 - 0.1, dy1 + 0.14], [dt1 + 0.1, dy1 + 0.14], [tc + dw * 0.2, dy1 + 0.62], [tc, dy1 + 0.95], [tc - dw * 0.2, dy1 + 0.62]], sb - depth * 0.85, sb + 0.06, capSlot, capCol, 'roof');
      soup.wallBox(F, tc - 0.03, tc + 0.03, dy1 + 0.9, dy1 + 1.25, sb - 0.04, sb + 0.04, 'paint', '#2c2e30', 'paint');
    } else {
      // flat / box / arched
      soup.wallBox(F, dt0 - 0.08, dt1 + 0.08, dy1, dy1 + 0.12, sb - depth, sb + 0.1, bSlot, tCol, bSlot);
    }
  }

  // Chimneys (small crisp architectural anchor on the roofline!)
  for (const ch of r.chimneys ?? []) {
    const tc = (mirror ? 1 - ch.t : ch.t) * W;
    const cw = ch.w ?? 0.55, chH = ch.h ?? 1.1, cd = ch.d ?? 0.5, sb = -(ch.setbackM ?? 0.9);
    const cCol = ch.colour ?? pal.wall;
    soup.wallBox(F, tc - cw / 2, tc + cw / 2, ch.y0, ch.y0 + chH, sb - cd, sb, 'brick', cCol, 'wall');
    soup.wallBox(F, tc - cw / 2 - 0.05, tc + cw / 2 + 0.05, ch.y0 + chH, ch.y0 + chH + 0.09, sb - cd - 0.04, sb + 0.04, 'stone', stoneHex, 'stone');
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Building Footprint Shell (side walls, rear wall with inferred windows, and clean roof massing)
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Extrude the pand's exact BAG footprint polygon (in chunk XZ coords), skipping the detailed street front edge(s)
 * and adding clean inferred rear windows + clean roof massing (`flat` | `mansard` | `saddle` | `hip`).
 */
export interface ShellContactSplit {
  ox: number;
  oz: number;
  dx: number;
  dz: number;
  s0: number;
  s1: number;
  nbrEavesM: number;
}

export function buildPandShellAndRoof(
  soup: ChunkSoupBuilder,
  ring: P2[],
  frontEdgeIdx: number,
  skipEdgeIdxs: Set<number>,
  eavesM: number,
  palette: BlueprintPalette,
  roof: RoofSpec | undefined,
  frontBasis: WallBasis,
  contactSplits: ShellContactSplit[] = [],
) {
  const n = ring.length;
  if (n < 3) return;
  // Determine ring winding in chunk XZ: compute signed area
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const wallSlot = wallSlotOf(palette.wallMaterial);
  const wallHex = palette.wall;
  const rMat = roof?.material ?? palette.roofMaterial ?? 'slate';
  const rSlot = roofSlotOf(rMat);
  const rHex = roof?.colour ?? palette.roof ?? DEFAULT_ROOF_HEX[rMat];
  const flatHex = '#56595f';

  // Extrude every non-skipped perimeter edge (party walls will be dropped later by `trimPartyWalls`!)
  for (let i = 0; i < n; i++) {
    if (skipEdgeIdxs.has(i)) continue;
    const a = ring[i], b = ring[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.05) continue;
    // Outward normal for ring: in XZ where y is up, if area > 0 (CCW in XZ), right-hand outward is (dz, -dx); check against front edge!
    // Use `makeWallBasis` with outward direction derived from winding:
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const outHint: P2 = area > 0 ? [dz / len, -dx / len] : [-dz / len, dx / len];
    const eb = makeWallBasis(a, b, outHint);
    const dotFront = eb.nx * frontBasis.nx + eb.nz * frontBasis.nz;
    const isRear = dotFront < -0.65 && len >= 2.5;
    // Match any shared party-wall contacts lying along this exact footprint edge and split cleanly along BOTH s and y,
    // skipping the covered rectangle directly so trimPartyWalls never splits a diagonal quad in half!
    const edgeContacts = isRear
      ? []
      : contactSplits.filter(c => {
          const dA = Math.abs((a[0] - c.ox) * -c.dz + (a[1] - c.oz) * c.dx);
          const dB = Math.abs((b[0] - c.ox) * -c.dz + (b[1] - c.oz) * c.dx);
          const align = ((b[0] - a[0]) / len) * c.dx + ((b[1] - a[1]) / len) * c.dz;
          return dA < 0.08 && dB < 0.08 && align > 0.99;
        });
    if (!edgeContacts.length) {
      soup.wallQuad(eb, 0, eb.W, 0, eavesM, 0, wallSlot, shadeHex(wallHex, 0.94), 'wall');
    } else {
      // Collect sorted horizontal cut points along [0..eb.W]
      const cuts = [0, eb.W];
      for (const c of edgeContacts) {
        const sStart = (c.ox + c.dx * c.s0 - a[0]) * eb.tx + (c.oz + c.dz * c.s0 - a[1]) * eb.tz;
        const sEnd = (c.ox + c.dx * c.s1 - a[0]) * eb.tx + (c.oz + c.dz * c.s1 - a[1]) * eb.tz;
        const u0 = clamp(Math.min(sStart, sEnd), 0, eb.W);
        const u1 = clamp(Math.max(sStart, sEnd), 0, eb.W);
        if (u1 - u0 > 0.1) cuts.push(u0, u1);
      }
      cuts.sort((u, v) => u - v);
      const uniqS: number[] = [];
      for (const s of cuts) if (!uniqS.length || s - uniqS[uniqS.length - 1] > 0.05) uniqS.push(s);
      for (let k = 0; k < uniqS.length - 1; k++) {
        const s0 = uniqS[k], s1 = uniqS[k + 1], sm = (s0 + s1) / 2;
        let coverH = 0;
        for (const c of edgeContacts) {
          const sStart = (c.ox + c.dx * c.s0 - a[0]) * eb.tx + (c.oz + c.dz * c.s0 - a[1]) * eb.tz;
          const sEnd = (c.ox + c.dx * c.s1 - a[0]) * eb.tx + (c.oz + c.dz * c.s1 - a[1]) * eb.tz;
          if (sm >= Math.min(sStart, sEnd) - 0.02 && sm <= Math.max(sStart, sEnd) + 0.02) {
            coverH = Math.max(coverH, c.nbrEavesM);
          }
        }
        const yStart = Math.min(eavesM, coverH);
        if (yStart > 0.08) {
          soup.wallQuad(eb, s0, s1, 0, yStart, 0, wallSlot, shadeHex(wallHex, 0.94), 'wall');
        }
        if (eavesM - yStart > 0.08) {
          soup.wallQuad(eb, s0, s1, yStart, eavesM, 0, wallSlot, shadeHex(wallHex, 0.94), 'wall');
        }
      }
    }
    // Subtle inferred rear windows on back walls so aerial/courtyard views look clean
    if (isRear) {
      const nStoreys = Math.max(2, Math.min(5, Math.round(eavesM / 3.2)));
      const nBays = Math.max(1, Math.min(5, Math.round(eb.W / 2.2)));
      const frameHex = palette.frame ?? '#e6e2d8';
      for (let s = 0; s < nStoreys; s++) {
        const sy0 = 0.9 + s * ((eavesM - 1.1) / nStoreys), sy1 = sy0 + Math.min(1.6, ((eavesM - 1.1) / nStoreys) * 0.56);
        for (let bIdx = 0; bIdx < nBays; bIdx++) {
          const cx = ((bIdx + 0.5) * eb.W) / nBays, ww = Math.min(1.05, (eb.W / nBays) * 0.52);
          const x0 = cx - ww / 2, x1 = cx + ww / 2, fw = 0.06;
          soup.wallBox(eb, x0, x0 + fw, sy0, sy1, 0, 0.095, 'frame', frameHex, 'frame', {back: true});
          soup.wallBox(eb, x1 - fw, x1, sy0, sy1, 0, 0.095, 'frame', frameHex, 'frame', {back: true});
          soup.wallBox(eb, x0 + fw, x1 - fw, sy0, sy0 + fw, 0, 0.095, 'frame', frameHex, 'frame', {back: true});
          soup.wallBox(eb, x0 + fw, x1 - fw, sy1 - fw, sy1, 0, 0.095, 'frame', frameHex, 'frame', {back: true});
          soup.wallQuad(eb, x0 + fw, x1 - fw, sy0 + fw, sy1 - fw, 0.088, 'glass', '#4b5a64', 'glass', 'pane');
        }
      }
    }
  }

  // If curved/stepped BAG front edges were skipped, seal any gap between adjacent kept walls and frontBasis endpoints fA/fB
  const fA = frontBasis.a, fB = frontBasis.b;
  if (skipEdgeIdxs.size > 0) {
    for (let i = 0; i < n; i++) {
      if (!skipEdgeIdxs.has(i)) continue;
      const prev = (i + n - 1) % n;
      const next = (i + 1) % n;
      const addCheekIfSideEnd = (v: P2) => {
        const target = Math.hypot(v[0] - fA[0], v[1] - fA[1]) <= Math.hypot(v[0] - fB[0], v[1] - fB[1]) ? fA : fB;
        const dx = target[0] - v[0], dz = target[1] - v[1];
        const d = Math.hypot(dx, dz);
        // CRITICAL: Only close genuine front-to-back cheek gaps at the LEFT/RIGHT ends of the pand!
        // NEVER bridge horizontally across the front facade [fA..fB] (which buries recessed windows behind solid brick)!
        const alongFront = Math.abs(dx * frontBasis.tx + dz * frontBasis.tz);
        const alongDepth = Math.abs(dx * frontBasis.nx + dz * frontBasis.nz);
        if (d > 0.05 && d < 2.2 && alongFront < 0.35 && alongDepth > 0.04) {
          const cb = makeWallBasis(v, target, [frontBasis.nx, frontBasis.nz]);
          soup.wallQuad(cb, 0, cb.W, 0, eavesM, 0, wallSlot, shadeHex(wallHex, 0.9), 'wall');
        }
      };
      if (!skipEdgeIdxs.has(prev)) addCheekIfSideEnd(ring[i]);
      if (!skipEdgeIdxs.has(next)) addCheekIfSideEnd(ring[next]);
    }
  }

  // Roof massing directly over the footprint polygon (never pokes through measured crowns!)
  const form = roof?.form ?? 'flat';
  const rise = roof?.ridgeAboveEavesM ?? (form === 'flat' ? 0 : form === 'mansard' ? 2.4 : 2.6);
  const vecs = ring.map(([x, z]) => new T.Vector2(x, z));
  const tris = T.ShapeUtils.triangulateShape(vecs, []);

  // Compute depth along inward normal (-frontBasis.n) for every footprint vertex
  const depthOf = (p: P2) => -((p[0] - frontBasis.a[0]) * frontBasis.nx + (p[1] - frontBasis.a[1]) * frontBasis.nz);
  const maxDepth = Math.max(2, ...ring.map(depthOf));

  // Always emit a watertight eaves deck over the exact BAG footprint ring so side/courtyard walls have zero open boundary loops!
  for (const [i0, i1, i2] of tris) {
    const a = ring[i0], b = ring[i1], c = ring[i2];
    const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0;
    const [p0, p1, p2] = up ? [a, b, c] : [a, c, b];
    soup.tri('bitumen', flatHex, 'roof', [p0[0], eavesM, p0[1]], [p1[0], eavesM, p1[1]], [p2[0], eavesM, p2[1]], 'roof');
  }
  if (form === 'flat' || rise <= 0.08) {
    return;
  }

  // Watertight closed mansard/saddle roof prism sitting 5 cm above eavesM (zero z-fighting with eaves deck,
  // zero open boundary loops in analyseSoup!)
  const baseY = eavesM + 0.05;
  const dSet = form === 'mansard' ? Math.min(roof?.mansardSetbackM ?? 1.25, maxDepth * 0.35) : Math.min(maxDepth * 0.45, rise / Math.tan((40 * Math.PI) / 180));
  const rA: P2 = [fA[0] - frontBasis.nx * dSet, fA[1] - frontBasis.nz * dSet];
  const rB: P2 = [fB[0] - frontBasis.nx * dSet, fB[1] - frontBasis.nz * dSet];
  const ridgeY = baseY + rise;
  const backD = Math.min(maxDepth, Math.max(dSet + 1.5, maxDepth * 0.85));
  const bA: P2 = [fA[0] - frontBasis.nx * backD, fA[1] - frontBasis.nz * backD];
  const bB: P2 = [fB[0] - frontBasis.nx * backD, fB[1] - frontBasis.nz * backD];

  // Front pitched slope (outward + upward)
  soup.quad(rSlot, rHex, 'roof', [fA[0], baseY, fA[1]], [fB[0], baseY, fB[1]], [rB[0], ridgeY, rB[1]], [rA[0], ridgeY, rA[1]], 'roof');
  // Upper flat deck (mansard) or rear slope (saddle)
  const backTopY = form === 'mansard' ? ridgeY : baseY;
  soup.quad(form === 'mansard' ? 'bitumen' : rSlot, form === 'mansard' ? flatHex : shadeHex(rHex, 0.9), 'roof', [rA[0], ridgeY, rA[1]], [rB[0], ridgeY, rB[1]], [bB[0], backTopY, bB[1]], [bA[0], backTopY, bA[1]], 'roof');
  if (form === 'mansard') {
    // Rear vertical closure of mansard volume
    soup.quad(rSlot, shadeHex(rHex, 0.82), 'roof', [bB[0], baseY, bB[1]], [bA[0], baseY, bA[1]], [bA[0], ridgeY, bA[1]], [bB[0], ridgeY, bB[1]], 'roof');
  }
  // Watertight bottom cap of the roof prism (closes all bottom edges so largest open loop = 0m!)
  soup.quad('bitumen', flatHex, 'roof', [fA[0], baseY, fA[1]], [rA[0], baseY, rA[1]], [rB[0], baseY, rB[1]], [fB[0], baseY, fB[1]], 'roof');
  soup.quad('bitumen', flatHex, 'roof', [rA[0], baseY, rA[1]], [bA[0], baseY, bA[1]], [bB[0], baseY, bB[1]], [rB[0], baseY, rB[1]], 'roof');
  // Watertight left & right gable/cheek closures (sharing exact baseY vertices with bottom cap!)
  soup.tri(rSlot, shadeHex(rHex, 0.8), 'roof', [fA[0], baseY, fA[1]], [rA[0], ridgeY, rA[1]], [rA[0], baseY, rA[1]], 'roof');
  soup.tri(rSlot, shadeHex(rHex, 0.8), 'roof', [fB[0], baseY, fB[1]], [rB[0], baseY, rB[1]], [rB[0], ridgeY, rB[1]], 'roof');
  if (form === 'mansard') {
    soup.quad(rSlot, shadeHex(rHex, 0.8), 'roof', [rA[0], baseY, rA[1]], [rA[0], ridgeY, rA[1]], [bA[0], ridgeY, bA[1]], [bA[0], baseY, bA[1]], 'roof');
    soup.quad(rSlot, shadeHex(rHex, 0.8), 'roof', [rB[0], baseY, rB[1]], [bB[0], baseY, bB[1]], [bB[0], ridgeY, bB[1]], [rB[0], ridgeY, rB[1]], 'roof');
  } else {
    soup.tri(rSlot, shadeHex(rHex, 0.8), 'roof', [rA[0], baseY, rA[1]], [rA[0], ridgeY, rA[1]], [bA[0], baseY, bA[1]], 'roof');
    soup.tri(rSlot, shadeHex(rHex, 0.8), 'roof', [rB[0], baseY, rB[1]], [bB[0], baseY, bB[1]], [rB[0], ridgeY, rB[1]], 'roof');
  }
}
