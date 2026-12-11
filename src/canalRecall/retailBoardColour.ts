/**
 * Board colours read off city panoramas (lane shops-onesource-20261211, integrator review "photo-sampled boards read too
 * grey"). A raw median of a board's pixels carries the panorama's shade, exposure and blue sky cast: a white board in
 * shade reads #a0-#d0 blue-grey, a saturated one dull. Two corrections, in order:
 *   1. white balance and exposure against a neutral reference in the same frame (the brightest uniform near-neutral
 *      patch: a white cornice, window frame or sign edge), von Kries gains that map it to REFERENCE_WHITE;
 *   2. a snap to the brand's own palette (its logo's colours, plus sign white and sign black) when the corrected
 *      colour is within SNAP_DE of one (CIE76 in Lab). A colour that snaps to nothing stays as corrected: a grey
 *      metal frame is grey.
 * Pure functions; scripts/retail-ground/chain-board-wb.ts applies them to the receipts' crops.
 */
export type Rgb = [number, number, number];

/** What the neutral reference is taken to be: a painted white in daylight, not a clipped highlight. */
export const REFERENCE_WHITE = 236;
/** Gain limits: a reference darker than this is too dim to trust as a white (a grey stone, not a white frame). */
export const GAIN_MAX = 2.0, GAIN_MIN = 0.85;
/** CIE76 distance within which a corrected colour takes the brand palette's colour. */
export const SNAP_DE = 22;
export const SIGN_WHITE = '#ffffff', SIGN_BLACK = '#1d1d1b';

export const hexToRgb = (h: string): Rgb => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const rgbToHex = (c: Rgb) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

/** Per-channel gains taking `ref` to REFERENCE_WHITE, or null when the reference is too dim or too coloured to be a white. */
export function whiteGains(ref: Rgb): Rgb | null {
  const g = ref.map(v => REFERENCE_WHITE / Math.max(1, v)) as Rgb;
  if (Math.max(...g) > GAIN_MAX) return null;
  // A cast, not a colour: the channels of a shaded white differ by a quarter at most.
  if (Math.max(...ref) / Math.max(1, Math.min(...ref)) > 1.35) return null;
  return g.map(v => Math.max(GAIN_MIN, v)) as Rgb;
}

export const applyGains = (c: Rgb, g: Rgb): Rgb => c.map((v, i) => Math.min(255, v * g[i])) as Rgb;

const lin = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
export function rgbToLab(c: Rgb): Rgb {
  const [r, g, b] = c.map(lin);
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export const deltaE = (a: Rgb, b: Rgb) => { const p = rgbToLab(a), q = rgbToLab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

/** The nearest palette colour within SNAP_DE, else null. */
export function snapToPalette(c: Rgb, palette: readonly string[], tol = SNAP_DE): { hex: string; de: number } | null {
  let best: { hex: string; de: number } | null = null;
  for (const h of palette) { const de = deltaE(c, hexToRgb(h)); if (de <= tol && (!best || de < best.de)) best = { hex: h, de }; }
  return best;
}

export type BoardRead = { raw: Rgb; ref?: Rgb };
/** One branch's read, corrected: white-balanced when its reference is a usable white, then snapped. */
export function correctRead(read: BoardRead, palette: readonly string[]): { corrected: Rgb; balanced: boolean; snapped?: { hex: string; de: number } } {
  const g = read.ref ? whiteGains(read.ref) : null;
  const corrected = g ? applyGains(read.raw, g) : read.raw;
  const snapped = snapToPalette(corrected, palette) ?? undefined;
  return { corrected, balanced: !!g, ...(snapped ? { snapped } : {}) };
}

/** Across branches: the palette colour most branches snap to (ties to the smaller mean distance), else the median of
 *  the balanced reads (or of all reads when none balanced). */
export function decideBoard(reads: Array<ReturnType<typeof correctRead>>): { hex: string; how: 'snap' | 'median' } {
  const votes = new Map<string, { n: number; de: number }>();
  for (const r of reads) if (r.snapped) { const v = votes.get(r.snapped.hex) ?? { n: 0, de: 0 }; v.n++; v.de += r.snapped.de; votes.set(r.snapped.hex, v); }
  const top = [...votes].sort((a, b) => b[1].n - a[1].n || a[1].de / a[1].n - b[1].de / b[1].n)[0];
  if (top && top[1].n * 2 >= reads.length) return { hex: top[0], how: 'snap' };
  const pool = reads.some(r => r.balanced) ? reads.filter(r => r.balanced) : reads;
  const med = [0, 1, 2].map(i => pool.map(r => r.corrected[i]).sort((a, b) => a - b)[pool.length >> 1]) as Rgb;
  return { hex: rgbToHex(med), how: 'median' };
}
