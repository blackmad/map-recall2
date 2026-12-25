// Contact sheet of every close-up stall model (each trade, each look), drawn in Node: the quick look before the game's.
//   npx tsx scripts/markets/goods-sheet.ts [--out dir]      24 stalls a sheet, on a frame with an open canvas
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { SHEET_RIG } from '../../src/canalRecall/glbRaster/look.ts';
import { rasteriseScene, type RasterScene } from '../../src/canalRecall/glbRaster/raster.ts';
import { MARKET_MODELS, NEAR_LOOKS } from '../../src/canalRecall/markets/marketModels.ts';
import { isSlot, linearOf, type MarketMesh, type MarketPartId } from '../../src/canalRecall/markets/stallKit.ts';

const at = process.argv.indexOf('--out'), out = at > 0 ? process.argv[at + 1] : 'artifacts/market-goods';
const W = 480, H = 340, COLS = 4, ROWS = 5;

/** Market parts (x along the row, y to the aisle, z up) as one lit scene (y up, the aisle toward +z). */
function sceneOf(parts: { mesh: MarketMesh; tone: string }[]): RasterScene {
  const n = parts.reduce((a, p) => a + p.mesh.triangles * 3, 0), positions = new Float32Array(n * 3), normals = new Float32Array(n * 3), colors = new Float32Array(n * 3);
  let o = 0;
  for (const { mesh, tone } of parts) {
    const slot = linearOf(tone);
    for (let t = 0; t < mesh.triangles; t++) {
      const p = [0, 1, 2].map(k => { const i = (t * 3 + k) * 3; return [mesh.positions[i], mesh.positions[i + 2], -mesh.positions[i + 1]].map((v, j) => j === 2 ? -v : v); });
      // (x, y, z) -> (-x, z, y): seen from the aisle, the row runs right to left; the turn keeps the winding.
      for (const q of p) q[0] = -q[0];
      const u = p[1].map((v, j) => v - p[0][j]), w = p[2].map((v, j) => v - p[0][j]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m) || 1;
      for (let k = 0; k < 3; k++) {
        const i = (t * 3 + k) * 3, c = [mesh.colours[i], mesh.colours[i + 1], mesh.colours[i + 2]], hex = isSlot(c[0], c[1], c[2]) ? slot : c;
        positions.set(p[k], o); normals.set(m.map(v => v / l), o); colors.set(hex, o); o += 3;
      }
    }
  }
  return { positions, normals, uvs: new Float32Array(n * 2), shade: new Float32Array(n).fill(1), colors, indices: Uint32Array.from({ length: n }, (_, i) => i), triMaterial: new Uint16Array(n / 3), materials: [{ kind: 'lit', color: [1, 1, 1], doubleSided: false }] };
}

const cells: { name: string; parts: { mesh: MarketMesh; tone: string }[] }[] = [];
const stand = (id: MarketPartId, tone: string) => ({ mesh: MARKET_MODELS[id](), tone });
for (const [id, looks] of Object.entries(NEAR_LOOKS)) {
  if (!id.startsWith('goods-')) continue;
  const alone = id === 'goods-rails' || id === 'goods-coffee', k = cells.length;
  const under = alone ? [] : [stand('stall-frame', '#3f5a49'), stand(k % 3 ? 'roof-open' : 'roof-open-striped', k % 3 ? '#f4f1e8' : '#c0392f')];
  looks.forEach((model, look) => cells.push({ name: `${id.slice(6)} ${look}`, parts: [...under, { mesh: model(), tone: '#2f5fa8' }, { mesh: NEAR_LOOKS['stall-dress']![alone ? 0 : (k + look) % 4](), tone: '#ffffff' }].slice(0, alone ? 1 : undefined) }));
  cells.push({ name: `${id.slice(6)} far`, parts: [...under, stand(id as MarketPartId, '#2f5fa8')] });
}
cells.push({ name: 'trailer', parts: [stand('trailer', '#a9d8c8'), { mesh: NEAR_LOOKS['goods-hotfood']![0](), tone: '#ffffff' }] }, { name: 'tent', parts: [stand('roof-tent', '#c8322b'), stand('stall-table', '#26282c'), { mesh: NEAR_LOOKS['goods-olives']![0](), tone: '#ffffff' }, { mesh: NEAR_LOOKS['chalk-board']![0](), tone: '#ffffff' }] });

fs.mkdirSync(out, { recursive: true });
for (let s = 0; s * COLS * ROWS < cells.length; s++) {
  const tiles = await Promise.all(cells.slice(s * COLS * ROWS, (s + 1) * COLS * ROWS).map(async (c, i) => {
    const img = rasteriseScene(sceneOf(c.parts), { eye: [-1.5, 2.0, 4.1], target: [0, 1.15, -0.4], fov: 48, width: W, height: H }, { light: SHEET_RIG, background: [0.55, 0.62, 0.66] });
    const label = Buffer.from(`<svg width="${W}" height="20"><rect width="100%" height="100%" fill="#222"/><text x="6" y="15" font-family="Arial" font-size="14" fill="#fff">${c.name}</text></svg>`);
    return { input: await sharp(Buffer.from(img.rgba.buffer), { raw: { width: W, height: H, channels: 4 } }).composite([{ input: label, left: 0, top: 0 }]).png().toBuffer(), left: (i % COLS) * W, top: Math.floor(i / COLS) * H };
  }));
  const file = path.join(out, `goods-${s}.jpg`);
  await sharp({ create: { width: W * COLS, height: H * ROWS, channels: 3, background: '#222' } }).composite(tiles).jpeg({ quality: 88 }).toFile(file);
  console.log(file);
}
