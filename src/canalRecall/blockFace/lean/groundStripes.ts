/**
 * Lean faces round 13: a striped ground storey (reij-8-24, De la Reijstraat 1931: orange brick laid in cream courses under
 * a white band). The author wrote "striped ground storey under a white band" in its description and drew plain brick: the
 * kit says it (`brickStripes`, buildingRecipe/brickStripes.ts), but the glossary offered brickStripes only across a
 * gable, and nothing compared the description with the fields. Now:
 *   - `measureStripePitch`: the stripe pitch and depth read off the strip's ground storey (rows of pale courses against
 *     the brick, the period by autocorrelation), per plot, before the author;
 *   - `saysStripedGround`: the design's own words (description, rhythm.groundFloor) state a striped ground;
 *   - reconcile.ts measuredFixes draws the zone when the words say so and the design has none (a receipt; the kit's
 *     validator decides).
 * Pure.
 */

export const GROUND_STRIPES = {
  /** Ground rows read, metres over the street (parked cars below ~1.8 m are detrended away). */
  rowsM: [0.5, 3.8] as const,
  /** Half-width of the moving mean the profile is detrended by, metres. */
  detrendM: 0.5,
  /** Stripe pitch range searched, metres. */
  pitchM: [0.2, 0.8] as const,
  /** Normalised autocorrelation the period must reach. */
  minCorr: 0.35,
  /** Defaults when the strip reads no period. */
  defaultPitchM: 0.35, defaultStripeM: 0.09,
  /** Stripes start this far over the street and stop this far under the ground storey's top. */
  footM: 0.25, headGapM: 0.15,
} as const;

/** A row profile's period by normalised autocorrelation, in rows, or null. */
export function profilePeriod(profile: readonly number[], minLag: number, maxLag: number, minCorr: number = GROUND_STRIPES.minCorr): {lag: number; corr: number} | null {
  const n = profile.length, mean = profile.reduce((s, v) => s + v, 0) / n, d = profile.map(v => v - mean);
  const v0 = d.reduce((s, x) => s + x * x, 0);
  if (!(v0 > 1e-9) || maxLag >= n) return null;
  const corr = (lag: number) => { let s = 0; for (let i = 0; i + lag < n; i++) s += d[i] * d[i + lag]; return s / v0 * n / (n - lag); };
  let best: {lag: number; corr: number} | null = null;
  for (let lag = Math.max(2, minLag); lag <= maxLag; lag++) {
    const c = corr(lag);
    // the first strong local maximum is the period (multiples of it are maxima too)
    if (c >= minCorr && c >= corr(lag - 1) && c >= corr(lag + 1)) { best = {lag, corr: +c.toFixed(3)}; break; }
  }
  return best;
}

/**
 * The stripe pitch and depth of a plot's ground storey on the strip (RGB rows, bottom row = street level), or null when no
 * period reads. Per row the median luma over the middle 80 % of the plot (pale courses run the plot's width and lift the
 * median; windows and doors are columns and do not), detrended by a moving mean so parked cars and shade do not read as
 * a period. reij-8-24 at 40 px/m: peaks every 0.25 m from 2.15 to 3.40 m.
 */
export function measureStripePitch(raw: {rgb: ArrayLike<number>; width: number; height: number}, px: readonly [number, number], ppm: number, c = GROUND_STRIPES): {pitchM: number; stripeM: number; corr: number} | null {
  const w = px[1] - px[0], x0 = Math.max(0, Math.round(px[0] + w * 0.1)), x1 = Math.min(raw.width, Math.round(px[1] - w * 0.1));
  const yTop = Math.max(0, Math.round(raw.height - c.rowsM[1] * ppm)), yBot = Math.min(raw.height, Math.round(raw.height - c.rowsM[0] * ppm));
  if (x1 - x0 < 10 || yBot - yTop < 10) return null;
  const med: number[] = [];
  for (let y = yTop; y < yBot; y++) {
    const ls: number[] = [];
    for (let x = x0; x < x1; x += 2) { const i = (y * raw.width + x) * 3; ls.push(0.299 * raw.rgb[i] + 0.587 * raw.rgb[i + 1] + 0.114 * raw.rgb[i + 2]); }
    ls.sort((a, b) => a - b); med.push(ls[ls.length >> 1]);
  }
  const h = Math.max(2, Math.round(c.detrendM * ppm));
  const profile = med.map((v, i) => { const s = med.slice(Math.max(0, i - h), i + h + 1); return v - s.reduce((a, b) => a + b, 0) / s.length; });
  const p = profilePeriod(profile, Math.round(c.pitchM[0] * ppm), Math.round(c.pitchM[1] * ppm));
  if (!p) return null;
  // stripe depth: the share of rows above zero (the pale courses) times the pitch
  const duty = profile.filter(v => v > 0).length / profile.length, pitchM = p.lag / ppm;
  return {pitchM: +pitchM.toFixed(2), stripeM: +Math.max(0.05, Math.min(pitchM - 0.05, duty * pitchM)).toFixed(2), corr: p.corr};
}

/** Do the design's own words state a striped or banded ground storey? */
export function saysStripedGround(description: string | undefined, groundFloor: string | undefined): boolean {
  const g = groundFloor ?? '';
  if (/\b(strip(e|ed|es)|banded|speklag)/i.test(g)) return true;
  return /\b(strip(ed|es)|banded)\b[^.;]{0,40}\bground\b|\bground( storey| floor)?\b[^.;]{0,30}\b(strip(ed|es)|banded)\b/i.test(description ?? '');
}

/** The zone over a ground storey `groundTopM` high (metres), with a measured pitch when one reads. */
export function groundStripeZone(groundTopM: number, measured?: {pitchM: number; stripeM: number} | null, c = GROUND_STRIPES): {rise: [number, number]; pitch: number; stripe: number} {
  const pitch = measured?.pitchM ?? c.defaultPitchM, stripe = measured?.stripeM ?? c.defaultStripeM;
  return {rise: [c.footM, +(Math.max(c.footM + pitch, groundTopM - c.headGapM)).toFixed(2)], pitch, stripe: +Math.min(stripe, pitch - 0.03).toFixed(2)};
}
