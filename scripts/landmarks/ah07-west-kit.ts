import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR} from './modern-front-kit';
import {frontOf, wallInfo, type Front, type P2, type Seg, type Zone} from './hand-block-kit';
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
  orientFronts as baseOrientFronts,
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
  drawGableTrimAt,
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
  type Zone,
};

export const AH07_WEST_MATERIAL_OVERRIDES: Record<string, string> = {
  brick: '#68473c',
  red: '#7f4335',
  greyBrick: '#303338',
  stone: '#e4ded1',
  concrete: '#92969a',
  frame: '#efeae0',
  dark: '#1f2226',
  bronze: '#453126',
  ochre: '#98553e',
  slate: '#3f4247',
  copper: '#4e7d6c',
  gold: '#cfa24a',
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
    let best: (typeof entries)[0] | null = null;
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

/**
 * Ensure ground openings never straddle a low plinth band seam (which `hand-block-kit:cut` silently drops),
 * then normalize and orient each front via `baseOrientFronts`.
 */
export function orientFronts(fronts: Front[]): Front[] {
  const adjusted = fronts.map(F => ({
    ...F,
    segs: F.segs.map((seg): Seg => {
      if (seg.bands.length < 2) return seg;
      const top = seg.bands[0][0];
      if (top <= 0.35 || top > 1.45) return seg;
      const crossing = seg.wins.some(w => w.y[0] < top + 0.06 && w.y[1] > top - 0.06);
      if (!crossing) return seg;
      const hasRaisedStoopWins = seg.wins.some(w => w.y[0] >= 1.20 && w.y[0] < 3.00);
      if (hasRaisedStoopWins) {
        return {
          ...seg,
          wins: seg.wins.map(w =>
            w.y[0] < top + 0.06 && w.y[1] > top - 0.06
              ? {...w, y: [Number((top + 0.14).toFixed(2)), w.y[1]] as [number, number]}
              : w,
          ),
        };
      }
      return {
        ...seg,
        bands: [[0.34, seg.bands[0][1]], ...seg.bands.slice(1)],
        wins: seg.wins.map(w =>
          w.y[0] < 0.40 && w.y[1] > 0.30
            ? {...w, y: [0.40, w.y[1]] as [number, number]}
            : w,
        ),
      };
    }),
  }));
  return baseOrientFronts(adjusted);
}

/** Prepare either a multi-pand or single-pand shell safely for `buildHandBlock`. */
export function prepareDenTexShell(raw0: Partial<MultiPandSrc> & Pick<MultiPandSrc, 'surfaces' | 'nativeRing' | 'bagId'>, levelGround = true): MultiPandSrc {
  const full: MultiPandSrc = {
    nativeRings: raw0.nativeRings ?? [raw0.nativeRing],
    extraBagIds: raw0.extraBagIds ?? [],
    surfacePand: raw0.surfacePand ?? raw0.surfaces.map(() => 0),
    ...raw0,
  };
  return prepareEnsembleShell(full, levelGround);
}

/** Standard courtyard / unmeasured rear wall zoner for AH07 Den Texbuurt blocks. */
export function defaultDenTexZone(
  src: MultiPandSrc,
  opts: {extraPlain?: (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => boolean; defaultCol?: Col; setbackY?: number; setbackCol?: Col} = {},
) {
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (opts.extraPlain ? opts.extraPlain(w) : false);
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [3.95, 6.25], pitch: 2.75, w: 0.92, o: {...SASH(2), depth: 0.16}}];
    if (w.yb < 1.8 && w.yt > 3.8) rows.unshift({y: [1.05, 3.15], pitch: 2.75, w: 0.92, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 9.8) rows.push({y: [6.95, 9.05], pitch: 2.75, w: 0.88, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 12.6) rows.push({y: [9.85, 11.65], pitch: 2.75, w: 0.86, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 15.6) rows.push({y: [12.75, 14.35], pitch: 2.75, w: 0.84, o: {...SASH(2), depth: 0.16}});
    const col = opts.setbackY !== undefined && w.yb > opts.setbackY ? (opts.setbackCol ?? C.stone) : (opts.defaultCol ?? C.brick);
    return {bands: [[99, col]], rows};
  };
  return {isPlain, zoneForWall};
}

/** Draw small pitched roof dormers evenly across `[s0, s1]` above eaves height `y`. */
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
) {
  for (let i = 0; i < count; i++) {
    const s = s0 + ((i + 0.5) / count) * (s1 - s0);
    drawDormerAt(tools, F, s, y, w, h, 0.85, C.frame, C.flatRoof, fl(s) - 0.40);
  }
}

export const RG_STOOP: [number, number] = [1.35, 3.65];
export const RG_ST: [number, number] = [0.40, 2.85];
export const RG_DOOR: [number, number] = [0.20, 2.85];
