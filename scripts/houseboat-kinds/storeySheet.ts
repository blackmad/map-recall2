// Review sheet for the storey pass (G7): per boat, the AHN DSM around the outline coloured by
// height above the water (grey < 1.8 m, green 1-storey band, orange 2-storey band, red 3,
// magenta above), the outline in white, and the verdict. Reads AHN tiles from the cache.
//   npx tsx scripts/houseboat-kinds/storeySheet.ts <name> <id>... | --band=2 [--share=0.2-0.3] [--n=24]
import fs from 'node:fs';
import sharp from 'sharp';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import type { Houseboat } from '../../src/canalRecall/houseboats.ts';
import { dsmSampler } from './ahn.ts';
import { STOREY_BANDS, WATER_NAP, storeyLevels, type StoreyFeatures } from './storeyLevels.ts';

const args = process.argv.slice(2), opt = (k: string) => args.find(a => a.startsWith(`--${k}=`))?.split('=')[1];
const name = args.find(a => !a.startsWith('--') && !/^[wr]\d+$/.test(a)) ?? 'sheet';
const { boats }: { boats: Houseboat[] } = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboats.json', 'utf8'));
const feats: Record<string, StoreyFeatures> = JSON.parse(fs.readFileSync('artifacts/houseboat-kinds/storeys.json', 'utf8'));
let ids = args.filter(a => /^[wr]\d+$/.test(a));
if (!ids.length) {
  const band = Number(opt('band') ?? 2), [s0, s1] = (opt('share') ?? '0-1').split('-').map(Number);
  ids = boats.filter(b => feats[b.id] && storeyLevels(feats[b.id]).levels === band && feats[b.id].topShare >= s0 && feats[b.id].topShare <= s1).map(b => b.id);
  // Spread the pick over the list, deterministic.
  const n = Number(opt('n') ?? 24), step = Math.max(1, Math.floor(ids.length / n));
  ids = ids.filter((_, i) => i % step === 0).slice(0, n);
}
const byId = new Map(boats.map(b => [b.id, b]));
const SIZE = 48, PX = 4; // 0.5 m cells drawn PX px
const W = SIZE / 0.5 * PX;
const colour = (h: number): [number, number, number] => {
  if (!Number.isFinite(h)) return [20, 30, 60];
  const [b1, b2, b3] = STOREY_BANDS;
  if (h < b1.min) return [90 + 20 * h, 90 + 20 * h, 100 + 20 * h].map(v => Math.max(0, Math.min(255, v))) as [number, number, number];
  if (h <= b1.max) return [40, 150 + 20 * (h - b1.min), 60];
  if (h < b2.min) return [200, 200, 60];
  if (h <= b2.max) return [240, 140, 30];
  if (h <= b3.max) return [220, 40, 40];
  return [220, 60, 220];
};
const tiles: sharp.OverlayOptions[] = [];
for (const [k, id] of ids.entries()) {
  const b = byId.get(id)!; if (!b) continue;
  const rd = b.ring.map(p => { const r = lngLatToRd([p[0], p[1]]); return [r.x, r.y] as [number, number]; });
  const cx = (Math.min(...rd.map(p => p[0])) + Math.max(...rd.map(p => p[0]))) / 2, cy = (Math.min(...rd.map(p => p[1])) + Math.max(...rd.map(p => p[1]))) / 2;
  const x0 = Math.floor(cx - SIZE / 2), y1 = Math.floor(cy + SIZE / 2);
  const at = await dsmSampler([x0, y1 - SIZE, x0 + SIZE, y1]);
  const buf = Buffer.alloc(W * W * 3);
  for (let r = 0; r < SIZE / 0.5; r++) for (let c = 0; c < SIZE / 0.5; c++) {
    const col = colour(at(x0 + c * 0.5 + 0.25, y1 - r * 0.5 - 0.25) - WATER_NAP);
    for (let dy = 0; dy < PX; dy++) for (let dx = 0; dx < PX; dx++) { const o = ((r * PX + dy) * W + c * PX + dx) * 3; buf[o] = col[0]; buf[o + 1] = col[1]; buf[o + 2] = col[2]; }
  }
  const f = feats[id], v = f ? storeyLevels(f) : { levels: null, why: 'unmeasured' };
  const pts = rd.map(([x, y]) => `${((x - x0) / 0.5 * PX).toFixed(1)},${((y1 - y) / 0.5 * PX).toFixed(1)}`).join(' ');
  const label = `${id} ${b.form ?? ''} osm ${b.levels ?? '-'} -> ${v.levels ?? '-'} top ${f?.top ?? '-'} share ${f?.topShare ?? '-'}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}"><polygon points="${pts}" fill="none" stroke="white" stroke-width="2"/><rect width="${W}" height="18" fill="black" opacity="0.7"/><text x="4" y="13" font-size="12" font-family="sans-serif" fill="white">${label}</text></svg>`;
  const img = await sharp(buf, { raw: { width: W, height: W, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toBuffer();
  tiles.push({ input: img, left: (k % 6) * W, top: Math.floor(k / 6) * W });
}
const rows = Math.ceil(tiles.length / 6);
fs.mkdirSync('artifacts/houseboat-kinds/storeys', { recursive: true });
const out = `artifacts/houseboat-kinds/storeys/${name}.png`;
await sharp({ create: { width: 6 * W, height: rows * W, channels: 3, background: '#000' } }).composite(tiles).png().toFile(out);
console.log(`${tiles.length} boats -> ${out}`);
