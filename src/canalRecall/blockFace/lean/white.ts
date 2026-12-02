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
  if (!keepsCorniceTone(drawn)) return {cornice: frame, white: true, why: `cornice band ${band} is ${share.toFixed(2)} of the white frames ${whitePoint}: a dull or greenish shadow tone (${drawn}), drawn in the frame paint`};
  return {cornice: drawn, white: false, why: `cornice band ${band} is ${share.toFixed(2)} of the white frames ${whitePoint}: not white, drawn ${drawn}`};
}

/**
 * Round A item 4 (Fable critique 7): a white cornice in the shadow under its own overhang measures dull grey-olive, and
 * twelve faces drew olive/khaki cornices (brouwers-6-18 #5a604d, concertgebouwplein-21-29 #4c5647, reij-8-24 #696943,
 * lairesse-7-19). A measured cornice tone is kept only for saturated paint (HSV saturation >= `minSat`, hue outside the
 * olive-green `greenHue` range) or near-black paint (luma < `blackLuma`); anything else is the white in shadow.
 */
/** `whiteLuma`: a stated cornice this light is already white paint (the settle leaves it). */
export const CORNICE_SHADOW = {minSat: 0.3, greenHue: [55, 185] as const, blackLuma: 45, whiteLuma: 190} as const;
export function keepsCorniceTone(hex: string, c = CORNICE_SHADOW): boolean {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return true;
  const [r, g, b] = hexToRgb(hex), mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
  if (lumaOf([r, g, b]) < c.blackLuma) return true;
  const hue = mx === mn ? 0 : mx === r ? (60 * ((g - b) / (mx - mn)) + 360) % 360 : mx === g ? 60 * ((b - r) / (mx - mn)) + 120 : 60 * ((r - g) / (mx - mn)) + 240;
  return sat >= c.minSat && !(hue >= c.greenHue[0] && hue <= c.greenHue[1]);
}
/** The palettes' measured cornices that fail `keepsCorniceTone` take the frame paint (resettle hook); receipts. Pure, mutates. */
export function settleCorniceShadows(fd: {designs: {id: string; design?: {palette: Record<string, unknown>; notes?: string[]}; type?: {palettes?: Record<string, Record<string, unknown>>; notes?: string[]}}[]}): string[] {
  const out: string[] = [];
  for (const d of fd.designs) {
    const pals = d.design ? [d.design.palette] : Object.values(d.type?.palettes ?? {});
    for (const p of pals) {
      const c = p.cornice, f = p.frame;
      if (typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c) || typeof f !== 'string' || c === f || lumaOf(hexToRgb(c)) >= CORNICE_SHADOW.whiteLuma || keepsCorniceTone(c)) continue;
      const receipt = `lean cornice shadow (white.ts): ${d.id} cornice ${c} is a dull or greenish shadow tone, drawn in the frame paint ${f}`;
      p.cornice = f;
      const host = (d.design ?? d.type)!;
      host.notes = [...(host.notes ?? []).filter(n => !n.startsWith(`lean cornice shadow (white.ts): ${d.id} `)), receipt];
      out.push(receipt);
    }
  }
  return out;
}

/**
 * Lean round 6: white detail drawn tan. nassau-145-152's lintel blocks, transom bands and frames are white paint that
 * the golden-hour strip photographs as #b8b392; the author copies the measured frame hex "as seen" into frame, stone
 * and band, and the kit draws those slots at their hex (only a measured WALL is carried to sunlit exposure), so every
 * white detail came out tan. The fix carries each accent hex through the strip's white balance: per channel
 * x DRAWN_WHITE / the strip's white frames (the gain capped at ACCENT_BALANCE.maxGain, so a dull grey stays grey and a
 * dark band stays dark), never past 255. A white frame lands on the kit's `white` swatch; a cream or grey detail keeps
 * its relation to the white. A swatch name is the author's classification and is left alone. Pure.
 */
export const ACCENT_BALANCE = {slots: ['frame', 'stone', 'band', 'sash', 'cornice'] as const, drawnWhite: '#ece9e0', maxGain: 1.6} as const;
export function balanceAccent(hex: string, stripWhite: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex) || !/^#[0-9a-f]{6}$/i.test(stripWhite)) return hex;
  const c = hexToRgb(hex), w = hexToRgb(stripWhite), d = hexToRgb(ACCENT_BALANCE.drawnWhite);
  return toHex(c.map((v, i) => Math.min(255, v * Math.min(ACCENT_BALANCE.maxGain, d[i] / Math.max(1, w[i])))));
}
/** The palette's accent slots carried through the strip white balance (balanceAccent); a new object. */
/**
 * Cream swatches an author names for white detail (lennepkade-1-17 round 6: every frame `cream-painted`, #d9ccaa, so the
 * white bands and frames drew tan): on a strip with a white point, the photo's palest paint is the frames as photographed,
 * and "cream" is the cast. They draw the kit white.
 */
export const CREAM_SWATCHES = ['cream-painted', 'cream'] as const;
export function balanceAccents<T extends Record<string, unknown>>(pal: T, stripWhite: string | undefined): T {
  if (!stripWhite) return pal;
  const out: Record<string, unknown> = {...pal};
  for (const k of ACCENT_BALANCE.slots) if (typeof out[k] === 'string') out[k] = (CREAM_SWATCHES as readonly string[]).includes(out[k] as string) ? ACCENT_BALANCE.drawnWhite : balanceAccent(out[k] as string, stripWhite);
  return out as T;
}

/**
 * `palette.band` is the BAND BRICK in the kit (fit.ts `bandBrick`: storey/lintel bands drawn on the `accent` surface, which
 * takes the measured wall's exposure and texture). lennepkade-1-17 round 6: the author wrote its white stone bands as
 * `band: #fff3d7`, and they drew khaki-yellow strips. A band slot as light as WHITE_BAND.share of the drawn white is white
 * stone, not brick: it is dropped, so the bands draw in the stone paint (given that colour when the palette has no stone).
 */
export const WHITE_BAND = {share: 0.8} as const;
export function whiteBandToStone<T extends Record<string, unknown>>(pal: T): T {
  const b = pal.band;
  if (typeof b !== 'string' || !/^#[0-9a-f]{6}$/i.test(b) || lumaOf(hexToRgb(b)) < WHITE_BAND.share * lumaOf(hexToRgb(ACCENT_BALANCE.drawnWhite))) return pal;
  const out: Record<string, unknown> = {...pal};
  delete out.band;
  if (out.stone === undefined) out.stone = b;
  return out as T;
}
