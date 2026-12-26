// Paving laid in the small holes of the survey's pavement that showed bare land (src/canalRecall/ownGround/pavementGaps.ts).
//
//   npx tsx scripts/own-ground/build-pavement-gaps.ts [--dir …/roads-v1/cells-v3] [--paving …/paving-v1/cells] [--check]
//
// Which holes: scripts/own-ground/pavement-gaps.json, a point in each, read from the built ground by
// find-pavement-gaps.ts. Run it first, before build-flush-verges.ts, build-road-tips.ts, build-paths-through.ts and
// build-overhangs.ts: new paving can change what those find. --check writes nothing and fails when a listed hole is open.
import { readFileSync } from 'node:fs';
import { fillGaps } from '../../src/canalRecall/ownGround/pavementGaps.ts';
import { readRoadCells, writeRoadPieces } from './roadPieces.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const ROOT = 'public/data/extracts/amsterdam', dir = argOf('--dir') ?? `${ROOT}/roads-v1/cells-v3`, paving = argOf('--paving') ?? `${ROOT}/paving-v1/cells`, check = process.argv.includes('--check');
const inside = JSON.parse(readFileSync('scripts/own-ground/pavement-gaps.json', 'utf8')) as [number, number][];
const { files, cells: before } = readRoadCells(dir);
const { cells: after, filled, m2, made } = fillGaps(before, inside);
const { changed, looks } = writeRoadPieces({ dir, paving, files, before, after, made, check });
console.log(JSON.stringify({ cells: files.length, changed, filled, m2: Math.round(m2), looks }));
if (check && filled) { console.error(`pavement gaps: ${filled} small holes in the pavement are open again in ${changed} cells. Run: npx tsx scripts/own-ground/build-pavement-gaps.ts`); process.exitCode = 1; }
