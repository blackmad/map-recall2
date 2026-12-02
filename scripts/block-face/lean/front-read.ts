/**
 * Lean face pipeline, round 3, stage 1b (front read) I/O: ruler-marked crops of the face's top, one model call per face
 * (src/canalRecall/blockFace/lean/frontRead.ts), then the plot facts take the read cornice as eaves (when plausible) and
 * the wall is re-fitted inside the read family on the face's white balance.
 *
 *   node --import tsx scripts/block-face/lean/front-read.ts --face=<id> [--model=claude-sonnet-5-5]   (prints the read)
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {stripExposure} from '../../../src/canalRecall/blockFace/lean/faceDefects.ts';
import {balancedFamilies, balancedFamily, eavesWithRead, readFields, FRONT_READ_SCHEMA, FRONT_READ_SYSTEM, frontReadPrompt, type FrontReadAnswer, type WallFamily} from '../../../src/canalRecall/blockFace/lean/frontRead.ts';
import type {FaceFacts} from '../../../src/canalRecall/blockFace/lean/facts.ts';
import {measureStripWallFit} from '../../../src/canalRecall/blockFace/stripPalette.ts';
import {measureWhiteBalance} from '../../../src/canalRecall/blockFace/stripWhiteBalance.ts';
import {balance, whiteGains} from '../../../src/canalRecall/blockFace/lean/colourPatch.ts';
import {rgbToLab} from '../../../src/canalRecall/look/brickTone.ts';
import {modelCall, type Backend, type Usage} from '../../lib/modelCall.ts';
import {LEAN_OUT, STAGING} from './facts.ts';

const BG = {r: 31, g: 35, b: 40};

/** Ruler crops: up to three plots an image, from the strip's top to 4.5 m under the lowest eaves, 0.5 m lines. */
export async function frontReadImages(ff: FaceFacts, outDir: string): Promise<{path: string; what: string}[]> {
  fs.mkdirSync(outDir, {recursive: true});
  const {width: W, height: H} = ff.strip, ppm = ff.pixelsPerMetre;
  const lowM = Math.max(2, Math.min(...ff.plots.map(p => Math.min(p.eaves.useM, p.eaves.bagM))) - 4.5);
  // The top: 3.5 m over the highest of the plots' eaves (skyline over branches excluded: it is what the read corrects).
  const highM = Math.min(H / ppm, Math.max(...ff.plots.map(p => Math.max(p.eaves.useM, p.eaves.bagM))) + 3.5);
  const y0 = Math.max(0, Math.round(H - highM * ppm)), y1 = Math.min(H, Math.round(H - lowM * ppm)), cropH = y1 - y0;
  const k = Math.max(1, Math.min(2.5, 700 / cropH)), outH = Math.round(cropH * k), margin = 64, label = 34;
  const out: {path: string; what: string}[] = [];
  for (let g = 0; g < ff.plots.length; g += 3) {
    const group = ff.plots.slice(g, g + 3), a = Math.max(0, group[0].px[0] - 12), b = Math.min(W, group.at(-1)!.px[1] + 12);
    const w = Math.round((b - a) * k), total = w + margin * 2;
    const img = await sharp(ff.strip.image).extract({left: a, top: y0, width: b - a, height: cropH}).resize(w, outH).png().toBuffer();
    let svg = `<svg width="${total}" height="${outH + label}" xmlns="http://www.w3.org/2000/svg">`;
    for (let m = Math.ceil(lowM * 2) / 2; m <= H / ppm; m += 0.5) {
      const row = H - m * ppm - y0, y = label + row * k;
      if (row < 4 || row > cropH) continue;
      const whole = Math.abs(m - Math.round(m)) < 1e-6;
      svg += `<line x1="${margin}" x2="${margin + w}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#00e5ff" stroke-opacity="${whole ? 0.85 : 0.5}" stroke-width="${whole ? 1.6 : 1}"/>`;
      for (const x of [4, margin + w + 4]) svg += `<text x="${x}" y="${(y + 5).toFixed(1)}" font-size="${whole ? 15 : 12}" font-family="Helvetica" fill="${whole ? '#fff' : '#9fdfff'}">${m.toFixed(1)}</text>`;
    }
    for (const [i, p] of group.entries()) {
      const x0 = margin + (p.px[0] - a) * k, x1 = margin + (p.px[1] - a) * k;
      svg += `<line x1="${x0.toFixed(1)}" x2="${x0.toFixed(1)}" y1="${label}" y2="${label + outH}" stroke="#ff2d55" stroke-width="2"/>`;
      svg += `<text x="${((x0 + x1) / 2 - 30).toFixed(1)}" y="24" font-size="20" font-family="Helvetica" fill="#fff">plot ${g + i + 1}</text>`;
    }
    svg += '</svg>';
    const file = path.join(outDir, `front-read-${g + 1}-${g + group.length}.png`);
    await sharp({create: {width: total, height: outH + label, channels: 3, background: BG}}).composite([{input: img, left: margin, top: label}, {input: Buffer.from(svg), left: 0, top: 0}]).png().toFile(file);
    out.push({path: file, what: `the tops of plots ${g + 1}-${g + group.length} with the height ruler`});
  }
  return out;
}

export interface FrontReadResult { answer?: FrontReadAnswer; error?: string; usage: Usage; cached: boolean; images: string[] }

export async function frontRead(ff: FaceFacts, o: {backend?: Backend; model?: string; ledgerFace?: string; faceCapTokens?: number} = {}): Promise<FrontReadResult> {
  const images = await frontReadImages(ff, path.resolve(LEAN_OUT, ff.face, 'front-read'));
  // Round 5: the whole face with the plot labels, for the gable, heads, ground, erker and column reads.
  const labelled = path.resolve(STAGING, ff.face, 'strip-labelled.png');
  if (fs.existsSync(labelled)) images.push({path: labelled, what: 'the whole face, plots numbered on the labels under the photo (gable, window heads, ground, erker, columns)'});
  const r = await modelCall<FrontReadAnswer>({backend: o.backend ?? 'claude', model: o.model ?? 'claude-sonnet-5-5', system: FRONT_READ_SYSTEM, schema: FRONT_READ_SCHEMA as object,
    prompt: frontReadPrompt({street: ff.street, plots: ff.plots.length, images: images.map(i => i.what)}), images: images.map(i => i.path), stage: 'front-read', face: o.ledgerFace ?? ff.face, faceCapTokens: o.faceCapTokens, timeoutMs: 600_000});
  if (!r.ok || !Array.isArray(r.value?.plots)) return {error: r.error ?? 'no answer', usage: r.usage, cached: r.cached, images: images.map(i => i.path)};
  return {answer: r.value, usage: r.usage, cached: r.cached, images: images.map(i => i.path)};
}

/**
 * Applies a front read to the plot facts (in place): eaves from the read cornice when plausible, the wall re-fitted
 * inside the read family on the face's white balance (a plot's own balance when it has one). Returns what changed.
 */
export async function applyFrontRead(ff: FaceFacts, answer: FrontReadAnswer): Promise<{n: number; eaves: [number, number]; wall: [string | null, string | null]; family: WallFamily; how?: string}[]> {
  const {data, info} = await sharp(ff.strip.image).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const rgb = new Uint8Array(data.buffer, data.byteOffset, data.length), W = info.width, H = info.height;
  const faceWb = measureWhiteBalance(rgb, W, H, ff.plots.map(p => p.px));
  // Round 13 (frontRead.ts balancedFamily): the eye's family checked against the wall balanced on the strip's white paint.
  const paintGains = whiteGains({rgb, width: W, height: H}, ff.pixelsPerMetre);
  const reads = ff.plots.map((_, i) => answer.plots.find(x => x.n === i + 1)?.family ?? 'painted');
  const families = balancedFamilies(ff.plots.map((p, i) => {
    const raw = measureStripWallFit({rgb, width: W, height: H, x0: p.px[0], x1: p.px[1], pixelsPerMetre: ff.pixelsPerMetre, eavesM: p.eaves.useM}, {});
    // Round 14: the wall region of the defect checks (1 m over the ground to 0.5 m under the eaves), for its clipping.
    const exposure = stripExposure({rgb, width: W, height: H, x0: p.px[0], x1: p.px[1], y0: H - (p.eaves.useM - 0.5) * ff.pixelsPerMetre, y1: H - ff.pixelsPerMetre});
    return raw ? balancedFamily(rgbToLab(balance([1, 3, 5].map(k => parseInt(raw.hex.slice(k, k + 2), 16)), paintGains)), reads[i], undefined, exposure) : null;
  }), reads);
  const changes = [];
  for (const [i, p] of ff.plots.entries()) {
    const read = answer.plots.find(x => x.n === i + 1);
    if (!read) continue;
    const before = p.eaves.useM, wallBefore = p.wall?.hex ?? null;
    p.eaves = {...p.eaves, ...eavesWithRead(p.eaves, read.corniceM)};
    const {family, why: familyWhy} = families[i];
    p.family = family;
    p.gableOverFullWidth = read.gableOverFullWidth;
    const fields = readFields(read);
    if (fields) p.read = fields;
    const wf = measureStripWallFit({rgb, width: W, height: H, x0: p.px[0], x1: p.px[1], pixelsPerMetre: ff.pixelsPerMetre, eavesM: p.eaves.useM},
      {family, ...(faceWb.applied ? {gains: faceWb.gains} : {})});
    if (wf) p.wall = {hex: wf.hex, pick: wf.pick, brickSplit: wf.brickSplit, neutralised: wf.neutralised, pixels: wf.pixels, family: wf.family};
    changes.push({n: i + 1, eaves: [before, p.eaves.useM] as [number, number], wall: [wallBefore, p.wall?.hex ?? null] as [string | null, string | null], family, how: familyWhy ?? wf?.family?.how});
  }
  return changes;
}

if (process.argv[1]?.endsWith('lean/front-read.ts')) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const {faceFacts} = await import('./facts.ts');
  const ff = await faceFacts(arg('face')!);
  const r = await frontRead(ff, {model: arg('model'), ledgerFace: arg('ledger-face')});
  if (!r.answer) throw Error(r.error);
  for (const c of await applyFrontRead(ff, r.answer)) console.log(JSON.stringify(c));
  const {screenedHold} = await import('../../../src/canalRecall/blockFace/lean/frontRead.ts');
  console.log(`screen ${r.answer.plots.map(p => `${p.n}:${p.screen ?? '-'}`).join(' ')}; hold: ${screenedHold(r.answer.plots, ff.plots.map(p => p.pandId)) ?? 'none'}`);
  console.log(`tokens ${r.usage.total}${r.cached ? ' (cached)' : ''}`);
}
