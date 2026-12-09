import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR, OpenOpts} from './modern-front-kit';
import {
  AG03_MATERIAL_OVERRIDES,
  AG03_SLOT_TAGS,
  bayRow,
  C,
  canalBays,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  isBlockedAlongWall,
  isBlockedOrNarrowWall,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  R5,
  RG,
  RIBBON,
  safeBayRow,
  SASH,
  SHOP,
  type BayOpts,
  type MultiPandSrc,
} from './ag03-north-kit';
import {drawJulietRailAt} from './ag01-east-kit';

export {
  bayRow,
  C,
  canalBays,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  isBlockedAlongWall,
  isBlockedOrNarrowWall,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  R5,
  RG,
  RIBBON,
  safeBayRow,
  SASH,
  SHOP,
  type BayOpts,
  type MultiPandSrc,
};

export const AF08_SOUTH_MATERIAL_OVERRIDES = AG03_MATERIAL_OVERRIDES;
export const AF08_SOUTH_SLOT_TAGS = AG03_SLOT_TAGS;

/** Arched brick/stone surround over a ground-floor warehouse or courtyard portal. */
export function drawArchPortalAt(
  tools: BuildingTools,
  F: FR,
  s: number,
  y0: number,
  y1: number,
  w = 2.2,
  col: Col = C.stone,
  off = 0,
) {
  slab(tools, F.f, s - w * 0.48, y0, 0.24, y1 - y0 - 0.35, 0.20, col, off - 0.08);
  slab(tools, F.f, s + w * 0.48, y0, 0.24, y1 - y0 - 0.35, 0.20, col, off - 0.08);
  slab(tools, F.f, s, y1 - 0.35, w + 0.16, 0.30, 0.24, col, off - 0.08);
  slab(tools, F.f, s, y1 - 0.05, w * 0.72, 0.24, 0.24, col, off - 0.08);
}

/** Vertical central loft hoist strip (`hijsluik` / stacked loading doors) on a canal warehouse. */
export function drawLoftStripAt(
  tools: BuildingTools,
  F: FR,
  s: number,
  y0: number,
  y1: number,
  w = 1.05,
  col: Col = C.frame,
  shutterCol: Col = C.charcoal,
  off = 0,
) {
  slab(tools, F.f, s, y0, w + 0.18, y1 - y0, 0.14, col, off - 0.06);
  slab(tools, F.f, s, y0 + 0.15, w - 0.16, Math.max(0.6, y1 - y0 - 0.30), 0.22, shutterCol, off - 0.05);
}

/** Standard white/stone shopfront cornice & pilaster base for 19th-century canal houses. */
export function drawShopfrontBaseAt(
  tools: BuildingTools,
  F: FR,
  s0: number,
  s1: number,
  yTop = 3.20,
  col: Col = C.frame,
  off = 0,
) {
  const span = Math.max(1.0, s1 - s0 - 0.10);
  slab(tools, F.f, (s0 + s1) / 2, yTop - 0.26, span, 0.30, 0.24, col, off - 0.08);
  slab(tools, F.f, s0 + 0.18, 0, 0.24, yTop - 0.26, 0.20, col, off - 0.08);
  slab(tools, F.f, s1 - 0.18, 0, 0.24, yTop - 0.26, 0.20, col, off - 0.08);
}

/** Build a Door+Sash OpenOpts with white frame and dark panel. */
export const PANEL_DOOR = (h = 2.65): OpenOpts => ({
  depth: 0.24,
  edge: 0.08,
  bar: 0.06,
  frame: C.frame,
  bars: h > 2.45 ? [2.10] : [],
  back: C.dark,
});
