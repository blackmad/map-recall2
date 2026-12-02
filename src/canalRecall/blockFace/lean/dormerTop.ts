/**
 * Round 18 (beets-42-48): dormers stand no taller than the photo's roof top. The kit sizes a dormer from its storey or
 * mansard (fit.ts: 0.25 m under a mansard's face height, 1.1-1.6 m, plus a pediment's rise); on beets' 3 m top storey the
 * pediment dormers reached 15.17 m where the strip's roof top over the plots is 14.45 m and stood over their own roof
 * (dormers-on-roof). The settle reads the photo's top over each plot with drawn dormers (faceDefects photoTopM, at the
 * dormer share `solid`: a dormer row fills a fifth to a half of a plot's width, so the roof-over-sky gate's 0.5 reads the
 * roof under them) against the compile's drawn dormer top (compile perPand `dormers`), and writes the strip row of that
 * top as `continuity.photoTops` for each plot drawn more than `overM` over it; the kit then cuts the dormer down to it.
 * Pure apart from mutating the continuity it is given; returns receipts, as towerRise.ts does.
 */
import {photoTopM} from './faceDefects.ts';
import type {BlockFaceIntent} from '../intent.ts';

export const DORMER_TOP = {
  /** A drawn dormer top this far over the photo's top is settled (the roof-over-sky pass band is 0.45 m; dormers are read tighter). */
  overM: 0.1,
  /** Non-sky share of a strip row that counts as the roof top over a dormer row (photoTopM `solid`). */
  solid: 0.15,
} as const;

type Img = {rgb: ArrayLike<number>; width: number; height: number};

export function settleDormerTops(continuity: BlockFaceIntent['continuity'], strip: {img: Img; ppm: number; plots: {pandId: string; px: [number, number]}[]},
  perPand: {pand: string; dormers?: {topM: number}}[], r = DORMER_TOP): {pand: string; receipt: string}[] {
  const out: {pand: string; receipt: string}[] = [], tops: NonNullable<BlockFaceIntent['continuity']['photoTops']> = [];
  const H = strip.img.height;
  for (const p of strip.plots) {
    const pp = perPand.find(x => x.pand === p.pandId || p.pandId.endsWith(x.pand));
    if (!pp?.dormers) continue;
    const top = photoTopM(strip.img, p.px, strip.ppm, r.solid);
    if (top === null || !(pp.dormers.topM > top + r.overM)) continue;
    const row = Math.round(H - top * strip.ppm);
    tops.push({pand: p.pandId, row, evidence: `lean pipeline: the strip's roof top over the plot (photoTopM at a ${r.solid} roof share) ${top} m; dormers drawn to ${pp.dormers.topM} m`});
    out.push({pand: p.pandId, receipt: `dormer top ${pp.dormers.topM} m drawn over the photo's ${top} m roof top (+${(pp.dormers.topM - top).toFixed(2)}): capped at strip row ${row}`});
  }
  if (tops.length) continuity.photoTops = [...(continuity.photoTops ?? []).filter(t => !tops.some(x => x.pand === t.pand)), ...tops];
  return out;
}
