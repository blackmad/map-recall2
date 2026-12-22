/**
 * Shop photo reader, step 1: straightened ground-floor cuts of a building's shop wall, one per stored panorama.
 *
 *   node --import tsx scripts/shop-photos/cut.ts --shops=<shops.json> --out=<dir> [--shard=0/3] [--per=5]
 *
 * Panoramas come from the drive's archive only (no requests). A pixel of a cut is a point on the wall's plane: x metres
 * along the wall from its left end as seen from the street (minus MARGIN_M), y metres over the pavement. A panorama is
 * used only where its line of sight to the wall is not blocked by another building (`seen`, per metre of wall), so a sign
 * is never given to a building the camera could not see.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { findPands, lngLatToRd, nearestOnSeg, neighbourhood, normId, type Footprint, type Rd } from '../pand-reference/core.ts';
import { exposedWalls, pickWall, type Wall } from '../pand-reference/select.ts';
import { directionToPixel } from '../../src/canalRecall/facade/rectify.ts';
import { archivedImage, archivedNear, imageUrl, openForReading } from '../panoramas/archive/store.ts';
import { PANO_EYE_HEIGHT_M } from '../house-frames/pose.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = arg('out')!, PER = Number(arg('per') ?? 5), [shard, shards] = (arg('shard') ?? '0/1').split('/').map(Number);
const MARGIN_M = 1, TOP_M = 6.5, MAX_WALL_M = 26, MAX_PPM = 140, RADIUS_M = 25, MAX_OBLIQUITY = 50;
type Shop = { pand: string; address: string; at?: [number, number] };
const shops = (JSON.parse(fs.readFileSync(arg('shops')!, 'utf8')) as Shop[]).filter((_, i) => i % shards === shard);
const archive = openForReading();
if (!archive) throw new Error('the panorama archive is not connected');
fs.mkdirSync(OUT, { recursive: true });

const cross = (o: Rd, a: Rd, b: Rd) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
const hits = (p: Rd, q: Rd, a: Rd, b: Rd) => cross(p, q, a) * cross(p, q, b) < 0 && cross(a, b, p) * cross(a, b, q) < 0;
const blocked = (cam: Rd, p: Rd, rings: Rd[][]) => rings.some(r => r.some((a, i) => i + 1 < r.length && hits(cam, p, a, r[i + 1])));

const pands = await findPands(shops.map(s => s.pand));
const index: unknown[] = [];
for (const s of shops) {
  const fp = pands.get(normId(s.pand));
  if (!fp) { index.push({ ...s, skip: 'no footprint' }); continue; }
  const others: Footprint[] = (await neighbourhood(fp.ring[0])).filter(o => o.id !== fp.id);
  const node = s.at && lngLatToRd(s.at);
  let wall: Wall | null | undefined = node && exposedWalls(fp, others).map(w => ({ w, d: nearestOnSeg(node, w).d })).sort((p, q) => p.d - q.d).find(x => x.d <= 6)?.w;
  wall ??= (await pickWall(fp, others)).wall;
  if (!wall) { index.push({ ...s, skip: 'no wall on the street' }); continue; }
  // Left to right as seen from the street: the footprint runs counter-clockwise, so a wall runs left to right from outside.
  const ux = (wall.b.x - wall.a.x) / wall.len, uy = (wall.b.y - wall.a.y) / wall.len;
  const centre = node ? Math.max(0, Math.min(wall.len, (node.x - wall.a.x) * ux + (node.y - wall.a.y) * uy)) : wall.len / 2;
  const s0 = wall.len <= MAX_WALL_M ? 0 : Math.max(0, Math.min(wall.len - MAX_WALL_M, centre - MAX_WALL_M / 2)), s1 = Math.min(wall.len, s0 + MAX_WALL_M);
  const at = (m: number): Rd => ({ x: wall!.a.x + ux * m, y: wall!.a.y + uy * m }), mid = at((s0 + s1) / 2);
  const cams = archivedNear(archive.db, mid, RADIUS_M).flatMap(p => {
    const off = (p.x - mid.x) * wall!.nx + (p.y - mid.y) * wall!.ny, d = Math.hypot(p.x - mid.x, p.y - mid.y);
    const ob = Math.acos(Math.min(1, off / d)) * 180 / Math.PI;
    // A narrow street (Kalverstraat) has one capture every 8 m, 3 to 6 m off the wall: the second view of a shop is a slant one.
    return off > 2.5 && ob <= (off < 7 ? 62 : MAX_OBLIQUITY) ? [{ p, off, ob }] : [];
  }).sort((a, b) => a.ob - b.ob);
  const cuts = [];
  for (const { p, off, ob } of cams) {
    if (cuts.length >= PER) break;
    const rings = others.map(o => o.ring), seen: number[] = [];
    for (let m = s0 + 0.5; m < s1; m++) { const q = at(m); seen.push(blocked(p, { x: q.x + wall.nx * 0.3, y: q.y + wall.ny * 0.3 }, rings) ? 0 : 1); }
    if (seen.reduce((a, b) => a + b, 0) < seen.length * 0.6) continue;
    const bytes = archivedImage(imageUrl(p.path, 8000));
    if (!bytes) continue;
    const { data, info } = await sharp(bytes).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const ppm = Math.min(MAX_PPM, Math.round(info.width / (2 * Math.PI * off)));
    const w = Math.round((s1 - s0 + 2 * MARGIN_M) * ppm), h = Math.round(TOP_M * ppm), rgb = Buffer.alloc(w * h * 3), W = info.width, H = info.height;
    for (let i = 0; i < w; i++) {
      const q = at(s0 - MARGIN_M + (i + 0.5) / ppm), dx = q.x - p.x, dy = q.y - p.y;
      for (let j = 0; j < h; j++) {
        const [u, v] = directionToPixel([dx, dy, TOP_M - (j + 0.5) / ppm - PANO_EYE_HEIGHT_M], info, 'centre');
        const x0 = Math.floor(u - 0.5), y0 = Math.max(0, Math.min(H - 2, Math.floor(v - 0.5))), fx = u - 0.5 - x0, fy = Math.max(0, Math.min(1, v - 0.5 - y0)), xa = (x0 + W) % W, xb = (xa + 1) % W;
        for (let c = 0; c < 3; c++) rgb[(j * w + i) * 3 + c] = (data[(y0 * W + xa) * 3 + c] * (1 - fx) + data[(y0 * W + xb) * 3 + c] * fx) * (1 - fy) + (data[((y0 + 1) * W + xa) * 3 + c] * (1 - fx) + data[((y0 + 1) * W + xb) * 3 + c] * fx) * fy;
      }
    }
    const file = `${s.pand}-${cuts.length}.png`;
    await sharp(rgb, { raw: { width: w, height: h, channels: 3 } }).png({ compressionLevel: 3 }).toFile(path.join(OUT, file));
    cuts.push({ file, pano: p.id, date: p.ts.slice(0, 10), standoffM: +off.toFixed(1), obliquityDeg: Math.round(ob), ppm, seen });
  }
  index.push({ ...s, wall: { lenM: +wall.len.toFixed(2), s0: +s0.toFixed(2), s1: +s1.toFixed(2), a: [wall.a.x, wall.a.y], u: [ux, uy] }, marginM: MARGIN_M, topM: TOP_M, cuts, ...(cuts.length ? {} : { skip: 'no stored photo faces it' }) });
}
fs.writeFileSync(path.join(OUT, `index-${shard}.json`), JSON.stringify(index, null, 1));
console.log(`shard ${shard}: ${index.length} buildings, ${index.reduce((n: number, x: any) => n + (x.cuts?.length ?? 0), 0)} cuts, ${index.filter((x: any) => x.skip).length} skipped`);
