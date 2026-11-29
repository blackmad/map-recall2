/**
 * Blind A/B sheets for the independents' templates (lane retail-categories-20261128): per front, the house:frames
 * panorama cut and two game frames (today `?retailIndie=0` and with), cropped to the ground storey of the target wall,
 * as photo | A | B with the sides shuffled by a seed. The key goes to a separate file the judge never sees.
 *
 *   node --import tsx scripts/retail-ground/category-ab.ts --today=<frames dir> --with=<frames dir> --fronts=<ab-fronts.json> --out=<dir> [--seed=11]
 *     [--plain] (lane r25-c: no shuffle, labelled photo | before | after, each row captioned) [--stack=<sheet prefix>]
 *     (stack the rows into contact sheets of 10, e.g. a whole street's fronts)
 *
 * The crop: the wall's angular span (wallLenM at pick.distM, +3 m each side) across the frame's hfov, and the band from
 * the pavement to about 4.5 m up, from the pose's eye height, look-down and vfov (a pinhole frame).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const today = arg('today')!, withDir = arg('with')!, out = arg('out')!, fronts = JSON.parse(fs.readFileSync(arg('fronts')!, 'utf8')) as Record<string, [string, string | null, string]>;
let seed = Number(arg('seed') ?? 11);
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
fs.mkdirSync(out, { recursive: true });
const key: Record<string, { A: string; B: string; category: string; name: string | null; street: string }> = {};
const H = 420;
let n = 0;
for (const [pand, [category, name, street]] of Object.entries(fronts)) {
  const pt = path.join(today, pand), pw = path.join(withDir, pand);
  if (![`${pt}/photo.jpg`, `${pt}/game.png`, `${pw}/game.png`, `${pt}/pose.json`].every(f => fs.existsSync(f))) { console.log(`${pand}: missing frames`); continue; }
  const pose = JSON.parse(fs.readFileSync(`${pt}/pose.json`, 'utf8'));
  const W = pose.pose.width, Hf = pose.pose.height, f = (Hf / 2) / Math.tan((pose.pose.vfovDeg * Math.PI / 180) / 2);
  const d = pose.pick.distM, half = Number(pose.wallLenM) / 2 + 3;
  const px = Math.min(W / 2, f * half / d);
  const eye = pose.pose.eyeHeightM, down = pose.pose.lookDownDeg * Math.PI / 180;
  // Screen y of a point h m up the wall at distance d: angle above the axis = atan((h - eye) / d) + down.
  const yAt = (h: number) => Hf / 2 - f * Math.tan(Math.atan((h - eye) / d) + down);
  const y0 = Math.max(0, Math.round(yAt(5.5))), y1 = Math.min(Hf, Math.round(yAt(-0.2)));
  const x0 = Math.max(0, Math.round(W / 2 - px)), x1 = Math.min(W, Math.round(W / 2 + px));
  const bw = Math.min(W, Math.max(40, x1 - x0)), bh = Math.min(Hf, Math.max(40, y1 - y0));
  const box = { left: Math.min(x0, W - bw), top: Math.min(y0, Hf - bh), width: bw, height: bh };
  const cut = async (file: string, scale = 1) => { const SW = Math.round(W * scale), SH = Math.round(Hf * scale), l = Math.round(box.left * scale), t = Math.round(box.top * scale); const full = await sharp(file).resize(SW, SH).toBuffer(); const part = await sharp(full).extract({ left: l, top: t, width: Math.min(SW - l, Math.round(box.width * scale)), height: Math.min(SH - t, Math.round(box.height * scale)) }).toBuffer(); return sharp(part).resize({ height: H }).toBuffer(); };
  const meta = await sharp(`${pt}/photo.jpg`).metadata(), scale = (meta.width ?? W) / W;
  let photo: Buffer, gT: Buffer, gW: Buffer;
  try { photo = await cut(`${pt}/photo.jpg`, scale); gT = await cut(`${pt}/game.png`, (await sharp(`${pt}/game.png`).metadata()).width! / W); gW = await cut(`${pw}/game.png`, (await sharp(`${pw}/game.png`).metadata()).width! / W); } catch (e) { console.log(`${pand}: crop failed`, JSON.stringify(box), String(e)); continue; }
  const plain = process.argv.includes('--plain'), swap = !plain && rnd() < 0.5, A = swap ? gW : gT, B = swap ? gT : gW;
  const w = (await sharp(photo).metadata()).width!, label = (s: string) => Buffer.from(`<svg width="${w}" height="30"><rect width="100%" height="100%" fill="#111"/><text x="8" y="21" font-family="Helvetica" font-size="18" fill="#eee">${s}</text></svg>`);
  const id = `front-${String(++n).padStart(2, '0')}`;
  await sharp({ create: { width: w * 3 + 20, height: H + 30, channels: 3, background: '#000' } })
    .composite([{ input: label(plain ? `photo · ${name ?? '?'} · ${category} · ${pand.slice(-6)}`.replace(/&/g, '&amp;') : 'photo'), left: 0, top: 0 }, { input: photo, left: 0, top: 30 }, { input: label(plain ? 'before' : 'A'), left: w + 10, top: 0 }, { input: A, left: w + 10, top: 30 }, { input: label(plain ? 'after' : 'B'), left: 2 * w + 20, top: 0 }, { input: B, left: 2 * w + 20, top: 30 }])
    .jpeg({ quality: 85 }).toFile(path.join(out, `${id}.jpg`));
  key[id] = { A: swap ? 'with' : 'today', B: swap ? 'today' : 'with', category, name, street };
}
fs.writeFileSync(path.join(path.dirname(out), `${path.basename(out)}-key.json`), JSON.stringify(key, null, 1));
console.log(`${n} sheets -> ${out}`);
if (arg('stack')) {
  const rows = Object.keys(key).map(id => path.join(out, `${id}.jpg`)), WS = 1500;
  for (let k = 0; k * 10 < rows.length; k++) {
    const bufs = await Promise.all(rows.slice(k * 10, k * 10 + 10).map(f => sharp(f).resize({ width: WS }).toBuffer()));
    const hs = await Promise.all(bufs.map(async b => (await sharp(b).metadata()).height!));
    let y = 0; const comp = bufs.map((b, i) => { const c = { input: b, left: 0, top: y }; y += hs[i] + 6; return c; });
    await sharp({ create: { width: WS, height: y, channels: 3, background: '#000' } }).composite(comp).jpeg({ quality: 80 }).toFile(`${arg('stack')}-${k + 1}.jpg`);
  }
  console.log(`stacked -> ${arg('stack')}-*.jpg`);
}
