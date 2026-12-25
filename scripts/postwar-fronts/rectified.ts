/**
 * Post-war fronts, step 2: straightened street fronts of the read houses, with a metre grid, to measure windows on.
 *
 *   node --import tsx scripts/postwar-fronts/rectified.ts --ids=<pand,...>
 *
 * Writes artifacts/postwar-fronts/rectified/<pand>.jpg (1 m grid, 0 at the pavement). What was measured is in windows.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import * as core from '../pand-reference/core.ts';
import * as select from '../pand-reference/select.ts';
import { loadPano, rectifyWall } from '../pand-reference/rectify.ts';

core.http.userAgent = 'MapRecall-PostwarFronts/1.0';
core.http.minGapMs = 120;
const OUT = path.resolve(import.meta.dirname, '../../artifacts/postwar-fronts');
const sample = JSON.parse(fs.readFileSync(path.join(OUT, 'sample.json'), 'utf8'));
fs.mkdirSync(path.join(OUT, 'rectified'), { recursive: true });
const ids = process.argv.find(a => a.startsWith('--ids='))!.slice(6).split(',');
await Promise.all(ids.map(async id => {
  const s = sample[id], fp = (await core.findPands([id])).get(core.normId(id))!;
  const c = { x: fp.ring.reduce((n, p) => n + p.x, 0) / fp.ring.length, y: fp.ring.reduce((n, p) => n + p.y, 0) / fp.ring.length };
  const picked = await select.pickWall(fp, await core.neighbourhood(c));
  const wall = [picked.wall, ...(picked.others ?? [])].find(w => w && Math.abs(((Math.atan2(w.nx, w.ny) * 180 / Math.PI + 360) % 360) - s.bearingDeg) < 2 && Math.round(w.len) === s.wallM);
  if (!wall) { console.error(id, 'wall not found'); return; }
  const pick = select.rankPanos(wall, await select.listPanos(wall.mid)).find(p => p.panoId === s.panoId);
  const pano = pick && await loadPano(pick);
  const crop = pano && rectifyWall(pano.img, pick!, wall, s.heightM, 50);
  if (!crop) { console.error(id, 'no crop'); return; }
  const W = crop.width, H = crop.height, ppm = crop.ppm, lines: string[] = [];
  for (let m = 0; m * ppm < W; m++) lines.push(`<path d="M${m * ppm} 0V${H}" stroke="${m % 5 ? '#ff0' : '#f0f'}" stroke-width="${m % 5 ? 1 : 2}"/>`);
  for (let m = 0; m * ppm < H; m++) lines.push(`<path d="M0 ${H - m * ppm}H${W}" stroke="${m % 5 ? '#ff0' : '#f0f'}" stroke-width="${m % 5 ? 1 : 2}"/>`);
  await sharp(crop.jpeg).composite([{ input: Buffer.from(`<svg width="${W}" height="${H}">${lines.join('')}</svg>`) }]).jpeg({ quality: 85 }).toFile(path.join(OUT, 'rectified', `${id}.jpg`));
}));
