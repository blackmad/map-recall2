// Lane blank-walls pass 4 (`?narrowFacetWindows`): a contact sheet, one row per facet: the city panorama cut
// (blank-walls-panos.ts wall mode) | the Node render at the capture's pose with the flag off | with it on
// (house:preview --pose, the pand alone). Labels name the facet, panorama id and date.
//   node scripts/look/narrow-facet-sheet.mjs <out.jpg> <dir> [prefix=nf-] [pose|wall]
// `wall`: the facet's own elevation (house:preview --wall <edge>, front.png in <name>-w0 / -w1) instead of the pose view.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const [out, dir, prefix = 'nf-', kind = 'pose'] = process.argv.slice(2);
const names = fs.readdirSync(dir).filter(f => f.startsWith(prefix) && f.endsWith('.jpg')).map(f => f.replace(/\.jpg$/, '')).sort();
const H = 400, PW = 533;
const label = (text, w) => Buffer.from(`<svg width="${w}" height="${H}"><rect x="0" y="0" width="${w}" height="22" fill="black" opacity="0.7"/><text x="6" y="16" font-size="14" font-family="Helvetica" fill="white">${text.replace(/&/g, '&amp;')}</text></svg>`);
const rows = [];
for (const n of names) {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, `${n}.json`), 'utf8'));
  const tiles = [await sharp(path.join(dir, `${n}.jpg`)).resize(PW, H).composite([{ input: label(`${n} ${meta.panoId ?? ''} ${String(meta.timestamp ?? '').slice(0, 10)} ${meta.distM ?? ''} m`, PW), top: 0, left: 0 }]).toBuffer()];
  for (const [v, t] of kind === 'wall' ? [['w0', 'off'], ['w1', 'on']] : [['r0', 'flag off'], ['r1', 'narrowFacetWindows=1']]) {
    const f = path.join(dir, `${n}-${v}`, kind === 'wall' ? 'front.png' : 'pose.png');
    tiles.push(fs.existsSync(f) ? await sharp(f).resize(H, H, { fit: 'contain', background: '#fff' }).composite([{ input: label(t, H), top: 0, left: 0 }]).toBuffer() : await sharp({ create: { width: H, height: H, channels: 3, background: '#ccc' } }).png().toBuffer());
  }
  rows.push(tiles);
}
const W = PW + 2 * H;
await sharp({ create: { width: W, height: H * rows.length, channels: 3, background: '#fff' } })
  .composite(rows.flatMap((t, r) => t.map((b, i) => ({ input: b, left: i === 0 ? 0 : PW + (i - 1) * H, top: r * H })))).jpeg({ quality: 80 }).toFile(out);
console.log(out, rows.length);
