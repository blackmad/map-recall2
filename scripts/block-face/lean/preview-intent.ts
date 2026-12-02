/**
 * Compile one face intent (any file) and render its ortho review at the strip's frame; no model calls, nothing installed.
 *
 *   node --import tsx scripts/block-face/lean/preview-intent.ts --face=<id> --intent=<intent.json> --out=<dir>
 *
 * Writes <out>/{chunk.glb, report.json, manifest-entry.json, review/{model-ortho.png, strip-sheet.png, ...}}.
 * Used by kit lanes to see a kit change on a staged face without rerunning the lean pipeline.
 */
import fs from 'node:fs';
import path from 'node:path';
import {compileFace} from '../compile.ts';
import {reviewFace} from '../review.ts';
import {dropDormers} from './selfCheck.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const face = arg('face'), intentFile = arg('intent'), out = arg('out');
if (!face || !intentFile || !out) throw Error('--face= --intent= --out= required');
const intent = JSON.parse(fs.readFileSync(intentFile, 'utf8'));
fs.mkdirSync(out, {recursive: true});
// As the pipeline's self-check does (selfCheck.ts compileOnce): a dormer the kit refuses on a shallow plot is dropped
// from that house and the face recompiles, so a staged intent the pipeline compiled also previews.
let r: any;
for (let tries = 0; ; tries++) {
  try { r = await compileFace(face, {intent, outDir: path.resolve(out)}); break; }
  catch (e) {
    const dm = /^(\d{16}): Dormer (escapes surveyed footprint|front wall leaves no window)/.exec((e as Error).message);
    if (!dm || tries > 8 || !dropDormers(intent, dm[1])) throw e;
    console.log(`  ${dm[1].slice(-6)}: dormer refused by the kit (${dm[2]}); drawn without dormers`);
  }
}
fs.writeFileSync(path.join(out, 'intent.json'), JSON.stringify(intent, null, 1) + '\n');
await reviewFace(face, undefined, undefined, {intent, stageDir: path.resolve(out)});
const tris = (r?.report?.perPand ?? r?.perPand ?? []) as {pand: string; triangles: number}[];
console.log(`${face}: ${out}/review/model-ortho.png${tris.length ? ' | triangles ' + tris.map(t => `${t.pand.slice(-6)} ${t.triangles}`).join(', ') : ''}`);
