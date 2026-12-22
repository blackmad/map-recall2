// Rounded pavement tips in the published roads-v1 cells (rule and why: src/canalRecall/ownGround/roadTips.ts).
//
//   npx tsx scripts/own-ground/build-road-tips.ts [--dir public/data/extracts/amsterdam/roads-v1/cells-v3] [--out <dir>] [--check] [--where file.json]
//
// Run it after build-flush-verges.ts (it reads the flush flags). --check writes nothing and fails when a sharp tip is left
// that a run would round. --where writes the places, [x, y, class] in local metres.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { roadCellProblems, type RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { roundTips } from '../../src/canalRecall/ownGround/roadTips.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const DIR = argOf('--dir') ?? 'public/data/extracts/amsterdam/roads-v1/cells-v3', OUT = argOf('--out') ?? DIR, check = process.argv.includes('--check');
const files = readdirSync(DIR).filter(f => f.endsWith('.json.gz')).sort();
const before = files.map(f => JSON.parse(gunzipSync(readFileSync(`${DIR}/${f}`)).toString()) as RoadCell);
// A cut can leave a new corner beside it: rounds until nothing changes, so that --check finds nothing after a run.
let { cells, stats } = roundTips(before), rounds = 1;
for (let more = stats.where.length; more && rounds < 6; rounds++) {
  const next = roundTips(cells);
  more = next.stats.where.length;
  cells = next.cells;
  for (const [c, n] of Object.entries(next.stats.rounded)) stats.rounded[c] = (stats.rounded[c] ?? 0) + n;
  stats = { rounded: stats.rounded, left: next.stats.left, cutM2: stats.cutM2 + next.stats.cutM2, where: [...stats.where, ...next.stats.where] };
}
const { where, ...counts } = stats;
if (!check) mkdirSync(OUT, { recursive: true });
let changed = 0;
cells.forEach((cell, i) => {
  if (cell === before[i]) return;
  changed++;
  const problems = roadCellProblems(cell);
  if (problems.length) throw new Error(`${files[i]}: ${problems.join('; ')}`);
  if (!check) writeFileSync(`${OUT}/${files[i]}`, gzipSync(Buffer.from(JSON.stringify(cell)), { level: 9 }));
});
if (argOf('--where')) writeFileSync(argOf('--where')!, JSON.stringify(where));
console.log(JSON.stringify({ cells: files.length, changed, ...counts }));
if (check && changed) { console.error(`road tips: ${where.length} sharp tips in ${changed} cells. Run: npx tsx scripts/own-ground/build-road-tips.ts`); process.exitCode = 1; }
