// Which installed models take the darker brick foot (look/brickFoot.ts), and how many already stand on a base.
//   node --import tsx scripts/look/brick-foot-census.ts [--list foot|base] [--time]
// Reads every full-detail model file under public/canal-drive/models, with the slots the game would infer.
import fs from 'node:fs';
import path from 'node:path';
import { loadGlbFile } from '../../src/canalRecall/nodeFrame/models.ts';
import { slotPickFor } from '../../src/canalRecall/nodeFrame/slotMaterial.ts';
import { SLOT_LAYERS } from '../../src/canalRecall/look/cityLook.ts';
import { footKind, measureFoot, type FootMeasure, type FootPart } from '../../src/canalRecall/look/brickFoot.ts';

const root = 'public/canal-drive/models', list = process.argv.includes('--list') ? process.argv[process.argv.indexOf('--list') + 1] : null;
const files = (fs.readdirSync(root, { recursive: true }) as string[]).filter(f => f.endsWith('.glb') && !/\.lod\d\.glb$/.test(f)).sort();
const rows: { file: string; m: FootMeasure }[] = [];
let ms = 0, worst = 0, failed = 0;
for (const file of files) {
  let scene;
  try { scene = await loadGlbFile(path.join(root, file)); } catch { failed++; continue; }
  // The game stands a model on its lowest point.
  let floor = Infinity;
  for (const p of scene.primitives) for (let i = 1; i < p.positions.length; i += 3) floor = Math.min(floor, p.positions[i]);
  const parts: FootPart[] = scene.primitives.map(p => {
    const pick = slotPickFor(scene.materials[p.material], p), n = p.positions.length / 3;
    const x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n);
    for (let i = 0; i < n; i++) { x[i] = p.positions[i * 3]; y[i] = p.positions[i * 3 + 1] - floor; z[i] = p.positions[i * 3 + 2]; }
    return { kind: footKind(pick ? SLOT_LAYERS[pick.layer].cell : null), x, y, z, index: p.indices };
  });
  const t = performance.now(), m = measureFoot(parts), d = performance.now() - t;
  ms += d; worst = Math.max(worst, d);
  rows.push({ file: file.replace(/\.glb$/, ''), m });
}
const foot = rows.filter(r => r.m.foot), noBrick = rows.filter(r => !r.m.foot && r.m.brickHigh < 2), base = rows.filter(r => !r.m.foot && r.m.brickHigh >= 2);
console.log(`${rows.length} models: ${foot.length} take the foot, ${base.length} brick with a base or no brick at the street, ${noBrick.length} without brick walls${failed ? `, ${failed} unreadable` : ''}`);
if (process.argv.includes('--time')) console.log(`measure ${(ms / rows.length).toFixed(2)} ms a model, worst ${worst.toFixed(1)} ms`);
for (const r of list === 'foot' ? foot : list === 'base' ? base : []) console.log(r.file, r.m.brickLow.toFixed(1), r.m.baseLow.toFixed(1), r.m.brickHigh.toFixed(1));
