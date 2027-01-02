// What the ready-made house files are made of, and which of them a site may use.
//   npx tsx scripts/houses/housesSource.ts [--write <file>]     # the deploy writes it beside the extracts
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { lookLayout } from './lookLayout';

const EXTRACT = 'public/data/extracts/amsterdam', HOUSES = 'src/canalRecall/finishedHouses';
/** How a chunk is signed and written. */
const FORMAT = ['chunkSign.ts', 'finishedChunk.ts', 'farChunk.ts'].map(f => `${HOUSES}/${f}`);
/** The worker that makes a chunk, and what decides the buildings, neighbours and settings of a job. A change missed here costs a rider some building, never a wrong house: the sign differs. */
const INPUTS = [...FORMAT, 'public/canal-drive/js/three-buildings-worker.bundle.js', 'public/canal-drive/js/three-buildings.bundle.js', 'public/canal-drive/js/signature-placement.bundle.js', 'public/canal-drive/js/engine.bundle.js', 'scripts/houses',
  ...['building-tiles', 'bag-facts', 'bag-tiles', 'building-facts', 'house-specs', 'roof-facts', 'ridge-axes', 'ground-floors.json', 'house-fronts.json', 'read-fronts.json', 'shopfronts.json', 'shops', 'streets-routing.json', 'design-units-v1'].map(f => `${EXTRACT}/${f}`)];

const short = (s: string | Buffer): string => createHash('sha256').update(s).digest('hex').slice(0, 20);
/** From git's index: blob ids, so nothing is read; uncommitted changes do not count. */
const listed = (paths: readonly string[], root: string): string => execFileSync('git', ['ls-files', '-s', '-z', '--', ...paths], { cwd: root, maxBuffer: 1 << 28 }).toString();

/** The fields of a chunk as the code declares them, without the comments. */
export function chunkFields(code: string): string {
  const body = /^export type Chunk = \{\n([\s\S]*?)^\};/m.exec(code)?.[1];
  if (!body) throw new Error('threeBuildingMesh.ts: no `export type Chunk = {`');
  const range = /^export type VertexRange = .*$/m.exec(code)?.[0] ?? '';
  return `${range}\n${body}`.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').replace(/\s+/g, ' ').trim();
}
/** What must be equal for a site to read files of another version: the writing, the fields of a chunk, and where a wall's pictures are. */
export const formatParts = (root = process.cwd()): { writing: string; fields: string; layout: Record<string, unknown> } =>
  ({ writing: listed(FORMAT, root), fields: chunkFields(readFileSync(path.join(root, 'src/canalRecall/threeBuildingMesh.ts'), 'utf8')), layout: lookLayout() });
/** Two checkouts with the same answer can read each other's files: the site compares this before it uses one. */
export const housesSource = (root = process.cwd()): string => short(JSON.stringify(formatParts(root)));
/** Two checkouts with the same answer need no new build. */
export const housesInputs = (root = process.cwd()): string => short(listed(INPUTS, root));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = housesSource(), at = process.argv.indexOf('--write');
  if (at > 0) writeFileSync(process.argv[at + 1], `${JSON.stringify({ source })}\n`);
  console.log(source);
}
