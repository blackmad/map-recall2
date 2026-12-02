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
 *  - Chroma. The patch moves lightness only (`scaleLightness`); scaling linear RGB raised the chroma with it (salmon).
 *  - Cast. The per-plot wall patch reads the photo wall white-balanced on the strip's own white paint (`whiteGains`), and
 *    a colour-patched design takes its chroma from that balanced wall (`designChroma`). The kits' and buurten' measured
 *    colours stay unbalanced (stripWhiteBalance.ts); this is the lean face's patch against its own strip only.
 * Pure. A face whose colour check passes before any patch is untouched.
 */
import {labToRgb, rgbToLab} from '../../look/brickTone.ts';
import {toHex} from '../wallColour.ts';
import {clampToFamily, FAMILY_BOX, labOfHex, type WallFamily} from './frontRead.ts';

/** `ratio`: the patch's range. `trust` (round 11): a reading at or near the range's ends (within ~10 %) is the panorama's
 *  exposure, not the brick (vermeer-16-28 d3 read x1.998 and drew pink), so the design keeps its authored colour. */
export const COLOUR_PATCH = {ratio: [0.5, 2] as const, trust: [0.55, 1.8] as const, lightSlackL: 10} as const;
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };

/**
 * Per design, the strip-over-drawn ratio to scale its wall by: the median over its well-exposed plots (`wellExposed`, the
 * verdict's own exposure rule), when at least `readShare` of its measured plots are; otherwise 1 (left as authored: a
 * clipped or crushed strip reads exposure, not brick; mieris-14-22, 4 of 5 plots clipped 13-18 %, was lightened x2 to
 * salmon; bellamy-127-141 plots 3-5 at luma 36-62 were darkened x0.5 to near-black). A design with no measured plot
 * takes the median of the face's well-exposed plots, when the face itself reads; else 1.
 * A ratio at or beyond the clamp (round 11: outside `trust`) is 1 too, reported through `onClamped`: a strip that reads a wall twice or half as
 * light as a plausible authored brick is reading the panorama, not the brick (vermeer-16-28 d2/d3 x2.0 on a washed-out
 * strip drew pink; obrecht-12-20 d1/d2 0.5 twice left the face held on colour and the brick no closer).
 */
export function designRatios(ratios: Record<string, number>, plots: readonly {pandId: string; design: string}[], wellExposed: (pandId: string) => boolean, readShare = 0.5, r = COLOUR_PATCH, onClamped?: (design: string, ratio: number) => void): Map<string, number> {
  const out = new Map<string, number>(), clamp = (x: number) => (x < r.trust[0] || x > r.trust[1] ? NaN : x);
  const measured = plots.filter(p => Number.isFinite(ratios[p.pandId])), read = measured.filter(p => wellExposed(p.pandId));
  const face = measured.length && read.length / measured.length >= readShare ? median(read.map(p => ratios[p.pandId])) : NaN;
  for (const d of new Set(plots.map(p => p.design))) {
    const own = measured.filter(p => p.design === d), ok = own.filter(p => wellExposed(p.pandId));
    const v = own.length ? (ok.length / own.length >= readShare ? median(ok.map(p => ratios[p.pandId])) : NaN) : face;
    const c = Number.isFinite(v) ? clamp(v) : NaN;
    if (Number.isFinite(v) && !Number.isFinite(c)) onClamped?.(d, +v.toFixed(3));
    out.set(d, Number.isFinite(c) ? +c.toFixed(3) : 1);
  }
  return out;
}

/**
 * The colour patch's scale (round 10): the wall's luminance times the strip-over-drawn ratio, a* and b* kept. Scaling the
 * linear RGB (`scaleWall`) keeps chromaticity, so Lab chroma rose with the lightness: honthorst-42-50 d3 went #765343
 * (L* 39, C 19.6) to #a46f57 (L* 52, C 28.4) at x1.77 and read salmon, while its strip wall, cast-corrected on the
 * strip's white paint, is C ~16 at hue ~50. Lighter brick in the photo is the same brick lit, not a more saturated one.
 */
export function scaleLightness(hex: string, ratio: number): string {
  const [L, a, b] = labOfHex(hex);
  const fInv = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const Y = fInv((L + 16) / 116) * ratio, L2 = Math.max(0, Math.min(100, 116 * f(Math.min(1, Y)) - 16));
  return toHex(labToRgb([L2, a, b]));
}

export const WHITE_BALANCE = {L: [70, 97] as const, maxC: 22, rowsM: [3, 12] as const, minPixels: 500, gain: [0.7, 1.45] as const};
const toLin = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const toSrgb = (l: number) => { const v = l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055; return Math.max(0, Math.min(255, v * 255)); };

/**
 * The strip's colour cast, read on its white paint (window frames, cornices, bands: pale, near-neutral pixels on the
 * facade between `rowsM` above the ground): per-channel linear gains that make that paint neutral at the same luminance.
 * Round 10: the panoramas are warm (honthorst-42-50 white paint b* +10..+15, maes-113-121 +4..+7), and the per-plot wall
 * patch carried the cast into the brick. [1, 1, 1] where too few pixels read. Pure.
 */
export function whiteGains(raw: {rgb: Uint8Array; width: number; height: number}, ppm: number, c = WHITE_BALANCE): [number, number, number] {
  const sum = [0, 0, 0]; let n = 0;
  const y0 = Math.max(0, Math.round(raw.height - c.rowsM[1] * ppm)), y1 = Math.min(raw.height, Math.round(raw.height - c.rowsM[0] * ppm));
  for (let y = y0; y < y1; y++) for (let x = 0; x < raw.width; x += 2) {
    const i = (y * raw.width + x) * 3, p = [raw.rgb[i], raw.rgb[i + 1], raw.rgb[i + 2]], lab = rgbToLab(p);
    if (lab[0] < c.L[0] || lab[0] > c.L[1] || Math.hypot(lab[1], lab[2]) > c.maxC) continue;
    n++; for (let k = 0; k < 3; k++) sum[k] += toLin(p[k]);
  }
  if (n < c.minPixels) return [1, 1, 1];
  const m = sum.map(v => v / n), Y = 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2];
  return m.map(v => Math.max(c.gain[0], Math.min(c.gain[1], Y / v))) as [number, number, number];
}
/** An sRGB colour with the gains applied in linear light. */
export function balance(rgb: readonly number[], g: readonly number[]): number[] { return rgb.map((v, k) => Math.round(toSrgb(toLin(v) * g[k]))); }

/**
 * Per design, the chroma its patched wall takes: the median Lab chroma of its well-exposed plots' photo walls
 * (facade-compare, the same pixels the render is read on), white-balanced on the strip's white paint. The viewer reads
 * the brick against the white frames beside it: honthorst-42-50's strip walls read C 26-28 raw and 19-20 balanced, and
 * the drawn C 27 at the patched lightness read salmon. Designs with none read are absent (they keep their own chroma).
 */
export function designChroma(walls: readonly ({photo: number[]} | null)[], plots: readonly {pandId: string; design: string}[], wellExposed: (pandId: string) => boolean, gains: readonly number[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const d of new Set(plots.map(p => p.design))) {
    const cs = plots.flatMap((p, i) => p.design === d && walls[i] && wellExposed(p.pandId) ? [rgbToLab(balance(walls[i]!.photo, gains))] : []).map(l => Math.hypot(l[1], l[2]));
    if (cs.length) out.set(d, +median(cs).toFixed(2));
  }
  return out;
}

/**
 * Per design, the hue (degrees) of its well-exposed plots' balanced photo walls: the direction of their mean a*, b*. Round
 * 12: a design drawn near-neutral has no hue of its own, and raising its chroma to the photo's along its noise hue drew
 * wenslauer-1-35's dark brown brick teal (#505151, hue ~195, C 0.5, raised to C 9: #334c48). Absent where none read or the
 * photo walls are themselves near-neutral.
 */
export function designHue(walls: readonly ({photo: number[]} | null)[], plots: readonly {pandId: string; design: string}[], wellExposed: (pandId: string) => boolean, gains: readonly number[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const d of new Set(plots.map(p => p.design))) {
    const labs = plots.flatMap((p, i) => p.design === d && walls[i] && wellExposed(p.pandId) ? [rgbToLab(balance(walls[i]!.photo, gains))] : []);
    if (!labs.length) continue;
    const a = labs.reduce((s, l) => s + l[1], 0) / labs.length, b = labs.reduce((s, l) => s + l[2], 0) / labs.length;
    if (Math.hypot(a, b) >= NEUTRAL_C) out.set(d, +(((Math.atan2(b, a) * 180 / Math.PI) + 360) % 360).toFixed(1));
  }
  return out;
}
/** Below this Lab chroma a colour's hue angle is noise. */
export const NEUTRAL_C = 2;

/**
 * A patched brick kept in its family: hue in the family's inner box, lightness its own (lighter: up to the box plus
 * `lightSlackL`; darker: no lower than the inner box), chroma the design's measured balanced chroma when given (inside
 * the family's full box), else the inner box's. A near-neutral drawn colour (chroma under `NEUTRAL_C`) has no hue to keep:
 * it takes the photo's `hue` (designHue) when given, else its chroma is not raised (round 12, wenslauer-1-35 drew teal).
 */
export function keepHueInFamily(hex: string, family: WallFamily | undefined, chroma?: number, r = COLOUR_PATCH, hue?: number): string {
  if (!family || family === 'painted') return hex;
  const lab = labOfHex(hex), clamped = clampToFamily(lab, family), box = FAMILY_BOX[family];
  // Asymmetric: a lighter reading is the strip's (pale and sunlit brick, honthorst), a darker one is usually shade or a dull
  // panorama (bellamy-127-141 plots 3-9 at luma 35-44 drew #33190c, L* 12), so darkening stops at the inner box.
  const L = lab[0] < clamped[0] ? clamped[0] : Math.min(box.L[1] + r.lightSlackL, lab[0]);
  const C0 = Math.hypot(clamped[1], clamped[2]), C = chroma === undefined ? C0 : Math.max(box.C[0], Math.min(box.C[1], chroma));
  if (Math.hypot(lab[1], lab[2]) < NEUTRAL_C && C > C0) {
    if (hue === undefined) return toHex(labToRgb([L, lab[1], lab[2]]));
    const at = clampToFamily([50, Math.cos(hue * Math.PI / 180) * 10, Math.sin(hue * Math.PI / 180) * 10], family), h = Math.atan2(at[2], at[1]);
    return toHex(labToRgb([L, C * Math.cos(h), C * Math.sin(h)]));
  }
  const k = C0 > 1e-6 ? C / C0 : 0;
  return toHex(labToRgb([L, clamped[1] * k, clamped[2] * k]));
}
