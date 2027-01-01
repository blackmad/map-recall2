// What a finished cell is made from, as one name: the cell as the worker built it, before the repair pass and its looks,
// what those looks are written from, and the code that repairs, looks and packs it. The live files lie beside a list of
// these names (keys.json), so a build that comes to the same name takes the file from there and leaves the rest of the
// work: a ground change costs the repair only in the squares it changes.
import { createHash } from 'node:crypto';
import { buildSync } from 'esbuild';
import { finishedJson } from '../../src/canalRecall/ownGround/finishedCell.ts';
import type { BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';

const OWN = './src/canalRecall/ownGround';
/** The code after the build, bundled and without comments: a change to how ground is built is no change to it. */
export function afterCode(root = process.cwd()): string {
  const contents = `export { wholeGround } from '${OWN}/groundResolver.ts'; export { applyLooks } from './src/canalRecall/paving/applyLooks.ts'; export { compactCell } from '${OWN}/compactMesh.ts'; export { packFinishedCell } from '${OWN}/finishedCell.ts';`;
  const out = buildSync({ absWorkingDir: root, stdin: { contents, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'esm', minify: true, logLevel: 'silent' });
  return createHash('sha256').update(out.outputFiles[0].text).digest('hex');
}

/** `looks`: whatever the looks are written from; `rest`: anything else that is part of the file. */
export function cellKey(cell: BuiltCell, looks: unknown, ...rest: readonly string[]): string {
  const hash = createHash('sha256'), { layers, mask, ...facts } = cell, add = (name: string, a: ArrayBufferView): void => { hash.update(`\0${name} ${a.byteLength}\0`); hash.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); };
  hash.update(finishedJson([rest, facts, looks, mask && { ...mask, texels: 0 }]));
  for (const [layer, m] of Object.entries(layers)) for (const [part, a] of Object.entries(m!)) if (ArrayBuffer.isView(a)) add(`${layer}.${part}`, a);
  if (mask) add('mask', mask.texels);
  return hash.digest('hex').slice(0, 20);
}
