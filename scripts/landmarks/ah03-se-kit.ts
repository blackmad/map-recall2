import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope} from './hand-block-kit';
import {setSink} from './nearbar-kit';
import {
  bayCentre,
  C,
  DOOR,
  drawCornice,
  drawShopFascia,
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
} from './ag04-south-kit';
import type {Col, FR} from './modern-front-kit';

export {
  bayCentre,
  C,
  DOOR,
  drawCornice,
  drawShopFascia,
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
};

/** Horizontal sandstone courses (`speklagen`) across `[s0, s1]` at each height in `ys`. */
export function drawSpeklagen(
  tools: BuildingTools,
  F: FR,
  s0: number,
  s1: number,
  ys: number[],
  col: Col = C.stone,
  h = 0.20,
  off = 0,
) {
  const sc = (s0 + s1) / 2;
  const w = Math.max(0.4, s1 - s0 - 0.16);
  for (const y of ys) {
    slab(tools, F.f, sc, y, w, h, 0.14, col, off - 0.04);
  }
}

/** Dutch stepped gable (`trapgevel`) sandstone coping steps + optional loft shutter & hoist beam. */
export function drawSteppedGableTrim(
  tools: BuildingTools,
  F: FR,
  sg: number,
  yb: number,
  wg: number,
  yp: number,
  col: Col = C.stone,
  withShutter = true,
  off = 0,
) {
  const h = Math.max(1.2, yp - yb);
  for (let k = 0; k < 3; k++) {
    const t = k / 3;
    const wk = wg * (0.95 - t * 0.55);
    const yk = yb + t * h;
    slab(tools, F.f, sg - wk * 0.48, yk, 0.34, h * 0.36, 0.22, col, off);
    slab(tools, F.f, sg + wk * 0.48, yk, 0.34, h * 0.36, 0.22, col, off);
  }
  slab(tools, F.f, sg, yp - 0.35, wg * 0.34, 0.38, 0.24, col, off);
  if (withShutter) {
    slab(tools, F.f, sg, yb + 0.55, 0.85, 1.15, 0.14, C.charcoal, off);
  }
  slab(tools, F.f, sg, yp + 0.04, 0.14, 0.14, 0.90, C.walnut, off);
}

/** Pitched-roof box dormer seated back from the wall plane. */
export function drawBoxDormer(
  tools: BuildingTools,
  F: FR,
  s: number,
  y0: number,
  w = 1.35,
  h = 1.45,
  off = -1.15,
  wallCol: Col = C.stone,
  capCol: Col = C.flatRoof,
) {
  slab(tools, F.f, s, y0, w, h, 1.25, wallCol, off);
  slab(tools, F.f, s, y0 + 0.15, w - 0.32, h - 0.38, 0.10, C.walnut, off + 0.05);
  slab(tools, F.f, s, y0 + h, w + 0.18, 0.14, 1.35, capCol, off + 0.04);
}

function closeFrontGaps(fronts: Front[]): Front[] {
  return fronts.map(F => {
    const segs = [...F.segs].sort((a, b) => a.s[0] - b.s[0]);
    const filled: Seg[] = [];
    for (const seg of segs) {
      const prev = filled[filled.length - 1];
      if (prev && seg.s[0] - prev.s[1] > 0.01 && seg.s[0] - prev.s[1] < 1.0) {
        filled.push({s: [prev.s[1], seg.s[0]], bands: prev.bands, wins: []});
      }
      filled.push(seg);
    }
    return {...F, segs: filled};
  });
}

/** Sandstone scroll cheeks, crown pediment, optional loft shutter & hoist beam on a neck/bell gable, with wall offset. */
export function drawGableTrim(
  tools: BuildingTools,
  F: FR,
  sg: number,
  yb: number,
  wg: number,
  yp: number,
  col: Col = C.stone,
  withShutter = true,
  off = 0.0,
) {
  slab(tools, F.f, sg - wg * 0.45, yb, 0.48, (yp - yb) * 0.55, 0.28, col, off);
  slab(tools, F.f, sg + wg * 0.45, yb, 0.48, (yp - yb) * 0.55, 0.28, col, off);
  slab(tools, F.f, sg, yp - 0.50, 1.60, 0.52, 0.28, col, off);
  if (withShutter) {
    slab(tools, F.f, sg, yb + 0.65, 0.85, 1.25, 0.16, C.charcoal, off);
  }
  slab(tools, F.f, sg, yp + 0.05, 0.16, 0.16, 0.95, C.walnut, off);
}

/** Build a Weteringbuurt (AH03 SE) ensemble using the shared AG04/hand-block pipeline with sloped courtyard clearance. */
export function buildAh03Ensemble(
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
  const wallCol = opts?.wall ?? C.brick;
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.yt < 6.8 || (w.yb > 1.0 && w.len < 4.5) || isBlockedAlongWall(src.surfaces, w) || !!opts?.plain?.(w);
  const zoned = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [3.85, 6.05], pitch: 2.7, w: 0.92, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.1) rows.push({y: [6.95, 9.05], pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 12.8) rows.push({y: [9.85, 11.55], pitch: 2.7, w: 0.85, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, w.yb > 11.0 ? C.stone : wallCol]], rows};
  };
  const sunkFronts = closeFrontGaps(fronts).map(F =>
    F.extra
      ? {
          ...F,
          extra: (tools: BuildingTools, fr: FR) => {
            setSink(0.03, false);
            try {
              F.extra!(tools, fr);
            } finally {
              setSink(0);
            }
          },
        }
      : F,
  );
  buildHandBlock(b, {
    src: src as never,
    fronts: sunkFronts,
    wall: wallCol,
    roof: C.flatRoof,
    ledge: opts?.ledge ?? C.stone,
    setbackAbove: opts?.setbackAbove ?? 11.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    ...(opts?.wallFor ? {wallFor: opts.wallFor} : {}),
    zoned,
    plain: isPlain,
  });
}
