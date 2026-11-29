/**
 * Lean faces round 4, kit gap 1 (white amount): how much white a front shows is decided by code where the strip can say
 * it, not by the author's hex. The blind rubric on ruysch-307-393 (round 3) failed white on 11 of 11 plots, every one for
 * a bright cream cornice band drawn where the photo has a dull grey-brown cornice: the author wrote `palette.cornice`
 * #cfc8b8 (brighter than the strip's own white frames, #9fa1a2), and the kit draws the cornice in that paint.
 *
 * The rule: the strip's cornice band is measured on the plot (median under the cornice line, blown sky dropped). A band
 * as light as the white frames (>= `WHITE.whiteShare` of their luma) is white: the cornice keeps the frame paint. A
 * darker band is drawn at its measured tone carried to the drawn white (x frame / whitePoint, per channel): what is
 * grey against the photo's white stays grey against the drawn white. Pure; the pixels come from the caller.
 */

export const WHITE = {
  /** Cornice band under the cornice line, metres below it: the moulding (the frieze under it is wall, not paint). */
  bandM: [0.08, 0.5] as const,
  /** Columns: the middle share of the plot (party-wall pipes and neighbours' cornice ends dropped). */
  middle: 0.7,
  /** Blown pixels (sky over a cornice line read a little high) are not cornice. */
  blownLuma: 235,
  /** A band this share of the white frames' luma or lighter is a white cornice. */
  whiteShare: 0.8,
  /** Fewer readable pixels than this: no reading. */
  minPixels: 40,
} as const;

const hexToRgb = (h: string): [number, number, number] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const toHex = (c: number[]) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const lumaOf = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };

/** The strip's cornice band on one plot: median sRGB under the cornice line, or null when too little reads. */
export function measureCorniceBand(a: {rgb: Uint8Array; width: number; height: number; x0: number; x1: number; pixelsPerMetre: number; eavesM: number}): {hex: string; pixels: number} | null {
  const w = a.x1 - a.x0, cx0 = Math.round(a.x0 + w * (1 - WHITE.middle) / 2), cx1 = Math.round(a.x1 - w * (1 - WHITE.middle) / 2);
  const yTop = Math.max(0, Math.round(a.height - (a.eavesM - WHITE.bandM[0]) * a.pixelsPerMetre)), yBot = Math.min(a.height, Math.round(a.height - (a.eavesM - WHITE.bandM[1]) * a.pixelsPerMetre));
  const r: number[] = [], g: number[] = [], b: number[] = [];
  for (let y = yTop; y < yBot; y++) for (let x = Math.max(0, cx0); x < Math.min(a.width, cx1); x++) {
    const k = (y * a.width + x) * 3, px = [a.rgb[k], a.rgb[k + 1], a.rgb[k + 2]];
    if (lumaOf(px) >= WHITE.blownLuma) continue;
    r.push(px[0]); g.push(px[1]); b.push(px[2]);
  }
  return r.length >= WHITE.minPixels ? {hex: toHex([median(r), median(g), median(b)]), pixels: r.length} : null;
}

export interface CorniceTone { cornice: string; white: boolean; why: string }

/**
 * The cornice paint a design draws, from its plots' measured bands (median), the strip white point (the white frames
 * as photographed) and the drawn frame paint. Null when there is no band reading or no white point (the author's paint stays).
 */
export function corniceTone(bands: string[], whitePoint: string | undefined, frame: string | undefined): CorniceTone | null {
  if (!bands.length || !whitePoint || !frame || !/^#[0-9a-f]{6}$/i.test(frame)) return null;
  const band = toHex([0, 1, 2].map(c => median(bands.map(h => hexToRgb(h)[c])))), wp = hexToRgb(whitePoint), fr = hexToRgb(frame);
  const share = lumaOf(hexToRgb(band)) / Math.max(1, lumaOf(wp));
  if (share >= WHITE.whiteShare) return {cornice: frame, white: true, why: `cornice band ${band} is ${share.toFixed(2)} of the white frames ${whitePoint}: white, drawn in the frame paint`};
  // Carried to the drawn white per channel, never lighter than the frame paint.
  const drawn = toHex(hexToRgb(band).map((v, c) => Math.min(fr[c], v * fr[c] / Math.max(1, wp[c]))));
  return {cornice: drawn, white: false, why: `cornice band ${band} is ${share.toFixed(2)} of the white frames ${whitePoint}: not white, drawn ${drawn}`};
}
