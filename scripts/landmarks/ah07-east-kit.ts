import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR, OpenOpts} from './modern-front-kit';
import {type Front, type P2, type Seg, type Zone} from './hand-block-kit';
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
  frontOutFn,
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
  frontOutFn,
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
  type BayOpts,
  type Front,
  type MultiPandSrc,
};

export const AH07_EAST_MATERIAL_OVERRIDES: Record<string, string> = {
  brick: '#68473c',
  red: '#7d4436',
  greyBrick: '#313439',
  stone: '#e3ddd0',
  concrete: '#95999c',
  frame: '#efeae0',
  dark: '#1f2226',
  bronze: '#453126',
  ochre: '#98553e',
  slate: '#3f4247',
  copper: '#4e7d6c',
  gold: '#cfa24a',
};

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
    if (w.yt > 12.6) rows.push({y: [9.85, 11.65], pitch: 2.75, w: 0.85, o: {...SASH(2), depth: 0.16}});
    const col = opts.setbackY !== undefined && w.yb > opts.setbackY ? (opts.setbackCol ?? C.stone) : (opts.defaultCol ?? C.brick);
    return {bands: [[99, col]], rows};
  };
  return {isPlain, zoneForWall};
}

/** Draw a ground-floor rusticated souterrain + bay window bow (`pui`/`erker`) on a Den Texbuurt house. */
export function drawGroundBayAt(
  tools: BuildingTools,
  F: FR,
  s: number,
  y0: number,
  y1: number,
  w: number,
  d = 0.55,
  col: Col = C.stone,
  off = 0,
) {
  slab(tools, F.f, s, y0, w, 0.24, d, C.plinth, off - 0.08);
  slab(tools, F.f, s, y0 + 0.24, w, y1 - y0 - 0.54, d * 0.88, col, off - 0.08);
  slab(tools, F.f, s, y1 - 0.30, w + 0.14, 0.30, d + 0.06, col, off - 0.08);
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

function inRing2D(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** Resolve the wall colour of an unmeasured wall from its owning pand index in `colByPand`. */
export function pandColAt(src: MultiPandSrc, w: {cx: number; cz: number; n: P2}, colByPand: readonly Col[], fallback: Col = C.brick): Col {
  const px = w.cx - w.n[0] * 0.35;
  const pz = w.cz - w.n[1] * 0.35;
  for (let i = 0; i < src.nativeRings.length; i++) {
    if (inRing2D(src.nativeRings[i], px, pz)) return colByPand[i] ?? fallback;
  }
  return fallback;
}
