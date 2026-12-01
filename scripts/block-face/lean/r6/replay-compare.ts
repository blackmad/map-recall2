/**
 * Lean round 6: replay an earlier run's applied compare patches on a fresh run's pre-compare intent, so a code fix
 * (nassau-139-144: the parapet rule) lands without the compare loop re-deciding what David already marked good.
 * The earlier run's patches come from `lean.json` at a git ref; the base is the fresh run's last `r<k>` round. Compiles,
 * self-checks and judges the result once, stages it like run-face.ts and records the replay in lean.json.
 *   node --import tsx scripts/block-face/lean/r6/replay-compare.ts --face=nassau-139-144 --ref=HEAD --ledger-face=nassau-139-144#r6d
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {designsFromIntent, expandToIntent} from '../../../../src/canalRecall/blockFace/lean/designs.ts';
import {applyPatches} from '../../../../src/canalRecall/blockFace/lean/comparePatch.ts';
import {selfCheck} from '../selfCheck.ts';
import {judgeFace} from '../judge.ts';
import {faceFacts, FACES, LEAN_OUT} from '../facts.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const face = arg('face')!, ref = arg('ref') ?? 'HEAD', ledgerFace = arg('ledger-face') ?? face;
const statePath = path.join(FACES, face, 'lean.json');
const prev = JSON.parse(execFileSync('/usr/bin/git', ['show', `${ref}:${statePath}`], {encoding: 'utf8'}));
const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
const base = [...state.stages.selfCheck].reverse().find((r: {dir: string}) => /\/r\d+$/.test(r.dir)).dir as string;
const intent0 = JSON.parse(fs.readFileSync(path.join(base, 'intent.json'), 'utf8'));
let fd = designsFromIntent(intent0);
const number = (pandId: string) => fd.plots.findIndex(p => p.pandId === pandId) + 1;
// The earlier run's design ids (d1, d3...) -> this intent's design of the design's first plot.
const ids = new Map<string, string>((prev.designs as {id: string; plots: number[]}[]).map(d => [d.id, fd.plots[d.plots[0] - 1].design]));
const applied: any[] = [], outcomes: any[] = [];
const ff = await faceFacts(face);
const designOf = new Map(fd.plots.map(p => [p.pandId, p.design] as const));
const rowEaves = new Set(fd.plots.filter((p: any) => p.eavesAtRow).map(p => p.pandId));
// Each earlier round is kept only when it compiles here (the earlier run rolled rounds back on compile errors: nassau's
// rounds 1 and 2 both ended rolled back, so its staged render was the pre-compare design).
let run = await selfCheck(ff, expandToIntent(fd), designOf, 'replay', rowEaves);
for (const round of (prev.stages.compare ?? []).filter((c: any) => c.applied?.length)) {
  const patches = round.applied.map((p: any) => (p.design && ids.has(p.design) ? {...p, design: ids.get(p.design)} : p));
  const r = applyPatches(fd, patches);
  try { run = await selfCheck(ff, expandToIntent(r.fd), designOf, 'replay', rowEaves); }
  catch (e) { outcomes.push({round: round.round, rolledBack: patches.length, why: (e as Error).message.split('\n')[0]}); console.log(`  round ${round.round}: ${(e as Error).message.split('\n')[0]}; rolled back`); run = await selfCheck(ff, expandToIntent(fd), designOf, 'replay', rowEaves); continue; }
  fd = r.fd;
  for (const o of r.outcomes) { outcomes.push({round: round.round, patch: o.patch, applied: o.applied}); if (o.applied) applied.push(o.patch); }
}
console.log(`${face}: replayed ${applied.length} patches from ${ref} on ${base}`);
const judged = await judgeFace({face, street: ff.street, strip: ff.strip.image, modelOrtho: run.modelOrtho, spans: ff.plots.map(p => p.px), outDir: run.dir}, {ledgerFace, stage: 'judge-after-replay'});
const outDir = path.join(LEAN_OUT, face);
for (const f of ['intent.json', 'chunk.glb', 'manifest-entry.json', 'report.json']) fs.copyFileSync(path.join(run.dir, f), path.join(outDir, f));
fs.rmSync(path.join(outDir, 'review'), {recursive: true, force: true});
fs.cpSync(path.join(run.dir, 'review'), path.join(outDir, 'review'), {recursive: true});
state.stages.compareFresh = state.stages.compare;
state.stages.judgeFresh = state.stages.judge;
state.stages.compare = [{replayedFrom: ref, base, outcomes}];
state.stages.selfCheck = [...state.stages.selfCheck, {dir: path.relative(process.cwd(), run.dir), checks: run.checks.map(c => ({id: c.id, pass: c.pass, detail: c.detail, ...(c.design ? {design: c.design} : {})}))}];
state.stages.judge = {verdict: judged.verdict, tags: judged.tags, holds: judged.holds, note: judged.answer?.note, identicalPlots: judged.answer?.identicalPlots, plots: judged.answer?.plots, error: judged.error};
const numericOk = run.checks.every(c => c.pass);
[state.status, state.why] = judged.verdict === 'hold' ? ['held:judge', `judge holds plots ${judged.holds.join(', ')}: ${judged.tags.join(', ')}${numericOk ? '' : '; self-check fails too'}`]
  : !numericOk ? ['held:self-check', run.checks.filter(c => !c.pass).map(c => `${c.id}${c.design ? '/' + c.design : ''}: ${c.detail}`).join('; ')]
  : ['staged', 'self-check and judge pass; manifest entry staged, not installed'];
fs.writeFileSync(statePath, JSON.stringify(state, null, 1) + '\n');
console.log(`${face}: ${state.status} (${state.why}); judge ${judged.usage.total} tokens`);
