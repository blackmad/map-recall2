/**
 * Revise a staged lean round without re-authoring: the author's revision passes (comparePatch.ts REVISE) on the staged
 * intent, so a sharper revise prompt or digest can be tried on a face whose author output is already paid for.
 *
 *   node --import tsx scripts/block-face/lean/r6/revise.ts --face=<id> --from=<round dir with intent.json [+ self-check.json]>
 *        [--round=rv] [--passes=2 (revision passes after the staged render)] [--model=claude-opus-5-5] [--ledger-face=<face>#rv]
 *
 * The front read comes from the model-call cache only (as restage.ts). Each pass: render beside the photo, one call,
 * the accepted patches applied, recompiled and self-checked; a compile error rolls the pass back and stops. Writes
 * artifacts/lean-faces/<face>/<round>-p<n>/ per pass and <round>-final/intent.json (+ revise.json) for restage --judge.
 * The cap is env FACE_CAP_TOKENS on the ledger face, as run-face.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import {faceFacts, LEAN_OUT} from '../facts.ts';
import {applyFrontRead, frontRead} from '../front-read.ts';
import {selfCheck} from '../selfCheck.ts';
import {compareRound} from '../compare.ts';
import {readRaw} from '../windowSize.ts';
import {skyPlotsFromStrip} from '../openingRows.ts';
import {designsFromIntent, expandToIntent} from '../../../../src/canalRecall/blockFace/lean/designs.ts';
import type {BlockFaceIntent} from '../../../../src/canalRecall/blockFace/intent.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const face = arg('face')!, from = arg('from')!, round = arg('round') ?? 'rv', passes = Number(arg('passes') ?? 2);
const model = arg('model') ?? 'claude-opus-5-5', ledgerFace = arg('ledger-face') ?? `${face}#${round}`;
if (!face || !from) throw Error('--face=<id> --from=<staged round dir>');

const ff = await faceFacts(face);
const fr = await frontRead(ff, {model: 'claude-sonnet-5-5', ledgerFace: `${face}#kit`, faceCapTokens: 1});
if (fr.answer) await applyFrontRead(ff, fr.answer); else console.log(`${face}: front read not in the cache (${fr.error}); not re-asked`);
let intent = JSON.parse(fs.readFileSync(path.join(from, 'intent.json'), 'utf8')) as BlockFaceIntent;
const continuity = intent.continuity;
const src = fs.existsSync(path.join(from, 'self-check.json')) ? JSON.parse(fs.readFileSync(path.join(from, 'self-check.json'), 'utf8')) : {};
for (const r of (src.readings ?? []) as {pandId: string; stripEavesM: number}[]) { const p = ff.plots.find(x => x.pandId === r.pandId); if (p && Number.isFinite(r.stripEavesM)) p.eaves = {...p.eaves, useM: r.stripEavesM}; }
const fd = designsFromIntent(intent);
const designOf = new Map(fd.plots.map(p => [p.pandId, p.design] as const));
let run = await selfCheck(ff, intent, designOf, `${round}-p1`);
const skyPlots = skyPlotsFromStrip(await readRaw(ff.strip.image), {plots: ff.plots.map(p => ({px: p.px, eavesM: p.eaves.useM})), ppm: ff.pixelsPerMetre});
const log: unknown[] = [];
let spent = 0;
for (let pass = 2; pass <= passes + 1; pass++) {
  const cr = await compareRound(fd, {street: ff.street, strip: ff.strip.image, modelOrtho: run.modelOrtho, overlay: run.overlay, spans: ff.plots.map(p => p.px), outDir: path.join(run.dir, 'revise'), round: pass, revise: {pass, of: passes + 1, skyPlots}}, {model, ledgerFace});
  spent += cr.usage.total;
  const applied = cr.outcomes.filter(x => x.applied).map(x => x.patch), refused = cr.outcomes.filter(x => !x.applied);
  log.push({pass, tokens: cr.usage.total, cached: cr.cached, error: cr.error, note: cr.answer?.note, applied, refused: refused.map(x => ({patch: x.patch, why: x.why}))});
  console.log(`${face} revise p${pass}: ${applied.length} applied, ${refused.length} refused, ${cr.usage.total} tokens${cr.error ? ` (${cr.error})` : ''}; ${cr.answer?.note ?? ''}`);
  if (!applied.length) break;
  const before = JSON.parse(JSON.stringify({designs: fd.designs, plots: fd.plots}));
  fd.designs = cr.fd.designs; fd.plots = cr.fd.plots;
  intent = expandToIntent(fd); intent.continuity = continuity;
  try { run = await selfCheck(ff, intent, designOf, `${round}-p${pass}`); }
  catch (e) {
    log.push({pass, compileError: (e as Error).message.split('\n')[0], rolledBack: applied.length});
    fd.designs = before.designs; fd.plots = before.plots; intent = expandToIntent(fd); intent.continuity = continuity;
    break;
  }
}
const out = path.join(LEAN_OUT, face, `${round}-final`);
fs.mkdirSync(out, {recursive: true});
fs.writeFileSync(path.join(out, 'intent.json'), JSON.stringify(intent, null, 1) + '\n');
fs.copyFileSync(path.join(run.dir, 'self-check.json'), path.join(out, 'self-check.json'));
fs.writeFileSync(path.join(out, 'revise.json'), JSON.stringify({face, from, model, tokens: spent, passes: log}, null, 1) + '\n');
console.log(`${face}: ${round}-final written (${spent} revise tokens); last render ${run.modelOrtho}`);
