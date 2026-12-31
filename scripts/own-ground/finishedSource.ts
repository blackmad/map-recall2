// What a finished ground cell is made of: the ground worker as committed and every data folder it reads. Two checkouts
// with the same answer build the same cells, so the site compares this with the answer its finished files were built from.
//   npx tsx scripts/own-ground/finishedSource.ts [--write <file>]     # the deploy writes it beside the extracts
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const EXTRACT_ROOT = 'public/data/extracts/amsterdam';
/** Folders (and two files) of the extract the worker may read for a cell. The builder fails on a read outside them. */
export const GROUND_FOLDERS = ['bay-lines-v1', 'courtyards-v1', 'elevation-v1', 'ground-extras-v1', 'ground-height-v1', 'houseboats.json', 'levels-v1', 'open-ground-v1', 'open-ground-v2', 'own-ground-osm-v1', 'parks-v1', 'paving-v1', 'piers-v1', 'rail-v1', 'road-marks-v1', 'roads-v1', 'street-dips-v1', 'tram-platforms-v1.json.gz', 'viaduct-pillars-v1'] as const;
/** The worker's code (its bundle holds the crossing records and other built-in data too) and what builds and packs a cell. */
const CODE = ['public/canal-drive/js/own-ground-worker.bundle.js', 'scripts/own-ground/build-finished-ground.ts', 'scripts/own-ground/finishedKey.ts', 'src/canalRecall/ownGround/finishedCell.ts'];

/** From git's index: blob ids, so nothing is read; uncommitted changes do not count. */
export function groundSource(root = process.cwd()): string {
  const paths = [...CODE, ...GROUND_FOLDERS.map(f => `${EXTRACT_ROOT}/${f}`)];
  const listed = execFileSync('git', ['ls-files', '-s', '-z', '--', ...paths], { cwd: root, maxBuffer: 1 << 28 }).toString();
  for (const p of CODE) if (!listed.includes(`\t${p}\0`)) throw new Error(`${p} is not in git`);
  return createHash('sha256').update(listed).digest('hex').slice(0, 20);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = groundSource(), at = process.argv.indexOf('--write');
  if (at > 0) writeFileSync(process.argv[at + 1], `${JSON.stringify({ source })}\n`);
  console.log(source);
}
