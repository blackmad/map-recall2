// Contact sheets of the worst tiles by unclassed ridden step area: node scripts/own-ground/steps-contact-sheet.mjs
// needs artifacts/ground-steps/unclassed-ridden.json, contact/top40.json, contact/frames/<id>.png; writes contact/sheet-N.jpg (magick).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const D = 'artifacts/ground-steps/contact', top = JSON.parse(readFileSync(`${D}/top40.json`, 'utf8')), rows = JSON.parse(readFileSync('artifacts/ground-steps/unclassed-ridden.json', 'utf8')).rows;
mkdirSync(`${D}/tmp`, { recursive: true });
const col = r => (r[3] === 'edge' ? '#ff00ff' : r[8] <= 3 ? '#00e5ff' : r[10] <= 3 ? '#2979ff' : r[9] <= 1 ? '#ffd600' : r[11] < 99 ? '#ff9100' : r[7] < 0.5 ? '#76ff03' : r[7] < 1 ? '#00c853' : '#ff1744');
const S = 4, N = 125 * S; // px per m; tile 500 px
const cells = [];
for (const t of top) {
  const [tx, ty] = t.tile.split('_').map(Number), x0 = (tx + 0.5) * 125 - 62.5 + 0, y0 = (ty + 0.5) * 125 - 62.5;
  void x0; void y0;
  const ox = tx * 125, oy = ty * 125;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}"><rect width="100%" height="100%" fill="#222"/>`;
  for (const r of rows) if (r[1] >= ox && r[1] < ox + 125 && r[2] >= oy && r[2] < oy + 125) svg += `<rect x="${((r[1] - ox) * S - 2).toFixed(1)}" y="${((oy + 125 - r[2]) * S - 2).toFixed(1)}" width="4" height="4" fill="${col(r)}" opacity="0.8"/>`;
  svg += '</svg>';
  writeFileSync(`${D}/tmp/${t.id}.svg`, svg);
  execFileSync('magick', [`${D}/tmp/${t.id}.svg`, '-resize', '400x400', `${D}/tmp/${t.id}-ov.png`]);
  const label = `#${t.rank} tile ${t.tile}  ${t.lat}, ${t.lng}  ${t.m2} m2`;
  execFileSync('magick', [`${D}/frames/${t.id}.png`, '-resize', '640x400!', `${D}/tmp/${t.id}-ov.png`, '+append', '-background', '#111', '-fill', 'white', '-font', '/System/Library/Fonts/Supplemental/Arial.ttf', '-pointsize', '16', '-gravity', 'North', '-splice', '0x24', '-annotate', '+0+3', label, `${D}/tmp/${t.id}-cell.png`]);
  cells.push(`${D}/tmp/${t.id}-cell.png`);
}
for (let p = 0; p * 8 < cells.length; p++) execFileSync('magick', ['montage', ...cells.slice(p * 8, p * 8 + 8), '-font', '/System/Library/Fonts/Supplemental/Arial.ttf', '-tile', '2x4', '-geometry', '+4+4', '-background', '#000', '-quality', '82', `${D}/sheet-${p + 1}.jpg`]);
