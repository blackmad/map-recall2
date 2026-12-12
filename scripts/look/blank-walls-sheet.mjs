// Lane blank-walls (2026-12-12): a contact sheet of panorama cuts, 5 x 2, labelled with the cut's name.
//   node scripts/look/blank-walls-sheet.mjs <out.jpg> <dir> <prefix>
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const [out, dir, prefix] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter(f => f.startsWith(prefix) && f.endsWith('.jpg')).sort((a, b) => +a.split('-')[1] - +b.split('-')[1]);
const W = 600, H = 450;
const tiles = await Promise.all(files.map(async f => {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, f.replace(/\.jpg$/, '.json')), 'utf8'));
  const label = `${f.replace(/\.jpg$/, '')}  ${meta.panoId ?? ''} ${String(meta.timestamp ?? '').slice(0, 10)} ${meta.distM ?? ''} m`;
  const svg = Buffer.from(`<svg width="${W}" height="${H}"><rect x="0" y="0" width="${W}" height="24" fill="black" opacity="0.7"/><text x="6" y="17" font-size="14" font-family="Helvetica" fill="white">${label.replace(/&/g, '&amp;')}</text></svg>`);
  return sharp(path.join(dir, f)).resize(W, H).composite([{ input: svg, top: 0, left: 0 }]).toBuffer();
}));
const cols = 5, rows = Math.ceil(tiles.length / cols);
await sharp({ create: { width: W * cols, height: H * rows, channels: 3, background: '#fff' } }).composite(tiles.map((b, i) => ({ input: b, left: (i % cols) * W, top: Math.floor(i / cols) * H }))).jpeg({ quality: 82 }).toFile(out);
console.log(out, files.length);
