/**
 * Lean faces, the colour patch on mixed strips (face round 9, 2026-12-02). Two measurement bugs drew pale and sunlit brick
 * too dark:
 *  - One face-wide ratio. bellamy-127-141's strip joins two panoramas: plots 1-2 bright (wall luma 108-165), plots 3-5 in
 *    deep shade (35-44). The face median (strip over drawn 0.385, clamped to 0.5) darkened every design, the pale plots
 *    with the shaded ones. Each design now takes the median ratio of its own plots (the face median where none read).
 *  - The family clamp undid the patch. After every patch `keepFamilies` put the brick back inside the front read's
 *    family box, inner part: red-brown L* 28-40. honthorst-42-50's strip reads its brick at L* 57-65 (#a9825e..#c1956d),
 *    the patch scaled it x1.84 and the clamp took it back to L* 40, so the ratio stayed 1.84 round after round. After a
 *    patch the family keeps the hue and chroma (the cast it guards against is a hue) and the lightness is the
 *    measurement's, bounded by the family's full box widened by `lightSlackL`.
 * Pure. A face whose colour check passes before any patch is untouched.
 */
import {labToRgb} from '../../look/brickTone.ts';
import {toHex} from '../wallColour.ts';
import {clampToFamily, FAMILY_BOX, labOfHex, type WallFamily} from './frontRead.ts';

export const COLOUR_PATCH = {ratio: [0.5, 2] as const, lightSlackL: 10} as const;
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };

/** Per design, the strip-over-drawn ratio to scale its wall by: the median of its plots' ratios, else the face's; clamped. */
export function designRatios(ratios: Record<string, number>, plots: readonly {pandId: string; design: string}[], faceMedian: number, r = COLOUR_PATCH): Map<string, number> {
  const out = new Map<string, number>(), clamp = (x: number) => Math.max(r.ratio[0], Math.min(r.ratio[1], x));
  for (const d of new Set(plots.map(p => p.design))) {
    const own = plots.filter(p => p.design === d && Number.isFinite(ratios[p.pandId])).map(p => ratios[p.pandId]);
    out.set(d, +clamp(own.length ? median(own) : faceMedian).toFixed(3));
  }
  return out;
}

/** A patched brick kept in its family: hue and chroma in the family's inner box, lightness its own within the widened box. */
export function keepHueInFamily(hex: string, family: WallFamily | undefined, r = COLOUR_PATCH): string {
  if (!family || family === 'painted') return hex;
  const lab = labOfHex(hex), clamped = clampToFamily(lab, family), box = FAMILY_BOX[family];
  const L = Math.max(box.L[0] - r.lightSlackL, Math.min(box.L[1] + r.lightSlackL, lab[0]));
  // The clamped colour's chroma and hue at the measured lightness.
  return toHex(labToRgb([L, clamped[1], clamped[2]]));
}
