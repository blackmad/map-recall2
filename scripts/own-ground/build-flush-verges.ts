// Flush grass verges in the published roads-v1 cells (rule and why: src/canalRecall/ownGround/roadVerges.ts).
//
//   npx tsx scripts/own-ground/build-flush-verges.ts [--dir public/data/extracts/amsterdam/roads-v1/cells-v3] [--out <dir>] [--check]
//
// Reads every cell (the rule looks across cell borders), writes the cells that change back (or to --out). Run it after
// build-road-slivers.ts. --check writes nothing and fails when a run would change a cell: a kerb stands on a flush verge,
// or the cells were rebuilt without this step.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { roadCellProblems, type RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { flushVerges } from '../../src/canalRecall/ownGround/roadVerges.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const DIR = argOf('--dir') ?? 'public/data/extracts/amsterdam/roads-v1/cells-v3', OUT = argOf('--out') ?? DIR, check = process.argv.includes('--check');
const files = readdirSync(DIR).filter(f => f.endsWith('.json.gz')).sort();
const texts = files.map(f => gunzipSync(readFileSync(`${DIR}/${f}`)).toString());
const { cells, stats } = flushVerges(texts.map(t => JSON.parse(t) as RoadCell));
if (!check) mkdirSync(OUT, { recursive: true });
let changed = 0;
cells.forEach((cell, i) => {
  const text = JSON.stringify(cell);
  if (text === texts[i]) return;
  changed++;
  const problems = roadCellProblems(cell);
  if (problems.length) throw new Error(`${files[i]}: ${problems.join('; ')}`);
  if (!check) writeFileSync(`${OUT}/${files[i]}`, gzipSync(Buffer.from(text), { level: 9 }));
});
console.log(JSON.stringify({ cells: files.length, changed, ...stats }));
if (check && changed) { console.error(`flush verges: ${changed} cells differ, ${stats.kerbOnFlushM} m of kerb stands on flush grass. Run: npx tsx scripts/own-ground/build-flush-verges.ts`); process.exitCode = 1; }
