import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR} from './modern-front-kit';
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
  drawJulietRailAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawStepGableAt,
  drawStoopAt,
  drawTurretAt,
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
  type BayOpts,
  type MultiPandSrc,
} from './af08-north-kit';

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
  drawJulietRailAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawStepGableAt,
  drawStoopAt,
  drawTurretAt,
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
  type BayOpts,
  type MultiPandSrc,
};

export const AH03_NE_MATERIAL_OVERRIDES: Record<string, string> = {
  brick: '#654c44',
  red: '#7c4434',
  greyBrick: '#2e3033',
  stone: '#e5dfd2',
  concrete: '#8e9296',
  frame: '#efeae0',
  dark: '#202327',
  bronze: '#3e2c23',
  ochre: '#8e4a38',
  slate: '#414448',
  copper: '#4e7d6c',
  gold: '#d4a64a',
};

/** Standard courtyard / unmeasured rear & alley wall zoner for AH03 NE Weteringbuurt blocks. */
export function defaultWeteringZone(
  src: MultiPandSrc,
  opts: {extraPlain?: (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => boolean; defaultCol?: Col; setbackY?: number; setbackCol?: Col} = {},
) {
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (opts.extraPlain ? opts.extraPlain(w) : false);
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [3.95, 6.25], pitch: 2.75, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yb < 1.8 && w.yt > 3.8) rows.unshift({y: [1.05, 3.15], pitch: 2.75, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 9.8) rows.push({y: [6.95, 9.05], pitch: 2.75, w: 0.90, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 12.6) rows.push({y: [9.85, 11.65], pitch: 2.75, w: 0.88, o: {...SASH(2), depth: 0.16}});
    const col = opts.setbackY !== undefined && w.yb > opts.setbackY ? (opts.setbackCol ?? C.stone) : (opts.defaultCol ?? C.brick);
    return {bands: [[99, col]], rows};
  };
  return {isPlain, zoneForWall};
}

/**
 * Exact per-s plane offset relative to hand-block-kit's F.extra average plane (`p.sum / p.area`),
 * matching `buildHandBlock`'s exact wall filter (`rect` or `stepTop`, `len > 0.3`, `yb < setbackAbove`).
 * Prevents the ~5-8 cm mismatch that happens when setback walls shift F.extra's average plane.
 */
export function frontOutFn(src: MultiPandSrc, F: Front, setbackAbove = 99): (s: number) => number {
  const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]) || 1;
  const u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
  const entries: {s0: number; s1: number; d: number; area: number; yb: number}[] = [];
  let sum = 0, area = 0;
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
      if (dist < bestDist) { bestDist = dist; best = e; }
    }
    return best ? best.d - avg : 0;
  };
}

/** Neck/bell gable sandstone cheek scrolls, crest pediment, shutter & hoist beam at offset `off` (shutter stands 2 cm clear of wall). */
export function drawGableTrimAt(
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
  slab(tools, F.f, sg - wg * 0.42, yb, 0.46, Math.max(0.4, (yp - yb) * 0.55), 0.28, col, off - 0.06);
  slab(tools, F.f, sg + wg * 0.42, yb, 0.46, Math.max(0.4, (yp - yb) * 0.55), 0.28, col, off - 0.06);
  slab(tools, F.f, sg, yp - 0.50, Math.min(wg * 0.72, 1.55), 0.52, 0.28, col, off - 0.06);
  if (withShutter) {
    slab(tools, F.f, sg, yb + 0.55, 0.85, Math.min(1.25, Math.max(0.65, yp - yb - 1.2)), 0.16, C.charcoal, off + 0.02);
  }
  slab(tools, F.f, sg, yp + 0.05, 0.16, 0.16, 0.95, C.walnut, off - 0.06);
}

/** Horizontal sandstone speklagen courses across [s0, s1] with deep embed (-10 cm..+20 cm) to clear tilted wall planes. */
export function drawSpeklagenAt(tools: BuildingTools, F: FR, s0: number, s1: number, ys: number[], col: Col = C.stone, off = 0) {
  const w = Math.max(0.4, s1 - s0 - 0.12);
  const sc = (s0 + s1) / 2;
  for (const y of ys) {
    slab(tools, F.f, sc, y, w, 0.18, 0.30, col, off - 0.10);
  }
}

/** Pedimented weaver-cottage roof dormer (`hijskappel` / `dakkapel`) on pitched pantile roofs. */
export function drawWeaverDormerAt(
  tools: BuildingTools,
  F: FR,
  s: number,
  y: number,
  w = 1.45,
  h = 1.55,
  col: Col = C.stone,
  off = -0.35,
) {
  drawDormerAt(tools, F, s, y, w, h, 0.95, col, C.flatRoof, off);
  slab(tools, F.f, s, y + h + 0.16, w * 0.70, 0.34, 0.24, col, off - 0.12);
  slab(tools, F.f, s, y + h + 0.30, 0.14, 0.14, 0.85, C.walnut, off - 0.08);
}
