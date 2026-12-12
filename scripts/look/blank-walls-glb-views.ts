/**
 * Lane blank-walls (2026-12-12): a block-face chunk or landmark GLB from four sides in Node (glbRaster), to see which
 * of its walls carry windows. Model-local frame: x along the front, y up, z out of the front.
 *   node --import tsx scripts/look/blank-walls-glb-views.ts <out prefix> <glb> [look=game|recipe]
 *     [--grid]                         paint the shader window grid on `windowGrid` walls (recipe look)
 *     [--bearing=<deg> --off=<deg>]    one view only, from the compass bearing a wall faces (chunk northOffsetDegrees)
 *     [--at=x,y,z --dist=<m>]          that view's target (model frame) and distance
 */
import fs from 'node:fs';
import { renderModelsNode, glbFile } from '../../src/canalRecall/glbRaster/render.ts';
const pos = process.argv.slice(2).filter(a => !a.startsWith('--')), opt = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const [prefix, file, look = 'game'] = pos;
const g = await glbFile(file);
let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const p of g.primitives) { const a = (p as unknown as { positions: Float32Array }).positions; for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], a[i + k]); max[k] = Math.max(max[k], a[i + k]); } }
const c = [0, 1, 2].map(k => (min[k] + max[k]) / 2), span = Math.max(max[0] - min[0], max[2] - min[2], max[1]);
const d = span * 1.3;
let views: Record<string, readonly number[]> = { front: [0, 0.35, 1], back: [0, 0.35, -1], left: [-1, 0.35, 0], right: [1, 0.35, 0], fl: [-0.7, 0.35, 0.7], fr: [0.7, 0.35, 0.7] };
let target = c, dist = d;
if (opt('bearing')) {
  // Compass bearing -> model frame (buildingRecipe/instances.ts: E = cos(o)x - sin(o)z, N = -sin(o)x - cos(o)z; its own inverse).
  const b = Number(opt('bearing')) * Math.PI / 180, o = Number(opt('off') ?? 0) * Math.PI / 180, E = Math.sin(b), N = Math.cos(b);
  views = { view: [Math.cos(o) * E - Math.sin(o) * N, 0.12, -Math.sin(o) * E - Math.cos(o) * N] };
  if (opt('at')) target = opt('at')!.split(',').map(Number);
  if (opt('dist')) dist = Number(opt('dist'));
}
const bufs = await renderModelsNode([{ file }], Object.values(views).map(v => ({ eye: [target[0] + v[0] * dist, target[1] + v[1] * dist, target[2] + v[2] * dist], target, fov: 50, width: 800, height: 600 })), { look: look as 'game', ...(process.argv.includes('--grid') ? { windowGrid: true } : {}) });
Object.keys(views).forEach((k, i) => fs.writeFileSync(`${prefix}-${k}.png`, bufs[i]));
console.log(JSON.stringify({ file, min, max, primitives: g.primitives.length }));
