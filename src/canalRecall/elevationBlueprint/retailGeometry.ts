/**
 * Shared 3D Recessed Retail Shopfront Geometry Builder.
 *
 * Powers BOTH `ElevationBlueprint v4` ground-floor retail hosts (`Mode A` photo-faithful and `Mode B`
 * gameplay-legible) AND upgraded `kitRetail` / side-street corner shopfronts so every store in the game
 * shares the same architectural craft:
 *   - Physically recessed 3D reveal jambs, soffit, outer frame, mullions, and transom light
 *   - Recessed interior display room (parallax back wall, floor, ceiling, side returns)
 *   - Trade-coded low-poly interior displays (`cafe`, `bakery`, `clothing`, `grocer`, `florist`,
 *     `liquor`, `books`, `pharmacy`, `barber`, `electronics`, `mixed`)
 *   - Glazed `shop-door` with kickplate and metal handle bar
 *   - 3D fascia signboards, extruded wall/glass lettering, hanging blade signs, and striped fabric awnings
 */
import {letteringGeometry} from '../buildingRecipe/signage.ts';
import {piersBetween, type GfHead, type GfOpening, type GfPier, type GroundFloorDraw} from '../groundFloor/types.ts';
import type {BlueprintRetailHost, GoodsDisplayKind, RetailMode, RetailOpeningSlot} from './types.ts';

export interface RetailWallBasis {
  a: [number, number];
  b: [number, number];
  W: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
}

export interface RetailSoupTarget {
  pt(F: RetailWallBasis, t: number, y: number, out: number): [number, number, number];
  tri(slot: string, hex: string, surface: string, p0: [number, number, number], p1: [number, number, number], p2: [number, number, number], uvMode?: 'box' | 'pane' | 'roof', customUvs?: [number, number, number, number, number, number], measured?: boolean): void;
  quad(slot: string, hex: string, surface: string, p0: [number, number, number], p1: [number, number, number], p2: [number, number, number], p3: [number, number, number], uvMode?: 'box' | 'pane' | 'roof', measured?: boolean): void;
  wallQuad(F: RetailWallBasis, t0: number, t1: number, y0: number, y1: number, out: number, slot: string, hex: string, surface: string, uvMode?: 'box' | 'pane' | 'roof', measured?: boolean): void;
  wallBox(
    F: RetailWallBasis,
    t0: number,
    t1: number,
    y0: number,
    y1: number,
    out0: number,
    out1: number,
    slot: string,
    hex: string,
    surface: string,
    skip?: Partial<Record<'front' | 'back' | 'left' | 'right' | 'top' | 'bottom', boolean>>,
    shadeSides?: boolean,
  ): void;
}

export interface RetailResolvedOpening {
  t0: number;
  t1: number;
  y0: number;
  y1: number;
  w: number;
  h: number;
  recessM: number;
  springY: number;
  archRiseM?: number;
  head?: string;
  kind: string;
  frameColour?: string;
  transomAt?: number;
  toplightCols?: number;
  panes?: [number, number];
  glassTone?: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round3 = (v: number) => Math.round(v * 1000) / 1000;

function parseHex(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  const n = parseInt(c.length === 3 ? c.split('').map(x => x + x).join('') : c, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')}`;
}
function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = parseHex(hex);
  return toHex([r * factor, g * factor, b * factor]);
}
function mixHex(a: string, b: string, t: number): string {
  const pa = parseHex(a), pb = parseHex(b);
  return toHex([pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t]);
}
function lumaOf(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
function spanT(t0: number, t1: number, W: number, mirror: boolean): [number, number] {
  const a = mirror ? (1 - t1) * W : t0 * W;
  const b = mirror ? (1 - t0) * W : t1 * W;
  return [clamp(Math.min(a, b), 0, W), clamp(Math.max(a, b), 0, W)];
}

/** Build one recessed retail shop window or glazed shop door with parallax interior room and trade goods. */
export function buildRetailOpening(
  soup: RetailSoupTarget,
  F: RetailWallBasis,
  o: RetailResolvedOpening,
  host: BlueprintRetailHost,
  mode: RetailMode,
  shopIdx: number,
  seed: number,
) {
  const {t0, t1, y0, y1, w, h, recessM, springY} = o;
  const tenant = host.tenant;
  const rawFrame = o.frameColour ?? host.puiColour;
  // Never let dark charcoal shopfront frames/mullions disappear invisibly into a dark charcoal pui or dark glass!
  const frameHex =
    lumaOf(rawFrame) < 0.29 && Math.abs(lumaOf(rawFrame) - lumaOf(host.puiColour)) < 0.16
      ? mixHex(rawFrame, '#9c9890', 0.36)
      : rawFrame;
  const revSide = shadeHex(host.puiColour, 0.52);
  const revTop = shadeHex(host.puiColour, 0.34);
  const p = (t: number, y: number, out: number) => soup.pt(F, t, y, out);

  // 1. Deep architectural recess into the host building's ground wall!
  soup.quad('paint', revSide, 'wall', p(t0, y0, -recessM), p(t0, y0, 0), p(t0, springY, 0), p(t0, springY, -recessM));
  soup.quad('paint', revSide, 'wall', p(t1, y0, 0), p(t1, y0, -recessM), p(t1, springY, -recessM), p(t1, springY, 0));
  soup.quad('paint', revTop, 'wall', p(t0, y1, 0), p(t0, y1, -recessM), p(t1, y1, -recessM), p(t1, y1, 0));

  // 2. Host window/door frame & transom inside the recess
  const fw = 0.075, fOut = -recessM + 0.05;
  soup.wallBox(F, t0, t0 + fw, y0, springY, -recessM, fOut, 'frame', frameHex, 'frame', {back: true});
  soup.wallBox(F, t1 - fw, t1, y0, springY, -recessM, fOut, 'frame', frameHex, 'frame', {back: true});
  soup.wallBox(F, t0, t1, y0, y0 + fw, -recessM, fOut, 'frame', frameHex, 'frame', {back: true});
  soup.wallBox(F, t0, t1, springY - fw, springY, -recessM, fOut, 'frame', frameHex, 'frame', {back: true});

  const in0 = t0 + fw, in1 = t1 - fw, inY0 = y0 + fw, inY1 = springY - fw;
  const shopStyle = host.shopStyle ?? 'standard';
  const isRedLight = shopStyle === 'red-light' || (o.glassTone?.startsWith('curtain:') ?? false);
  const isMultipane = shopStyle === 'timber-multipane';
  const curtainHex = o.glassTone?.startsWith('curtain:') ? o.glassTone.slice(8) : '#8f1924';
  const archRise = Math.max(0, o.archRiseM ?? (y1 - springY));
  const transY = o.transomAt !== undefined
    ? (o.transomAt > 0.05 ? y0 + h * o.transomAt : undefined)
    : (archRise > 0.04 ? springY : (h > 2.35 || isMultipane || isRedLight ? y0 + h * 0.76 : undefined));

  // Helper: arched glass lunette + curved timber/stone arch ring + optional fan spokes when head is round/segmental!
  if (archRise > 0.025) {
    const segs = 6;
    const mid = (t0 + t1) / 2;
    const R = (w * w) / (8 * archRise) + archRise / 2;
    const cy = y1 - R;
    const curve: [number, number][] = [];
    for (let i = 0; i <= segs; i++) {
      const x = t0 + (w * i) / segs;
      const dx = x - mid;
      const dy = Math.sqrt(Math.max(0, R * R - dx * dx));
      curve.push([x, clamp(cy + dy, springY, y1)]);
    }
    // Arched glass lunette recessed inside the arch curve
    for (let i = 0; i < segs; i++) {
      const [ax0, ay0] = curve[i], [ax1, ay1] = curve[i + 1];
      soup.tri('glass', '#465664', 'glass', p(mid, springY, -recessM + 0.018), p(ax1, ay1, -recessM + 0.018), p(ax0, ay0, -recessM + 0.018));
      // Curved outer arch frame molding
      const thick = 0.065;
      const dx0 = ax0 - mid, dy0 = ay0 - springY, l0 = Math.hypot(dx0, dy0) || 1;
      const dx1 = ax1 - mid, dy1 = ay1 - springY, l1 = Math.hypot(dx1, dy1) || 1;
      soup.quad(
        'frame',
        frameHex,
        'frame',
        p(ax0, ay0, fOut),
        p(ax1, ay1, fOut),
        p(ax1 + (dx1 / l1) * thick, ay1 + (dy1 / l1) * thick, fOut),
        p(ax0 + (dx0 / l0) * thick, ay0 + (dy0 / l0) * thick, fOut),
      );
    }
    // Classic Amsterdam radiating fanlight spokes on tall arched openings
    if (archRise >= 0.16 && (isMultipane || o.head === 'round')) {
      for (const ang of [Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75]) {
        const sx = mid + Math.cos(ang) * (w * 0.44);
        const sy = springY + Math.sin(ang) * (archRise * 0.88);
        soup.quad(
          'frame',
          frameHex,
          'frame',
          p(mid - 0.014, springY, fOut - 0.01),
          p(mid + 0.014, springY, fOut - 0.01),
          p(sx + 0.014, sy, fOut - 0.01),
          p(sx - 0.014, sy, fOut - 0.01),
        );
      }
    }
  }

  if (o.kind === 'shop-door') {
    const dCol = mode === 'B' && tenant?.brandColour ? mixHex(frameHex, tenant.brandColour, 0.45) : shadeHex(frameHex, 0.85);
    const kickTop = Math.min(inY1, y0 + (isRedLight ? 0.24 : 0.56));
    const doorGlassTop = transY && transY < inY1 - 0.15 ? transY - 0.03 : inY1;
    soup.wallBox(F, in0, in1, inY0, kickTop, -recessM, fOut - 0.01, 'door', dCol, 'door', {back: true});
    if (isRedLight) {
      // Classic De Wallen full-height glazed showcase doorway: recessed warm crimson drapes flanking dark reflective glass!
      const cw = Math.min(0.24, (in1 - in0) * 0.24);
      soup.wallQuad(F, in0, in1, kickTop, doorGlassTop, -recessM - 0.22, 'paint', shadeHex(curtainHex, 0.52), 'paint');
      soup.wallQuad(F, in0, in0 + cw, kickTop, doorGlassTop, -recessM - 0.06, 'paint', curtainHex, 'paint');
      soup.wallQuad(F, in1 - cw, in1, kickTop, doorGlassTop, -recessM - 0.06, 'paint', curtainHex, 'paint');
      soup.wallQuad(F, in0 + cw * 0.7, in1 - cw * 0.7, kickTop, doorGlassTop, -recessM + 0.014, 'glass', '#2d3740', 'glass', 'pane');
      // Warm ruby transom strip above doorway
      if (transY && transY < inY1 - 0.15) {
        soup.wallBox(F, in0, in1, transY - 0.03, transY + 0.03, -recessM, fOut, 'frame', frameHex, 'frame', {back: true});
        soup.wallQuad(F, in0, in1, transY + 0.03, inY1, -recessM + 0.018, 'paint', mixHex(curtainHex, '#d94854', 0.35), 'paint');
      }
    } else {
      soup.wallQuad(F, in0 + 0.04, in1 - 0.04, kickTop, doorGlassTop, -recessM + 0.02, 'glass', mode === 'B' ? '#4e5b63' : '#31393f', 'glass', 'pane');
      if (isMultipane) {
        const [dCols, dRows] = o.panes ?? [2, 3];
        for (let c = 1; c < dCols; c++) {
          const mx = in0 + ((in1 - in0) * c) / dCols;
          soup.wallBox(F, mx - 0.014, mx + 0.014, kickTop, doorGlassTop, -recessM + 0.01, fOut - 0.01, 'frame', frameHex, 'frame', {back: true});
        }
        for (let r = 1; r < dRows; r++) {
          const my = kickTop + ((doorGlassTop - kickTop) * r) / dRows;
          soup.wallBox(F, in0, in1, my - 0.014, my + 0.014, -recessM + 0.01, fOut - 0.01, 'frame', frameHex, 'frame', {back: true});
        }
      }
      if (transY && transY < inY1 - 0.15) {
        soup.wallBox(F, in0, in1, transY - 0.03, transY + 0.03, -recessM, fOut, 'frame', frameHex, 'frame', {back: true});
        soup.wallQuad(F, in0, in1, transY + 0.03, inY1, -recessM + 0.02, 'glass', '#4a555e', 'glass', 'pane');
        const tCols = o.toplightCols ?? (isMultipane ? 2 : 1);
        for (let c = 1; c < tCols; c++) {
          const mx = in0 + ((in1 - in0) * c) / tCols;
          soup.wallBox(F, mx - 0.014, mx + 0.014, transY + 0.03, inY1, -recessM + 0.01, fOut - 0.01, 'frame', frameHex, 'frame', {back: true});
        }
      }
    }
    // Door handle bar
    soup.wallBox(F, in1 - 0.14, in1 - 0.1, y0 + 0.95, y0 + 1.35, fOut - 0.01, fOut + 0.04, 'stone', '#c9c4b8', 'stone', {back: true});
    return;
  }

  // 3. Recessed shop interior room + goods display (muted in Mode A, clearer & trade-coded in Mode B!)
  const roomDepth = 0.72;
  const roomBack = -recessM - roomDepth;
  const baseInterior = tenant?.interiorTone ?? (mode === 'B' ? '#8c7e6a' : '#4a453e');
  const backWallCol = mode === 'B' ? mixHex(baseInterior, '#efe5d2', 0.35) : shadeHex(baseInterior, 0.72);
  const sideWallCol = shadeHex(backWallCol, 0.78);
  const floorCol = shadeHex(backWallCol, 0.55);
  const glassTop = transY && transY < inY1 - 0.15 ? transY - 0.03 : inY1;

  // Room enclosure (back wall, floor, ceiling, left/right inner returns — visible real parallax!)
  soup.wallQuad(F, in0, in1, inY0, glassTop, roomBack, 'paint', isRedLight ? shadeHex(curtainHex, 0.55) : backWallCol, 'paint');
  soup.quad('paint', sideWallCol, 'paint', p(in0, inY0, roomBack), p(in0, inY0, -recessM), p(in0, glassTop, -recessM), p(in0, glassTop, roomBack));
  soup.quad('paint', sideWallCol, 'paint', p(in1, inY0, -recessM), p(in1, inY0, roomBack), p(in1, glassTop, roomBack), p(in1, glassTop, -recessM));
  soup.quad('paint', floorCol, 'paint', p(in0, inY0, roomBack), p(in1, inY0, roomBack), p(in1, inY0, -recessM), p(in0, inY0, -recessM));
  soup.quad('paint', shadeHex(backWallCol, 0.45), 'paint', p(in0, glassTop, -recessM), p(in1, glassTop, -recessM), p(in1, glassTop, roomBack), p(in0, glassTop, roomBack));

  // Mode B shows trade-coded interior displays; Mode A uses clean reflective Amsterdam shop glass (or red-light drapes!)
  const goodsKind: GoodsDisplayKind = mode === 'B' ? (tenant?.goods ?? 'mixed') : 'none';
  if (isRedLight) {
    const cw = Math.min(0.28, (in1 - in0) * 0.22);
    soup.wallQuad(F, in0, in0 + cw, inY0, glassTop, -recessM - 0.06, 'paint', curtainHex, 'paint');
    soup.wallQuad(F, in1 - cw, in1, inY0, glassTop, -recessM - 0.06, 'paint', curtainHex, 'paint');
    soup.wallQuad(F, in0 + cw * 0.6, in1 - cw * 0.6, inY0, glassTop, -recessM + 0.014, 'glass', '#2d3740', 'glass', 'pane');
  } else if (goodsKind !== 'none') {
    buildInteriorGoods(soup, F, in0, in1, inY0, glassTop, roomBack, -recessM - 0.08, goodsKind, mode, tenant?.brandColour, seed + shopIdx * 17);
  } else {
    // Clean dark reflective Amsterdam shop glass with subtle interior depth
    soup.wallQuad(F, in0, in1, inY0, glassTop, -recessM + 0.014, 'glass', '#2d3740', 'glass', 'pane');
  }

  // Subtle top reflection / divided transom light
  if (transY && transY < inY1 - 0.15) {
    soup.wallBox(F, in0, in1, transY - 0.03, transY + 0.03, -recessM, fOut, 'frame', frameHex, 'frame', {back: true});
    soup.wallQuad(F, in0, in1, transY + 0.03, inY1, -recessM + 0.02, 'glass', mode === 'B' ? '#667680' : '#4a555e', 'glass', 'pane');
    const tCols = o.toplightCols ?? (isMultipane ? Math.max(2, Math.round(w / 0.65)) : 1);
    for (let c = 1; c < tCols; c++) {
      const mx = in0 + ((in1 - in0) * c) / tCols;
      soup.wallBox(F, mx - 0.016, mx + 0.016, transY + 0.03, inY1, -recessM + 0.01, fOut - 0.01, 'frame', frameHex, 'frame', {back: true});
    }
  } else {
    // Subtle dark glass glare strip across upper 22% of display window (gives authentic glass depth!)
    const glY0 = glassTop - (glassTop - inY0) * 0.22;
    soup.wallQuad(F, in0, in1, glY0, glassTop, -recessM + 0.015, 'glass', mode === 'B' ? '#4b5962' : '#343e45', 'glass', 'pane');
  }

  // Vertical AND horizontal glazing bars (roeden) inside shop windows!
  const defaultCols = isMultipane ? Math.max(2, Math.min(6, Math.round(w / 0.72))) : Math.max(1, Math.round(w / 1.85));
  const defaultRows = isMultipane ? 2 : 1;
  const [cols, rows] = o.panes ?? [defaultCols, defaultRows];
  const barHalf = isMultipane || rows > 1 ? 0.016 : 0.024;
  for (let c = 1; c < cols; c++) {
    const mx = in0 + ((in1 - in0) * c) / cols;
    soup.wallBox(F, mx - barHalf, mx + barHalf, inY0, glassTop, -recessM, fOut - 0.01, 'frame', frameHex, 'frame', {back: true});
  }
  for (let r = 1; r < rows; r++) {
    const my = inY0 + ((glassTop - inY0) * r) / rows;
    soup.wallBox(F, in0, in1, my - barHalf, my + barHalf, -recessM, fOut - 0.01, 'frame', frameHex, 'frame', {back: true});
  }
}

/** Populate a recessed shop window box with trade-specific low-poly interior displays. */
export function buildInteriorGoods(
  soup: RetailSoupTarget,
  F: RetailWallBasis,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  zBack: number,
  zFront: number,
  kind: GoodsDisplayKind,
  mode: RetailMode,
  brandCol: string | undefined,
  seed: number,
) {
  const w = x1 - x0, h = y1 - y0;
  if (w < 0.45 || h < 0.7 || kind === 'none') return;
  const muting = mode === 'B' ? 1.0 : 0.62;
  const tint = (hex: string) => (muting < 0.99 ? mixHex('#383634', hex, muting) : hex);
  const zMid = (zBack + zFront) / 2;

  if (kind === 'cafe' || kind === 'bakery') {
    const wood = tint('#7a593d'), warm = tint('#d4a662'), cloth = tint(kind === 'bakery' ? '#d8cbb4' : '#8a4c3e');
    soup.wallBox(F, x0 + 0.08, x1 - 0.08, y0, y0 + Math.min(0.85, h * 0.36), zBack + 0.05, zMid, 'paint', wood, 'paint');
    if (kind === 'bakery') {
      const nTrays = Math.max(2, Math.min(5, Math.round(w / 0.48)));
      for (let i = 0; i < nTrays; i++) {
        const tx = x0 + 0.14 + ((w - 0.28) * (i + 0.5)) / nTrays;
        soup.wallBox(F, tx - 0.14, tx + 0.14, y0 + Math.min(0.85, h * 0.36), y0 + Math.min(1.05, h * 0.46), zBack + 0.1, zMid + 0.06, 'paint', cloth, 'paint');
      }
    }
    const nLamps = Math.max(1, Math.min(3, Math.round(w / 0.9)));
    for (let i = 0; i < nLamps; i++) {
      const lx = x0 + ((i + 0.5) * w) / nLamps;
      soup.wallBox(F, lx - 0.11, lx + 0.11, y1 - 0.42, y1 - 0.24, zMid - 0.08, zMid + 0.08, 'paint', warm, 'paint');
    }
    return;
  }

  if (kind === 'clothing') {
    const pal = [tint('#c8bfb0'), tint(brandCol ?? '#8f3f38'), tint('#4d5866')];
    const railY = y0 + Math.min(1.45, h * 0.65);
    soup.wallBox(F, x0 + 0.12, x1 - 0.12, railY, railY + 0.04, zMid, zMid + 0.05, 'paint', '#2d2e30', 'paint');
    const n = Math.max(2, Math.min(4, Math.round(w / 0.55)));
    for (let i = 0; i < n; i++) {
      const gx = x0 + 0.18 + ((w - 0.36) * (i + 0.5)) / n;
      soup.wallBox(F, gx - 0.14, gx + 0.14, y0 + 0.25, railY - 0.02, zMid - 0.05, zMid + 0.08, 'paint', pal[(i + seed) % pal.length], 'paint');
    }
    return;
  }

  if (kind === 'grocer' || kind === 'florist') {
    const cols = kind === 'florist' ? [tint('#527a4c'), tint('#c96b78'), tint('#d4b456'), tint('#84a06e')]
      : [tint('#5a8046'), tint('#c96838'), tint('#d4a842'), tint('#a4483a')];
    const n = Math.max(2, Math.min(5, Math.round(w / 0.45)));
    for (let i = 0; i < n; i++) {
      const cx0 = x0 + 0.08 + ((w - 0.16) * i) / n, cx1 = cx0 + (w - 0.16) / n - 0.05;
      soup.wallBox(F, cx0, cx1, y0, y0 + 0.55, zMid - 0.1, zFront, 'paint', tint('#6b533b'), 'paint');
      soup.wallBox(F, cx0 + 0.02, cx1 - 0.02, y0 + 0.55, y0 + 0.92, zMid - 0.08, zFront - 0.02, 'paint', cols[(i + seed) % cols.length], 'paint');
    }
    return;
  }

  const shelfCol = tint('#5e5245');
  const itemCols = kind === 'liquor' ? [tint('#486842'), tint('#8a4636'), tint('#c8a252')]
    : kind === 'pharmacy' ? [tint('#d4d8dc'), tint('#5c9484'), tint('#7894b4')]
    : kind === 'books' ? [tint('#a85842'), tint('#56748c'), tint('#c8b474'), tint('#526e58')]
    : [tint('#a89b86'), tint(brandCol ?? '#6c7c88'), tint('#8c6854')];
  const nShelves = Math.min(3, Math.max(2, Math.round(h / 0.65)));
  for (let s = 0; s < nShelves; s++) {
    const sy = y0 + 0.32 + s * ((h - 0.55) / nShelves);
    soup.wallBox(F, x0 + 0.08, x1 - 0.08, sy, sy + 0.04, zBack + 0.04, zMid + 0.05, 'paint', shelfCol, 'paint');
    const nItems = Math.max(2, Math.min(6, Math.round(w / 0.36)));
    for (let i = 0; i < nItems; i++) {
      const ix0 = x0 + 0.12 + ((w - 0.24) * i) / nItems, ix1 = ix0 + (w - 0.24) / nItems - 0.05;
      const ih = 0.2 + ((i + s + seed) % 3) * 0.06;
      soup.wallBox(F, ix0, ix1, sy + 0.04, Math.min(y1 - 0.1, sy + 0.04 + ih), zBack + 0.08, zMid, 'paint', itemCols[(i + s + seed) % itemCols.length], 'paint');
    }
  }
}

/** Add extruded 3D lettering glyphs aligned onto a wall plane. */
export function addWallLetters(soup: RetailSoupTarget, F: RetailWallBasis, text: string, t0: number, t1: number, y0: number, y1: number, out: number, colour: string) {
  const w = t1 - t0, h = y1 - y0;
  if (!text.trim() || w < 0.3 || h < 0.12) return;
  const g = letteringGeometry({text, heightM: Math.min(0.42, h * 0.66), maxWidthM: w * 0.88});
  const cx = (t0 + t1) / 2, cy = (y0 + y1) / 2;
  for (let i = 0; i < g.positions.length; i += 9) {
    const p0 = soup.pt(F, cx + g.positions[i], cy + g.positions[i + 1], out);
    const p1 = soup.pt(F, cx + g.positions[i + 3], cy + g.positions[i + 4], out);
    const p2 = soup.pt(F, cx + g.positions[i + 6], cy + g.positions[i + 7], out);
    soup.tri('paint', colour, 'sign', p0, p1, p2);
  }
}

/** Build fascia signboards, hanging blade signs, and 3D striped fabric awnings for a retail host. */
export function buildRetailSignAndAwning(soup: RetailSoupTarget, F: RetailWallBasis, host: BlueprintRetailHost, W: number, mirror: boolean, mode: RetailMode) {
  const drawOneSign = (sign: BlueprintRetailHost['signSlot'], tenant: BlueprintRetailHost['tenant']) => {
    const text = tenant?.signText ?? tenant?.name?.toUpperCase();
    const isChain = !!tenant?.chain;
    if (sign.kind === 'none') return;
    const [st0, st1] = spanT(sign.t0 ?? 0.04, sign.t1 ?? 0.96, W, mirror);
    const sy0 = sign.y0 ?? (host.y1 - 0.56), sy1 = sign.y1 ?? (host.y1 - 0.08);
    const boardCol = mode === 'B'
      ? (tenant?.brandColour ?? sign.colour ?? (lumaOf(host.puiColour) > 0.5 ? '#232528' : '#efeae0'))
      : (isChain && tenant?.brandColour ? tenant.brandColour : (sign.colour ?? shadeHex(host.puiColour, 0.88)));
    const textCol = mode === 'B'
      ? (tenant?.brandTextColour ?? (lumaOf(boardCol) > 0.52 ? '#1a1b1d' : '#f4f0e6'))
      : (isChain && tenant?.brandTextColour ? tenant.brandTextColour : (sign.textColour ?? (lumaOf(boardCol) > 0.52 ? '#1e1f21' : '#ece7dc')));

    if (sign.kind === 'fascia-band' || sign.kind === 'in-opening') {
      const fOut = mode === 'B' ? 0.095 : 0.065;
      soup.wallBox(F, st0, st1, sy0, sy1, 0, fOut, 'paint', boardCol, 'shop', {back: true});
      if (text) addWallLetters(soup, F, text, st0 + 0.08, st1 - 0.08, sy0, sy1, fOut + 0.015, textCol);
    } else if (sign.kind === 'wall-letters' && text) {
      addWallLetters(soup, F, text, st0, st1, sy0, sy1, 0.06, mode === 'B' ? (tenant?.brandTextColour ?? textCol) : textCol);
    } else if (sign.kind === 'glass-letters' && text) {
      const shopWin = host.openings.find(o => o.kind === 'shop-window');
      if (shopWin) {
        const [wt0, wt1] = spanT(shopWin.t0, shopWin.t1, W, mirror);
        const wy = shopWin.y0 + (shopWin.y1 - shopWin.y0) * 0.62;
        const gCol = mode === 'B' ? '#f5f0e2' : (sign.textColour ?? '#e6e0d2');
        addWallLetters(soup, F, text, wt0 + 0.12, wt1 - 0.12, wy - 0.2, wy + 0.2, -(shopWin.recessM ?? 0.22) + 0.06, gCol);
      }
    }
    const blade = sign.blade ?? (mode === 'B' && text ? {t: Math.min(0.96, (sign.t0 ?? 0.04) + 0.02), y: sy0 + 0.08, w: 0.52, h: 0.42, colour: boardCol} : undefined);
    if (blade) {
      const bt = (mirror ? 1 - blade.t : blade.t) * W;
      const bw = blade.w ?? 0.52, bh = blade.h ?? 0.42;
      const bCol = blade.colour ?? boardCol;
      soup.wallBox(F, bt - 0.02, bt + 0.02, blade.y + bh - 0.05, blade.y + bh, 0, bw + 0.14, 'paint', '#282a2c', 'paint');
      soup.wallBox(F, bt - 0.035, bt + 0.035, blade.y, blade.y + bh - 0.05, 0.12, 0.12 + bw, 'paint', bCol, 'shop');
    }
  };

  drawOneSign(host.signSlot, host.tenant);
  for (const es of host.extraSigns ?? []) drawOneSign(es, es.tenant ?? host.tenant);

  // Historic timber / stone shopfront pilasters & cornice rail (authentic De Wallen / Jordaan pui framing!)
  if (host.pilasters || host.shopStyle === 'timber-multipane' || host.shopStyle === 'red-light') {
    const pilCol = host.pilasters?.colour ?? shadeHex(host.puiColour, lumaOf(host.puiColour) > 0.5 ? 0.92 : 1.18);
    const pilW = host.pilasters?.widthM ?? 0.14;
    const pilTop = host.y1 - 0.12;
    const pilSlot = lumaOf(pilCol) > 0.55 ? 'stone' : 'paint';
    // Outer left & right pilasters + crisp shop cornice beam
    soup.wallBox(F, 0.02, 0.02 + pilW, 0, pilTop, 0, 0.075, pilSlot, pilCol, pilSlot, {back: true});
    soup.wallBox(F, W - 0.02 - pilW, W - 0.02, 0, pilTop, 0, 0.075, pilSlot, pilCol, pilSlot, {back: true});
    soup.wallBox(F, 0, W, pilTop, host.y1, 0, 0.11, pilSlot, pilCol, pilSlot, {back: true});
    // Intermediate pilasters in piers between shop openings
    const sorted = [...host.openings]
      .map(o => spanT(o.t0, o.t1, W, mirror))
      .sort((a, b) => a[0] - b[0]);
    for (let k = 0; k < sorted.length - 1; k++) {
      const gap = sorted[k + 1][0] - sorted[k][1];
      if (gap >= 0.10 && gap <= 0.85) {
        const mid = (sorted[k][1] + sorted[k + 1][0]) / 2;
        const pw = Math.min(pilW, gap * 0.85);
        soup.wallBox(F, mid - pw / 2, mid + pw / 2, 0, pilTop, 0, 0.07, pilSlot, pilCol, pilSlot, {back: true});
      }
    }
  }

  const allAwnings = [...(host.awning ? [host.awning] : []), ...(host.extraAwnings ?? [])];
  for (const aw of allAwnings) {
    const [at0, at1] = spanT(aw.t0, aw.t1, W, mirror);
    const proj = aw.projM ?? 0.85, drop = aw.dropM ?? 0.48;
    const col = mode === 'B' && host.tenant?.brandColour && !host.extraAwnings?.length ? mixHex(aw.colour, host.tenant.brandColour, 0.35) : aw.colour;
    const p = (t: number, y: number, out: number) => soup.pt(F, t, y, out);
    if (aw.style === 'canopy') {
      soup.wallBox(F, at0, at1, aw.y - 0.16, aw.y, 0, proj, 'paint', col, 'shop', {back: true});
    } else {
      const valH = aw.valanceH ?? 0.16;
      const yFront = aw.y - drop;
      if (aw.stripeColour) {
        const n = Math.max(4, Math.round((at1 - at0) / 0.22));
        for (let i = 0; i < n; i++) {
          const sx0 = at0 + ((at1 - at0) * i) / n, sx1 = at0 + ((at1 - at0) * (i + 1)) / n;
          const c = i % 2 === 0 ? col : aw.stripeColour;
          soup.quad('paint', c, 'awning', p(sx0, yFront, proj), p(sx1, yFront, proj), p(sx1, aw.y, 0), p(sx0, aw.y, 0));
          soup.wallQuad(F, sx0, sx1, yFront - valH, yFront, proj, 'paint', shadeHex(c, 0.9), 'awning');
        }
      } else {
        soup.quad('paint', col, 'awning', p(at0, yFront, proj), p(at1, yFront, proj), p(at1, aw.y, 0), p(at0, aw.y, 0));
        soup.wallQuad(F, at0, at1, yFront - valH, yFront, proj, 'paint', shadeHex(col, 0.9), 'awning');
      }
      soup.quad('paint', shadeHex(col, 0.42), 'awning', p(at0, aw.y - 0.03, 0), p(at1, aw.y - 0.03, 0), p(at1, yFront - 0.03, proj), p(at0, yFront - 0.03, proj));
      soup.tri('paint', shadeHex(col, 0.72), 'awning', p(at0, aw.y, 0), p(at0, yFront, 0), p(at0, yFront, proj));
      soup.tri('paint', shadeHex(col, 0.72), 'awning', p(at1, aw.y, 0), p(at1, yFront, proj), p(at1, yFront, 0));
    }
  }
}

/** Export a typed `GroundFloorDraw` (`src/canalRecall/groundFloor/types.ts`) directly from a `BlueprintRetailHost`. */
export function exportGroundFloorDraw(host: BlueprintRetailHost, W: number, mirror: boolean): GroundFloorDraw {
  const openings: GfOpening[] = host.openings
    .map((o: RetailOpeningSlot) => {
      const a0 = clamp(mirror ? 1 - o.t1 : o.t0, 0, 1);
      const a1 = clamp(mirror ? 1 - o.t0 : o.t1, 0, 1);
      const head: GfHead = o.head === 'round' ? 'round' : o.head === 'segmental' ? 'segmental' : 'flat';
      const kind: GfOpening['kind'] = o.kind === 'shop-window' || o.kind === 'shop-door' ? 'shop'
        : o.kind === 'residential-door' ? 'door' : 'window';
      return {a0: round3(Math.min(a0, a1)), a1: round3(Math.max(a0, a1)), sillM: round3(o.y0), headM: round3(o.y1), head, kind};
    })
    .sort((a, b) => a.a0 - b.a0);
  const mat = host.puiMaterial === 'stone' ? 'stone' : host.puiMaterial === 'stucco' ? 'stucco' : host.puiMaterial === 'brick' ? 'brick' : 'painted-pui';
  const pierMat: GfPier['material'] = mat === 'painted-pui' ? 'timber' : mat;
  const signKind = host.signSlot.kind === 'fascia-band' ? 'fascia'
    : host.signSlot.kind === 'in-opening' ? 'board-in-opening'
    : host.signSlot.kind === 'wall-letters' ? 'wall-letters'
    : 'none';
  return {
    openings,
    piers: piersBetween(openings, pierMat),
    plinth: {kind: (host.plinthH ?? 0) > 0.05 ? 'stone-band' : 'none', heightM: round3(host.plinthH ?? 0)},
    groundFinish: {material: mat, hex: host.puiColour},
    fascia: {
      kind: host.signSlot.kind === 'fascia-band' || host.signSlot.kind === 'in-opening' ? 'band' : 'none',
      ...(host.signSlot.y0 !== undefined && host.signSlot.y1 !== undefined ? {heightM: round3(host.signSlot.y1 - host.signSlot.y0)} : {}),
      ...(host.signSlot.kind === 'in-opening' ? {inOpening: true} : {}),
      ...(host.signSlot.colour ? {hex: host.signSlot.colour} : {}),
    },
    sign: {kind: signKind, ...(host.signSlot.blade ? {blade: true} : {})},
    groundTopM: round3(host.y1),
    spanM: round3(W),
  };
}
