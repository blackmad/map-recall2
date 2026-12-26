// Cycle paths carried across driveways in the published roads-v1 cells (rule and why: src/canalRecall/ownGround/pathsThrough.ts).
//
//   npx tsx scripts/own-ground/build-paths-through.ts [--dir …/roads-v1/cells-v3] [--paving …/paving-v1/cells] [--check] [--where file.json]
//
// Run it after build-road-tips.ts and before build-overhangs.ts. The new pieces take their paving look along (paving-v1):
// the strip looks like its path, what is left of the entrance like the entrance. --check writes nothing and fails when a
// path is still cut that a run would carry on. --where writes the places, local metres.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { roadCellProblems, type RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { pathsThrough } from '../../src/canalRecall/ownGround/pathsThrough.ts';
import { surfaceKey, type PavingCell } from '../../src/canalRecall/paving/looks.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const ROOT = 'public/data/extracts/amsterdam', DIR = argOf('--dir') ?? `${ROOT}/roads-v1/cells-v3`, PAVING = argOf('--paving') ?? `${ROOT}/paving-v1/cells`, check = process.argv.includes('--check');
const read = <T>(f: string) => JSON.parse(gunzipSync(readFileSync(f)).toString()) as T;
const files = readdirSync(DIR).filter(f => f.endsWith('.json.gz')).sort();
const before = files.map(f => read<RoadCell>(`${DIR}/${f}`));
const { cells, stats, made } = pathsThrough(before);
const { where, ...counts } = stats;
let changed = 0;
cells.forEach((cell, i) => {
  if (cell === before[i]) return;
  changed++;
  const problems = roadCellProblems(cell);
  if (problems.length) throw new Error(`${files[i]}: ${problems.join('; ')}`);
  if (!check) writeFileSync(`${DIR}/${files[i]}`, gzipSync(Buffer.from(JSON.stringify(cell)), { level: 9 }));
});
const paving = new Map<number, PavingCell | null>();
const pavingOf = (i: number) => { if (!paving.has(i)) { const f = `${PAVING}/${files[i]}`; paving.set(i, existsSync(f) ? read<PavingCell>(f) : null); } return paving.get(i)!; };
const keyOf = (ring: [number, number][]) => surfaceKey(ring.map(([x, y]) => [x / 10, y / 10] as [number, number]));
let looks = 0;
const written = new Set<number>();
for (const m of made) {
  const look = pavingOf(m.likeCell)?.looks.find(l => l[0] === keyOf(m.like)), to = pavingOf(m.cell), key = keyOf(m.ring);
  if (!look || !to || to.looks.some(l => l[0] === key)) continue;
  to.looks.push([key, ...look.slice(1)] as (typeof to.looks)[number]);
  looks++; written.add(m.cell);
}
if (!check) for (const i of written) writeFileSync(`${PAVING}/${files[i]}`, gzipSync(Buffer.from(JSON.stringify(pavingOf(i))), { level: 9 }));
if (argOf('--where')) writeFileSync(argOf('--where')!, JSON.stringify(where));
console.log(JSON.stringify({ cells: files.length, changed, ...counts, pieces: made.length, looks }));
if (check && changed) { console.error(`paths through: ${where.length} cycle paths cut by a driveway in ${changed} cells. Run: npx tsx scripts/own-ground/build-paths-through.ts`); process.exitCode = 1; }
