/**
 * Bare-walls pano look (lane bare-walls-20261211): the newest Gemeente Amsterdam capture near a target, aimed at it.
 *   node --import tsx scripts/bare-walls/pano.ts --target=<lng,lat> [--near=<lng,lat>] [--r=40] --out=<file.jpg> [--fov=80]
 * Prints the capture id, year, heading and record URL (open data, data.amsterdam.nl).
 */
import fs from 'node:fs';
import { listPanosNear, orderRecencyFirst, panoramaRecordUrl, panoramaThumbnailUrl } from '../panoramas/pick.ts';

const arg = (n: string, d = '') => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const target = arg('target').split(',').map(Number) as [number, number];
const near = (arg('near') || arg('target')).split(',').map(Number) as [number, number];
const R = Number(arg('r', '40')), out = arg('out'), fov = Number(arg('fov', '80'));
const KX = 111_320 * Math.cos(target[1] * Math.PI / 180), KY = 110_540;
const list = await listPanosNear(near, R);
const usable = list.filter(p => { const [x, y] = p.geometry.coordinates; return Math.hypot((x - target[0]) * KX, (y - target[1]) * KY) > 6; });
const [best] = orderRecencyFirst(usable.sort((a, b) => {
  const d = (p: any) => Math.hypot((p.geometry.coordinates[0] - near[0]) * KX, (p.geometry.coordinates[1] - near[1]) * KY);
  return d(a) - d(b);
}));
if (!best) { console.log(JSON.stringify({ error: 'no capture', n: list.length })); process.exit(1); }
const [cx, cy] = best.geometry.coordinates;
const heading = (Math.atan2((target[0] - cx) * KX, (target[1] - cy) * KY) * 180 / Math.PI + 360) % 360;
const url = panoramaThumbnailUrl(best.pano_id, { heading: heading.toFixed(1), width: 1200, aspect: 1.5, horizon: 0.4, fov });
const res = await fetch(url, { headers: { 'User-Agent': 'map-recall2 (github.com/blackmad/map-recall2)' } });
if (!res.ok) { console.log(JSON.stringify({ error: res.status, url })); process.exit(1); }
fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
console.log(JSON.stringify({ pano: best.pano_id, at: [cx, cy], year: best.mission_year ?? best.timestamp, heading: +heading.toFixed(1), distM: +Math.hypot((target[0] - cx) * KX, (target[1] - cy) * KY).toFixed(1), record: panoramaRecordUrl(best.pano_id), out }));
