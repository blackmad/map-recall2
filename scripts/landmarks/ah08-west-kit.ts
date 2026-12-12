import type {BuildingTools} from './cultural-builders';
import {
  bayCentre,
  buildAh03Ensemble,
  C as BASE_C,
  DOOR,
  drawBoxDormer,
  drawCornice,
  drawGableTrim,
  drawShopFascia,
  drawSpeklagen,
  drawSteppedGableTrim,
  drawStoop,
  houseSeg,
  isBlockedAlongWall,
  longBand,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  RIBBON,
  SASH,
  SHOP,
  slab,
  withSink,
  type Front,
  type MultiPandSrc,
  type P2,
  type Seg,
  type Win,
  type Zone,
} from './ah03-se-kit';
import type {Col, FR} from './modern-front-kit';
import {frontOutFn} from './ah03-ne-kit';

export const C = {
  ...BASE_C,
  copper: 'copper' as Col,
  gold: 'gold' as Col,
  blue: 'blue' as Col,
  green: 'green' as Col,
} as const satisfies Record<string, Col>;

export {
  bayCentre,
  DOOR,
  drawBoxDormer,
  drawCornice,
  drawGableTrim,
  drawShopFascia,
  drawSpeklagen,
  drawSteppedGableTrim,
  drawStoop,
  frontOutFn,
  houseSeg,
  isBlockedAlongWall,
  longBand,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  RIBBON,
  SASH,
  SHOP,
  slab,
  withSink,
  type Front,
  type MultiPandSrc,
  type P2,
  type Seg,
  type Win,
  type Zone,
};

export const AH08_WEST_MATERIAL_OVERRIDES: Record<string, string> = {
  brick: '#64483c',
  red: '#7d4335',
  greyBrick: '#34373c',
  stone: '#e5dfd2',
  concrete: '#929699',
  frame: '#efeae0',
  dark: '#1f2226',
  bronze: '#453125',
  ochre: '#93503b',
  slate: '#3f4348',
  copper: '#4a7364',
  gold: '#cfa24a',
  blue: '#7f94a6',
};

/** Carved stone or wrought-iron French balcony (`Frans balkon`) at `s`, `y0`. */
export function drawFrenchBalcony(
  tools: BuildingTools,
  F: FR,
  s: number,
  y0: number,
  w = 1.45,
  d = 0.42,
  col: Col = C.stone,
  railCol: Col = C.walnut,
  off = 0,
) {
  slab(tools, F.f, s, y0 - 0.14, w + 0.12, 0.16, d, col, off - 0.04);
  slab(tools, F.f, s, y0 - 0.34, w * 0.65, 0.20, d * 0.72, col, off - 0.04);
  slab(tools, F.f, s, y0 + 0.68, w + 0.04, 0.06, 0.06, railCol, off + d - 0.10);
  for (const u of [-0.46, 0, 0.46]) {
    slab(tools, F.f, s + u * w, y0 + 0.02, 0.05, 0.68, 0.05, railCol, off + d - 0.10);
  }
}

/** Rusticated sandstone/concrete plinth bands or portal surrounds across `[s0, s1]`. */
export function drawRusticatedPlinth(
  tools: BuildingTools,
  F: FR,
  s0: number,
  s1: number,
  yTop = 3.5,
  col: Col = C.stone,
  off = 0,
) {
  const sc = (s0 + s1) / 2;
  const w = Math.max(0.4, s1 - s0 - 0.12);
  for (let y = 0.65; y < yTop - 0.25; y += 0.65) {
    slab(tools, F.f, sc, y, w, 0.07, 0.10, col, off - 0.02);
  }
  slab(tools, F.f, sc, yTop - 0.14, w + 0.08, 0.20, 0.22, col, off - 0.04);
}

/** Projecting Neo-Renaissance / Eclectic bay window (`erker`) over `[y0, y1]` at `s`. */
export function drawOrielBay(
  tools: BuildingTools,
  F: FR,
  s: number,
  y0: number,
  y1: number,
  w = 2.1,
  d = 0.68,
  col: Col = C.stone,
  off = 0,
) {
  slab(tools, F.f, s, y0 - 0.28, w * 0.85, 0.28, d * 0.85, col, off - 0.06);
  slab(tools, F.f, s, y0, w, y1 - y0, d, col, off - 0.06);
  slab(tools, F.f, s, y0 + 0.35, w - 0.36, Math.max(0.6, y1 - y0 - 0.65), 0.10, C.flatRoof, off + d - 0.10);
  slab(tools, F.f, s, y1, w + 0.18, 0.22, d + 0.12, col, off - 0.06);
}

/** Vertical sandstone/brick pilasters at each `s` in `xs`. */
export function drawPilasters(
  tools: BuildingTools,
  F: FR,
  xs: number[],
  y0: number,
  y1: number,
  w = 0.28,
  col: Col = C.stone,
  off = 0,
) {
  for (const s of xs) {
    slab(tools, F.f, s, y0, w, y1 - y0, 0.16, col, off - 0.04);
  }
}

/** Pedimented or arched roof dormer seated on the mansard/pitched roof slope. */
export function drawPedimentDormer(
  tools: BuildingTools,
  F: FR,
  s: number,
  y0: number,
  w = 1.45,
  h = 1.50,
  off = -0.95,
  wallCol: Col = C.stone,
  capCol: Col = C.flatRoof,
) {
  slab(tools, F.f, s, y0, w, h, 1.15, wallCol, off);
  slab(tools, F.f, s, y0 + 0.16, w - 0.34, h - 0.42, 0.10, C.walnut, off + 0.05);
  slab(tools, F.f, s, y0 + h, w + 0.18, 0.16, 1.25, capCol, off + 0.04);
  slab(tools, F.f, s, y0 + h + 0.16, w * 0.62, 0.26, 0.24, wallCol, off + 0.04);
}

/** Build an AH08 Frederikspleinbuurt West ensemble using the shared AH03/AG04 hand-block pipeline. */
export function buildAh08Ensemble(
  b: BuildingTools,
  src: MultiPandSrc,
  fronts: Front[],
  opts?: {
    wall?: Col;
    ledge?: Col;
    setbackAbove?: number;
    wallFor?: (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => Col;
    plain?: (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => boolean;
  },
) {
  buildAh03Ensemble(b, src, fronts, opts);
}
