/**
 * Counts flat black doorways and basement windows in hand-made models (flatDarkPatches.ts).
 *   node --import tsx scripts/landmarks/flat-doors-report.ts [--id=a,b] [--part=0/4] [--json=out.json]
 * The whole city takes 45 s in four parts side by side. Look at a photo before listing a model in dressFlatDoors.ts: about nine
 * in ten doorways it finds are real, and about half of the basement windows (sample of 40, 25 December 2026).
 */
import fs from 'node:fs';
import path from 'node:path';
import {loadGlb} from '../../src/canalRecall/glbRaster/load';
import {flatDarkPatches, type FlatDark} from './flatDarkPatches';

async function main() {
  const arg = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const root = path.resolve(import.meta.dirname, '../..'), dir = path.join(root, 'public/canal-drive/models');
  const [k, n] = (arg('part') ?? '0/1').split('/').map(Number);
  const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'src/canalRecall/landmarks/manualCatalogue.json'), 'utf8')) as Array<{id: string}>;
  const ids = (arg('id')?.split(',') ?? catalogue.map(m => m.id)).filter(id => fs.existsSync(path.join(dir, `${id}.glb`))).filter((_, i) => i % n === k);
  const found: Record<string, FlatDark[]> = {};
  for (const id of ids) { const list = flatDarkPatches(await loadGlb(new Uint8Array(fs.readFileSync(path.join(dir, `${id}.glb`))))); if (list.length) found[id] = list; }
  const count = (kind: FlatDark['kind']) => Object.values(found).flat().filter(p => p.kind === kind).length;
  for (const [id, list] of Object.entries(found).sort((a, b) => b[1].length - a[1].length)) console.log(id, 'doors', list.filter(p => p.kind === 'door').length, 'basement', list.filter(p => p.kind === 'basement').length);
  console.log(`${ids.length} models: ${count('door')} flat doorways, ${count('basement')} flat basement windows in ${Object.keys(found).length}`);
  const json = arg('json');
  if (json) fs.writeFileSync(json, JSON.stringify(found));
}
void main();
