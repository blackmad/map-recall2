/**
 * Lean recalibration: recompile a staged face with today's continuity (continuity.ts `isLowerHouse`: a house the strip
 * and 3DBAG both put more than 0.8 m under its run's cornice line keeps its own eaves) from its cached intent, with no
 * new model calls (the front read is re-read from the model-call cache; a miss is refused, never re-asked). Writes the
 * round to artifacts/lean-faces/<face>/reline and a before/after sheet beside the strip (before-after-reline.jpg).
 *   node --import tsx scripts/block-face/lean/r6/reline.ts --face=hals-69-79 [--account=hals-69-79#r6d]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {faceFacts, FACES, LEAN_OUT} from '../facts.ts';
import {applyFrontRead, frontRead} from '../front-read.ts';
import {selfCheck} from '../selfCheck.ts';
import {leanContinuity} from '../../../../src/canalRecall/blockFace/lean/continuity.ts';
import {designsFromIntent} from '../../../../src/canalRecall/blockFace/lean/designs.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const face = arg('face')!, state = JSON.parse(fs.readFileSync(path.join(FACES, face, 'lean.json'), 'utf8'));
const account = arg('account') ?? state.accounts?.at?.(-1) ?? face;
const before = state.stages.selfCheck.at(-1).dir as string;
const ff = await faceFacts(face);
// The run's front read, from the cache only (faceCapTokens 1: a cache miss is refused, not re-asked).
const fr = await frontRead(ff, {model: state.models?.read ?? 'claude-sonnet-5-5', ledgerFace: account, faceCapTokens: 1});
if (!fr.answer) throw Error(`${face}: front read not in the cache (${fr.error}); not re-asked`);
await applyFrontRead(ff, fr.answer);
const intent = JSON.parse(fs.readFileSync(path.join(before, 'intent.json'), 'utf8'));
const fd = designsFromIntent(intent);
const rowEaves = new Set(fd.plots.filter((p: any) => p.eavesAtRow).map(p => p.pandId));
const partition = {method: 'code', designs: state.stages.partition.designs, unclear: []} as any;
const was = JSON.stringify(intent.continuity.measuredEaves ?? []);
intent.continuity = leanContinuity(ff, partition, rowEaves);
for (const m of intent.continuity.measuredEaves ?? []) if (!was.includes(`"stripRow":${m.stripRow}`) || /not lifted/.test(m.evidence)) console.log(`  ${m.pand.slice(-6)}: ${m.evidence}`);
const designOf = new Map(fd.plots.map(p => [p.pandId, p.design] as const));
const run = await selfCheck(ff, intent, designOf, 'reline', rowEaves);
console.log(`${face} reline: ${run.checks.map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.id}`).join(' | ')}`);
console.log(run.checks.filter(c => c.id === 'eaves').map(c => c.detail).join('\n'));
// Before/after beside the strip: photo, the staged render, the relined render (same width).
const W = 1600, img = async (f: string) => sharp(f).resize(W, Math.round(W * ff.strip.height / ff.strip.width), {fit: 'fill'}).removeAlpha().png().toBuffer();
const h = Math.round(W * ff.strip.height / ff.strip.width), label = (t: string) => Buffer.from(`<svg width="${W}" height="28"><rect width="100%" height="28" fill="#1f2328"/><text x="8" y="20" font-size="17" font-family="Helvetica" fill="#fff">${t}</text></svg>`);
const out = path.join(LEAN_OUT, face, 'before-after-reline.jpg');
await sharp({create: {width: W, height: 3 * (h + 28), channels: 3, background: {r: 246, g: 247, b: 248}}}).composite([
  {input: label('strip (photo)'), left: 0, top: 0}, {input: await img(ff.strip.image), left: 0, top: 28},
  {input: label(`before: staged render (${path.basename(before)})`), left: 0, top: h + 28}, {input: await img(path.join(before, 'review', 'model-ortho.png')), left: 0, top: h + 56},
  {input: label('after: row line per house (continuity isLowerHouse)'), left: 0, top: 2 * (h + 28)}, {input: await img(run.modelOrtho), left: 0, top: 2 * (h + 28) + 28},
]).jpeg({quality: 88}).toFile(out);
console.log(out);
