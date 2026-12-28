/**
 * The trial's picture: street photo, starting house, that house with only its sizes changed, and the finished line.
 *
 *   node --import tsx scripts/twins/trial-sheet.ts --photos=<dir with <pand>.jpg at 40 px/m> --out=<file.jpg>
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {renderModelsNode} from '../../src/canalRecall/glbRaster/render.ts';
import {writeTypeGlb} from '../../src/canalRecall/buildingTypes/glb.ts';
import {trial} from './designs/trial.ts';
import {unitOfLine} from './line.ts';

const arg = (name: string): string => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? '';
const PX = 40, HEAD = 64, GAP = 6, PER_ROW = 3;
const photos = arg('photos'), out = arg('out');
if (!photos || !out) throw new Error('Use --photos=<dir> --out=<file.jpg>');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'trial-'));
const label = (text: string, w: number): Buffer => Buffer.from(`<svg width="${w}" height="${HEAD}"><text x="${w / 2}" y="42" font-family="sans-serif" font-size="25" text-anchor="middle" fill="#222">${text}</text></svg>`);
const groups: Buffer[] = [];
for (const d of trial) {
  const photo = await sharp(path.join(photos, `${d.pand}.jpg`)).toBuffer(), {width = 0, height = 0} = await sharp(photo).metadata();
  const tiles: {text: string; input: Buffer; w: number}[] = [{text: 'photo', input: photo, w: width}];
  for (const [text, line, W0] of [['start', d.from, d.fromW ?? d.W], ['sizes only', d.sized, d.W], ['result', d.line, d.W]] as const) {
    if (!line) continue;
    const {mesh, nominal} = unitOfLine({...d, line, W: W0}), file = path.join(tmp, `${d.id}.glb`);
    fs.writeFileSync(file, (await writeTypeGlb(d.id, mesh, {nominal}, {compress: 'none'})).bytes);
    const w = Math.round((W0 + 1) * PX), h = height / PX, y = h / 2 - d.base;
    const [input] = await renderModelsNode([{file}], [{eye: [0, y, 60], target: [0, y, 0], fov: 30, ortho: [-(W0 + 1) / 2, (W0 + 1) / 2, h / 2, -h / 2], width: w, height}]);
    tiles.push({text, input, w});
  }
  let x = 0;
  const parts = tiles.flatMap(t => { const left = x; x += t.w + GAP; return [{input: t.input, left, top: HEAD}, {input: label(t.text, t.w), left, top: 0}]; });
  groups.push(await sharp({create: {width: x, height: height + HEAD, channels: 3, background: '#fff'}}).composite(parts).png().toBuffer());
}
const sizes = await Promise.all(groups.map(g => sharp(g).metadata())), placed: sharp.OverlayOptions[] = [];
let top = 0, width = 0;
for (let i = 0; i < groups.length; i += PER_ROW) {
  const row = sizes.slice(i, i + PER_ROW), h = Math.max(...row.map(s => s.height ?? 0));
  let left = 0;
  row.forEach((s, k) => { placed.push({input: groups[i + k], left, top: top + h - (s.height ?? 0)}); left += (s.width ?? 0) + 40; });
  width = Math.max(width, left - 40); top += h + 30;
}
await sharp({create: {width, height: top, channels: 3, background: '#fff'}}).composite(placed).jpeg({quality: 88}).toFile(out);
fs.rmSync(tmp, {recursive: true});
