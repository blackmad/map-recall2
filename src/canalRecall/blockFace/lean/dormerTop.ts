/**
 * Round 18 (beets-42-48): dormers stand no taller than the photo's roof top. The kit sizes a dormer from its storey or
 * mansard (fit.ts: 0.25 m under a mansard's face height, 1.1-1.6 m, plus a pediment's rise); on beets' 3 m top storey the
 * pediment dormers reached 15.17 m where the strip's roof top over the plots is 14.45 m and stood over their own roof
 * (dormers-on-roof). The settle reads the photo's top over each plot with drawn dormers (faceDefects photoTopM, at the
 * dormer share `solid`: a dormer row fills a fifth to a half of a plot's width, so the roof-over-sky gate's 0.5 reads the
 * roof under them) against the compile's drawn dormer top (compile perPand `dormers`), and writes the strip row of that
 * top as `continuity.photoTops` for each plot drawn more than `overM` over it; the kit then cuts the dormer down to it.
 * Round 19 (maes-113-121, hals-5-19): a white or cream dormer against a blown white sky reads as sky (skyShare counts
 * luma over 235 as sky), so the photo's "top" there is the roof under it and the cap squashed real dormers to 0.6 m
 * slits. Before writing a cap the band between the read top and the drawn dormer top is scanned for edges (a row whose
 * share of strong horizontal luma steps reaches `edgeShare`): an outline, a pane, a pediment or a branch there means
 * something stands in it, and the plot is left uncapped (returned with `unread`, not written).
 * Pure apart from mutating the continuity it is given; returns receipts, as towerRise.ts does.
 */
import {photoTopM} from './faceDefects.ts';
import type {BlockFaceIntent} from '../intent.ts';

export const DORMER_TOP = {
  /** A drawn dormer top this far over the photo's top is settled (the roof-over-sky pass band is 0.45 m; dormers are read tighter). */
  overM: 0.1,
  /** Non-sky share of a strip row that counts as the roof top over a dormer row (photoTopM `solid`). */
  solid: 0.15,
  /** Share of a 0.1 m row's pixels with a luma step over `edgeLuma` to the next pixel that counts as something standing there. */
  edgeShare: 0.005, edgeLuma: 15,
  /** Off-white share over the strip's clear band that counts as a pale dormer against a blown sky. */
  offWhite: 0.05,
} as const;

type Img = {rgb: ArrayLike<number>; width: number; height: number};

export function settleDormerTops(continuity: BlockFaceIntent['continuity'], strip: {img: Img; ppm: number; plots: {pandId: string; px: [number, number]}[]},
  perPand: {pand: string; dormers?: {topM: number}}[], r = DORMER_TOP): {pand: string; receipt: string; unread?: true}[] {
  const out: {pand: string; receipt: string; unread?: true}[] = [], tops: NonNullable<BlockFaceIntent['continuity']['photoTops']> = [];
  const H = strip.img.height;
  for (const p of strip.plots) {
    const pp = perPand.find(x => x.pand === p.pandId || p.pandId.endsWith(x.pand));
    if (!pp?.dormers) continue;
    const top = photoTopM(strip.img, p.px, strip.ppm, r.solid);
    if (top === null || !(pp.dormers.topM > top + r.overM)) continue;
    const edges = edgeRow(strip.img, p.px, Math.round(H - (pp.dormers.topM - 0.1) * strip.ppm), Math.round(H - (top + 0.2) * strip.ppm), strip.ppm, r);
    if (edges !== null) { out.push({pand: p.pandId, unread: true, receipt: `dormer top ${pp.dormers.topM} m over the photo's ${top} m, but something stands at ${edges} m in the strip (a pale dormer against a white sky reads as sky): not capped`}); continue; }
    const row = Math.round(H - top * strip.ppm);
    tops.push({pand: p.pandId, row, evidence: `lean pipeline: the strip's roof top over the plot (photoTopM at a ${r.solid} roof share) ${top} m; dormers drawn to ${pp.dormers.topM} m`});
    out.push({pand: p.pandId, receipt: `dormer top ${pp.dormers.topM} m drawn over the photo's ${top} m roof top (+${(pp.dormers.topM - top).toFixed(2)}): capped at strip row ${row}`});
  }
  if (tops.length) continuity.photoTops = [...(continuity.photoTops ?? []).filter(t => !tops.some(x => x.pand === t.pand)), ...tops];
  return out;
}

/**
 * The height (m) of the highest 0.1 m row in strip rows y0..y1 over the plot's middle 80 % where something stands: edge
 * content (a row share of luma steps over `edgeLuma`), or off-white pixels (light but not blown sky: luma 200-246, or
 * cream, R over B by 12) above the strip's own clear band's share by `offWhite`. Null when every row reads as sky.
 */
function edgeRow(img: Img, px: [number, number], y0: number, y1: number, ppm: number, r: {edgeShare: number; edgeLuma: number; offWhite: number}): number | null {
  const w = px[1] - px[0], x0 = Math.max(0, Math.round(px[0] + 0.1 * w)), x1 = Math.min(img.width - 1, Math.round(px[1] - 0.1 * w)), step = Math.max(1, Math.round(0.1 * ppm));
  const at = (x: number, y: number) => { const i = (y * img.width + x) * 3; return [img.rgb[i], img.rgb[i + 1], img.rgb[i + 2]] as const; };
  const luma = (x: number, y: number) => { const [R, G, B] = at(x, y); return 0.2126 * R + 0.7152 * G + 0.0722 * B; };
  const off = (x: number, y: number) => { const [R, G, B] = at(x, y), l = 0.2126 * R + 0.7152 * G + 0.0722 * B; return l > 200 && (l < 246 || R > B + 12); };
  const share = (ya: number, yb: number, f: (x: number, y: number) => boolean) => { let hit = 0, n = 0; for (let y = ya; y < yb; y++) for (let x = x0; x < x1; x++) { n++; if (f(x, y)) hit++; } return n ? hit / n : 0; };
  const base = share(0, Math.min(img.height, Math.round(0.5 * ppm)), off);
  for (let y = Math.max(0, y0); y + step - 1 <= Math.min(img.height - 1, y1); y += step) {
    if (share(y, y + step, (x, yy) => Math.abs(luma(x, yy) - luma(x + 1, yy)) > r.edgeLuma) >= r.edgeShare || share(y, y + step, off) >= base + r.offWhite) return +((img.height - y) / ppm).toFixed(2);
  }
  return null;
}
