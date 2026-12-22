// Gives every unit of the staged and published terraces extracts its ground level (src/canalRecall/terraces/level.ts), from the
// survey polygons the ground is drawn from. Run after build.ts / build-fallback.ts, and again when roads-v1 changes.
//   npx tsx scripts/terraces/level-units.ts [--check]     --check: write nothing, fail when a level is stale
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { toLocal, type TerracesExtract } from '../../src/canalRecall/terraces/extract.ts';
import { levelUnits } from '../../src/canalRecall/terraces/level.ts';
import { PUBLISHED, STAGING, SurveyProbe } from './build.ts';

const check = process.argv.includes('--check'), probe = new SurveyProbe();
let stale = 0;
for (const dir of [PUBLISHED, STAGING]) for (const file of ['index.json', 'fallback.json']) {
  const path = `${dir}/${file}`;
  if (!existsSync(path)) continue;
  const before = readFileSync(path, 'utf8'), extract = JSON.parse(before) as TerracesExtract;
  const { counts, changed } = levelUnits(extract, toLocal, p => { probe.ensure(p); return probe.classesAt(p); });
  stale += changed;
  console.log(`${path}: ${counts[0]} on paving, ${counts[1]} on the carriageway plane, ${counts[2]} on bare ground; ${changed} changed`);
  if (!check && changed) writeFileSync(path, JSON.stringify(extract) + (before.endsWith('\n') ? '\n' : ''));
}
if (check && stale) { console.error(`${stale} units have a stale level: run npx tsx scripts/terraces/level-units.ts`); process.exitCode = 1; }
