// One flat street photo per house, for reading many fronts at once (panes, gable carving): the best panorama of
// scripts/landmarks/front-photo.ts, without its grid.
//   node --import tsx scripts/look/front-photos.ts <ids.json> <out dir> [--px=64] [--lanes=6]
// Skips houses that already have a photo, so a stopped run carries on. Houses without a photo go to <out dir>/missing.txt.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {findPands, neighbourhood, normId, rdToLngLat, type Footprint} from '../pand-reference/core.ts';
import {foliageFraction} from '../pand-reference/rectify.ts';
import {pickWall} from '../pand-reference/select.ts';
import {eyeOver, localFrame, panosOfFront, photoOfFront, streetNap, type FrontLine} from '../landmarks/frontPhoto.ts';

const [listFile, out] = process.argv.slice(2), arg = (k: string, d: number) => Number(process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1] ?? d);
const px = arg('px', 64), lanes = arg('lanes', 6), PAD_M = 0.5, LEAF_MAX = 0.15;
fs.mkdirSync(out, {recursive: true});
const file = (id: string) => path.join(out, `${id.slice(-16)}.jpg`);
const ids = (JSON.parse(fs.readFileSync(listFile, 'utf8')) as string[]).filter(id => !fs.existsSync(file(id)));
const found = await findPands(ids.map(normId));

async function photo(id: string): Promise<string | null> {
  const fp: Footprint | undefined = found.get(normId(id));
  if (!fp) return 'not in the building tiles';
  const mid = {x: fp.ring.reduce((t, p) => t + p.x, 0) / fp.ring.length, y: fp.ring.reduce((t, p) => t + p.y, 0) / fp.ring.length};
  const {wall, note} = await pickWall(fp, await neighbourhood(mid));
  if (!wall) return note;
  const f = localFrame(rdToLngLat(mid)), line: FrontLine = {a: f.fromRd(wall.a), b: f.fromRd(wall.b)};
  const panos = await panosOfFront(f, line, wall.len / 2);
  let best: {png: Buffer; leaf: number} | null = null;
  // Leaves over the front: the next panorama of another year may be a winter one.
  for (const cam of panos.filter((p, i) => panos.findIndex(q => q.date === p.date) === i).slice(0, 3)) {
    const shot = await photoOfFront(line, cam, eyeOver(cam, streetNap(panos) ?? 0.8), [-PAD_M, wall.len + PAD_M], [0, fp.height + 2.5], px, false);
    if (!shot) continue;
    const {data, info} = await sharp(shot.png).ensureAlpha().raw().toBuffer({resolveWithObject: true}), leaf = foliageFraction(data, info.width, info.height);
    if (!best || leaf < best.leaf) best = {png: shot.png, leaf};
    if (leaf < LEAF_MAX) break;
  }
  if (!best) return 'no panorama in front of it';
  await sharp(best.png).jpeg({quality: 85}).toFile(file(id));
  return null;
}
let next = 0, done = 0;
const started = Date.now();
await Promise.all(Array.from({length: lanes}, async () => {
  while (next < ids.length) {
    const id = ids[next++], why = await photo(id).catch(e => String((e as Error).message).split('\n')[0]);
    if (why) fs.appendFileSync(path.join(out, 'missing.txt'), `${id} ${why}\n`);
    if (++done % 50 === 0) console.log(`${done} of ${ids.length}, ${((Date.now() - started) / done / 1000).toFixed(1)} s a house`);
  }
}));
console.log(`${done} houses in ${Math.round((Date.now() - started) / 1000)} s`);
