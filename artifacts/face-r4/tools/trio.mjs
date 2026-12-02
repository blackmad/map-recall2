// trio.mjs face out x0px x1px y0M y1M label=render ...: photo then each render, same strip window, stacked at 1400 px wide
import sharp from "sharp"; import fs from "node:fs";
const [,, face, out, x0a, x1a, y0, y1, ...rs] = process.argv;
const st = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/strip.json`, "utf8"));
const S = `staging/block-face/${face}/strip.jpg`, sm = await sharp(S).metadata();
const ppm = st.pixelsPerMetre, H = sm.height, x0 = +x0a, x1 = Math.min(sm.width, +x1a);
const top = Math.max(0, Math.round(H - +y1 * ppm)), bot = Math.min(H, Math.round(H - +y0 * ppm));
const W = 1400, h = Math.round((bot - top) * W / (x1 - x0));
const lab = (t) => Buffer.from(`<svg width="${W}" height="26"><rect width="100%" height="100%" fill="#1d2125"/><text x="8" y="18" font-family="Helvetica" font-size="15" fill="#fff">${t.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</text></svg>`);
const parts = [["photo " + face, S], ...rs.map(r => { const i = r.indexOf("="); return [r.slice(0, i), r.slice(i + 1)]; })];
const comp = []; let y = 0;
for (const [l, f] of parts) {
  const m = await sharp(f).metadata(), sx = m.width / sm.width, sy = m.height / sm.height;
  const img = await sharp(f).extract({left: Math.round(x0 * sx), top: Math.round(top * sy), width: Math.round((x1 - x0) * sx), height: Math.round((bot - top) * sy)}).resize(W, h).png().toBuffer();
  comp.push({input: lab(l), top: y, left: 0}); y += 26; comp.push({input: img, top: y, left: 0}); y += h;
}
await sharp({create: {width: W, height: y, channels: 3, background: "#1d2125"}}).composite(comp).jpeg({quality: 88}).toFile(out);
console.log(out);
