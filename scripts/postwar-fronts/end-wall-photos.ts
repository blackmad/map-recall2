/**
 * A straightened street photo of every end wall in end-list-*.json (end-walls-list.ts) that a city panorama shows
 * (Gemeente Amsterdam, CC BY 4.0), for the window reader (end-wall-model.py).
 *
 *   node --import tsx scripts/postwar-fronts/end-wall-photos.ts [--town=0363] [--first=<pand>,...]
 *
 * Writes artifacts/postwar-fronts/end-photos/<pand>.jpg, the wall from its left end to its right one, 40 pixels a metre,
 * with the pavement at the bottom, and end-photos.jsonl with one line per wall, or why it has none. Goes on where it stopped.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as core from '../pand-reference/core.ts';
import * as select from '../pand-reference/select.ts';
import { loadPano, rectifyWall } from '../pand-reference/rectify.ts';
import { rayBlocked } from '../house-crops/flags.ts';
import type { EndWallItem } from './end-walls-list.ts';

core.http.userAgent = 'MapRecall-PostwarFronts/1.0';
core.http.minGapMs = 60;
const OUT = path.resolve(import.meta.dirname, '../../artifacts/postwar-fronts'), DIR = path.join(OUT, 'end-photos'), LOG = path.join(OUT, 'end-photos.jsonl');
const town = process.argv.find(a => a.startsWith('--town='))?.slice(7) ?? '0363';
const PPM = 40, LOOK_M = 45;
fs.mkdirSync(DIR, { recursive: true });
const short = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, '');
const done = new Set(fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map(l => (JSON.parse(l) as { id: string }).id) : []);
const items = fs.readdirSync(OUT).filter(f => /^end-list-\d+\.json$/.test(f)).flatMap(f => JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')) as EndWallItem[])
  .filter(w => short(w.id).startsWith(town) && !done.has(short(w.id))).sort((p, q) => p.left.x - q.left.x);
const first = process.argv.find(a => a.startsWith('--first='))?.slice(8).split(',') ?? [];
items.sort((p, q) => Number(first.includes(short(q.id))) - Number(first.includes(short(p.id))));
console.log(`${items.length} walls to look for, ${done.size} done`);

async function shoot(w: EndWallItem): Promise<Record<string, unknown>> {
  const len = Math.hypot(w.right.x - w.left.x, w.right.y - w.left.y), ux = (w.right.x - w.left.x) / len, uy = (w.right.y - w.left.y) / len;
  // Seen from outside with the left end on the left, the wall faces the viewer: its normal is the direction turned right.
  const wall: select.Wall = { a: w.left, b: w.right, len, nx: uy, ny: -ux, mid: { x: (w.left.x + w.right.x) / 2, y: (w.left.y + w.right.y) / 2 }, roadDistM: 0, facing: 1 };
  const rings = (await core.neighbourhood(wall.mid)).filter(o => o.id !== w.id && Math.hypot(o.ring[0].x - wall.mid.x, o.ring[0].y - wall.mid.y) < LOOK_M + 60).map(o => o.ring);
  const camera = (p: select.PanoPick) => core.lngLatToRd([p.record.geometry.coordinates[0], p.record.geometry.coordinates[1]]);
  const all = select.rankPanos(wall, await select.listPanos(wall.mid));
  if (!all.length) return { none: 'no panorama' };
  const seen = all.filter(p => p.obliquityDeg <= 45 && !rayBlocked(camera(p), wall.mid, [wall.nx, wall.ny], rings));
  if (!seen.length) return { none: 'hidden or too slanted' };
  let best: { crop: NonNullable<ReturnType<typeof rectifyWall>>; pick: select.PanoPick } | null = null;
  for (const pick of seen.slice(0, 3)) {
    // The 4,000 pixel panorama: 30 pixels a metre or more on a wall 20 m off, at a quarter of the download.
    const medium = { ...pick, record: { ...pick.record, _links: { ...pick.record._links, equirectangular_full: undefined } } };
    const pano = await loadPano(medium), crop = pano && rectifyWall(pano.img, pick, wall, w.topM, PPM);
    if (!crop || crop.missingFraction > 0.15) continue;
    if (!best || crop.foliage < best.crop.foliage) best = { crop, pick };
    if (crop.foliage < 0.12) break;
  }
  if (!best) return { none: 'no usable photo' };
  fs.writeFileSync(path.join(DIR, `${short(w.id)}.jpg`), best.crop.jpeg);
  const { crop, pick } = best;
  return { lenM: +len.toFixed(2), topM: w.topM, ppm: crop.ppm, w: crop.width, h: crop.height, foliage: +crop.foliage.toFixed(2), obliquity: Math.round(pick.obliquityDeg), distM: +pick.distM.toFixed(1), pano: pick.panoId, date: pick.timestamp?.slice(0, 10), bearing: Math.round((Math.atan2(wall.nx, wall.ny) * 180 / Math.PI + 360) % 360) };
}
core.panoTracker.touched = new Set();
let i = 0, photos = 0;
const t0 = Date.now();
await Promise.all(Array.from({ length: 8 }, async () => {
  while (i < items.length) {
    const w = items[i++];
    let row: Record<string, unknown>;
    try { row = await shoot(w); } catch (e) { console.error(short(w.id), String((e as Error).message).slice(0, 120)); continue; }
    if (!row.none) photos++;
    fs.appendFileSync(LOG, JSON.stringify({ id: short(w.id), ...row }) + '\n');
    if (core.panoTracker.touched!.size > 150) { const old = core.panoTracker.touched!; core.panoTracker.touched = new Set(); await core.purgeFiles(old); }
    if (i % 200 < 1) console.log(`${i} walls, ${photos} photos, ${Math.round((Date.now() - t0) / 1000)} s`);
  }
}));
console.log(`done: ${photos} photos of ${items.length} walls`);
