/**
 * Writes the lean pipeline's kit digest (src/canalRecall/blockFace/lean/kitDigest.ts) from the validator source and every
 * lane-authored face (authoring.author not auto-place/review), resolved through the face's types as the compiler does.
 *
 *   node --import tsx scripts/block-face/lean/kit-digest.ts [--check]
 * Writes scripts/block-face/lean/kit-digest.txt; --check fails when the committed file is stale.
 */
import fs from 'node:fs';
import path from 'node:path';
import {houseIntents, validateBlockFace} from '../../../src/canalRecall/blockFace/intent.ts';
import {buildKitDigest, kitDigestText} from '../../../src/canalRecall/blockFace/lean/kitDigest.ts';

const FACES = 'scripts/block-face/faces', OUT = 'scripts/block-face/lean/kit-digest.txt';
export function laneAuthoredFaces(): string[] {
  return fs.readdirSync(FACES).filter(f => {
    const p = path.join(FACES, f, 'intent.json');
    if (!fs.existsSync(p)) return false;
    const a = String(JSON.parse(fs.readFileSync(p, 'utf8')).authoring?.author ?? '');
    return !/^(auto-place|review)/.test(a);
  }).sort();
}
const designs: object[] = [];
const skipped: string[] = [];
for (const face of laneAuthoredFaces()) {
  try {
    const intent = validateBlockFace(JSON.parse(fs.readFileSync(path.join(FACES, face, 'intent.json'), 'utf8')));
    for (const h of houseIntents(intent)) {
      const {schemaVersion, kind, id, pandId, address, sources, ...design} = h as any;
      designs.push(design);
    }
  } catch (e) { skipped.push(`${face}: ${(e as Error).message.split('\n')[0].slice(0, 120)}`); }
}
const text = kitDigestText(buildKitDigest(designs, fs.readFileSync('src/canalRecall/buildingRecipe/intent.ts', 'utf8'))) + '\n';
if (process.argv.includes('--check')) {
  const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (old !== text) { console.error(`${OUT} is stale; run node --import tsx scripts/block-face/lean/kit-digest.ts`); process.exit(1); }
} else fs.writeFileSync(OUT, text);
console.error(`${designs.length} houses from ${laneAuthoredFaces().length - skipped.length} faces; ${text.split('\n').length - 2} field lines; ~${Math.round(text.length / 4)} tokens${skipped.length ? `; skipped ${skipped.length}:\n  ${skipped.join('\n  ')}` : ''}`);
