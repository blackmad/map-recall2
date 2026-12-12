/**
 * Painted fronts reader (lane painted-fronts-20261212): per pand, painted (white, cream, grey, black, other) or brick,
 * from the Gemeente Amsterdam panoramas (CC BY 4.0). Colour logic: src/canalRecall/look/paintedFronts.ts. Here: the
 * street wall (house-frames rankCandidates: pand-reference pickWall, line-of-sight filter), the captures, the crop.
 *
 *   export PAND_REFERENCE_CACHE="$(bash ~/Code/map-recall2-worktrees/_integrator-tools/pano-cache-attach.sh)" || exit 1
 *   node --max-old-space-size=4096 --import tsx scripts/look/painted-fronts/read.ts --ids=<file: one id per line>
 *        --out=<file.jsonl> [--crops=<dir on the external drive>] [--captures=3] [--tries=6] [--min-gap-ms=500]
 *
 * Per pand: up to `tries` captures 5-30 m from the wall and at most 40 deg off square, on distinct days, cached ones
 * first, then leaf-off months, squarer and nearer; read until `captures` are usable. The crop is the wall rectified
 * straight out of the equirect (pilot run-colour read.ts): 10-90 % of its length, from FRONT_BAND_LO_M (above the ground
 * floor: shopfronts, doors and plinths are not the front's finish) to 92 % of its height, at most 16 m.
 * One JSON line per pand with every capture's receipt; resumable (pands already in --out are skipped).
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';
import { CACHE_DIR, findPands, http, lngLatToRd, type Footprint } from '../../pand-reference/core.ts';
import { rankCandidates, type Args } from '../../house-frames/frames.ts';
import { gridConvergenceDeg, rdToLocal, toPanoDirection, PANO_EYE_HEIGHT_M, type WallQuad } from '../../house-frames/pose.ts';
import { loadEquirect, type PanoSize, type Rgb8 } from '../../house-frames/photo.ts';
import { directionToPixel } from '../../../src/canalRecall/facade/rectify.ts';
import { combinePand, isTmx, readCaptureFinish, type CaptureFinish, type CropPixels, type PandFinish } from '../../../src/canalRecall/look/paintedFronts.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const LEAF_OFF = new Set([11, 12, 1, 2, 3]);
/** Lowest metre of the read band: above a ground storey of up to about 4 m. */
export const FRONT_BAND_LO_M = 4;

export type CaptureReceipt = { panoId: string; captured: string; distM: number; obliquityDeg: number; cached: boolean; crop?: string; finish: CaptureFinish | null };
export type PandReceipt = { id: string; wall?: { lenM: number; heightM: number }; note?: string; captures: CaptureReceipt[]; result: PandFinish; ms: number; bytes: number };

const cachedFile = (href: string) => path.join(CACHE_DIR, crypto.createHash('sha1').update(href).digest('hex') + '.jpg');
const hrefOf = (record: any, size: PanoSize) => record?._links?.[size === 'small' ? 'equirectangular_small' : size === 'medium' ? 'equirectangular_medium' : 'equirectangular_full']?.href as string | undefined;
const isCached = (record: any, size: PanoSize) => { const h = hrefOf(record, size); return !!h && fs.existsSync(cachedFile(h)); };

/** The wall band read: from FRONT_BAND_LO_M to 92 % of the height, at most 16 m; null under 2.5 m of band. */
export function frontBand(heightM: number): [number, number] | null {
  const lo = FRONT_BAND_LO_M, hi = Math.min(16, heightM * 0.92);
  return hi - lo >= 2.5 ? [lo, hi] : null;
}

/** The wall rectified straight out of the equirect (nearest pixel), u along the wall, v metres from vTop down. */
export function rectifyFromEquirect(img: Rgb8, cam: [number, number], wall: WallQuad, opts: { ppm: number; u: [number, number]; v: [number, number] }): CropPixels {
  const len = Math.hypot(wall.b.x - wall.a.x, wall.b.y - wall.a.y), conv = gridConvergenceDeg(cam);
  const u0 = len * opts.u[0], u1 = len * opts.u[1], [v0, v1] = opts.v;
  const W = Math.max(8, Math.round((u1 - u0) * opts.ppm)), H = Math.max(8, Math.round((v1 - v0) * opts.ppm));
  const local = (u: number) => rdToLocal({ x: wall.a.x + (wall.b.x - wall.a.x) * u / len, y: wall.a.y + (wall.b.y - wall.a.y) * u / len }, cam);
  const pa = local(u0), pb = local(u1);
  const data = new Uint8Array(W * H * 3);
  for (let j = 0; j < H; j++) {
    const z = v1 - (j + 0.5) / opts.ppm - PANO_EYE_HEIGHT_M;
    for (let i = 0; i < W; i++) {
      const t = (i + 0.5) / W;
      const [px, py] = directionToPixel(toPanoDirection([pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, z], conv), img, 'centre');
      const xi = ((Math.floor(px) % img.width) + img.width) % img.width, yi = Math.max(0, Math.min(img.height - 1, Math.floor(py)));
      const o = (yi * img.width + xi) * 3, q = (j * W + i) * 3;
      data[q] = img.data[o]; data[q + 1] = img.data[o + 1]; data[q + 2] = img.data[o + 2];
    }
  }
  return { data, width: W, height: H, channels: 3 };
}

const ARGS: Args = { pands: [], season: 'any', preferObliquityDeg: 30, maxDistM: 30, query: '', label: 'painted-fronts', out: '', panoSize: 'small', max: Infinity, reopenEvery: 40, prepOnly: true, postOnly: false, reusePhotos: false, inputName: 'painted-fronts' };

export async function readPand(id: string, o: { captures: number; tries: number; crops: string | null }, fps?: Map<string, Footprint>): Promise<PandReceipt> {
  const t0 = Date.now(), b0 = http.bytes;
  const done = (r: Omit<PandReceipt, 'ms' | 'bytes'>): PandReceipt => ({ ...r, ms: Date.now() - t0, bytes: http.bytes - b0 });
  const fp = (fps ?? await findPands([id])).get(`NL.IMBAG.Pand.${id}`);
  if (!fp) return done({ id, captures: [], result: { read: false, why: 'not in the building tiles', usable: 0, captures: 0 } });
  let c;
  try { c = await rankCandidates({ id }, fp, ARGS); } catch (e) { return done({ id, captures: [], result: { read: false, why: `candidates failed: ${(e as Error).message.slice(0, 80)}`, usable: 0, captures: 0 } }); }
  if ('skip' in c) return done({ id, captures: [], result: { read: false, why: `no street wall or capture (${c.skip})`, usable: 0, captures: 0 } });
  const quad = c.quad, lenM = Math.hypot(quad.b.x - quad.a.x, quad.b.y - quad.a.y), band = frontBand(quad.heightM);
  const wall = { lenM: +lenM.toFixed(1), heightM: +quad.heightM.toFixed(1) };
  if (!band || lenM < 2.5) return done({ id, wall, captures: [], result: { read: false, why: `wall too small (${lenM.toFixed(1)} x ${quad.heightM.toFixed(1)} m)`, usable: 0, captures: 0 } });
  const pool = c.ranked.filter(p => p.obliquityDeg <= 40 && p.distM >= 5 && p.distM <= 30);
  const score = (p: typeof pool[number]) => (isCached(p.record, 'small') ? 100 : 0) + (LEAF_OFF.has(Number(String(p.timestamp).slice(5, 7))) ? 10 : 0) - p.obliquityDeg / 8 - Math.abs(p.distM - 14) / 4;
  const order = [...pool].sort((a, b) => score(b) - score(a));
  const days = new Set<string>(), caps: CaptureReceipt[] = [];
  for (const p of order) {
    if (caps.filter(r => r.finish?.ok).length >= o.captures || caps.length >= o.tries) break;
    const day = String(p.timestamp).slice(0, 10);
    if (days.has(day)) continue;
    days.add(day);
    const cached = isCached(p.record, 'small');
    let finish: CaptureFinish | null = null, crop: string | undefined;
    try {
      const img = await loadEquirect(p.record, 'small');
      if (img) {
        const cam: [number, number] = [p.record.geometry.coordinates[0], p.record.geometry.coordinates[1]];
        const mid = { x: (quad.a.x + quad.b.x) / 2, y: (quad.a.y + quad.b.y) / 2 }, camRd = lngLatToRd(cam);
        const d = Math.max(3, Math.hypot(mid.x - camRd.x, mid.y - camRd.y));
        const ppm = Math.max(6, Math.min(32, Math.round(img.width / (2 * Math.PI) / d)));
        const px = rectifyFromEquirect(img, cam, quad, { ppm, u: [0.1, 0.9], v: band });
        finish = readCaptureFinish(px, isTmx(p.panoId));
        if (o.crops) {
          crop = path.join(o.crops, id, `${p.panoId}.jpg`);
          fs.mkdirSync(path.dirname(crop), { recursive: true });
          await sharp(Buffer.from(px.data as Uint8Array), { raw: { width: px.width, height: px.height, channels: 3 } }).jpeg({ quality: 85 }).toFile(crop);
        }
      }
    } catch { finish = null; }
    caps.push({ panoId: p.panoId, captured: String(p.timestamp), distM: +p.distM.toFixed(1), obliquityDeg: +p.obliquityDeg.toFixed(1), cached, ...(crop ? { crop } : {}), finish });
  }
  const result = caps.length ? combinePand(caps.map(r => r.finish).filter((f): f is CaptureFinish => !!f)) : { read: false, why: pool.length ? 'no capture could be read' : 'no capture within 5-30 m and 40 deg', usable: 0, captures: 0 };
  return done({ id, wall, note: c.note, captures: caps, result });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!process.env.PAND_REFERENCE_CACHE?.startsWith('/Volumes/CanalPanoCache')) { console.error('PAND_REFERENCE_CACHE must point at the external panorama cache (pano-cache-attach.sh)'); process.exit(2); }
  const out = arg('out'), idsFile = arg('ids');
  if (!out || !idsFile) { console.error('--ids=<file> --out=<file.jsonl> required'); process.exit(2); }
  http.minGapMs = Math.max(500, Number(arg('min-gap-ms') ?? 500));
  http.userAgent = 'MapRecall-PaintedFronts/1.0 (+https://github.com/blackmad/map-recall2; CC BY 4.0 Gemeente Amsterdam panoramas)';
  const o = { captures: Number(arg('captures') ?? 3), tries: Number(arg('tries') ?? 6), crops: arg('crops') ?? null };
  const ids = fs.readFileSync(idsFile, 'utf8').split(/\s+/).filter(Boolean).map(s => s.replace(/^NL\.IMBAG\.Pand\./, ''));
  const doneIds = new Set<string>();
  if (fs.existsSync(out)) for (const line of fs.readFileSync(out, 'utf8').split('\n')) if (line.trim()) { try { doneIds.add(JSON.parse(line).id); } catch { /* cut line */ } }
  const todo = ids.filter(i => !doneIds.has(i));
  console.log(`${ids.length} pands, ${doneIds.size} done, ${todo.length} to read`);
  const fps = await findPands(todo);
  const t0 = Date.now();
  let i = 0;
  for (const id of todo) {
    const r = await readPand(id, o, fps);
    fs.appendFileSync(out, JSON.stringify(r) + '\n');
    i++;
    if (i % 10 === 0 || i === todo.length) console.log(`${i}/${todo.length} ${((Date.now() - t0) / 60000).toFixed(1)} min; ${(http.bytes / 1e9).toFixed(3)} GB in ${http.requests} requests; last ${id} ${r.result.read ? `${r.result.verdict} ${r.result.family ?? ''} c${r.result.confidence}` : `not read: ${r.result.why}`}`);
  }
}
