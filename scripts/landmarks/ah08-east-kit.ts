import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {type Front, type P2, type Zone, frontOf, wallInfo} from './hand-block-kit';
import {
  bayRow,
  C,
  canalBays,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGablePeakAt,
  drawGableTrimAt,
  drawGroundBayAt,
  drawJulietRailAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  drawTurretAt,
  houseSeg,
  isBlockedAlongWall,
  isBlockedOrNarrowWall,
  norm2,
  orientFronts as baseKitOrientFronts,
  prepareWeteringShell,
  R1,
  R2,
  R3,
  R4,
  R5,
  RG,
  RG_DOOR,
  RG_ST,
  RG_STOOP,
  RIBBON,
  safeBayRow,
  SASH,
  SHOP,
  shopBay,
  shopSeg,
  type BayOpts,
  type MultiPandSrc,
} from './ah03-sw-kit';

export {
  bayRow,
  C,
  canalBays,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGablePeakAt,
  drawGableTrimAt,
  drawGroundBayAt,
  drawJulietRailAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  drawTurretAt,
  houseSeg,
  isBlockedAlongWall,
  isBlockedOrNarrowWall,
  norm2,
  prepareWeteringShell,
  R1,
  R2,
  R3,
  R4,
  R5,
  RG,
  RG_DOOR,
  RG_ST,
  RG_STOOP,
  RIBBON,
  safeBayRow,
  SASH,
  SHOP,
  shopBay,
  shopSeg,
  type BayOpts,
  type Front,
  type MultiPandSrc,
};

export const AH08_EAST_MATERIAL_OVERRIDES: Record<string, string> = {
  brick: '#6c493d',
  red: '#854535',
  greyBrick: '#31343a',
  stone: '#e4ded0',
  concrete: '#919599',
  frame: '#efeae0',
  dark: '#1f2226',
  bronze: '#443025',
  ochre: '#98553d',
  slate: '#3e4248',
  copper: '#4e7d6c',
  gold: '#cfa24a',
};

/**
 * Exact per-s plane offset relative to hand-block-kit's F.extra average plane,
 * matching `buildHandBlock`'s wall filter (`rect` or `stepTop`, `len > 0.3`, `yb < setbackAbove`).
 */
export function frontOutFn(src: MultiPandSrc, F: Front, setbackAbove = 99): (s: number) => number {
  const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]) || 1;
  const entries: {s0: number; s1: number; d: number; area: number; yb: number}[] = [];
  let sum = 0;
  let area = 0;
  src.surfaces.forEach((sf, i) => {
    if (sf.type !== 'WallSurface') return;
    const raw = wallInfo(src as never, sf as never, i);
    if (!raw) return;
    const w = raw.stepTop !== undefined ? {...raw, yt: raw.stepTop, rect: true} : raw;
    if (!w.rect || w.len <= 0.3 || w.yb >= setbackAbove) return;
    const hit = frontOf([F], w);
    if (!hit) return;
    const d = (w.cx - F.a[0]) * F.n[0] + (w.cz - F.a[1]) * F.n[1];
    const a = w.len * (w.yt - w.yb);
    sum += d * a;
    area += a;
    entries.push({s0: hit.s0, s1: hit.s0 + w.len, d, area: a, yb: w.yb});
  });
  const avg = area > 0 ? sum / area : 0;
  const lowEntries = entries.filter(e => e.yb < 1.5);
  const use = lowEntries.length ? lowEntries : entries;
  return (s: number) => {
    let best: (typeof entries)[0] | null = null;
    let bestDist = Infinity;
    for (const e of use) {
      const dist = s < e.s0 ? e.s0 - s : s > e.s1 ? s - e.s1 : 0;
      if (dist < bestDist) {
        bestDist = dist;
        best = e;
      }
    }
    return best ? best.d - avg : 0;
  };
}

/** Prepare a multi-pand or single-pand shell for Frederikspleinbuurt (AH08 East). */
export function prepareFrederikspleinShell(
  raw0: Partial<MultiPandSrc> & Pick<MultiPandSrc, 'surfaces' | 'nativeRing' | 'bagId'>,
  levelGround = true,
): MultiPandSrc {
  return prepareWeteringShell(raw0, levelGround);
}

/** Standard courtyard / unmeasured rear wall zoner for AH08 East Frederikspleinbuurt blocks. */
export function defaultFrederikspleinZone(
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
    const rows: Zone['rows'] = [];
    if (w.yb < 0.85 && w.yt > 3.45) rows.push({y: [1.05, 3.15], pitch: 2.75, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yb < 3.75 && w.yt > 6.55) rows.push({y: [3.95, 6.25], pitch: 2.75, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yb < 6.75 && w.yt > 9.35) rows.push({y: [6.95, 9.05], pitch: 2.75, w: 0.90, o: {...SASH(2), depth: 0.16}});
    if (w.yb < 9.65 && w.yt > 11.95) rows.push({y: [9.85, 11.65], pitch: 2.75, w: 0.88, o: {...SASH(2), depth: 0.16}});
    if (w.yb < 12.55 && w.yt > 14.85) rows.push({y: [12.75, 14.55], pitch: 2.75, w: 0.86, o: {...SASH(2), depth: 0.16}});
    if (!rows.length) return null;
    const col = opts.setbackY !== undefined && w.yb > opts.setbackY ? (opts.setbackCol ?? C.stone) : (opts.defaultCol ?? C.brick);
    return {bands: [[99, col]], rows};
  };
  return {isPlain, zoneForWall};
}

/**
 * Wrap orientFronts so that if any door/window had `y[0]` cropped up past a plinth seam,
 * horizontal `bars` in `OpenOpts` are clipped below the cropped opening height (preventing buried bars).
 */
export function orientFronts(fronts: Front[]): Front[] {
  const pre = baseKitOrientFronts(fronts);
  return pre.map(F => ({
    ...F,
    segs: F.segs.map(seg => ({
      ...seg,
      wins: seg.wins.map(w => {
        const h = w.y[1] - w.y[0];
        if (!w.o.bars?.length) return w;
        const bars = w.o.bars.filter(b => b > 0.12 && b < h - 0.14);
        return bars.length === w.o.bars.length ? w : {...w, o: {...w.o, bars}};
      }),
    })),
  }));
}

/** Draw small pitched roof dormers evenly across `[s0, s1]` in stone (not opening material `frame`). */
export function drawDormerRowAt(
  tools: BuildingTools,
  F: FR,
  s0: number,
  s1: number,
  count: number,
  y: number,
  fl: (s: number) => number,
  w = 1.25,
  h = 1.25,
  col: Col = C.stone,
) {
  for (let i = 0; i < count; i++) {
    const s = s0 + ((i + 0.5) / count) * (s1 - s0);
    drawDormerAt(tools, F, s, y, w, h, 0.85, col, C.flatRoof, fl(s) - 0.40);
  }
}

/** Classical sandstone window lintel hoods / keystones over evenly spaced bays in [s0, s1]. */
export function drawWindowHoodsAt(
  tools: BuildingTools,
  F: FR,
  s0: number,
  s1: number,
  n: number,
  y: number,
  w = 1.25,
  col: Col = C.stone,
  fl: (s: number) => number = () => 0,
) {
  const step = (s1 - s0) / n;
  for (let k = 0; k < n; k++) {
    const s = s0 + (k + 0.5) * step;
    slab(tools, F.f, s, y, w, 0.22, 0.18, col, fl(s) - 0.04);
  }
}

/** Roofline sandstone balustrade / parapet with piers across [s0, s1]. */
export function drawBalustradeAt(
  tools: BuildingTools,
  F: FR,
  s0: number,
  s1: number,
  y: number,
  piers = 4,
  col: Col = C.stone,
  off = 0,
) {
  const len = s1 - s0;
  const sc = (s0 + s1) / 2;
  slab(tools, F.f, sc, y, len, 0.16, 0.26, col, off - 0.04);
  slab(tools, F.f, sc, y + 0.54, len, 0.14, 0.24, col, off - 0.04);
  for (let k = 0; k <= piers; k++) {
    const s = s0 + (k / Math.max(1, piers)) * len;
    slab(tools, F.f, s, y + 0.16, 0.34, 0.52, 0.28, col, off - 0.04);
  }
}
