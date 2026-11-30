/**
 * Blind rubric review of one pilot render (scripts/house-specs/rows/blind-review.md): photo and drawing cut to the face's
 * plots at the same width with house numbers across the top, a 3x zoom pair per house, and one fresh opus call through
 * modelCall with the rubric prompt and nothing else. Used for schuyt-18-34, lean against lane.
 *
 *   node --import tsx scripts/block-face/lean/pilot-review/blind-pair.ts --key=<pilot key> --layer=render|lane [--fresh] [--account=r5-2 (its own ledger account: one sample is ~74k tokens, the cap is per account)]
 *
 * Writes artifacts/lean-pilot/<key>/blind-<layer>/{photo.jpg, drawn.jpg, zoom/*.jpg, review.txt}.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {modelCall} from '../../../lib/modelCall.ts';
import {readManifest, SNAP_DIR} from './snapshot.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const key = arg('key')!, layer = (arg('layer') ?? 'render') as 'render' | 'lane';
const f = readManifest().faces.find(x => x.key === key);
if (!f) throw Error(`no pilot entry ${key}`);
const drawnFile = layer === 'lane' ? f.images.lane : f.images.render;
if (!drawnFile) throw Error(`${key}: no ${layer} image`);
const out = path.join(SNAP_DIR, key, `blind-${layer}`);
fs.rmSync(out, {recursive: true, force: true});
fs.mkdirSync(path.join(out, 'zoom'), {recursive: true});

const label = (address: string, n: number) => /(\d+[A-Za-z-]*)\s*$/.exec(address)?.[1] ?? String(n);
const labels = f.plots.map(p => label(p.address, p.n));
const meta = await sharp(f.images.photo).metadata(), H = meta.height!, HEAD = 40;
// A span may end a pixel past the strip (ruysch-307-393: 2432 on 2431).
const x0 = Math.max(0, Math.min(...f.plots.map(p => p.px[0]))), x1 = Math.min(meta.width!, Math.max(...f.plots.map(p => p.px[1])));
const header = (w: number) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${HEAD}"><rect width="100%" height="100%" fill="#fff"/>${f.plots.map((p, i) => `<text x="${(p.px[0] + p.px[1]) / 2 - x0}" y="28" font-family="Helvetica" font-size="22" font-weight="bold" text-anchor="middle">${labels[i]}</text><line x1="${p.px[0] - x0}" y1="0" x2="${p.px[0] - x0}" y2="${HEAD}" stroke="#999"/>`).join('')}</svg>`);
async function strip(file: string, to: string) {
  const body = await sharp(file).resize({width: meta.width, height: H, fit: 'fill'}).extract({left: x0, top: 0, width: x1 - x0, height: H}).toBuffer();
  await sharp({create: {width: x1 - x0, height: H + HEAD, channels: 3, background: '#fff'}}).composite([{input: header(x1 - x0), left: 0, top: 0}, {input: body, left: 0, top: HEAD}]).jpeg({quality: 90}).toFile(to);
}
await strip(f.images.photo, path.join(out, 'photo.jpg'));
await strip(drawnFile, path.join(out, 'drawn.jpg'));
for (const [i, p] of f.plots.entries()) {
  const w = Math.min(meta.width!, p.px[1]) - p.px[0];
  const cut = async (file: string) => sharp(await sharp(file).resize({width: meta.width, height: H, fit: 'fill'}).extract({left: p.px[0], top: 0, width: w, height: H}).toBuffer()).resize({width: w * 3}).toBuffer();
  await sharp({create: {width: w * 6 + 20, height: H * 3, channels: 3, background: '#fff'}}).composite([{input: await cut(f.images.photo), left: 0, top: 0}, {input: await cut(drawnFile), left: w * 3 + 20, top: 0}]).jpeg({quality: 88}).toFile(path.join(out, 'zoom', `${labels[i]}.jpg`));
}
const zooms = labels.map(l => path.join(out, 'zoom', `${l}.jpg`));
const prompt = fs.readFileSync('scripts/house-specs/rows/blind-review-prompt.md', 'utf8').replace('{{HOUSES}}', labels.join(', '))
  + `\n\nImages attached, in order: photo.jpg, drawn.jpg, then zoom/${labels.join('.jpg, zoom/')}.jpg.`;
const r = await modelCall<string>({backend: 'claude', model: 'claude-opus-5-5', system: 'You are a strict, independent reviewer. Answer only in the requested line format.', prompt,
  images: [path.join(out, 'photo.jpg'), path.join(out, 'drawn.jpg'), ...zooms], stage: 'blind-review', face: `${f.face}#blind-${layer}${arg('account') ? `-${arg('account')}` : ''}`,
  // `--fresh`: a second independent sample (the call is otherwise cached by its inputs, so a rerun repeats the first verdict).
  ...(process.argv.includes('--fresh') ? {fresh: true} : {})});
fs.writeFileSync(path.join(out, 'review.txt'), (r.ok ? r.raw : `ERROR ${r.error}`) + '\n');
console.log(`${key} ${layer}: ${r.ok ? 'ok' : r.error}; ${r.usage.total} tokens -> ${path.join(out, 'review.txt')}`);
console.log(r.raw);
