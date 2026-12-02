/**
 * Lean faces, recalibration (2026-11-30): the named visible defects David's pilot marks hold a face for, measured in code,
 * and the strip exposure the colour and eaves gates need before they may hold anything. Pure; the I/O is
 * scripts/block-face/lean/selfCheck.ts and the rules that use them are stageVerdict.ts.
 *
 * - strip gaps: a stretch of street wall between two plots that the strip never rectified (hartplein-13-21's grey bars:
 *   the recessed pier stretches left between the spans), and the same stretch left undrawn on the model render;
 * - roof mass over a parapet: a parapet front (gable `flat`, no dormers) whose compiled roof stands over its eaves
 *   (nassau-139-144's grey slabs: the 3DBAG set-back storey drawn 2.6-2.9 m over the parapet);
 * - strip exposure: the wall region of each plot, clipped share and mean luma (helmers-79-97 read a colour ratio of
 *   6.6 on a strip half clipped; bilder-236022-167243 0.51 on a strip at luma 45-69).
 */
import type {CheckResult} from './selfCheck.ts';

/** The checks this module adds; the legacy verdict ignores them, so `--verdict=legacy` decides as before. */
export const RECAL_CHECKS = ['strip-gaps', 'render-gaps', 'parapet-roof', 'window-size', 'souterrain'];

export const FACE_DEFECTS = {
  /** A gap between consecutive strip spans, or a background run on the render, wider than this holds (m). */
  gapM: 0.4,
  /** A render column counts as a gap when at least this share of it (ground to the lowest eaves) is background. */
  gapColumnShare: 0.9,
  /** A parapet front's roof may stand this far over its eaves (the kit's flat roof sits on the band; m). */
  parapetRoofM: 0.5,
  /** Strip pixels at or over this luma (sRGB 0-255) are clipped. */
  clipLuma: 245,
} as const;

/** Gaps between consecutive strip spans (px), as metres along the face. */
export function stripGapCheck(spans: {pandId: string; px: [number, number]}[], pixelsPerMetre: number, gapM: number = FACE_DEFECTS.gapM): CheckResult {
  const gaps: string[] = [], pands: string[] = [];
  for (let i = 1; i < spans.length; i++) {
    const w = (spans[i].px[0] - spans[i - 1].px[1]) / pixelsPerMetre;
    if (w > gapM) { gaps.push(`${w.toFixed(2)} m between plots ${i} and ${i + 1}`); pands.push(spans[i - 1].pandId, spans[i].pandId); }
  }
  return {id: 'strip-gaps', pass: !gaps.length, pands, detail: gaps.length ? `strip not rectified: ${gaps.join('; ')}` : 'spans contiguous'};
}

/**
 * Background runs on the model render inside the face (a stretch of the street wall left undrawn): columns from the
 * ground up to `y0` whose share of background pixels is at least `FACE_DEFECTS.gapColumnShare`, in runs wider than
 * `minRunPx`. Returns the runs as [x0, x1) render pixels.
 */
export function renderGaps(a: {rgb: Uint8Array; width: number; channels: number; x0: number; x1: number; y0: number; y1: number; background: [number, number, number]; minRunPx: number; tol?: number}): [number, number][] {
  const tol = a.tol ?? 24, runs: [number, number][] = [];
  let start = -1;
  for (let x = a.x0; x <= a.x1; x++) {
    let bg = 0, n = 0;
    if (x < a.x1) for (let y = a.y0; y < a.y1; y += 2) {
      const k = (y * a.width + x) * a.channels;
      n++;
      if (Math.abs(a.rgb[k] - a.background[0]) + Math.abs(a.rgb[k + 1] - a.background[1]) + Math.abs(a.rgb[k + 2] - a.background[2]) <= tol) bg++;
    }
    const gap = x < a.x1 && n > 0 && bg / n >= FACE_DEFECTS.gapColumnShare;
    if (gap && start < 0) start = x;
    if (!gap && start >= 0) { if (x - start >= a.minRunPx) runs.push([start, x]); start = -1; }
  }
  return runs;
}

export function renderGapCheck(runs: [number, number][], pxPerMetre: number, plotAt: (x: number) => number): CheckResult {
  return {id: 'render-gaps', pass: !runs.length,
    detail: runs.length ? `undrawn stretch on the render: ${runs.map(([a, b]) => `${((b - a) / pxPerMetre).toFixed(2)} m at plot ${plotAt((a + b) / 2)}`).join('; ')}` : 'no undrawn stretch inside the face'};
}

export interface ParapetPlot { n: number; pand: string; parapet: boolean; eavesM: number; roofMaxM: number }
/** A parapet front: gable `flat` (a parapet line), no dormers, no mansard front. */
export const isParapetFront = (f: {gable?: unknown; dormers?: unknown; roofFront?: unknown}) => f.gable === 'flat' && !(Number(f.dormers ?? 0) > 0) && f.roofFront !== 'mansard';
/**
 * Round 14 (reij-28-42, a 1930s row under one red pantile saddle roof over a deep cream eaves): every plot held on
 * `parapet-roof`. A front with gable `flat` was taken for a parapet whatever the photo shows above it, and the strip's
 * skyline (8.8 m, the ridge) stood in for the cornice, so nothing looked at the tiles between the drawn eaves (6.9 m) and
 * the drawn roof top. The rule's premise is a photo that SHOWS sky where the roof is drawn: the strip band from `fromM`
 * over the drawn eaves, `bandM` tall (at most to `topGapM` under the drawn roof top), is read pixel by pixel, and where roof (slate or zinc: dark
 * and grey; tile: red-orange, not green) makes up `minRoof` of it (tile over reij-28-42 and maes-32-42 plots 5-6: 0.24-0.36; parapets under trees or sky: 0-0.10), the photo shows the roof mass and the plot is no
 * parapet front. Foliage is not roof (bree-151-195 plots 10-11, trees in front of a parapet, stay held).
 */
export const ROOF_SEEN = {fromM: 0.3, bandM: 1.0, topGapM: 0.2, minBandM: 0.4, minRoof: 0.2, minRead: 0.5, darkLuma: 110, greyChroma: 28} as const;
export function roofPixel(R: number, G: number, B: number, isLeaf: (r: number, g: number, b: number) => boolean, r = ROOF_SEEN): boolean {
  if (isLeaf(R, G, B)) return false;
  const l = 0.2126 * R + 0.7152 * G + 0.0722 * B, c = Math.max(R, G, B) - Math.min(R, G, B);
  if (B > R + 12 && l > 110) return false; // sky
  if (l < r.darkLuma && c < r.greyChroma) return true; // slate, zinc, tile in shade
  return R > G + 25 && R > B + 40 && G >= B - 5 && l > 35 && l < 200; // red-orange tile
}
/** Roof share of the strip band [y0, y1) x [x0, x1) (RGB, the strip's void grey skipped), or null when under `minRead` reads. */
export function roofShare(img: {rgb: ArrayLike<number>; width: number; height: number}, x0: number, x1: number, y0: number, y1: number, isLeaf: (r: number, g: number, b: number) => boolean, r = ROOF_SEEN): number | null {
  let n = 0, all = 0, roof = 0;
  for (let y = Math.max(0, Math.round(y0)); y < Math.min(img.height, Math.round(y1)); y++) for (let x = Math.max(0, Math.round(x0)); x < Math.min(img.width, Math.round(x1)); x++) {
    all++;
    const i = (y * img.width + x) * 3, R = img.rgb[i], G = img.rgb[i + 1], B = img.rgb[i + 2];
    if (Math.abs(R - 128) <= 2 && Math.abs(G - 128) <= 2 && Math.abs(B - 128) <= 2) continue;
    n++;
    if (roofPixel(R, G, B, isLeaf, r)) roof++;
  }
  return all && n / all >= r.minRead ? +(roof / n).toFixed(2) : null;
}
/** Does the strip show the drawn roof mass over plot span `px` (drawn eaves and roof top in metres over the street)? */
export function roofSeen(img: {rgb: ArrayLike<number>; width: number; height: number}, px: readonly [number, number], ppm: number, eavesM: number, roofMaxM: number, isLeaf: (r: number, g: number, b: number) => boolean, r = ROOF_SEEN): boolean {
  // The band just over the eaves (`bandM`): a parapet shows sky there; a roof taller than the photo's (reij-28-42 r14: drawn
  // to 9.7 m under an 8.8 m skyline) must not dilute it with the sky over the real ridge.
  const lo = eavesM + r.fromM, hi = Math.min(roofMaxM - r.topGapM, lo + r.bandM);
  if (hi - lo < r.minBandM) return false;
  const share = roofShare(img, px[0], px[1], img.height - hi * ppm, img.height - lo * ppm, isLeaf, r);
  return share !== null && share >= r.minRoof;
}
/** Rule 1 (roof mass where the photo shows a parapet): a parapet front whose compiled roof stands over its eaves. */
export function parapetRoofCheck(plots: ParapetPlot[], overM: number = FACE_DEFECTS.parapetRoofM): CheckResult {
  const bad = plots.filter(p => p.parapet && p.roofMaxM - p.eavesM > overM);
  const n = plots.filter(p => p.parapet).length;
  return {id: 'parapet-roof', pass: !bad.length, pands: bad.map(p => p.pand),
    detail: !n ? 'no parapet front' : bad.length ? `roof mass over a parapet front: ${bad.map(p => `plot ${p.n} (${p.pand.slice(-6)}) roof ${(p.roofMaxM - p.eavesM).toFixed(2)} m over its eaves`).join('; ')}` : `${n} parapet front(s), no roof mass over them`};
}

export interface Exposure { meanLuma: number; clippedShare: number }
/** Wall-region exposure of one plot: x0..x1, rows y0..y1 (strip pixels, 3 channels). */
export function stripExposure(a: {rgb: Uint8Array; width: number; height: number; x0: number; x1: number; y0: number; y1: number}): Exposure | null {
  let n = 0, sum = 0, clip = 0;
  const y0 = Math.max(0, Math.round(a.y0)), y1 = Math.min(a.height, Math.round(a.y1)), x1 = Math.min(a.width, a.x1);
  for (let y = y0; y < y1; y++) for (let x = Math.max(0, a.x0); x < x1; x++) {
    const k = (y * a.width + x) * 3, l = 0.2126 * a.rgb[k] + 0.7152 * a.rgb[k + 1] + 0.0722 * a.rgb[k + 2];
    n++; sum += l; if (l >= FACE_DEFECTS.clipLuma) clip++;
  }
  return n ? {meanLuma: +(sum / n).toFixed(1), clippedShare: +(clip / n).toFixed(3)} : null;
}
