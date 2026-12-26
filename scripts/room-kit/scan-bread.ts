/**
 * Bread for the room kit: free photo scans turned into smooth shapes with a photo of their crust (breadSheet.ts has why).
 *
 *   node --import tsx scripts/room-kit/scan-bread.ts <folder>
 *
 * <folder> holds (all credited on credits.html):
 *   baked.glb      "Baked goods", Rigsters, CC BY 4.0, sketchfab.com/3d-models/d1ae09e3cb8343bc8790b15928452906
 *   baguette.glb   "French baguette", Rainbow, CC BY 4.0, sketchfab.com/3d-models/b6c483995db04698bf5041c9cef369c0
 *   tin.glb        tin loaves, hoxsvl, CC BY 4.0, sketchfab.com/3d-models/4df1edd4223a44c2b2c4afd5096d8b22
 *   croissant/croissant.gltf   "Croissant", Poly Haven, CC0
 * The tiger loaf (a Dutch bakery's best seller; no free scan of one), the basket's weave and the crumb are made here.
 * Writes src/canalRecall/roomKit/breadShapes.json and public/canal-drive/room-kit/bread.webp. Rebake food and super after.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { NodeIO, type mat4 } from '@gltf-transform/core';
import { ALL_EXTENSIONS, type PBRSpecularGlossiness } from '@gltf-transform/extensions';
import sharp from 'sharp';
import { BREADS, breadBytes, LINES, SHEET_COLS, skyOf, type BreadName } from '../../src/canalRecall/roomKit/breadSheet.ts';

type V3 = [number, number, number];
type Skin = (d: V3) => { p: V3; rgb: V3 };
const PX = 256, dir = process.argv[2];
const mix = (a: V3, b: V3, t: number): V3 => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t) as V3;
const hex = (s: string): V3 => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number, z: number, s: number): number => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x: number, y: number, z: number): number {
  const i = [x, y, z].map(Math.floor), f = [x - i[0], y - i[1], z - i[2]].map(t => t * t * (3 - 2 * t)); let v = 0;
  for (let c = 0; c < 8; c++) { const o = [c & 1, (c >> 1) & 1, c >> 2]; v += hash(i[0] + o[0], i[1] + o[1], i[2] + o[2], 7) * o.reduce((w, q, k) => w * (q ? f[k] : 1 - f[k]), 1); }
  return v;
}
/** Distance to the nearest and second-nearest scattered point, for a crust that cracked into plates. */
function plates(x: number, y: number, z: number): { gap: number; id: number } {
  const i = [x, y, z].map(Math.floor); let a = 9, b = 9, id = 0;
  for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (let w = -1; w <= 1; w++) {
    const c = [i[0] + u, i[1] + v, i[2] + w], d = Math.hypot(...c.map((q, k) => q + 0.1 + 0.8 * hash(c[0], c[1], c[2], k) - [x, y, z][k]));
    if (d < a) { b = a; a = d; id = hash(c[0], c[1], c[2], 5); } else if (d < b) b = d;
  }
  return { gap: b - a, id };
}

/** A photo scan, `long` metres from end to end (`tint` takes a photo's cold light out): its outermost skin and that skin's colour in every direction. */
async function scan(file: string, mesh: string, long: number, tint: V3 = [1, 1, 1]): Promise<Skin> {
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(path.join(dir, file)), node = doc.getRoot().listNodes().find(n => n.getMesh()?.getName().startsWith(mesh))!, prim = node.getMesh()!.listPrimitives()[0];
  const P = prim.getAttribute('POSITION')!, T = prim.getAttribute('TEXCOORD_0')!, I = prim.getIndices()!, w: mat4 = node.getWorldMatrix(), material = prim.getMaterial()!;
  const image = (material.getExtension<PBRSpecularGlossiness>('KHR_materials_pbrSpecularGlossiness')?.getDiffuseTexture() ?? material.getBaseColorTexture())!.getImage()!;
  const { data, info } = await sharp(Buffer.from(image)).resize(1024, 1024).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let pts = Array.from({ length: P.getCount() }, (_, i): V3 => { const v = P.getElement(i, []), g = [0, 1, 2].map(k => w[k] * v[0] + w[4 + k] * v[1] + w[8 + k] * v[2] + w[12 + k]); return [g[0], -g[2], g[1]]; });
  // Long side along y, foot on the shelf, the wanted length.
  const mid = [0, 1].map(k => pts.reduce((s, p) => s + p[k], 0) / pts.length); let xx = 0, xy = 0, yy = 0; for (const p of pts) { const a = p[0] - mid[0], b = p[1] - mid[1]; xx += a * a; xy += a * b; yy += b * b; }
  const turn = Math.PI / 2 - Math.atan2(2 * xy, xx - yy) / 2, c = Math.cos(turn), s = Math.sin(turn);
  pts = pts.map(p => { const a = p[0] - mid[0], b = p[1] - mid[1]; return [a * c - b * s, a * s + b * c, p[2]]; });
  const lo = [0, 1, 2].map(k => Math.min(...pts.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...pts.map(p => p[k]))), k = long / (hi[1] - lo[1]), half = [(hi[0] - lo[0]) / 2 * k, long / 2, (hi[2] - lo[2]) * k];
  // In units of its own half sizes, so that a long loaf gets as many rays to its flank as to its ends. The eye is a hair up.
  const EYE = 0.12, u = pts.map(p => [(p[0] - (lo[0] + hi[0]) / 2) * k / half[0], (p[1] - (lo[1] + hi[1]) / 2) * k / half[1], (p[2] - lo[2]) * k / half[2] - EYE] as V3), idx = I.getArray()!;
  return d => {
    let best = -1, tri = 0, B = 0, C = 0;
    for (let t = 0; t < idx.length; t += 3) {
      const a = u[idx[t]], b = u[idx[t + 1]], e = u[idx[t + 2]], e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = e[0] - a[0], e2y = e[1] - a[1], e2z = e[2] - a[2];
      const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
      const v = -(a[0] * px + a[1] * py + a[2] * pz) / det; if (v < -1e-6 || v > 1 + 1e-6) continue;
      const qx = -(a[1] * e1z - a[2] * e1y), qy = -(a[2] * e1x - a[0] * e1z), qz = -(a[0] * e1y - a[1] * e1x), r = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (r < -1e-6 || v + r > 1 + 1e-6) continue;
      const far = (e2x * qx + e2y * qy + e2z * qz) / det; if (far > best) { best = far; tri = t; B = v; C = r; }
    }
    if (best < 0) best = 0.9;
    const at = [0, 1, 2].map(q => T.getElement(idx[tri + q], [])), uv = [0, 1].map(q => at[0][q] * (1 - B - C) + at[1][q] * B + at[2][q] * C), x = Math.min(info.width - 1, Math.floor((uv[0] - Math.floor(uv[0])) * info.width)), y = Math.min(info.height - 1, Math.floor((uv[1] - Math.floor(uv[1])) * info.height)), o = (y * info.width + x) * 3;
    return { p: [d[0] * best * half[0], d[1] * best * half[1], Math.max(0, (d[2] * best + EYE) * half[2])], rgb: [0, 1, 2].map(q => Math.min(255, data[o + q] * tint[q])) as V3 };
  };
}
/** Tijgerbrood: an oval floor loaf whose rice paste baked to dark plates with the pale crust showing in the cracks. */
const tiger: Skin = d => {
  const h: V3 = [0.075, 0.135, 0.1], n = 2.5, r = 1 / (Math.abs(d[0]) ** n + Math.abs(d[1]) ** n + Math.abs(d[2]) ** n) ** (1 / n), p: V3 = [d[0] * r * h[0], d[1] * r * h[1], d[2] * r * h[2]];
  const wob = (s: number): number => (noise(p[0] * 80 + s, p[1] * 80, p[2] * 80) - 0.5) * 1.3, q = plates(p[0] * 84 + wob(0), p[1] * 84 + wob(40), p[2] * 84 + wob(80)), fine = noise(p[0] * 420, p[1] * 420, p[2] * 420) - 0.5;
  const under = mix(hex('#e9bd76'), hex('#d99a4c'), noise(p[0] * 40, p[1] * 40, p[2] * 40)), crust = mix(hex('#b8702c'), hex('#8a4a1b'), q.id * 0.7 + noise(p[0] * 90, p[1] * 90, p[2] * 90) * 0.4), paste = smooth(0.12, 0.45, d[2] * r + (noise(p[0] * 50, p[1] * 50, 3) - 0.5) * 0.35);
  const c = mix(under, crust, smooth(0.09, 0.22, q.gap) * paste); return { p, rgb: c.map(v => Math.max(0, Math.min(255, v * (1 + fine * 0.16)))) as V3 };
};
/** Wicker: canes that run round, each row in front of every other stake and behind the next, the row above the other way about. */
const weave = (a: number, b: number): V3 => {
  const u = a * 8, v = b * 9, row = Math.floor(v), t = v % 1, s = u + (row % 2), front = 0.5 + 0.5 * Math.cos(Math.PI * s), round = Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)), stake = Math.abs((s % 2) - 1) < 0.24;
  const cane = mix(hex('#b57f3f'), hex('#dcae6b'), hash(row, 0, 0, 3) * 0.6 + noise(a * 5, row * 3, 2) * 0.4), l = stake ? 0.62 * (0.7 + 0.3 * Math.cos((Math.abs((s % 2) - 1)) * 5)) : (0.4 + 0.6 * round) * (0.6 + 0.4 * front);
  return mix(hex('#3b2210'), stake ? hex('#a8743a') : cane, l).map(q => q * (0.92 + 0.16 * noise(a * 40, b * 160, 1))) as V3;
};
const crumb = (a: number, b: number): V3 => { const h = Math.min(noise(a * 46, b * 46, 1), noise(a * 80 + 9, b * 80, 5) + 0.06); return mix(hex('#dcbd8a'), hex('#f3e4c4'), smooth(0.08, 0.34, h)).map(v => v * (0.97 + 0.06 * noise(a * 120, b * 120, 8))) as V3; };

const KINDS: Record<BreadName, Skin> = {
  tiger, tinWhite: await scan('tin.glb', 'byxanka-mini', 0.22), tinBrown: await scan('tin.glb', 'byxanka-2', 0.27, [1.12, 0.98, 0.8]), baguette: await scan('baguette.glb', '', 0.5, [1.16, 1.08, 0.88]), croissant: await scan('croissant/croissant.gltf', '', 0.16, [1.14, 1.04, 0.86]),
  farmer: await scan('baked.glb', 'bread-4', 0.29), sesame: await scan('baked.glb', 'bread-2', 0.27), oat: await scan('baked.glb', 'bread-3', 0.28), whiteRoll: await scan('baked.glb', 'bread-roll-2', 0.1), seedRoll: await scan('baked.glb', 'bread-roll-1', 0.105), bun: await scan('baked.glb', 'bread-roll-3', 0.1), cheeseRoll: await scan('baked.glb', 'bread-roll-4', 0.1),
};
const sheet = Buffer.alloc((PX * SHEET_COLS) ** 2 * 3), shapes: Record<string, { pos: number[][]; tone: string[] }> = {};
for (const [cell, name] of BREADS.entries()) {
  const x0 = cell % SHEET_COLS * PX, y0 = Math.floor(cell / SHEET_COLS) * PX, skin = name === 'weave' || name === 'crumb' ? null : KINDS[name];
  // Bytes and texels agree: byte n is the edge between texels 4n - 1 and 4n (a byte over 255 is 1024/255 texels), and a picture's rim is a byte in.
  for (let j = 0; j < PX; j++) for (let i = 0; i < PX; i++) {
    const at = (n: number): number => Math.max(0, Math.min(1, ((n + 0.5) - PX / 64) / (PX - PX / 32))), a = at(i), b = at(j), c = skin ? skin(skyOf(a, b)).rgb : (name === 'weave' ? weave : crumb)(i / PX, j / PX);
    for (let k = 0; k < 3; k++) sheet[((y0 + j) * PX * SHEET_COLS + x0 + i) * 3 + k] = c[k];
  }
  if (!skin) continue;
  const small = /Roll|bun/.test(name); const pos = LINES[small ? 'small' : 'loaf'].map(n => Array.from({ length: n * n }, (_, q) => { const [u, v] = breadBytes(0, q % n / (n - 1), Math.floor(q / n) / (n - 1)); return skin(skyOf((u - 1) / 62, (v - 1) / 62)).p.map(m => Math.round(m * 1e4)); }).flat());
  // Down the street a corner has the colour of the crust round it.
  const n = LINES[small ? 'small' : 'loaf'][2], tone = Array.from({ length: n * n }, (_, q) => {
    const at = [q % n / (n - 1), Math.floor(q / n) / (n - 1)].map(t => Math.round(t * (PX - 1))), sum = [0, 0, 0]; let count = 0;
    for (let j = Math.max(0, at[1] - 40); j < Math.min(PX, at[1] + 40); j += 4) for (let i = Math.max(0, at[0] - 40); i < Math.min(PX, at[0] + 40); i += 4) { count++; for (let k = 0; k < 3; k++) sum[k] += sheet[((y0 + j) * PX * SHEET_COLS + x0 + i) * 3 + k]; }
    return `#${sum.map(v => Math.round(v / count).toString(16).padStart(2, '0')).join('')}`;
  });
  shapes[name] = { pos, tone }; console.log(name, pos.map(s => s.length / 3).join(' '));
}
writeFileSync('src/canalRecall/roomKit/breadShapes.json', `${JSON.stringify(shapes)}\n`);
const out = await sharp(sheet, { raw: { width: PX * SHEET_COLS, height: PX * SHEET_COLS, channels: 3 } }).webp({ quality: 82, effort: 6 }).toFile('public/canal-drive/room-kit/bread.webp');
console.log('bread.webp', Math.round(out.size / 1024), 'KB');
