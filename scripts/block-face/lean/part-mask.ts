/**
 * Lean faces, part-tone round: the part-id mask of a run dir in the strip frame (src/canalRecall/blockFace/lean/partMask.ts).
 * Compiles the run's intent once more with every mesh repainted by part class (no GLB audit, nothing installed) into
 * <dir>/mask/, then draws it from the strip's panorama poses as pano-view.ts draws the model, so mask and render align.
 *
 *   node --import tsx scripts/block-face/lean/part-mask.ts --face=<id> --dir=<run dir: intent.json, report.json, chunk.glb> [--png]
 *
 * Writes <dir>/review/model-mask.png (red byte = part id) and, with --png, <dir>/review/model-mask-view.png (classes in
 * legible colours). Also draws <dir>/review/model-pano.png when it is missing.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {compileFace} from '../compile.ts';
import {closeRenderer} from '../../building-recipes/render.ts';
import {modelAsStrip} from './pano-view.ts';
import {paintParts, idOfByte, PART_CLASSES, OTHER_ID} from '../../../src/canalRecall/blockFace/lean/partMask.ts';

/** Legible view colours per id (0 none, 1.. classes, OTHER_ID other). */
export const VIEW_COLOURS: [number, number, number][] = [[0, 0, 0], [150, 90, 70], [255, 140, 0], [255, 220, 0], [0, 200, 255], [0, 90, 255], [200, 0, 200], [255, 255, 255], [0, 255, 120], [255, 0, 80], [90, 90, 110], [60, 200, 220], [240, 240, 160], [120, 60, 20], [70, 70, 70]];

export async function partMask(face: string, dir: string, o: {quiet?: boolean} = {}): Promise<{mask: string; pano: string}> {
  const maskDir = path.join(dir, 'mask'), review = path.join(dir, 'review');
  fs.mkdirSync(review, {recursive: true});
  const intent = JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8'));
  const log = console.log;
  if (o.quiet) console.log = () => {};
  try { await compileFace(face, {intent, outDir: path.resolve(maskDir), paintParts: g => { paintParts(g); }}); } finally { console.log = log; }
  const pano = path.join(review, 'model-pano.png');
  if (!fs.existsSync(pano)) fs.writeFileSync(pano, (await modelAsStrip(face, dir)).png);
  const m = await modelAsStrip(face, dir, {mask: path.join(maskDir, 'chunk.glb')});
  const mask = path.join(review, 'model-mask.png');
  fs.writeFileSync(mask, m.png);
  await closeRenderer();
  return {mask, pano};
}

/** The mask drawn in legible class colours (review). */
export async function maskView(mask: string, out: string) {
  const {data, info} = await sharp(mask).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const o = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0; i < info.width * info.height; i++) o.set(VIEW_COLOURS[idOfByte(data[i * 3])] ?? [0, 0, 0], i * 3);
  await sharp(o, {raw: {width: info.width, height: info.height, channels: 3}}).png().toFile(out);
}

if (process.argv[1]?.endsWith('lean/part-mask.ts')) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, dir = arg('dir')!;
  const r = await partMask(face, dir);
  if (process.argv.includes('--png')) await maskView(r.mask, r.mask.replace(/\.png$/, '-view.png'));
  const {data, info} = await sharp(r.mask).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const n = new Array(OTHER_ID + 1).fill(0);
  for (let i = 0; i < info.width * info.height; i++) n[idOfByte(data[i * 3])]++;
  console.log(`${face}: ${r.mask} | ${['none', ...PART_CLASSES, 'other'].map((c, i) => `${c} ${n[i]}`).join(', ')}`);
}
