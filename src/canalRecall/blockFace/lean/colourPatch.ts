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
 *    measurement's when lighter, up to the family's full box widened by `lightSlackL`; a darker reading (shade, a dull
 *    panorama: bellamy plots 3-9 drew near-black on the first try) stops at the inner box as before.
 *  - Exposure. A design is patched only on plots the strip reads well (not clipped, not crushed), as the stage verdict
 *    already reads the colour check.
 * Pure. A face whose colour check passes before any patch is untouched.
 */
import {labToRgb} from '../../look/brickTone.ts';
import {toHex} from '../wallColour.ts';
import {clampToFamily, FAMILY_BOX, labOfHex, type WallFamily} from './frontRead.ts';

export const COLOUR_PATCH = {ratio: [0.5, 2] as const, lightSlackL: 10} as const;
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };

/**
 * Per design, the strip-over-drawn ratio to scale its wall by: the median over its well-exposed plots (`wellExposed`, the
 * verdict's own exposure rule), when at least `readShare` of its measured plots are; otherwise 1 (left as authored: a
 * clipped or crushed strip reads exposure, not brick; mieris-14-22, 4 of 5 plots clipped 13-18 %, was lightened x2 to
 * salmon; bellamy-127-141 plots 3-5 at luma 36-62 were darkened x0.5 to near-black). A design with no measured plot
 * takes the median of the face's well-exposed plots, when the face itself reads; else 1. Clamped.
 */
export function designRatios(ratios: Record<string, number>, plots: readonly {pandId: string; design: string}[], wellExposed: (pandId: string) => boolean, readShare = 0.5, r = COLOUR_PATCH): Map<string, number> {
  const out = new Map<string, number>(), clamp = (x: number) => Math.max(r.ratio[0], Math.min(r.ratio[1], x));
  const measured = plots.filter(p => Number.isFinite(ratios[p.pandId])), read = measured.filter(p => wellExposed(p.pandId));
  const face = measured.length && read.length / measured.length >= readShare ? median(read.map(p => ratios[p.pandId])) : NaN;
  for (const d of new Set(plots.map(p => p.design))) {
    const own = measured.filter(p => p.design === d), ok = own.filter(p => wellExposed(p.pandId));
    const v = own.length ? (ok.length / own.length >= readShare ? median(ok.map(p => ratios[p.pandId])) : NaN) : face;
    out.set(d, Number.isFinite(v) ? +clamp(v).toFixed(3) : 1);
  }
  return out;
}

/** A patched brick kept in its family: hue and chroma in the family's inner box, lightness its own within the widened box. */
export function keepHueInFamily(hex: string, family: WallFamily | undefined, r = COLOUR_PATCH): string {
  if (!family || family === 'painted') return hex;
  const lab = labOfHex(hex), clamped = clampToFamily(lab, family), box = FAMILY_BOX[family];
  // Asymmetric: a lighter reading is the strip's (pale and sunlit brick, honthorst), a darker one is usually shade or a dull
  // panorama (bellamy-127-141 plots 3-9 at luma 35-44 drew #33190c, L* 12), so darkening stops at the inner box.
  const L = lab[0] < clamped[0] ? clamped[0] : Math.min(box.L[1] + r.lightSlackL, lab[0]);
  // The clamped colour's chroma and hue at the measured lightness.
  return toHex(labToRgb([L, clamped[1], clamped[2]]));
}
