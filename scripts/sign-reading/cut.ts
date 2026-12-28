/**
 * Straight street photos of shop fronts for a picture model to read: the ground floor and sign zone of one building, laid flat,
 * with red lines where the building begins and ends and a 0-100 ruler under it (a model gives left-right places well against one).
 *
 *   node --import tsx scripts/sign-reading/cut.ts --in=list.json --out=<dir> [--px=110] [--top=6.5] [--share=1/3] [--purge]
 *
 * list.json: [{key, pand, pano?, at?}]. With `pano` the wall is the one that panorama sees widest; with `at` ([lng, lat] of a shop's
 * front) the outer wall nearest to it; with neither, the street wall. The last two take the newest straight view. A front over MAX_M
 * wide is cut in parts (key-1, key-2 ...). Writes <key>.jpg and cuts.json, which holds each picture's stretch of wall in metres, so a
 * place on the ruler can be put back on the building, and the same picture cut again elsewhere (recut in cutWall.ts).
 * `--share=k/n` does every n-th run of 40 fronts, for several at once (each its own --out). A front already in cuts.json, or named in
 * nothing.json (no wall or photo), is not done again. `--purge` drops a panorama once no longer in memory: a city's worth is 100 GB.
 * Panoramas: Gemeente Amsterdam, CC BY 4.0.
 */
import fs from 'node:fs';
import path from 'node:path';
import {cachedJson, findPands, http, lngLatToRd, nearestOnSeg, neighbourhood, normId, type Rd} from '../pand-reference/core.ts';
import {exposedWalls, pickWall, rankPanos, listPanos, type Wall} from '../pand-reference/select.ts';
import {hidden} from '../landmarks/frontPhoto.ts';
import {cutPicture, panorama, rdOf, type Cut, type Panorama} from './cutWall.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const PX = Number(arg('px') ?? 110), TOP = Number(arg('top') ?? 6.5), PAD = 1, MAX_M = 14;
http.userAgent = 'street-photo-reader/1.0';
interface Want {key: string; pand: string; pano?: string; at?: [number, number]}
const out = arg('out')!, PURGE = process.argv.includes('--purge'), [share, shares] = (arg('share') ?? '1/1').split('/').map(Number);
fs.mkdirSync(out, {recursive: true});
const saved = <T>(name: string, none: T): T => fs.existsSync(path.join(out, name)) ? JSON.parse(fs.readFileSync(path.join(out, name), 'utf8')) : none;
const cuts = saved<Cut[]>('cuts.json', []), nothing = saved<Record<string, string>>('nothing.json', {}), had = new Set([...cuts.map(c => c.of), ...Object.keys(nothing)]);
const wants = (JSON.parse(fs.readFileSync(arg('in')!, 'utf8')) as Want[]).filter((w, i) => Math.floor(i / 40) % shares === share - 1 && !had.has(w.key));
const save = () => { for (const [name, v] of [['cuts.json', cuts], ['nothing.json', nothing]] as const) { fs.writeFileSync(path.join(out, `${name}.part`), JSON.stringify(v)); fs.renameSync(path.join(out, `${name}.part`), path.join(out, name)); } };

/** How wide (radians) a wall stands in the view from `p`; 0 from behind. */
export function seenWidth(w: Pick<Wall, 'a' | 'b' | 'nx' | 'ny' | 'mid'>, p: Rd): number {
  if ((p.x - w.mid.x) * w.nx + (p.y - w.mid.y) * w.ny <= 0) return 0;
  const d = Math.atan2(w.a.y - p.y, w.a.x - p.x) - Math.atan2(w.b.y - p.y, w.b.x - p.x);
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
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
  for (const r of recs) if (img = await panorama(r, PURGE).catch(() => null)) { rec = r; break; }
  if (!img) { nothing[w.key] = 'photo gone'; continue; }
  const len = Math.hypot(wall.b.x - wall.a.x, wall.b.y - wall.a.y), parts = Math.ceil(len / MAX_M), c = rdOf(rec), date = String(rec.timestamp).slice(0, 10);
  for (let k = 0; k < parts; k++) {
    const key = parts > 1 ? `${w.key}-${k + 1}` : w.key, u = [(wall.b.x - wall.a.x) / len, (wall.b.y - wall.a.y) / len], m = [c.x - (wall.a.x + wall.b.x) / 2, c.y - (wall.a.y + wall.b.y) / 2];
    const cut: Cut = {key, of: w.key, pand: w.pand, pano: rec.pano_id, date, s0: +(len * k / parts - PAD).toFixed(2), s1: +(len * (k + 1) / parts + PAD).toFixed(2), front: +len.toFixed(2), top: TOP, px: PX, a: wall.a, b: wall.b, out: +(m[0] * u[1] - m[1] * u[0]).toFixed(1), aside: +(m[0] * u[0] + m[1] * u[1]).toFixed(1)};
    fs.writeFileSync(path.join(out, `${key}.jpg`), await cutPicture(img, c, cut));
    cuts.push(cut);
  }
} catch (e) { console.log(w.key, String(e).slice(0, 160)); }
save();
console.log(`${cuts.length} pictures of ${new Set(cuts.map(c => c.of)).size} fronts in ${out}; nothing for ${Object.keys(nothing).length}`);
