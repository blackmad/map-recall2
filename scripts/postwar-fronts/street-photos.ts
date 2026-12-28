/**
 * Straightened street photos for the flats that have no front of their own yet (street-reads.ts), one per design and place,
 * the most copied designs first, for the balcony reader and end-wall-model.py --photos (Gemeente Amsterdam, CC BY 4.0).
 *
 *   node --import tsx scripts/postwar-fronts/street-photos.ts --out=<folder> [--first-set=10] [--limit=<designs>]
 *
 * Reads artifacts/postwar-fronts/: street-walls-*.jsonl, end-list-*.json, flats/cuts.json. Writes <folder>/set-<nn>/<key>.jpg
 * (red lines at the ends of the front, a ruler of 0 to 100 below), cuts.jsonl (streetPhoto.ts StreetCut and where it was
 * taken) and designs.jsonl (what became of each design). Goes on where it stopped.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import * as core from '../pand-reference/core.ts';
import * as select from '../pand-reference/select.ts';
import { foliageFraction, loadPano, rectifyWall, type Crop } from '../pand-reference/rectify.ts';
import { rayBlocked } from '../house-crops/flags.ts';
import { READ_FRONTS_FILE } from '../../src/canalRecall/houseLine/readFronts.ts';
import { designs, pieces, readTimes } from './streetDesigns.ts';
import type { StreetWall } from './street-walls-list.ts';

core.http.userAgent = 'MapRecall-PostwarFronts/1.0';
core.http.minGapMs = 75;
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(ROOT, 'artifacts/postwar-fronts');
const arg = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TO = path.resolve(arg('out')!), FIRST_SET = Number(arg('first-set') ?? 10), LIMIT = Number(arg('limit') ?? Infinity);
const json = <T>(file: string) => JSON.parse(fs.readFileSync(file, 'utf8')) as T;
const lines = <T>(file: string) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l) as T) : []);
/** Photos in a set; a front keeps its photos together, so a set can hold a few more. */
const SET_SIZE = 150, PPM = 60, MARGIN_M = 1, RULER_PX = 34;
/** Above the drawn height the photo goes on (m): the register is often a storey short. */
const OVER_M = 2.5;
/** Share of leaves in the part of a photo that holds the windows: good enough to stop looking, and too much to read. */
const CLEAR = 0.06, HIDDEN = 0.25;
/** Flats of one design tried, and photos of each. */
const FLATS = 4, PANOS = 3, LOOK_M = 45;

const walls = new Map<string, StreetWall[]>();
for (const f of fs.readdirSync(OUT).filter(f => /^street-walls-\d+\.jsonl$/.test(f))) for (const w of lines<StreetWall>(path.join(OUT, f))) if (w.id.startsWith('0363')) walls.set(w.id, [...(walls.get(w.id) ?? []), w]);
const has = json<{ streets?: { pands: Record<string, string> } }>(path.join(ROOT, 'public/data/extracts/amsterdam', READ_FRONTS_FILE)).streets?.pands ?? {};
const ends = fs.readdirSync(OUT).filter(f => /^end-list-\d+\.json$/.test(f)).flatMap(f => json<{ id: string; left: core.Rd; right: core.Rd }[]>(path.join(OUT, f)));
const shot = new Set(json<{ of: string }[]>(path.join(OUT, 'flats/cuts.json')).map(c => c.of));
const todo = designs(walls, { has: id => id in has, shot: id => shot.has(id), ends }).slice(0, LIMIT);
console.log(`${todo.length} designs for ${todo.reduce((s, d) => s + d.covers, 0)} flats`);

type Piece = { crop: Crop; pick: select.PanoPick; leaves: number };
async function shoot(w: StreetWall, s0: number, s1: number, rings: core.Rd[][], camera: (p: select.PanoPick) => core.Rd): Promise<Piece | null> {
  const ux = (w.right.x - w.left.x) / w.lenM, uy = (w.right.y - w.left.y) / w.lenM, at = (s: number): core.Rd => ({ x: w.left.x + ux * s, y: w.left.y + uy * s });
  const wall: select.Wall = { a: at(s0), b: at(s1), len: s1 - s0, nx: uy, ny: -ux, mid: at((s0 + s1) / 2), roadDistM: 0, facing: 1 };
  const seen = select.rankPanos(wall, await select.listPanos(wall.mid)).filter(p => p.obliquityDeg <= 40 && !rayBlocked(camera(p), wall.mid, [wall.nx, wall.ny], rings));
  let best: Piece | null = null;
  for (const pick of seen.slice(0, PANOS)) {
    const pano = await loadPano(pick), crop = pano && rectifyWall(pano.img, pick, wall, w.topM + OVER_M - 1.5, PPM, undefined, 60);
    if (!crop || crop.missingFraction > 0.1 || crop.washedOut > 0.6) continue;
    const { data, info } = await sharp(crop.jpeg).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // Between the pavement's hedges and the sky.
    const y0 = Math.floor(info.height * 0.12), y1 = Math.floor(info.height - 2.5 * crop.ppm);
    const leaves = y1 > y0 ? foliageFraction(data.subarray(y0 * info.width * 4, y1 * info.width * 4), info.width, y1 - y0) : 1;
    if (!best || leaves < best.leaves) best = { crop, pick, leaves };
    if (leaves < CLEAR) break;
  }
  return best && best.leaves <= HIDDEN ? best : null;
}

/** The photo with red lines where the front begins and ends, and the ruler. */
async function ruled({ crop }: Piece, s0: number, s1: number, lenM: number): Promise<Buffer> {
  const { width: w, height: h } = crop, x = (s: number) => (s - s0) / (s1 - s0) * w, marks: string[] = [];
  for (let k = 0; k <= 10; k++) { const at = Math.min(w - 1, k * w / 10); marks.push(`<path d="M${at} ${h}v8" stroke="#000" stroke-width="2"/><text x="${Math.min(w - 14, Math.max(8, at))}" y="${h + 27}" font-family="sans-serif" font-size="19" text-anchor="middle">${k * 10}</text>`); }
  for (const s of [0, lenM]) if (s >= s0 && s <= s1) marks.push(`<path d="M${x(s)} 0V${h}" stroke="#e8141e" stroke-width="3"/>`);
  return sharp(crop.jpeg).extend({ bottom: RULER_PX, background: '#ffffff' }).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h + RULER_PX}">${marks.join('')}</svg>`) }]).jpeg({ quality: 88 }).toBuffer();
}

fs.mkdirSync(TO, { recursive: true });
const CUTS = path.join(TO, 'cuts.jsonl'), DESIGNS = path.join(TO, 'designs.jsonl');
const done = new Set(lines<{ id: string }>(DESIGNS).map(d => d.id));
let n = lines(CUTS).length, i = 0, found = 0;
core.panoTracker.touched = new Set();
const t0 = Date.now(), r2 = (v: number) => Math.round(v * 100) / 100;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (i < todo.length) {
    const design = todo[i++], { walls: like, covers } = design;
    if (done.has(like[0].id)) continue;
    const got: string[] = [];
    try {
      for (const w of like.slice(0, FLATS)) {
        const mid = { x: (w.left.x + w.right.x) / 2, y: (w.left.y + w.right.y) / 2 };
        const rings = (await core.neighbourhood(mid)).filter(o => o.id.slice(-16) !== w.id && Math.hypot(o.ring[0].x - mid.x, o.ring[0].y - mid.y) < LOOK_M + 60).map(o => o.ring);
        const camera = (p: select.PanoPick) => core.lngLatToRd([p.record.geometry.coordinates[0], p.record.geometry.coordinates[1]]);
        const parts = pieces(w.lenM, MARGIN_M), shots: Piece[] = [];
        for (const [s0, s1] of parts) { const s = await shoot(w, s0, s1, rings, camera); if (!s) break; shots.push(s); }
        if (shots.length < parts.length) continue;
        const pictures = await Promise.all(shots.map((s, k) => ruled(s, parts[k][0], parts[k][1], w.lenM)));
        const set = `set-${String(FIRST_SET + Math.floor(n / SET_SIZE)).padStart(2, '0')}`; n += parts.length;
        fs.mkdirSync(path.join(TO, set), { recursive: true });
        shots.forEach(({ crop, pick, leaves }, k) => {
          const key = parts.length > 1 ? `${w.id}-${k + 1}` : w.id, cam = camera(pick), ux = (w.right.x - w.left.x) / w.lenM, uy = (w.right.y - w.left.y) / w.lenM;
          fs.writeFileSync(path.join(TO, set, `${key}.jpg`), pictures[k]);
          fs.appendFileSync(CUTS, JSON.stringify({ key, of: w.id, pand: w.id, set, pano: pick.panoId, date: pick.timestamp.slice(0, 10), s0: r2(parts[k][0]), s1: r2(parts[k][1]), front: r2(w.lenM), top: r2(crop.height / crop.ppm), px: crop.ppm, a: w.left, b: w.right,
            out: +((cam.x - w.left.x) * uy - (cam.y - w.left.y) * ux).toFixed(1), aside: +(((cam.x - mid.x) * ux + (cam.y - mid.y) * uy)).toFixed(1), leaves: r2(leaves), block: w.block, year: w.year, heightM: w.topM, covers }) + '\n');
        });
        got.push(w.id);
        if (got.length >= readTimes(design)) break;
      }
    } catch (e) { console.error(like[0].id, String((e as Error).message).slice(0, 120)); continue; }
    if (got.length) found++;
    fs.appendFileSync(DESIGNS, JSON.stringify({ id: like[0].id, covers, photos: got }) + '\n');
    if (core.panoTracker.touched!.size > 60) { const old = core.panoTracker.touched!; core.panoTracker.touched = new Set(); await core.purgeFiles(old); }
    if (i % 50 < 1) console.log(`${i} designs, ${found} photographed, ${n} photos, ${Math.round((Date.now() - t0) / 1000)} s`);
  }
}));
console.log(`done: ${found} designs, ${n} photos`);
