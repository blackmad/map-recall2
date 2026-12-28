// Puts the building types together for the site (src/canalRecall/buildingTypes/packs.ts): run after any script that writes
// public/canal-drive/building-types/, and after a merge that touches it.
//   npm run types:bundle          writes building-types/packs/
//   npm run check:type-packs      fails when they do not hold what the single files hold
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { encodePack, packUnits, type PackIndex } from '../../src/canalRecall/buildingTypes/packs.ts';

const DIR = 'public/canal-drive/building-types', TO = `${DIR}/packs`, check = process.argv.includes('--check');
const packs = packUnits(JSON.parse(readFileSync(`${DIR}/instances.json`, 'utf8'))), index: PackIndex = {}, files = new Map<string, Uint8Array>();
for (const [cell, units] of packs) {
  const pack = encodePack(units.map(u => [u, readFileSync(`${DIR}/${u}.glb`)]));
  index[cell] = { v: createHash('sha256').update(pack).digest('hex').slice(0, 8), units };
  files.set(`${cell}.bin`, pack);
}
files.set('index.json', new TextEncoder().encode(`{\n${Object.entries(index).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`));
const had = existsSync(TO) ? readdirSync(TO) : [], gone = had.filter(f => !files.has(f));
const changed = [...files].filter(([f, b]) => !had.includes(f) || !readFileSync(`${TO}/${f}`).equals(b)).map(([f]) => f);
console.log(`building types: ${[...packs.values()].flat().length} in ${packs.size} packs${changed.length + gone.length ? `, ${changed.length} ${check ? 'out of date' : 'written'}, ${gone.length} ${check ? 'to remove' : 'removed'}` : ''}`);
if (check) {
  if (changed.length + gone.length) { console.error('The game reads the packs, not the single files: run `npm run types:bundle` and commit the result.'); process.exit(1); }
} else {
  mkdirSync(TO, { recursive: true });
  for (const f of changed) writeFileSync(`${TO}/${f}`, files.get(f)!);
  for (const f of gone) rmSync(`${TO}/${f}`);
}
