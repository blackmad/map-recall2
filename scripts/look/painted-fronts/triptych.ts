/**
 * Painted fronts frames: per pose, panorama | off | on (house:frames --likeness pairs from two runs), plus a blind
 * sheet per pose (photo | X | Y, X/Y shuffled by a hash) and its key, and the diff between off and on: the share of
 * pixels that changed (a 0.00 % pair proves nothing: the flag did not arrive or the pose shows no read pand) and the
 * road strip's (bottom 22 %, must be 0.00 %: the same render settings on both).
 *
 *   node --import tsx scripts/look/painted-fronts/triptych.ts --off=<frames dir> --on=<frames dir> --out=<dir> [--salt=s]
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const off = arg('off')!, on = arg('on')!, out = arg('out')!, salt = arg('salt') ?? 'painted-fronts';
const H = 600;
fs.mkdirSync(path.join(out, 'blind'), { recursive: true });
const fit = (f: string) => sharp(f).resize({ height: H }).toBuffer({ resolveWithObject: true });
async function sheet(file: string, files: string[]) {
  const parts = await Promise.all(files.map(fit));
  const W = parts.reduce((s, p) => s + p.info.width, 0) + 20 * (parts.length - 1);
  let x = 0;
  const comp = parts.map(p => { const c = { input: p.data, left: x, top: 0 }; x += p.info.width + 20; return c; });
  await sharp({ create: { width: W, height: H, channels: 3, background: '#ffffff' } }).composite(comp).jpeg({ quality: 88 }).toFile(file);
}
async function diff(a: string, b: string) {
  const [A, B] = await Promise.all([a, b].map(f => sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true })));
  const { width: w, height: h } = A.info;
  if (B.info.width !== w || B.info.height !== h) return { all: NaN, road: NaN };
  let n = 0, road = 0; const r0 = Math.floor(h * 0.78);
  for (let i = 0; i < w * h; i++) {
    const o = i * 3, d = Math.abs(A.data[o] - B.data[o]) + Math.abs(A.data[o + 1] - B.data[o + 1]) + Math.abs(A.data[o + 2] - B.data[o + 2]);
    if (d > 12) { n++; if (Math.floor(i / w) >= r0) road++; }
  }
  return { all: +(100 * n / (w * h)).toFixed(2), road: +(100 * road / (w * (h - r0))).toFixed(2) };
}
const key: Record<string, unknown> = {}, report: Record<string, unknown> = {};
let i = 0;
for (const id of fs.readdirSync(off).filter(d => /^0363/.test(d)).sort()) {
  const photo = path.join(off, id, 'likeness-photo.jpg'), A = path.join(off, id, 'likeness.png'), B = path.join(on, id, 'likeness.png');
  if (![photo, A, B].every(f => fs.existsSync(f))) { console.log(`${id}: missing a frame`); continue; }
  await sheet(path.join(out, `${id}-photo-off-on.jpg`), [photo, A, B]);
  const flip = crypto.createHash('sha1').update(id + salt).digest()[0] & 1;
  const label = `pose-${String(++i).padStart(2, '0')}`;
  key[label] = { pandId: id, X: flip ? 'on' : 'off', Y: flip ? 'off' : 'on' };
  await sheet(path.join(out, 'blind', `${label}.jpg`), [photo, flip ? B : A, flip ? A : B]);
  report[id] = await diff(A, B);
  console.log(`${label} ${id} changed ${JSON.stringify(report[id])}`);
}
fs.writeFileSync(path.join(out, 'blind-key.json'), JSON.stringify(key, null, 1));
fs.writeFileSync(path.join(out, 'diff.json'), JSON.stringify(report, null, 1));
