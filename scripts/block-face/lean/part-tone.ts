/**
 * Lean faces, part-tone round (src/canalRecall/blockFace/lean/partTone.ts): an anchored settle of a face's latest record on
 * the light/dark pattern of its parts, no author, no model calls, nothing staged or installed.
 *
 *   node --import tsx scripts/block-face/lean/part-tone.ts --face=<id> --from=<dir with intent.json> --out=<dir> [--dry] [--label=<text>]
 *
 * before/: the record compiled, rendered as the strip sees it (pano-view.ts) with its part mask (part-mask.ts); the
 * per-part reads. Unless --dry: p1/ the settle, after/ the correction pass (or p1 when nothing is left to correct),
 * then the polarity holds, the pano-view --sheet (after against before) and the squint triptych (photo | after |
 * before at 5 px/m, greyscale, each normalised to its trim white). Writes <out>/part-tone.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import sharp from 'sharp';
import {designsFromIntent, expandToIntent} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import type {BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {correctPartTones, maskIds, measurePartTones, polarityHolds, polarityScore, settlePartTones, type PartToneRead} from '../../../src/canalRecall/blockFace/lean/partTone.ts';
import {PART_ID} from '../../../src/canalRecall/blockFace/lean/partMask.ts';
import {lumaOf} from '../../../src/canalRecall/blockFace/lean/white.ts';
import {partMask} from './part-mask.ts';
import {FACES} from '../intake.ts';

const node = (args: string[]) => execFileSync(process.execPath, ['--import', 'tsx', ...args], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20});
const raw = async (file: string) => { const {data, info} = await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject: true}); return {rgb: data, width: info.width, height: info.height}; };

/** Compile + review + part mask + pano render of one intent into `dir`; the per-part reads. */
export async function renderAndRead(face: string, intentFile: string, dir: string): Promise<PartToneRead[]> {
  if (!fs.existsSync(path.join(dir, 'chunk.glb')) || !fs.existsSync(path.join(dir, 'review', 'model-mask.png'))) {
    node(['scripts/block-face/lean/preview-intent.ts', `--face=${face}`, `--intent=${intentFile}`, `--out=${dir}`]);
    fs.rmSync(path.join(dir, 'review', 'model-pano.png'), {force: true});
    await partMask(face, dir, {quiet: true});
  }
  const strip = JSON.parse(fs.readFileSync(path.join(FACES, face, 'strip.json'), 'utf8'));
  const s = await raw(path.join('staging/block-face', face, 'strip.jpg')), r = await raw(path.join(dir, 'review', 'model-pano.png')), m = await raw(path.join(dir, 'review', 'model-mask.png'));
  const sr = s.width === r.width && s.height === r.height ? s : await raw(await sharp(path.join('staging/block-face', face, 'strip.jpg')).resize(r.width, r.height, {fit: 'fill'}).png().toBuffer() as any);
  return measurePartTones({strip: sr, render: r, mask: maskIds(m.rgb, 3), plots: strip.spans});
}

/** Greyscale at ~5 px/m, normalised so the trim white (90th percentile luma over the render's frame-mask pixels, the
 *  photo read through the same mask) is 235. The palettes' whitePoint is a white-balance reference, not the frames'
 *  luma: normalising the photo by it blew the strip out. */
async function squint(img: string | Buffer, maskFile: string, ppm: number, whiteLuma?: number): Promise<Buffer> {
  const a = await raw(img as any), m = await raw(maskFile), ids = maskIds(m.rgb, 3), n = a.width * a.height;
  const lum = new Float32Array(n), frame: number[] = [];
  for (let i = 0; i < n; i++) { lum[i] = lumaOf([a.rgb[i * 3], a.rgb[i * 3 + 1], a.rgb[i * 3 + 2]]); if (ids[i] === PART_ID.frame) frame.push(lum[i]); }
  frame.sort((p, q) => p - q);
  const white = whiteLuma ?? (frame.length > 50 ? frame[Math.floor(frame.length * 0.9)] : 235), k = 235 / Math.max(40, white), g = Buffer.alloc(n);
  for (let i = 0; i < n; i++) g[i] = Math.min(255, Math.round(lum[i] * k));
  const w = Math.max(1, Math.round(a.width * 5 / ppm)), h = Math.max(1, Math.round(a.height * 5 / ppm));
  return sharp(g, {raw: {width: a.width, height: a.height, channels: 1}}).resize(w, h, {kernel: 'lanczos3'}).resize(w * 4, h * 4, {kernel: 'nearest'}).png().toBuffer();
}

export async function squintTriptych(face: string, cols: {label: string; img: string; mask: string; whiteLuma?: number}[], out: string) {
  const strip = JSON.parse(fs.readFileSync(path.join(FACES, face, 'strip.json'), 'utf8'));
  const tiles = await Promise.all(cols.map(c => squint(c.img, c.mask, strip.pixelsPerMetre, c.whiteLuma)));
  const meta = await sharp(tiles[0]).metadata(), W = meta.width!, H = meta.height!, gap = 8;
  const label = (t: string) => Buffer.from(`<svg width="${W}" height="26"><rect width="100%" height="26" fill="#1f2328"/><text x="6" y="18" font-size="14" font-family="Helvetica" fill="#fff">${t.replace(/&/g, '&amp;')}</text></svg>`);
  await sharp({create: {width: cols.length * (W + gap), height: H + 26, channels: 3, background: '#f6f7f8'}})
    .composite(tiles.flatMap((t, i) => [{input: label(cols[i].label), left: i * (W + gap), top: 0}, {input: t, left: i * (W + gap), top: 26}])).png().toFile(out);
}

const brief = (reads: PartToneRead[]) => reads.filter(x => x.photo).map(x => `${x.plot}:${x.cls} ${x.photo!.ratio.toFixed(2)}/${x.drawn!.ratio.toFixed(2)}`);

if (process.argv[1]?.endsWith('lean/part-tone.ts')) {
  const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, from = arg('from')!, out = arg('out')!, dry = process.argv.includes('--dry');
  fs.mkdirSync(out, {recursive: true});
  const before = path.join(out, 'before');
  const reads0 = await renderAndRead(face, path.join(from, 'intent.json'), before);
  const result: any = {face, from, when: new Date().toISOString().slice(0, 10), before: {score: polarityScore(reads0), holds: polarityHolds(reads0), reads: reads0}};
  if (!dry) {
    const intent0 = JSON.parse(fs.readFileSync(path.join(before, 'intent.json'), 'utf8')) as BlockFaceIntent;
    const fd = designsFromIntent(intent0), set = settlePartTones(fd, reads0);
    let finalDir = before, reads = reads0, corr: any[] = [];
    if (set.length) {
      const p1 = path.join(out, 'p1');
      fs.mkdirSync(p1, {recursive: true});
      fs.writeFileSync(path.join(p1, 'intent.in.json'), JSON.stringify(expandToIntent(fd), null, 1) + '\n');
      const reads1 = await renderAndRead(face, path.join(p1, 'intent.in.json'), p1);
      corr = correctPartTones(fd, reads1, set);
      finalDir = p1; reads = reads1;
      if (corr.length) {
        const a = path.join(out, 'after');
        fs.mkdirSync(a, {recursive: true});
        fs.writeFileSync(path.join(a, 'intent.in.json'), JSON.stringify(expandToIntent(fd), null, 1) + '\n');
        reads = await renderAndRead(face, path.join(a, 'intent.in.json'), a);
        finalDir = a;
      }
    }
    result.settled = set.map(s => s.receipt); result.corrected = corr.map(s => s.receipt);
    result.after = {dir: finalDir, score: polarityScore(reads), holds: polarityHolds(reads), reads};
    result.held = result.after.holds.length > 0;
    const sheet = path.join(out, `${face}-tone.png`);
    if (finalDir !== before) node(['scripts/block-face/lean/pano-view.ts', `--face=${face}`, `--dir=${finalDir}`, `--sheet=${sheet}`, `--before=${before}`, `--label=${arg('label') ?? 'part-tone settle'}`, '--before-label=latest record']);
    else node(['scripts/block-face/lean/pano-view.ts', `--face=${face}`, `--dir=${before}`, `--sheet=${sheet}`, `--label=latest record (no part moved)`]);
    result.sheet = sheet;
    const sq = path.join(out, `${face}-squint.png`);
    await squintTriptych(face, [
      {label: 'photo', img: path.join('staging/block-face', face, 'strip.jpg'), mask: path.join(finalDir, 'review', 'model-mask.png')},
      {label: finalDir === before ? 'render (unchanged)' : 'after', img: path.join(finalDir, 'review', 'model-pano.png'), mask: path.join(finalDir, 'review', 'model-mask.png')},
      ...(finalDir !== before ? [{label: 'before', img: path.join(before, 'review', 'model-pano.png'), mask: path.join(before, 'review', 'model-mask.png')}] : []),
    ], sq);
    result.squint = sq;
  }
  fs.writeFileSync(path.join(out, 'part-tone.json'), JSON.stringify(result, null, 1) + '\n');
  console.log(`${face}: polarity ${result.before.score}${result.after ? ` -> ${result.after.score}` : ''}${result.held ? ' HELD' : ''}`);
  for (const s of [...(result.settled ?? []), ...(result.corrected ?? [])]) console.log('  ' + s);
  for (const s of (result.after ?? result.before).holds) console.log('  ' + s);
  console.log('  before ' + brief(reads0).join(' | '));
  if (result.after) console.log('  after  ' + brief(result.after.reads).join(' | '));
}
