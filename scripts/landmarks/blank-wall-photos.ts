/**
 * A street photo beside the model for each blank wall of blank-walls.ts, from the same spot and in the same direction,
 * so "is it really blank?" is one look. Photos: Gemeente Amsterdam panoramas (CC BY 4.0).
 *
 *   NODE_USE_ENV_PROXY=1 node --import tsx scripts/landmarks/blank-wall-photos.ts --list=<blank-walls --out json> --dir=<out> [--ids=a,b] [--from=0 --count=24] [--per=1] [--staged]
 *
 * Writes <dir>/<model>-<n>.jpg (photo left, model right, the patch outlined in both) and <dir>/index.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {allSpecs, ROOT} from '../lib/placedFootprints';
import {rasteriseModels} from '../../src/canalRecall/glbRaster/render';
import {placedSoup, SEEN_MIN, type SeenPatch} from './blank-walls';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const API = 'https://api.data.amsterdam.nl/panorama', W = 760, H = 570, FOV = 90, HORIZON = 0.7, EYE = 2.4;
const KY = 110_574;
const KIT_RETAIL = new Set((JSON.parse(fs.readFileSync(path.join(ROOT, 'public/canal-drive/ordinary-buildings-data/chunks.json'), 'utf8')) as {chunks: {id: string; kitRetail?: unknown}[]}).chunks.filter(c => c.kitRetail).map(c => c.id));
type Pano = {id: string; date: string; e: number; s: number};

async function getJson(url: string) { const r = await fetch(url, {signal: AbortSignal.timeout(20_000)}); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json() as Promise<any>; }

/** The panorama that sees the patch best: in front of it, 0.6-2 wall widths away, recent first among equals. */
async function panoFor(p: SeenPatch): Promise<Pano | null> {
  const r = p.bearingDeg * Math.PI / 180, nx = Math.sin(r), nz = -Math.cos(r), kx = 111_320 * Math.cos(p.at[1] * Math.PI / 180), want = Math.min(35, Math.max(12, p.widthM * 0.7, (p.bottomM + p.heightM) * 0.8));
  let best: Pano | null = null, bestCost = Infinity;
  for (const f of [1, 0.4]) {
    const lng = p.at[0] + nx * want * f / kx, lat = p.at[1] - nz * want * f / KY;
    const d = await getJson(`${API}/panoramas/?near=${lng.toFixed(6)},${lat.toFixed(6)}&radius=30&srid=4326&page_size=60&timestamp_after=2019-01-01`);
    for (const q of d._embedded?.panoramas ?? []) {
      const [x, y] = q.geometry.coordinates, e = (x - p.at[0]) * kx, s = (p.at[1] - y) * KY, dist = Math.hypot(e, s), front = (e * nx + s * nz) / dist;
      if (front < 0.4 || dist < 5) continue;
      const cost = Math.abs(dist - want) / 10 + (1 - front) * 4 + (2026 - Number(q.timestamp.slice(0, 4))) * 0.12;
      if (cost < bestCost) { bestCost = cost; best = {id: q.pano_id, date: q.timestamp.slice(0, 10), e, s}; }
    }
    if (best) break;
  }
  return best;
}

async function pair(p: SeenPatch, n: number, dir: string) {
  const spec = allSpecs().find(s => s.id === p.id)!, file = path.join(ROOT, 'public/canal-drive', spec.modelUrl.replace(/^\.\//, '').replace(/\?.*$/, ''));
  const [pano, {place, anchor}] = await Promise.all([panoFor(p), placedSoup(spec, file)]);
  if (!pano || !place) return {...p, file: null, pano: null};
  const kx = 111_320 * Math.cos(anchor[1] * Math.PI / 180), cx = (p.at[0] - anchor[0]) * kx, cz = (anchor[1] - p.at[1]) * KY, ex = cx + pano.e, ez = cz + pano.s;
  // Whole degrees: the service reads a fraction as heading 0 without saying so.
  const heading = Math.round((Math.atan2(cx - ex, -(cz - ez)) * 180 / Math.PI + 360) % 360) % 360, h = heading * Math.PI / 180;
  const res = await fetch(`${API}/thumbnail/${pano.id}/?heading=${heading}&fov=${FOV}&width=${W}&horizon=${1 - HORIZON}`, {signal: AbortSignal.timeout(30_000)});
  if (!res.ok) throw new Error(`thumbnail ${res.status}`);
  const photo = await sharp(Buffer.from(await res.arrayBuffer())).resize(W, H, {fit: 'cover', position: 'top'}).toBuffer();
  // Same horizon as the photo: a level camera on a taller picture, cropped.
  const full = Math.round(2 * H * HORIZON), f = W / 2 / Math.tan(FOV * Math.PI / 360), vfov = 2 * Math.atan(full / 2 / f) * 180 / Math.PI;
  const r = place.deg * Math.PI / 180, k = place.scale, o = place.origin, sx = k * (place.mirror ? -1 : 1);
  const at = (x: number, y: number, z: number): number[] => [Math.cos(r) * x - Math.sin(r) * z, y, Math.sin(r) * x + Math.cos(r) * z];
  // The game shows a block's kit-retail variant where the manifest names one (its corner shops are only in that file); a `.kr.glb` without its entry is a leftover.
  // `--staged`: a block just compiled and not installed yet (staging/block-face/<face>/chunk.glb).
  const staged = process.argv.includes('--staged') ? path.join(ROOT, 'staging/block-face', p.id.replace(/^chunk-face-/, ''), 'chunk.glb') : '';
  const drawn = staged && fs.existsSync(staged) ? staged : KIT_RETAIL.has(p.id) ? file.replace(/\.glb$/, '.kr.glb') : file;
  const [img] = await rasteriseModels([{file: drawn, rotationY: -r, scale: [sx, k, k], position: at(-o[0] * sx, -o[1] * k, -o[2] * k)}],
    [{eye: [ex, EYE, ez], target: [ex + Math.sin(h), EYE, ez - Math.cos(h)], fov: vfov, width: W, height: full, near: 0.3, far: 3000}] as never, {look: 'recipe', windowGrid: true, supersample: 1});
  const model = await sharp(Buffer.from(img.rgba.buffer, img.rgba.byteOffset, img.rgba.byteLength), {raw: {width: W, height: full, channels: 4}}).extract({left: 0, top: 0, width: W, height: H}).removeAlpha().png().toBuffer();
  // The patch, projected with the same camera.
  const b = p.bearingDeg * Math.PI / 180, tx = Math.cos(b), tz = Math.sin(b);
  const px = (u: number, y: number) => { const x = cx + tx * u - ex, z = cz + tz * u - ez, d = Math.max(0.5, x * Math.sin(h) - z * Math.cos(h)), l = x * Math.cos(h) + z * Math.sin(h); return `${(W / 2 + f * l / d).toFixed(0)},${(H * HORIZON - f * (y - EYE) / d).toFixed(0)}`; };
  const w = p.widthM / 2, y0 = p.bottomM, y1 = p.bottomM + p.heightM, poly = [px(-w, y0), px(w, y0), px(w, y1), px(-w, y1)].join(' ');
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><polygon points="${poly}" fill="none" stroke="#ff2bd6" stroke-width="3"/></svg>`);
  const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${2 * W}" height="26"><rect width="100%" height="100%" fill="#111"/><text x="6" y="18" font-family="sans-serif" font-size="15" fill="#fff">#${n} ${p.id.replace(/&/g, '')} | ${p.widthM}x${p.heightM} m from ${p.bottomM} m | ${p.street.replace(/&/g, '')} | photo ${pano.date}</text></svg>`);
  const out = path.join(dir, `${String(n).padStart(3, '0')}-${p.id}.jpg`);
  await sharp({create: {width: 2 * W, height: H + 26, channels: 3, background: '#111'}}).composite([{input: label, left: 0, top: 0}, {input: await sharp(photo).composite([{input: svg}]).toBuffer(), left: 0, top: 26}, {input: await sharp(model).composite([{input: svg}]).toBuffer(), left: W, top: 26}]).jpeg({quality: 82}).toFile(out);
  return {...p, file: path.basename(out), pano: pano.id, panoDate: pano.date, heading};
}

const dir = arg('dir')!, ids = arg('ids')?.split(','), per = Number(arg('per') ?? 1), from = Number(arg('from') ?? 0), count = Number(arg('count') ?? 24);
fs.mkdirSync(dir, {recursive: true});
const rows = (JSON.parse(fs.readFileSync(arg('list')!, 'utf8')).rows as SeenPatch[]).filter(r => !r.party && r.seenM >= SEEN_MIN).sort((a, b) => b.rank - a.rank), taken = new Map<string, number>();
const todo = rows.filter(r => { if (ids && !ids.includes(r.id)) return false; const n = taken.get(r.id) ?? 0; taken.set(r.id, n + 1); return n < per; }).slice(from, from + count);
const index: unknown[] = []; let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < todo.length) { const i = next++; try { index.push(await pair(todo[i], from + i, dir)); } catch (e) { console.error(todo[i].id, String(e).slice(0, 160)); } } }));
fs.writeFileSync(path.join(dir, `index-${from}.json`), JSON.stringify(index));
console.log(`${index.length} pairs in ${dir}`);
