/**
 * Contact sheets of the panorama cuts front-photos.ts wrote for the retail-categories samples (lane
 * retail-categories-20261128): one sheet per category, each cut captioned with its name and street.
 *   node --import tsx scripts/retail-ground/category-contact.ts --samples=artifacts/retail-categories/samples.json --photos=<dir> --out=<dir>
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const samples = JSON.parse(fs.readFileSync(arg('samples')!, 'utf8')) as Record<string, [string, string, string | null, string][]>;
const dir = arg('photos')!, out = arg('out')!, W = 520, H = 360, CAP = 26, COLS = 4;
fs.mkdirSync(out, { recursive: true });
const files = fs.readdirSync(dir).filter(f => f.endsWith('.jpg'));
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
for (const [cat, list] of Object.entries(samples)) {
  const cells = list.map(([node, pand, name, street]) => ({ file: files.find(f => f.startsWith(`${node}-`)), label: `${name ?? '?'} · ${street} · ${pand.slice(-6)}` })).filter(c => c.file);
  if (!cells.length) { console.log(cat, 0); continue; }
  const rows = Math.ceil(cells.length / COLS), comp: sharp.OverlayOptions[] = [];
  for (const [i, c] of cells.entries()) {
    const x = (i % COLS) * W, y = Math.floor(i / COLS) * (H + CAP);
    comp.push({ input: await sharp(path.join(dir, c.file!)).resize(W, H, { fit: 'cover' }).toBuffer(), left: x, top: y + CAP });
    comp.push({ input: Buffer.from(`<svg width="${W}" height="${CAP}"><rect width="100%" height="100%" fill="#111"/><text x="6" y="19" font-family="Helvetica" font-size="16" fill="#eee">${esc(c.label)}</text></svg>`), left: x, top: y });
  }
  await sharp({ create: { width: W * COLS, height: rows * (H + CAP), channels: 3, background: '#000' } }).composite(comp).jpeg({ quality: 80 }).toFile(path.join(out, `${cat}.jpg`));
  console.log(cat, cells.length);
}
