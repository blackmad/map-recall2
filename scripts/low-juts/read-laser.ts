// How high every small street-side jut really stands, read from the laser's height raster (AHN, PDOK's open coverage
// service, 0.5 m): artifacts/low-juts/laser-<part>.jsonl, one line per jut. build-low-juts.ts decides from it.
//
//   node --import tsx scripts/low-juts/read-laser.ts [--part=0/3] [--squares=20]     about 15 minutes for the city in 3 parts
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { Pt } from '../../src/canalRecall/lowJuts/outline.ts';
import { streetJuts, type FoundJut } from './buildings.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const WORK = path.resolve(import.meta.dirname, '../../artifacts/low-juts'), KM = 1000, PAD = 10, run = promisify(execFile);
fs.mkdirSync(WORK, { recursive: true });
const [part, parts] = (arg('part') ?? '0/1').split('/').map(Number), squares = new Map<string, FoundJut[]>();
for (const j of streetJuts()) { const q = j.jut.outline[0], key = `${Math.floor(q[0] / KM)} ${Math.floor(q[1] / KM)}`; (squares.get(key) ?? squares.set(key, []).get(key)!).push(j); }
const todo = [...squares.keys()].sort().filter((_, i) => i % parts === part).slice(0, Number(arg('squares') ?? Infinity));
console.log(`${[...squares.values()].reduce((s, l) => s + l.length, 0)} street-side juts in ${squares.size} squares; this part ${todo.length}`);

async function raster(coverage: string, x: number, y: number, scale: string): Promise<{ data: Float32Array; w: number; h: number }> {
  const file = path.join(WORK, `${coverage}-${x}-${y}.tif`);
  const url = `https://service.pdok.nl/rws/ahn/wcs/v1_0?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=${coverage}&FORMAT=image/tiff&SUBSET=x(${x - PAD},${x + KM + PAD})&SUBSET=y(${y - PAD},${y + KM + PAD})${scale}`;
  await run('curl', ['-sSf', '--retry', '3', '--retry-all-errors', '-m', '240', '-o', file, url]);
  const { data, info } = await sharp(file, { limitInputPixels: false }).extractChannel(0).raw({ depth: 'float' }).toBuffer({ resolveWithObject: true });
  fs.unlinkSync(file);
  const f = new Float32Array(data.buffer, data.byteOffset, data.byteLength / 4);
  for (let i = 0; i < f.length; i++) if (!(f[i] > -30 && f[i] < 300)) f[i] = NaN;
  return { data: f, w: info.width, h: info.height };
}
const inside = (x: number, y: number, r: readonly Pt[]): boolean => {
  let k = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) k = !k;
  return k;
};
const r2 = (n: number) => Math.round(n * 100) / 100;

const out = fs.createWriteStream(path.join(WORK, `laser-${part}.jsonl`));
let done = 0;
async function square(key: string): Promise<void> {
  const [kx, ky] = key.split(' ').map(n => Number(n) * KM);
  const [top, ground] = await Promise.all([raster('dsm_05m', kx, ky, ''), raster('dtm_05m', kx, ky, '&SCALEFACTOR=0.25')]);
  const side = KM + 2 * PAD, x0 = kx - PAD, y1 = ky + KM + PAD;
  const near = (r: { data: Float32Array; w: number; h: number }, x: number, y: number, reach: number, keep: (px: number, py: number) => boolean): number[] => {
    const c = side / r.w, got: number[] = [];
    for (let j = Math.max(0, Math.floor((y1 - y - reach) / c)); j <= Math.min(r.h - 1, (y1 - y + reach) / c); j++) for (let i = Math.max(0, Math.floor((x - reach - x0) / c)); i <= Math.min(r.w - 1, (x + reach - x0) / c); i++) {
      const v = r.data[j * r.w + i];
      if (Number.isFinite(v) && keep(x0 + (i + 0.5) * c, y1 - (j + 0.5) * c)) got.push(v);
    }
    return got.sort((a, b) => a - b);
  };
  for (const f of squares.get(key)!) {
    const { outline, out: o, depthM } = f.jut, a = outline[0], z = outline[outline.length - 1], mx = (a[0] + z[0]) / 2, my = (a[1] + z[1]) / 2;
    const off = (x: number, y: number) => (x - a[0]) * o[0] + (y - a[1]) * o[1];
    const street = near(ground, mx + o[0] * (depthM + 2), my + o[1] * (depthM + 2), 5, (x, y) => off(x, y) > depthM);
    // A cell on the wall's line holds the roof's edge as well: only those clear of it.
    const cells = near(top, mx + o[0] * depthM / 2, my + o[1] * depthM / 2, 5, (x, y) => off(x, y) > Math.min(0.3, depthM / 2) && inside(x, y, outline));
    const behind = near(top, mx - o[0] * 1.2, my - o[1] * 1.2, 1, () => true);
    const g = street.length ? street[Math.floor(street.length / 2)] : NaN;
    out.write(`${JSON.stringify({ id: f.id, polygon: f.polygon, from: f.jut.from, corners: f.jut.corners, heightM: f.heightM, tile: f.tile, streetM: r2(f.streetM), widthM: r2(f.jut.widthM), depthM: r2(depthM), areaM2: r2(f.jut.areaM2), wallM: r2(f.jut.wallM), outline: outline.map(p => p.map(r2)), out: o.map(v => Math.round(v * 1e4) / 1e4), cells: Number.isFinite(g) ? cells.map(v => r2(v - g)) : [], behindM: Number.isFinite(g) && behind.length ? r2(behind[Math.floor(behind.length / 2)] - g) : null })}\n`);
  }
  if (++done % 10 === 0) console.log(`${done}/${todo.length} squares`);
}
let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < todo.length) { const key = todo[next++]; try { await square(key); } catch (e) { console.log(`FAIL ${key}: ${(e as Error).message.slice(0, 200)}`); process.exitCode = 1; } } }));
out.end();
console.log(`${done}/${todo.length} squares`);
