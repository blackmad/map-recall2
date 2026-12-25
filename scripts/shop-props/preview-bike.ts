/**
 * Draw the parked bike (src/canalRecall/bikes/cityBike.ts) flat-shaded in Node, near and far, from the side, three-quarter,
 * nearly from the front and from the front. Writes a PNG.
 *
 *   node --import tsx scripts/shop-props/preview-bike.ts <out.png>
 */
import fs from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';
import { cityBike, type BikeV } from '../../src/canalRecall/bikes/cityBike.ts';

const out = process.argv[2] ?? 'bike-preview.png', S = 210, HEX = { frame: [47, 104, 120], dark: [44, 46, 50], saddle: [90, 62, 44], tyre: [24, 25, 27], chrome: [190, 196, 200], crate: [150, 114, 76] };
const c = createCanvas(1700, 760), ctx = c.getContext('2d');
ctx.fillStyle = '#d8dde2'; ctx.fillRect(0, 0, c.width, c.height);
(['near', 'far'] as const).forEach((level, row) => [0, 0.7, 1.25, Math.PI / 2].forEach((yaw, col) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(0.2), sp = Math.sin(0.2);
  // To the screen: x right, y into it, z up; the eye looks along +y and a little down.
  const at = (p: BikeV): BikeV => { const x = p[0] * cy - p[1] * sy, y = p[0] * sy + p[1] * cy; return [x, y * cp - p[2] * sp, p[2] * cp + y * sp]; };
  cityBike(level, col === 1).map(t => ({ t, q: t.p.map(at) })).sort((a, b) => b.q.reduce((n, p) => n + p[1], 0) - a.q.reduce((n, p) => n + p[1], 0)).forEach(({ t, q }) => {
    const u = q[1].map((v, i) => v - q[0][i]), v = q[2].map((w, i) => w - q[0][i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
    if (n[1] >= 0) return;
    const k = 0.6 + 0.5 * Math.max(0, (n[0] * 0.3 - n[1] * 0.5 + n[2] * 0.8) / l);
    ctx.fillStyle = ctx.strokeStyle = `rgb(${HEX[t.part].map(w => Math.round(w * k)).join(',')})`; ctx.lineWidth = 0.5; ctx.beginPath();
    for (const p of q) ctx.lineTo(230 + col * 420 + p[0] * S, 330 + row * 370 - p[2] * S);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  });
}));
fs.writeFileSync(out, c.toBuffer('image/png'));
console.log(`near ${cityBike('near').length}, far ${cityBike('far').length} triangles -> ${out}`);
