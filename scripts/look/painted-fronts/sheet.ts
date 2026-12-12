/**
 * Labelling and review sheets for the painted-fronts reader: one row per pand, its crops side by side at one height,
 * a numbered caption. No reading is printed, so the sheet can be labelled blind.
 *
 *   node --import tsx scripts/look/painted-fronts/sheet.ts --in=<reader jsonl> --out=<sheet.jpg> [--from=0] [--n=12]
 *        [--h=160] [--key=<key.json>]
 * `--key` writes the row number -> pand id map (kept away from the labeller until the labels are in).
 */
import fs from 'node:fs';
import sharp from 'sharp';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const H = Number(arg('h') ?? 160), from = Number(arg('from') ?? 0), N = Number(arg('n') ?? 12), PAD = 8, CAP = 28;
const recs = fs.readFileSync(arg('in')!, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter((r: any) => r.captures.some((c: any) => c.crop)).slice(from, from + N);
const rows: { label: string; files: string[] }[] = recs.map((r: any, i: number) => ({ label: `#${from + i}`, files: r.captures.filter((c: any) => c.crop && fs.existsSync(c.crop)).map((c: any) => c.crop).slice(0, 4) }));
const comps: sharp.OverlayOptions[] = [];
let y = 0, W = 0;
for (const row of rows) {
  let x = 110;
  comps.push({ input: Buffer.from(`<svg width="100" height="${H}"><text x="4" y="${H / 2}" font-size="${CAP}" font-family="Helvetica" fill="black">${row.label}</text></svg>`), left: 0, top: y });
  for (const f of row.files) {
    const img = sharp(f).resize({ height: H });
    const buf = await img.jpeg().toBuffer(), m = await sharp(buf).metadata();
    const w = Math.min(m.width ?? H, 3 * H);
    comps.push({ input: await sharp(buf).extract({ left: 0, top: 0, width: w, height: H }).toBuffer(), left: x, top: y });
    x += w + PAD;
  }
  W = Math.max(W, x); y += H + PAD;
}
await sharp({ create: { width: Math.max(200, W), height: Math.max(50, y), channels: 3, background: '#ffffff' } }).composite(comps).jpeg({ quality: 82 }).toFile(arg('out')!);
if (arg('key')) fs.writeFileSync(arg('key')!, JSON.stringify(Object.fromEntries(recs.map((r: any, i: number) => [`#${from + i}`, r.id])), null, 1));
console.log(`${rows.length} rows -> ${arg('out')}`);
