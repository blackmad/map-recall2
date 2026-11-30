/**
 * Lean face pipeline, stage 6 (judge) I/O: per-plot zoom crops (photo | render of the same span, three plots an image,
 * plus one overview of the whole face) and one fresh-context call (src/canalRecall/blockFace/lean/judge.ts).
 *
 *   node --import tsx scripts/block-face/lean/judge.ts --face=<id> --strip=<strip.jpg> --model-ortho=<png> [--model=...]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {JUDGE_SCHEMA, JUDGE_SYSTEM, faceVerdict, judgePrompt, type JudgeAnswer} from '../../../src/canalRecall/blockFace/lean/judge.ts';
import {modelCall, type Backend, type Usage} from '../../lib/modelCall.ts';

export interface JudgeInput { face: string; street: string; strip: string; modelOrtho: string; spans: [number, number][]; outDir: string }
export interface JudgeResult { verdict: 'pass' | 'hold'; tags: string[]; holds: number[]; answer?: JudgeAnswer; error?: string; usage: Usage; cached: boolean; images: string[]; imageSet?: {path: string; what: string}[] }

const BG = {r: 246, g: 247, b: 248};

/** Builds the judge's images: one overview (photo over render) and zoom pairs, three plots an image. */
export async function judgeImages(j: JudgeInput): Promise<{path: string; what: string}[]> {
  fs.mkdirSync(j.outDir, {recursive: true});
  const meta = await sharp(j.strip).metadata(), W = meta.width!, H = meta.height!;
  const model = await sharp(j.modelOrtho).resize(W, H, {fit: 'fill'}).removeAlpha().png().toBuffer();
  const photo = await sharp(j.strip).removeAlpha().png().toBuffer();
  const out: {path: string; what: string}[] = [];
  const ovW = Math.min(1800, W), ovH = Math.round(H * ovW / W);
  const ov = path.join(j.outDir, 'judge-overview.jpg');
  await sharp({create: {width: ovW, height: ovH * 2 + 8, channels: 3, background: BG}}).composite([
    {input: await sharp(photo).resize(ovW, ovH).png().toBuffer(), left: 0, top: 0},
    {input: await sharp(model).resize(ovW, ovH).png().toBuffer(), left: 0, top: ovH + 8}]).jpeg({quality: 85}).toFile(ov);
  out.push({path: ov, what: 'the whole face: the photo on top, the model below, same scale'});
  const zh = 720, k = zh / H;
  for (let g = 0; g < j.spans.length; g += 3) {
    const group = j.spans.slice(g, g + 3), tiles: sharp.OverlayOptions[] = [];
    let x = 0;
    for (const [n, [a, b]] of group.map((s, i) => [g + i + 1, s] as const)) {
      const w = Math.max(8, Math.min(W, b) - Math.max(0, a)), tw = Math.round(w * k);
      const crop = async (img: Buffer) => sharp(img).extract({left: Math.max(0, a), top: 0, width: w, height: H}).resize(tw, zh).png().toBuffer();
      const label = Buffer.from(`<svg width="${tw * 2 + 6}" height="30"><rect width="100%" height="30" fill="#1f2328"/><text x="8" y="21" font-size="18" font-family="Helvetica" fill="#fff">plot ${n}: photo | model</text></svg>`);
      tiles.push({input: label, left: x, top: 0}, {input: await crop(photo), left: x, top: 30}, {input: await crop(model), left: x + tw + 6, top: 30});
      x += tw * 2 + 6 + 24;
    }
    const file = path.join(j.outDir, `judge-plots-${g + 1}-${g + group.length}.jpg`);
    await sharp({create: {width: x, height: zh + 30, channels: 3, background: BG}}).composite(tiles).jpeg({quality: 85}).toFile(file);
    out.push({path: file, what: `plots ${g + 1}-${g + group.length}, each as photo | model side by side`});
  }
  return out;
}

export async function judgeFace(j: JudgeInput, o: {backend?: Backend; model?: string; stage?: string; ledgerFace?: string; sample?: number; images?: {path: string; what: string}[]} = {}): Promise<JudgeResult> {
  // A later sample (stageVerdict rule 7) reuses the first sample's images: same pixels, its own cache entry.
  const images = o.images ?? await judgeImages(j);
  const r = await modelCall<JudgeAnswer>({backend: o.backend ?? 'claude', model: o.model ?? 'claude-sonnet-5-5', system: JUDGE_SYSTEM, schema: JUDGE_SCHEMA as object,
    prompt: judgePrompt({street: j.street, plots: j.spans.length, images: images.map(i => i.what)}), images: images.map(i => i.path), stage: o.stage ?? 'judge', face: o.ledgerFace ?? j.face, timeoutMs: 600_000,
    ...(o.sample && o.sample > 1 ? {sample: o.sample} : {})});
  if (!r.ok || !r.value || !Array.isArray((r.value as JudgeAnswer).plots)) return {verdict: 'hold', tags: [], holds: [], error: r.error ?? 'no answer', usage: r.usage, cached: r.cached, images: images.map(i => i.path), imageSet: images};
  return {...faceVerdict(r.value), answer: r.value, usage: r.usage, cached: r.cached, images: images.map(i => i.path), imageSet: images};
}

if (process.argv[1]?.endsWith('lean/judge.ts')) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, strip = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/strip.json`, 'utf8'));
  const r = await judgeFace({face, street: strip.spans.length ? JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/discovery.json`, 'utf8')).street : face, strip: arg('strip')!, modelOrtho: arg('model-ortho')!,
    spans: strip.spans.map((s: any) => s.px), outDir: `artifacts/lean-faces/judge/${face}`}, {model: arg('model')});
  console.log(JSON.stringify(r, null, 1));
}
