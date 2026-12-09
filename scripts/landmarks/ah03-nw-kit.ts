import type {BuildingTools} from './cultural-builders';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {frontOf, wallInfo, type Front, type P2, type Seg, type Win, type Zone} from './hand-block-kit';
import {getSink, setSink, slab} from './nearbar-kit';
import {
  bayRow,
  C as BASE_C,
  canalBays,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGablePeakAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  drawTurretAt,
  frontOutFn as baseFrontOutFn,
  houseSeg,
  isBlockedAlongWall,
  isBlockedOrNarrowWall,
  norm2,
  prepareEnsembleShell,
  prepareEnsembleShellCustom,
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
  shopBay,
  shopSeg,
  type BayOpts,
  type MultiPandSrc,
} from './af08-north-kit';
import {orientFronts} from './af08-north-kit';

export const C = {
  ...BASE_C,
  concrete: 'concrete',
  ochre: 'ochre',
} as const satisfies Record<string, Col>;

export {
  bayRow,
  canalBays,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGablePeakAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  drawTurretAt,
  frontOutFn as baseFrontOutFn,
  houseSeg,
  isBlockedAlongWall,
  isBlockedOrNarrowWall,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  prepareEnsembleShellCustom,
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
  shopBay,
  shopSeg,
  slab,
  type BayOpts,
  type Front,
  type MultiPandSrc,
  type P2,
  type Seg,
  type Win,
  type Zone,
};

export const AH03_NW_MATERIAL_OVERRIDES: Record<string, string> = {
  brick: '#644a41',
  red: '#7d4435',
  greyBrick: '#313337',
  stone: '#e6e0d3',
  concrete: '#92969a',
  frame: '#efeae0',
  dark: '#1f2226',
  bronze: '#402d24',
  ochre: '#8f4c39',
  slate: '#404347',
  copper: '#3b5c4d',
  gold: '#d4a64a',
};

/** Exact per-s plane offset matching hand-block-kit.ts's area-weighted F.extra plane. */
export function frontOutFn(src: MultiPandSrc, F: Front): (s: number) => number {
  const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]) || 1;
  const u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
  const entries: {s0: number; s1: number; d: number; area: number; yb: number}[] = [];
  src.surfaces.forEach((sf, i) => {
    if (sf.type !== 'WallSurface') return;
    const w = wallInfo(src as never, sf as never, i);
    if (!w) return;
    const m = frontOf([F], w);
    if (!m) return;
    const d = (w.cx - F.a[0]) * F.n[0] + (w.cz - F.a[1]) * F.n[1];
    const s0 = (w.f.origin[0] - F.a[0]) * u[0] + (w.f.origin[1] - F.a[1]) * u[1];
    entries.push({s0: Math.min(s0, s0 + w.len), s1: Math.max(s0, s0 + w.len), d, area: w.len * (w.yt - w.yb), yb: w.yb});
  });
  const totalArea = entries.reduce((a, e) => a + e.area, 0) || 1;
  const avg = entries.reduce((a, e) => a + e.d * e.area, 0) / totalArea;
  return (s: number) => {
    let best: typeof entries[0] | null = null;
    let bestDist = Infinity;
    for (const e of entries) {
      const dist = s < e.s0 ? e.s0 - s : s > e.s1 ? s - e.s1 : 0;
      if (
        dist < bestDist - 0.05 ||
        (Math.abs(dist - bestDist) <= 0.05 && (!best || (e.yb < 2 && best.yb >= 2) || (e.yb < 2 === best.yb < 2 && e.area > best.area)))
      ) {
        bestDist = dist;
        best = e;
      }
    }
    return best ? best.d - avg : 0;
  };
}

/** Run `fn` with extra sink into the wall so trim/cornices/gables stay attached across small shell steps. */
export function withSink(sinkM: number, fn: () => void) {
  const prev = getSink();
  setSink(sinkM, true);
  try { fn(); } finally { setSink(prev); }
}

/** Paired painted hoist shutters flanking a central warehouse/loom-house loading bay. */
export function drawShuttersAt(
  tools: BuildingTools,
  F: FR,
  s: number,
  rows: [number, number][],
  w = 1.65,
  shutterCol: Col = C.red,
  frameCol: Col = C.frame,
  off = 0,
) {
  for (const [y0, y1] of rows) {
    const h = y1 - y0;
    const sw = 0.44;
    const h1 = h * 0.34, h2 = h * 0.32, h3 = h - h1 - h2;
    for (const sx of [s - w / 2 - sw * 0.68, s + w / 2 + sw * 0.68]) {
      slab(tools, F.f, sx, y0, sw, h1, 0.12, shutterCol, off - 0.04);
      slab(tools, F.f, sx, y0 + h1, sw, h2, 0.12, frameCol, off - 0.04);
      slab(tools, F.f, sx, y0 + h1 + h2, sw, h3, 0.12, shutterCol, off - 0.04);
    }
  }
}

/** Standard courtyard / unmeasured rear wall zoner for AH03 NW Weteringbuurt blocks. */
export function defaultWeteringZone(
  src: MultiPandSrc,
  opts: {
    extraPlain?: (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => boolean;
    defaultCol?: Col;
    setbackY?: number;
    setbackCol?: Col;
  } = {},
) {
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (opts.extraPlain ? opts.extraPlain(w) : false);
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [3.95, 6.25], pitch: 2.75, w: 0.92, o: {...SASH(2), depth: 0.16}}];
    if (w.yb < 1.8 && w.yt > 3.8) rows.unshift({y: [1.00, 3.10], pitch: 2.75, w: 0.92, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 9.8) rows.push({y: [6.95, 9.05], pitch: 2.75, w: 0.88, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 12.6) rows.push({y: [9.85, 11.65], pitch: 2.75, w: 0.86, o: {...SASH(2), depth: 0.16}});
    const col = opts.setbackY !== undefined && w.yb > opts.setbackY ? (opts.setbackCol ?? C.stone) : (opts.defaultCol ?? C.brick);
    return {bands: [[99, col]], rows};
  };
  return {isPlain, zoneForWall};
}
