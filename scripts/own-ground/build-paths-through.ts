// Cycle paths carried across driveways in the published roads-v1 cells (rule and why: src/canalRecall/ownGround/pathsThrough.ts).
//
//   npx tsx scripts/own-ground/build-paths-through.ts [--dir …/roads-v1/cells-v3] [--paving …/paving-v1/cells] [--check] [--where file.json]
//
// Run it after build-road-tips.ts and before build-overhangs.ts. The new pieces take their paving look along (paving-v1):
// the strip looks like its path, what is left of the entrance like the entrance. --check writes nothing and fails when a
// path is still cut that a run would carry on. --where writes the places, local metres.
import { writeFileSync } from 'node:fs';
import { pathsThrough } from '../../src/canalRecall/ownGround/pathsThrough.ts';
import { readRoadCells, writeRoadPieces } from './roadPieces.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const ROOT = 'public/data/extracts/amsterdam', dir = argOf('--dir') ?? `${ROOT}/roads-v1/cells-v3`, paving = argOf('--paving') ?? `${ROOT}/paving-v1/cells`, check = process.argv.includes('--check');
const { files, cells: before } = readRoadCells(dir);
const { cells: after, stats, made } = pathsThrough(before);
const { where, ...counts } = stats;
const { changed, looks } = writeRoadPieces({ dir, paving, files, before, after, made, check });
if (argOf('--where')) writeFileSync(argOf('--where')!, JSON.stringify(where));
console.log(JSON.stringify({ cells: files.length, changed, ...counts, pieces: made.length, looks }));
if (check && changed) { console.error(`paths through: ${where.length} cycle paths cut by a driveway in ${changed} cells. Run: npx tsx scripts/own-ground/build-paths-through.ts`); process.exitCode = 1; }
