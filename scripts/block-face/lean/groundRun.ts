/**
 * Lean faces, ground run I/O (src/canalRecall/blockFace/lean/groundRun.ts): per plot the strip's ground band colour (the
 * row medians over the top of the drawn ground storey, the fascia zone) and the line where that band ends.
 *
 *   node --import tsx scripts/block-face/lean/groundRun.ts --face=<id> --dir=<round dir>   (dry run: prints the settlement)
 */
import fs from 'node:fs';
import path from 'node:path';
import {settleGroundRuns, type GroundPlot, type GroundRead, type Rgb} from '../../../src/canalRecall/blockFace/lean/groundRun.ts';
import type {FaceDesigns} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import {designsFromIntent, expandToIntent} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import type {BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {readRaw, type Raw} from './windowSize.ts';

const lum = (c: Rgb) => c[0] + c[1] + c[2];
/** Another finish: a luminance ratio out of `[0.7, 1.5]` (sun and shade on one stucco stay inside) or another hue. */
const otherFinish = (c: Rgb, band: Rgb) => { const k = lum(c) / Math.max(1, lum(band)); const hue = Math.hypot(...([0, 1, 2] as const).map(j => c[j] / Math.max(1, lum(c)) - band[j] / Math.max(1, lum(band)))); return k < 0.7 || k > 1.5 || hue > 0.06; };
const med = (v: Rgb[]): Rgb | null => {
  if (!v.length) return null;
  const m = (k: 0 | 1 | 2) => { const s = v.map(x => x[k]).sort((a, b) => a - b); return s[s.length >> 1]; };
  return [m(0), m(1), m(2)];
};

/** One plot's ground read: row medians across the inner 80 % of its span, every 5 cm. */
export function groundRead(raw: Raw, px: [number, number], ppm: number, groundTopM: number): GroundRead {
  const H = raw.height / ppm, x0 = Math.round(px[0] + 0.1 * (px[1] - px[0])), x1 = Math.round(px[1] - 0.1 * (px[1] - px[0]));
  const row = (yM: number): Rgb | null => {
    const y = Math.round((H - yM) * ppm);
    if (y < 0 || y >= raw.height) return null;
    const v: Rgb[] = [];
    for (let x = x0; x < x1; x += 2) { const o = (y * raw.width + x) * 3, c: Rgb = [raw.rgb[o], raw.rgb[o + 1], raw.rgb[o + 2]]; if (c[0] + c[1] + c[2] >= 15) v.push(c); }
    return v.length * 4 >= (x1 - x0) / 2 ? med(v) : null;
  };
  const band: Rgb[] = [];
  for (let y = 0.75 * groundTopM; y <= 0.95 * groundTopM; y += 0.05) { const c = row(y); if (c) band.push(c); }
  const colour = band.length >= 3 ? med(band) : null;
  if (!colour) return {colour: null, topM: null};
  // The band ends where 0.3 m of rows running read another finish (painted lettering on the fascia is shorter).
  let off = 0;
  for (let y = 0.85 * groundTopM; y <= groundTopM + 1.5; y += 0.05) {
    const c = row(y);
    if (c && otherFinish(c, colour)) { if (++off === 6) return {colour, topM: Math.round((y - 0.25) * 100) / 100}; }
    else off = 0;
  }
  return {colour, topM: null};
}

export function groundReads(raw: Raw, a: {plots: {pandId?: string; px: [number, number]}[]; ppm: number; fc: {fronts?: {storeyHeightsM?: number[]; groundStoreys?: number}[]}[]}): {plots: GroundPlot[]; reads: (GroundRead | null)[]} {
  const plots: GroundPlot[] = [], reads: (GroundRead | null)[] = [];
  a.plots.forEach((p, i) => {
    const f = a.fc[i]?.fronts?.[0], h = f?.storeyHeightsM ?? [];
    plots.push({pandId: p.pandId ?? '', design: '', storeyHeightsM: h, groundStoreys: f?.groundStoreys ?? 1});
    reads.push(h.length ? groundRead(raw, p.px, a.ppm, h[0]) : null);
  });
  return {plots, reads};
}

if (process.argv[1]?.endsWith('lean/groundRun.ts')) {
  const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, dir = arg('dir')!;
  const strip = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'strip.json'), 'utf8'));
  const raw = await readRaw(path.join('staging/block-face', face, 'strip.jpg'));
  const fc = JSON.parse(fs.readFileSync(path.join(dir, 'review', 'facade-compare.json'), 'utf8'));
  const intent = JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8')) as BlockFaceIntent;
  const fd: FaceDesigns = designsFromIntent(intent);
  const {plots, reads} = groundReads(raw, {plots: strip.spans, ppm: strip.pixelsPerMetre, fc});
  reads.forEach((r, i) => console.log(`${i + 1} ${fd.plots[i]?.pandId.slice(-6)} drawn ${plots[i].storeyHeightsM[0]?.toFixed(2)} colour ${r?.colour?.join(',')} top ${r?.topM}`));
  for (const s of settleGroundRuns(fd, plots, reads)) console.log(s.receipt);
  const out = arg('out');
  if (out) fs.writeFileSync(out, JSON.stringify(expandToIntent(fd), null, 2) + '\n');
}
