/**
 * Lean faces, the foot read (src/canalRecall/blockFace/lean/entrance.ts): one model call per face over ruler crops of
 * the lower 5.5 m (three plots an image), naming each plot's entrance, door sill and head, base finish and top, and the
 * first window row's sill. Cached by the model-call layer; subscription only.
 *
 *   node --import tsx scripts/block-face/lean/foot-read.ts --face=<id> [--ledger-face=<id>]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type {FaceFacts} from '../../../src/canalRecall/blockFace/lean/facts.ts';
import {FOOT_READ_SCHEMA, FOOT_READ_SYSTEM, footReadPrompt, type FootReadAnswer, type FootReadPlot} from '../../../src/canalRecall/blockFace/lean/entrance.ts';
import {modelCall, type Usage} from '../../lib/modelCall.ts';
import {LEAN_OUT} from './facts.ts';

const BG = {r: 31, g: 35, b: 40};
/** The crop's top over the pavement (m). */
export const FOOT_TOP_M = 5.5;

export async function footReadImages(ff: FaceFacts, outDir: string): Promise<{path: string; what: string}[]> {
  fs.mkdirSync(outDir, {recursive: true});
  const {width: W, height: H} = ff.strip, ppm = ff.pixelsPerMetre;
  const y0 = Math.max(0, Math.round(H - FOOT_TOP_M * ppm)), cropH = H - y0;
  const k = Math.max(1, Math.min(3, 520 / cropH)), outH = Math.round(cropH * k), margin = 64, label = 34;
  const out: {path: string; what: string}[] = [];
  for (let g = 0; g < ff.plots.length; g += 3) {
    const group = ff.plots.slice(g, g + 3), a = Math.max(0, group[0].px[0] - 12), b = Math.min(W, group.at(-1)!.px[1] + 12);
    const w = Math.round((b - a) * k), total = w + margin * 2;
    const img = await sharp(ff.strip.image).extract({left: a, top: y0, width: b - a, height: cropH}).resize(w, outH).png().toBuffer();
    let svg = `<svg width="${total}" height="${outH + label}" xmlns="http://www.w3.org/2000/svg">`;
    for (let m = 0; m <= FOOT_TOP_M + 1e-6; m += 0.25) {
      const row = H - m * ppm - y0, y = label + row * k;
      if (row < 4 || row > cropH) continue;
      const whole = Math.abs(m - Math.round(m)) < 1e-6, half = Math.abs(m * 2 - Math.round(m * 2)) < 1e-6;
      svg += `<line x1="${margin}" x2="${margin + w}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#00e5ff" stroke-opacity="${whole ? 0.8 : half ? 0.5 : 0.3}" stroke-width="${whole ? 1.6 : 1}"/>`;
      if (half) for (const x of [4, margin + w + 4]) svg += `<text x="${x}" y="${(y + 5).toFixed(1)}" font-size="${whole ? 15 : 12}" font-family="Helvetica" fill="${whole ? '#fff' : '#9fdfff'}">${m.toFixed(1)}</text>`;
    }
    for (const [i, p] of group.entries()) {
      const x0 = margin + (p.px[0] - a) * k, x1 = margin + (p.px[1] - a) * k;
      svg += `<line x1="${x0.toFixed(1)}" x2="${x0.toFixed(1)}" y1="${label}" y2="${label + outH}" stroke="#ff2d55" stroke-width="2"/>`;
      svg += `<text x="${((x0 + x1) / 2 - 30).toFixed(1)}" y="24" font-size="20" font-family="Helvetica" fill="#fff">plot ${g + i + 1}</text>`;
    }
    svg += '</svg>';
    const file = path.join(outDir, `foot-read-${g + 1}-${g + group.length}.png`);
    await sharp({create: {width: total, height: outH + label, channels: 3, background: BG}}).composite([{input: img, left: margin, top: label}, {input: Buffer.from(svg), left: 0, top: 0}]).png().toFile(file);
    out.push({path: file, what: `the lower ${FOOT_TOP_M} m of plots ${g + 1}-${g + group.length} with the height ruler`});
  }
  return out;
}

export interface FootReadResult { plots: Map<string, FootReadPlot>; error?: string; usage: Usage; cached: boolean }

export async function footRead(ff: FaceFacts, o: {model?: string; ledgerFace?: string; faceCapTokens?: number} = {}): Promise<FootReadResult> {
  const images = await footReadImages(ff, path.resolve(LEAN_OUT, ff.face, 'foot-read'));
  const r = await modelCall<FootReadAnswer>({backend: 'claude', model: o.model ?? 'claude-sonnet-5-5', system: FOOT_READ_SYSTEM, schema: FOOT_READ_SCHEMA as object,
    prompt: footReadPrompt({street: ff.street, plots: ff.plots.length, images: images.map(i => i.what)}), images: images.map(i => i.path), stage: 'foot-read', face: o.ledgerFace ?? ff.face, faceCapTokens: o.faceCapTokens, timeoutMs: 600_000});
  const plots = new Map<string, FootReadPlot>();
  if (r.ok && Array.isArray(r.value?.plots)) for (const p of r.value.plots) if (ff.plots[p.n - 1]) plots.set(ff.plots[p.n - 1].pandId, p);
  return {plots, ...(r.ok ? {} : {error: r.error ?? 'no answer'}), usage: r.usage, cached: r.cached};
}

if (process.argv[1]?.endsWith('lean/foot-read.ts')) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const {faceFacts} = await import('./facts.ts');
  const ff = await faceFacts(arg('face')!);
  const r = await footRead(ff, {ledgerFace: arg('ledger-face')});
  if (r.error) throw Error(r.error);
  for (const [p, f] of r.plots) console.log(p.slice(-6), JSON.stringify(f));
  console.log(`tokens ${r.usage.total}${r.cached ? ' (cached)' : ''}`);
}
