/**
 * Lean face pipeline, round 3, stage 5b (compare loop) I/O: per plot, photo | render | overlay at the same scale (two
 * plots an image, plus the whole face photo over render), one fresh-context call with the face's current designs and the
 * kit digest, and the typed patch list applied by src/canalRecall/blockFace/lean/comparePatch.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {applyPatches, describeForPatch, PATCH_SCHEMA, PATCH_SYSTEM, patchPrompt, type PatchAnswer, type PatchOutcome} from '../../../src/canalRecall/blockFace/lean/comparePatch.ts';
import type {FaceDesigns} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import {modelCall, type Backend, type Usage} from '../../lib/modelCall.ts';
import {DIGEST} from './author.ts';
import {compactDigest, keysOf} from '../../../src/canalRecall/blockFace/lean/kitDigest.ts';

const BG = {r: 246, g: 247, b: 248};

export async function compareImages(a: {strip: string; modelOrtho: string; overlay: string; spans: [number, number][]; outDir: string; focus?: readonly number[]}): Promise<{path: string; what: string}[]> {
  fs.mkdirSync(a.outDir, {recursive: true});
  const meta = await sharp(a.strip).metadata(), W = meta.width!, H = meta.height!;
  const photo = await sharp(a.strip).removeAlpha().png().toBuffer();
  const model = await sharp(a.modelOrtho).resize(W, H, {fit: 'fill'}).removeAlpha().png().toBuffer();
  const overlay = await sharp(a.overlay).resize(W, H, {fit: 'fill'}).removeAlpha().png().toBuffer();
  const out: {path: string; what: string}[] = [];
  const ovW = Math.min(1800, W), ovH = Math.round(H * ovW / W);
  const ov = path.join(a.outDir, 'compare-overview.jpg');
  await sharp({create: {width: ovW, height: ovH * 2 + 8, channels: 3, background: BG}}).composite([
    {input: await sharp(photo).resize(ovW, ovH).png().toBuffer(), left: 0, top: 0},
    {input: await sharp(model).resize(ovW, ovH).png().toBuffer(), left: 0, top: ovH + 8}]).jpeg({quality: 85}).toFile(ov);
  out.push({path: ov, what: 'the whole face: photo on top, render below, same scale'});
  const zh = 640, k = zh / H;
  // Every plot two to an image, or (face round 7, a revise with `focus`) only the flagged plots, two to an image.
  const numbers = a.focus ? [...a.focus] : a.spans.map((_, i) => i + 1);
  for (let g = 0; g < numbers.length; g += 2) {
    const ns = numbers.slice(g, g + 2), tiles: sharp.OverlayOptions[] = [];
    let x = 0;
    for (const [n, [s0, s1]] of ns.map(n => [n, a.spans[n - 1]] as const)) {
      const left = Math.max(0, s0), w = Math.max(8, Math.min(W, s1) - left), tw = Math.round(w * k);
      const crop = async (img: Buffer) => sharp(img).extract({left, top: 0, width: w, height: H}).resize(tw, zh).png().toBuffer();
      const label = Buffer.from(`<svg width="${tw * 3 + 12}" height="30"><rect width="100%" height="30" fill="#1f2328"/><text x="8" y="21" font-size="18" font-family="Helvetica" fill="#fff">plot ${n}: photo | render | overlay</text></svg>`);
      tiles.push({input: label, left: x, top: 0}, {input: await crop(photo), left: x, top: 30}, {input: await crop(model), left: x + tw + 6, top: 30}, {input: await crop(overlay), left: x + 2 * (tw + 6), top: 30});
      x += tw * 3 + 12 + 28;
    }
    const consecutive = ns.length === 1 || ns[1] === ns[0] + 1, label = consecutive ? `${ns[0]}-${ns.at(-1)}` : ns.join(' and ');
    const file = path.join(a.outDir, `compare-plots-${ns[0]}-${ns.at(-1)}.jpg`);
    await sharp({create: {width: x, height: zh + 30, channels: 3, background: BG}}).composite(tiles).jpeg({quality: 85}).toFile(file);
    out.push({path: file, what: `plots ${label}, each as photo | render | overlay`});
  }
  return out;
}

export interface CompareResult { fd: FaceDesigns; answer?: PatchAnswer; outcomes: PatchOutcome[]; error?: string; usage: Usage; cached: boolean; images: string[] }

/** One compare round: images, one call, the patches applied (validator-checked, one at a time). */
export async function compareRound(fd: FaceDesigns, a: {street: string; strip: string; modelOrtho: string; overlay: string; spans: [number, number][]; outDir: string; round: number; judge?: string; revise?: {pass: number; of: number; skyPlots?: readonly number[]; repairs?: readonly string[]}; focus?: readonly number[]},
  o: {backend?: Backend; model?: string; ledgerFace: string; faceCapTokens?: number}): Promise<CompareResult> {
  const images = await compareImages(a);
  const r = await modelCall<PatchAnswer>({backend: o.backend ?? 'claude', model: o.model ?? 'claude-sonnet-5-5', system: PATCH_SYSTEM, schema: PATCH_SCHEMA as object,
    prompt: patchPrompt({street: a.street, plots: a.spans.length, images: images.map(i => i.what), designs: describeForPatch(fd), digest: a.revise ? compactDigest(DIGEST(), keysOf(fd.designs)) : DIGEST(), judge: a.judge, round: a.round, ...(a.revise ? {revise: a.revise} : {})}),
    images: images.map(i => i.path), stage: a.revise ? `revise-p${a.revise.pass}` : `compare-r${a.round}`, face: o.ledgerFace, faceCapTokens: o.faceCapTokens, timeoutMs: 900_000});
  if (!r.ok || !Array.isArray(r.value?.patches)) return {fd, outcomes: [], error: r.error ?? 'no answer', usage: r.usage, cached: r.cached, images: images.map(i => i.path)};
  const {fd: next, outcomes} = applyPatches(fd, r.value!.patches);
  fs.writeFileSync(path.join(a.outDir, a.revise ? `revise-p${a.revise.pass}.json` : `compare-r${a.round}.json`), JSON.stringify({answer: r.value, outcomes}, null, 1) + '\n');
  return {fd: next, answer: r.value, outcomes, usage: r.usage, cached: r.cached, images: images.map(i => i.path)};
}
