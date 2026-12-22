// One side of a street in 180 degree pictures with a ruler, to read long hedges and garden walls from (front-notes.ts takes them):
//
//   npx tsx scripts/street-life/front-wide.ts <street-slug> <panorama numbers, comma separated> <R|L> <out.jpg>
//
// The numbers are those of artifacts/street-life/front-sheets/<street-slug>/panos.json (front-sheet.ts --street writes it).
// 0 on the ruler is square to the street, minus is behind the camera's way of travel.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';
import { panoramaThumbnailUrl } from '../panoramas/pick.ts';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
const [,, slug, list, side, out] = process.argv, dir = `artifacts/street-life/front-sheets/${slug}`;
const P = JSON.parse(readFileSync(`${dir}/panos.json`, 'utf8')); const S = side === 'L' ? -90 : 90;
const rd = (p: any) => lngLatToRd(p.at) as any; const rows: Buffer[] = [];
for (const n of list.split(',').map(Number)) {
  const a = rd(P[Math.max(0, n - 1)]), b = rd(P[Math.min(P.length - 1, n + 1)]), c = Math.round(((Math.atan2(b.x - a.x, b.y - a.y) * 180 / Math.PI + S) % 360 + 360) % 360), f = `${dir}/wide-${n}-${side}.jpg`, tiles: any[] = [];
  for (const [i, h] of [c - 45, c + 45].entries()) { const g = f.replace('.jpg', `-${i}.jpg`);
    if (!existsSync(g)) { const r = await fetch(panoramaThumbnailUrl(P[n].id, { heading: (h + 360) % 360, width: 900, aspect: 1, fov: 90 })); if (!r.ok) throw new Error(`${n} ${r.status}`); writeFileSync(g, Buffer.from(await r.arrayBuffer())); }
    tiles.push({ input: await sharp(g).resize(900, 900, { fit: 'fill' }).extract({ left: 0, top: 400, width: 900, height: 330 }).toBuffer(), left: i * 900, top: 0 }); }
  let t = ''; for (let g = -90; g <= 90; g += 5) t += `<path d="M${(g + 90) * 10} 330v-${g % 10 ? 7 : 14}" stroke="#ff0" stroke-width="2"/>${g % 10 ? '' : `<text x="${(g + 90) * 10}" y="312" text-anchor="middle">${g}</text>`}`;
  tiles.push({ input: Buffer.from(`<svg width="1800" height="330"><g font-family="sans-serif" font-size="17" fill="#ff0">${t}<rect width="110" height="24"/><text x="6" y="18" fill="#ff0">${n} c=${c}</text></g></svg>`), left: 0, top: 0 });
  rows.push(await sharp({ create: { width: 1800, height: 330, channels: 3, background: '#000' } }).composite(tiles).jpeg({ quality: 85 }).toBuffer());
}
await sharp({ create: { width: 1800, height: 335 * rows.length, channels: 3, background: '#000' } }).composite(rows.map((input, i) => ({ input, left: 0, top: i * 335 }))).jpeg({ quality: 85 }).toFile(out);
