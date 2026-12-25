// Read both slopes of every one-ridge roof from the laser's own height raster (AHN, PDOK's open coverage service, 0.5 m)
// into scripts/data/laser-saddles.json.gz: pand -> [ridge dm, ridge offset dm from the outline's middle across the ridge,
// left pitch, right pitch, left reach dm, right reach dm, cells, street side -1 left, 1 right, 0 unclear]. stamp-saddles.ts draws its eaves from it.
//
//   node --import tsx scripts/roofs/laser-saddles.ts [--part=0/3] [--tiles=20]     about 20 minutes for the city in 3 parts;
//                                                                          --keep keeps the rasters (5 GB) for another run
//   node --import tsx scripts/roofs/laser-saddles.ts --merge=3
//
// Heights are above the street: the lower third of the ground raster round the house. Left is the side with the smaller v,
// v = -x sin(a) + y cos(a) for a ridge at angle a (degrees counter-clockwise from east, national grid).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import sharp from 'sharp';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { lngLatToRd } from '../../src/canalRecall/rdCoordinates.ts';
import { routingWayRecords } from '../../src/canalRecall/routingWayParts.ts';
import { streetSideOf, type Pt } from '../../src/canalRecall/roofs/streetSide.ts';
import { laserSaddle, type LaserCell } from '../../src/canalRecall/roofs/laserSaddle.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const EXTRACT = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam'), OUT = path.resolve(import.meta.dirname, '../data/laser-saddles.json.gz');
const WORK = path.resolve(import.meta.dirname, '../../artifacts/roofs/laser'), PREFIX = 'NL.IMBAG.Pand.', read = (f: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString());
fs.mkdirSync(WORK, { recursive: true });

const [part, parts] = (arg('part') ?? '0/1').split('/').map(Number), KM = 1000, PAD = 40;
interface House { id: string; ring: [number, number][]; deg: number }
const squares = new Map<string, House[]>(), seen = new Set<string>();
for (const x of fs.readdirSync(path.join(EXTRACT, 'ridge-axes/14'))) for (const name of fs.readdirSync(path.join(EXTRACT, 'ridge-axes/14', x))) {
  const bag = path.join(EXTRACT, 'bag-tiles/14', x, name.replace('.json.gz', '.geojson.gz'));
  if (!fs.existsSync(bag)) continue;
  const ridge = read(path.join(EXTRACT, 'ridge-axes/14', x, name)).ridge as Record<string, number>;
  for (const f of read(bag).features) {
    const id = String(f.properties.id).slice(PREFIX.length), deg = ridge[id];
    if (deg === undefined || seen.has(id)) continue;
    seen.add(id);
    const ring = (f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0]).map((q: number[]) => lngLatToRd(q[0], q[1])) as [number, number][];
    const key = `${Math.floor(ring[0][0] / KM)} ${Math.floor(ring[0][1] / KM)}`;
    (squares.get(key) ?? squares.set(key, []).get(key)!).push({ id, ring, deg });
  }
}

/** The streets a house can face, in squares of 100 m: the named ones, and the unnamed ones apart. */
function streets(): Record<'named' | 'other', Map<string, [Pt, Pt][]>> {
  const out = { named: new Map<string, [Pt, Pt][]>(), other: new Map<string, [Pt, Pt][]>() };
  for (const w of routingWayRecords(JSON.parse(fs.readFileSync(path.join(EXTRACT, 'streets-routing.json'), 'utf8')) as { name: string; highway?: string; path: [number, number][]; paths?: [number, number][][] }[])) {
    if (/motorway|trunk|busway/.test(w.highway ?? '')) continue;
    const map = w.name && !/service|cycleway/.test(w.highway ?? '') ? out.named : out.other, pts = w.path.map(([lat, lng]) => lngLatToRd(lng, lat) as Pt);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [p, q] = [pts[i], pts[i + 1]];
      for (let x = Math.floor(Math.min(p[0], q[0]) / 100); x <= Math.max(p[0], q[0]) / 100; x++) for (let y = Math.floor(Math.min(p[1], q[1]) / 100); y <= Math.max(p[1], q[1]) / 100; y++) (map.get(`${x} ${y}`) ?? map.set(`${x} ${y}`, []).get(`${x} ${y}`)!).push([p, q]);
    }
  }
  return out;
}

if (arg('merge')) {
  const all: Record<string, number[]> = {}, ways = streets(), sides = [0, 0, 0];
  for (let i = 0; i < Number(arg('merge')); i++) for (const line of fs.readFileSync(path.join(WORK, `part-${i}.jsonl`), 'utf8').split('\n')) if (line) { const [id, row] = JSON.parse(line); all[id] = row; }
  for (const houses of squares.values()) for (const { id, ring, deg } of houses) {
    if (!all[id]) continue;
    const a = (deg * Math.PI) / 180, us = ring.map(p => p[0] * Math.cos(a) + p[1] * Math.sin(a)), vs = ring.map(p => -p[0] * Math.sin(a) + p[1] * Math.cos(a));
    const u = (Math.min(...us) + Math.max(...us)) / 2, v = (Math.min(...vs) + Math.max(...vs)) / 2, mid: Pt = [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)];
    const near = (map: Map<string, [Pt, Pt][]>) => [-1, 0, 1].flatMap(dx => [-1, 0, 1].flatMap(dy => map.get(`${Math.floor(mid[0] / 100) + dx} ${Math.floor(mid[1] / 100) + dy}`) ?? []));
    const box = { mid, deg, halfM: (Math.max(...vs) - Math.min(...vs)) / 2 }, side = streetSideOf(box, near(ways.named)) || streetSideOf(box, near(ways.other));
    all[id].push(side); sides[side + 1]++;
  }
  const sorted = Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify(sorted), { level: 9 }));
  console.log(`${Object.keys(sorted).length} saddles, ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB; the street is on the left of ${sides[0]}, on the right of ${sides[2]}, unclear for ${sides[1]}`);
  process.exit(0);
}

const todo = [...squares.keys()].sort().filter((_, i) => i % parts === part).slice(0, Number(arg('tiles') ?? Infinity));

const run = promisify(execFile);
/** The proxy settings are curl's own. A cell without a measurement is NaN. */
async function raster(coverage: string, x: number, y: number, scale: string): Promise<{ data: Float32Array; w: number; h: number }> {
  const url = `https://service.pdok.nl/rws/ahn/wcs/v1_0?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=${coverage}&FORMAT=image/tiff&SUBSET=x(${x - PAD},${x + KM + PAD})&SUBSET=y(${y - PAD},${y + KM + PAD})${scale}`;
  const file = path.join(WORK, `${coverage}-${x}-${y}.tif`);
  if (!fs.existsSync(file)) { await run('curl', ['-sSf', '--retry', '3', '--retry-all-errors', '-m', '240', '-o', `${file}.part`, url]); fs.renameSync(`${file}.part`, file); }
  const { data, info } = await sharp(file, { limitInputPixels: false }).extractChannel(0).raw({ depth: 'float' }).toBuffer({ resolveWithObject: true });
  if (!process.argv.includes('--keep')) fs.unlinkSync(file);
  const f = new Float32Array(data.buffer, data.byteOffset, data.byteLength / 4);
  for (let i = 0; i < f.length; i++) if (!(f[i] > -30 && f[i] < 300)) f[i] = NaN;
  return { data: f, w: info.width, h: info.height };
}

const inside = (x: number, y: number, r: readonly [number, number][]): boolean => {
  let k = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) k = !k;
  return k;
};

const out = fs.createWriteStream(path.join(WORK, `part-${part}.jsonl`));
let done = 0, kept = 0, houses = 0;
async function square(key: string): Promise<void> {
  const [kx, ky] = key.split(' ').map(n => Number(n) * KM);
  const [top, ground] = await Promise.all([raster('dsm_05m', kx, ky, ''), raster('dtm_05m', kx, ky, '&SCALEFACTOR=0.1')]);
  const side = KM + 2 * PAD, cell = side / top.w, gcell = side / ground.w, x0 = kx - PAD, y1 = ky + KM + PAD;
  const zAt = (i: number, j: number) => top.data[j * top.w + i];
  for (const { id, ring, deg } of squares.get(key)!) {
    houses++;
    const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), lo = [Math.min(...xs), Math.min(...ys)], hi = [Math.max(...xs), Math.max(...ys)];
    const near: number[] = [];
    for (let j = Math.floor((y1 - hi[1] - 10) / gcell); j <= (y1 - lo[1] + 10) / gcell; j++) for (let i = Math.floor((lo[0] - 10 - x0) / gcell); i <= (hi[0] + 10 - x0) / gcell; i++) { const g = ground.data[j * ground.w + i]; if (i >= 0 && i < ground.w && Number.isFinite(g)) near.push(g); }
    if (!near.length) continue;
    const street = near.sort((a, b) => a - b)[Math.floor(near.length * 0.3)], a = (deg * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a);
    const vs = ring.map(p => -p[0] * uy + p[1] * ux), mid = (Math.min(...vs) + Math.max(...vs)) / 2, cells: LaserCell[] = [];
    for (let j = Math.max(1, Math.floor((y1 - hi[1]) / cell)); j <= Math.min(top.h - 2, (y1 - lo[1]) / cell); j++) for (let i = Math.max(1, Math.floor((lo[0] - x0) / cell)); i <= Math.min(top.w - 2, (hi[0] - x0) / cell); i++) {
      const x = x0 + (i + 0.5) * cell, y = y1 - (j + 0.5) * cell;
      if (!inside(x, y, ring)) continue;
      const gx = (zAt(i + 1, j) - zAt(i - 1, j)) / (2 * cell), gy = (zAt(i, j - 1) - zAt(i, j + 1)) / (2 * cell), z = zAt(i, j) - street;
      if (Number.isFinite(gx + gy + z)) cells.push({ v: -x * uy + y * ux - mid, z, dv: -gx * uy + gy * ux, du: gx * ux + gy * uy });
    }
    const s = laserSaddle(cells);
    if (!s) continue;
    kept++;
    const dm = (n: number) => Math.round(n * 10);
    out.write(`${JSON.stringify([id, [dm(s.ridgeM), dm(s.ridgeV), Math.round(s.left.pitch), Math.round(s.right.pitch), dm(s.left.reach), dm(s.right.reach), s.left.n + s.right.n]])}\n`);
  }
  done++;
  if (done % 10 === 0) console.log(`${done}/${todo.length} squares, ${kept}/${houses} houses`);
}
let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < todo.length) { const key = todo[next++]; try { await square(key); } catch (e) { console.log(`FAIL ${key}: ${(e as Error).message.slice(0, 200)}`); process.exitCode = 1; } } }));
out.end();
console.log(`${done}/${todo.length} squares, ${kept}/${houses} houses`);
