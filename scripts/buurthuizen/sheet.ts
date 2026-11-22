/**
 * Contact sheet (lane buurthuizen-20261122): tiles images in a grid with a caption under each.
 *   node --import tsx scripts/buurthuizen/sheet.ts --out=<file.jpg> [--cols=4] [--w=480] <image>[=caption] ...
 * A `--glob=<dir>` adds every .jpg/.png in that directory, captioned by file name.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = arg('out')!, COLS = Number(arg('cols') ?? 4), W = Number(arg('w') ?? 480), CAP = 28;
const items: Array<{ file: string; caption: string }> = process.argv.slice(2).filter(a => !a.startsWith('--')).map(a => { const [file, caption] = a.split('='); return { file, caption: caption ?? path.basename(file) }; });
if (arg('glob')) for (const f of fs.readdirSync(arg('glob')!).sort()) if (/\.(jpe?g|png)$/i.test(f)) items.push({ file: path.join(arg('glob')!, f), caption: f });
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const tiles = await Promise.all(items.map(async it => { const b = await sharp(it.file).resize(W).png().toBuffer(); const m = await sharp(b).metadata(); return { b, h: m.height!, caption: it.caption }; }));
const rows: number[] = [];
for (let i = 0; i < tiles.length; i += COLS) rows.push(Math.max(...tiles.slice(i, i + COLS).map(t => t.h)) + CAP);
const H = rows.reduce((a, b) => a + b, 0) || 1;
const comp: sharp.OverlayOptions[] = [];
let y = 0;
tiles.forEach((t, i) => {
  const r = Math.floor(i / COLS), c = i % COLS; if (c === 0 && i) y += rows[r - 1];
  comp.push({ input: t.b, left: c * W, top: y });
  comp.push({ input: Buffer.from(`<svg width="${W}" height="${CAP}"><rect width="100%" height="100%" fill="#111"/><text x="6" y="20" font-family="Helvetica" font-size="16" fill="#eee">${esc(t.caption.slice(0, 60))}</text></svg>`), left: c * W, top: y + t.h });
});
await sharp({ create: { width: W * COLS, height: H, channels: 3, background: '#222' } }).composite(comp).jpeg({ quality: 82 }).toFile(OUT);
console.log(`${tiles.length} tiles -> ${OUT}`);
