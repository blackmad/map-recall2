/**
 * Lean faces Round C 2-3: the skyline over each plot, the I/O of src/canalRecall/blockFace/lean/crownAnchor.ts. Per
 * plot, the top of the solid front (m over the strip foot) in columns every `stepM` across its span, on the strip
 * (sky: blown white, unsaturated; thin branches are no top, crownTops.ts' rule) and on a compiled render (sky: the
 * render's flat sky colour). A column's top is the median over ±`bandM`.
 *
 *   node --import tsx scripts/block-face/lean/skyline.ts --face=<id> --dir=<round dir> [--anchor=<dir>]   (prints the profiles)
 */
import fs from 'node:fs';
import path from 'node:path';
import {readRaw, type Raw} from './windowSize.ts';
import {restoreAnchorCrowns, settleGableApex, settleStripDormers, type CrownSettled, type PlotSkylines, type Skyline} from '../../../src/canalRecall/blockFace/lean/crownAnchor.ts';
import {designsFromIntent, type FaceDesigns} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import {settleRidgeCap, type RidgeSkylines} from '../../../src/canalRecall/blockFace/lean/ridgeCap.ts';
import {settleGableCount} from '../../../src/canalRecall/blockFace/lean/gableCount.ts';
import {spanCamera, type StripCamera} from '../../../src/canalRecall/blockFace/lean/stripProjection.ts';

/** Round E 1: each strip span's camera (stripProjection.ts), for the settles that compare in the strip's projection. */
export function stripCameras(strip: {cameraHeightM?: number; spans?: {pandId: string; panoramas?: {distanceM: number; obliquityDeg: number}[]}[]}): Map<string, StripCamera> {
  return new Map((strip.spans ?? []).flatMap(sp => { const c = sp.panoramas ? spanCamera({panoramas: sp.panoramas}, strip.cameraHeightM) : null; return c ? [[sp.pandId, c] as [string, StripCamera]] : []; }));
}

export const SKYLINE = {skyLuma: 212, skySpread: 40, renderSky: [159, 184, 207] as const, renderTol: 8, runM: 0.3, solid: 0.8, bandM: 0.06, stepM: 0.1} as const;

export function skyline(raw: Raw, px: [number, number], ppm: number, kind: 'strip' | 'render', c = SKYLINE): Skyline {
  const H = raw.height / ppm, run = Math.round(c.runM * ppm);
  const sky = (x: number, y: number) => {
    const o = (y * raw.width + x) * 3, r = raw.rgb[o], g = raw.rgb[o + 1], b = raw.rgb[o + 2];
    if (kind === 'render') return Math.abs(r - c.renderSky[0]) <= c.renderTol && Math.abs(g - c.renderSky[1]) <= c.renderTol && Math.abs(b - c.renderSky[2]) <= c.renderTol;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b >= c.skyLuma && Math.max(r, g, b) - Math.min(r, g, b) < c.skySpread;
  };
  const colTop = (x: number): number | null => {
    if (x < 0 || x >= raw.width) return null;
    for (let y = 0; y + run < raw.height; y++) {
      if (sky(x, y)) continue;
      let solid = 0;
      for (let k = 0; k < run; k++) if (!sky(x, y + k)) solid++;
      if (solid >= c.solid * run) return H - y / ppm;
    }
    return null;
  };
  const tops: (number | null)[] = [], b = Math.max(1, Math.round(c.bandM * ppm)), step = c.stepM * ppm;
  for (let x = px[0] + step / 2; x < px[1]; x += step) {
    const v: number[] = [];
    for (let xx = Math.round(x) - b; xx <= Math.round(x) + b; xx++) { const t = colTop(xx); if (t !== null) v.push(t); }
    v.sort((p, q) => p - q);
    tops.push(v.length >= b ? +v[v.length >> 1].toFixed(2) : null);
  }
  return {tops, stepM: c.stepM};
}

/**
 * Per skyline column, the share of pixels over the cornice band [eaves + 0.4, eaves + 2.2] m with a luma step over
 * `edgeLuma` to the pixel right or below: a white dormer against a blown sky reads as sky on the skyline, its outline
 * and panes do not (dormerTop.ts' rule; hooch-8-22).
 */
export function bandEdges(raw: Raw, px: [number, number], ppm: number, eavesM: number, edgeLuma = 15, c = SKYLINE): number[] {
  const H = raw.height / ppm, L = (x: number, y: number) => { const o = (y * raw.width + x) * 3; return 0.2126 * raw.rgb[o] + 0.7152 * raw.rgb[o + 1] + 0.0722 * raw.rgb[o + 2]; };
  const y0 = Math.max(0, Math.round((H - eavesM - 2.2) * ppm)), y1 = Math.min(raw.height - 1, Math.round((H - eavesM - 0.4) * ppm));
  const out: number[] = [], step = c.stepM * ppm;
  for (let x = px[0] + step / 2; x < px[1]; x += step) {
    let n = 0, e = 0;
    for (let xx = Math.round(x - step / 2); xx < Math.round(x + step / 2) && xx + 1 < raw.width; xx++) for (let y = y0; y < y1; y++) { n++; const l = L(xx, y); if (Math.abs(L(xx + 1, y) - l) > edgeLuma || Math.abs(L(xx, y + 1) - l) > edgeLuma) e++; }
    out.push(n ? +(e / n).toFixed(3) : 0);
  }
  return out;
}

/**
 * Round D (hooch-8-22): per skyline column, the share of pixels over the same cornice band that are not blown white sky
 * (luma under `blownLuma` or saturated). A white dormer against a blown sky is no bump on the skyline and has few hard
 * edges, but its off-white body, frame, panes and shadow fill the band (0.15-0.35 on hooch's dormer spans against
 * 0.0-0.1 of open sky beside them).
 */
export function bandFill(raw: Raw, px: [number, number], ppm: number, eavesM: number, blownLuma = 235, c = SKYLINE): number[] {
  const H = raw.height / ppm, y0 = Math.max(0, Math.round((H - eavesM - 2.2) * ppm)), y1 = Math.min(raw.height - 1, Math.round((H - eavesM - 0.4) * ppm));
  const out: number[] = [], step = c.stepM * ppm;
  for (let x = px[0] + step / 2; x < px[1]; x += step) {
    let n = 0, f = 0;
    for (let xx = Math.round(x - step / 2); xx < Math.round(x + step / 2) && xx < raw.width; xx++) for (let y = y0; y < y1; y++) {
      const o = (y * raw.width + xx) * 3, r = raw.rgb[o], g = raw.rgb[o + 1], b = raw.rgb[o + 2];
      n++;
      if (0.2126 * r + 0.7152 * g + 0.0722 * b < blownLuma || Math.max(r, g, b) - Math.min(r, g, b) >= c.skySpread) f++;
    }
    out.push(n ? +(f / n).toFixed(3) : 0);
  }
  return out;
}

/** Every plot's skyline on one image. */
export function skylines(raw: Raw, plots: {pandId: string; px: [number, number]}[], ppm: number, kind: 'strip' | 'render'): Map<string, Skyline> {
  return new Map(plots.map(p => [p.pandId, skyline(raw, p.px, ppm, kind)]));
}

/** A previous accepted run to anchor on: its intent and its render (review/model-ortho.png). */
export interface CrownAnchorDir { dir: string }

/**
 * The three roofline settles (crownAnchor.ts) on a compiled round: skylines of the strip, the round's render and the
 * anchor's render; anchor restore first, then the apex, then dormers. `roofSeen` from the front read (undefined: no read).
 * `cameras` (stripCameras): the ridge cap compares the drawn roof as the strip's camera sees it (Round E 1); absent: plumb.
 */
export async function crownSettlesFromRound(strip: Raw, a: {plots: {pandId: string; px: [number, number]; roofMaxM?: number | null}[]; ppm: number; fd: FaceDesigns; runDir: string; anchor?: string; roofSeen: (pandId: string) => boolean | undefined; only?: ('anchor' | 'count' | 'apex' | 'ridge' | 'dormers')[]; cameras?: ReadonlyMap<string, StripCamera>}): Promise<CrownSettled[]> {
  const report = JSON.parse(fs.readFileSync(path.join(a.runDir, 'report.json'), 'utf8'));
  const model = await readRaw(path.join(a.runDir, 'review', 'model-ortho.png'));
  const anchorPng = a.anchor ? path.join(a.anchor, 'review', 'model-ortho.png') : undefined;
  const anchorRaw = anchorPng && fs.existsSync(anchorPng) && fs.existsSync(path.join(a.anchor!, 'intent.json')) ? await readRaw(anchorPng) : undefined;
  const anchorFd = anchorRaw ? designsFromIntent(JSON.parse(fs.readFileSync(path.join(a.anchor!, 'intent.json'), 'utf8'))) : undefined;
  const sky: RidgeSkylines[] = a.plots.flatMap(p => {
    const pp = (report.perPand ?? []).find((x: any) => x.pand === p.pandId), e = pp?.eavesM, top = (pp?.storeyHeightsM as number[] | undefined)?.at(-1);
    if (typeof e !== 'number' || anchorRaw && anchorRaw.width !== strip.width) return [];
    return [{pandId: p.pandId, eavesM: e, roofMaxM: p.roofMaxM ?? null, stripTopM: strip.height / a.ppm, strip: {...skyline(strip, p.px, a.ppm, 'strip'), edges: bandEdges(strip, p.px, a.ppm, e), fill: bandFill(strip, p.px, a.ppm, e)}, drawn: skyline(model, p.px, a.ppm, 'render'), ...(anchorRaw ? {anchor: skyline(anchorRaw, p.px, a.ppm, 'render')} : {}), ...(typeof top === 'number' ? {topStoreyM: top} : {}), ...(a.cameras?.get(p.pandId) ? {camera: a.cameras.get(p.pandId)!, ...(typeof (a.fd.continuity as {roof?: {pitchDeg?: number}} | undefined)?.roof?.pitchDeg === 'number' ? {pitchDeg: (a.fd.continuity as {roof: {pitchDeg: number}}).roof.pitchDeg} : {})} : {})}];
  });
  const on = (k: 'anchor' | 'count' | 'apex' | 'ridge' | 'dormers') => !a.only || a.only.includes(k);
  const out: CrownSettled[] = [];
  if (anchorFd && on('anchor')) out.push(...restoreAnchorCrowns(a.fd, anchorFd, sky));
  // Round D 2 (gableCount.ts): twin gables the draw made one, split back from the strip's peaks.
  if (on('count')) out.push(...settleGableCount(a.fd, sky).map(x => ({...x, settle: 'count' as const})));
  // A restored or re-counted crown's skyline is not this render's: its apex is not read again on it.
  const restored = new Set(out.filter(x => x.drawn).flatMap(x => x.pands));
  if (on('apex')) out.push(...settleGableApex(a.fd, sky.filter(s => !restored.has(s.pandId))));
  // Round D 1 (ridgeCap.ts): the roof under a measured gable stays under the strip's shoulders.
  if (on('ridge')) out.push(...settleRidgeCap(a.fd, sky).map(x => ({pands: x.pands, receipt: x.receipt, drawn: x.drawn, settle: 'ridge' as const})));
  if (on('dormers')) out.push(...settleStripDormers(a.fd, sky.filter(s => !restored.has(s.pandId)), {roofSeen: a.roofSeen, anchor: anchorFd}));
  return out;
}

if (process.argv[1]?.endsWith('lean/skyline.ts')) {
  const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, dir = arg('dir')!;
  const strip = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'strip.json'), 'utf8'));
  const s = await readRaw(path.join('staging/block-face', face, 'strip.jpg')), m = await readRaw(path.join(dir, 'review', 'model-ortho.png'));
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  for (const sp of strip.spans) {
    const e = report.perPand.find((p: any) => p.pand === sp.pandId)?.eavesM ?? 0;
    const f = (t: (number | null)[]) => t.map(v => v === null ? '  .' : String(Math.round((v - e) * 10)).padStart(3)).join('');
    console.log(`${sp.pandId.slice(-6)} eaves ${e.toFixed(2)} (dm over the eaves)\n  strip ${f(skyline(s, sp.px, strip.pixelsPerMetre, 'strip').tops)}\n  model ${f(skyline(m, sp.px, strip.pixelsPerMetre, 'render').tops)}`);
  }
}
