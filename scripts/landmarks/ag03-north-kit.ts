import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR} from './modern-front-kit';
import {type Win} from './hand-block-kit';
import {
  bayRow,
  C,
  canalBays,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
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
  SASH,
  SHOP,
  type BayOpts,
  type MultiPandSrc,
} from './ag04-north-kit';

export {
  bayRow,
  C,
  canalBays,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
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
  SASH,
  SHOP,
  type BayOpts,
  type MultiPandSrc,
};

export const AG03_MATERIAL_OVERRIDES: Record<string, string> = {
  brick: '#674437',
  red: '#7d4434',
  greyBrick: '#34373c',
  stone: '#dfd8c7',
  concrete: '#9aa0a6',
  frame: '#efeae0',
  dark: '#1f2226',
  bronze: '#423026',
  ochre: '#9e6244',
  slate: '#3d4045',
  copper: '#4e7d6c',
  gold: '#d4a64a',
};

export const AG03_SLOT_TAGS = {
  brick: {slot: 'brick', measured: '#674437', why: 'Amsterdam Centrum brown canal and street brickwork'},
  red: {slot: 'brick', measured: '#7d4434', why: 'warm red-brown brickwork'},
  greyBrick: {slot: 'brick', measured: '#34373c', why: 'dark charcoal painted masonry and shopfront brickwork'},
  stone: {slot: 'stucco', measured: '#dfd8c7', why: 'sandstone gables, stoops, portals, cornices and stuccoed facades'},
  concrete: {slot: 'stucco', measured: '#9aa0a6', why: 'grey stone plinths, souterrains and modernist concrete bands'},
  frame: {slot: 'frame', measured: '#efeae0', why: 'white multipane sashes, shopfront frames and cornices'},
  dark: {slot: 'frame', measured: '#1f2226', why: 'dark panel doors, carriage doors and wrought-iron rails'},
  bronze: {slot: 'paint', measured: '#423026', why: 'walnut timber shopfronts, hoist beams and pub fascias'},
  ochre: {slot: 'roofTile', measured: '#9e6244', why: 'terracotta pantile roof slopes'},
  slate: {slot: 'bitumen', measured: '#3d4045', why: 'dark slate roofs and flat bitumen decks'},
  copper: {slot: 'paint', measured: '#4e7d6c', why: 'patinated green copper dormers, turret roofs and fascias'},
  gold: {slot: 'paint', measured: '#d4a64a', why: 'gilded signage lettering and decorative crest bands'},
  glass: {slot: 'glass', why: 'multipane sashes and glazed shopfronts'},
} as const;

/** Generate bays filtered so every window fits cleanly below `maxY` (respecting stepTop/wall top). */
export function safeBayRow(
  s0: number,
  s1: number,
  n: number,
  rows: [number, number][],
  maxY: number,
  opts: BayOpts = {},
): Win[] {
  const validRows = rows.filter(([, y1]) => y1 <= maxY - 0.08);
  if (!validRows.length || s1 - s0 < 1.1) return [];
  return bayRow(s0, s1, n, validRows, opts);
}

/** Vertical architectural pilasters across `xs` from `y0` to `y1`. */
export function drawPilastersAt(
  tools: BuildingTools,
  F: FR,
  xs: number[],
  y0: number,
  y1: number,
  w = 0.28,
  col: Col = C.stone,
  off = 0,
  d = 0.20,
) {
  for (const s of xs) {
    slab(tools, F.f, s, y0, w, y1 - y0, d, col, off - 0.08);
  }
}

/** Projecting commercial shopfront canopy / marquee with fascia trim. */
export function drawCanopyAt(
  tools: BuildingTools,
  F: FR,
  s: number,
  y: number,
  w: number,
  d = 1.05,
  col: Col = C.charcoal,
  fasciaCol: Col = C.stone,
  off = 0,
) {
  slab(tools, F.f, s, y, w, 0.24, d, col === C.dark ? C.charcoal : col, off - 0.12);
  slab(tools, F.f, s, y - 0.06, w + 0.06, 0.36, 0.14, fasciaCol, off + d - 0.12);
}

/** Roof dormer box on mansard / pitched roof slope. */
export function drawDormerAt(
  tools: BuildingTools,
  F: FR,
  s: number,
  y: number,
  w = 1.45,
  h = 1.40,
  d = 0.95,
  col: Col = C.frame,
  glassCol: Col = C.flatRoof,
  off = -0.35,
) {
  slab(tools, F.f, s, y, w, h, d, col, off - 0.25);
  slab(tools, F.f, s, y + 0.18, w - 0.30, h - 0.36, 0.10, glassCol, off + d - 0.28);
  slab(tools, F.f, s, y + h, w + 0.18, 0.18, d + 0.14, C.flatRoof, off - 0.25);
}

/** Projecting corner oriel / turret shaft with tiered cap. */
export function drawTurretAt(
  tools: BuildingTools,
  F: FR,
  s: number,
  y0: number,
  y1: number,
  w = 2.0,
  col: Col = C.stone,
  roofCol: Col = 'copper',
  off = 0,
) {
  const d = 0.85;
  slab(tools, F.f, s, y0, w, 0.45, d, col, off - 0.12);
  slab(tools, F.f, s, y0 + 0.45, w * 0.92, y1 - y0 - 0.45, d * 0.88, col, off - 0.12);
  slab(tools, F.f, s, y0 + 0.85, w * 0.65, Math.max(0.8, y1 - y0 - 1.35), 0.16, C.flatRoof, off + d * 0.88 - 0.16);
  slab(tools, F.f, s, y1, w * 1.06, 0.32, d * 1.04, col, off - 0.12);
  slab(tools, F.f, s, y1 + 0.32, w * 0.84, 1.35, d * 0.82, roofCol, off - 0.08);
  slab(tools, F.f, s, y1 + 1.67, w * 0.44, 0.95, d * 0.44, roofCol, off + 0.04);
}
