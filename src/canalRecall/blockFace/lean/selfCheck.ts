/**
 * Lean face pipeline, stage 5 (self-check): numeric gates on a compiled candidate, pure.
 *
 * - Openings, counted from the strip independently of the author (design correction 2: review.ts compares the drawing
 *   with rows the author wrote, which is circular): the strip's upper window storeys and window columns per plot
 *   (measureFace), settled per design by consensus (a strip reading is noisy; a tree or a curtain moves one plot), against
 *   the rendered model's glazed openings per upper storey (review.ts facade-compare `measured.bands.upper`).
 * - Colour by numbers: strip wall over drawn wall in linear light per plot (look/chunkWallExposure's `stripOverDrawn`),
 *   face median inside 0.8-1.25; plus measureWallColour (photo vs render) per plot as a report.
 * - Eaves: the compiled eaves within 0.6 m of the strip's (the strip eaves the pipeline used).
 * - The compile's own gates and interference.
 */
import {srgbToLinear} from '../../look/sunny.ts';
import {LOW_DORMER_ROOF} from './reconcile.ts';

export const SELF_CHECK = {overDrawn: [0.8, 1.25] as const, eavesM: 0.6, consensus: 0.6} as const;

export interface CheckResult { id: string; pass: boolean; detail: string; design?: string; pands?: string[] }

const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
const mode = (v: number[]): {value: number; share: number} | null => {
  if (!v.length) return null;
  const c = new Map<number, number>(); for (const x of v) c.set(x, (c.get(x) ?? 0) + 1);
  const [value, n] = [...c].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  return {value, share: n / v.length};
};

export interface PlotReading { pandId: string; design: string; stripRows: number | null; stripCols: number | null; modelUpper: number[]; stripEavesM: number; modelEavesM: number;
  /** sRGB luma 0-255 of the strip wall (stripPalette, brick and >= 30 % wall) and of the wall the chunk draws head-on. */
  stripWallLuma: number | null; drawnWallLuma: number | null;
  /** Round 5: widths (m) of the strip's window-column runs, and the front read's confident count (cols, of which wide). */
  stripColWidthsM?: number[]; readCols?: {cols: number; wideCols: number};
  /** The upper-storey bays the intent itself draws. nassau-145-152 plot 4 draws 3 axes and the render count reads 4
   *  (facade-compare `bands.upper` [4, 4, 4] on a three-axis front): a plot passes when either count is in range. */
  drawnBays?: number }

/**
 * Round 5, false self-check holds (nassau-145-152 plots 2 and 4, schuyt-18-34 plot 1): the strip reads a wide two-light
 * window, or two windows close together, as one run, so its column count is a floor, not a count. Each run counts as
 * round(width / w0) windows at most, w0 = the face's median run width (a period window, 0.9 m on both faces). The front
 * read's confident count wins over the strip: [cols, cols + wideCols]. Returns the accepted range of drawn columns.
 */
export function columnRange(r: Pick<PlotReading, 'stripCols' | 'stripColWidthsM' | 'readCols'>, w0: number): {lo: number; hi: number; source: 'read' | 'strip-wide' | 'strip'} | null {
  if (r.readCols && r.readCols.cols > 0) return {lo: r.readCols.cols, hi: r.readCols.cols + Math.max(0, r.readCols.wideCols), source: 'read'};
  if (r.stripCols === null) return null;
  const extra = Number.isFinite(w0) && w0 > 0 && r.stripColWidthsM?.length === r.stripCols ? r.stripColWidthsM.reduce((s, w) => s + Math.max(0, Math.round(w / w0) - 1), 0) : 0;
  return {lo: r.stripCols, hi: r.stripCols + extra, source: extra ? 'strip-wide' : 'strip'};
}

/** Openings per design: the strip's consensus rows and columns against the model's (mode over the design's plots). */
export function openingChecks(r: PlotReading[]): CheckResult[] {
  const out: CheckResult[] = [];
  const w0 = median(r.flatMap(x => x.stripColWidthsM ?? []));
  for (const d of [...new Set(r.map(x => x.design))]) {
    const m = r.filter(x => x.design === d);
    const ranges = m.map(x => ({x, range: columnRange(x, w0), model: median(x.modelUpper)}));
    const widened = ranges.some(y => y.range && y.range.source !== 'strip');
    const rows = mode(m.map(x => x.stripRows).filter((v): v is number => v !== null)), cols = mode(m.map(x => x.stripCols).filter((v): v is number => v !== null));
    const mRows = mode(m.map(x => x.modelUpper.length)), mCols = mode(m.map(x => median(x.modelUpper)).filter(Number.isFinite));
    if (rows && rows.share >= SELF_CHECK.consensus && mRows) out.push({id: 'opening-rows', design: d, pass: rows.value === mRows.value, detail: `upper window storeys: strip ${rows.value} (${Math.round(rows.share * 100)} % of ${m.length} plots) vs model ${mRows.value}`, pands: m.map(x => x.pandId)});
    else out.push({id: 'opening-rows', design: d, pass: true, detail: `upper window storeys: strip unread or no consensus (${JSON.stringify(m.map(x => x.stripRows))}); not gated`});
    if (widened) {
      // Per plot: the drawn columns inside its accepted range (one column of slack from 5 up); gated when enough plots read.
      const read = ranges.filter(y => y.range && Number.isFinite(y.model));
      const inRange = (v: number | undefined, g: {lo: number; hi: number}) => v !== undefined && v >= g.lo - (g.lo >= 5 ? 1 : 0) && v <= g.hi + (g.hi >= 5 ? 1 : 0);
      const ok = read.filter(y => inRange(y.model, y.range!) || inRange(y.x.drawnBays, y.range!));
      const detail = `window columns: ${read.map(y => `${y.x.pandId.slice(-6)} ${y.range!.source} ${y.range!.lo === y.range!.hi ? y.range!.lo : `${y.range!.lo}-${y.range!.hi}`} vs model ${y.model}${y.x.drawnBays !== undefined && y.x.drawnBays !== y.model ? ` (intent ${y.x.drawnBays})` : ''}`).join('; ')}`;
      if (read.length && read.length / m.length >= SELF_CHECK.consensus) out.push({id: 'opening-cols', design: d, pass: ok.length / read.length >= SELF_CHECK.consensus, detail, pands: m.map(x => x.pandId)});
      else out.push({id: 'opening-cols', design: d, pass: true, detail: `${detail}; too few plots read, not gated`});
    } else if (cols && cols.share >= SELF_CHECK.consensus && mCols) out.push({id: 'opening-cols', design: d, pass: Math.abs(cols.value - mCols.value) <= (cols.value >= 5 ? 1 : 0), detail: `window columns: strip ${cols.value} (${Math.round(cols.share * 100)} %) vs model ${mCols.value}`, pands: m.map(x => x.pandId)});
    else out.push({id: 'opening-cols', design: d, pass: true, detail: `window columns: strip unread or no consensus (${JSON.stringify(m.map(x => x.stripCols))}); not gated`});
  }
  return out;
}

/** Strip wall over drawn wall (linear light) per plot, and the face median against 0.8-1.25. */
export function colourCheck(r: PlotReading[]): CheckResult & {ratios: Record<string, number>; median: number} {
  const ratios: Record<string, number> = {};
  for (const x of r) if (x.stripWallLuma !== null && x.drawnWallLuma !== null && x.drawnWallLuma > 0) ratios[x.pandId] = +(srgbToLinear(x.stripWallLuma) / srgbToLinear(x.drawnWallLuma)).toFixed(3);
  const med = median(Object.values(ratios));
  const [lo, hi] = SELF_CHECK.overDrawn;
  return {id: 'colour', pass: !Number.isFinite(med) || (med >= lo && med <= hi), detail: Number.isFinite(med) ? `strip over drawn (linear) median ${med.toFixed(3)} (${Object.keys(ratios).length} plots), bar ${lo}-${hi}` : 'no brick plot to measure', ratios, median: med};
}

export function eavesChecks(r: PlotReading[]): CheckResult[] {
  const bad = r.filter(x => Math.abs(x.modelEavesM - x.stripEavesM) > SELF_CHECK.eavesM);
  return [{id: 'eaves', pass: !bad.length, detail: bad.length ? bad.map(x => `${x.pandId.slice(-6)} model ${x.modelEavesM} vs strip ${x.stripEavesM}`).join('; ') : `every plot within ${SELF_CHECK.eavesM} m of the strip eaves`, pands: bad.map(x => x.pandId)}];
}

/**
 * Code patch for colour: scale the design walls so the drawn wall's linear luma meets the strip's (the median ratio),
 * keeping hue and chroma ratio. Returns the new hex.
 */
export function scaleWall(hex: string, linearRatio: number): string {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const lin = c.map(v => srgbToLinear(v) * linearRatio);
  const toS = (l: number) => { const v = l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055; return Math.round(Math.max(0, Math.min(1, v)) * 255); };
  return '#' + lin.map(toS).map(v => v.toString(16).padStart(2, '0')).join('');
}

/**
 * Per-plot wall patch from the render (round 2): where facade-compare finds a plot's drawn wall off the photo in hue,
 * chroma or lightness, scale the plot's brick channel by channel in linear light by photo over render on the same wall
 * pixels (each ratio clamped to 0.6..1.6). nassau-145-152 plot 5: the wall fit read the warm red-brown brick as olive
 * (#797053) and the shared design palette drew it grey-olive; the render-measured ratio brings it back.
 */
export function wallTowardPhoto(hex: string, photo: number[], model: number[]): string {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const toS = (l: number) => { const v = l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055; return Math.round(Math.max(0, Math.min(1, v)) * 255); };
  return '#' + c.map((v, k) => {
    const r = Math.max(0.6, Math.min(1.6, srgbToLinear(photo[k]) / Math.max(1e-4, srgbToLinear(model[k]))));
    return toS(srgbToLinear(v) * r);
  }).map(v => v.toString(16).padStart(2, '0')).join('');
}

/**
 * Round 6, dormers in the sky (hals-69-79): every pand's highest drawn dormer top against the roof top it stands on
 * (compile perPand `dormers`: a front roof's crown line, else the 3DBAG max). A dormer over its roof's top stands in the
 * air in the front view. Fails the face when any dormer stands more than `SELF_CHECK_DORMER_M` over its roof.
 */
export const SELF_CHECK_DORMER_M = 0.05;
/**
 * lennepkade-1-17 (2026-12-01): the author read a low roof (pitchDeg <= 35, rise <= 0.4, no dormerFloor; the same bound
 * reconcile.ts keeps, LOW_DORMER_ROOF) and the strip shows sky beside every dormer. Such a dormer passes when its top
 * stays within `toFactsM` of the 3DBAG max: the measured building reaches it, so it is the dormer, not air. hals-69-79
 * stated no pitch and still holds.
 */
export const STATED_LOW_ROOF = {...LOW_DORMER_ROOF, toFactsM: 1};
type DormerRecord = {topM: number; roofTopM: number; factsMaxM?: number; statedRoof?: {pitchDeg?: number; rise?: number; dormerFloor?: boolean}};
const proudOnLowRoof = (d: DormerRecord) => {
  const r = d.statedRoof;
  return !!r && r.pitchDeg !== undefined && r.pitchDeg <= STATED_LOW_ROOF.maxPitchDeg && (r.rise ?? 0) <= STATED_LOW_ROOF.maxRise && !r.dormerFloor
    && d.factsMaxM !== undefined && d.topM <= d.factsMaxM + STATED_LOW_ROOF.toFactsM;
};
/** `seen` (round 18): pands whose dormers the strip shows standing as high as drawn; they stand over their roof in the photo too. */
export function dormersOnRoofCheck(perPand: {pand: string; dormers?: DormerRecord}[], seen: ReadonlySet<string> = new Set()): CheckResult {
  const withD = perPand.filter(p => p.dormers), over = withD.filter(p => p.dormers!.topM > p.dormers!.roofTopM + SELF_CHECK_DORMER_M && ![...seen].some(s => s === p.pand || s.endsWith(p.pand)));
  const bad = over.filter(p => !proudOnLowRoof(p.dormers!)), proud = over.filter(p => proudOnLowRoof(p.dormers!));
  const note = proud.length ? `; ${proud.length} proud over a stated low roof, within the 3DBAG max (${proud.map(p => p.pand.slice(-6)).join(', ')})` : '';
  return {id: 'dormers-on-roof', pass: !bad.length, pands: bad.map(p => p.pand),
    detail: !withD.length ? 'no dormers drawn' : bad.length ? `dormers over their roof: ${bad.map(p => `${p.pand.slice(-6)} dormer top ${p.dormers!.topM} m, roof ${p.dormers!.roofTopM} m`).join('; ')}${note}` : `${withD.length} dormered pands, every dormer under its roof's top${note}`};
}
