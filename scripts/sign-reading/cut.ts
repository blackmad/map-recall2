/**
 * Straight street photos of shop fronts for a picture model to read: the ground floor and sign zone of one building, laid flat,
 * with red lines where the building begins and ends and a 0-100 ruler under it (a model gives left-right places well against one).
 *
 *   node --import tsx scripts/sign-reading/cut.ts --in=list.json --out=<dir> [--px=110] [--top=6.5]
 *
 * list.json: [{key, pand, pano?}]. With `pano` the wall is the one that panorama sees widest; without it, the street wall and the
 * newest straight view of it. A front over MAX_M wide is cut in parts (key-1, key-2 ...). Writes <key>.jpg and cuts.json, which
 * holds each picture's stretch of wall in metres, so a place on the ruler can be put back on the building.
 * Panoramas: Gemeente Amsterdam, CC BY 4.0.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {directionToPixel, sampleEquirectangular} from '../../src/canalRecall/facade/rectify.ts';
import {cachedBytes, cachedJson, findPands, http, lngLatToRd, neighbourhood, normId, rdToLngLat, type Rd} from '../pand-reference/core.ts';
import {exposedWalls, pickWall, rankPanos, listPanos, type Wall} from '../pand-reference/select.ts';
import {hidden, localFrame} from '../landmarks/frontPhoto.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const PX = Number(arg('px') ?? 110), TOP = Number(arg('top') ?? 6.5), PAD = 1, MAX_M = 14, EYE = 2.44, RULER = 34;
http.userAgent = 'street-photo-reader/1.0';
interface Want {key: string; pand: string; pano?: string}
const wants = JSON.parse(fs.readFileSync(arg('in')!, 'utf8')) as Want[], out = arg('out')!;
fs.mkdirSync(out, {recursive: true});

/** How wide (radians) a wall stands in the view from `p`; 0 from behind. */
export function seenWidth(w: Pick<Wall, 'a' | 'b' | 'nx' | 'ny' | 'mid'>, p: Rd): number {
  if ((p.x - w.mid.x) * w.nx + (p.y - w.mid.y) * w.ny <= 0) return 0;
  const d = Math.atan2(w.a.y - p.y, w.a.x - p.x) - Math.atan2(w.b.y - p.y, w.b.x - p.x);
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
}
const rdOf = (rec: any): Rd => lngLatToRd([rec.geometry.coordinates[0], rec.geometry.coordinates[1]]);
const overlay = (w: number, h: number, edges: number[]) => {
  const t = edges.filter(x => x > 0 && x < w).map(x => `<path d="M${x} 0V${h}" stroke="#f00" stroke-width="3"/>`);
  for (let k = 0; k <= 10; k++) { const x = k / 10 * (w - 1); t.push(`<path d="M${x} ${h}v8" stroke="#000" stroke-width="2"/><text x="${x}" y="${h + 26}" text-anchor="${k === 0 ? 'start' : k === 10 ? 'end' : 'middle'}">${k * 10}</text>`); }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h + RULER}" font-family="sans-serif" font-size="18">${t.join('')}</svg>`);
};
const decoded = new Map<string, {width: number; height: number; data: Uint8Array}>();
async function pano(rec: any) {
  const had = decoded.get(rec.pano_id); if (had) return had;
  const {data, info} = await sharp(await cachedBytes(rec._links.equirectangular_full.href, '.jpg'), {limitInputPixels: false}).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  const img = {width: info.width, height: info.height, data: new Uint8Array(data.buffer, data.byteOffset, data.length)};
  if (decoded.size > 2) decoded.delete(decoded.keys().next().value!);
  decoded.set(rec.pano_id, img);
  return img;
}

const found = await findPands(wants.map(w => w.pand)), cuts: object[] = [], order = [...wants].sort((a, b) => (a.pano ?? '').localeCompare(b.pano ?? ''));
for (const w of order) try {
  const fp = found.get(normId(w.pand));
  if (!fp) { console.log(w.key, 'not in the building tiles'); continue; }
  const mid = {x: fp.ring.reduce((t, p) => t + p.x, 0) / fp.ring.length, y: fp.ring.reduce((t, p) => t + p.y, 0) / fp.ring.length}, near = await neighbourhood(mid), rings = near.map(o => o.ring);
  let wall: Wall | null, rec: any;
  if (w.pano) {
    rec = await cachedJson(`https://api.data.amsterdam.nl/panorama/panoramas/${w.pano}/?format=json`);
    const at = rdOf(rec);
    wall = exposedWalls(fp, near).sort((p, q) => seenWidth(q, at) - seenWidth(p, at))[0] ?? null;
  } else {
    wall = (await pickWall(fp, near)).wall;
    const ranked = wall ? rankPanos(wall, await listPanos(wall.mid), {minD: 4, maxD: 25, strict: [5, 16], maxObliquityDeg: 50, usableObliquityDeg: 35}) : [];
    rec = ranked.filter(p => p.surface !== 'W').find(p => !hidden(rdOf(p.record), wall!.mid, rings))?.record;
  }
  if (!wall || !rec) { console.log(w.key, 'no wall or photo'); continue; }
  const f = localFrame(rdToLngLat(mid)), a = f.fromRd(wall.a), b = f.fromRd(wall.b), c = f.fromRd(rdOf(rec)), len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const img = await pano(rec), parts = Math.ceil(len / MAX_M);
  for (let k = 0; k < parts; k++) {
    const s0 = len * k / parts - PAD, s1 = len * (k + 1) / parts + PAD, W = Math.round((s1 - s0) * PX), H = Math.round(TOP * PX), rgb = Buffer.alloc(W * H * 3), px = [0, 0, 0];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const s = s0 + (i + 0.5) / PX, y = TOP - (j + 0.5) / PX;
      sampleEquirectangular(img, ...directionToPixel([a[0] + u[0] * s - c[0], -(a[1] + u[1] * s - c[1]), y - EYE], img, 'centre'), px);
      const o = (j * W + i) * 3; rgb[o] = px[0]; rgb[o + 1] = px[1]; rgb[o + 2] = px[2];
    }
    const key = parts > 1 ? `${w.key}-${k + 1}` : w.key, file = path.join(out, `${key}.jpg`);
    await sharp(rgb, {raw: {width: W, height: H, channels: 3}}).extend({bottom: RULER, background: '#fff'}).composite([{input: overlay(W, H, [-s0 * PX, (len - s0) * PX])}]).jpeg({quality: 90}).toFile(file);
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [-u[1], u[0]];
    cuts.push({key, of: w.key, pand: w.pand, pano: rec.pano_id, date: String(rec.timestamp).slice(0, 10), s0: +s0.toFixed(2), s1: +s1.toFixed(2), front: +len.toFixed(2), top: TOP, px: PX, a: wall.a, b: wall.b, out: +((c[0] - m[0]) * n[0] + (c[1] - m[1]) * n[1]).toFixed(1), aside: +((c[0] - m[0]) * u[0] + (c[1] - m[1]) * u[1]).toFixed(1)});
  }
} catch (e) { console.log(w.key, String(e).slice(0, 160)); }
fs.writeFileSync(path.join(out, 'cuts.json'), JSON.stringify(cuts, null, 1));
console.log(`${cuts.length} pictures of ${wants.length} fronts in ${out}`);
