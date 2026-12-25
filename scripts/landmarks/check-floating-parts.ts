// Parts of building models that hang in the air: they touch nothing that reaches the ground (floatingParts.ts).
//
//   npm run check:floating-parts                 every model against its ceiling
//   npm run check:floating-parts -- --only=id    one model, with each part's height, size and place
//   npm run check:floating-parts -- --update     lower the ceilings to what is measured; never raises one
//
// check-floating-parts.known.json holds the models that have such parts today, with their number and surface. A model
// that is not listed may have none; a listed one may not get more. Each model's verdict is remembered by the file's
// content (scripts/gate/derived.ts), so a run after the first costs seconds.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadGlb } from '../../src/canalRecall/glbRaster/load.ts';
import { FLOATING_CELL_M, FLOATING_GROUND_M, FLOATING_MIN_SIZE_M, floatingParts, type FloatingPart } from '../../src/canalRecall/landmarks/floatingParts.ts';
import { Derived, codeKey, fileKey } from '../gate/derived.ts';

const MODELS = 'public/canal-drive/models/', DIRS = ['', 'ordinary-buildings/', 'ordinary-buildings/chunks/'], KNOWN = 'scripts/landmarks/check-floating-parts.known.json';
type Ceiling = { parts: number; m2: number };
const args = process.argv.slice(2), only = args.find(a => a.startsWith('--only='))?.slice(7), update = args.includes('--update');
const known = JSON.parse(readFileSync(KNOWN, 'utf8')) as { note: string; models: Record<string, Ceiling> };
const names = DIRS.flatMap(d => readdirSync(MODELS + d).filter(f => f.endsWith('.glb') && !/\.lod\d\.glb$/.test(f)).map(f => d + f.slice(0, -4))).filter(n => !only || n === only);
if (!names.length) { console.error(`no model ${only}`); process.exit(1); }

const verdicts = new Derived<FloatingPart[]>('floating-parts', codeKey({ files: ['src/canalRecall/landmarks/floatingParts.ts', 'src/canalRecall/glbRaster/load.ts'] }).key);
const measure = (name: string) => verdicts.through(() => [fileKey(`${MODELS}${name}.glb`), FLOATING_CELL_M, FLOATING_GROUND_M, FLOATING_MIN_SIZE_M], async () => {
  const glb = await loadGlb(readFileSync(`${MODELS}${name}.glb`));
  return floatingParts(glb.primitives.map(p => ({ positions: p.positions, indices: p.indices, material: glb.materials[p.material]?.name ?? '' })));
}, name);

let bad = 0, parts = 0, m2 = 0, models = 0;
const now: Record<string, Ceiling> = {};
for (const name of names) {
  const found = await measure(name), area = Math.ceil(found.reduce((s, p) => s + p.area, 0)), cap = known.models[name] ?? { parts: 0, m2: 0 };
  if (only) for (const p of found) console.log(`${p.bottom.toFixed(1)} to ${p.top.toFixed(1)} m up, ${p.size.toFixed(1)} m across, ${p.area.toFixed(1)} m2, at ${p.at.map(v => v.toFixed(1)).join(', ')}: ${p.materials.join(', ')}`);
  if (found.length) { models++; parts += found.length; m2 += area; now[name] = { parts: Math.min(cap.parts, found.length), m2: Math.min(cap.m2, area) }; }
  if (found.length > cap.parts || area > cap.m2) {
    bad++;
    const p = found[0];
    console.error(`FAIL ${name}: ${found.length} parts hang in the air (${area} m2), at most ${cap.parts} (${cap.m2} m2). The largest is ${p.bottom.toFixed(1)} m up, ${p.size.toFixed(1)} m across (${p.materials.join(', ')}). Give it something to stand on, or run with --only=${name}.`);
  }
}
if (update && !only) {
  const kept = Object.fromEntries(Object.entries(now).filter(([, c]) => c.parts > 0).sort(([a], [b]) => (a < b ? -1 : 1)));
  writeFileSync(KNOWN, `{\n "note": ${JSON.stringify(known.note)},\n "models": {\n${Object.entries(kept).map(([k, c]) => `  ${JSON.stringify(k)}: ${JSON.stringify(c)}`).join(',\n')}\n }\n}\n`);
}
console.log(`floating parts: ${parts} in ${models} of ${names.length} models, ${m2} m2 (${verdicts.summary()})`);
if (bad) process.exit(1);
