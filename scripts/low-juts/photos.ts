// Street photos of small juts with the outline the game raises drawn over them, twenty to a sheet, to see by eye which are low.
//
//   node --import tsx scripts/low-juts/photos.ts --list=<juts.json> --out=<sheet.jpg>     rows of read-laser.ts, up to 20
//
// Photos: Gemeente Amsterdam panoramas, CC BY 4.0.
import fs from 'node:fs';
import sharp from 'sharp';
import { listPanosNear } from '../panoramas/pick.ts';
import { cutPerspective, loadEquirect } from '../house-frames/photo.ts';
import { aimPose, frameFor, gridConvergenceDeg, wallOutline } from '../house-frames/pose.ts';
import { lngLatToRd } from '../../src/canalRecall/rdCoordinates.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
type Row = { id: string; outline: [number, number][]; out: [number, number]; widthM: number; depthM: number; heightM: number; label?: string };
const rows = (JSON.parse(fs.readFileSync(arg('list')!, 'utf8')) as Row[]).slice(0, 20), W = 480, H = 400;

async function photo(r: Row): Promise<Buffer | null> {
  const a = r.outline[0], z = r.outline[r.outline.length - 1], mid = { x: (a[0] + z[0]) / 2, y: (a[1] + z[1]) / 2 }, [ox, oy] = r.out;
  const front = { x: mid.x + ox * r.depthM, y: mid.y + oy * r.depthM };
  type Pano = Parameters<typeof loadEquirect>[0];
  let best: { pano: Pano; at: [number, number]; score: number } | null = null;
  for (const timestampAfter of ['2022-01-01', undefined]) {
    for (const p of await listPanosNear(front, 28, { timestampAfter }) as Pano[]) {
      const at = (p as { geometry: { coordinates: number[] } }).geometry.coordinates.slice(0, 2) as [number, number], [x, y] = lngLatToRd(at[0], at[1]);
      const d = Math.hypot(x - front.x, y - front.y), ahead = ((x - front.x) * ox + (y - front.y) * oy) / d;
      if (d < 3 || ahead < 0.35) continue;
      // A little from the side shows how far it stands out.
      const score = -Math.abs(d - 8) - 6 * Math.abs(ahead - 0.8);
      if (!best || score > best.score) best = { pano: p, at, score };
    }
    if (best) break;
  }
  const image = best && await loadEquirect(best.pano, 'small');
  if (!best || !image) return null;
  const quad = (p: { x: number; y: number }, q: { x: number; y: number }, heightM: number) => ({ a: p, b: q, heightM });
  const half = Math.max(3.2, r.widthM), show = quad({ x: front.x - oy * half, y: front.y + ox * half }, { x: front.x + oy * half, y: front.y - ox * half }, 6);
  const pose = aimPose({ lngLat: best.at }, show, { width: W, height: H }), frame = frameFor(pose), cut = cutPerspective(image, frame, gridConvergenceDeg(best.at));
  const lines = r.outline.slice(1).map((q, i) => wallOutline(frame, pose, quad({ x: r.outline[i][0], y: r.outline[i][1] }, { x: q[0], y: q[1] }, Math.min(r.heightM, 9))));
  const svg = lines.filter(l => l.every(p => p !== null)).map(l => `<polygon points="${l.map(p => `${p!.x.toFixed(0)},${p!.y.toFixed(0)}`).join(' ')}" fill="none" stroke="#ff00c8" stroke-width="1.5"/>`).join('');
  return sharp(Buffer.from(cut.data), { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(`<svg width="${W}" height="${H}">${svg}</svg>`) }]).png().toBuffer();
}
const cells: (Buffer | null)[] = new Array(rows.length).fill(null);
let next = 0;
await Promise.all([0, 1, 2, 3].map(async () => { while (next < rows.length) { const k = next++; try { cells[k] = await photo(rows[k]); } catch (e) { console.log(rows[k].id, (e as Error).message.slice(0, 120)); } } }));
const text = (s: string) => Buffer.from(`<svg width="${W}" height="24"><rect width="${W}" height="24" fill="#000"/><text x="4" y="18" font-size="16" fill="#fff" font-family="sans-serif">${s}</text></svg>`);
await sharp({ create: { width: 5 * (W + 4), height: Math.ceil(rows.length / 5) * (H + 28), channels: 3, background: '#fff' } })
  .composite(rows.flatMap((r, i) => { const left = i % 5 * (W + 4), top = Math.floor(i / 5) * (H + 28); return [{ input: text(`${i + 1} ${r.id.slice(-8)} ${r.label ?? ''}`), left, top }, ...(cells[i] ? [{ input: cells[i]!, left, top: top + 24 }] : [])]; }))
  .jpeg({ quality: 82 }).toFile(arg('out')!);
console.log(`${cells.filter(Boolean).length} of ${rows.length} with a photo`);
