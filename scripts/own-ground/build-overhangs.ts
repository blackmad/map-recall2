// Long road polygons cut at the map square borders in the published roads-v1 cells (rule and why:
// src/canalRecall/ownGround/overhangs.ts).
//
//   npx tsx scripts/own-ground/build-overhangs.ts [--dir public/data/extracts/amsterdam/roads-v1/cells-v3] [--out <dir>] [--check]
//
// Run it last, after build-flush-verges.ts, build-road-tips.ts and build-paths-through.ts: they read whole polygons. --check writes nothing and
// fails when a polygon still reaches more than OVERHANG_DM into a cell that could draw it.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { roadCellProblems, type RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { cutOverhangs, type DmRect } from '../../src/canalRecall/ownGround/overhangs.ts';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const EXTRACTS = 'public/data/extracts/amsterdam';
const DIR = argOf('--dir') ?? `${EXTRACTS}/roads-v1/cells-v3`, OUT = argOf('--out') ?? DIR, check = process.argv.includes('--check');
const unzip = (b: Buffer) => (b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b);
const store = new GroundStore(async p => new Uint8Array(unzip(readFileSync(`${EXTRACTS}/${p}`))), {});
await store.init();
const rectOf = (key: string): DmRect => { const [a, b, c, d] = store.cellRect(key).map(v => Math.round(v * 10)); return [a, b, c, d]; };

const files = readdirSync(DIR).filter(f => f.endsWith('.json.gz')).sort();
const before = files.map(f => JSON.parse(unzip(readFileSync(`${DIR}/${f}`)).toString()) as RoadCell);
const { cells, stats } = cutOverhangs(before, rectOf);
if (!check) mkdirSync(OUT, { recursive: true });
let changed = 0;
cells.forEach((cell, i) => {
  if (cell === before[i]) return;
  changed++;
  const problems = roadCellProblems(cell);
  if (problems.length) throw new Error(`${files[i]}: ${problems.join('; ')}`);
  if (!check) writeFileSync(`${OUT}/${files[i]}`, gzipSync(Buffer.from(JSON.stringify(cell)), { level: 9 }));
});
console.log(JSON.stringify({ cells: files.length, changed, ...stats }));
if (check && stats.cut) { console.error(`overhangs: ${stats.cut} road polygons reach far into another map square and vanish when their own is far away. Run: npx tsx scripts/own-ground/build-overhangs.ts`); process.exitCode = 1; }
