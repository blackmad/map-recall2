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

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const face = arg('face'), intentFile = arg('intent'), out = arg('out');
if (!face || !intentFile || !out) throw Error('--face= --intent= --out= required');
const intent = JSON.parse(fs.readFileSync(intentFile, 'utf8'));
fs.mkdirSync(out, {recursive: true});
const r: any = await compileFace(face, {intent, outDir: path.resolve(out)});
await reviewFace(face, undefined, undefined, {intent, stageDir: path.resolve(out)});
const tris = (r?.report?.perPand ?? r?.perPand ?? []) as {pand: string; triangles: number}[];
console.log(`${face}: ${out}/review/model-ortho.png${tris.length ? ' | triangles ' + tris.map(t => `${t.pand.slice(-6)} ${t.triangles}`).join(', ') : ''}`);
