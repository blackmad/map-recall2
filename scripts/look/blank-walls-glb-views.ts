/**
 * Lane blank-walls (2026-12-12): a block-face chunk or landmark GLB from four sides in Node (glbRaster), to see which
 * of its walls carry windows. Model-local frame: x along the front, y up, z out of the front.
 *   node --import tsx scripts/look/blank-walls-glb-views.ts <out prefix> <glb> [look=game|recipe]
 */
import fs from 'node:fs';
import { renderModelsNode, glbFile } from '../../src/canalRecall/glbRaster/render.ts';
const [prefix, file, look = 'game'] = process.argv.slice(2);
const g = await glbFile(file);
let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const p of g.primitives) { const a = (p as unknown as { positions: Float32Array }).positions; for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], a[i + k]); max[k] = Math.max(max[k], a[i + k]); } }
const c = [0, 1, 2].map(k => (min[k] + max[k]) / 2), span = Math.max(max[0] - min[0], max[2] - min[2], max[1]);
const d = span * 1.3;
const views = { front: [0, 0.35, 1], back: [0, 0.35, -1], left: [-1, 0.35, 0], right: [1, 0.35, 0], fl: [-0.7, 0.35, 0.7], fr: [0.7, 0.35, 0.7] } as const;
const bufs = await renderModelsNode([{ file }], Object.values(views).map(v => ({ eye: [c[0] + v[0] * d, c[1] + v[1] * d, c[2] + v[2] * d], target: c, fov: 50, width: 800, height: 600 })), { look: look as 'game' });
Object.keys(views).forEach((k, i) => fs.writeFileSync(`${prefix}-${k}.png`, bufs[i]));
console.log(JSON.stringify({ file, min, max, primitives: g.primitives.length }));
