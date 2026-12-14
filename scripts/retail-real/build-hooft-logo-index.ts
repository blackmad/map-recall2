/**
 * Build data/retail-ground/hooft-logos/index.json from the fetched brand PNGs in data/retail-ground/hooft-logos/.
 * Measures trimmed pixel dimensions and aspect ratio so compileBuilding() can size sign-logo quads synchronously.
 * Optionally writes a contact sheet (--sheet=<path>) for visual inspection.
 *
 *   node --import tsx scripts/retail-real/build-hooft-logo-index.ts [--sheet=/tmp/hooft-logos-sheet.png]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { SignLogoEntry } from '../../src/canalRecall/buildingRecipe/signLogos.ts';

const DIR = 'data/retail-ground/hooft-logos';
const PROV_PATH = path.join(DIR, 'provenance.json');
const INDEX_PATH = path.join(DIR, 'index.json');
const KEEP_COLOR = new Set(['diesel', 'tag-heuer']);

const prov: Record<string, unknown> = fs.existsSync(PROV_PATH) ? JSON.parse(fs.readFileSync(PROV_PATH, 'utf8')) : {};
const files = fs.readdirSync(DIR).filter(f => f.endsWith('.png')).sort();

const index: Record<string, SignLogoEntry> = {};
const previews: Array<{ slug: string; buf: Buffer; w: number; h: number }> = [];

for (const f of files) {
  const slug = f.slice(0, -4);
  if (!prov[slug]) continue;
  const full = path.join(DIR, f);
  const trimmed = await sharp(full).ensureAlpha().trim({ threshold: 10 }).png().toBuffer();
  const meta = await sharp(trimmed).metadata();
  const w = meta.width ?? 1, h = meta.height ?? 1;
  const keepColor = KEEP_COLOR.has(slug);
  index[slug] = {
    file: path.posix.join(DIR, f),
    w,
    h,
    aspect: +(w / h).toFixed(4),
    ...(keepColor ? { keepColor: true } : {}),
  };
  previews.push({ slug, buf: trimmed, w, h });
}

fs.writeFileSync(INDEX_PATH, JSON.stringify(index, null, 2) + '\n');
console.log(`Wrote ${Object.keys(index).length} entries to ${INDEX_PATH}`);

const sheetArg = process.argv.find(a => a.startsWith('--sheet='))?.slice('--sheet='.length);
if (sheetArg) {
  const COLS = 5, CW = 240, CH = 96, PAD = 14, LABEL_H = 18;
  const ROWS = Math.ceil(previews.length / COLS);
  const W = COLS * CW, H = ROWS * CH;
  const labels: string[] = [];
  const comps: sharp.OverlayOptions[] = [];
  for (let i = 0; i < previews.length; i++) {
    const p = previews[i], col = i % COLS, row = Math.floor(i / COLS);
    const x0 = col * CW, y0 = row * CH;
    const maxW = CW - 2 * PAD, maxH = CH - LABEL_H - 2 * PAD;
    const scale = Math.min(maxW / p.w, maxH / p.h);
    const dw = Math.max(1, Math.round(p.w * scale)), dh = Math.max(1, Math.round(p.h * scale));
    let logoBuf = await sharp(p.buf).resize(dw, dh, { fit: 'fill' }).png().toBuffer();
    if (!KEEP_COLOR.has(p.slug)) {
      logoBuf = await sharp(logoBuf).ensureAlpha().composite([
        { input: { create: { width: dw, height: dh, channels: 4, background: '#f4f0e8' } }, blend: 'in' },
      ]).png().toBuffer();
    }
    comps.push({ input: logoBuf, left: x0 + Math.round((CW - dw) / 2), top: y0 + Math.round((CH - LABEL_H - dh) / 2) });
    labels.push(`<rect x="${x0 + 2}" y="${y0 + 2}" width="${CW - 4}" height="${CH - 4}" fill="#222326" stroke="#3c3f46" rx="4"/>` +
      `<text x="${x0 + CW / 2}" y="${y0 + CH - 5}" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#b8b4aa">${p.slug}</text>`);
  }
  const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#141517"/>${labels.join('')}</svg>`);
  fs.mkdirSync(path.dirname(sheetArg), { recursive: true });
  await sharp(bg).composite(comps).png().toFile(sheetArg);
  console.log(`Wrote contact sheet (${previews.length} logos) to ${sheetArg}`);
}
