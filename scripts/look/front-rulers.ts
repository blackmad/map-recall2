/**
 * Random pre-war street fronts, straightened from the city's panoramas under a metre ruler, for reading window widths by eye.
 *
 *   node --import tsx scripts/look/front-rulers.ts [--per=24] [--skip=0] [--out=artifacts/front-rulers]
 *
 * The window sizes in look/eraWindows.ts first came from the hand-made fronts, and more than half of those had never stated a
 * width: they carried the kit's own fallback of 0.58. A size for the whole city needs fronts nobody chose or drew.
 * The sample is every pre-1945 house in hash order, so a rerun takes the same fronts and --skip takes the next ones.
 * Photos: Gemeente Amsterdam panoramas, CC BY 4.0.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { findPands, neighbourhood, normId } from '../pand-reference/core.ts';
import { listPanosNear } from '../panoramas/pick.ts';
import { exposedWalls, rankPanos, type RankWindow } from '../pand-reference/select.ts';
import { cutPerspective, loadEquirect } from '../house-frames/photo.ts';
import { aimPose, frameFor, gridConvergenceDeg, wallPoint } from '../house-frames/pose.ts';
import { loadCity, reportPeriod } from './cityIndex.ts';

const arg = (k: string, d: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const PER = Number(arg('per', '24')), SKIP = Number(arg('skip', '0')), OUT = arg('out', 'artifacts/front-rulers');
const WINDOW: RankWindow = { minD: 5, maxD: 30, strict: [7, 20], maxObliquityDeg: 35, usableObliquityDeg: 30 };
/** Pixels to the metre, the widest and highest piece of front shown, and the photo each is cut from. */
const PX = 40, WIDE_M = 8, HIGH_M = 12.5, PHOTO = { width: 1600, height: 1400 }, COLS = 6;
const CELL = { w: WIDE_M * PX, h: HIGH_M * PX };

const hash = (id: string) => createHash('sha1').update(`front-ruler:${id}`).digest('hex');
type Front = { id: string; period: string; year: number; wallM: number; png: Buffer };

async function front(id: string, period: string, year: number): Promise<Front | null> {
  const fp = (await findPands([id])).get(normId(id));
  if (!fp || fp.height < 7) return null;
  const centre = { x: fp.ring.reduce((s, p) => s + p.x, 0) / fp.ring.length, y: fp.ring.reduce((s, p) => s + p.y, 0) / fp.ring.length };
  const walls = exposedWalls(fp, await neighbourhood(centre)).filter(w => w.len >= 3.5), panos = await listPanosNear(centre, 45, { timestampAfter: '2021-01-01' });
  const best = walls.flatMap(wall => { const pano = rankPanos(wall, panos, WINDOW)[0]; return pano ? [{ wall, pano }] : []; }).sort((a, b) => a.pano.distM + a.pano.obliquityDeg - b.pano.distM - b.pano.obliquityDeg)[0];
  const image = best && await loadEquirect(best.pano.record, 'medium');
  if (!best || !image) return null;
  const { wall: w, pano } = best, shown = Math.min(WIDE_M, w.len), ux = (w.b.x - w.a.x) / w.len, uy = (w.b.y - w.a.y) / w.len;
  const end = (s: number) => ({ x: w.mid.x + ux * s * shown / 2, y: w.mid.y + uy * s * shown / 2 });
  const quad = { a: end(-1), b: end(1), heightM: Math.min(fp.height, HIGH_M) }, at = pano.record.geometry.coordinates.slice(0, 2) as [number, number];
  const pose = aimPose({ lngLat: at }, quad, PHOTO), frame = frameFor(pose), photo = cutPerspective(image, frame, gridConvergenceDeg(at));
  const px = Buffer.alloc(CELL.w * CELL.h * 3, 255), flip = wallPoint(frame, pose, quad, 0, 3).x > wallPoint(frame, pose, quad, shown, 3).x;
  for (let y = 0; y < CELL.h; y++) for (let x = 0; x < Math.round(shown * PX); x++) {
    const u = x / PX, p = wallPoint(frame, pose, quad, flip ? shown - u : u, (CELL.h - y) / PX), sx = Math.round(p.x), sy = Math.round(p.y);
    if (p.depth <= 0 || sx < 0 || sy < 0 || sx >= PHOTO.width || sy >= PHOTO.height) continue;
    for (let c = 0; c < 3; c++) px[(y * CELL.w + x) * 3 + c] = photo.data[(sy * PHOTO.width + sx) * 3 + c];
  }
  return { id, period, year, wallM: +w.len.toFixed(1), png: await sharp(px, { raw: { width: CELL.w, height: CELL.h, channels: 3 } }).png().toBuffer() };
}
const ruler = (n: number) => {
  const lines = [];
  for (let m = 0; m <= WIDE_M; m += 0.5) lines.push(`<rect x="${m * PX}" y="0" width="1" height="${m % 1 ? 8 : 16}" fill="#ff00c8"/>`);
  for (let m = 0; m <= HIGH_M; m++) lines.push(`<rect x="0" y="${CELL.h - m * PX}" width="${CELL.w}" height="1" fill="#ff00c8" opacity="0.45"/>`);
  for (let m = 0; m <= WIDE_M; m++) lines.push(`<rect x="${m * PX}" y="0" width="1" height="${CELL.h}" fill="#00e5ff" opacity="0.45"/>`);
  return Buffer.from(`<svg width="${CELL.w}" height="${CELL.h}">${lines.join('')}<rect y="${CELL.h - 26}" width="44" height="26"/><text x="4" y="${CELL.h - 6}" font-size="20" fill="#fff" font-family="sans-serif">${n}</text></svg>`);
};

fs.mkdirSync(OUT, { recursive: true });
const city = loadCity().filter(b => b.year && b.year < 1945 && /\d{16}$/.test(b.id) && b.areaM2 > 35).sort((a, b) => hash(a.id).localeCompare(hash(b.id)));
for (const period of (arg('periods', 'canal,c19,school')).split(',')) {
  const pool = city.filter(b => reportPeriod(b.year!) === period).slice(SKIP), got: Front[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (got.length < PER && next < pool.length) {
      const b = pool[next++];
      try { const f = await front(b.id.slice(-16), period, b.year!); if (f && got.length < PER) got.push(f); } catch (e) { console.error(b.id, (e as Error).message.slice(0, 100)); }
    }
  }));
  got.sort((a, b) => hash(a.id).localeCompare(hash(b.id)));
  for (let s = 0; s * COLS * 2 < got.length; s++) {
    const cells = got.slice(s * COLS * 2, (s + 1) * COLS * 2);
    await sharp({ create: { width: COLS * (CELL.w + 6), height: 2 * (CELL.h + 6), channels: 3, background: '#000' } })
      .composite(cells.flatMap((f, i) => { const left = i % COLS * (CELL.w + 6), top = Math.floor(i / COLS) * (CELL.h + 6); return [{ input: f.png, left, top }, { input: ruler(s * COLS * 2 + i + 1), left, top }]; }))
      .jpeg({ quality: 88 }).toFile(path.join(OUT, `${period}-${s}.jpg`));
  }
  fs.writeFileSync(path.join(OUT, `${period}.json`), JSON.stringify(got.map(({ png: _, ...f }, i) => ({ n: i + 1, ...f })), null, 1));
  console.log(`${period}: ${got.length} fronts from ${next} tried`);
}
