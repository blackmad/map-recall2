// Contact sheet: N frames in a grid at a given width per tile (audit lane systemic-browse-20261201).
//   node scripts/audit/contact-sheet.mjs <out.jpg> <tileWidth> <cols> <a.png> <b.png> ...
import sharp from 'sharp';
const [out, tw, cols, ...files] = process.argv.slice(2);
const W = Number(tw), C = Number(cols), H = Math.round(W * 761 / 1352), R = Math.ceil(files.length / C);
const tiles = await Promise.all(files.map(f => sharp(f).resize(W, H).toBuffer()));
await sharp({ create: { width: W * C, height: H * R, channels: 3, background: '#222' } })
  .composite(tiles.map((input, k) => ({ input, left: (k % C) * W, top: Math.floor(k / C) * H }))).jpeg({ quality: 85 }).toFile(out);
