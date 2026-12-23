// The city's waste bins as the street panoramas show them (lane street-realism, 2026-12-23). The register has each one's make
// and place, but the place is a metre or so off and some are gone:
//
//   curl -s 'https://api.data.amsterdam.nl/v1/objectenopenbareruimte/afvalbakken?_format=csv' -o bins.csv
//   npx tsx scripts/street-life/read-bins.ts bins.csv        then bin-model.py, then build-street-bins.ts bins.csv
//
// With --containers types.csv it reads the underground waste containers instead (containerRecords.ts), for container-model.py.
//
// For each bin up to VIEWS photos: a strip of 5 by 2.8 m at the bin's distance, with the recorded place in the middle, 100 bins to
// a file in artifacts/street-life/bins or /containers; <n>.json says for each [record, camera x, y (Rijksdriehoek), distance].
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { lngLatToRd, rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { captureYear, listPanosNear } from '../panoramas/pick.ts';
import { binRecords } from './binRecords.ts';
import { containerRecords } from './containerRecords.ts';

type P2 = readonly [number, number];
const o = process.argv.indexOf('--containers'), CONTAINERS = o > 0, OUT = `artifacts/street-life/${CONTAINERS ? 'containers' : 'bins'}`, W = 250, H = 140, PER_M = 50, FOOT_M = 0.4, EYE_M = 2.44, VIEWS = CONTAINERS ? 2 : 3, NEAR_M = 2.8, FAR_M = 9.5, APART_M = 2, JOBS = 10;
const text = readFileSync(process.argv[2], 'utf8'), records: { rd: readonly [number, number] }[] = CONTAINERS ? containerRecords(text, readFileSync(process.argv[o + 1], 'utf8')) : binRecords(text);
mkdirSync(OUT, { recursive: true });
interface Strip { record: number; rd: P2; d: number; px: Buffer }
async function strips(record: number): Promise<Strip[]> {
  const { rd } = records[record], g = rdToLngLat(rd[0], rd[1]), c = toLocal(g[0], g[1]), out: Strip[] = [], used: P2[] = [];
  const cams = (await listPanosNear([g[0], g[1]], FAR_M + 0.5, { timestampAfter: '2023-01-01' })).filter((p: any) => (p.surface_type ?? 'L') === 'L')
    .map((p: any) => { const [lng, lat] = p.geometry.coordinates, h = toLocal(lng, lat); return { p, h: h as P2, d: Math.hypot(h[0] - c[0], h[1] - c[1]), year: captureYear(p) }; }).filter((q: any) => q.d > NEAR_M && q.d < FAR_M).sort((a: any, b: any) => b.year - a.year || a.d - b.d);
  for (const q of cams) {
    if (out.length >= VIEWS) break;
    if (used.some(u => Math.hypot(u[0] - q.h[0], u[1] - q.h[1]) < APART_M)) continue;
    used.push(q.h);
    const r = await fetch(q.p._links.equirectangular_small.href).catch(() => null); if (!r?.ok) continue;
    const { data, info } = await sharp(Buffer.from(await r.arrayBuffer())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), cam = lngLatToRd(q.p.geometry.coordinates[0], q.p.geometry.coordinates[1]) as unknown as P2;
    const dx = rd[0] - cam[0], dy = rd[1] - cam[1], d = Math.hypot(dx, dy), yaw = Math.atan2(dx, dy), px = Buffer.alloc(W * H * 3);
    for (let x = 0; x < W; x++) {
      const X = ((Math.floor(((yaw + (x + 0.5 - W / 2) / PER_M / d) / (2 * Math.PI) + 0.5) * info.width) % info.width) + info.width) % info.width;
      for (let y = 0; y < H; y++) { const from = (Math.floor((0.5 - Math.atan2((H - y) / PER_M - FOOT_M - EYE_M, d) / Math.PI) * info.height) * info.width + X) * 3; data.copy(px, (y * W + x) * 3, from, from + 3); }
    }
    out.push({ record, rd: cam, d, px });
  }
  return out;
}
const PART = 100;
for (let part = 0; part * PART < records.length; part++) {
  const name = `${OUT}/${String(part).padStart(3, '0')}`; if (existsSync(`${name}.json`)) continue;
  const todo = records.map((_, i) => i).slice(part * PART, (part + 1) * PART), got: Strip[] = []; let next = 0;
  await Promise.all(Array.from({ length: JOBS }, async () => { while (next < todo.length) got.push(...await strips(todo[next++]).catch(() => [])); }));
  got.sort((a, b) => a.record - b.record);
  if (got.length) await sharp(Buffer.concat(got.map(s => s.px)), { raw: { width: W, height: H * got.length, channels: 3 } }).jpeg({ quality: 90 }).toFile(`${name}.jpg`);
  writeFileSync(`${name}.json`, JSON.stringify(got.map(s => [s.record, +s.rd[0].toFixed(2), +s.rd[1].toFixed(2), +s.d.toFixed(2)])));
  if (part % 10 === 0) console.log(`${part * PART + todo.length} of ${records.length}, ${got.length} strips in this part`);
}
