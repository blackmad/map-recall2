// What the ready-made house chunks are made of.
//   npx tsx scripts/houses/housesSource.ts [--write <file>]     # the deploy writes it beside the extracts
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const EXTRACT = 'public/data/extracts/amsterdam';
/** The worker that makes a chunk, and the file format. Everything it is given is in the chunk's sign (houseSign). */
const CODE = ['public/canal-drive/js/three-buildings-worker.bundle.js', 'src/canalRecall/finishedHouses/finishedChunk.ts', 'src/canalRecall/finishedHouses/farChunk.ts', 'src/canalRecall/finishedHouses/finishedHouses.ts', 'src/canalRecall/finishedHouses/lightJobs.ts'];
/** What decides the buildings, neighbours and settings of a job. A change missed here costs a rider some building, never a wrong house: the sign differs. */
const DATA = ['public/canal-drive/js/three-buildings.bundle.js', 'public/canal-drive/js/signature-placement.bundle.js', 'public/canal-drive/js/engine.bundle.js', 'scripts/houses',
  ...['building-tiles', 'bag-facts', 'bag-tiles', 'building-facts', 'house-specs', 'roof-facts', 'ridge-axes', 'ground-floors.json', 'house-fronts.json', 'read-fronts.json', 'shopfronts.json', 'shops', 'streets-routing.json', 'design-units-v1'].map(f => `${EXTRACT}/${f}`)];

/** From git's index: blob ids, so nothing is read; uncommitted changes do not count. */
function listed(paths: readonly string[], root: string): string {
  return createHash('sha256').update(execFileSync('git', ['ls-files', '-s', '-z', '--', ...paths], { cwd: root, maxBuffer: 1 << 28 })).digest('hex').slice(0, 20);
}
/** Two checkouts with the same answer make the same chunk of the same job: the site compares this before it uses a file. */
export const housesSource = (root = process.cwd()): string => listed(CODE, root);
/** Two checkouts with the same answer need no new build. */
export const housesInputs = (root = process.cwd()): string => listed([...CODE, ...DATA], root);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = housesSource(), at = process.argv.indexOf('--write');
  if (at > 0) writeFileSync(process.argv[at + 1], `${JSON.stringify({ source })}\n`);
  console.log(source);
}
