/**
 * Lane blank-walls pass 4, job C: compile block faces into a directory of their own (scripts/block-face/compile.ts
 * compileFace with outDir: chunk.glb, report.json, manifest-entry.json; never staged, never installed), so two trees
 * or two flag settings can be compared with `cmp`.
 *   node --import tsx scripts/look/return-grid-cmp.ts <out dir> <face> [<face> ...]
 * Env as the compile reads it: CHUNK_RETURNS=0 (no painted returns), RETURN_GRID_EXTRAS=0 (returns without the front's
 * window extras, returnGrid.ts).
 */
import path from 'node:path';
import { compileFace } from '../block-face/compile.ts';
const [out, ...faces] = process.argv.slice(2);
for (const face of faces) {
  const { report } = await compileFace(face, { outDir: path.join(out, face) });
  console.log(`${face}: passed ${report.passed}, ${report.seconds} s`);
}
