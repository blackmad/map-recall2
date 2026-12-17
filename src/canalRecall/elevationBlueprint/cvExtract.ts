/**
 * Zero-cost pure-CV strip extractor for `ElevationBlueprint`.
 *
 * Reads a rectified block-face panorama strip (`strip.jpg` + `strip.json`) using `sharp` raw RGB pixels and produces:
 *   1. Perspective-aligned skyline trace per plot (`[uFrac, yM][]` + peak/median height);
 *   2. Storey band & opening bay detections per plot (`bays[]`, `y0..y1`, `width`);
 *   3. Plot-to-plot & left-right mirrored normalized cross-correlation (proposing `series` + `mirror: true`);
 *   4. Foliage/sky-rejected part colour samples (upper wall, ground wall, roof, frame/white-point, glass, cornice);
 *   5. A 1-metre coordinate grid overlay (`strip-grid.png`) so either a human, Claude/Gemini, or local Qwen3-VL
 *      can read exact `(t, y)` coordinates directly off the image without guessing.
 */
import sharp from 'sharp';

export interface StripSpan {
  pandId: string;
  px: [number, number];
  panoramas: {panoId: string; distanceM: number; obliquityDeg: number}[];
}

export interface StripMeta {
  image: string;
  pixelsPerMetre: number;
  width: number;
  height: number;
  heightM: number;
  groundNAP: number;
  frame: {midRD: number[]; uRD: number[]; nRD: number[]};
  x0M: number;
  x1M: number;
  spans: StripSpan[];
}

export interface PlotCvExtract {
  plot: number;
  pandId: string;
  address?: string;
  widthM: number;
  px: [number, number];
  skyline: {
    medianM: number;
    maxM: number;
    minM: number;
    /** Simplified polyline `[uFrac, yM][]` sampled across the plot. */
    profile: [number, number][];
  };
  /** Estimated horizontal bands of window rows (`[y0, y1]`). */
  storeyBands: {y0: number; y1: number; bayCenters: number[]; avgWidthFrac: number}[];
  /** Measured white-balanced / raw colours (hex). */
  colours: {
    upperWall: string;
    groundWall: string;
    roof: string | null;
    glass: string;
    frameWhitePoint: string;
    corniceBand: string;
  };
  /** Proposed series cluster id and mirror flag from image NCC. */
  proposedSeries: string;
  proposedMirror: boolean;
  bestMatchPlot?: {plot: number; corr: number; mirrored: boolean};
}

export interface FaceCvExtract {
  face: string;
  width: number;
  height: number;
  pixelsPerMetre: number;
  heightM: number;
  plots: PlotCvExtract[];
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round2 = (v: number) => Math.round(v * 100) / 100;
const hexOf = (r: number, g: number, b: number) =>
  `#${[r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')}`;

function median(vals: number[]): number {
  if (!vals.length) return 0;
  const s = [...vals].sort((a, b) => a - b);
  return s[s.length >> 1];
}

function rgbMedian(samples: [number, number, number][], fallback: [number, number, number]): [number, number, number] {
  if (!samples.length) return fallback;
  return [
    median(samples.map(s => s[0])),
    median(samples.map(s => s[1])),
    median(samples.map(s => s[2])),
  ];
}

/** Detect sky pixel: matches the strip's top-row sky colour (blue or overcast grey-white) or neutral fill (128,128,128). */
function estimateSkyModel(rgb: Uint8Array, W: number, H: number) {
  const topSamples: [number, number, number][] = [];
  const topRows = Math.max(4, Math.min(18, Math.floor(H * 0.04)));
  for (let y = 0; y < topRows; y++) {
    for (let x = 0; x < W; x += 4) {
      const i = (y * W + x) * 3;
      const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
      if (r === 128 && g === 128 && b === 128) continue;
      if ((r + g + b) / 3 > 115) topSamples.push([r, g, b]);
    }
  }
  const med = rgbMedian(topSamples, [185, 200, 215]);
  return {
    r: med[0],
    g: med[1],
    b: med[2],
    isSky(r: number, g: number, b: number): boolean {
      // Exact grey fill used by strip packer for missing pano coverage
      if (Math.abs(r - 128) <= 2 && Math.abs(g - 128) <= 2 && Math.abs(b - 128) <= 2) return true;
      const d = Math.hypot(r - med[0], g - med[1], b - med[2]);
      if (d < 44) return true;
      // Bright overcast or blue sky
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 198 && b >= r - 8 && sat < 55) return true;
      if (b > r + 18 && b > 140 && lum > 135) return true;
      return false;
    },
  };
}

/** Reject obvious green street trees / foliage pixels when sampling masonry colours. */
function isFoliage(r: number, g: number, b: number): boolean {
  return g > r + 10 && g > b + 12 && g > 45;
}

/** Scan down from top of strip per column to extract skyline height (metres above street). */
function tracePlotSkyline(
  rgb: Uint8Array,
  W: number,
  H: number,
  x0: number,
  x1: number,
  ppm: number,
  sky: ReturnType<typeof estimateSkyModel>,
): {colHeights: number[]; medianM: number; maxM: number; minM: number; profile: [number, number][]} {
  const pw = Math.max(1, x1 - x0);
  const rawH: number[] = new Array(pw).fill(0);
  for (let dx = 0; dx < pw; dx++) {
    const x = clamp(x0 + dx, 0, W - 1);
    let nonSkyRun = 0;
    let hitY = H - 1;
    for (let y = 0; y < H; y++) {
      const i = (y * W + x) * 3;
      if (!sky.isSky(rgb[i], rgb[i + 1], rgb[i + 2])) {
        nonSkyRun++;
        if (nonSkyRun >= 4) { hitY = y - 3; break; }
      } else {
        nonSkyRun = 0;
      }
    }
    rawH[dx] = Math.max(0, (H - hitY) / ppm);
  }
  // Median filter (radius 5 px) to kill chimneys/antennas/noise spikes
  const smooth: number[] = rawH.map((_, i) => {
    const win: number[] = [];
    for (let k = Math.max(0, i - 5); k <= Math.min(pw - 1, i + 5); k++) win.push(rawH[k]);
    return median(win);
  });
  // Sample 11 evenly-spaced profile points across u in [0, 1]
  const profile: [number, number][] = [];
  const samples = 11;
  for (let s = 0; s < samples; s++) {
    const u = s / (samples - 1);
    const idx = Math.min(pw - 1, Math.round(u * (pw - 1)));
    profile.push([round2(u), round2(smooth[idx])]);
  }
  const inner = smooth.slice(Math.floor(pw * 0.08), Math.ceil(pw * 0.92));
  const sorted = [...inner].sort((a, b) => a - b);
  return {
    colHeights: smooth,
    medianM: round2(sorted[sorted.length >> 1] ?? 0),
    maxM: round2(sorted[Math.floor(sorted.length * 0.96)] ?? 0),
    minM: round2(sorted[Math.floor(sorted.length * 0.1)] ?? 0),
    profile,
  };
}

/** Detect horizontal storey window bands and vertical bay centres from luminance contrast against wall median. */
function detectStoreyBands(
  rgb: Uint8Array,
  W: number,
  H: number,
  x0: number,
  x1: number,
  ppm: number,
  wallLum: number,
  eavesEstM: number,
): PlotCvExtract['storeyBands'] {
  const pw = Math.max(1, x1 - x0);
  const padX = Math.max(2, Math.floor(pw * 0.04));
  const maxY = Math.min(H - 1, Math.floor(eavesEstM * ppm));
  // Compute per-row horizontal darkness / edge energy (openings are darker & have crisp vertical mullions)
  const rowScore: number[] = new Array(H).fill(0);
  for (let y = Math.max(0, H - maxY); y < H - Math.floor(0.8 * ppm); y++) {
    let darkPx = 0, edgeSum = 0, count = 0;
    for (let x = x0 + padX; x < x1 - padX - 1; x++) {
      const i = (y * W + x) * 3;
      const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
      if (isFoliage(r, g, b)) continue;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const i2 = i + 3;
      const lum2 = 0.299 * rgb[i2] + 0.587 * rgb[i2 + 1] + 0.114 * rgb[i2 + 2];
      if (lum < wallLum - 18 || lum < 68) darkPx++;
      edgeSum += Math.abs(lum2 - lum);
      count++;
    }
    rowScore[y] = count > 4 ? (darkPx / count) * 0.7 + Math.min(1, (edgeSum / count) / 35) * 0.3 : 0;
  }

  // Smooth rowScore vertically over 7 px
  const sm = rowScore.map((_, y) => {
    let s = 0, c = 0;
    for (let dy = -3; dy <= 3; dy++) {
      const yy = y + dy;
      if (yy >= 0 && yy < H) { s += rowScore[yy]; c++; }
    }
    return s / c;
  });

  // Threshold contiguous height runs (>= 0.8 m tall, <= 3.2 m tall)
  const thresh = Math.max(0.18, median(sm.filter(v => v > 0.01)) * 1.05);
  const bands: {y0: number; y1: number; bayCenters: number[]; avgWidthFrac: number}[] = [];
  let inRun = false, runTop = 0;
  for (let y = Math.max(0, H - maxY); y < H; y++) {
    if (sm[y] >= thresh && !inRun) { inRun = true; runTop = y; }
    else if ((sm[y] < thresh || y === H - 1) && inRun) {
      inRun = false;
      const runBot = y;
      const hM = (runBot - runTop) / ppm;
      if (hM >= 0.75 && hM <= 3.3) {
        const y0 = round2((H - runBot) / ppm);
        const y1 = round2((H - runTop) / ppm);
        // Vertical projection inside this band to find bay centres!
        const colDark: number[] = new Array(pw).fill(0);
        for (let dx = 0; dx < pw; dx++) {
          let d = 0, n = 0;
          const x = clamp(x0 + dx, 0, W - 1);
          for (let yy = runTop; yy < runBot; yy++) {
            const idx = (yy * W + x) * 3;
            const lum = 0.299 * rgb[idx] + 0.587 * rgb[idx + 1] + 0.114 * rgb[idx + 2];
            if (lum < wallLum - 15 || lum < 75) d++;
            n++;
          }
          colDark[dx] = n ? d / n : 0;
        }
        const bayCenters: number[] = [];
        const bayWidths: number[] = [];
        let bIn = false, bStart = 0;
        for (let dx = 0; dx < pw; dx++) {
          if (colDark[dx] >= 0.36 && !bIn) { bIn = true; bStart = dx; }
          else if ((colDark[dx] < 0.36 || dx === pw - 1) && bIn) {
            bIn = false;
            const bwM = (dx - bStart) / ppm;
            if (bwM >= 0.45 && bwM <= 3.6) {
              bayCenters.push(round2(((bStart + dx) / 2) / pw));
              bayWidths.push((dx - bStart) / pw);
            }
          }
        }
        if (bayCenters.length) {
          bands.push({
            y0,
            y1,
            bayCenters,
            avgWidthFrac: round2(bayWidths.reduce((a, b) => a + b, 0) / bayWidths.length),
          });
        }
      }
    }
  }
  return bands.sort((a, b) => a.y0 - b.y0);
}

/** Downsample a plot's upper facade (3.5 m .. min(eaves, 12 m)) to a 24×24 greyscale patch for NCC series/mirror clustering. */
function plotPatch(rgb: Uint8Array, W: number, H: number, x0: number, x1: number, ppm: number, maxM: number): Float32Array {
  const N = 24;
  const out = new Float32Array(N * N);
  const yBot = clamp(H - Math.round(3.6 * ppm), 0, H - 1);
  const yTop = clamp(H - Math.round(Math.max(7.5, maxM) * ppm), 0, yBot - 1);
  const pw = Math.max(1, x1 - x0), ph = Math.max(1, yBot - yTop);
  let mean = 0;
  for (let gy = 0; gy < N; gy++) {
    const y = clamp(Math.floor(yTop + ((gy + 0.5) * ph) / N), 0, H - 1);
    for (let gx = 0; gx < N; gx++) {
      const x = clamp(Math.floor(x0 + ((gx + 0.5) * pw) / N), 0, W - 1);
      const i = (y * W + x) * 3;
      const v = 0.299 * rgb[i] + 0.587 * rgb[i + 1] + 0.114 * rgb[i + 2];
      out[gy * N + gx] = v;
      mean += v;
    }
  }
  mean /= N * N;
  let norm = 0;
  for (let i = 0; i < out.length; i++) { out[i] -= mean; norm += out[i] * out[i]; }
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < out.length; i++) out[i] /= norm;
  return out;
}

function ncc(a: Float32Array, b: Float32Array, mirrorB: boolean): number {
  const N = 24;
  let s = 0;
  for (let gy = 0; gy < N; gy++) {
    for (let gx = 0; gx < N; gx++) {
      const bx = mirrorB ? N - 1 - gx : gx;
      s += a[gy * N + gx] * b[gy * N + bx];
    }
  }
  return s;
}

/** Sample clean wall, ground, roof, glass, frame white-point, and cornice colours from a plot's rectified pixels. */
function samplePlotColours(
  rgb: Uint8Array,
  W: number,
  H: number,
  x0: number,
  x1: number,
  ppm: number,
  eavesM: number,
  maxSkyM: number,
  sky: ReturnType<typeof estimateSkyModel>,
): PlotCvExtract['colours'] {
  const upperSamples: [number, number, number][] = [];
  const groundSamples: [number, number, number][] = [];
  const roofSamples: [number, number, number][] = [];
  const glassSamples: [number, number, number][] = [];
  const brightSamples: [number, number, number][] = [];
  const corniceSamples: [number, number, number][] = [];

  const yUpperTop = clamp(H - Math.round((eavesM - 0.5) * ppm), 0, H - 1);
  const yUpperBot = clamp(H - Math.round(3.8 * ppm), 0, H - 1);
  const yGroundTop = clamp(H - Math.round(3.4 * ppm), 0, H - 1);
  const yGroundBot = clamp(H - Math.round(0.6 * ppm), 0, H - 1);
  const yRoofTop = clamp(H - Math.round(maxSkyM * ppm), 0, H - 1);
  const yRoofBot = clamp(H - Math.round((eavesM + 0.35) * ppm), 0, H - 1);
  const yCornTop = clamp(H - Math.round((eavesM + 0.25) * ppm), 0, H - 1);
  const yCornBot = clamp(H - Math.round((eavesM - 0.35) * ppm), 0, H - 1);

  const pxPad = Math.max(2, Math.floor((x1 - x0) * 0.06));
  for (let y = yUpperTop; y < yUpperBot; y += 2) {
    for (let x = x0 + pxPad; x < x1 - pxPad; x += 2) {
      const i = (y * W + x) * 3;
      const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
      if (sky.isSky(r, g, b) || isFoliage(r, g, b)) continue;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 188 && sat < 35) {
        brightSamples.push([r, g, b]);
      } else if (lum < 85 && b >= r - 4) {
        glassSamples.push([r, g, b]);
      } else if (lum >= 38 && lum <= 210) {
        upperSamples.push([r, g, b]);
      }
    }
  }
  for (let y = yGroundTop; y < yGroundBot; y += 2) {
    for (let x = x0 + pxPad; x < x1 - pxPad; x += 2) {
      const i = (y * W + x) * 3;
      const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
      if (sky.isSky(r, g, b) || isFoliage(r, g, b)) continue;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum >= 32 && lum <= 228) groundSamples.push([r, g, b]);
    }
  }
  if (yRoofBot > yRoofTop + 3) {
    for (let y = yRoofTop; y < yRoofBot; y += 2) {
      for (let x = x0 + pxPad; x < x1 - pxPad; x += 2) {
        const i = (y * W + x) * 3;
        const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
        if (sky.isSky(r, g, b) || isFoliage(r, g, b)) continue;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum >= 25 && lum <= 190) roofSamples.push([r, g, b]);
      }
    }
  }
  for (let y = yCornTop; y < yCornBot; y++) {
    for (let x = x0 + pxPad; x < x1 - pxPad; x += 2) {
      const i = (y * W + x) * 3;
      const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
      if (sky.isSky(r, g, b) || isFoliage(r, g, b)) continue;
      corniceSamples.push([r, g, b]);
    }
  }

  const uw = rgbMedian(upperSamples, [120, 82, 66]);
  const gw = rgbMedian(groundSamples, uw);
  const gl = rgbMedian(glassSamples, [66, 78, 88]);
  const wp = rgbMedian(brightSamples, [226, 222, 214]);
  const cb = rgbMedian(corniceSamples, [195, 190, 180]);
  const rf = roofSamples.length >= 20 ? rgbMedian(roofSamples, [75, 78, 84]) : null;

  return {
    upperWall: hexOf(uw[0], uw[1], uw[2]),
    groundWall: hexOf(gw[0], gw[1], gw[2]),
    roof: rf ? hexOf(rf[0], rf[1], rf[2]) : null,
    glass: hexOf(gl[0], gl[1], gl[2]),
    frameWhitePoint: hexOf(wp[0], wp[1], wp[2]),
    corniceBand: hexOf(cb[0], cb[1], cb[2]),
  };
}

/** Run the complete pure-CV strip extractor and optionally emit an annotated 1 m coordinate grid PNG. */
export async function extractFaceCv(
  face: string,
  strip: StripMeta,
  stripImagePath: string,
  eavesByPand?: Map<string, number>,
  addressByPand?: Map<string, string>,
  gridPngOut?: string,
): Promise<FaceCvExtract> {
  const {data, info} = await sharp(stripImagePath).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const W = info.width, H = info.height, ppm = strip.pixelsPerMetre;
  const rgb = new Uint8Array(data.buffer, data.byteOffset, data.length);
  const sky = estimateSkyModel(rgb, W, H);

  const plots: PlotCvExtract[] = [];
  const patches: Float32Array[] = [];

  for (let i = 0; i < strip.spans.length; i++) {
    const sp = strip.spans[i];
    const [x0, x1] = sp.px;
    const widthM = round2((x1 - x0) / ppm);
    const skyTrace = tracePlotSkyline(rgb, W, H, x0, x1, ppm, sky);
    const eavesEst = eavesByPand?.get(sp.pandId) ?? Math.max(6, skyTrace.minM);
    const colours = samplePlotColours(rgb, W, H, x0, x1, ppm, eavesEst, skyTrace.maxM, sky);
    const wr = parseInt(colours.upperWall.slice(1, 3), 16);
    const wg = parseInt(colours.upperWall.slice(3, 5), 16);
    const wb = parseInt(colours.upperWall.slice(5, 7), 16);
    const wallLum = 0.299 * wr + 0.587 * wg + 0.114 * wb;
    const storeyBands = detectStoreyBands(rgb, W, H, x0, x1, ppm, wallLum, eavesEst);
    patches.push(plotPatch(rgb, W, H, x0, x1, ppm, eavesEst));

    plots.push({
      plot: i + 1,
      pandId: sp.pandId,
      address: addressByPand?.get(sp.pandId),
      widthM,
      px: sp.px,
      skyline: {
        medianM: skyTrace.medianM,
        maxM: skyTrace.maxM,
        minM: skyTrace.minM,
        profile: skyTrace.profile,
      },
      storeyBands,
      colours,
      proposedSeries: `S${i + 1}`,
      proposedMirror: false,
    });
  }

  // Greedy NCC series + mirror grouping across plots (threshold 0.68)
  const clusterRoots: number[] = [];
  for (let i = 0; i < plots.length; i++) {
    let bestRoot = -1, bestCorr = 0.68, bestMirror = false;
    for (const r of clusterRoots) {
      // Widths should be reasonably close for same series
      const wRatio = Math.min(plots[i].widthM, plots[r].widthM) / Math.max(plots[i].widthM, plots[r].widthM);
      if (wRatio < 0.72) continue;
      const cSame = ncc(patches[i], patches[r], false);
      const cMir = ncc(patches[i], patches[r], true);
      if (cSame > bestCorr) { bestCorr = cSame; bestRoot = r; bestMirror = false; }
      if (cMir > bestCorr + 0.03) { bestCorr = cMir; bestRoot = r; bestMirror = true; }
    }
    if (bestRoot >= 0) {
      plots[i].proposedSeries = plots[bestRoot].proposedSeries;
      plots[i].proposedMirror = bestMirror;
      plots[i].bestMatchPlot = {plot: bestRoot + 1, corr: round2(bestCorr), mirrored: bestMirror};
    } else {
      clusterRoots.push(i);
      plots[i].proposedSeries = `S${clusterRoots.length}`;
    }
  }

  if (gridPngOut) {
    const svgParts: string[] = [];
    // Horizontal 1 m grid lines & labels
    for (let m = 0; m <= Math.floor(strip.heightM); m++) {
      const y = Math.round(H - m * ppm);
      const major = m % 2 === 0;
      svgParts.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${major ? 'rgba(255,255,0,0.48)' : 'rgba(255,255,255,0.22)'}" stroke-width="${major ? 1.2 : 0.8}"/>`);
      if (major) {
        svgParts.push(`<rect x="2" y="${y - 12}" width="32" height="13" fill="rgba(0,0,0,0.65)"/><text x="5" y="${y - 2}" font-size="11" font-family="Helvetica" fill="#ffeb3b">${m}m</text>`);
      }
    }
    // Plot boundaries, labels, quarter ticks, and CV skyline trace
    for (const p of plots) {
      const [x0, x1] = p.px, pw = x1 - x0;
      svgParts.push(`<line x1="${x0}" y1="0" x2="${x0}" y2="${H}" stroke="#ff2d55" stroke-width="1.6"/>`);
      // Quarter ticks inside each plot (0.25, 0.5, 0.75)
      for (const f of [0.25, 0.5, 0.75]) {
        const qx = Math.round(x0 + pw * f);
        svgParts.push(`<line x1="${qx}" y1="0" x2="${qx}" y2="${H}" stroke="rgba(0,220,255,0.22)" stroke-dasharray="3,4" stroke-width="0.9"/>`);
      }
      // Header pill per plot
      svgParts.push(`<rect x="${x0 + 2}" y="2" width="${Math.min(pw - 4, 150)}" height="32" fill="rgba(0,0,0,0.72)"/>`);
      svgParts.push(`<text x="${x0 + 6}" y="15" font-size="11" font-family="Helvetica" fill="#fff">P${p.plot} ${p.pandId.slice(-6)} (${p.widthM}m)</text>`);
      svgParts.push(`<text x="${x0 + 6}" y="28" font-size="10" font-family="Helvetica" fill="#7df9ff">${p.proposedSeries}${p.proposedMirror ? 'M' : ''} ${p.colours.upperWall}</text>`);
      // CV skyline polyline
      const pts = p.skyline.profile.map(([u, ym]) => `${Math.round(x0 + u * pw)},${Math.round(H - ym * ppm)}`).join(' ');
      svgParts.push(`<polyline points="${pts}" fill="none" stroke="#00ff88" stroke-width="1.8" opacity="0.85"/>`);
    }
    const svg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${svgParts.join('')}</svg>`);
    await sharp(stripImagePath).composite([{input: svg}]).png().toFile(gridPngOut);
  }

  return {
    face,
    width: W,
    height: H,
    pixelsPerMetre: ppm,
    heightM: strip.heightM,
    plots,
  };
}
