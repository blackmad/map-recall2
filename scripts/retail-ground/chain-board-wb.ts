/**
 * Re-derive the chain board receipts' colours with white balance and a brand-palette snap (retailBoardColour.ts).
 * For each chain in data/retail-ground/chain-board-receipts.json, every branch crop (front-photos.ts cuts, 900x560, in
 * <fronts>/<chain>/<node>-<pano>.jpg): the receipt's box median (raw), the brightest uniform near-neutral patch outside
 * the read boxes (the reference white), the corrected colour and its snap. Prints one line per read and per chain, and
 * writes <out>/<chain>.png check sheets (crop with the read box red, the reference green; swatches raw | corrected | chosen).
 *   node --import tsx scripts/retail-ground/chain-board-wb.ts --fronts=<dir> --out=<dir> [--json=<file>] [--only=a,b]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { SIGN_BLACK, SIGN_WHITE, correctRead, decideBoard, rgbToHex, type Rgb } from '../../src/canalRecall/retailBoardColour.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const FRONTS = arg('fronts')!, OUT = arg('out')!, only = arg('only')?.split(',');
type Branch = { node: number; pano: string; box: [number, number, number, number]; board?: string; letters?: string };
const receipts = JSON.parse(fs.readFileSync('data/retail-ground/chain-board-receipts.json', 'utf8')) as Record<string, { verdict?: string; branches?: Branch[] }>;
/** A chain with no logo of its own takes its parent brand's (Intertoys XL is Intertoys). */
const PALETTE_FROM: Record<string, string> = { 'intertoys-xl': 'intertoys' };

/** The logo's colours: opaque pixels quantised to 16 levels, each holding at least 4 % of them, as their means. */
async function logoPalette(key: string): Promise<string[]> {
  const f = `data/retail-ground/chain-logos/${PALETTE_FROM[key] ?? key}.png`;
  if (!fs.existsSync(f)) return [];
  const { data } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const bins = new Map<number, [number, number, number, number]>(); let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 220) continue;
    n++;
    const k = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4), b = bins.get(k) ?? [0, 0, 0, 0];
    b[0] += data[i]; b[1] += data[i + 1]; b[2] += data[i + 2]; b[3]++; bins.set(k, b);
  }
  return [...bins.values()].filter(b => b[3] >= 0.04 * n).map(b => rgbToHex([b[0] / b[3], b[1] / b[3], b[2] / b[3]]));
}

type Img = { data: Buffer; W: number; H: number };
const median = (img: Img, [x0, y0, x1, y1]: number[]): Rgb => {
  const ch: number[][] = [[], [], []];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * img.W + x) * 3; for (let c = 0; c < 3; c++) ch[c].push(img.data[i + c]); }
  return ch.map(a => a.sort((p, q) => p - q)[a.length >> 1]) as Rgb;
};
/** Letters: the box mixes board and letter pixels, so the median of the most saturated quarter (chroma, max - min). */
const lettersMedian = (img: Img, [x0, y0, x1, y1]: number[]): Rgb => {
  const px: Rgb[] = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * img.W + x) * 3; px.push([img.data[i], img.data[i + 1], img.data[i + 2]]); }
  const top = px.sort((a, b) => (Math.max(...b) - Math.min(...b)) - (Math.max(...a) - Math.min(...a))).slice(0, Math.max(1, px.length >> 2));
  return [0, 1, 2].map(c => top.map(p => p[c]).sort((a, b) => a - b)[top.length >> 1]) as Rgb;
};
/** The brightest uniform near-neutral 12 px blocks outside `avoid`: a cast allowed (channel ratio <= 1.3), no clipping. */
function reference(img: Img, avoid: number[][]): { rgb: Rgb; boxes: number[][] } | null {
  const S = 12, cands: Array<{ m: Rgb; l: number; box: number[] }> = [];
  // The facade only: the crop's lower part is pavement, road and the recording car's roof.
  for (let by = 0; by + S <= img.H * 0.62; by += S) for (let bx = 0; bx + S <= img.W; bx += S) {
    if (avoid.some(([x0, y0, x1, y1]) => bx + S > x0 - 6 && bx < x1 + 6 && by + S > y0 - 6 && by < y1 + 6)) continue;
    const sum = [0, 0, 0], sq = [0, 0, 0]; let mx = 0;
    for (let y = by; y < by + S; y++) for (let x = bx; x < bx + S; x++) { const i = (y * img.W + x) * 3; for (let c = 0; c < 3; c++) { const v = img.data[i + c]; sum[c] += v; sq[c] += v * v; mx = Math.max(mx, v); } }
    const m = sum.map(v => v / (S * S)) as Rgb, sd = Math.max(...sq.map((v, c) => Math.sqrt(Math.max(0, v / (S * S) - m[c] * m[c]))));
    if (sd > 7 || mx >= 252 || Math.max(...m) / Math.max(1, Math.min(...m)) > 1.3) continue;
    cands.push({ m, l: 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2], box: [bx, by, bx + S, by + S] });
  }
  if (!cands.length) return null;
  const top = cands.sort((a, b) => b.l - a.l).slice(0, 4);
  return { rgb: [0, 1, 2].map(c => top.reduce((t, k) => t + k.m[c], 0) / top.length) as Rgb, boxes: top.map(k => k.box) };
}
const swatch = (hex: string, w = 60, h = 40) => sharp({ create: { width: w, height: h, channels: 3, background: hex } }).png().toBuffer();

fs.mkdirSync(OUT, { recursive: true });
const result: Record<string, unknown> = {};
for (const [key, r] of Object.entries(receipts)) {
  if (key === '_about' || r.verdict !== 'changed' || (only && !only.includes(key))) continue;
  const palette = [...await logoPalette(key), SIGN_WHITE, SIGN_BLACK];
  const reads: Record<'board' | 'letters', Array<ReturnType<typeof correctRead> & { raw: Rgb; ref?: Rgb; file: string }>> = { board: [], letters: [] };
  const sheet: sharp.OverlayOptions[] = []; let sy = 0;
  const byFile = new Map<string, Branch[]>();
  for (const b of r.branches ?? []) { const f = path.join(FRONTS, key, `${b.node}-${b.pano}.jpg`); if (fs.existsSync(f)) byFile.set(f, [...(byFile.get(f) ?? []), b]); }
  for (const [file, bs] of byFile) {
    const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const img = { data, W: info.width, H: info.height }, ref = reference(img, bs.map(b => b.box));
    const svg: string[] = [];
    let sx = 900;
    for (const b of bs) {
      const kind = b.board ? 'board' : 'letters', raw = kind === 'letters' ? lettersMedian(img, b.box) : median(img, b.box), c = correctRead({ raw, ...(ref ? { ref: ref.rgb } : {}) }, palette);
      reads[kind].push({ ...c, raw, ...(ref ? { ref: ref.rgb } : {}), file: path.basename(file) });
      console.log(`${key} ${kind} ${path.basename(file)} raw ${rgbToHex(raw)} (receipt ${b.board ?? b.letters}) ref ${ref ? rgbToHex(ref.rgb) : '-'} balanced ${c.balanced} -> ${rgbToHex(c.corrected)}${c.snapped ? ` snap ${c.snapped.hex} dE ${c.snapped.de.toFixed(1)}` : ''}`);
      svg.push(`<rect x="${b.box[0]}" y="${b.box[1]}" width="${b.box[2] - b.box[0]}" height="${b.box[3] - b.box[1]}" fill="none" stroke="#ff2020" stroke-width="3"/>`);
      for (const [j, hx] of [rgbToHex(raw), rgbToHex(c.corrected), c.snapped?.hex ?? rgbToHex(c.corrected)].entries()) sheet.push({ input: await swatch(hx), left: sx + j * 64, top: sy + 4 });
      sx += 200;
    }
    for (const bx of ref?.boxes ?? []) svg.push(`<rect x="${bx[0]}" y="${bx[1]}" width="12" height="12" fill="none" stroke="#20ff20" stroke-width="3"/>`);
    sheet.push({ input: await sharp(file).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560">${svg.join('')}</svg>`) }]).resize(900, 560).png().toBuffer(), left: 0, top: sy });
    sy += 560;
  }
  const out: Record<string, unknown> = { palette };
  for (const kind of ['board', 'letters'] as const) if (reads[kind].length) {
    const d = decideBoard(reads[kind]);
    out[kind] = d; console.log(`== ${key} ${kind}: ${d.hex} (${d.how})`);
  }
  out.reads = reads;
  result[key] = out;
  if (sy) await sharp({ create: { width: 1500, height: sy, channels: 3, background: '#202020' } }).composite(sheet).jpeg({ quality: 70 }).toFile(path.join(OUT, `${key}.jpg`));
}
if (arg('json')) fs.writeFileSync(arg('json')!, JSON.stringify(result, null, 1));
