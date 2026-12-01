/**
 * Restage a staged lean round on the current kit, intent unchanged (kit lanes: a compile gate fixed under a face that
 * the judge already passed). No author, no settle, no model call: the front read comes from the model-call cache only.
 *
 *   node --import tsx scripts/block-face/lean/r6/restage.ts --face=<id> --from=<staged round dir> [--round=kit]
 *        [--judge-from=<lean.json of the run that staged it>] (its judge samples, reused because the intent is unchanged)
 *
 * Recompiles and self-checks the source round's intent.json byte for byte (round dir artifacts/lean-faces/<face>/<round>),
 * scores the stage verdict with the source run's judge samples, and writes verdict.json there.
 */
import fs from 'node:fs';
import path from 'node:path';
import {faceFacts} from '../facts.ts';
import {applyFrontRead, frontRead} from '../front-read.ts';
import {selfCheck} from '../selfCheck.ts';
import {designsFromIntent} from '../../../../src/canalRecall/blockFace/lean/designs.ts';
import {houseIntents, type BlockFaceIntent} from '../../../../src/canalRecall/blockFace/intent.ts';
import {isParapetFront} from '../../../../src/canalRecall/blockFace/lean/faceDefects.ts';
import {stageVerdict} from '../../../../src/canalRecall/blockFace/lean/stageVerdict.ts';
import type {JudgeAnswer} from '../../../../src/canalRecall/blockFace/lean/judge.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const face = arg('face')!, from = arg('from')!, round = arg('round') ?? 'kit', judgeFrom = arg('judge-from');
if (!face || !from) throw Error('--face=<id> --from=<staged round dir>');

const ff = await faceFacts(face);
const fr = await frontRead(ff, {model: 'claude-sonnet-5-5', ledgerFace: `${face}#kit`, faceCapTokens: 1});
if (fr.answer) await applyFrontRead(ff, fr.answer); else console.log(`${face}: front read not in the cache (${fr.error}); not re-asked`);
const intent = JSON.parse(fs.readFileSync(path.join(from, 'intent.json'), 'utf8')) as BlockFaceIntent;
// The source round's strip eaves are the reference (as r6/souterrain.ts).
const src = fs.existsSync(path.join(from, 'self-check.json')) ? JSON.parse(fs.readFileSync(path.join(from, 'self-check.json'), 'utf8')) : {};
for (const r of (src.readings ?? []) as {pandId: string; stripEavesM: number}[]) { const p = ff.plots.find(x => x.pandId === r.pandId); if (p && Number.isFinite(r.stripEavesM)) p.eaves = {...p.eaves, useM: r.stripEavesM}; }
const designOf = new Map(designsFromIntent(intent).plots.map(p => [p.pandId, p.design] as const));
const run = await selfCheck(ff, intent, designOf, round);
console.log(`${face} ${round}: ${run.checks.map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.id}${c.design ? '/' + c.design : ''}`).join(' | ')}`);

const samples: JudgeAnswer[] = [];
if (judgeFrom) {
  const st = JSON.parse(fs.readFileSync(judgeFrom, 'utf8'));
  if (st.stages?.judge) samples.push(st.stages.judge, ...(st.stages.verdict?.judgeSamples ?? []));
}
const parapetPlots = houseIntents(intent).map((h, i) => isParapetFront((h.fronts?.[0] ?? {}) as Record<string, unknown>) ? i + 1 : 0).filter(n => n);
const v = stageVerdict({plots: ff.plots.map((p, i) => ({n: i + 1, pandId: p.pandId})), checks: run.checks, judge: samples, exposure: run.exposure, colourRatios: run.colour.ratios, parapetPlots,
  eaves: run.readings.map(r => ({pandId: r.pandId, stripM: r.stripEavesM, modelM: r.modelEavesM, bagM: ff.plots.find(p => p.pandId === r.pandId)?.eaves.bagM ?? null}))});
const judgeNote = samples.length ? `${samples.length} judge sample(s) of the staging run, reused (intent unchanged)` : 'not judged';
fs.writeFileSync(path.join(run.dir, 'verdict.json'), JSON.stringify({face, from, verdict: v.verdict, holds: v.holds, repairs: v.repairs, judgeNote, judge: samples}, null, 1) + '\n');
console.log(`${face}: ${v.verdict} (${judgeNote})${v.holds.length ? `\n  holds: ${v.holds.map(h => `${h.id} [${h.rule}] ${h.what}`).join('; ')}` : ''}\n  repairs: ${v.repairs.map(h => `${h.id} [${h.rule}] ${h.what}`).join('; ') || '-'}`);
