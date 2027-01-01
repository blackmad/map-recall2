/**
 * One flat photo per house front at 40 pixels a metre, for comparing thousands of fronts (scripts/twins/README.md).
 *
 *   node --import tsx scripts/twins/photos.ts <ids.json> <out dir> [--shard=0/4]
 *
 * `ids.json`: 16-digit pand ids, neighbours next to each other, so that a panorama serves several houses. The half-size
 * panorama (4000 px) is sharp enough at this scale and four times as quick. Goes on where it stopped; houses without a
 * photo go to missing-<shard>.txt. Panoramas: Gemeente Amsterdam, CC BY 4.0.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {findPands, http, neighbourhood, normId, rdToLngLat, type Footprint} from '../pand-reference/core.ts';
import {foliageFraction} from '../pand-reference/rectify.ts';
import {pickWall} from '../pand-reference/select.ts';
import {eyeOver, localFrame, panosOfFront, photoOfFront, streetNap, type FrontLine} from '../landmarks/frontPhoto.ts';

const [listFile, out] = process.argv.slice(2);
const [mine, of] = (process.argv.find(a => a.startsWith('--shard='))?.slice(8) ?? '0/1').split('/').map(Number);
const PX = 40, PAD_M = 0.5, OVER_M = 2.5, LEAF_MAX = 0.15, LEAF_WORST = 0.4, TRIES = 3, LANES = 4, LONGEST_M = 34;
http.userAgent = 'MapRecall-Twins/1.0';
http.minGapMs = 60;
fs.mkdirSync(out, {recursive: true});
const missing = path.join(out, `missing-${mine}.txt`);
const none = new Set(fs.existsSync(missing) ? fs.readFileSync(missing, 'utf8').split('\n').map(l => l.slice(0, 16)) : []);
const all = JSON.parse(fs.readFileSync(listFile, 'utf8')) as string[], size = Math.ceil(all.length / of);
const file = (id: string) => path.join(out, `${id}.jpg`);
const ids = all.slice(mine * size, (mine + 1) * size).filter(id => !none.has(id) && !fs.existsSync(file(id)));
const found = await findPands(ids.map(normId));

async function photo(id: string): Promise<string | null> {
  const fp: Footprint | undefined = found.get(normId(id));
  if (!fp) return 'not in the building tiles';
  const mid = {x: fp.ring.reduce((t, p) => t + p.x, 0) / fp.ring.length, y: fp.ring.reduce((t, p) => t + p.y, 0) / fp.ring.length};
  const {wall, note} = await pickWall(fp, await neighbourhood(mid));
  if (!wall) return note;
  if (wall.len > LONGEST_M) return 'front too long';
  const f = localFrame(rdToLngLat(mid)), line: FrontLine = {a: f.fromRd(wall.a), b: f.fromRd(wall.b)};
  const panos = await panosOfFront(f, line, wall.len / 2);
  let best: {png: Buffer; leaf: number} | null = null;
  for (const cam of panos.filter((p, i) => panos.findIndex(q => q.date === p.date) === i).slice(0, TRIES)) {
    const {equirectangular_medium: medium} = cam.record._links ?? {};
    if (medium) cam.record._links = {...cam.record._links, equirectangular_full: medium};
    const shot = await photoOfFront(line, cam, eyeOver(cam, streetNap(panos) ?? 0.8), [-PAD_M, wall.len + PAD_M], [0, fp.height + OVER_M], PX, false);
    if (!shot) continue;
    const {data, info} = await sharp(shot.png).ensureAlpha().raw().toBuffer({resolveWithObject: true}), leaf = foliageFraction(data, info.width, info.height);
    if (!best || leaf < best.leaf) best = {png: shot.png, leaf};
    if (leaf < LEAF_MAX) break;
  }
  if (!best) return 'no panorama in front of it';
  if (best.leaf > LEAF_WORST) return 'behind trees';
  await sharp(best.png).jpeg({quality: 85}).toFile(file(id));
  return null;
}
let next = 0, done = 0;
const started = Date.now();
await Promise.all(Array.from({length: LANES}, async () => {
  while (next < ids.length) {
    const id = ids[next++], why = await photo(id).catch(e => String((e as Error).message).split('\n')[0]);
    if (why) fs.appendFileSync(missing, `${id} ${why}\n`);
    if (++done % 100 === 0) console.log(`${done} of ${ids.length}, ${((Date.now() - started) / done / 1000).toFixed(2)} s a house`);
  }
}));
console.log(`done ${done} in ${Math.round((Date.now() - started) / 1000)} s`);
