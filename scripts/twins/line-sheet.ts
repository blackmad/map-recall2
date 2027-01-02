/**
 * Designs beside their photo at one scale: photo left, model right, from the pavement up.
 *
 *   node --import tsx scripts/twins/line-sheet.ts <out.jpg> <photo dir> <design>[:pand[m]] …   (an m behind the pand mirrors it)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {renderModelsNode} from '../../src/canalRecall/glbRaster/render.ts';
import {writeTypeGlb} from '../../src/canalRecall/buildingTypes/glb.ts';
import {designs, lines, made} from './designs/index.ts';

const [out, dir, ...asked] = process.argv.slice(2), PX = 40, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lines-')), tiles: {input: Buffer; w: number; h: number}[] = [];
for (const q of asked) {
  const [id, house] = q.split(':'), [as, iron] = (house ?? '').split('#'), d = made.find(x => x.id === id), own = lines.find(x => x.id === id), drawn = designs.find(x => x.id === id);
  if (!d) throw new Error(`no design ${id}`);
  const pand = as ? `0363100012${as.replace('m', '')}` : own?.pand ?? drawn?.from ?? '', base = own?.base ?? drawn?.base ?? 0, file = path.join(tmp, 'x.glb'), {mesh, nominal} = d.unit(d.grounds[0], as.endsWith('m'), {iron: iron && `#${iron}`});
  const shot = [path.join(dir, `${pand}.jpg`), path.join(dir, `NL.IMBAG.Pand.${pand}.jpg`)].find(p => fs.existsSync(p));
  if (!shot) throw new Error(`no photo of ${pand}`);
  fs.writeFileSync(file, (await writeTypeGlb(id, mesh, {nominal}, {compress: 'none'})).bytes);
  const photo = await sharp(shot).normalise({lower: 1, upper: 97}).toBuffer(), {width = 0, height = 0} = await sharp(photo).metadata(), w = Math.round((d.W + 0.5) * PX), h = height / PX, y = h / 2 - base;
  const [png] = await renderModelsNode([{file}], [{eye: [0, y, 60], target: [0, y, 0], fov: 30, ortho: [-w / PX / 2, w / PX / 2, h / 2, -h / 2], width: w, height}]);
  tiles.push({input: await sharp({create: {width: width + w + 3, height: height + 16, channels: 3, background: '#fff'}}).composite([{input: photo, left: 0, top: 16}, {input: png, left: width + 3, top: 16},
    {input: Buffer.from(`<svg width="${width + w}" height="16"><text x="2" y="12" font-family="sans-serif" font-size="12">${pand.slice(-6)} ${id} ${mesh.triangles}</text></svg>`), left: 0, top: 0}]).png().toBuffer(), w: width + w + 3, h: height + 16});
}
const WIDE = Math.max(1560, ...tiles.map(t => t.w));
let x = 0, y = 0, high = 0;
const placed = tiles.map(t => { if (x && x + t.w > WIDE) { x = 0; y += high + 6; high = 0; } const at = {input: t.input, left: x, top: y}; x += t.w + 14; high = Math.max(high, t.h); return at; });
await sharp({create: {width: WIDE, height: y + high, channels: 3, background: '#fff'}}).composite(placed).jpeg({quality: 86}).toFile(out);
fs.rmSync(tmp, {recursive: true});
