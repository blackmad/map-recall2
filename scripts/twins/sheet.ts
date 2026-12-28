/**
 * Designs beside the photos they were drawn from, flat and at one scale (40 px a metre).
 *
 *   node --import tsx scripts/twins/sheet.ts <out.jpg> <photo dir>[,<photo dir>] <design>:<ground>:<pand>[:m] …
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {renderModelsNode} from '../../src/canalRecall/glbRaster/render.ts';
import {writeTypeGlb} from '../../src/canalRecall/buildingTypes/glb.ts';
import {designs} from './designs/index.ts';
import {unitOf} from './house.ts';

const [out, dirs, ...asked] = process.argv.slice(2), PX = 40, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'twins-')), tiles: Buffer[] = [];
for (const q of asked) {
  const [id, ground, pand, m] = q.split(':'), d = designs.find(x => x.id === id);
  if (!d) throw new Error(`no design ${id}`);
  const {mesh, nominal} = unitOf(d, ground, m === 'm'), glb = await writeTypeGlb(id, mesh, {nominal}, {compress: 'none'}), file = path.join(tmp, `${id}-${ground}${m ?? ''}.glb`);
  fs.writeFileSync(file, glb.bytes);
  const photo = dirs.split(',').map(p => path.join(p, `${pand}.jpg`)).find(p => fs.existsSync(p)), base = d.base ?? 0;
  const meta = photo ? await sharp(photo).metadata() : {width: 280, height: 760}, H = meta.height! / PX, W = d.W + 1;
  const [png] = await renderModelsNode([{file}], [{eye: [0, H / 2 - base, 60], target: [0, H / 2 - base, 0], fov: 30, ortho: [-W / 2, W / 2, H / 2, -H / 2], width: Math.round(W * PX), height: meta.height!}]);
  if (photo) tiles.push(await sharp(photo).toBuffer());
  tiles.push(png);
  console.log(id, ground, mesh.triangles, 'triangles', Math.round((await writeTypeGlb(id, mesh, {nominal})).bytes.length / 1024), 'kB');
}
const size = await Promise.all(tiles.map(t => sharp(t).metadata())), high = Math.max(...size.map(s => s.height!));
let x = 0;
const placed = tiles.map((input, i) => { const at = {input, left: x, top: high - size[i].height!}; x += size[i].width! + (i % 2 ? 24 : 4); return at; });
await sharp({create: {width: x, height: high, channels: 3, background: '#ffffff'}}).composite(placed).jpeg({quality: 88}).toFile(out);
fs.rmSync(tmp, {recursive: true});
