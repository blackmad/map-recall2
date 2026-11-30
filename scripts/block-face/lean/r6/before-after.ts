/**
 * Lean round 6: photo | before | after, one face, stacked at the strip's frame (each band labelled).
 *   node --import tsx scripts/block-face/lean/r6/before-after.ts --strip=<strip.jpg> --before=<model-ortho.png> --after=<model-ortho.png> --out=<png> [--x0=px --x1=px]
 */
import sharp from 'sharp';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const strip = arg('strip')!, m = await sharp(strip).metadata(), W = m.width!, H = m.height!;
const x0 = +(arg('x0') ?? 0), x1 = +(arg('x1') ?? W), w = x1 - x0, ow = Math.min(1800, w), oh = Math.round(H * ow / w);
const band = async (img: string, fit: boolean) => sharp(fit ? await sharp(img).resize(W, H, {fit: 'fill'}).toBuffer() : img).removeAlpha().extract({left: x0, top: 0, width: w, height: H}).resize(ow, oh).png().toBuffer();
const label = (t: string) => Buffer.from(`<svg width="${ow}" height="34"><rect width="100%" height="34" fill="#1f2328"/><text x="10" y="24" font-size="20" font-family="Helvetica" fill="#fff">${t}</text></svg>`);
const parts = [['photo (rectified strip)', strip, false], ['before: round-5 staged render', arg('before')!, true], ['after: round-6 source fixes', arg('after')!, true]] as const;
const tiles: sharp.OverlayOptions[] = [];
let y = 0;
for (const [t, img, fit] of parts) { tiles.push({input: label(t), left: 0, top: y}, {input: await band(img, fit), left: 0, top: y + 34}); y += 34 + oh + 6; }
await sharp({create: {width: ow, height: y, channels: 3, background: {r: 246, g: 247, b: 248}}}).composite(tiles).png().toFile(arg('out')!);
console.log(arg('out'));
