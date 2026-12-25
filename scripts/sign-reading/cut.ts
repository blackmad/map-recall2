/**
 * Straight street photos of shop fronts for a picture model to read: the ground floor and sign zone of one building, laid flat,
 * with red lines where the building begins and ends and a 0-100 ruler under it (a model gives left-right places well against one).
 *
 *   node --import tsx scripts/sign-reading/cut.ts --in=list.json --out=<dir> [--px=110] [--top=6.5] [--share=1/3] [--purge]
 *
 * list.json: [{key, pand, pano?, at?}]. With `pano` the wall is the one that panorama sees widest; with `at` ([lng, lat] of a shop's
 * front) the outer wall nearest to it; with neither, the street wall. The last two take the newest straight view. A front over MAX_M wide is cut in parts (key-1, key-2 ...). Writes <key>.jpg and cuts.json, which
 * holds each picture's stretch of wall in metres, so a place on the ruler can be put back on the building.
 * `--share=k/n` does every n-th run of 40 fronts, for several at once (each its own --out). A front already in cuts.json, or named in
 * nothing.json (no wall or photo), is not done again. `--purge` drops a panorama once no longer in memory: a city's worth is 100 GB.
 * Panoramas: Gemeente Amsterdam, CC BY 4.0.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {cachedBytes, cachedJson, findPands, http, lngLatToRd, nearestOnSeg, neighbourhood, normId, panoTracker, purgeFiles, rdToLngLat, type Rd} from '../pand-reference/core.ts';
import {exposedWalls, pickWall, rankPanos, listPanos, type Wall} from '../pand-reference/select.ts';
import {hidden, localFrame} from '../landmarks/frontPhoto.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const PX = Number(arg('px') ?? 110), TOP = Number(arg('top') ?? 6.5), PAD = 1, MAX_M = 14, EYE = 2.44, RULER = 34;
http.userAgent = 'street-photo-reader/1.0';
interface Want {key: string; pand: string; pano?: string; at?: [number, number]}
const out = arg('out')!, PURGE = process.argv.includes('--purge'), [share, shares] = (arg('share') ?? '1/1').split('/').map(Number);
fs.mkdirSync(out, {recursive: true});
const saved = <T>(name: string, none: T): T => fs.existsSync(path.join(out, name)) ? JSON.parse(fs.readFileSync(path.join(out, name), 'utf8')) : none;
interface Cut {key: string; of: string; pand: string; pano: string; date: string; s0: number; s1: number; front: number; top: number; px: number; a: Rd; b: Rd; out: number; aside: number}
const cuts = saved<Cut[]>('cuts.json', []), nothing = saved<Record<string, string>>('nothing.json', {}), had = new Set([...cuts.map(c => c.of), ...Object.keys(nothing)]);
const wants = (JSON.parse(fs.readFileSync(arg('in')!, 'utf8')) as Want[]).filter((w, i) => Math.floor(i / 40) % shares === share - 1 && !had.has(w.key));
const save = () => { for (const [name, v] of [['cuts.json', cuts], ['nothing.json', nothing]] as const) { fs.writeFileSync(path.join(out, `${name}.part`), JSON.stringify(v)); fs.renameSync(path.join(out, `${name}.part`), path.join(out, name)); } };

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
interface Panorama {width: number; height: number; data: Uint8Array}
const decoded = new Map<string, Panorama>();
async function pano(rec: any) {
  const kept = decoded.get(rec.pano_id); if (kept) return kept;
  if (PURGE) { panoTracker.touched ??= new Set(); await purgeFiles(panoTracker.touched); panoTracker.touched.clear(); }
  const {data, info} = await sharp(await cachedBytes(rec._links.equirectangular_full.href, '.jpg'), {limitInputPixels: false}).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const img = {width: info.width, height: info.height, data: new Uint8Array(data.buffer, data.byteOffset, data.length)};
  if (decoded.size > 2) decoded.delete(decoded.keys().next().value!);
  decoded.set(rec.pano_id, img);
  return img;
}

/** The wall flat: `at(i)` is column i's place east and north of the camera. One arctangent a column and one a pixel: a city's worth has 10^10 pixels. */
function flat(img: Panorama, W: number, H: number, at: (i: number) => [number, number]): Buffer {
  const rgb = Buffer.alloc(W * H * 3), d = img.data, w = img.width, h = img.height;
  for (let i = 0; i < W; i++) {
    const [e, n] = at(i), far = Math.hypot(e, n), x = ((Math.atan2(e, n) / (2 * Math.PI) + 0.5) % 1 + 1) % 1 * w, x0 = Math.floor(x) % w, x1 = (x0 + 1) % w, fx = x - Math.floor(x);
    for (let j = 0; j < H; j++) {
      const y = (0.5 - Math.atan((TOP - (j + 0.5) / PX - EYE) / far) / Math.PI) * h, y0 = Math.floor(y), fy = y - y0, r0 = y0 * w, r1 = Math.min(h - 1, y0 + 1) * w, o = (j * W + i) * 3;
      for (let k = 0; k < 3; k++) rgb[o + k] = (d[(r0 + x0) * 3 + k] * (1 - fx) + d[(r0 + x1) * 3 + k] * fx) * (1 - fy) + (d[(r1 + x0) * 3 + k] * (1 - fx) + d[(r1 + x1) * 3 + k] * fx) * fy;
    }
  }
  return rgb;
}

const found = await findPands(wants.map(w => w.pand)), order = [...wants].sort((a, b) => (a.pano ?? '').localeCompare(b.pano ?? ''));
const walls = new Set(cuts.map(c => [c.pand, c.a.x, c.a.y].join()));
process.on('SIGTERM', () => { save(); process.exit(0); });
let done = 0;
for (const w of order) try {
  if (++done % 40 === 0) { save(); console.log(`${done} of ${order.length}`); }
  const fp = found.get(normId(w.pand));
  if (!fp) { nothing[w.key] = 'not in the building tiles'; continue; }
  const mid = {x: fp.ring.reduce((t, p) => t + p.x, 0) / fp.ring.length, y: fp.ring.reduce((t, p) => t + p.y, 0) / fp.ring.length}, near = await neighbourhood(mid), around = near.filter(o => o.ring.some(q => Math.hypot(q.x - mid.x, q.y - mid.y) < 80));
  let wall: Wall | null, recs: any[];
  if (w.pano) {
    recs = [await cachedJson(`https://api.data.amsterdam.nl/panorama/panoramas/${w.pano}/?format=json`)];
    const at = rdOf(recs[0]);
    wall = exposedWalls(fp, near).sort((p, q) => seenWidth(q, at) - seenWidth(p, at))[0] ?? null;
  } else {
    const spot = w.at && lngLatToRd(w.at);
    wall = spot ? exposedWalls(fp, near).sort((p, q) => nearestOnSeg(spot, p).d - nearestOnSeg(spot, q).d)[0] ?? null : (await pickWall(fp, near)).wall;
    const ranked = wall ? rankPanos(wall, await listPanos(wall.mid), {minD: 4, maxD: 25, strict: [5, 16], maxObliquityDeg: 50, usableObliquityDeg: 35}) : [];
    recs = [];
    for (const p of ranked) { if (recs.length === 3) break; if (p.surface !== 'W' && !hidden(rdOf(p.record), wall!.mid, around.map(o => o.ring))) recs.push(p.record); }
  }
  if (!wall || !recs.length) { nothing[w.key] = wall ? 'no photo' : 'no wall'; continue; }
  const line = [w.pand, wall.a.x, wall.a.y].join();
  if (!w.pano && walls.has(line)) { nothing[w.key] = 'same wall as another shop'; continue; }
  walls.add(line);
  // some old pictures are listed but gone (404): the next best then
  let img: Panorama | null = null, rec = recs[0];
  for (const r of recs) if (img = await pano(r).catch(() => null)) { rec = r; break; }
  if (!img) { nothing[w.key] = 'photo gone'; continue; }
  const f = localFrame(rdToLngLat(mid)), a = f.fromRd(wall.a), b = f.fromRd(wall.b), c = f.fromRd(rdOf(rec)), len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const parts = Math.ceil(len / MAX_M);
  for (let k = 0; k < parts; k++) {
    const s0 = len * k / parts - PAD, s1 = len * (k + 1) / parts + PAD, W = Math.round((s1 - s0) * PX), H = Math.round(TOP * PX), rgb = flat(img!, W, H, i => { const s = s0 + (i + 0.5) / PX; return [a[0] + u[0] * s - c[0], -(a[1] + u[1] * s - c[1])]; });
    const key = parts > 1 ? `${w.key}-${k + 1}` : w.key, file = path.join(out, `${key}.jpg`);
    await sharp(rgb, {raw: {width: W, height: H, channels: 3}}).extend({bottom: RULER, background: '#fff'}).composite([{input: overlay(W, H, [-s0 * PX, (len - s0) * PX])}]).jpeg({quality: 90}).toFile(file);
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [-u[1], u[0]];
    cuts.push({key, of: w.key, pand: w.pand, pano: rec.pano_id, date: String(rec.timestamp).slice(0, 10), s0: +s0.toFixed(2), s1: +s1.toFixed(2), front: +len.toFixed(2), top: TOP, px: PX, a: wall.a, b: wall.b, out: +((c[0] - m[0]) * n[0] + (c[1] - m[1]) * n[1]).toFixed(1), aside: +((c[0] - m[0]) * u[0] + (c[1] - m[1]) * u[1]).toFixed(1)});
  }
} catch (e) { console.log(w.key, String(e).slice(0, 160)); }
save();
console.log(`${cuts.length} pictures of ${new Set(cuts.map(c => c.of)).size} fronts in ${out}; nothing for ${Object.keys(nothing).length}`);
